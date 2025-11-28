import type {
  SandboxJob,
  SandboxResult,
  RunJobRequest,
  JobStatus,
  ExecutionContext,
} from '../types/index.js';
import { 
  DEFAULT_RESOURCE_LIMITS, 
  DEFAULT_TIMEOUT,
  NotFoundError,
} from '../types/index.js';
import { SandboxExecutor } from './executor.js';
import { generateJobId, mergeResourceLimits, now } from '../utils/index.js';
import {
  JobQueue,
  type JobQueueConfig,
  type QueuedJob,
  type QueueStats,
  type QueueEvents,
  type JobPriorityLevel,
  JobPriority,
  priorityNameToLevel,
} from '../queue/index.js';
import type { Logger } from 'pino';

interface JobRecord {
  job: SandboxJob;
  result?: SandboxResult;
  context?: ExecutionContext;
}

export interface JobManagerConfig {
  executor: SandboxExecutor;
  logger: Logger;
  maxConcurrentJobs: number;
  jobRetentionMs: number;
  enableQueueMode?: boolean;
  maxQueueSize?: number;
  defaultPriority?: JobPriorityLevel;
  maxRetries?: number;
  queueEvents?: QueueEvents;
}

export interface JobManagerStats {
  activeJobs: number;
  totalJobsProcessed: number;
  pendingJobs: number;
  queuedJobs?: number;
}

export interface AsyncJobSubmission {
  jobId: string;
  status: 'queued';
  priority: JobPriorityLevel;
  queuePosition: number;
}

export class JobManager {
  private readonly jobs: Map<string, JobRecord> = new Map();
  private readonly config: JobManagerConfig;
  private readonly jobQueue: JobQueue | null;
  private totalJobsProcessed = 0;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(config: JobManagerConfig) {
    this.config = config;
    this.startCleanupTimer();

    if (config.enableQueueMode) {
      const queueConfig: JobQueueConfig = {
        executor: config.executor,
        logger: config.logger,
        maxConcurrency: config.maxConcurrentJobs,
        maxQueueSize: config.maxQueueSize ?? 1000,
        defaultPriority: config.defaultPriority ?? JobPriority.NORMAL,
        maxRetries: config.maxRetries ?? 3,
      };

      const queueEvents: QueueEvents = {
        ...config.queueEvents,
        onJobCompleted: (job, result) => {
          this.syncQueueJobToRecord(job, result);
          config.queueEvents?.onJobCompleted?.(job, result);
        },
        onJobFailed: (job, error) => {
          this.syncQueueJobToRecord(job, undefined, error.message);
          config.queueEvents?.onJobFailed?.(job, error);
        },
      };

      this.jobQueue = new JobQueue(queueConfig, queueEvents);
      config.logger.info({ maxConcurrency: config.maxConcurrentJobs }, 'Queue mode enabled');
    } else {
      this.jobQueue = null;
    }
  }

