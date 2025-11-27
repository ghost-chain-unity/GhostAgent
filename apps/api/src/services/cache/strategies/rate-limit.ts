import { cacheClient } from '../client.js';
import { cacheKeys } from '../keys.js';
import { TTL } from '../config.js';
import { withRetry } from '../retry.js';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
}

export interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
  blockDurationSeconds?: number;
}

export const RATE_LIMIT_PRESETS: Record<string, RateLimitConfig> = {
  api_default: { limit: 100, windowSeconds: 60 },
  api_burst: { limit: 20, windowSeconds: 1 },
  llm_generation: { limit: 10, windowSeconds: 60 },
  github_api: { limit: 30, windowSeconds: 60 },
  auth_login: { limit: 5, windowSeconds: 300, blockDurationSeconds: 900 },
  auth_signup: { limit: 3, windowSeconds: 3600 },
  project_create: { limit: 10, windowSeconds: 3600 },
  webhook: { limit: 100, windowSeconds: 60 },
};

class RateLimiter {
  private readonly slidingWindowScript = `
    local key = KEYS[1]
    local now = tonumber(ARGV[1])
    local window = tonumber(ARGV[2])
    local limit = tonumber(ARGV[3])
    
    local windowStart = now - window * 1000
    
    redis.call('ZREMRANGEBYSCORE', key, '-inf', windowStart)
    
    local count = redis.call('ZCARD', key)
    
    if count < limit then
      redis.call('ZADD', key, now, now .. ':' .. math.random())
      redis.call('PEXPIRE', key, window * 1000)
      return {1, limit, limit - count - 1}
    else
      local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
      local resetAt = oldest[2] and (tonumber(oldest[2]) + window * 1000) or (now + window * 1000)
      return {0, limit, 0, resetAt}
    end
  `;

  async checkLimit(
    identifier: string,
    action: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const key = cacheKeys.rateLimit(identifier, action);
    const now = Date.now();

    const blockKey = `${key}:blocked`;
    const isBlocked = await withRetry(async () => cacheClient.exists(blockKey));
    
    if (isBlocked) {
      const blockTTL = await withRetry(async () => cacheClient.ttl(blockKey));
      return {
        allowed: false,
        limit: config.limit,
        remaining: 0,
        resetAt: now + blockTTL * 1000,
        retryAfter: blockTTL,
      };
    }

    try {
      const result = await withRetry(async () =>
        cacheClient.eval<number[]>(
          this.slidingWindowScript,
          [key],
          [now, config.windowSeconds, config.limit]
        )
      );

      const [allowed, limit, remaining, resetAt] = result;

      if (!allowed && config.blockDurationSeconds) {
        await withRetry(async () =>
          cacheClient.set(blockKey, '1', config.blockDurationSeconds!)
        );
      }

      return {
        allowed: allowed === 1,
        limit,
        remaining: Math.max(0, remaining),
        resetAt: resetAt || now + config.windowSeconds * 1000,
        retryAfter: allowed ? undefined : Math.ceil((resetAt - now) / 1000),
      };
    } catch {
      return await this.checkLimitFallback(identifier, action, config);
    }
  }

  private async checkLimitFallback(
    identifier: string,
    action: string,
    config: RateLimitConfig
  ): Promise<RateLimitResult> {
    const key = cacheKeys.rateLimit(identifier, action, 'simple');
    const now = Date.now();

    const count = await withRetry(async () => cacheClient.incr(key));
    
    if (count === 1) {
      await withRetry(async () => 
        cacheClient.expire(key, config.windowSeconds)
      );
    }

    const ttl = await withRetry(async () => cacheClient.ttl(key));
    const resetAt = now + ttl * 1000;

    return {
      allowed: count <= config.limit,
      limit: config.limit,
      remaining: Math.max(0, config.limit - count),
      resetAt,
      retryAfter: count > config.limit ? ttl : undefined,
    };
  }

  async getUsage(identifier: string, action: string): Promise<number> {
    const key = cacheKeys.rateLimit(identifier, action);
    
    const count = await withRetry(async () => {
      const keys = await cacheClient.keys(`${key}*`);
      let total = 0;
      for (const k of keys) {
        const val = await cacheClient.get<number>(k);
        if (typeof val === 'number') total += val;
      }
      return total;
    });

    return count;
  }

  async resetLimit(identifier: string, action: string): Promise<void> {
    const key = cacheKeys.rateLimit(identifier, action);
    const blockKey = `${key}:blocked`;
    
    await withRetry(async () => {
      await cacheClient.del(key);
      await cacheClient.del(blockKey);
    });
  }

  async unblock(identifier: string, action: string): Promise<void> {
    const key = cacheKeys.rateLimit(identifier, action);
    const blockKey = `${key}:blocked`;
    
    await withRetry(async () => cacheClient.del(blockKey));
  }

  async isBlocked(identifier: string, action: string): Promise<boolean> {
    const key = cacheKeys.rateLimit(identifier, action);
    const blockKey = `${key}:blocked`;
    
    return withRetry(async () => cacheClient.exists(blockKey));
  }

  async getBlockTTL(identifier: string, action: string): Promise<number> {
    const key = cacheKeys.rateLimit(identifier, action);
    const blockKey = `${key}:blocked`;
    
    return withRetry(async () => cacheClient.ttl(blockKey));
  }

  createChecker(config: RateLimitConfig) {
    return async (identifier: string, action: string): Promise<RateLimitResult> => {
      return this.checkLimit(identifier, action, config);
    };
  }

  getPreset(name: keyof typeof RATE_LIMIT_PRESETS): RateLimitConfig {
    return RATE_LIMIT_PRESETS[name];
  }
}

export const rateLimiter = new RateLimiter();

export { RateLimiter };
