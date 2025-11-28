import type { Logger } from 'pino';
import type { SandboxJob, SandboxResult, RunJobRequest } from '../types/index.js';
import { DEFAULT_RESOURCE_LIMITS, DEFAULT_TIMEOUT } from '../types/index.js';
import type { SandboxExecutor } from '../services/executor.js';
import { generateJobId, mergeResourceLimits, now } from '../utils/index.js';
import { JobPriorityQueue } from './priority-queue.js';
import {
  type QueuedJob,
  type QueueConfig,
  type QueueStats,
  type QueueEvents,
  type QueueJobResult,
  type JobPriorityLevel,
  type QueuedJobStatus,
  JobPriority,
  DEFAULT_QUEUE_CONFIG,
  QueueFullError,
  JobNotFoundError,
  JobCancelledError,
} from './types.js';

interface RunningJob {
  job: QueuedJob;
  promise: Promise<SandboxResult>;
  abortController: AbortController;
  startedAt: Date;
}

interface CompletedJob {
  job: QueuedJob;
  result?: SandboxResult;
  error?: string;
  completedAt: Date;
  status: 'completed' | 'failed';
}

export interface JobQueueConfig extends Partial<QueueConfig> {
  executor: SandboxExecutor;
  logger: Logger;
}

export class JobQueue {
  private readonly config: QueueConfig;
  private readonly executor: SandboxExecutor;
  private readonly logger: Logger;
  private readonly events: QueueEvents;

  private readonly pendingQueue: JobPriorityQueue;
  private readonly runningJobs: Map<string, RunningJob>;
  private readonly completedJobs: Map<string, CompletedJob>;
  private readonly jobPromises: Map<string, { resolve: (result: QueueJobResult) => void; reject: (error: Error) => void }>;

  private totalProcessed: number = 0;
  private totalWaitTimeMs: number = 0;
  private totalExecutionTimeMs: number = 0;

  private starvationInterval: NodeJS.Timeout | null = null;
  private isProcessing: boolean = false;
  private isShutdown: boolean = false;

  constructor(queueConfig: JobQueueConfig, events: QueueEvents = {}) {
    this.config = { ...DEFAULT_QUEUE_CONFIG, ...queueConfig };
    this.executor = queueConfig.executor;
    this.logger = queueConfig.logger;
    this.events = events;

    this.pendingQueue = new JobPriorityQueue();
    this.runningJobs = new Map();
    this.completedJobs = new Map();
    this.jobPromises = new Map();

    this.startStarvationPrevention();
  }

  async enqueue(
    request: RunJobRequest,
    priority: JobPriorityLevel = this.config.defaultPriority
  ): Promise<QueueJobResult> {
    if (this.isShutdown) {
      throw new Error('Queue is shut down');
    }

    if (this.pendingQueue.size >= this.config.maxQueueSize) {
      this.events.onQueueFull?.();
      throw new QueueFullError(
        `Queue is full (max size: ${this.config.maxQueueSize})`,
        this.pendingQueue.size,
        this.config.maxQueueSize
      );
    }

    const jobId = generateJobId();
    const resourceLimits = mergeResourceLimits(DEFAULT_RESOURCE_LIMITS, request.resourceLimits);

    const queuedJob: QueuedJob = {
      id: jobId,
      files: request.files,
      command: request.cmd,
      language: request.language,
      timeout: request.timeout ?? DEFAULT_TIMEOUT,
      resourceLimits,
      env: request.env,
      createdAt: now(),
      status: 'pending',
      queuedAt: now(),
      priority,
      attempts: 0,
      maxAttempts: this.config.maxRetries + 1,
      starvationScore: 0,
    };

    this.pendingQueue.enqueue(queuedJob);

    this.logger.info({
      jobId,
      priority,
      queueSize: this.pendingQueue.size,
    }, 'Job enqueued');

    this.events.onJobQueued?.(queuedJob);

    const resultPromise = new Promise<QueueJobResult>((resolve, reject) => {
      this.jobPromises.set(jobId, { resolve, reject });
    });

    this.processQueue();

    return resultPromise;
  }

  async enqueueImmediate(
    request: RunJobRequest,
    priority: JobPriorityLevel = JobPriority.CRITICAL
  ): Promise<SandboxResult> {
    const result = await this.enqueue(request, priority);
    if (result.error) {
      throw new Error(result.error);
    }
    if (!result.result) {
      throw new Error('No result returned from job');
    }
    return result.result;
  }

  getJob(jobId: string): QueuedJob | undefined {
    const pending = this.pendingQueue.find(jobId);
    if (pending) return pending;

    const running = this.runningJobs.get(jobId);
    if (running) return running.job;

    const completed = this.completedJobs.get(jobId);
    if (completed) return completed.job;

    return undefined;
  }

