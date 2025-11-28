import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { Logger } from 'pino';
import { v4 as uuidv4 } from 'uuid';
import type { JobManager } from '../services/job-manager.js';
import { LogStreamManager } from '../services/log-stream.js';
import {
  type LogEntry,
  type StreamSubscriber,
  type SSEMessage,
  formatSSEMessage,
} from '../services/log-types.js';
import { NotFoundError } from '../types/index.js';

interface LogsHandlerOptions {
  jobManager: JobManager;
  logStreamManager: LogStreamManager;
  logger: Logger;
}

interface JobIdParams {
  id: string;
}

interface LogsQueryParams {
  from_sequence?: string;
}

export function registerLogsHandler(
  app: FastifyInstance,
  options: LogsHandlerOptions
): void {
  const { jobManager, logStreamManager, logger } = options;

  app.get<{ Params: JobIdParams; Querystring: LogsQueryParams }>(
    '/jobs/:id/logs',
    async (request: FastifyRequest<{ Params: JobIdParams; Querystring: LogsQueryParams }>, reply: FastifyReply) => {
      const { id: jobId } = request.params;
      const fromSequence = request.query.from_sequence 
        ? parseInt(request.query.from_sequence, 10) 
        : undefined;

      try {
        jobManager.getJob(jobId);
      } catch (error) {
        if (error instanceof NotFoundError) {
          return reply.code(404).send({
            error: 'Not Found',
            code: 'JOB_NOT_FOUND',
            message: error.message,
          });
        }
        throw error;
      }

      const subscriberId = uuidv4();
      logger.info({ jobId, subscriberId }, 'SSE log stream connection initiated');

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Request-ID',
      });

      const sendSSE = (message: SSEMessage): boolean => {
        try {
          if (reply.raw.writableEnded) {
            return false;
          }
          const formatted = formatSSEMessage(message);
          reply.raw.write(formatted);
          return true;
        } catch (error) {
          logger.warn({ jobId, subscriberId, error }, 'Failed to write SSE message');
          return false;
        }
      };

      const connectedMessage: SSEMessage = {
        event: 'connected',
        data: JSON.stringify({
          jobId,
          subscriberId,
          timestamp: new Date().toISOString(),
        }),
        retry: 5000,
      };
      sendSSE(connectedMessage);

      let isCleanedUp = false;

      const cleanup = (): void => {
        if (isCleanedUp) return;
        isCleanedUp = true;
        
        logStreamManager.removeSubscriber(jobId, subscriberId);
        
        if (!reply.raw.writableEnded) {
          try {
            reply.raw.end();
          } catch (error) {
            logger.debug({ jobId, subscriberId, error }, 'Error ending response');
          }
        }
        
        logger.info({ jobId, subscriberId }, 'SSE log stream connection closed');
      };

      const subscriber: StreamSubscriber = {
        id: subscriberId,
        jobId,
        connectedAt: new Date(),
        lastHeartbeat: new Date(),
        onLog: (entry: LogEntry): void => {
          if (entry.type === 'system' && entry.content === 'heartbeat') {
            const heartbeatMessage: SSEMessage = {
              event: 'heartbeat',
              data: JSON.stringify({
                timestamp: new Date().toISOString(),
              }),
            };
            if (!sendSSE(heartbeatMessage)) {
              cleanup();
            }
            return;
          }

          const logMessage: SSEMessage = {
            event: 'log',
            data: JSON.stringify({
              id: entry.id,
              type: entry.type,
              content: entry.content,
              timestamp: entry.timestamp.toISOString(),
              sequence: entry.sequence,
            }),
            id: String(entry.sequence),
          };
          if (!sendSSE(logMessage)) {
            cleanup();
          }
        },
        onComplete: (exitCode: number | null, signal?: string): void => {
          const completeMessage: SSEMessage = {
            event: 'complete',
            data: JSON.stringify({
              exitCode,
              signal,
              timestamp: new Date().toISOString(),
            }),
          };
          sendSSE(completeMessage);
          cleanup();
        },
        onError: (errorMsg: string): void => {
          const errorMessage: SSEMessage = {
            event: 'error',
            data: JSON.stringify({
              message: errorMsg,
              timestamp: new Date().toISOString(),
            }),
          };
          sendSSE(errorMessage);
          cleanup();
        },
        cleanup,
      };

      const subscribeResult = logStreamManager.subscribe(jobId, subscriber);

      if (!subscribeResult.success) {
        const errorMessage: SSEMessage = {
          event: 'error',
          data: JSON.stringify({
            message: 'Failed to subscribe to log stream',
            timestamp: new Date().toISOString(),
          }),
        };
        sendSSE(errorMessage);
        cleanup();
        return;
      }

      let bufferedLogs = subscribeResult.bufferedLogs;
      if (fromSequence !== undefined) {
        bufferedLogs = bufferedLogs.filter(log => log.sequence > fromSequence);
      }

      for (const entry of bufferedLogs) {
        const logMessage: SSEMessage = {
          event: 'log',
          data: JSON.stringify({
            id: entry.id,
            type: entry.type,
            content: entry.content,
            timestamp: entry.timestamp.toISOString(),
            sequence: entry.sequence,
            buffered: true,
          }),
          id: String(entry.sequence),
        };
        if (!sendSSE(logMessage)) {
          cleanup();
          return;
        }
      }

      request.raw.on('close', cleanup);
      request.raw.on('error', (error) => {
        logger.warn({ jobId, subscriberId, error }, 'Request error');
        cleanup();
      });

      const { status, result } = jobManager.getJobStatus(jobId);
      if (status === 'completed' || status === 'failed' || status === 'cancelled' || status === 'timeout') {
        const completeMessage: SSEMessage = {
          event: 'complete',
          data: JSON.stringify({
            exitCode: result?.exitCode ?? null,
            signal: result?.signal,
            status,
            timestamp: new Date().toISOString(),
          }),
        };
        sendSSE(completeMessage);
        cleanup();
        return;
      }

      return reply;
    }
  );

  app.get<{ Params: JobIdParams }>(
    '/jobs/:id/logs/status',
    async (request: FastifyRequest<{ Params: JobIdParams }>, reply: FastifyReply) => {
      const { id: jobId } = request.params;

      try {
        jobManager.getJob(jobId);
      } catch (error) {
        if (error instanceof NotFoundError) {
          return reply.code(404).send({
            error: 'Not Found',
            code: 'JOB_NOT_FOUND',
            message: error.message,
          });
        }
        throw error;
      }

      const streamState = logStreamManager.getStreamState(jobId);

      return reply.code(200).send({
        jobId,
        hasActiveStream: logStreamManager.hasActiveStream(jobId),
        state: streamState ? {
          isActive: streamState.isActive,
          startedAt: streamState.startedAt.toISOString(),
          lastActivityAt: streamState.lastActivityAt.toISOString(),
          subscriberCount: streamState.subscriberCount,
          bufferedLogCount: streamState.bufferedLogCount,
        } : null,
      });
    }
  );

  app.get<{ Params: JobIdParams }>(
    '/jobs/:id/logs/buffer',
    async (request: FastifyRequest<{ Params: JobIdParams }>, reply: FastifyReply) => {
      const { id: jobId } = request.params;

      try {
        jobManager.getJob(jobId);
      } catch (error) {
        if (error instanceof NotFoundError) {
          return reply.code(404).send({
            error: 'Not Found',
            code: 'JOB_NOT_FOUND',
            message: error.message,
          });
        }
        throw error;
      }

      const bufferedLogs = logStreamManager.getBufferedLogs(jobId);

      return reply.code(200).send({
        jobId,
        logs: bufferedLogs.map(entry => ({
          id: entry.id,
          type: entry.type,
          content: entry.content,
          timestamp: entry.timestamp.toISOString(),
          sequence: entry.sequence,
        })),
        count: bufferedLogs.length,
      });
    }
  );
}
