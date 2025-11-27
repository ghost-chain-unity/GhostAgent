import { cacheClient } from './client.js';
import { cacheKeys, CacheKeyGenerator } from './keys.js';
import { withRetry } from './retry.js';
import { CACHE_PREFIXES } from './config.js';

export interface InvalidationResult {
  pattern: string;
  keysDeleted: number;
  duration: number;
}

export interface TaggedCacheOptions {
  tags: string[];
  ttl?: number;
}

class CacheInvalidator {
  private tagPrefix = 'tag:';

  async invalidateByPattern(pattern: string): Promise<InvalidationResult> {
    const startTime = Date.now();
    
    const keys = await withRetry(async () => cacheClient.scan(pattern));
    
    let deleted = 0;
    for (const key of keys) {
      const result = await withRetry(async () => cacheClient.del(key));
      if (result > 0) deleted++;
    }

    return {
      pattern,
      keysDeleted: deleted,
      duration: Date.now() - startTime,
    };
  }

  async invalidateByPrefix(prefix: string): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${prefix}*`);
  }

  async invalidateMultiple(patterns: string[]): Promise<InvalidationResult[]> {
    const results: InvalidationResult[] = [];
    
    for (const pattern of patterns) {
      const result = await this.invalidateByPattern(pattern);
      results.push(result);
    }

    return results;
  }

  async setWithTags(
    key: string,
    value: unknown,
    options: TaggedCacheOptions
  ): Promise<void> {
    await withRetry(async () => {
      await cacheClient.set(key, value, options.ttl);
    });

    for (const tag of options.tags) {
      const tagKey = `${this.tagPrefix}${tag}`;
      const taggedKeys = await withRetry(async () =>
        cacheClient.get<string[]>(tagKey)
      ) ?? [];
      
      if (!taggedKeys.includes(key)) {
        taggedKeys.push(key);
        await withRetry(async () => {
          await cacheClient.set(tagKey, taggedKeys, options.ttl);
        });
      }
    }
  }

  async invalidateByTag(tag: string): Promise<InvalidationResult> {
    const startTime = Date.now();
    const tagKey = `${this.tagPrefix}${tag}`;
    
    const taggedKeys = await withRetry(async () =>
      cacheClient.get<string[]>(tagKey)
    ) ?? [];

    let deleted = 0;
    for (const key of taggedKeys) {
      const result = await withRetry(async () => cacheClient.del(key));
      if (result > 0) deleted++;
    }

    await withRetry(async () => cacheClient.del(tagKey));

    return {
      pattern: `tag:${tag}`,
      keysDeleted: deleted,
      duration: Date.now() - startTime,
    };
  }

  async invalidateByTags(tags: string[]): Promise<InvalidationResult[]> {
    const results: InvalidationResult[] = [];
    
    for (const tag of tags) {
      const result = await this.invalidateByTag(tag);
      results.push(result);
    }

    return results;
  }

  async invalidateUser(userId: string): Promise<InvalidationResult[]> {
    const patterns = [
      `${CACHE_PREFIXES.SESSION}*${userId}*`,
      `${CACHE_PREFIXES.USER}*${userId}*`,
      `${CACHE_PREFIXES.RATE_LIMIT}*${userId}*`,
      `${CACHE_PREFIXES.PROJECT}*${userId}*`,
    ];

    return this.invalidateMultiple(patterns);
  }

  async invalidateProject(projectId: string): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${CACHE_PREFIXES.PROJECT}*${projectId}*`);
  }

  async invalidateGitHubRepo(owner: string, repo: string): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${CACHE_PREFIXES.GITHUB}repo:${owner}:${repo}*`);
  }

  async invalidateGitHubUser(userId: string): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${CACHE_PREFIXES.GITHUB}user:${userId}*`);
  }

  async invalidateGitHubInstallation(
    installationId: string | number
  ): Promise<InvalidationResult[]> {
    const patterns = [
      `${CACHE_PREFIXES.GITHUB}installation:${installationId}*`,
      `${CACHE_PREFIXES.TOKEN}github:${installationId}*`,
    ];

    return this.invalidateMultiple(patterns);
  }

  async invalidateLLMModel(modelId: string): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${CACHE_PREFIXES.LLM}v1:${modelId}:*`);
  }

  async invalidateAllLLM(): Promise<InvalidationResult> {
    return this.invalidateByPattern(`${CACHE_PREFIXES.LLM}*`);
  }

  async invalidateRateLimits(identifier?: string): Promise<InvalidationResult> {
    const pattern = identifier
      ? `${CACHE_PREFIXES.RATE_LIMIT}*${identifier}*`
      : `${CACHE_PREFIXES.RATE_LIMIT}*`;
    
    return this.invalidateByPattern(pattern);
  }

  async invalidateAll(): Promise<InvalidationResult[]> {
    const prefixes = Object.values(CACHE_PREFIXES);
    const results: InvalidationResult[] = [];

    for (const prefix of prefixes) {
      const result = await this.invalidateByPrefix(prefix);
      results.push(result);
    }

    return results;
  }

  async scheduleInvalidation(
    pattern: string,
    delayMs: number
  ): Promise<NodeJS.Timeout> {
    return setTimeout(async () => {
      await this.invalidateByPattern(pattern);
    }, delayMs);
  }

  async getKeysByPrefix(prefix: string): Promise<string[]> {
    return withRetry(async () => cacheClient.scan(`${prefix}*`));
  }

  async countKeysByPrefix(prefix: string): Promise<number> {
    const keys = await this.getKeysByPrefix(prefix);
    return keys.length;
  }

  async getInvalidationStats(): Promise<{
    byPrefix: Record<string, number>;
    total: number;
  }> {
    const stats: Record<string, number> = {};
    let total = 0;

    for (const [name, prefix] of Object.entries(CACHE_PREFIXES)) {
      const count = await this.countKeysByPrefix(prefix);
      stats[name] = count;
      total += count;
    }

    return { byPrefix: stats, total };
  }
}

export const cacheInvalidator = new CacheInvalidator();

export { CacheInvalidator };