  getJobStatus(jobId: string): QueuedJobStatus | undefined {
    const pending = this.pendingQueue.find(jobId);
    if (pending) return 'queued';

    const running = this.runningJobs.get(jobId);
    if (running) return 'running';

    const completed = this.completedJobs.get(jobId);
    if (completed) return completed.status;

    return undefined;
  }

  getJobResult(jobId: string): QueueJobResult | undefined {
    const completed = this.completedJobs.get(jobId);
    if (!completed) return undefined;

    return {
      job: completed.job,
      result: completed.result,
      error: completed.error,
      completedAt: completed.completedAt,
    };
  }

  cancelJob(jobId: string): boolean {
    const pendingJob = this.pendingQueue.remove(jobId);
    if (pendingJob) {
      pendingJob.status = 'cancelled';
      this.completedJobs.set(jobId, {
        job: pendingJob,
        error: 'Job cancelled before execution',
        completedAt: now(),
        status: 'failed',
      });

      const promise = this.jobPromises.get(jobId);
      if (promise) {
        promise.reject(new JobCancelledError('Job cancelled before execution', jobId));
        this.jobPromises.delete(jobId);
      }

      this.logger.info({ jobId }, 'Pending job cancelled');
      return true;
    }

    const runningJob = this.runningJobs.get(jobId);
    if (runningJob) {
      runningJob.abortController.abort();
      this.logger.info({ jobId }, 'Running job cancellation requested');
      return true;
    }

    return false;
  }

  updatePriority(jobId: string, newPriority: JobPriorityLevel): boolean {
    return this.pendingQueue.updatePriority(jobId, newPriority);
  }

  getStats(): QueueStats {
    const avgWaitTime = this.totalProcessed > 0
      ? this.totalWaitTimeMs / this.totalProcessed
      : 0;
    const avgExecutionTime = this.totalProcessed > 0
      ? this.totalExecutionTimeMs / this.totalProcessed
      : 0;

    return {
      pending: 0,
      queued: this.pendingQueue.size,
      running: this.runningJobs.size,
      completed: this.completedJobs.size,
      failed: Array.from(this.completedJobs.values()).filter(j => j.status === 'failed').length,
      totalProcessed: this.totalProcessed,
      averageWaitTimeMs: avgWaitTime,
      averageExecutionTimeMs: avgExecutionTime,
    };
  }

  listPendingJobs(): QueuedJob[] {
    return this.pendingQueue.toArray();
  }

  listRunningJobs(): QueuedJob[] {
    return Array.from(this.runningJobs.values()).map(r => r.job);
  }

  listCompletedJobs(limit: number = 100): CompletedJob[] {
    const jobs = Array.from(this.completedJobs.values());
    return jobs
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
      .slice(0, limit);
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.isShutdown) {
      return;
    }

    this.isProcessing = true;

