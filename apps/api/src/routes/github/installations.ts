/**
 * GitHub App Installation Routes
 * Provides endpoints for managing GitHub App installations
 * @module routes/github/installations
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { createRequiredAuthMiddleware } from '../../middleware/auth.js';
import { 
  getAppConfig, 
  createAppJWT, 
  getInstallationToken,
  GitHubAuthError 
} from '../../services/github/index.js';

const InstallationIdSchema = z.object({
  id: z.string().transform(val => parseInt(val, 10)),
});

const ListQuerySchema = z.object({
  per_page: z.string().transform(val => parseInt(val, 10)).optional(),
  page: z.string().transform(val => parseInt(val, 10)).optional(),
});

interface InstallationIdParams {
  id: string;
}

interface ListQuery {
  per_page?: string;
  page?: string;
}

interface GitHubInstallationResponse {
  id: number;
  account: {
    login: string;
    id: number;
    type: string;
    avatar_url?: string;
  };
  repository_selection: 'all' | 'selected';
  access_tokens_url: string;
  html_url: string;
  app_id: number;
  target_id: number;
  target_type: string;
  permissions: Record<string, string>;
  events: string[];
  created_at: string;
  updated_at: string;
  suspended_at?: string | null;
  suspended_by?: { login: string } | null;
}

interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  owner: {
    login: string;
    id: number;
    type: string;
    avatar_url?: string;
  };
  html_url: string;
  description?: string;
  default_branch: string;
}

/**
 * Register GitHub installation routes
 * @param app - Fastify instance
 */
export async function githubInstallationsRoutes(app: FastifyInstance) {
  const requireAuth = createRequiredAuthMiddleware(app);

  /**
   * GET /api/v1/github/installations
   * List installations accessible to the authenticated GitHub App
   */
  app.get<{ Querystring: ListQuery }>(
    '/api/v1/github/installations',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Querystring: ListQuery }>, reply: FastifyReply) => {
      try {
        const config = getAppConfig();
        const jwt = createAppJWT(config);
        
        const parsed = ListQuerySchema.safeParse(request.query);
        const query = parsed.success ? parsed.data : {};

        const params = new URLSearchParams();
        if (query.per_page) params.set('per_page', String(query.per_page));
        if (query.page) params.set('page', String(query.page));

        const response = await fetch(
          `https://api.github.com/app/installations${params.toString() ? `?${params.toString()}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${jwt}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const installations = await response.json() as GitHubInstallationResponse[];

        return reply.code(200).send({
          installations: installations.map(inst => ({
            id: inst.id,
            account: {
              login: inst.account.login,
              id: inst.account.id,
              type: inst.account.type,
              avatarUrl: inst.account.avatar_url,
            },
            repositorySelection: inst.repository_selection,
            permissions: inst.permissions,
            events: inst.events,
            createdAt: inst.created_at,
            updatedAt: inst.updated_at,
            suspended: inst.suspended_at !== null,
          })),
          count: installations.length,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to list installations');

        if (error instanceof GitHubAuthError) {
          return reply.code(503).send({
            error: {
              code: 'GITHUB_APP_NOT_CONFIGURED',
              message: 'GitHub App is not properly configured.',
              statusCode: 503,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch installations',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/installations/:id
   * Get details for a specific installation
   */
  app.get<{ Params: InstallationIdParams }>(
    '/api/v1/github/installations/:id',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: InstallationIdParams }>, reply: FastifyReply) => {
      try {
        const parsed = InstallationIdSchema.parse(request.params);
        const config = getAppConfig();
        const jwt = createAppJWT(config);

        const response = await fetch(
          `https://api.github.com/app/installations/${parsed.id}`,
          {
            headers: {
              Authorization: `Bearer ${jwt}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );

        if (!response.ok) {
          if (response.status === 404) {
            return reply.code(404).send({
              error: {
                code: 'INSTALLATION_NOT_FOUND',
                message: 'Installation not found.',
                statusCode: 404,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const installation = await response.json() as GitHubInstallationResponse;

        return reply.code(200).send({
          installation: {
            id: installation.id,
            account: {
              login: installation.account.login,
              id: installation.account.id,
              type: installation.account.type,
              avatarUrl: installation.account.avatar_url,
            },
            repositorySelection: installation.repository_selection,
            permissions: installation.permissions,
            events: installation.events,
            htmlUrl: installation.html_url,
            createdAt: installation.created_at,
            updatedAt: installation.updated_at,
            suspended: installation.suspended_at !== null,
            suspendedAt: installation.suspended_at,
          },
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, id: request.params.id }, 'Failed to get installation');

        if (error instanceof GitHubAuthError) {
          return reply.code(503).send({
            error: {
              code: 'GITHUB_APP_NOT_CONFIGURED',
              message: 'GitHub App is not properly configured.',
              statusCode: 503,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch installation',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/installations/:id/repos
   * List repositories for a specific installation
   */
  app.get<{ Params: InstallationIdParams; Querystring: ListQuery }>(
    '/api/v1/github/installations/:id/repos',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: InstallationIdParams; Querystring: ListQuery }>, reply: FastifyReply) => {
      try {
        const parsed = InstallationIdSchema.parse(request.params);
        const queryParsed = ListQuerySchema.safeParse(request.query);
        const query = queryParsed.success ? queryParsed.data : {};

        const installationToken = await getInstallationToken(parsed.id);

        const params = new URLSearchParams();
        if (query.per_page) params.set('per_page', String(query.per_page));
        if (query.page) params.set('page', String(query.page));

        const response = await fetch(
          `https://api.github.com/installation/repositories${params.toString() ? `?${params.toString()}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${installationToken.token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const data = await response.json() as { 
          total_count: number;
          repositories: GitHubRepoResponse[];
        };

        return reply.code(200).send({
          repositories: data.repositories.map(repo => ({
            id: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            private: repo.private,
            owner: {
              login: repo.owner.login,
              id: repo.owner.id,
              type: repo.owner.type,
              avatarUrl: repo.owner.avatar_url,
            },
            htmlUrl: repo.html_url,
            description: repo.description,
            defaultBranch: repo.default_branch,
          })),
          totalCount: data.total_count,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, id: request.params.id }, 'Failed to list installation repos');

        if (error instanceof GitHubAuthError) {
          return reply.code(503).send({
            error: {
              code: 'GITHUB_APP_NOT_CONFIGURED',
              message: 'GitHub App is not properly configured.',
              statusCode: 503,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch installation repositories',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * POST /api/v1/github/installations/:id/token
   * Get an installation access token
   * NOTE: This should be used carefully and tokens should not be exposed to clients
   */
  app.post<{ Params: InstallationIdParams }>(
    '/api/v1/github/installations/:id/token',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: InstallationIdParams }>, reply: FastifyReply) => {
      try {
        const parsed = InstallationIdSchema.parse(request.params);
        const installationToken = await getInstallationToken(parsed.id);

        request.log.info(
          { installationId: parsed.id },
          'Installation access token generated'
        );

        return reply.code(200).send({
          expiresAt: installationToken.expiresAt.toISOString(),
          permissions: installationToken.permissions,
          repositorySelection: installationToken.repositorySelection,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, id: request.params.id }, 'Failed to get installation token');

        if (error instanceof GitHubAuthError) {
          return reply.code(503).send({
            error: {
              code: 'GITHUB_APP_NOT_CONFIGURED',
              message: 'GitHub App is not properly configured.',
              statusCode: 503,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: {
              code: 'INSTALLATION_NOT_FOUND',
              message: 'Installation not found.',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'TOKEN_GENERATION_FAILED',
            message: 'Failed to generate installation access token.',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );
}
