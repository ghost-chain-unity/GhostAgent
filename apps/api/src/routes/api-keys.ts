import { eq, and, isNull, desc } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { randomBytes, createHash } from 'crypto';
import { getDb } from '../db/index.js';
import { apiKeys, users } from '../db/schema.js';
import { CreateApiKeySchema, type CreateApiKeyInput } from '../types/validation.js';
import type { CreateApiKeyResponse, ListApiKeysResponse, ApiKeyScope } from '../types/index.js';
import { createRateLimitMiddleware, RateLimitPresets } from '../middleware/rateLimit.js';

const API_KEY_PREFIX = 'ga_';
const API_KEY_LENGTH = 32;

function generateApiKey(): string {
  const randomString = randomBytes(API_KEY_LENGTH).toString('base64url').slice(0, API_KEY_LENGTH);
  return `${API_KEY_PREFIX}${randomString}`;
}

function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

function getKeyPrefix(key: string): string {
  return key.slice(0, API_KEY_PREFIX.length + 8);
}

export async function apiKeyRoutes(app: FastifyInstance) {
  const rateLimitMiddleware = createRateLimitMiddleware(RateLimitPresets.authenticated, 'combined');

  app.post<{ Body: CreateApiKeyInput }>(
    '/api/v1/api-keys',
    {
      preHandler: [rateLimitMiddleware],
    },
    async (request: FastifyRequest<{ Body: CreateApiKeyInput }>, reply: FastifyReply) => {
      try {
        const authHeader = request.headers.authorization;
        const existingApiKey = request.headers['x-api-key'];
        
        if (!authHeader && !existingApiKey) {
          return reply.code(401).send({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required to create API keys',
              statusCode: 401,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const validated = CreateApiKeySchema.parse(request.body);
        const db = getDb();

        let userId: string;

        if (existingApiKey && typeof existingApiKey === 'string') {
          const keyHash = hashApiKey(existingApiKey);
          const existingKey = await db
            .select()
            .from(apiKeys)
            .where(
              and(
                eq(apiKeys.keyHash, keyHash),
                isNull(apiKeys.revokedAt)
              )
            )
            .limit(1);

          if (existingKey.length === 0) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid or revoked API key',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          if (existingKey[0].expiresAt && new Date(existingKey[0].expiresAt) < new Date()) {
            return reply.code(401).send({
              error: {
                code: 'API_KEY_EXPIRED',
                message: 'API key has expired',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          userId = existingKey[0].userId;
        } else {
          const jwtUser = (request as any).user;
          if (!jwtUser?.userId) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_TOKEN',
                message: 'Invalid authentication token',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          userId = jwtUser.userId;
        }

        const userExists = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);

        if (userExists.length === 0) {
          return reply.code(404).send({
            error: {
              code: 'USER_NOT_FOUND',
              message: 'User not found',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const newApiKey = generateApiKey();
        const keyHash = hashApiKey(newApiKey);
        const keyPrefix = getKeyPrefix(newApiKey);

        let expiresAt: Date | null = null;
        if (validated.expiresInDays) {
          expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + validated.expiresInDays);
        }

        const [insertedKey] = await db
          .insert(apiKeys)
          .values({
            userId,
            name: validated.name,
            keyHash,
            keyPrefix,
            scopes: validated.scopes as ApiKeyScope[],
            expiresAt,
          })
          .returning();

        const response: CreateApiKeyResponse = {
          id: insertedKey.id,
          name: insertedKey.name,
          key: newApiKey,
          keyPrefix: insertedKey.keyPrefix,
          scopes: insertedKey.scopes as ApiKeyScope[],
          expiresAt: insertedKey.expiresAt,
          createdAt: insertedKey.createdAt!,
        };

        request.log.info({ apiKeyId: insertedKey.id, userId }, 'API key created');

        return reply.code(201).send(response);
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to create API key');
        
        if (error.name === 'ZodError') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              statusCode: 400,
              details: error.errors,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Failed to create API key',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  app.get(
    '/api/v1/api-keys',
    {
      preHandler: [rateLimitMiddleware],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const authHeader = request.headers.authorization;
        const existingApiKey = request.headers['x-api-key'];
        
        if (!authHeader && !existingApiKey) {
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

        const db = getDb();
        let userId: string;

        if (existingApiKey && typeof existingApiKey === 'string') {
          const keyHash = hashApiKey(existingApiKey);
          const existingKey = await db
            .select()
            .from(apiKeys)
            .where(
              and(
                eq(apiKeys.keyHash, keyHash),
                isNull(apiKeys.revokedAt)
              )
            )
            .limit(1);

          if (existingKey.length === 0) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid or revoked API key',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          userId = existingKey[0].userId;
        } else {
          const jwtUser = (request as any).user;
          if (!jwtUser?.userId) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_TOKEN',
                message: 'Invalid authentication token',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          userId = jwtUser.userId;
        }

        const keys = await db
          .select({
            id: apiKeys.id,
            name: apiKeys.name,
            keyPrefix: apiKeys.keyPrefix,
            scopes: apiKeys.scopes,
            expiresAt: apiKeys.expiresAt,
            lastUsedAt: apiKeys.lastUsedAt,
            revokedAt: apiKeys.revokedAt,
            createdAt: apiKeys.createdAt,
          })
          .from(apiKeys)
          .where(eq(apiKeys.userId, userId))
          .orderBy(desc(apiKeys.createdAt));

        const response: ListApiKeysResponse = {
          apiKeys: keys.map((k: typeof keys[number]) => ({
            id: k.id,
            name: k.name,
            keyPrefix: k.keyPrefix,
            scopes: k.scopes as ApiKeyScope[],
            expiresAt: k.expiresAt,
            lastUsedAt: k.lastUsedAt,
            revokedAt: k.revokedAt,
            createdAt: k.createdAt!,
          })),
          total: keys.length,
        };

        return reply.code(200).send(response);
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to list API keys');
        
        return reply.code(500).send({
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Failed to list API keys',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/api-keys/:id',
    {
      preHandler: [rateLimitMiddleware],
    },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      try {
        const { id: apiKeyId } = request.params;
        const authHeader = request.headers.authorization;
        const existingApiKey = request.headers['x-api-key'];
        
        if (!authHeader && !existingApiKey) {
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

        const db = getDb();
        let userId: string;

        if (existingApiKey && typeof existingApiKey === 'string') {
          const keyHash = hashApiKey(existingApiKey);
          const existingKey = await db
            .select()
            .from(apiKeys)
            .where(
              and(
                eq(apiKeys.keyHash, keyHash),
                isNull(apiKeys.revokedAt)
              )
            )
            .limit(1);

          if (existingKey.length === 0) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid or revoked API key',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }

          userId = existingKey[0].userId;
        } else {
          const jwtUser = (request as any).user;
          if (!jwtUser?.userId) {
            return reply.code(401).send({
              error: {
                code: 'INVALID_TOKEN',
                message: 'Invalid authentication token',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          userId = jwtUser.userId;
        }

        const existingRecord = await db
          .select()
          .from(apiKeys)
          .where(
            and(
              eq(apiKeys.id, apiKeyId),
              eq(apiKeys.userId, userId)
            )
          )
          .limit(1);

        if (existingRecord.length === 0) {
          return reply.code(404).send({
            error: {
              code: 'API_KEY_NOT_FOUND',
              message: 'API key not found',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        if (existingRecord[0].revokedAt) {
          return reply.code(400).send({
            error: {
              code: 'API_KEY_ALREADY_REVOKED',
              message: 'API key has already been revoked',
              statusCode: 400,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        await db
          .update(apiKeys)
          .set({ revokedAt: new Date() })
          .where(eq(apiKeys.id, apiKeyId));

        request.log.info({ apiKeyId, userId }, 'API key revoked');

        return reply.code(204).send();
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to revoke API key');
        
        return reply.code(500).send({
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Failed to revoke API key',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );
}

export { hashApiKey, generateApiKey };