  private startCleanupTimer(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldJobs();
      if (this.jobQueue) {
        this.jobQueue.clearCompletedJobs(this.config.jobRetentionMs);
      }
    }, 60000);
  }

  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  private cleanupOldJobs(): void {
    const cutoff = Date.now() - this.config.jobRetentionMs;
    let cleaned = 0;

    for (const [id, record] of this.jobs.entries()) {
      if (record.job.createdAt.getTime() < cutoff && 
          record.result !== undefined) {
        this.jobs.delete(id);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.config.logger.debug({ cleaned }, 'Cleaned up old job records');
    }
  }

  private syncQueueJobToRecord(queuedJob: QueuedJob, result?: SandboxResult, errorMessage?: string): void {
    const sandboxJob: SandboxJob = {
      id: queuedJob.id,
      files: queuedJob.files,
      command: queuedJob.command,
      language: queuedJob.language,
      timeout: queuedJob.timeout,
      resourceLimits: queuedJob.resourceLimits,
      env: queuedJob.env,
      createdAt: queuedJob.createdAt,
      status: queuedJob.status,
      workspaceDir: queuedJob.workspaceDir,
    };

    const record: JobRecord = {
      job: sandboxJob,
      result: result ?? (errorMessage ? {
        id: queuedJob.id,
        status: 'failed',
        stdout: '',
        stderr: errorMessage,
        exitCode: 1,
        metrics: {
          startTime: queuedJob.createdAt,
          endTime: now(),
          durationMs: Date.now() - queuedJob.createdAt.getTime(),
        },
        error: errorMessage,
        timedOut: false,
        truncated: false,
      } : undefined),
    };

    this.jobs.set(queuedJob.id, record);
    this.totalJobsProcessed++;
  }

  async submitJob(request: RunJobRequest): Promise<SandboxResult> {
    const jobId = generateJobId();
    const resourceLimits = mergeResourceLimits(
      DEFAULT_RESOURCE_LIMITS,
      request.resourceLimits
    );

    const job: SandboxJob = {
      id: jobId,
      files: request.files,
      command: request.cmd,
      language: request.language,
      timeout: request.timeout ?? DEFAULT_TIMEOUT,
      resourceLimits,
      env: request.env,
      createdAt: now(),
      status: 'pending',
    };

    const record: JobRecord = { job };
    this.jobs.set(jobId, record);

    this.config.logger.info(
      { jobId, command: job.command, timeout: job.timeout },
      'Job submitted'
    );

    try {
      job.status = 'running';
      const result = await this.config.executor.execute(job);
      
      record.result = result;
      job.status = result.status;
      this.totalJobsProcessed++;

      return result;
    } catch (error) {
      job.status = 'failed';
      const errorResult: SandboxResult = {
        id: jobId,
        status: 'failed',
        stdout: '',
        stderr: error instanceof Error ? error.message : 'Unknown error',
        exitCode: 1,
        metrics: {
          startTime: job.createdAt,
          endTime: now(),
          durationMs: Date.now() - job.createdAt.getTime(),
        },
        error: error instanceof Error ? error.message : 'Unknown error',
        timedOut: false,
        truncated: false,
      };

      record.result = errorResult;
      this.totalJobsProcessed++;

      return errorResult;
    }
  }

  async submitJobAsync(
    request: RunJobRequest,
    priority?: JobPriorityLevel | keyof typeof JobPriority
  ): Promise<AsyncJobSubmission> {
    if (!this.jobQueue) {
      throw new Error('Queue mode is not enabled. Set enableQueueMode: true in config.');
    }

    const priorityLevel: JobPriorityLevel = typeof priority === 'string'
      ? priorityNameToLevel(priority)
      : priority ?? this.config.defaultPriority ?? JobPriority.NORMAL;

    const queueResult = this.jobQueue.enqueue(request, priorityLevel);

    queueResult.then((result) => {
      if (result.result) {
        this.syncQueueJobToRecord(result.job, result.result);
      } else if (result.error) {
        this.syncQueueJobToRecord(result.job, undefined, result.error);
      }
    }).catch(() => {
    });

    const pending = this.jobQueue.listPendingJobs();
    const jobIndex = pending.findIndex(j => j.id === pending[0]?.id);

    return {
      jobId: pending[0]?.id ?? '',
      status: 'queued',
      priority: priorityLevel,
      queuePosition: jobIndex >= 0 ? jobIndex + 1 : pending.length,
    };
  }

  async submitJobWithPriority(
    request: RunJobRequest,
    priority: JobPriorityLevel | keyof typeof JobPriority
  ): Promise<SandboxResult> {
    if (!this.jobQueue) {
      return this.submitJob(request);
    }

    const priorityLevel: JobPriorityLevel = typeof priority === 'string'
      ? priorityNameToLevel(priority)
      : priority;

    const result = await this.jobQueue.enqueue(request, priorityLevel);
    
    if (result.error) {
      throw new Error(result.error);
    }
    
    if (!result.result) {
      throw new Error('No result returned from job');
    }

    return result.result;
  }

  getJob(jobId: string): JobRecord {
    const record = this.jobs.get(jobId);
    if (record) {
      return record;
    }

    if (this.jobQueue) {
      const queuedJob = this.jobQueue.getJob(jobId);
      if (queuedJob) {
        const queueResult = this.jobQueue.getJobResult(jobId);
        return {
          job: {
            id: queuedJob.id,
            files: queuedJob.files,
            command: queuedJob.command,
            language: queuedJob.language,
            timeout: queuedJob.timeout,
            resourceLimits: queuedJob.resourceLimits,
            env: queuedJob.env,
            createdAt: queuedJob.createdAt,
            status: queuedJob.status,
            workspaceDir: queuedJob.workspaceDir,
          },
          result: queueResult?.result,
        };
      }
    }

    throw new NotFoundError(`Job not found: ${jobId}`);
  }

  getJobStatus(jobId: string): { status: JobStatus; result?: SandboxResult } {
    try {
      const record = this.getJob(jobId);
      return {
        status: record.job.status,
        result: record.result,
      };
    } catch (error) {
      if (this.jobQueue) {
        const queueStatus = this.jobQueue.getJobStatus(jobId);
        if (queueStatus) {
          const statusMap: Record<string, JobStatus> = {
            pending: 'pending',
            queued: 'pending',
            running: 'running',
            completed: 'completed',
            failed: 'failed',
          };
          return {
            status: statusMap[queueStatus] ?? 'pending',
            result: this.jobQueue.getJobResult(jobId)?.result,
          };
        }
      }
      throw error;
    }
  }

  cancelJob(jobId: string): boolean {
    if (this.jobQueue) {
      const cancelled = this.jobQueue.cancelJob(jobId);
      if (cancelled) {
        this.config.logger.info({ jobId }, 'Job cancelled via queue');
        return true;
      }
    }

    const record = this.jobs.get(jobId);
    if (!record) {
      throw new NotFoundError(`Job not found: ${jobId}`);
    }

    if (record.job.status === 'running' && record.context) {
      this.config.executor.cancelJob(record.context);
      record.job.status = 'cancelled';
      this.config.logger.info({ jobId }, 'Job cancelled');
      return true;
    }

    if (record.job.status === 'pending') {
      record.job.status = 'cancelled';
      record.result = {
        id: jobId,
        status: 'cancelled',
        stdout: '',
        stderr: 'Job was cancelled before execution',
        exitCode: null,
        metrics: {
          startTime: record.job.createdAt,
          endTime: now(),
        },
        timedOut: false,
        truncated: false,
      };
      this.config.logger.info({ jobId }, 'Pending job cancelled');
      return true;
    }

    return false;
  }

  updateJobPriority(jobId: string, priority: JobPriorityLevel | keyof typeof JobPriority): boolean {
    if (!this.jobQueue) {
      this.config.logger.warn({ jobId }, 'Cannot update priority: queue mode not enabled');
      return false;
    }

    const priorityLevel: JobPriorityLevel = typeof priority === 'string'
      ? priorityNameToLevel(priority)
      : priority;

    return this.jobQueue.updatePriority(jobId, priorityLevel);
  }

  getStats(): JobManagerStats {
    let activeJobs = 0;
    let pendingJobs = 0;

    for (const record of this.jobs.values()) {
      if (record.job.status === 'running') {
        activeJobs++;
      } else if (record.job.status === 'pending') {
        pendingJobs++;
      }
    }

    const stats: JobManagerStats = {
      activeJobs,
      pendingJobs,
      totalJobsProcessed: this.totalJobsProcessed,
    };

    if (this.jobQueue) {
      const queueStats = this.jobQueue.getStats();
      stats.activeJobs += queueStats.running;
      stats.pendingJobs += queueStats.pending;
      stats.queuedJobs = queueStats.queued;
      stats.totalJobsProcessed += queueStats.totalProcessed - this.totalJobsProcessed;
    }

    return stats;
  }

  getQueueStats(): QueueStats | null {
    if (!this.jobQueue) {
      return null;
    }
    return this.jobQueue.getStats();
  }

  listJobs(limit = 100): Array<{ id: string; status: JobStatus; createdAt: Date }> {
    const jobs: Array<{ id: string; status: JobStatus; createdAt: Date }> = [];
    
    for (const [id, record] of this.jobs.entries()) {
      jobs.push({
        id,
        status: record.job.status,
        createdAt: record.job.createdAt,
      });
    }

    if (this.jobQueue) {
      const pendingJobs = this.jobQueue.listPendingJobs();
      for (const queuedJob of pendingJobs) {
        if (!jobs.find(j => j.id === queuedJob.id)) {
          jobs.push({
            id: queuedJob.id,
            status: 'pending',
            createdAt: queuedJob.createdAt,
          });
        }
      }

      const runningJobs = this.jobQueue.listRunningJobs();
      for (const queuedJob of runningJobs) {
        if (!jobs.find(j => j.id === queuedJob.id)) {
          jobs.push({
            id: queuedJob.id,
            status: 'running',
            createdAt: queuedJob.createdAt,
          });
        }
      }
    }

    return jobs
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  listQueuedJobs(): QueuedJob[] {
    if (!this.jobQueue) {
      return [];
    }
    return this.jobQueue.listPendingJobs();
  }

  listRunningQueuedJobs(): QueuedJob[] {
    if (!this.jobQueue) {
      return [];
    }
    return this.jobQueue.listRunningJobs();
  }

  isQueueEnabled(): boolean {
    return this.jobQueue !== null;
  }

  async shutdown(graceful = true): Promise<void> {
    this.stopCleanup();
    
    if (this.jobQueue) {
      await this.jobQueue.shutdown(graceful);
    }
    
    this.config.logger.info('JobManager shut down');
  }
}
