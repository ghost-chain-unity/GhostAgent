import { cacheClient } from './client.js';
import { cacheKeys } from './keys.js';
import { withRetry } from './retry.js';
import { CACHE_PREFIXES } from './config.js';

export interface CacheMetrics {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  errors: number;
  hitRate: number;
  avgLatencyMs: number;
}

export interface CacheHealthStatus {
  connected: boolean;
  poolStats: {
    total: number;
    available: number;
    inUse: number;
    pending: number;
  } | null;
  memoryUsage?: {
    used: number;
    peak: number;
    fragmentation: number;
  };
  uptime?: number;
}

export interface DailyStats {
  date: string;
  metrics: CacheMetrics;
}

class CacheAnalytics {
  private metricsKey = 'analytics:cache:metrics';
  private latencySamples: number[] = [];
  private maxSamples = 1000;

  async recordOperation(
    operation: 'hit' | 'miss' | 'set' | 'delete' | 'error',
    latencyMs: number
  ): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const key = cacheKeys.analytics('cache', today);

      await withRetry(async () => {
        const field = `${operation}s`;
        
        await cacheClient.execute(async (client) => {
          await client.hincrby(key, field, 1);
          await client.hincrbyfloat(key, 'totalLatency', latencyMs);
          await client.hincrby(key, 'operationCount', 1);
          await client.expire(key, 86400 * 7);
        });
      });

      this.latencySamples.push(latencyMs);
      if (this.latencySamples.length > this.maxSamples) {
        this.latencySamples.shift();
      }
    } catch {
    }
  }

  async getDailyMetrics(date?: string): Promise<CacheMetrics> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const key = cacheKeys.analytics('cache', targetDate);

    const rawMetrics = await withRetry(async () =>
      cacheClient.hgetall<Record<string, string | number>>(key)
    );

    if (!rawMetrics) {
      return {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        errors: 0,
        hitRate: 0,
        avgLatencyMs: 0,
      };
    }

    const toNumber = (val: string | number | undefined): number => {
      if (val === undefined) return 0;
      if (typeof val === 'number') return val;
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    };

    const hits = toNumber(rawMetrics.hits);
    const misses = toNumber(rawMetrics.misses);
    const sets = toNumber(rawMetrics.sets);
    const deletes = toNumber(rawMetrics.deletes);
    const errors = toNumber(rawMetrics.errors);
    const totalLatency = toNumber(rawMetrics.totalLatency);
    const operationCount = toNumber(rawMetrics.operationCount);
    const total = hits + misses;

    return {
      hits,
      misses,
      sets,
      deletes,
      errors,
      hitRate: total > 0 ? hits / total : 0,
      avgLatencyMs: operationCount > 0 ? totalLatency / operationCount : 0,
    };
  }

  async getWeeklyMetrics(): Promise<DailyStats[]> {
    const stats: DailyStats[] = [];
    const today = new Date();

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const metrics = await this.getDailyMetrics(dateStr);
      stats.push({ date: dateStr, metrics });
    }

    return stats;
  }

  async getHealthStatus(): Promise<CacheHealthStatus> {
    const poolStats = cacheClient.getPoolStats();
    const connected = cacheClient.isReady();

    const status: CacheHealthStatus = {
      connected,
      poolStats,
    };

    if (connected) {
      try {
        const info = await withRetry(async () =>
          cacheClient.execute(async (client) => {
            if ('info' in client && typeof client.info === 'function') {
              return client.info('memory');
            }
            return null;
          })
        );

        if (info && typeof info === 'string') {
          const usedMatch = info.match(/used_memory:(\d+)/);
          const peakMatch = info.match(/used_memory_peak:(\d+)/);
          const fragMatch = info.match(/mem_fragmentation_ratio:([\d.]+)/);

          if (usedMatch || peakMatch) {
            status.memoryUsage = {
              used: usedMatch ? parseInt(usedMatch[1], 10) : 0,
              peak: peakMatch ? parseInt(peakMatch[1], 10) : 0,
              fragmentation: fragMatch ? parseFloat(fragMatch[1]) : 1,
            };
          }
        }

        const uptimeInfo = await withRetry(async () =>
          cacheClient.execute(async (client) => {
            if ('info' in client && typeof client.info === 'function') {
              return client.info('server');
            }
            return null;
          })
        );

        if (uptimeInfo && typeof uptimeInfo === 'string') {
          const uptimeMatch = uptimeInfo.match(/uptime_in_seconds:(\d+)/);
          if (uptimeMatch) {
            status.uptime = parseInt(uptimeMatch[1], 10);
          }
        }
      } catch {
      }
    }

    return status;
  }

  async getKeyStats(): Promise<{
    byPrefix: Record<string, number>;
    total: number;
  }> {
    const stats: Record<string, number> = {};
    let total = 0;

    for (const [name, prefix] of Object.entries(CACHE_PREFIXES)) {
      try {
        const keys = await withRetry(async () => cacheClient.scan(`${prefix}*`));
        stats[name] = keys.length;
        total += keys.length;
      } catch {
        stats[name] = 0;
      }
    }

    return { byPrefix: stats, total };
  }

  getAverageLatency(): number {
    if (this.latencySamples.length === 0) return 0;
    const sum = this.latencySamples.reduce((a, b) => a + b, 0);
    return sum / this.latencySamples.length;
  }

  getP95Latency(): number {
    if (this.latencySamples.length === 0) return 0;
    const sorted = [...this.latencySamples].sort((a, b) => a - b);
    const index = Math.floor(sorted.length * 0.95);
    return sorted[index] || 0;
  }

  getP99Latency(): number {
    if (this.latencySamples.length === 0) return 0;
    const sorted = [...this.latencySamples].sort((a, b) => a - b);
    const index = Math.floor(sorted.length * 0.99);
    return sorted[index] || 0;
  }

  async getFullReport(): Promise<{
    health: CacheHealthStatus;
    todayMetrics: CacheMetrics;
    weeklyStats: DailyStats[];
    keyStats: { byPrefix: Record<string, number>; total: number };
    latencyStats: {
      average: number;
      p95: number;
      p99: number;
      samples: number;
    };
  }> {
    const [health, todayMetrics, weeklyStats, keyStats] = await Promise.all([
      this.getHealthStatus(),
      this.getDailyMetrics(),
      this.getWeeklyMetrics(),
      this.getKeyStats(),
    ]);

    return {
      health,
      todayMetrics,
      weeklyStats,
      keyStats,
      latencyStats: {
        average: this.getAverageLatency(),
        p95: this.getP95Latency(),
        p99: this.getP99Latency(),
        samples: this.latencySamples.length,
      },
    };
  }

  async resetMetrics(): Promise<void> {
    const pattern = 'analytics:cache:*';
    const keys = await withRetry(async () => cacheClient.scan(pattern));
    
    for (const key of keys) {
      await withRetry(async () => cacheClient.del(key));
    }

    this.latencySamples = [];
  }
}

export const cacheAnalytics = new CacheAnalytics();

export { CacheAnalytics };
