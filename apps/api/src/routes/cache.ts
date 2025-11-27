import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  cacheClient,
  cacheAnalytics,
  cacheInvalidator,
  getCacheStats,
  isCacheReady,
} from '../services/cache/index.js';

interface InvalidateParams {
  pattern?: string;
  prefix?: string;
  tag?: string;
  type?: 'user' | 'project' | 'github' | 'llm';
  id?: string;
}

interface StatsQuery {
  date?: string;
  detailed?: string;
}

export async function cacheRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get('/api/v1/cache/health', async (_req: FastifyRequest, reply: FastifyReply) => {
    const health = await cacheAnalytics.getHealthStatus();
    const stats = getCacheStats();

    reply.send({
      success: true,
      data: {
        connected: health.connected,
        ready: isCacheReady(),
        pool: stats.pool,
        circuitBreaker: stats.circuitBreaker,
        memory: health.memoryUsage,
        uptime: health.uptime,
      },
    });
  });

  fastify.get<{ Querystring: StatsQuery }>(
    '/api/v1/cache/stats',
    async (req: FastifyRequest<{ Querystring: StatsQuery }>, reply: FastifyReply) => {
      const { date, detailed } = req.query;
      
      if (detailed === 'true') {
        const report = await cacheAnalytics.getFullReport();
        return reply.send({
          success: true,
          data: report,
        });
      }

      const metrics = await cacheAnalytics.getDailyMetrics(date);
      const keyStats = await cacheAnalytics.getKeyStats();

      reply.send({
        success: true,
        data: {
          metrics,
          keys: keyStats,
          latency: {
            average: cacheAnalytics.getAverageLatency(),
            p95: cacheAnalytics.getP95Latency(),
            p99: cacheAnalytics.getP99Latency(),
          },
        },
      });
    }
  );

  fastify.get('/api/v1/cache/stats/weekly', async (_req: FastifyRequest, reply: FastifyReply) => {
    const weeklyStats = await cacheAnalytics.getWeeklyMetrics();

    reply.send({
      success: true,
      data: weeklyStats,
    });
  });

  fastify.post<{ Body: InvalidateParams }>(
    '/api/v1/cache/invalidate',
    async (req: FastifyRequest<{ Body: InvalidateParams }>, reply: FastifyReply) => {
      const { pattern, prefix, tag, type, id } = req.body;

      let results;

      if (pattern) {
        results = [await cacheInvalidator.invalidateByPattern(pattern)];
      } else if (prefix) {
        results = [await cacheInvalidator.invalidateByPrefix(prefix)];
      } else if (tag) {
        results = [await cacheInvalidator.invalidateByTag(tag)];
      } else if (type && id) {
        switch (type) {
          case 'user':
            results = await cacheInvalidator.invalidateUser(id);
            break;
          case 'project':
            results = [await cacheInvalidator.invalidateProject(id)];
            break;
          case 'github':
            results = await cacheInvalidator.invalidateGitHubInstallation(id);
            break;
          case 'llm':
            results = [await cacheInvalidator.invalidateLLMModel(id)];
            break;
          default:
            return reply.status(400).send({
              success: false,
              error: 'Invalid invalidation type',
            });
        }
      } else {
        return reply.status(400).send({
          success: false,
          error: 'Must provide pattern, prefix, tag, or type+id',
        });
      }

      reply.send({
        success: true,
        data: {
          results,
          totalKeysDeleted: results.reduce((sum, r) => sum + r.keysDeleted, 0),
        },
      });
    }
  );

  fastify.delete('/api/v1/cache/all', async (_req: FastifyRequest, reply: FastifyReply) => {
    const results = await cacheInvalidator.invalidateAll();

    reply.send({
      success: true,
      data: {
        results,
        totalKeysDeleted: results.reduce((sum, r) => sum + r.keysDeleted, 0),
      },
    });
  });

  fastify.get<{ Params: { prefix: string } }>(
    '/api/v1/cache/keys/:prefix',
    async (req: FastifyRequest<{ Params: { prefix: string } }>, reply: FastifyReply) => {
      const { prefix } = req.params;
      const keys = await cacheInvalidator.getKeysByPrefix(prefix);

      reply.send({
        success: true,
        data: {
          prefix,
          count: keys.length,
          keys: keys.slice(0, 100),
        },
      });
    }
  );

  fastify.get<{ Params: { key: string } }>(
    '/api/v1/cache/get/:key',
    async (req: FastifyRequest<{ Params: { key: string } }>, reply: FastifyReply) => {
      const { key } = req.params;
      
      if (!isCacheReady()) {
        return reply.status(503).send({
          success: false,
          error: 'Cache not ready',
        });
      }

      const value = await cacheClient.get(key);
      const ttl = await cacheClient.ttl(key);

      reply.send({
        success: true,
        data: {
          key,
          value,
          ttl,
          exists: value !== null,
        },
      });
    }
  );

  fastify.delete<{ Params: { key: string } }>(
    '/api/v1/cache/key/:key',
    async (req: FastifyRequest<{ Params: { key: string } }>, reply: FastifyReply) => {
      const { key } = req.params;
      
      if (!isCacheReady()) {
        return reply.status(503).send({
          success: false,
          error: 'Cache not ready',
        });
      }

      const deleted = await cacheClient.del(key);

      reply.send({
        success: true,
        data: {
          key,
          deleted: deleted > 0,
        },
      });
    }
  );

  fastify.post('/api/v1/cache/metrics/reset', async (_req: FastifyRequest, reply: FastifyReply) => {
    await cacheAnalytics.resetMetrics();

    reply.send({
      success: true,
      message: 'Cache metrics reset successfully',
    });
  });
}
