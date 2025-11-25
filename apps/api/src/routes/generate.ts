import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import type { GenerateRequest, GenerateResponse } from '../types/index.js';

const GenerateSchema = z.object({
  prompt: z.string().min(5),
  language: z.string(),
  template: z.string().optional(),
  model: z.enum(['auto', 'deepseek-33b', 'qwen-32b', 'starcoder-7b']).optional(),
  advanced: z.object({
    maxTokens: z.number().optional(),
    temperature: z.number().optional(),
    includeTests: z.boolean().optional(),
    includeREADME: z.boolean().optional(),
  }).optional(),
});

export async function generateRoutes(app: FastifyInstance) {
  app.post<{ Body: GenerateRequest }>(
    '/api/v1/generate',
    async (request: FastifyRequest<{ Body: GenerateRequest }>, reply: FastifyReply) => {
      try {
        // Validate request
        const validated = GenerateSchema.parse(request.body);

        const db = getDb();
        const projectId = uuidv4();

        // Create project record
        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id', // TODO: Extract from JWT
          name: validated.prompt.substring(0, 100),
          language: validated.language,
          template: validated.template,
          metadata: {
            model: validated.model || 'auto',
            prompt: validated.prompt,
            advancedOptions: validated.advanced,
          },
        });

        // Mock response - replace with actual LLM integration
        const mockFiles = [
          {
            path: 'package.json',
            content: JSON.stringify(
              {
                name: 'generated-project',
                version: '0.1.0',
                type: 'module',
                scripts: { dev: 'node src/index.js' },
              },
              null,
              2
            ),
            language: 'json',
          },
          {
            path: 'README.md',
            content: `# Generated Project\n\n${validated.prompt}\n`,
            language: 'markdown',
          },
        ];

        // Store files
        for (const file of mockFiles) {
          await db.insert(projectFiles).values({
            id: uuidv4(),
            projectId,
            path: file.path,
            content: file.content,
            language: file.language,
            size: file.content.length,
          });
        }

        const response: GenerateResponse = {
          projectId,
          status: 'completed',
          files: mockFiles,
          metadata: {
            language: validated.language,
            framework: 'generic',
            estimatedSize: '2.5MB',
          },
          downloadUrl: `https://ghostagent.com/download/${projectId}.zip`,
        };

        return reply.code(200).send(response);
      } catch (error: any) {
        app.log.error(error);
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
}
