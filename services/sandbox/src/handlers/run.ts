import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { JobManager } from '../services/job-manager.js';
import { 
  RunJobRequestSchema, 
  type RunJobRequest, 
  type RunJobResponse,
  ValidationError,
} from '../types/index.js';
import type { Logger } from 'pino';

interface RunHandlerOptions {
  jobManager: JobManager;
  logger: Logger;
}

export function registerRunHandler(
  app: FastifyInstance,
  options: RunHandlerOptions
): void {
  const { jobManager, logger } = options;

  app.post('/run', async (request: FastifyRequest, reply: FastifyReply) => {
    const parseResult = RunJobRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      const errors = parseResult.error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      logger.warn({ errors }, 'Invalid run request');

      return reply.code(400).send({
        error: 'Validation Error',
        code: 'VALIDATION_ERROR',
        message: 'Invalid request body',
        details: errors,
      });
    }

    const jobRequest: RunJobRequest = parseResult.data;

    logger.info(
      { 
        fileCount: jobRequest.files.length,
        command: jobRequest.cmd[0],
        timeout: jobRequest.timeout,
      },
      'Processing run request'
    );

    try {
      const result = await jobManager.submitJob(jobRequest);

      const response: RunJobResponse = {
        id: result.id,
        status: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        ok: result.status === 'completed' && (result.exitCode === 0 || result.exitCode === null),
        metrics: result.metrics,
        error: result.error,
      };

      const statusCode = result.status === 'completed' ? 200 : 
                         result.status === 'timeout' ? 408 : 
                         result.status === 'cancelled' ? 499 : 200;

      return reply.code(statusCode).send(response);
    } catch (error) {
      if (error instanceof ValidationError) {
        return reply.code(400).send({
          error: 'Validation Error',
          code: error.code,
          message: error.message,
          details: error.details,
        });
      }

      logger.error({ error }, 'Failed to execute job');

      return reply.code(500).send({
        error: 'Internal Server Error',
        code: 'EXECUTION_FAILED',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });
    }
  });
}
