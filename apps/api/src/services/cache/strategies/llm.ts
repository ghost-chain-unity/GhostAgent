import { cacheClient } from '../client.js';
import { cacheKeys } from '../keys.js';
import { TTL } from '../config.js';
import { withRetry } from '../retry.js';

export interface LLMCacheEntry {
  modelId: string;
  prompt: string;
  response: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  parameters?: Record<string, unknown>;
  createdAt: number;
  expiresAt: number;
  hitCount: number;
}

export interface LLMCacheOptions {
  ttl?: number;
  minPromptLength?: number;
  maxCacheSize?: number;
  excludePatterns?: RegExp[];
}

const DEFAULT_OPTIONS: Required<LLMCacheOptions> = {
  ttl: TTL.LLM_RESPONSE,
  minPromptLength: 50,
  maxCacheSize: 100000,
  excludePatterns: [
    /current\s+(time|date|timestamp)/i,
    /today|yesterday|tomorrow/i,
    /right\s+now/i,
    /weather/i,
    /stock\s+price/i,
    /random/i,
  ],
};

class LLMCache {
  private options: Required<LLMCacheOptions>;

  constructor(options: LLMCacheOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  private shouldCache(prompt: string): boolean {
    if (prompt.length < this.options.minPromptLength) {
      return false;
    }

    for (const pattern of this.options.excludePatterns) {
      if (pattern.test(prompt)) {
        return false;
      }
    }

    return true;
  }

  async get(
    modelId: string,
    prompt: string,
    parameters?: Record<string, unknown>
  ): Promise<LLMCacheEntry | null> {
    if (!this.shouldCache(prompt)) {
      return null;
    }

    const promptHash = cacheKeys.llmPromptHash(prompt);
    const key = cacheKeys.llmResponse(modelId, promptHash, parameters);

    const entry = await withRetry(async () =>
      cacheClient.get<LLMCacheEntry>(key)
    );

    if (!entry) {
      return null;
    }

    if (entry.expiresAt < Date.now()) {
      await this.delete(modelId, prompt, parameters);
      return null;
    }

    await this.incrementHitCount(key, entry);

    return entry;
  }

  async set(
    modelId: string,
    prompt: string,
    response: string,
    options?: {
      parameters?: Record<string, unknown>;
      tokenUsage?: LLMCacheEntry['tokenUsage'];
      ttl?: number;
    }
  ): Promise<boolean> {
    if (!this.shouldCache(prompt)) {
      return false;
    }

    if (response.length > this.options.maxCacheSize) {
      return false;
    }

    const promptHash = cacheKeys.llmPromptHash(prompt);
    const key = cacheKeys.llmResponse(modelId, promptHash, options?.parameters);
    const ttl = options?.ttl ?? this.options.ttl;

    const entry: LLMCacheEntry = {
      modelId,
      prompt,
      response,
      tokenUsage: options?.tokenUsage,
      parameters: options?.parameters,
      createdAt: Date.now(),
      expiresAt: Date.now() + ttl * 1000,
      hitCount: 0,
    };

    await withRetry(async () => {
      await cacheClient.set(key, entry, ttl);
    });

    await this.trackCacheStats(modelId, 'set');

    return true;
  }

  async delete(
    modelId: string,
    prompt: string,
    parameters?: Record<string, unknown>
  ): Promise<boolean> {
    const promptHash = cacheKeys.llmPromptHash(prompt);
    const key = cacheKeys.llmResponse(modelId, promptHash, parameters);

    const result = await withRetry(async () => cacheClient.del(key));

    return result > 0;
  }

  async invalidateModel(modelId: string): Promise<number> {
    const pattern = `llm:v1:${modelId}:*`;
    const keys = await withRetry(async () => cacheClient.scan(pattern));

    let deleted = 0;
    for (const key of keys) {
      const result = await withRetry(async () => cacheClient.del(key));
      if (result > 0) deleted++;
    }

    return deleted;
  }

  async invalidateAll(): Promise<number> {
    const pattern = 'llm:*';
    const keys = await withRetry(async () => cacheClient.scan(pattern));

    let deleted = 0;
    for (const key of keys) {
      const result = await withRetry(async () => cacheClient.del(key));
      if (result > 0) deleted++;
    }

    return deleted;
  }

  private async incrementHitCount(
    key: string,
    entry: LLMCacheEntry
  ): Promise<void> {
    entry.hitCount++;
    const remainingTTL = Math.ceil((entry.expiresAt - Date.now()) / 1000);
    
    if (remainingTTL > 0) {
      await withRetry(async () => {
        await cacheClient.set(key, entry, remainingTTL);
      });
    }

    await this.trackCacheStats(entry.modelId, 'hit');
  }

  private async trackCacheStats(
    modelId: string,
    operation: 'hit' | 'miss' | 'set'
  ): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const statsKey = cacheKeys.analytics('llm_cache', today, modelId);

    try {
      await withRetry(async () => {
        const field = `${operation}s`;
        
        await cacheClient.execute(async (client) => {
          await client.hincrby(statsKey, field, 1);
          await client.expire(statsKey, 86400 * 7);
        });
      });
    } catch {
    }
  }

  async getStats(modelId?: string): Promise<{
    hits: number;
    misses: number;
    sets: number;
    hitRate: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const statsKey = cacheKeys.analytics('llm_cache', today, modelId ?? 'all');

    const stats = await withRetry(async () =>
      cacheClient.hgetall<Record<string, number>>(statsKey)
    );

    const hits = stats?.hits ?? 0;
    const misses = stats?.misses ?? 0;
    const sets = stats?.sets ?? 0;
    const total = hits + misses;

    return {
      hits,
      misses,
      sets,
      hitRate: total > 0 ? hits / total : 0,
    };
  }

  async warmCache(
    entries: Array<{
      modelId: string;
      prompt: string;
      response: string;
      parameters?: Record<string, unknown>;
    }>
  ): Promise<number> {
    let cached = 0;

    for (const entry of entries) {
      const success = await this.set(
        entry.modelId,
        entry.prompt,
        entry.response,
        { parameters: entry.parameters }
      );
      if (success) cached++;
    }

    return cached;
  }

  async getCacheSize(): Promise<number> {
    const pattern = 'llm:*';
    const keys = await withRetry(async () => cacheClient.scan(pattern));
    return keys.length;
  }

  async getPopularPrompts(limit: number = 10): Promise<LLMCacheEntry[]> {
    const pattern = 'llm:v1:*';
    const keys = await withRetry(async () => cacheClient.scan(pattern));

    const entries: LLMCacheEntry[] = [];
    for (const key of keys) {
      const entry = await withRetry(async () =>
        cacheClient.get<LLMCacheEntry>(key)
      );
      if (entry) {
        entries.push(entry);
      }
    }

    return entries
      .sort((a, b) => b.hitCount - a.hitCount)
      .slice(0, limit);
  }
}

export const llmCache = new LLMCache();

export { LLMCache };
