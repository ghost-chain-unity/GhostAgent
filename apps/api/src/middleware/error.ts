import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ApiError } from '../types/index.js';

export function setupErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error: any, request: FastifyRequest, reply: FastifyReply) => {
    const requestId = request.id;
    const statusCode = error.statusCode || 500;
    const code = error.code || 'INTERNAL_SERVER_ERROR';
    const message = error.message || 'An unexpected error occurred';

    const response: ApiError = {
      error: {
        code,
        message,
        statusCode,
        requestId,
        timestamp: new Date().toISOString(),
      },
    };

    app.log.error({ error, requestId }, 'Request error');
    reply.code(statusCode).send(response);
  });
}
