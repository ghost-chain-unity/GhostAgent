import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, isNull } from 'drizzle-orm';
import { createHash } from 'crypto';
import { JwtPayload, ApiKeyPayload, ApiKeyScope } from '../types/index.js';
import { getDb } from '../db/index.js';
import { apiKeys } from '../db/schema.js';

function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

/**
 * API Key authentication middleware
 * Extracts and validates API keys from headers against database
 */
export async function setupApiKeyAuth(app: FastifyInstance) {
  app.decorate('validateApiKey', async (request: FastifyRequest): Promise<ApiKeyPayload> => {
    const apiKey = request.headers['x-api-key'];
    
    if (!apiKey || typeof apiKey !== 'string') {
      throw { statusCode: 401, code: 'MISSING_API_KEY', message: 'API key is required' };
    }

    if (!apiKey.startsWith('ga_')) {
      throw { statusCode: 401, code: 'INVALID_API_KEY_FORMAT', message: 'Invalid API key format' };
    }

    const keyHash = hashApiKey(apiKey);
    
    try {
      const db = getDb();
      
      const result = await db
        .select()
        .from(apiKeys)
        .where(
          and(
            eq(apiKeys.keyHash, keyHash),
            isNull(apiKeys.revokedAt)
          )
        )
        .limit(1);

      if (result.length === 0) {
        throw { statusCode: 401, code: 'INVALID_API_KEY', message: 'Invalid or revoked API key' };
      }

      const apiKeyRecord = result[0];

      if (apiKeyRecord.expiresAt && new Date(apiKeyRecord.expiresAt) < new Date()) {
        throw { statusCode: 401, code: 'API_KEY_EXPIRED', message: 'API key has expired' };
      }

      const ip = request.ip || 
        request.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || 
        request.headers['x-real-ip']?.toString() ||
        'unknown';

      db.update(apiKeys)
        .set({ 
          lastUsedAt: new Date(),
          lastUsedIp: ip,
        })
        .where(eq(apiKeys.id, apiKeyRecord.id))
        .catch((err: Error) => {
          request.log.warn({ apiKeyId: apiKeyRecord.id, error: err.message }, 'Failed to update API key last used timestamp');
        });

      const payload: ApiKeyPayload = {
        apiKeyId: apiKeyRecord.id,
        userId: apiKeyRecord.userId,
        scopes: apiKeyRecord.scopes as ApiKeyScope[],
        createdAt: apiKeyRecord.createdAt ? new Date(apiKeyRecord.createdAt).getTime() : Date.now(),
        expiresAt: apiKeyRecord.expiresAt ? new Date(apiKeyRecord.expiresAt).getTime() : undefined,
      };

      (request as any).apiKey = payload;
      
      return payload;
    } catch (error: any) {
      if (error.statusCode) {
        throw error;
      }
      request.log.error({ error: error.message }, 'Database error during API key validation');
      throw { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Failed to validate API key' };
    }
  });

  app.decorate('checkApiKeyScope', (requiredScopes: ApiKeyScope[]) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const apiKeyPayload = (request as any).apiKey as ApiKeyPayload | undefined;
      
      if (!apiKeyPayload) {
        return reply.code(401).send({
          error: {
            code: 'UNAUTHORIZED',
            message: 'API key authentication required',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const hasRequiredScope = requiredScopes.some(scope => 
        apiKeyPayload.scopes.includes(scope)
      );

      if (!hasRequiredScope) {
        return reply.code(403).send({
          error: {
            code: 'INSUFFICIENT_SCOPE',
            message: `Required scope: ${requiredScopes.join(' or ')}`,
            statusCode: 403,
            details: {
              required: requiredScopes,
              available: apiKeyPayload.scopes,
            },
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    };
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
 * Optional authentication middleware factory
 * Attempts to authenticate but doesn't fail if credentials are missing
 */
export function createOptionalAuthMiddleware(app: FastifyInstance) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const token = request.headers.authorization?.substring(7);
      const apiKey = request.headers['x-api-key'];

      if (token) {
        try {
          (request as any).user = await app.validateJwt(request);
        } catch {
          request.log.debug('JWT validation failed in optional auth');
        }
      } else if (apiKey && typeof apiKey === 'string') {
        try {
          await app.validateApiKey(request);
        } catch {
          request.log.debug('API key validation failed in optional auth');
        }
      }
    } catch (error) {
      request.log.debug({ error }, 'Optional auth failed');
    }
  };
}

/**
 * Required authentication middleware factory
 * Rejects requests without valid credentials
 */
export function createRequiredAuthMiddleware(app: FastifyInstance) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const authHeader = request.headers.authorization;
    const apiKey = request.headers['x-api-key'];

    if (!authHeader && !apiKey) {
      return reply.code(401).send({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Provide an API key via X-API-Key header or JWT token via Authorization header.',
          statusCode: 401,
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }

    try {
      if (authHeader && authHeader.startsWith('Bearer ')) {
        (request as any).user = await app.validateJwt(request);
      } else if (apiKey && typeof apiKey === 'string') {
        await app.validateApiKey(request);
      } else {
        throw { statusCode: 401, code: 'INVALID_AUTH_FORMAT', message: 'Invalid authentication format' };
      }
    } catch (error: any) {
      const statusCode = error.statusCode || 401;
      const code = error.code || 'INVALID_CREDENTIALS';
      const message = error.message || 'Invalid authentication credentials';

      return reply.code(statusCode).send({
        error: {
          code,
          message,
          statusCode,
          requestId: request.id,
          timestamp: new Date().toISOString(),
        },
      });
    }
  };
}

declare module 'fastify' {
  interface FastifyInstance {
    validateApiKey(request: FastifyRequest): Promise<ApiKeyPayload>;
    validateJwt(request: FastifyRequest): Promise<JwtPayload>;
    checkApiKeyScope(requiredScopes: ApiKeyScope[]): (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    user?: JwtPayload;
    apiKey?: ApiKeyPayload;
  }
}
