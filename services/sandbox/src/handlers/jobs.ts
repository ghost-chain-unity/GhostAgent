import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { JobManager } from '../services/job-manager.js';
import { 
  NotFoundError, 
  type JobStatusResponse,
} from '../types/index.js';
import type { Logger } from 'pino';

interface JobsHandlerOptions {
  jobManager: JobManager;
  logger: Logger;
}

interface JobIdParams {
  id: string;
}

export function registerJobsHandlers(
  app: FastifyInstance,
  options: JobsHandlerOptions
): void {
  const { jobManager, logger } = options;

  app.get<{ Params: JobIdParams }>(
    '/jobs/:id',
    async (request: FastifyRequest<{ Params: JobIdParams }>, reply: FastifyReply) => {
      const { id } = request.params;

      try {
        const { status, result } = jobManager.getJobStatus(id);
        const record = jobManager.getJob(id);

        const response: JobStatusResponse = {
          id,
          status,
          createdAt: record.job.createdAt.toISOString(),
          result,
        };

        return reply.code(200).send(response);
      } catch (error) {
        if (error instanceof NotFoundError) {
          return reply.code(404).send({
            error: 'Not Found',
            code: 'JOB_NOT_FOUND',
            message: error.message,
          });
        }

        logger.error({ error, jobId: id }, 'Failed to get job status');

        return reply.code(500).send({
          error: 'Internal Server Error',
          code: 'GET_JOB_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
        });
      }
    }
  );

  app.delete<{ Params: JobIdParams }>(
    '/jobs/:id',
    async (request: FastifyRequest<{ Params: JobIdParams }>, reply: FastifyReply) => {
      const { id } = request.params;

      try {
        const cancelled = jobManager.cancelJob(id);

        if (cancelled) {
          logger.info({ jobId: id }, 'Job cancelled successfully');
          return reply.code(200).send({
            message: 'Job cancelled successfully',
            id,
          });
        }

        return reply.code(409).send({
          error: 'Conflict',
          code: 'JOB_NOT_CANCELLABLE',
          message: 'Job is not in a cancellable state',
        });
      } catch (error) {
        if (error instanceof NotFoundError) {
          return reply.code(404).send({
            error: 'Not Found',
            code: 'JOB_NOT_FOUND',
            message: error.message,
          });
        }

        logger.error({ error, jobId: id }, 'Failed to cancel job');

        return reply.code(500).send({
          error: 'Internal Server Error',
          code: 'CANCEL_JOB_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error occurred',
        });
      }
    }
  );

  app.get('/jobs', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as { limit?: string };
    const limit = query.limit ? parseInt(query.limit, 10) : 100;

    try {
      const jobs = jobManager.listJobs(limit);

      return reply.code(200).send({
        jobs: jobs.map((job) => ({
          id: job.id,
          status: job.status,
          createdAt: job.createdAt.toISOString(),
        })),
        total: jobs.length,
      });
    } catch (error) {
      logger.error({ error }, 'Failed to list jobs');

      return reply.code(500).send({
        error: 'Internal Server Error',
        code: 'LIST_JOBS_FAILED',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });
    }
  });
}
