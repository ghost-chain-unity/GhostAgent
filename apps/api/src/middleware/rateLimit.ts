import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

/**
 * Rate Limiting Middleware for Ghost Agent API
 * 
 * Implements sliding window counter algorithm with pluggable storage backend.
 * Currently uses in-memory Map store, designed for easy Dragonfly integration.
 * 
 * @see ADR-005 (Caching Strategy) for Dragonfly migration plan
 * @see ADR-013 (Security Baseline) for rate limiting requirements
 */

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (request: FastifyRequest) => string;
  skip?: (request: FastifyRequest) => boolean;
  message?: string;
}

/**
 * Internal record for tracking requests in a sliding window
 */
interface WindowRecord {
  count: number;
  startTime: number;
}

/**
 * Rate limit state returned after checking/incrementing
 */
export interface RateLimitState {
  isAllowed: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
}

/**
 * Storage interface for rate limit data
 * Designed for easy migration to Dragonfly/Redis
 * 
 * DRAGONFLY MIGRATION:
 * Replace InMemoryRateLimitStore with DragonflyRateLimitStore that:
 * - Uses HINCRBY for atomic counter increments
 * - Uses EXPIRE/PEXPIRE for TTL management
 * - Key format: ratelimit:api:{keyType}:{keyValue}:requests
 * - Stores: { currentCount: number, previousCount: number, windowStart: number }
 */
export interface RateLimitStore {
  get(key: string): Promise<WindowRecord | null>;
  set(key: string, record: WindowRecord, ttlMs: number): Promise<void>;
  increment(key: string, windowMs: number): Promise<{ currentCount: number; previousCount: number; windowStart: number }>;
  reset(key: string): Promise<void>;
  cleanup(): Promise<void>;
}

/**
 * In-Memory Rate Limit Store
 * Uses Map for storage with automatic TTL-based cleanup
 * 
 * DRAGONFLY MIGRATION NOTES:
 * This class will be replaced with DragonflyRateLimitStore that uses:
 * - ioredis client for Dragonfly connection
 * - HSET/HGET for storing sliding window data
 * - PEXPIRE for automatic TTL expiration
 * - Lua scripts for atomic increment operations
 */
