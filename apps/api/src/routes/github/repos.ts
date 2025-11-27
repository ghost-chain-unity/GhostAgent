/**
 * GitHub Repository Routes
 * Provides endpoints for accessing GitHub repositories via user's OAuth token
 * @module routes/github/repos
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { createRequiredAuthMiddleware } from '../../middleware/auth.js';
import { GitHubOperations } from '../../services/github/index.js';

const ListReposQuerySchema = z.object({
  type: z.enum(['all', 'owner', 'public', 'private', 'member']).optional(),
  sort: z.enum(['created', 'updated', 'pushed', 'full_name']).optional(),
  direction: z.enum(['asc', 'desc']).optional(),
  per_page: z.string().transform(val => parseInt(val, 10)).optional(),
  page: z.string().transform(val => parseInt(val, 10)).optional(),
});

const RepoParamsSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
});

const ContentsQuerySchema = z.object({
  ref: z.string().optional(),
});

const PathParamsSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  '*': z.string().optional(),
});

interface ListReposQuery {
  type?: 'all' | 'owner' | 'public' | 'private' | 'member';
  sort?: 'created' | 'updated' | 'pushed' | 'full_name';
  direction?: 'asc' | 'desc';
  per_page?: string;
  page?: string;
}

interface RepoParams {
  owner: string;
  repo: string;
}

interface ContentsQuery {
  ref?: string;
}

interface PathParams {
  owner: string;
  repo: string;
  '*'?: string;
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
 * Register GitHub repository routes
 * @param app - Fastify instance
 */
export async function githubReposRoutes(app: FastifyInstance) {
  const requireAuth = createRequiredAuthMiddleware(app);

  /**
   * GET /api/v1/github/repos
   * List authenticated user's repositories
   */
  app.get<{ Querystring: ListReposQuery }>(
    '/api/v1/github/repos',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Querystring: ListReposQuery }>, reply: FastifyReply) => {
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
        const parsed = ListReposQuerySchema.safeParse(request.query);
        const query = parsed.success ? parsed.data : {};

        const github = new GitHubOperations(token);
        const repos = await github.repositories.listUserRepositories({
          type: query.type,
          sort: query.sort,
          direction: query.direction,
          perPage: query.per_page,
          page: query.page,
        });

        return reply.code(200).send({
          repositories: repos,
          count: repos.length,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message }, 'Failed to list repositories');
        
        if (error.statusCode === 401) {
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

        return reply.code(error.statusCode || 500).send({
          error: {
            code: error.code || 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch repositories',
            statusCode: error.statusCode || 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/repos/:owner/:repo
   * Get repository details
   */
  app.get<{ Params: RepoParams }>(
    '/api/v1/github/repos/:owner/:repo',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: RepoParams }>, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const parsed = RepoParamsSchema.parse(request.params);
        const github = new GitHubOperations(token);
        const repo = await github.repositories.getRepository(parsed.owner, parsed.repo);

        return reply.code(200).send({
          repository: repo,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, params: request.params }, 'Failed to get repository');

        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: {
              code: 'REPOSITORY_NOT_FOUND',
              message: 'Repository not found or not accessible.',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(error.statusCode || 500).send({
          error: {
            code: error.code || 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch repository',
            statusCode: error.statusCode || 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/repos/:owner/:repo/branches
   * List repository branches
   */
  app.get<{ Params: RepoParams; Querystring: { per_page?: string; page?: string; protected?: string } }>(
    '/api/v1/github/repos/:owner/:repo/branches',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: RepoParams; Querystring: { per_page?: string; page?: string; protected?: string } }>, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const parsed = RepoParamsSchema.parse(request.params);
        const github = new GitHubOperations(token);
        
        const branches = await github.repositories.listBranches(
          parsed.owner, 
          parsed.repo,
          {
            perPage: request.query.per_page ? parseInt(request.query.per_page, 10) : undefined,
            page: request.query.page ? parseInt(request.query.page, 10) : undefined,
            protected: request.query.protected === 'true' ? true : request.query.protected === 'false' ? false : undefined,
          }
        );

        return reply.code(200).send({
          branches,
          count: branches.length,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, params: request.params }, 'Failed to list branches');

        return reply.code(error.statusCode || 500).send({
          error: {
            code: error.code || 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch branches',
            statusCode: error.statusCode || 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/repos/:owner/:repo/contents
   * Get repository file tree (root level)
   */
  app.get<{ Params: RepoParams; Querystring: ContentsQuery }>(
    '/api/v1/github/repos/:owner/:repo/contents',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: RepoParams; Querystring: ContentsQuery }>, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const parsed = RepoParamsSchema.parse(request.params);
        const queryParsed = ContentsQuerySchema.safeParse(request.query);
        const query = queryParsed.success ? queryParsed.data : {};

        const github = new GitHubOperations(token);
        const contents = await github.repositories.getRepositoryContent(
          parsed.owner,
          parsed.repo,
          '',
          query.ref
        );

        return reply.code(200).send({
          contents: Array.isArray(contents) ? contents : [contents],
          path: '/',
          ref: query.ref || 'default',
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, params: request.params }, 'Failed to get contents');

        return reply.code(error.statusCode || 500).send({
          error: {
            code: error.code || 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch repository contents',
            statusCode: error.statusCode || 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/github/repos/:owner/:repo/contents/*
   * Get file or directory content at specific path
   */
  app.get<{ Params: PathParams; Querystring: ContentsQuery }>(
    '/api/v1/github/repos/:owner/:repo/contents/*',
    { preHandler: requireAuth },
    async (request: FastifyRequest<{ Params: PathParams; Querystring: ContentsQuery }>, reply: FastifyReply) => {
      const token = getGitHubToken(request);
      if (!token) {
        return reply.code(401).send({
          error: {
            code: 'MISSING_GITHUB_TOKEN',
            message: 'GitHub access token is required.',
            statusCode: 401,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      try {
        const { owner, repo } = request.params;
        const path = request.params['*'] || '';
        const queryParsed = ContentsQuerySchema.safeParse(request.query);
        const query = queryParsed.success ? queryParsed.data : {};

        const github = new GitHubOperations(token);
        const contents = await github.repositories.getRepositoryContent(
          owner,
          repo,
          path,
          query.ref
        );

        if (Array.isArray(contents)) {
          return reply.code(200).send({
            type: 'directory',
            contents,
            path: `/${path}`,
            ref: query.ref || 'default',
            timestamp: new Date().toISOString(),
          });
        }

        let decodedContent: string | undefined;
        if (contents.content && contents.encoding === 'base64') {
          try {
            decodedContent = Buffer.from(contents.content, 'base64').toString('utf-8');
          } catch {
            decodedContent = undefined;
          }
        }

        return reply.code(200).send({
          type: 'file',
          file: {
            name: contents.name,
            path: contents.path,
            sha: contents.sha,
            size: contents.size,
            encoding: contents.encoding,
            content: decodedContent,
            htmlUrl: contents.htmlUrl,
            downloadUrl: contents.downloadUrl,
          },
          ref: query.ref || 'default',
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        request.log.error({ error: error.message, params: request.params }, 'Failed to get content at path');

        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: {
              code: 'PATH_NOT_FOUND',
              message: 'The specified path was not found in the repository.',
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(error.statusCode || 500).send({
          error: {
            code: error.code || 'GITHUB_API_ERROR',
            message: error.message || 'Failed to fetch content',
            statusCode: error.statusCode || 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );
}
