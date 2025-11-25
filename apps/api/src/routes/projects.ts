import { eq, desc } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import { CreateProjectSchema, UpdateProjectSchema, type CreateProjectInput, type UpdateProjectInput } from '../types/validation.js';

interface ListProjectsQuery {
  limit?: string;
  offset?: string;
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

  // Create project
  app.post<{ Body: CreateProjectInput }>(
    '/api/v1/projects',
    async (request: FastifyRequest<{ Body: CreateProjectInput }>, reply: FastifyReply) => {
      try {
        const validated = CreateProjectSchema.parse(request.body);
        const db = getDb();
        const projectId = uuidv4();

        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id', // TODO: Extract from JWT
          name: validated.name,
          description: validated.description,
          language: validated.language,
          template: validated.template,
          isPublic: validated.isPublic,
          metadata: {
            createdAt: new Date().toISOString(),
          },
        });

        const created = await db
          .select()
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1);

        return reply.code(201).send(created[0]);
      } catch (error: any) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message,
            statusCode: 400,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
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

  // Update project
  app.patch<{ Params: { id: string }; Body: UpdateProjectInput }>(
    '/api/v1/projects/:id',
    async (request: FastifyRequest<{ Params: { id: string }; Body: UpdateProjectInput }>, reply: FastifyReply) => {
      try {
        const validated = UpdateProjectSchema.parse(request.body);
        const db = getDb();
        const projectId = request.params.id;

        const existing = await db
          .select()
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1);

        if (existing.length === 0) {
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

        const updateData = {
          ...(validated.name && { name: validated.name }),
          ...(validated.description !== undefined && { description: validated.description }),
          ...(validated.isPublic !== undefined && { isPublic: validated.isPublic }),
          updatedAt: new Date(),
        };

        await db.update(projects).set(updateData).where(eq(projects.id, projectId));

        const updated = await db
          .select()
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1);

        return reply.code(200).send(updated[0]);
      } catch (error: any) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message,
            statusCode: 400,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  // Delete project
  app.delete<{ Params: { id: string } }>(
    '/api/v1/projects/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const db = getDb();
      const projectId = request.params.id;

      const existing = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId))
        .limit(1);

      if (existing.length === 0) {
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

      await db.delete(projects).where(eq(projects.id, projectId));

      return reply.code(204).send();
    }
  );
}
