import { FastifyRequest, FastifyReply, FastifyPluginCallback } from 'fastify';
import { cacheClient } from './client.js';
import { cacheKeys } from './keys.js';
import { withRetry, CircuitBreaker, createCacheCircuitBreaker } from './retry.js';
import { TTL } from './config.js';

interface CacheMiddlewareOptions {
  ttl?: number;
  keyGenerator?: (req: FastifyRequest) => string;
  shouldCache?: (req: FastifyRequest, reply: FastifyReply) => boolean;
  onCacheHit?: (req: FastifyRequest, cachedData: unknown) => void;
  onCacheMiss?: (req: FastifyRequest) => void;
  onCacheError?: (req: FastifyRequest, error: Error) => void;
}

const circuitBreaker = createCacheCircuitBreaker();

function defaultKeyGenerator(req: FastifyRequest): string {
  const url = req.url;
  const method = req.method;
  const userId = (req as FastifyRequest & { user?: { id?: string } }).user?.id || 'anonymous';
  
  return cacheKeys.custom([method, userId, url], { prefix: 'api:' });
}

function defaultShouldCache(req: FastifyRequest, reply: FastifyReply): boolean {
  if (req.method !== 'GET') return false;
  const statusCode = reply.statusCode || 200;
  return statusCode >= 200 && statusCode < 300;
}

function isSerializable(payload: unknown): boolean {
  if (payload === null || payload === undefined) return true;
  if (typeof payload === 'string' || typeof payload === 'number' || typeof payload === 'boolean') return true;
  if (Buffer.isBuffer(payload)) return false;
  if (typeof payload === 'object') {
    try {
      JSON.stringify(payload);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function cacheMiddleware(options: CacheMiddlewareOptions = {}) {
  const {
    ttl = 300,
    keyGenerator = defaultKeyGenerator,
    shouldCache = defaultShouldCache,
    onCacheHit,
    onCacheMiss,
    onCacheError,
  } = options;

  return async function handler(
    req: FastifyRequest,
    reply: FastifyReply
  ): Promise<unknown> {
    if (!cacheClient.isReady()) {
      return;
    }

    if (req.method !== 'GET') {
      return;
    }

    const cacheKey = keyGenerator(req);
    const startTime = Date.now();

    try {
      const cachedData = await circuitBreaker.execute(() =>
        withRetry(async () => cacheClient.get(cacheKey), { maxRetries: 1 })
      );

      if (cachedData !== null) {
        onCacheHit?.(req, cachedData);
        reply.header('X-Cache', 'HIT');
        reply.header('X-Cache-Key', cacheKey);
        reply.header('X-Cache-Age', String(Math.floor((Date.now() - startTime) / 1000)));
        return reply.send(cachedData);
      }

      onCacheMiss?.(req);
      reply.header('X-Cache', 'MISS');
    } catch (error) {
      onCacheError?.(req, error instanceof Error ? error : new Error(String(error)));
      reply.header('X-Cache', 'ERROR');
    }

    (req as FastifyRequest & { cacheKey?: string; cacheTtl?: number }).cacheKey = cacheKey;
    (req as FastifyRequest & { cacheKey?: string; cacheTtl?: number }).cacheTtl = ttl;
  };
}

export function cacheResponseHook(shouldCache: (req: FastifyRequest, reply: FastifyReply) => boolean = defaultShouldCache) {
  return async (
    req: FastifyRequest,
    reply: FastifyReply,
    payload: unknown
  ): Promise<unknown> => {
    const cacheKey = (req as FastifyRequest & { cacheKey?: string }).cacheKey;
    const cacheTtl = (req as FastifyRequest & { cacheKey?: string; cacheTtl?: number }).cacheTtl;

    if (!cacheKey || !cacheClient.isReady()) {
      return payload;
    }

    if (!shouldCache(req, reply)) {
      return payload;
    }

    if (reply.getHeader('X-Cache') === 'HIT') {
      return payload;
    }

    if (!isSerializable(payload)) {
      return payload;
    }

    try {
      await circuitBreaker.execute(() =>
        withRetry(async () => cacheClient.set(cacheKey, payload, cacheTtl), { maxRetries: 1 })
      );
    } catch {
    }

    return payload;
  };
}

interface CacheRouteOptions {
  prefix?: string;
  ttl?: number;
  methods?: string[];
}

export const cachePlugin: FastifyPluginCallback<CacheRouteOptions> = (
  fastify,
  opts,
  done
) => {
  const { prefix = '', ttl = 300, methods = ['GET'] } = opts;

  fastify.addHook('preHandler', async (req, reply) => {
    if (!methods.includes(req.method)) {
      return;
    }

    if (!cacheClient.isReady()) {
      return;
    }

    const cacheKey = cacheKeys.custom([req.method, req.url], { prefix });

    try {
      const cached = await cacheClient.get(cacheKey);
      if (cached !== null) {
        reply.header('X-Cache', 'HIT');
        reply.send(cached);
      }
    } catch {
    }
  });

  fastify.addHook('onSend', async (req, reply, payload) => {
    if (!methods.includes(req.method)) {
      return payload;
    }

    if (!cacheClient.isReady()) {
      return payload;
    }

    if (reply.statusCode < 200 || reply.statusCode >= 300) {
      return payload;
    }

    if (reply.getHeader('X-Cache') === 'HIT') {
      return payload;
    }

    const cacheKey = cacheKeys.custom([req.method, req.url], { prefix });

    try {
      await cacheClient.set(cacheKey, payload, ttl);
    } catch {
    }

    return payload;
  });

  done();
};

export async function invalidateCache(pattern: string): Promise<number> {
  if (!cacheClient.isReady()) {
    return 0;
  }

  const keys = await cacheClient.scan(pattern);
  let deleted = 0;

  for (const key of keys) {
    await cacheClient.del(key);
    deleted++;
  }

  return deleted;
}

export async function invalidateUserCache(userId: string): Promise<number> {
  return invalidateCache(`*${userId}*`);
}

export async function invalidateProjectCache(projectId: string): Promise<number> {
  return invalidateCache(`project:*${projectId}*`);
}

export function getCacheStats() {
  return {
    circuitBreaker: circuitBreaker.getStats(),
    pool: cacheClient.getPoolStats(),
    isReady: cacheClient.isReady(),
  };
}
