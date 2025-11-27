import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { JobManager } from '../services/job-manager.js';
import type { HealthResponse } from '../types/index.js';

const VERSION = '0.1.0';
const startTime = Date.now();

export function registerHealthHandlers(
  app: FastifyInstance,
  jobManager: JobManager
): void {
  app.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const stats = jobManager.getStats();
    const uptime = Math.floor((Date.now() - startTime) / 1000);

    const response: HealthResponse = {
      status: 'healthy',
      version: VERSION,
      uptime,
      activeJobs: stats.activeJobs,
      totalJobsProcessed: stats.totalJobsProcessed,
      timestamp: new Date().toISOString(),
    };

    return reply.code(200).send(response);
  });

  app.get('/ready', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.code(200).send({ ready: true });
  });

  app.get('/live', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.code(200).send({ live: true });
  });
}
