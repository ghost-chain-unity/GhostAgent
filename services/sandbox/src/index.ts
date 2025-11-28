import Fastify from 'fastify';
import cors from '@fastify/cors';
import fs from 'fs';
import path from 'path';
import { pino } from 'pino';
import { SandboxExecutor } from './services/executor.js';
import { JobManager } from './services/job-manager.js';
import { LogStreamManager } from './services/log-stream.js';
import { registerHealthHandlers } from './handlers/health.js';
import { registerRunHandler } from './handlers/run.js';
import { registerJobsHandlers } from './handlers/jobs.js';
import { registerLogsHandler } from './handlers/logs.js';

const PORT = parseInt(process.env.PORT ?? '4002', 10);
const HOST = process.env.HOST ?? '0.0.0.0';
const STORAGE_DIR = process.env.SANDBOX_STORAGE ?? path.join(process.cwd(), 'workspaces');
const CLEANUP_ON_COMPLETE = process.env.CLEANUP_ON_COMPLETE !== 'false';
const MAX_CONCURRENT_JOBS = parseInt(process.env.MAX_CONCURRENT_JOBS ?? '10', 10);
const JOB_RETENTION_MS = parseInt(process.env.JOB_RETENTION_MS ?? '3600000', 10);

const VERSION = '0.1.0';

async function main(): Promise<void> {
  const logger = pino({
    level: process.env.LOG_LEVEL ?? 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  });

  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    logger.info({ storageDir: STORAGE_DIR }, 'Created storage directory');
  }

  const app = Fastify({
    logger: true,
    requestIdLogLabel: 'reqId',
    disableRequestLogging: false,
    bodyLimit: 25 * 1024 * 1024,
  });

  try {
    await app.register(cors, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      credentials: true,
    });

    const logStreamManager = new LogStreamManager({
      logger,
    });

    const executor = new SandboxExecutor({
      storageDir: STORAGE_DIR,
      cleanupOnComplete: CLEANUP_ON_COMPLETE,
      logger,
      logStreamManager,
    });

    const jobManager = new JobManager({
      executor,
      logger,
      maxConcurrentJobs: MAX_CONCURRENT_JOBS,
      jobRetentionMs: JOB_RETENTION_MS,
    });

    registerHealthHandlers(app, jobManager);
    registerRunHandler(app, { jobManager, logger });
    registerJobsHandlers(app, { jobManager, logger });
    registerLogsHandler(app, { jobManager, logStreamManager, logger });

    app.get('/', async () => ({
      name: 'Sandbox Runner',
      version: VERSION,
      status: 'operational',
      timestamp: new Date().toISOString(),
    }));

    app.setErrorHandler((error, request, reply) => {
      logger.error({ err: error, reqId: request.id }, 'Unhandled error');

      const statusCode = error.statusCode ?? 500;
      const response = {
        error: statusCode >= 500 ? 'Internal Server Error' : 'Request Error',
        code: 'UNHANDLED_ERROR',
        message: process.env.NODE_ENV === 'production' 
          ? 'An unexpected error occurred'
          : error.message,
      };

      return reply.code(statusCode).send(response);
    });

    const shutdown = async (signal: string): Promise<void> => {
      logger.info({ signal }, 'Received shutdown signal');
      
      try {
        logStreamManager.cleanup();
        jobManager.stopCleanup();
        await app.close();
        logger.info('Server closed gracefully');
        process.exit(0);
      } catch (error) {
        logger.error({ error }, 'Error during shutdown');
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    await app.listen({ port: PORT, host: HOST });
    
    logger.info(`🚀 Sandbox Runner v${VERSION} listening on http://${HOST}:${PORT}`);
    logger.info(`📁 Storage directory: ${STORAGE_DIR}`);
    logger.info(`🔧 Cleanup on complete: ${CLEANUP_ON_COMPLETE}`);
    logger.info(`📊 Health check: http://${HOST}:${PORT}/health`);
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
}

main();
