import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import {
  getTemplate,
  listTemplates,
  renderTemplate,
  validateVariables,
  getTemplateStats,
  getAllLanguages,
  getAllFrameworks,
  getAllTags,
  searchTemplates,
} from '../templates/index.js';
import type {
  ListTemplatesQuery,
  ListTemplatesResponse,
  GetTemplateResponse,
  RenderTemplateRequest,
  RenderTemplateResponse,
  TemplateLanguage,
  TemplateFramework,
} from '../templates/types.js';

const RenderTemplateSchema = z.object({
  templateId: z.string().min(1),
  variables: z.object({
    projectName: z.string().min(1).max(100).regex(/^[a-z0-9-_]+$/i),
    description: z.string().max(500).default('A new project'),
    author: z.string().max(100).default('Ghost Agent'),
  }),
  options: z.object({
    includeTests: z.boolean().optional(),
    includeReadme: z.boolean().optional(),
    includeDocker: z.boolean().optional(),
    includeCi: z.boolean().optional(),
  }).optional(),
});

interface ListQuery {
  language?: TemplateLanguage;
  framework?: TemplateFramework;
  tag?: string;
  search?: string;
}

export async function templateRoutes(app: FastifyInstance) {
  app.get<{ Querystring: ListQuery }>(
    '/api/v1/templates',
    async (request: FastifyRequest<{ Querystring: ListQuery }>, _reply: FastifyReply) => {
      const { language, framework, tag, search } = request.query;

      let templates;

      if (search) {
        templates = searchTemplates(search);
      } else {
        const query: ListTemplatesQuery = {};
        if (language) query.language = language;
        if (framework) query.framework = framework;
        if (tag) query.tag = tag;
        templates = listTemplates(query);
      }

      const response: ListTemplatesResponse = {
        total: templates.length,
        templates,
      };

      return response;
    }
  );

  app.get<{ Params: { id: string } }>(
    '/api/v1/templates/:id',
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const template = getTemplate(request.params.id);

      if (!template) {
        return reply.code(404).send({
          error: {
            code: 'TEMPLATE_NOT_FOUND',
            message: `Template '${request.params.id}' not found`,
            statusCode: 404,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const stats = getTemplateStats(template);

      const response: GetTemplateResponse = {
        template: {
          ...template,
        },
      };

      return {
        ...response,
        stats,
      };
    }
  );

  app.post<{ Body: RenderTemplateRequest }>(
    '/api/v1/templates/render',
    async (request: FastifyRequest<{ Body: RenderTemplateRequest }>, reply: FastifyReply) => {
      try {
        const validated = RenderTemplateSchema.parse(request.body);
        const template = getTemplate(validated.templateId);

        if (!template) {
          return reply.code(404).send({
            error: {
              code: 'TEMPLATE_NOT_FOUND',
              message: `Template '${validated.templateId}' not found`,
              statusCode: 404,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const validationErrors = validateVariables(validated.variables);
        if (validationErrors.length > 0) {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid template variables',
              statusCode: 400,
              details: { errors: validationErrors },
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const rendered = renderTemplate(
          template,
          validated.variables,
          validated.options || {}
        );

        const response: RenderTemplateResponse = {
          projectName: validated.variables.projectName,
          language: rendered.language,
          framework: rendered.framework,
          files: rendered.files,
          totalFiles: rendered.files.length,
        };

        return reply.code(200).send(response);
      } catch (error: any) {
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
        throw error;
      }
    }
  );

  app.get(
    '/api/v1/templates/meta/languages',
    async () => {
      return {
        languages: getAllLanguages(),
      };
    }
  );

  app.get(
    '/api/v1/templates/meta/frameworks',
    async () => {
      return {
        frameworks: getAllFrameworks(),
      };
    }
  );

  app.get(
    '/api/v1/templates/meta/tags',
    async () => {
      return {
        tags: getAllTags(),
      };
    }
  );
}
