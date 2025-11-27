import Redis, { Redis as RedisClient, Cluster } from 'ioredis';
import { CacheConfig, loadCacheConfig } from './config.js';

type CacheClient = RedisClient | Cluster;

interface ConnectionPoolOptions {
  minSize: number;
  maxSize: number;
  acquireTimeout: number;
}

class ConnectionPool {
  private connections: CacheClient[] = [];
  private available: CacheClient[] = [];
  private pending: Array<{
    resolve: (client: CacheClient) => void;
    reject: (error: Error) => void;
    timeout: NodeJS.Timeout;
  }> = [];
  private readonly options: ConnectionPoolOptions;
  private readonly createConnection: () => CacheClient;
  private isShuttingDown = false;

  constructor(
    createConnection: () => CacheClient,
    options: ConnectionPoolOptions
  ) {
    this.createConnection = createConnection;
    this.options = options;
  }

  private async isConnectionHealthy(connection: CacheClient): Promise<boolean> {
    try {
      const status = (connection as RedisClient).status;
      if (status && status !== 'ready' && status !== 'connect') {
        return false;
      }
      await connection.ping();
      return true;
    } catch {
      return false;
    }
  }

  private async removeConnection(connection: CacheClient): Promise<void> {
    const connIdx = this.connections.indexOf(connection);
    if (connIdx !== -1) {
      this.connections.splice(connIdx, 1);
    }
    const availIdx = this.available.indexOf(connection);
    if (availIdx !== -1) {
      this.available.splice(availIdx, 1);
    }
    
    try {
      if ('quit' in connection && typeof connection.quit === 'function') {
        await connection.quit();
      } else if ('disconnect' in connection && typeof connection.disconnect === 'function') {
        connection.disconnect();
      }
    } catch {
    }
  }

  async initialize(): Promise<void> {
    const initPromises: Promise<void>[] = [];
    
    for (let i = 0; i < this.options.minSize; i++) {
      const connection = this.createConnection();
      
      initPromises.push(
        (async () => {
          try {
            if ('connect' in connection && typeof connection.connect === 'function') {
              await connection.connect();
            }
            
            const healthy = await this.isConnectionHealthy(connection);
            if (healthy) {
              this.connections.push(connection);
              this.available.push(connection);
            } else {
              console.error('[CachePool] Connection failed health check after init');
            }
          } catch (error) {
            console.error('[CachePool] Failed to initialize connection:', error);
          }
        })()
      );
    }
    
    await Promise.all(initPromises);
    
    if (this.available.length === 0 && this.options.minSize > 0) {
      throw new Error('Failed to initialize any connections in the pool');
    }
  }

  async acquire(): Promise<CacheClient> {
    if (this.isShuttingDown) {
      throw new Error('Connection pool is shutting down');
    }

    while (this.available.length > 0) {
      const connection = this.available.pop()!;
      
      const healthy = await this.isConnectionHealthy(connection);
      if (healthy) {
        return connection;
      }
      
      await this.removeConnection(connection);
      console.warn('[CachePool] Removed unhealthy connection from pool');
    }

    if (this.connections.length < this.options.maxSize) {
      const connection = this.createConnection();
      
      if ('connect' in connection && typeof connection.connect === 'function') {
        try {
          await connection.connect();
        } catch (error) {
          throw error;
        }
      }
      
      const healthy = await this.isConnectionHealthy(connection);
      if (!healthy) {
        throw new Error('New connection failed health check');
      }
      
      this.connections.push(connection);
      return connection;
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const index = this.pending.findIndex((p) => p.resolve === resolve);
        if (index !== -1) {
          this.pending.splice(index, 1);
          reject(new Error('Connection pool acquire timeout'));
        }
      }, this.options.acquireTimeout);

