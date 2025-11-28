import type { SandboxResult, SandboxFile, SupportedLanguage } from '../types/index.js';

export type EvictionPolicy = 'lru' | 'fifo' | 'lfu';

export interface CacheConfig {
  maxSize: number;
  ttlMs: number;
  evictionPolicy: EvictionPolicy;
  enableStats: boolean;
}

export interface CacheMetadata {
  cachedAt: Date;
  expiresAt: Date;
  hitCount: number;
  cacheKey: string;
  fromCache: boolean;
}

export interface CachedResult {
  result: SandboxResult;
  cacheMetadata: CacheMetadata;
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  size: number;
  maxSize: number;
  evictions: number;
  expirations: number;
  totalRequests: number;
  averageHitCount: number;
}

export interface CacheEntry {
  result: SandboxResult;
  cachedAt: Date;
  expiresAt: Date;
  hitCount: number;
  lastAccessedAt: Date;
  accessCount: number;
}

export interface CacheKeyInput {
  files: SandboxFile[];
  command: string[];
  language?: SupportedLanguage;
  env?: Record<string, string>;
}

export interface CacheKeyOptions {
  includeEnv: boolean;
  version: string;
}

export const DEFAULT_CACHE_CONFIG: CacheConfig = {
  maxSize: 1000,
  ttlMs: 5 * 60 * 1000,
  evictionPolicy: 'lru',
  enableStats: true,
};

export const DEFAULT_KEY_OPTIONS: CacheKeyOptions = {
  includeEnv: false,
  version: 'v1',
};
