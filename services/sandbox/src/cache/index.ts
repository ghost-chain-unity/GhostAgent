export {
  ResultCache,
  createResultCache,
} from './result-cache.js';

export {
  CacheKeyGenerator,
  cacheKeyGenerator,
  generateCacheKey,
  generateCacheKeyFromJob,
  hashContent,
  hashFiles,
  hashCommand,
  hashEnv,
  parseCacheKey,
  isCacheKeyValid,
} from './cache-key.js';

export type {
  CacheConfig,
  CacheMetadata,
  CachedResult,
  CacheStats,
  CacheEntry,
  CacheKeyInput,
  CacheKeyOptions,
  EvictionPolicy,
} from './types.js';

export {
  DEFAULT_CACHE_CONFIG,
  DEFAULT_KEY_OPTIONS,
} from './types.js';
