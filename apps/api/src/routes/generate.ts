import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
// @ts-expect-error - uuid has no type declarations
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/index.js';
import { projects, projectFiles } from '../db/schema.js';
import type { GenerateResponse } from '../types/index.js';
import { GenerateSchema, type GenerateInput } from '../types/validation.js';
import { llmClient } from '../services/llm.js';
import { selectModel, analyzeComplexity, logModelSelection, getModelConfig } from '../services/model-router.js';
import { parseGeneratedProject, detectLanguage } from '../services/response-parser.js';
import { buildPrompt, PROMPTS, validatePrompt, optimizePrompt } from '../prompts/index.js';

export async function generateRoutes(app: FastifyInstance) {
  app.post<{ Body: GenerateInput }>(
    '/api/v1/generate',
    async (request: FastifyRequest<{ Body: GenerateInput }>, reply: FastifyReply) => {
      try {
        // Validate request
        const validated = GenerateSchema.parse(request.body);

        // Validate prompt
        const { valid, errors } = validatePrompt(validated.prompt);
        if (!valid) {
          return reply.code(400).send({
            error: {
              code: 'INVALID_PROMPT',
              message: 'Prompt validation failed',
              statusCode: 400,
              details: { errors },
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        const db = getDb();
        const projectId = uuidv4();

        // Analyze prompt complexity
        const complexity = analyzeComplexity(validated.prompt);

        // Select appropriate model
        const model = selectModel(complexity, validated.language, validated.model);
        const modelConfig = getModelConfig(model);

        logModelSelection(complexity, validated.language, model, 'Auto-selected based on analysis');

        app.log.info(
          {
            projectId,
            complexity,
            model,
            language: validated.language,
          },
          'Starting code generation'
        );

        // Create project record
        await db.insert(projects).values({
          id: projectId,
          userId: 'placeholder-user-id', // TODO: Extract from JWT
          name: validated.prompt.substring(0, 100),
          language: validated.language,
          template: validated.template,
          metadata: {
            model,
            complexity,
            prompt: validated.prompt,
            advancedOptions: validated.advanced,
          },
        });

        // Build prompt with template
        const frameworkName = validated.template || 'vanilla';
        const extraRequirements =
          validated.template && validated.template.length > 0
            ? `\n- Template/Framework: ${validated.template}`
            : '';

        const ext = getExtensionForLanguage(validated.language);

        const fullPrompt = buildPrompt(PROMPTS.generateProject, {
          description: validated.prompt,
          language: validated.language,
          framework: frameworkName,
          ext,
          extraRequirements,
        });

        const optimized = optimizePrompt(fullPrompt);

        // Call LLM
        let llmResponse: string;
        try {
          const result = await llmClient.generate({
            model: model,
            prompt: optimized,
            maxTokens: validated.advanced?.maxTokens || modelConfig.maxTokens,
            temperature: validated.advanced?.temperature || modelConfig.temperature,
            topP: validated.advanced?.topP,
          });

          llmResponse = result.text;
        } catch (llmError) {
          app.log.error({ error: llmError, model }, 'LLM generation failed');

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

        // Parse response
        const parsed = parseGeneratedProject(llmResponse);

        if (parsed.files.length === 0) {
          app.log.warn({ projectId }, 'No files generated');

          return reply.code(400).send({
            error: {
              code: 'NO_FILES_GENERATED',
              message: 'Failed to generate project files from model response',
              statusCode: 400,
              details: { errors: parsed.errors },
              requestId: request.id,
              timestamp: new Date().toISOString(),
            },
          });
        }

        // Store files in database
        for (const file of parsed.files) {
          await db.insert(projectFiles).values({
            id: uuidv4(),
            projectId,
            path: file.path,
            content: file.content,
            language: file.language || detectLanguage(file.path),
            size: file.content.length,
          });
        }

        app.log.info(
          {
            projectId,
            fileCount: parsed.files.length,
            totalSize: parsed.files.reduce((sum, f) => sum + f.content.length, 0),
          },
          'Project generation completed'
        );

        const response: GenerateResponse = {
          projectId,
          status: 'completed',
          files: parsed.files,
          metadata: {
            language: validated.language,
            framework: frameworkName,
            complexity,
            model,
            filesCount: parsed.files.length,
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

/**
 * Get file extension for programming language
 */
function getExtensionForLanguage(language: string): string {
  const extensions: Record<string, string> = {
    javascript: 'js',
    typescript: 'ts',
    python: 'py',
    go: 'go',
    rust: 'rs',
    java: 'java',
    cpp: 'cpp',
    csharp: 'cs',
    kotlin: 'kt',
    ruby: 'rb',
    php: 'php',
    swift: 'swift',
    kotlin: 'kt',
  };

  return extensions[language.toLowerCase()] || 'txt';
}
