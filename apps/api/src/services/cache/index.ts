export { cacheClient, DragonflyClient } from './client.js';
export { loadCacheConfig, CacheConfigSchema, TTL, CACHE_PREFIXES, type CacheConfig } from './config.js';
export { cacheKeys, CacheKeyGenerator, type KeyOptions } from './keys.js';
export {
  withRetry,
  CircuitBreaker,
  createCacheCircuitBreaker,
  CacheRetryError,
  isRetryableError,
  calculateDelay,
  sleep,
} from './retry.js';
export {
  cacheMiddleware,
  cacheResponseHook,
  cachePlugin,
  invalidateCache,
  invalidateUserCache,
  invalidateProjectCache,
  getCacheStats,
} from './middleware.js';
export { cacheInvalidator, CacheInvalidator, type InvalidationResult, type TaggedCacheOptions } from './invalidation.js';
export { cacheAnalytics, CacheAnalytics, type CacheMetrics, type CacheHealthStatus, type DailyStats } from './analytics.js';

export {
  sessionCache,
  SessionCache,
  type SessionData,
  type SessionOptions,
  rateLimiter,
  RateLimiter,
  RATE_LIMIT_PRESETS,
  type RateLimitResult,
  type RateLimitConfig,
  llmCache,
  LLMCache,
  type LLMCacheEntry,
  type LLMCacheOptions,
  githubCache,
  GitHubCache,
  type GitHubUser,
  type GitHubRepository,
  type GitHubInstallation,
  type CachedToken,
} from './strategies/index.js';

import { cacheClient } from './client.js';

export async function initializeCache(): Promise<boolean> {
  try {
    await cacheClient.connect();
    console.log('[Cache] Connected to Dragonfly/Redis successfully');
    return true;
  } catch (error) {
    console.error('[Cache] Failed to connect:', error);
    return false;
  }
}

export async function shutdownCache(): Promise<void> {
  try {
    await cacheClient.disconnect();
    console.log('[Cache] Disconnected from Dragonfly/Redis');
  } catch (error) {
    console.error('[Cache] Error during shutdown:', error);
  }
}

export function isCacheReady(): boolean {
  return cacheClient.isReady();
}
