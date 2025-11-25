import { FastifyInstance } from 'fastify';
import pino from 'pino';

export function createLogger() {
  return pino({
    level: process.env.LOG_LEVEL || 'info',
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

export async function setupLogger(app: FastifyInstance, logger: pino.Logger) {
  app.log = logger;
}
