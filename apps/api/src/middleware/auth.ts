import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { JwtPayload } from '../types/index.js';

/**
 * API Key authentication middleware
 * Extracts and validates API keys from headers
 */
export async function setupApiKeyAuth(app: FastifyInstance) {
  // Placeholder for API key validation
  // To be fully implemented in Phase 2.1
  
  app.decorate('validateApiKey', async (request: FastifyRequest) => {
    const apiKey = request.headers['x-api-key'];
    
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error('Missing API key');
    }

    // TODO: Validate API key against database in Phase 2.1
    // For now, return mock payload
    return { success: true, apiKey };
  });
}

/**
 * JWT bearer token authentication middleware
 * Extracts and validates JWT tokens from Authorization header
 */
export async function setupJwtAuth(app: FastifyInstance) {
  // Placeholder for JWT validation
  // To be implemented with NextAuth integration

  app.decorate('validateJwt', async (request: FastifyRequest): Promise<JwtPayload> => {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);

    // TODO: Validate JWT token in Phase 2.1
    // Decode and verify token signature
    // Return parsed JWT payload

    return {
      userId: 'placeholder',
      email: 'placeholder@example.com',
      role: 'user',
      scope: ['read:projects', 'write:projects'],
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
  });
}

/**
 * Optional authentication middleware
 * Attempts to authenticate but doesn't fail if credentials are missing
 */
export function createOptionalAuthMiddleware() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const token = request.headers.authorization?.substring(7);
      const apiKey = request.headers['x-api-key'];

      if (token || apiKey) {
        // Attempt to authenticate
        if (token) {
          // Validate JWT
        } else if (apiKey) {
          // Validate API key
        }
      }
      // Allow request to proceed even if no credentials provided
    } catch (error) {
      // Log but don't reject - request continues as unauthenticated
      request.log.debug('Optional auth failed', error);
    }
  };
}

/**
 * Required authentication middleware
 * Rejects requests without valid credentials
 */
export function createRequiredAuthMiddleware() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.headers.authorization?.substring(7);
    const apiKey = request.headers['x-api-key'];

    if (!token && !apiKey) {
      return reply.code(401).send({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
          statusCode: 401,
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }

    try {
      if (token) {
        // Validate JWT
        request.user = await (app as any).validateJwt(request);
      } else if (apiKey) {
        // Validate API key
        await (app as any).validateApiKey(request);
      }
    } catch (error) {
      return reply.code(401).send({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid authentication credentials',
          statusCode: 401,
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };
}

declare global {
  namespace FastifyInstance {
    interface FastifyInstance {
      validateApiKey(request: FastifyRequest): Promise<any>;
      validateJwt(request: FastifyRequest): Promise<JwtPayload>;
    }
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
