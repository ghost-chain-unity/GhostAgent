import { FastifyRequest, FastifyReply } from 'fastify';
import { ZodSchema } from 'zod';

/**
 * Request validation middleware factory
 * Creates a middleware that validates request body/params/query against a Zod schema
 */
export function createValidationMiddleware<T extends ZodSchema>(
  schema: T,
  source: 'body' | 'params' | 'query' = 'body'
) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const data = source === 'body' ? request.body : source === 'params' ? request.params : request.query;

      const validated = schema.parse(data);

      // Attach validated data to request for use in handlers
      (request as any).validated = validated;
    } catch (error) {
      // Error handler will catch this and format properly
      throw error;
    }
  };
}

/**
 * Reusable validation utilities for common patterns
 */
export const ValidationUtils = {
  /**
   * UUID validation
   */
  uuid: () => ({
    pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
  }),

  /**
   * Email validation
   */
  email: () => ({
    pattern: '^[^@]+@[^@]+\\.[^@]+$',
  }),

  /**
   * URL validation
   */
  url: () => ({
    pattern: '^https?://',
  }),

  /**
   * Programming language validation
   */
  language: () => [
    'javascript',
    'typescript',
    'python',
    'java',
    'go',
    'rust',
    'cpp',
    'csharp',
    'php',
    'ruby',
  ] as const,
};
