import { FastifyInstance } from 'fastify';
import pino, { type Logger } from 'pino';

export function createLogger(): Logger {
  return pino({
    level: (process.env.LOG_LEVEL ?? 'info') as any,
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  });
}

export async function setupLogger(app: FastifyInstance, logger: Logger) {
  app.log = logger as any;
}
