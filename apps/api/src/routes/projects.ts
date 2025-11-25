import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { SQL } from 'drizzle-orm';
import { eq, desc } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';

interface ListProjectsQuery {
  limit?: string;
  offset?: string;
  sort?: string;
  order?: string;
}

export async function projectRoutes(app: FastifyInstance) {
  // List projects
  app.get<{ Querystring: ListProjectsQuery }>(
    '/api/v1/projects',
    async (request: FastifyRequest<{ Querystring: ListProjectsQuery }>, _reply: FastifyReply) => {
      const db = getDb();
      const limit = Math.min(parseInt(request.query.limit || '10'), 100);
      const offset = parseInt(request.query.offset || '0');

      const result = await db
        .select()
        .from(projects)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(projects.createdAt));

      const total = await db.select().from(projects);

      return {
        total: total.length,
        limit,
        offset,
        projects: result,
      };
    }
  );

  // Get project details
  app.get<{ Params: { id: string } }>(
    '/api/v1/projects/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const db = getDb();
      const projectId = request.params.id;

      const project = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId))
        .limit(1);

      if (project.length === 0) {
        return reply.code(404).send({
          error: {
            code: 'PROJECT_NOT_FOUND',
            message: 'Project not found',
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const files = await db
        .select()
        .from(projectFiles)
        .where(eq(projectFiles.projectId, projectId));

      return {
        ...project[0],
        files,
      };
    }
  );

  // Delete project
  app.delete<{ Params: { id: string } }>(
    '/api/v1/projects/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const db = getDb();
      const projectId = request.params.id;

      await db.delete(projects).where(eq(projects.id, projectId));

      return reply.code(204).send();
    }
  );
}
