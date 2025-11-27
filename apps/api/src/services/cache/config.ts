import { z } from 'zod';

export const CacheConfigSchema = z.object({
  host: z.string().default('localhost'),
  port: z.number().default(6379),
  password: z.string().optional(),
  db: z.number().default(0),
  
  maxRetries: z.number().default(3),
  retryDelayMs: z.number().default(1000),
  
  connectTimeout: z.number().default(10000),
  commandTimeout: z.number().default(5000),
  
  maxPoolSize: z.number().default(10),
  minPoolSize: z.number().default(2),
  
  keyPrefix: z.string().default('ghost:'),
  
  enableTLS: z.boolean().default(false),
  
  enableCluster: z.boolean().default(false),
  clusterNodes: z.array(z.object({
    host: z.string(),
    port: z.number(),
  })).default([]),
});

export type CacheConfig = z.infer<typeof CacheConfigSchema>;

export const TTL = {
  SESSION: 3600 * 24,
  RATE_LIMIT: 60,
  LLM_RESPONSE: 3600 * 6,
  GITHUB_API: 300,
  PROJECT_METADATA: 3600,
  USER_PREFERENCES: 3600 * 24 * 7,
  GITHUB_TOKEN: 3600,
  WEBHOOK_DEDUP: 300,
} as const;

export const CACHE_PREFIXES = {
  SESSION: 'session:',
  RATE_LIMIT: 'ratelimit:',
  LLM: 'llm:',
  GITHUB: 'github:',
  PROJECT: 'project:',
  USER: 'user:',
  TOKEN: 'token:',
  WEBHOOK: 'webhook:',
  LOCK: 'lock:',
  ANALYTICS: 'analytics:',
} as const;

export function loadCacheConfig(): CacheConfig {
  const config: Partial<CacheConfig> = {
    host: process.env.DRAGONFLY_HOST || process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.DRAGONFLY_PORT || process.env.REDIS_PORT || '6379', 10),
    password: process.env.DRAGONFLY_PASSWORD || process.env.REDIS_PASSWORD,
    db: parseInt(process.env.DRAGONFLY_DB || '0', 10),
    maxRetries: parseInt(process.env.CACHE_MAX_RETRIES || '3', 10),
    retryDelayMs: parseInt(process.env.CACHE_RETRY_DELAY || '1000', 10),
    connectTimeout: parseInt(process.env.CACHE_CONNECT_TIMEOUT || '10000', 10),
    commandTimeout: parseInt(process.env.CACHE_COMMAND_TIMEOUT || '5000', 10),
    maxPoolSize: parseInt(process.env.CACHE_MAX_POOL_SIZE || '10', 10),
    minPoolSize: parseInt(process.env.CACHE_MIN_POOL_SIZE || '2', 10),
    keyPrefix: process.env.CACHE_KEY_PREFIX || 'ghost:',
    enableTLS: process.env.DRAGONFLY_TLS === 'true',
    enableCluster: process.env.DRAGONFLY_CLUSTER === 'true',
  };

  if (config.enableCluster && process.env.DRAGONFLY_CLUSTER_NODES) {
    try {
      config.clusterNodes = JSON.parse(process.env.DRAGONFLY_CLUSTER_NODES);
    } catch {
      config.clusterNodes = [];
    }
  }

  return CacheConfigSchema.parse(config);
}
