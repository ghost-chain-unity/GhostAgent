/**
 * Job Queue System for Code Execution
 * Phase 2.6 - Sandbox API
 */

import crypto from 'crypto';
import { EventEmitter } from 'events';
import type {
  ExecutionJob,
  ExecutionRequest,
  ExecutionResult,
  ExecutionStatus,
  JobQueueStats,
} from './types.js';
import { loadSandboxConfig } from './config.js';
import { codeExecutor } from './executor.js';
import { cacheClient } from '../cache/index.js';
import { securityScanner } from './security-scanner.js';

export class JobQueue extends EventEmitter {
  private readonly config = loadSandboxConfig();
  private readonly jobs: Map<string, ExecutionJob> = new Map();
  private readonly pendingQueue: string[] = [];
  private readonly completedJobs: Map<string, ExecutionJob> = new Map();
  private processing = false;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor() {
    super();
    this.startCleanupTimer();
    this.setupExecutorListeners();
  }

  private setupExecutorListeners(): void {
    codeExecutor.on('output', ({ jobId, type, data }) => {
      this.emit('job:output', { jobId, type, data });
    });
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanupOldJobs();
    }, this.config.cleanupIntervalMs);
  }

  private cleanupOldJobs(): void {
    const now = Date.now();
    const retention = this.config.jobRetentionMs;

    for (const [id, job] of this.completedJobs.entries()) {
      if (job.completedAt && now - job.completedAt.getTime() > retention) {
        this.completedJobs.delete(id);
      }
    }
  }

  async enqueue(request: Omit<ExecutionRequest, 'id'>, priority = 0): Promise<ExecutionJob> {
    const id = `job_${crypto.randomBytes(8).toString('hex')}`;
    
    const job: ExecutionJob = {
      id,
      request: { ...request, id },
      status: 'queued',
      result: null,
      createdAt: new Date(),
      startedAt: null,
      completedAt: null,
      priority,
      retries: 0,
      maxRetries: 3,
    };

    this.jobs.set(id, job);
    
    const insertIndex = this.findInsertIndex(priority);
    this.pendingQueue.splice(insertIndex, 0, id);

    this.emit('job:queued', { jobId: id, position: insertIndex + 1 });

    this.processQueue();

    return job;
  }

  private findInsertIndex(priority: number): number {
    for (let i = 0; i < this.pendingQueue.length; i++) {
      const job = this.jobs.get(this.pendingQueue[i]);
      if (job && job.priority < priority) {
        return i;
      }
    }
    return this.pendingQueue.length;
  }

  private async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    try {
      while (this.pendingQueue.length > 0) {
        const runningCount = codeExecutor.getActiveJobCount();
        if (runningCount >= this.config.maxConcurrentJobs) {
          break;
        }

        const jobId = this.pendingQueue.shift();
        if (!jobId) continue;

        const job = this.jobs.get(jobId);
        if (!job) continue;

        this.executeJob(job);
      }
    } finally {
      this.processing = false;
    }
  }

  private async executeJob(job: ExecutionJob): Promise<void> {
    job.status = 'running';
    job.startedAt = new Date();
    this.emit('job:started', { jobId: job.id });

    try {
      const cacheKey = this.getCacheKey(job.request);
      const cachedResult = await this.getCachedResult(cacheKey);
      
      if (cachedResult) {
        job.result = { ...cachedResult, id: job.id };
        job.status = cachedResult.status;
        job.completedAt = new Date();
        this.emit('job:completed', { jobId: job.id, result: job.result, cached: true });
      } else {
        const result = await codeExecutor.execute(job.request);
        job.result = result;
        job.status = result.status;
        job.completedAt = new Date();

        if (result.status === 'completed') {
          await this.cacheResult(cacheKey, result);
        }

        this.emit('job:completed', { jobId: job.id, result, cached: false });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      job.status = 'failed';
      job.completedAt = new Date();
      job.result = {
        id: job.id,
        status: 'failed',
        stdout: '',
        stderr: errorMessage,
        exitCode: 1,
        startedAt: job.startedAt!,
        completedAt: job.completedAt,
        duration: Date.now() - job.startedAt!.getTime(),
        memoryUsed: null,
        error: errorMessage,
      };
      this.emit('job:failed', { jobId: job.id, error: errorMessage });
    }

    this.jobs.delete(job.id);
    this.completedJobs.set(job.id, job);

    setImmediate(() => this.processQueue());
  }

  private getCacheKey(request: ExecutionRequest): string {
    const codeHash = securityScanner.hashCode(request.code);
    return `sandbox:result:${request.language}:${codeHash}`;
  }

  private async getCachedResult(key: string): Promise<ExecutionResult | null> {
    try {
      const cached = await cacheClient.get<ExecutionResult>(key);
      if (cached) {
        return cached;
      }
    } catch {
    }
    return null;
  }

  private async cacheResult(key: string, result: ExecutionResult): Promise<void> {
    try {
      await cacheClient.set(key, result, 3600);
    } catch {
    }
  }

  getJob(jobId: string): ExecutionJob | undefined {
    return this.jobs.get(jobId) || this.completedJobs.get(jobId);
  }

  getJobStatus(jobId: string): ExecutionStatus | null {
    const job = this.getJob(jobId);
    return job?.status ?? null;
  }

  getJobResult(jobId: string): ExecutionResult | null {
    const job = this.getJob(jobId);
    return job?.result ?? null;
  }

  async cancelJob(jobId: string): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    if (job.status === 'queued') {
      const index = this.pendingQueue.indexOf(jobId);
      if (index > -1) {
        this.pendingQueue.splice(index, 1);
      }
      job.status = 'cancelled';
      job.completedAt = new Date();
      this.jobs.delete(jobId);
      this.completedJobs.set(jobId, job);
      this.emit('job:cancelled', { jobId });
      return true;
    }

    if (job.status === 'running') {
      const cancelled = await codeExecutor.cancel(jobId);
      if (cancelled) {
        job.status = 'cancelled';
        job.completedAt = new Date();
        this.jobs.delete(jobId);
        this.completedJobs.set(jobId, job);
        this.emit('job:cancelled', { jobId });
      }
      return cancelled;
    }

    return false;
  }

  getStats(): JobQueueStats {
    let pending = 0;
    let running = 0;
    let completed = 0;
    let failed = 0;
    let totalDuration = 0;
    let durationCount = 0;

    for (const job of this.jobs.values()) {
      switch (job.status) {
        case 'queued':
          pending++;
          break;
        case 'running':
          running++;
          break;
      }
    }

    for (const job of this.completedJobs.values()) {
      if (job.status === 'completed') {
        completed++;
        if (job.result?.duration) {
          totalDuration += job.result.duration;
          durationCount++;
        }
      } else if (job.status === 'failed' || job.status === 'timeout') {
        failed++;
      }
    }

    return {
      pending,
      running,
      completed,
      failed,
      avgDurationMs: durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
      totalExecutions: completed + failed,
    };
  }

  getQueuePosition(jobId: string): number {
    const index = this.pendingQueue.indexOf(jobId);
    return index > -1 ? index + 1 : 0;
  }

  getAllJobs(): ExecutionJob[] {
    return [
      ...Array.from(this.jobs.values()),
      ...Array.from(this.completedJobs.values()),
    ];
  }

  shutdown(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    for (const jobId of this.jobs.keys()) {
      codeExecutor.cancel(jobId);
    }
  }
}

export const jobQueue = new JobQueue();