      this.pending.push({ resolve, reject, timeout });
    });
  }

  async release(connection: CacheClient): Promise<void> {
    if (this.isShuttingDown) {
      return;
    }

    const healthy = await this.isConnectionHealthy(connection);
    
    if (!healthy) {
      await this.removeConnection(connection);
      console.warn('[CachePool] Discarded unhealthy connection on release');
      
      if (this.pending.length > 0) {
        this.tryCreateForPending();
      }
      return;
    }

    if (this.pending.length > 0) {
      const { resolve, timeout } = this.pending.shift()!;
      clearTimeout(timeout);
      resolve(connection);
      return;
    }

    this.available.push(connection);
  }

  private async tryCreateForPending(): Promise<void> {
    if (this.pending.length === 0 || this.isShuttingDown) {
      return;
    }
    
    if (this.connections.length >= this.options.maxSize) {
      return;
    }

    try {
      const connection = this.createConnection();
      
      if ('connect' in connection && typeof connection.connect === 'function') {
        await connection.connect();
      }
      
      const healthy = await this.isConnectionHealthy(connection);
      if (!healthy) {
        return;
      }
      
      this.connections.push(connection);
      
      if (this.pending.length > 0) {
        const { resolve, timeout } = this.pending.shift()!;
        clearTimeout(timeout);
        resolve(connection);
      } else {
        this.available.push(connection);
      }
    } catch (error) {
      console.error('[CachePool] Failed to create replacement connection:', error);
    }
  }

  async shutdown(): Promise<void> {
    this.isShuttingDown = true;

    for (const pending of this.pending) {
      clearTimeout(pending.timeout);
      pending.reject(new Error('Connection pool is shutting down'));
    }
    this.pending = [];

    await Promise.all(
      this.connections.map((conn) => {
        if ('quit' in conn && typeof conn.quit === 'function') {
          return conn.quit();
        }
        return Promise.resolve();
      })
    );

    this.connections = [];
    this.available = [];
  }

  getStats() {
    return {
      total: this.connections.length,
      available: this.available.length,
      inUse: this.connections.length - this.available.length,
      pending: this.pending.length,
      isShuttingDown: this.isShuttingDown,
    };
  }
}

class DragonflyClient {
  private static instance: DragonflyClient | null = null;
  private pool: ConnectionPool | null = null;
  private config: CacheConfig;
  private isConnected = false;

  private constructor(config: CacheConfig) {
    this.config = config;
  }

  static getInstance(): DragonflyClient {
    if (!DragonflyClient.instance) {
      DragonflyClient.instance = new DragonflyClient(loadCacheConfig());
    }
    return DragonflyClient.instance;
  }

  private createConnection(): CacheClient {
    if (this.config.enableCluster && this.config.clusterNodes.length > 0) {
      return new Redis.Cluster(this.config.clusterNodes, {
        redisOptions: {
          password: this.config.password,
          connectTimeout: this.config.connectTimeout,
          commandTimeout: this.config.commandTimeout,
          tls: this.config.enableTLS ? {} : undefined,
          keyPrefix: this.config.keyPrefix,
        },
        lazyConnect: true,
      });
    }

    return new Redis({
      host: this.config.host,
      port: this.config.port,
      password: this.config.password,
      db: this.config.db,
      connectTimeout: this.config.connectTimeout,
      commandTimeout: this.config.commandTimeout,
      tls: this.config.enableTLS ? {} : undefined,
      keyPrefix: this.config.keyPrefix,
      lazyConnect: true,
      retryStrategy: (times) => {
        if (times > this.config.maxRetries) {
          return null;
        }
        return Math.min(times * this.config.retryDelayMs, 10000);
      },
    });
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      return;
    }

    this.pool = new ConnectionPool(() => this.createConnection(), {
      minSize: this.config.minPoolSize,
      maxSize: this.config.maxPoolSize,
      acquireTimeout: this.config.connectTimeout,
    });

    await this.pool.initialize();

