import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import type { GenerateResponse, ProjectFile } from '../types/index.js';
import { GenerateSchema, type GenerateInput } from '../types/validation.js';
import { LLMClient } from '../services/llm/index.js';
import { ModelRouter } from '../services/router/index.js';
import { FallbackExecutor, createFallbackExecutor } from '../services/router/fallback.js';
import { retryWithBackoff } from '../services/router/retry.js';
import { parseResponse } from '../services/parser/index.js';
import { buildProjectPrompt, createPromptBuilder, PROJECT_GENERATION_TEMPLATE } from '../services/prompts/index.js';
import type { RouterRequest } from '../services/router/types.js';

export async function generateRoutes(app: FastifyInstance) {
  const llmClient = new LLMClient();
  const modelRouter = new ModelRouter();
  const fallbackExecutor = createFallbackExecutor();
  const promptBuilder = createPromptBuilder(PROJECT_GENERATION_TEMPLATE);

  app.post<{ Body: GenerateInput }>(
    '/api/v1/generate',
    async (request: FastifyRequest<{ Body: GenerateInput }>, reply: FastifyReply) => {
      try {
        const validated = GenerateSchema.parse(request.body);
        const db = getDb();
        const projectId = uuidv4();

        // Route request to select best model
        const routerRequest: RouterRequest = {
          prompt: validated.prompt,
          language: validated.language,
          requestedModel: validated.model !== 'auto' ? validated.model : undefined,
        };

        const modelSelection = modelRouter.selectModel(routerRequest);
        app.log.info(
          {
            projectId,
            model: modelSelection.primaryModel,
            taskType: modelSelection.taskType,
            reasoning: modelSelection.reasoning,
          },
          'Model selected'
        );

        // Create project record
        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id',
          name: validated.prompt.substring(0, 100),
          language: validated.language,
          template: validated.template,
          metadata: {
            model: modelSelection.primaryModel,
            taskType: modelSelection.taskType,
            prompt: validated.prompt,
            advancedOptions: validated.advanced,
          },
        });

        // Build optimized prompt
        const builtPrompt = buildProjectPrompt(
          {
            description: validated.prompt,
            language: validated.language,
            framework: validated.template,
            includeTests: validated.advanced?.includeTests ?? true,
            includeReadme: validated.advanced?.includeREADME ?? true,
          }
        );

        // Generate code with LLM using fallback & retry
        let llmResponse;
        try {
          // Define handler with retry logic
          const generateWithRetry = async () => {
            return await retryWithBackoff(
              () => llmClient.generate({
                model: modelSelection.primaryModel,
                prompt: builtPrompt.userPrompt,
                maxTokens: validated.advanced?.maxTokens,
                temperature: validated.advanced?.temperature,
                topP: validated.advanced?.topP,
              }),
              { maxRetries: 2, baseDelayMs: 500 }
            );
          };

          // Execute with fallback chain
          const executionResult = await fallbackExecutor.executeWithFallback(
            modelSelection.taskType,
            async (modelId) => {
              const retryResult = await generateWithRetry();
              if (retryResult.success) {
                return retryResult.result;
              }
              throw new Error(`Generation failed after ${retryResult.attempts} attempts`);
            },
            {
              skipUnavailableModels: true,
              onFallback: (fromModel, toModel, error) => {
                app.log.warn(
                  { fromModel, toModel, error: error.message },
                  'Falling back to alternative model'
                );
              },
            }
          );

          llmResponse = executionResult.result?.generatedText;

          if (!llmResponse) {
            throw new Error('No response text from LLM');
          }

          app.log.info(
            {
              projectId,
              model: modelSelection.primaryModel,
              attempts: executionResult.attempts,
              durationMs: executionResult.durationMs,
            },
            'LLM generation succeeded with fallback system'
          );
        } catch (llmError) {
          app.log.error(
            { error: llmError, model: modelSelection.primaryModel, taskType: modelSelection.taskType },
            'LLM generation failed (all fallbacks exhausted)'
          );

          return reply.code(503).send({
            error: {
              code: 'LLM_ERROR',
              message: 'Code generation service temporarily unavailable',
              statusCode: 503,
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        // Parse generated response
        const parsedResponse = parseResponse(llmResponse);

        if (parsedResponse.files.length === 0) {
          app.log.warn({ projectId, errors: parsedResponse.errors }, 'No files generated');
          return reply.code(400).send({
            error: {
              code: 'NO_FILES_GENERATED',
              message: 'Failed to generate project files',
              statusCode: 400,
              details: { errors: parsedResponse.errors },
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        // Store files in database
        const projectFiles_insert: ProjectFile[] = [];
        for (const file of parsedResponse.files) {
          await db.insert(projectFiles).values({
            id: uuidv4(),
            projectId,
            path: file.path,
            content: file.content,
            language: file.language,
            size: file.content.length,
          });
          projectFiles_insert.push({
            path: file.path,
            content: file.content,
            language: file.language,
          });
        }

        app.log.info(
          {
            projectId,
            fileCount: parsedResponse.files.length,
            totalSize: parsedResponse.metadata.totalSize,
          },
          'Project generation completed'
        );

        const response: GenerateResponse = {
          projectId,
          status: 'completed',
          files: projectFiles_insert,
          metadata: {
            language: validated.language,
            framework: validated.template,
            filesCount: parsedResponse.files.length,
            model: modelSelection.primaryModel,
          },
          downloadUrl: `/api/v1/projects/${projectId}/download`,
        };

        return reply.code(200).send(response);
      } catch (error: any) {
        app.log.error({ error, requestId: request.id }, 'Generation endpoint error');

        if (error.name === 'ZodError') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Request validation failed',
              statusCode: 400,
              details: { issues: error.issues },
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        return reply.code(500).send({
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'An unexpected error occurred',
            statusCode: 500,
            requestId: request.id,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );
}