    try {
      while (
        !this.isShutdown &&
        !this.pendingQueue.isEmpty &&
        this.runningJobs.size < this.config.maxConcurrency
      ) {
        const job = this.pendingQueue.dequeue();
        if (!job) break;

        this.startJob(job);
      }

      if (this.pendingQueue.isEmpty && this.runningJobs.size === 0) {
        this.events.onQueueEmpty?.();
      }
    } finally {
      this.isProcessing = false;
    }
  }

  private startJob(job: QueuedJob): void {
    const waitTimeMs = Date.now() - job.queuedAt.getTime();
    this.totalWaitTimeMs += waitTimeMs;

    job.status = 'running';
    job.attempts++;
    job.lastAttemptAt = now();

    const abortController = new AbortController();

    const sandboxJob: SandboxJob = {
      id: job.id,
      files: job.files,
      command: job.command,
      language: job.language,
      timeout: job.timeout,
      resourceLimits: job.resourceLimits,
      env: job.env,
      createdAt: job.createdAt,
      status: 'running',
      workspaceDir: job.workspaceDir,
    };

    const promise = this.executor.execute(sandboxJob);

    const runningJob: RunningJob = {
      job,
      promise,
      abortController,
      startedAt: now(),
    };

    this.runningJobs.set(job.id, runningJob);

    this.logger.info({
      jobId: job.id,
      priority: job.priority,
      attempt: job.attempts,
      waitTimeMs,
    }, 'Job started');

    this.events.onJobStarted?.(job);

    promise
      .then((result) => this.handleJobComplete(job, result))
      .catch((error) => this.handleJobError(job, error instanceof Error ? error : new Error(String(error))));
  }

  private handleJobComplete(job: QueuedJob, result: SandboxResult): void {
    const runningJob = this.runningJobs.get(job.id);
    const executionTimeMs = runningJob
      ? Date.now() - runningJob.startedAt.getTime()
      : 0;

    this.totalExecutionTimeMs += executionTimeMs;
    this.runningJobs.delete(job.id);

    job.status = result.status;

    const completedJob: CompletedJob = {
      job,
      result,
      completedAt: now(),
      status: result.status === 'failed' || result.status === 'timeout' ? 'failed' : 'completed',
    };

    this.completedJobs.set(job.id, completedJob);
    this.totalProcessed++;

    this.logger.info({
      jobId: job.id,
      status: result.status,
      executionTimeMs,
      exitCode: result.exitCode,
    }, 'Job completed');

    this.events.onJobCompleted?.(job, result);

    const promise = this.jobPromises.get(job.id);
    if (promise) {
      promise.resolve({
        job,
        result,
        completedAt: now(),
      });
      this.jobPromises.delete(job.id);
    }

    this.processQueue();
  }

  private handleJobError(job: QueuedJob, error: Error): void {
    this.runningJobs.delete(job.id);

    if (job.attempts < job.maxAttempts) {
      this.logger.warn({
        jobId: job.id,
        attempt: job.attempts,
        maxAttempts: job.maxAttempts,
        error: error.message,
      }, 'Job failed, scheduling retry');

      this.events.onJobRetry?.(job, job.attempts);

      job.status = 'pending';
      job.starvationScore = Math.max(0, job.starvationScore - 1);

      setTimeout(() => {
        if (!this.isShutdown) {
          this.pendingQueue.enqueue(job);
          this.processQueue();
        }
      }, this.config.retryDelayMs * job.attempts);
    } else {
      job.status = 'failed';

      const completedJob: CompletedJob = {
        job,
        error: error.message,
        completedAt: now(),
        status: 'failed',
      };

      this.completedJobs.set(job.id, completedJob);
      this.totalProcessed++;

      this.logger.error({
        jobId: job.id,
        attempts: job.attempts,
        error: error.message,
      }, 'Job failed after all retries');

      this.events.onJobFailed?.(job, error);

      const promise = this.jobPromises.get(job.id);
      if (promise) {
        promise.resolve({
          job,
          error: error.message,
          completedAt: now(),
        });
        this.jobPromises.delete(job.id);
      }

      this.processQueue();
    }
  }

  private startStarvationPrevention(): void {
    this.starvationInterval = setInterval(() => {
      if (!this.isShutdown && !this.pendingQueue.isEmpty) {
        const boosted = this.pendingQueue.boostStarvedJobs(
          this.config.starvationThresholdMs,
          1
        );

        if (boosted > 0) {
          this.logger.debug({ boosted }, 'Boosted starved jobs');
        }
      }
    }, this.config.starvationBoostInterval);
  }

  private stopStarvationPrevention(): void {
    if (this.starvationInterval) {
      clearInterval(this.starvationInterval);
      this.starvationInterval = null;
    }
  }

  async drain(timeoutMs: number = 30000): Promise<void> {
    const startTime = Date.now();

    while (
      (this.runningJobs.size > 0 || !this.pendingQueue.isEmpty) &&
      Date.now() - startTime < timeoutMs
    ) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (this.runningJobs.size > 0 || !this.pendingQueue.isEmpty) {
      this.logger.warn({
        running: this.runningJobs.size,
        pending: this.pendingQueue.size,
      }, 'Queue drain timed out');
    }
  }

  async shutdown(graceful: boolean = true): Promise<void> {
    this.isShutdown = true;
    this.stopStarvationPrevention();

    if (graceful) {
      await this.drain();
    }

    for (const [jobId, runningJob] of this.runningJobs) {
      runningJob.abortController.abort();
      this.logger.info({ jobId }, 'Cancelled running job during shutdown');
    }

    for (const [jobId, promise] of this.jobPromises) {
      promise.reject(new Error('Queue shut down'));
    }

    this.pendingQueue.clear();
    this.runningJobs.clear();
    this.jobPromises.clear();

    this.logger.info('Job queue shut down');
  }

  clearCompletedJobs(olderThanMs?: number): number {
    if (!olderThanMs) {
      const count = this.completedJobs.size;
      this.completedJobs.clear();
      return count;
    }

    const cutoff = Date.now() - olderThanMs;
    let cleared = 0;

    for (const [jobId, completed] of this.completedJobs) {
      if (completed.completedAt.getTime() < cutoff) {
        this.completedJobs.delete(jobId);
        cleared++;
      }
    }

    return cleared;
  }
}