    const testConn = await this.pool.acquire();
    try {
      if ('connect' in testConn && typeof testConn.connect === 'function') {
        await testConn.connect();
      }
      await testConn.ping();
      this.isConnected = true;
    } finally {
      try {
        await this.pool.release(testConn);
      } catch (releaseError) {
        console.error('[CacheClient] Failed to release test connection:', releaseError);
      }
    }
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.shutdown();
      this.pool = null;
    }
    this.isConnected = false;
  }

  async execute<T>(
    operation: (client: CacheClient) => Promise<T>
  ): Promise<T> {
    if (!this.pool || !this.isConnected) {
      throw new Error('Cache client not connected');
    }

    const client = await this.pool.acquire();
    try {
      return await operation(client);
    } finally {
      await this.pool.release(client);
    }
  }

  async get<T = string>(key: string): Promise<T | null> {
    return this.execute(async (client) => {
      const value = await client.get(key);
      if (value === null) return null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    });
  }

  async set(
    key: string,
    value: unknown,
    ttlSeconds?: number
  ): Promise<void> {
    return this.execute(async (client) => {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      if (ttlSeconds) {
        await client.setex(key, ttlSeconds, serialized);
      } else {
        await client.set(key, serialized);
      }
    });
  }

  async del(key: string): Promise<number> {
    return this.execute(async (client) => client.del(key));
  }

  async exists(key: string): Promise<boolean> {
    return this.execute(async (client) => {
      const result = await client.exists(key);
      return result === 1;
    });
  }

  async expire(key: string, seconds: number): Promise<boolean> {
    return this.execute(async (client) => {
      const result = await client.expire(key, seconds);
      return result === 1;
    });
  }

  async ttl(key: string): Promise<number> {
    return this.execute(async (client) => client.ttl(key));
  }

  async incr(key: string): Promise<number> {
    return this.execute(async (client) => client.incr(key));
  }

  async incrBy(key: string, increment: number): Promise<number> {
    return this.execute(async (client) => client.incrby(key, increment));
  }

  async hget<T = string>(key: string, field: string): Promise<T | null> {
    return this.execute(async (client) => {
      const value = await client.hget(key, field);
      if (value === null) return null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    });
  }

  async hset(key: string, field: string, value: unknown): Promise<number> {
    return this.execute(async (client) => {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      return client.hset(key, field, serialized);
    });
  }

  async hgetall<T = Record<string, string>>(key: string): Promise<T | null> {
    return this.execute(async (client) => {
      const result = await client.hgetall(key);
      if (!result || Object.keys(result).length === 0) return null;
      
      const parsed: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(result)) {
        try {
          parsed[field] = JSON.parse(value);
        } catch {
          parsed[field] = value;
        }
      }
      return parsed as T;
    });
  }

  async hdel(key: string, ...fields: string[]): Promise<number> {
    return this.execute(async (client) => client.hdel(key, ...fields));
  }

  async keys(pattern: string): Promise<string[]> {
    return this.execute(async (client) => client.keys(pattern));
  }

  async scan(
    pattern: string,
    count: number = 100
  ): Promise<string[]> {
    return this.execute(async (client) => {
      const keys: string[] = [];
      let cursor = '0';

      do {
        const [newCursor, foundKeys] = await client.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          count
        );
        cursor = newCursor;
        keys.push(...foundKeys);
      } while (cursor !== '0');

      return keys;
    });
  }

  async setNX(key: string, value: unknown, ttlSeconds?: number): Promise<boolean> {
    return this.execute(async (client) => {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      if (ttlSeconds) {
        const result = await client.set(key, serialized, 'EX', ttlSeconds, 'NX');
        return result === 'OK';
      }
      const result = await client.setnx(key, serialized);
      return result === 1;
    });
  }

  async eval<T>(
    script: string,
    keys: string[],
    args: (string | number)[]
  ): Promise<T> {
    return this.execute(async (client) => 
      client.eval(script, keys.length, ...keys, ...args) as T
    );
  }

  getPoolStats() {
    return this.pool?.getStats() ?? null;
  }

  isReady(): boolean {
    return this.isConnected;
  }
}

export const cacheClient = DragonflyClient.getInstance();

export { DragonflyClient };
