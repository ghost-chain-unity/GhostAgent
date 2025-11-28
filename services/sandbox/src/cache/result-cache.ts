import type { SandboxResult, SandboxFile, SupportedLanguage } from '../types/index.js';
import type {
  CacheConfig,
  CacheEntry,
  CachedResult,
  CacheStats,
  CacheMetadata,
  EvictionPolicy,
} from './types.js';
import { DEFAULT_CACHE_CONFIG } from './types.js';
import { generateCacheKeyFromJob, CacheKeyGenerator } from './cache-key.js';
import type { Logger } from 'pino';

interface ResultCacheOptions {
  config?: Partial<CacheConfig>;
  logger?: Logger;
}

export class ResultCache {
  private readonly cache: Map<string, CacheEntry>;
  private readonly config: CacheConfig;
  private readonly keyGenerator: CacheKeyGenerator;
  private readonly logger?: Logger;
  
  private stats: {
    hits: number;
    misses: number;
    evictions: number;
    expirations: number;
  };

  constructor(options: ResultCacheOptions = {}) {
    this.config = { ...DEFAULT_CACHE_CONFIG, ...options.config };
    this.cache = new Map();
    this.keyGenerator = new CacheKeyGenerator();
    this.logger = options.logger;
    
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      expirations: 0,
    };
  }

  get(
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>
  ): CachedResult | null {
    const key = this.keyGenerator.generateFromJob(files, command, language, env);
    return this.getByKey(key);
  }

  getByKey(key: string): CachedResult | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      this.logger?.debug({ key }, 'Cache miss');
      return null;
    }

    const now = new Date();
    if (now > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.expirations++;
      this.logger?.debug({ key }, 'Cache entry expired');
      return null;
    }

    entry.hitCount++;
    entry.lastAccessedAt = now;
    entry.accessCount++;

    if (this.config.evictionPolicy === 'lru') {
      this.cache.delete(key);
      this.cache.set(key, entry);
    }

    this.stats.hits++;
    this.logger?.debug({ key, hitCount: entry.hitCount }, 'Cache hit');

    const cacheMetadata: CacheMetadata = {
      cachedAt: entry.cachedAt,
      expiresAt: entry.expiresAt,
      hitCount: entry.hitCount,
      cacheKey: key,
      fromCache: true,
    };

    return {
      result: entry.result,
      cacheMetadata,
    };
  }

  set(
    result: SandboxResult,
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>,
    ttlMs?: number
  ): string {
    const key = this.keyGenerator.generateFromJob(files, command, language, env);
    return this.setByKey(key, result, ttlMs);
  }

  setByKey(key: string, result: SandboxResult, ttlMs?: number): string {
    if (this.cache.size >= this.config.maxSize) {
      this.evict();
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + (ttlMs ?? this.config.ttlMs));

    const entry: CacheEntry = {
      result,
      cachedAt: now,
      expiresAt,
      hitCount: 0,
      lastAccessedAt: now,
      accessCount: 0,
    };

    this.cache.set(key, entry);
    this.logger?.debug({ key, expiresAt }, 'Cache entry set');

    return key;
  }

  has(
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>
  ): boolean {
    const key = this.keyGenerator.generateFromJob(files, command, language, env);
    return this.hasByKey(key);
  }

  hasByKey(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) {
      return false;
    }

    if (new Date() > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.expirations++;
      return false;
    }

    return true;
  }

  delete(
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>
  ): boolean {
    const key = this.keyGenerator.generateFromJob(files, command, language, env);
    return this.deleteByKey(key);
  }

  deleteByKey(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.logger?.debug({ key }, 'Cache entry deleted');
    }
    return deleted;
  }

  clear(): void {
    const size = this.cache.size;
    this.cache.clear();
    this.logger?.info({ clearedEntries: size }, 'Cache cleared');
  }

  getStats(): CacheStats {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;

    let totalHitCount = 0;
    for (const entry of this.cache.values()) {
      totalHitCount += entry.hitCount;
    }
    const averageHitCount = this.cache.size > 0 ? totalHitCount / this.cache.size : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate,
      size: this.cache.size,
      maxSize: this.config.maxSize,
      evictions: this.stats.evictions,
      expirations: this.stats.expirations,
      totalRequests,
      averageHitCount,
    };
  }

  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      expirations: 0,
    };
    this.logger?.debug('Cache stats reset');
  }

  size(): number {
    return this.cache.size;
  }

  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  pruneExpired(): number {
    const now = new Date();
    let pruned = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        pruned++;
        this.stats.expirations++;
      }
    }

    if (pruned > 0) {
      this.logger?.debug({ pruned }, 'Pruned expired entries');
    }

    return pruned;
  }

  private evict(): void {
    if (this.cache.size === 0) {
      return;
    }

    let keyToEvict: string | null = null;

    switch (this.config.evictionPolicy) {
      case 'lru':
        keyToEvict = this.findLruKey();
        break;
      case 'fifo':
        keyToEvict = this.findFifoKey();
        break;
      case 'lfu':
        keyToEvict = this.findLfuKey();
        break;
    }

    if (keyToEvict) {
      this.cache.delete(keyToEvict);
      this.stats.evictions++;
      this.logger?.debug({ key: keyToEvict, policy: this.config.evictionPolicy }, 'Cache entry evicted');
    }
  }

  private findLruKey(): string | null {
    const firstKey = this.cache.keys().next().value;
    return firstKey ?? null;
  }

  private findFifoKey(): string | null {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      const time = entry.cachedAt.getTime();
      if (time < oldestTime) {
        oldestTime = time;
        oldestKey = key;
      }
    }

    return oldestKey;
  }

  private findLfuKey(): string | null {
    let lfuKey: string | null = null;
    let minAccessCount = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.accessCount < minAccessCount) {
        minAccessCount = entry.accessCount;
        lfuKey = key;
      }
    }

    return lfuKey;
  }

  getConfig(): CacheConfig {
    return { ...this.config };
  }

  updateConfig(config: Partial<CacheConfig>): void {
    Object.assign(this.config, config);
    this.logger?.info({ config: this.config }, 'Cache config updated');
  }

  generateKey(
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>
  ): string {
    return this.keyGenerator.generateFromJob(files, command, language, env);
  }
}

export function createResultCache(options: ResultCacheOptions = {}): ResultCache {
  return new ResultCache(options);
}
