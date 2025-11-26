import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import type { GenerateResponse, ProjectFile } from '../types/index.js';
import { GenerateSchema, type GenerateInput } from '../types/validation.js';
import { createRateLimitMiddleware, RateLimitPresets } from '../middleware/rateLimit.js';
import {
  formatSSEMessage,
  STREAMING_CONFIG,
  type StreamingStartedEvent,
  type StreamingGeneratingEvent,
  type StreamingFileCompletedEvent,
  type StreamingCompletedEvent,
  type StreamingErrorEvent,
} from '../types/streaming.js';

export async function generateRoutes(app: FastifyInstance) {
  const generationRateLimit = createRateLimitMiddleware(RateLimitPresets.generation, 'combined');

  app.post<{ Body: GenerateInput }>(
    '/api/v1/generate',
    { preHandler: [generationRateLimit] },
    async (request: FastifyRequest<{ Body: GenerateInput }>, reply: FastifyReply) => {
      try {
        const validated = GenerateSchema.parse(request.body);

        const db = getDb();
        const projectId = uuidv4();

        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id',
          name: validated.prompt.substring(0, 100),
          language: validated.language,
          template: validated.template,
          metadata: {
            model: validated.model || 'auto',
            prompt: validated.prompt,
            advancedOptions: validated.advanced,
          },
        });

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

  app.post<{ Body: GenerateInput }>(
    '/api/v1/generate/stream',
    { preHandler: [generationRateLimit] },
    async (request: FastifyRequest<{ Body: GenerateInput }>, reply: FastifyReply) => {
      const raw = reply.raw;
      let heartbeatInterval: NodeJS.Timeout | null = null;
      let timeoutTimer: NodeJS.Timeout | null = null;
      let isConnectionClosed = false;

      const cleanup = () => {
        isConnectionClosed = true;
        if (heartbeatInterval) {
          clearInterval(heartbeatInterval);
          heartbeatInterval = null;
        }
        if (timeoutTimer) {
          clearTimeout(timeoutTimer);
          timeoutTimer = null;
        }
      };

      request.raw.on('close', cleanup);
      request.raw.on('error', cleanup);

      const sendEvent = (event: string, data: object): boolean => {
        if (isConnectionClosed) return false;
        try {
          raw.write(formatSSEMessage(event as any, data));
          return true;
        } catch {
          cleanup();
          return false;
        }
      };

      try {
        const validated = GenerateSchema.parse(request.body);

        reply.raw.writeHead(200, {
          'Content-Type': STREAMING_CONFIG.CONTENT_TYPE,
          'Cache-Control': STREAMING_CONFIG.CACHE_CONTROL,
          'Connection': STREAMING_CONFIG.CONNECTION,
          'X-Accel-Buffering': 'no',
        });

        heartbeatInterval = setInterval(() => {
          if (!isConnectionClosed) {
            sendEvent('heartbeat', { type: 'heartbeat', timestamp: new Date().toISOString() });
          }
        }, STREAMING_CONFIG.HEARTBEAT_INTERVAL_MS);

        timeoutTimer = setTimeout(() => {
          if (!isConnectionClosed) {
            const errorEvent: StreamingErrorEvent = {
              type: 'error',
              message: 'Generation timed out after 60 seconds',
              code: 'GENERATION_TIMEOUT',
            };
            sendEvent('error', errorEvent);
            cleanup();
            raw.end();
          }
        }, STREAMING_CONFIG.GENERATION_TIMEOUT_MS);

        const db = getDb();
        const projectId = uuidv4();

        const startedEvent: StreamingStartedEvent = {
          type: 'started',
          projectId,
          timestamp: new Date().toISOString(),
        };
        if (!sendEvent('progress', startedEvent)) {
          cleanup();
          return;
        }

        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id',
          name: validated.prompt.substring(0, 100),
          language: validated.language,
          template: validated.template,
          metadata: {
            model: validated.model || 'auto',
            prompt: validated.prompt,
            advancedOptions: validated.advanced,
          },
        });

        const mockFiles: ProjectFile[] = [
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
            path: 'src/index.js',
            content: `// Generated by Ghost Agent\nconsole.log('Hello from ${validated.prompt.substring(0, 50)}');\n`,
            language: 'javascript',
          },
          {
            path: 'README.md',
            content: `# Generated Project\n\n${validated.prompt}\n`,
            language: 'markdown',
          },
        ];

        for (let i = 0; i < mockFiles.length; i++) {
          if (isConnectionClosed) break;

          const file = mockFiles[i];

          const generatingEvent: StreamingGeneratingEvent = {
            type: 'generating',
            message: `Generating ${file.path}...`,
            progress: Math.round(((i + 0.5) / mockFiles.length) * 100),
          };
          if (!sendEvent('progress', generatingEvent)) break;

          await new Promise(resolve => setTimeout(resolve, 300));

          await db.insert(projectFiles).values({
            id: uuidv4(),
            projectId,
            path: file.path,
            content: file.content,
            language: file.language,
            size: file.content.length,
          });

          const fileCompletedEvent: StreamingFileCompletedEvent = {
            type: 'file_completed',
            file,
          };
          if (!sendEvent('file', fileCompletedEvent)) break;

          await new Promise(resolve => setTimeout(resolve, 100));
        }

        if (!isConnectionClosed) {
          const completedEvent: StreamingCompletedEvent = {
            type: 'completed',
            projectId,
            totalFiles: mockFiles.length,
            metadata: {
              language: validated.language,
              framework: 'generic',
              estimatedSize: '2.5MB',
            },
            downloadUrl: `https://ghostagent.com/download/${projectId}.zip`,
          };
          sendEvent('complete', completedEvent);
        }

        cleanup();
        raw.end();
      } catch (error: any) {
        app.log.error(error);

        if (!isConnectionClosed) {
          try {
            if (!reply.raw.headersSent) {
              reply.raw.writeHead(200, {
                'Content-Type': STREAMING_CONFIG.CONTENT_TYPE,
                'Cache-Control': STREAMING_CONFIG.CACHE_CONTROL,
                'Connection': STREAMING_CONFIG.CONNECTION,
              });
            }

            const errorEvent: StreamingErrorEvent = {
              type: 'error',
              message: error.message || 'An unexpected error occurred',
              code: error.code || 'GENERATION_ERROR',
            };
            sendEvent('error', errorEvent);
          } catch {
          }
        }

        cleanup();
        try {
          raw.end();
        } catch {
        }
      }
    }
  );
}
