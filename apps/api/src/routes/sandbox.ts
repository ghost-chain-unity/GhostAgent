/**
 * Sandbox API Routes
 * Phase 2.6 - Code Execution API with SSE support
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import {
  jobQueue,
  securityScanner,
  sandboxAuditLogger,
  loadSandboxConfig,
  LANGUAGE_LIMITS,
} from '../services/sandbox/index.js';
import type {
  SupportedLanguage,
  ExecutionRequest,
  ExecutionJob,
} from '../services/sandbox/types.js';

const MAX_CODE_LENGTH = 50000;
const MAX_TIMEOUT_MS = 60000;
const MAX_MEMORY_MB = 256;

const ExecuteSchema = z.object({
  code: z.string().min(1).max(MAX_CODE_LENGTH),
  language: z.enum(['javascript', 'typescript', 'python', 'go', 'rust']),
  stdin: z.string().max(10000).optional(),
  args: z.array(z.string().max(100)).max(10).optional(),
  env: z.record(z.string().max(1000)).optional(),
  limits: z.object({
    cpuTimeMs: z.number().int().min(1000).max(30000).optional(),
    memoryMb: z.number().int().min(16).max(MAX_MEMORY_MB).optional(),
    timeoutMs: z.number().int().min(1000).max(MAX_TIMEOUT_MS).optional(),
    maxOutputBytes: z.number().int().min(1024).max(5242880).optional(),
  }).optional(),
  projectId: z.string().uuid().optional(),
});

const ScanSchema = z.object({
  code: z.string().min(1).max(100000),
  language: z.enum(['javascript', 'typescript', 'python', 'go', 'rust']),
});

type ExecuteBody = z.infer<typeof ExecuteSchema>;
type ScanBody = z.infer<typeof ScanSchema>;

export async function sandboxRoutes(fastify: FastifyInstance): Promise<void> {
  const config = loadSandboxConfig();

  fastify.post<{ Body: ExecuteBody }>(
    '/api/v1/sandbox/execute',
    {
      schema: {
        body: {
          type: 'object',
          required: ['code', 'language'],
          properties: {
            code: { type: 'string', minLength: 1, maxLength: 100000 },
            language: { type: 'string', enum: ['javascript', 'typescript', 'python', 'go', 'rust'] },
            stdin: { type: 'string' },
            args: { type: 'array', items: { type: 'string' } },
            env: { type: 'object', additionalProperties: { type: 'string' } },
            limits: {
              type: 'object',
              properties: {
                cpuTimeMs: { type: 'integer', minimum: 1000, maximum: 60000 },
                memoryMb: { type: 'integer', minimum: 16, maximum: 512 },
                timeoutMs: { type: 'integer', minimum: 1000, maximum: 120000 },
                maxOutputBytes: { type: 'integer', minimum: 1024, maximum: 10485760 },
              },
            },
            projectId: { type: 'string', format: 'uuid' },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Body: ExecuteBody }>, reply: FastifyReply) => {
      const parsed = ExecuteSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'Validation failed',
          issues: parsed.error.issues,
        });
      }

      const { code, language, stdin, args, env, limits, projectId } = parsed.data;

      const securityScan = securityScanner.scan(code, language as SupportedLanguage);
      
      if (!securityScan.safe) {
        return reply.status(400).send({
          error: 'Code failed security scan',
          issues: securityScan.issues.map(i => ({
            severity: i.severity,
            message: i.message,
            line: i.line,
          })),
          score: securityScan.score,
        });
      }

      const userId = (request as any).user?.id;
      const ipAddress = request.ip;
      const userAgent = request.headers['user-agent'];

      const job = await jobQueue.enqueue({
        code,
        language: language as SupportedLanguage,
        stdin,
        args,
        env,
        limits,
        projectId,
        userId,
      }, 0);

      await sandboxAuditLogger.logJobCreated(
        job.request,
        securityScan,
        ipAddress,
        userAgent
      );

      return reply.status(202).send({
        jobId: job.id,
        status: job.status,
        position: jobQueue.getQueuePosition(job.id),
        securityScan: {
          safe: securityScan.safe,
          score: securityScan.score,
          issueCount: securityScan.issues.length,
        },
      });
    }
  );

  fastify.get<{ Params: { jobId: string } }>(
    '/api/v1/sandbox/jobs/:jobId',
    {
      schema: {
        params: {
          type: 'object',
          required: ['jobId'],
          properties: {
            jobId: { type: 'string' },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { jobId: string } }>, reply: FastifyReply) => {
      const { jobId } = request.params;
      const job = jobQueue.getJob(jobId);

      if (!job) {
        return reply.status(404).send({
          error: 'Job not found',
          jobId,
        });
      }

      return reply.send({
        id: job.id,
        status: job.status,
        position: jobQueue.getQueuePosition(jobId),
        result: job.result,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
      });
    }
  );

  fastify.get<{ Params: { jobId: string } }>(
    '/api/v1/sandbox/jobs/:jobId/stream',
    async (request: FastifyRequest<{ Params: { jobId: string } }>, reply: FastifyReply) => {
      const { jobId } = request.params;
      const job = jobQueue.getJob(jobId);

      if (!job) {
        return reply.status(404).send({
          error: 'Job not found',
          jobId,
        });
      }

      reply.raw.setHeader('Content-Type', 'text/event-stream');
      reply.raw.setHeader('Cache-Control', 'no-cache');
      reply.raw.setHeader('Connection', 'keep-alive');
      reply.raw.setHeader('Access-Control-Allow-Origin', '*');

      const sendEvent = (event: string, data: any) => {
        reply.raw.write(`event: ${event}\n`);
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      sendEvent('status', {
        jobId: job.id,
        status: job.status,
        position: jobQueue.getQueuePosition(jobId),
      });

      if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
        sendEvent('result', job.result);
        sendEvent('done', { jobId });
        reply.raw.end();
        return;
      }

      const onOutput = ({ jobId: emittedJobId, type, data }: { jobId: string; type: string; data: string }) => {
        if (emittedJobId === jobId) {
          sendEvent('output', { type, data });
        }
      };

      const onCompleted = ({ jobId: emittedJobId, result, cached }: { jobId: string; result: any; cached: boolean }) => {
        if (emittedJobId === jobId) {
          sendEvent('result', { ...result, cached });
          sendEvent('done', { jobId });
          cleanup();
        }
      };

      const onFailed = ({ jobId: emittedJobId, error }: { jobId: string; error: string }) => {
        if (emittedJobId === jobId) {
          sendEvent('error', { error });
          sendEvent('done', { jobId });
          cleanup();
        }
      };

      const onCancelled = ({ jobId: emittedJobId }: { jobId: string }) => {
        if (emittedJobId === jobId) {
          sendEvent('cancelled', { jobId });
          sendEvent('done', { jobId });
          cleanup();
        }
      };

      const cleanup = () => {
        jobQueue.off('job:output', onOutput);
        jobQueue.off('job:completed', onCompleted);
        jobQueue.off('job:failed', onFailed);
        jobQueue.off('job:cancelled', onCancelled);
        reply.raw.end();
      };

      jobQueue.on('job:output', onOutput);
      jobQueue.on('job:completed', onCompleted);
      jobQueue.on('job:failed', onFailed);
      jobQueue.on('job:cancelled', onCancelled);

      request.raw.on('close', cleanup);

      const heartbeat = setInterval(() => {
        sendEvent('heartbeat', { timestamp: Date.now() });
      }, 15000);

      request.raw.on('close', () => {
        clearInterval(heartbeat);
      });
    }
  );

  fastify.post<{ Params: { jobId: string } }>(
    '/api/v1/sandbox/jobs/:jobId/cancel',
    {
      schema: {
        params: {
          type: 'object',
          required: ['jobId'],
          properties: {
            jobId: { type: 'string' },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { jobId: string } }>, reply: FastifyReply) => {
      const { jobId } = request.params;
      const cancelled = await jobQueue.cancelJob(jobId);

      if (!cancelled) {
        return reply.status(404).send({
          error: 'Job not found or already completed',
          jobId,
        });
      }

      const job = jobQueue.getJob(jobId);
      if (job) {
        await sandboxAuditLogger.logJobCancelled(
          jobId,
          job.request.language,
          securityScanner.hashCode(job.request.code),
          job.request.userId,
          job.request.projectId
        );
      }

      return reply.send({
        success: true,
        jobId,
        status: 'cancelled',
      });
    }
  );

  fastify.post<{ Body: ScanBody }>(
    '/api/v1/sandbox/scan',
    {
      schema: {
        body: {
          type: 'object',
          required: ['code', 'language'],
          properties: {
            code: { type: 'string', minLength: 1, maxLength: 100000 },
            language: { type: 'string', enum: ['javascript', 'typescript', 'python', 'go', 'rust'] },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Body: ScanBody }>, reply: FastifyReply) => {
      const parsed = ScanSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: 'Validation failed',
          issues: parsed.error.issues,
        });
      }

      const { code, language } = parsed.data;
      const result = securityScanner.scan(code, language as SupportedLanguage);

      return reply.send(result);
    }
  );

  fastify.get('/api/v1/sandbox/stats', async (_request, reply: FastifyReply) => {
    const stats = jobQueue.getStats();
    return reply.send({
      ...stats,
      config: {
        maxConcurrentJobs: config.maxConcurrentJobs,
        defaultLimits: config.defaultLimits,
      },
    });
  });

  fastify.get('/api/v1/sandbox/jobs', async (_request, reply: FastifyReply) => {
    const jobs = jobQueue.getAllJobs();
    return reply.send({
      total: jobs.length,
      jobs: jobs.map((job: ExecutionJob) => ({
        id: job.id,
        status: job.status,
        language: job.request.language,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        priority: job.priority,
      })),
    });
  });

  fastify.get('/api/v1/sandbox/languages', async (_request, reply: FastifyReply) => {
    const languages = Object.entries(LANGUAGE_LIMITS).map(([language, limits]) => ({
      language,
      limits: {
        ...config.defaultLimits,
        ...limits,
      },
    }));

    return reply.send({ languages });
  });
}
