import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ZodError } from 'zod';
import { ApiError } from '../types/index.js';

/**
 * Enhanced error handler with detailed validation error support
 * Handles: Zod validation errors, HTTP errors, and unexpected errors
 */
export function setupErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error: any, request: FastifyRequest, reply: FastifyReply) => {
    const requestId = request.id;
    let statusCode = error.statusCode || 500;
    let code = error.code || 'INTERNAL_SERVER_ERROR';
    let message = error.message || 'An unexpected error occurred';
    let details: Record<string, unknown> | undefined;

    // Handle Zod validation errors
    if (error instanceof ZodError) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Request validation failed';
      details = {
        issues: error.issues.map(issue => ({
          path: issue.path.join('.'),
          message: issue.message,
          code: issue.code,
        })),
      };
    }

    const response: ApiError = {
      error: {
        code,
        message,
        statusCode,
        details,
        requestId,
        timestamp: new Date().toISOString(),
      },
    };

    // Log error with appropriate level
    if (statusCode >= 500) {
      app.log.error({ error, requestId, statusCode }, 'Server error');
    } else if (statusCode >= 400) {
      app.log.warn({ error, requestId, statusCode }, 'Client error');
    }

    reply.code(statusCode).send(response);
  });
}
