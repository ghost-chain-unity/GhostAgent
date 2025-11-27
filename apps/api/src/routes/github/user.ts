/**
 * GitHub User Routes
 * Provides endpoints for accessing authenticated user information
 * @module routes/github/user
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { createRequiredAuthMiddleware } from '../../middleware/auth.js';

const ListOrgsQuerySchema = z.object({
  per_page: z.string().transform(val => parseInt(val, 10)).optional(),
  page: z.string().transform(val => parseInt(val, 10)).optional(),
});

interface ListOrgsQuery {
  per_page?: string;
  page?: string;
}

interface GitHubUserResponse {
  id: number;
  login: string;
  name?: string;
  email?: string;
  avatar_url: string;
  html_url: string;
  type: string;
  bio?: string;
  company?: string;
  location?: string;
  blog?: string;
  twitter_username?: string;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
  two_factor_authentication?: boolean;
  plan?: {
    name: string;
    space: number;
    collaborators: number;
    private_repos: number;
  };
}

interface GitHubOrgResponse {
  id: number;
  login: string;
  description?: string;
  avatar_url: string;
  html_url?: string;
}

function getGitHubToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  const tokenHeader = request.headers['x-github-token'];
  if (typeof tokenHeader === 'string') {
    return tokenHeader;
  }
  return null;
}

/**
 * Register GitHub user routes
 * @param app - Fastify instance
 */
export async function githubUserRoutes(app: FastifyInstance) {
  const requireAuth = createRequiredAuthMiddleware(app);

  /**
   * GET /api/v1/github/user
   * Get authenticated user information
   */
  app.get(
    '/api/v1/github/user',
    { preHandler: requireAuth },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required. Provide via Authorization header or x-github-token.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const response = await fetch('https://api.github.com/user', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            return reply.code(401).send({
              error: {
                code: 'GITHUB_AUTH_FAILED',
                message: 'GitHub authentication failed. Token may be invalid or expired.',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const user = await response.json() as GitHubUserResponse;

        return reply.code(200).send({
          user: {
            id: user.id,
            login: user.login,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatar_url,
            htmlUrl: user.html_url,
            type: user.type,
            bio: user.bio,
            company: user.company,
            location: user.location,
            blog: user.blog,
            twitterUsername: user.twitter_username,
            publicRepos: user.public_repos,
            publicGists: user.public_gists,
            followers: user.followers,
            following: user.following,
            createdAt: user.created_at,
            updatedAt: user.updated_at,
            hasTwoFactorAuth: user.two_factor_authentication,
            plan: user.plan ? {
              name: user.plan.name,
              space: user.plan.space,
              collaborators: user.plan.collaborators,
              privateRepos: user.plan.private_repos,
            } : undefined,
          },
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to get user info');

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch user information',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/user/orgs
   * List organizations for the authenticated user
   */
  app.get<{ Querystring: ListOrgsQuery }>(
    '/api/v1/github/user/orgs',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Querystring: ListOrgsQuery }>, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required. Provide via Authorization header or x-github-token.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const parsed = ListOrgsQuerySchema.safeParse(request.query);
        const query = parsed.success ? parsed.data : {};

        const params = new URLSearchParams();
        if (query.per_page) params.set('per_page', String(query.per_page));
        if (query.page) params.set('page', String(query.page));

        const response = await fetch(
          `https://api.github.com/user/orgs${params.toString() ? `?${params.toString()}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );

        if (!response.ok) {
          if (response.status === 401) {
            return reply.code(401).send({
              error: {
                code: 'GITHUB_AUTH_FAILED',
                message: 'GitHub authentication failed. Token may be invalid or expired.',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const orgs = await response.json() as GitHubOrgResponse[];

        return reply.code(200).send({
          organizations: orgs.map(org => ({
            id: org.id,
            login: org.login,
            description: org.description,
            avatarUrl: org.avatar_url,
            htmlUrl: org.html_url,
          })),
          count: orgs.length,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to list user orgs');

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch user organizations',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/user/emails
   * List email addresses for the authenticated user
   */
  app.get(
    '/api/v1/github/user/emails',
    { preHandler: requireAuth },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required. Provide via Authorization header or x-github-token.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const response = await fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            return reply.code(401).send({
              error: {
                code: 'GITHUB_AUTH_FAILED',
                message: 'GitHub authentication failed. Token may be invalid or expired.',
                statusCode: 401,
                requestId: request.id,
                timestamp: new Date().toISOString(),
              },
            });
          }
          const errorData = await response.json() as { message?: string };
          throw new Error(errorData.message || `GitHub API error: ${response.status}`);
        }

        const emails = await response.json() as Array<{
          email: string;
          primary: boolean;
          verified: boolean;
          visibility: string | null;
        }>;

        return reply.code(200).send({
          emails: emails.map(email => ({
            email: email.email,
            primary: email.primary,
            verified: email.verified,
            visibility: email.visibility,
          })),
          count: emails.length,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to list user emails');

        return reply.code(500).send({
          error: {
            code: 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch user emails',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );
}
