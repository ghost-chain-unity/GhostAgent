/**
 * GitHub Routes Index
 * Aggregates all GitHub-related API routes
 * @module routes/github
 */

import type { FastifyInstance } from 'fastify';
import { githubReposRoutes } from './repos.js';
import { githubInstallationsRoutes } from './installations.js';
import { githubUserRoutes } from './user.js';

/**
 * Register all GitHub routes
 * Route prefix: /api/v1/github
 * @param app - Fastify instance
 */
export async function githubRoutes(app: FastifyInstance) {
  await githubReposRoutes(app);
  await githubInstallationsRoutes(app);
  await githubUserRoutes(app);

  app.get('/api/v1/github', async (_request, reply) => {
    return reply.code(200).send({
      service: 'github',
      version: 'v1',
      endpoints: {
        repos: {
          list: 'GET /api/v1/github/repos',
          get: 'GET /api/v1/github/repos/:owner/:repo',
          branches: 'GET /api/v1/github/repos/:owner/:repo/branches',
          contents: 'GET /api/v1/github/repos/:owner/:repo/contents',
          contentsPath: 'GET /api/v1/github/repos/:owner/:repo/contents/*',
        },
        installations: {
          list: 'GET /api/v1/github/installations',
          get: 'GET /api/v1/github/installations/:id',
          repos: 'GET /api/v1/github/installations/:id/repos',
          token: 'POST /api/v1/github/installations/:id/token',
        },
        user: {
          info: 'GET /api/v1/github/user',
          orgs: 'GET /api/v1/github/user/orgs',
          emails: 'GET /api/v1/github/user/emails',
        },
      },
      timestamp: new Date().toISOString(),
    });
  });
}

export { githubReposRoutes } from './repos.js';
export { githubInstallationsRoutes } from './installations.js';
export { githubUserRoutes } from './user.js';