export class InMemoryRateLimitStore implements RateLimitStore {
  private store: Map<string, { record: WindowRecord; previousRecord?: WindowRecord; expiresAt: number }>;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(cleanupIntervalMs: number = 60000) {
    this.store = new Map();
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, cleanupIntervalMs);
  }

  async get(key: string): Promise<WindowRecord | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.record;
  }

  async set(key: string, record: WindowRecord, ttlMs: number): Promise<void> {
    const existing = this.store.get(key);
    this.store.set(key, {
      record,
      previousRecord: existing?.record,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Atomically increment the counter for a sliding window
   * Returns current and previous window counts for sliding window calculation
   * 
   * DRAGONFLY IMPLEMENTATION:
   * Use Lua script for atomicity:
   * ```lua
   * local key = KEYS[1]
   * local windowMs = tonumber(ARGV[1])
   * local now = tonumber(ARGV[2])
   * local windowStart = math.floor(now / windowMs) * windowMs
   * local currentKey = key .. ':' .. windowStart
   * local previousKey = key .. ':' .. (windowStart - windowMs)
   * 
   * local currentCount = redis.call('INCR', currentKey)
   * redis.call('PEXPIRE', currentKey, windowMs * 2)
   * local previousCount = tonumber(redis.call('GET', previousKey) or '0')
   * 
   * return {currentCount, previousCount, windowStart}
   * ```
   */
  async increment(key: string, windowMs: number): Promise<{ currentCount: number; previousCount: number; windowStart: number }> {
    const now = Date.now();
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const windowKey = `${key}:${windowStart}`;
    const previousWindowKey = `${key}:${windowStart - windowMs}`;

    const currentEntry = this.store.get(windowKey);
    const previousEntry = this.store.get(previousWindowKey);

    let currentCount = 1;
    if (currentEntry && Date.now() <= currentEntry.expiresAt) {
      currentCount = currentEntry.record.count + 1;
    }

    this.store.set(windowKey, {
      record: { count: currentCount, startTime: windowStart },
      expiresAt: Date.now() + windowMs * 2,
    });

    const previousCount = previousEntry && Date.now() <= previousEntry.expiresAt 
      ? previousEntry.record.count 
      : 0;

    return { currentCount, previousCount, windowStart };
  }

  async reset(key: string): Promise<void> {
    for (const storeKey of this.store.keys()) {
      if (storeKey.startsWith(key)) {
        this.store.delete(storeKey);
      }
    }
  }

  async cleanup(): Promise<void> {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.store.clear();
  }

  getStats(): { size: number; keys: string[] } {
    return {
      size: this.store.size,
      keys: Array.from(this.store.keys()),
    };
  }
}

/**
 * Default rate limit configurations for different API endpoints
 * Based on ADR-013 Security Baseline requirements
 */
export const RateLimitPresets = {
  public: {
    windowMs: 60 * 1000,
    maxRequests: 30,
    message: 'Too many requests from this IP, please try again after a minute',
  } as RateLimitConfig,

  authenticated: {
    windowMs: 60 * 1000,
    maxRequests: 100,
    message: 'Rate limit exceeded for your account, please try again after a minute',
  } as RateLimitConfig,

  generation: {
    windowMs: 60 * 1000,
    maxRequests: 5,
    message: 'Generation rate limit exceeded. This is an expensive operation, please wait before trying again',
  } as RateLimitConfig,

  upload: {
    windowMs: 60 * 1000,
    maxRequests: 10,
    message: 'Upload rate limit exceeded, please try again after a minute',
  } as RateLimitConfig,
};

const globalStore = new InMemoryRateLimitStore();

/**
 * Extract rate limit key from request
 * Supports IP-based and API key-based rate limiting
 */
export function extractRateLimitKey(request: FastifyRequest, keyType: 'ip' | 'apiKey' | 'user' | 'combined' = 'ip'): string {
  const ip = request.ip || 
    request.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || 
    request.headers['x-real-ip']?.toString() ||
    'unknown';

  const apiKey = request.headers['x-api-key']?.toString();
  const userId = (request as any).user?.userId;

  switch (keyType) {
    case 'ip':
      return `ratelimit:ip:${ip}`;
    case 'apiKey':
      return apiKey ? `ratelimit:apikey:${apiKey}` : `ratelimit:ip:${ip}`;
    case 'user':
      return userId ? `ratelimit:user:${userId}` : `ratelimit:ip:${ip}`;
    case 'combined':
      if (userId) return `ratelimit:user:${userId}`;
      if (apiKey) return `ratelimit:apikey:${apiKey}`;
      return `ratelimit:ip:${ip}`;
    default:
      return `ratelimit:ip:${ip}`;
  }
}

/**
 * Sliding Window Rate Limiter
 * 
 * Uses sliding window counter algorithm for smooth rate limiting:
 * - More accurate than fixed window (prevents burst at window boundaries)
 * - More memory efficient than sliding log
 * - Combines counts from current and previous windows with time-based weighting
 * 
 * Formula: effectiveCount = previousCount * (1 - elapsedRatio) + currentCount
 * Where elapsedRatio = (now - windowStart) / windowMs
 */
export class SlidingWindowRateLimiter {
  private store: RateLimitStore;
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig, store?: RateLimitStore) {
    this.config = config;
    this.store = store || globalStore;
  }

  /**
   * Check if a request should be allowed and update counters
   * Returns rate limit state with remaining requests and reset time
   */
  async checkAndIncrement(key: string): Promise<RateLimitState> {
    const { windowMs, maxRequests } = this.config;
    const now = Date.now();

    const { currentCount, previousCount, windowStart } = await this.store.increment(key, windowMs);

    const elapsedInWindow = now - windowStart;
    const elapsedRatio = elapsedInWindow / windowMs;

    const weightedPreviousCount = previousCount * (1 - elapsedRatio);
    const effectiveCount = weightedPreviousCount + currentCount;

    const isAllowed = effectiveCount <= maxRequests;
    const remaining = Math.max(0, Math.floor(maxRequests - effectiveCount));
    const resetTime = windowStart + windowMs;

    const retryAfter = isAllowed 
      ? undefined 
      : Math.ceil((resetTime - now) / 1000);

    return {
      isAllowed,
      limit: maxRequests,
      remaining,
      resetTime,
      retryAfter,
    };
  }

  async reset(key: string): Promise<void> {
    await this.store.reset(key);
  }
}

/**
 * Create rate limiting middleware for Fastify
 * 
 * @param config - Rate limit configuration
 * @param keyType - How to identify clients ('ip', 'apiKey', 'user', 'combined')
 * @param store - Optional custom storage implementation
 * 
 * Usage:
 * ```typescript
 * app.addHook('preHandler', createRateLimitMiddleware(RateLimitPresets.public, 'ip'));
 * ```
 */
export function createRateLimitMiddleware(
  config: RateLimitConfig,
  keyType: 'ip' | 'apiKey' | 'user' | 'combined' = 'ip',
  store?: RateLimitStore
) {
  const limiter = new SlidingWindowRateLimiter(config, store);

  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (config.skip?.(request)) {
      return;
    }

    const key = config.keyGenerator 
      ? config.keyGenerator(request) 
      : extractRateLimitKey(request, keyType);

    const state = await limiter.checkAndIncrement(key);

    reply.header('X-RateLimit-Limit', state.limit.toString());
    reply.header('X-RateLimit-Remaining', state.remaining.toString());
    reply.header('X-RateLimit-Reset', Math.ceil(state.resetTime / 1000).toString());

    if (!state.isAllowed) {
      reply.header('Retry-After', state.retryAfter?.toString() || '60');
      
      return reply.code(429).send({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: config.message || 'Too many requests, please try again later',
          statusCode: 429,
          details: {
            limit: state.limit,
            remaining: state.remaining,
            resetTime: new Date(state.resetTime).toISOString(),
            retryAfter: state.retryAfter,
          },
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };
}

/**
 * Create rate limiting middleware with automatic key selection
 * Uses API key if present, falls back to IP
 */
export function createAdaptiveRateLimitMiddleware(
  authenticatedConfig: RateLimitConfig,
  publicConfig: RateLimitConfig,
  store?: RateLimitStore
) {
  const authLimiter = new SlidingWindowRateLimiter(authenticatedConfig, store);
  const publicLimiter = new SlidingWindowRateLimiter(publicConfig, store);

  return async (request: FastifyRequest, reply: FastifyReply) => {
    const apiKey = request.headers['x-api-key']?.toString();
    const userId = (request as any).user?.userId;
    const isAuthenticated = !!(apiKey || userId);

    const limiter = isAuthenticated ? authLimiter : publicLimiter;
    const config = isAuthenticated ? authenticatedConfig : publicConfig;
    const key = extractRateLimitKey(request, isAuthenticated ? 'combined' : 'ip');

    const state = await limiter.checkAndIncrement(key);

    reply.header('X-RateLimit-Limit', state.limit.toString());
    reply.header('X-RateLimit-Remaining', state.remaining.toString());
    reply.header('X-RateLimit-Reset', Math.ceil(state.resetTime / 1000).toString());

    if (!state.isAllowed) {
      reply.header('Retry-After', state.retryAfter?.toString() || '60');
      
      return reply.code(429).send({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: config.message || 'Too many requests, please try again later',
          statusCode: 429,
          details: {
            limit: state.limit,
            remaining: state.remaining,
            resetTime: new Date(state.resetTime).toISOString(),
            retryAfter: state.retryAfter,
          },
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };
}

/**
 * Fastify plugin for route-specific rate limiting
 * 
 * Usage:
 * ```typescript
 * app.register(rateLimitPlugin, { 
 *   preset: 'generation',
 *   keyType: 'combined'
 * });
 * ```
 */
export async function rateLimitPlugin(
  app: FastifyInstance,
  options: { 
    preset: keyof typeof RateLimitPresets; 
    keyType?: 'ip' | 'apiKey' | 'user' | 'combined';
    store?: RateLimitStore;
  }
) {
  const config = RateLimitPresets[options.preset];
  const middleware = createRateLimitMiddleware(config, options.keyType || 'ip', options.store);
  
  app.addHook('preHandler', middleware);
}

/**
 * Global rate limiting setup for entire API
 * Applies adaptive rate limiting based on authentication status
 */
export async function setupGlobalRateLimit(app: FastifyInstance, store?: RateLimitStore) {
  const adaptiveMiddleware = createAdaptiveRateLimitMiddleware(
    RateLimitPresets.authenticated,
    RateLimitPresets.public,
    store
  );

  app.addHook('preHandler', adaptiveMiddleware);

  app.log.info('✅ Global rate limiting enabled (sliding window, in-memory store)');
}

/**
 * Decorate Fastify instance with rate limiting utilities
 * Allows routes to apply specific rate limits
 */
export async function setupRateLimiting(
  app: FastifyInstance,
  options: { 
    preset: keyof typeof RateLimitPresets;
    store?: RateLimitStore;
  }
) {
  const config = RateLimitPresets[options.preset];

  app.decorate('rateLimitStore', options.store || globalStore);
  app.decorate('createRateLimiter', (customConfig?: Partial<RateLimitConfig>) => {
    return new SlidingWindowRateLimiter({ ...config, ...customConfig }, options.store || globalStore);
  });

  app.addHook('preHandler', async (request, reply) => {
    const key = extractRateLimitKey(request, 'combined');
    const limiter = new SlidingWindowRateLimiter(config, options.store || globalStore);
    const state = await limiter.checkAndIncrement(key);

    reply.header('X-RateLimit-Limit', state.limit.toString());
    reply.header('X-RateLimit-Remaining', state.remaining.toString());
    reply.header('X-RateLimit-Reset', Math.ceil(state.resetTime / 1000).toString());

    if (!state.isAllowed) {
      reply.header('Retry-After', state.retryAfter?.toString() || '60');
      
      return reply.code(429).send({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: config.message || 'Too many requests, please try again later',
          statusCode: 429,
          details: {
            limit: state.limit,
            remaining: state.remaining,
            resetTime: new Date(state.resetTime).toISOString(),
            retryAfter: state.retryAfter,
          },
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  });
}

export function getGlobalStore(): InMemoryRateLimitStore {
  return globalStore;
}

declare module 'fastify' {
  interface FastifyInstance {
    rateLimitStore: RateLimitStore;
    createRateLimiter: (config?: Partial<RateLimitConfig>) => SlidingWindowRateLimiter;
  }
}
