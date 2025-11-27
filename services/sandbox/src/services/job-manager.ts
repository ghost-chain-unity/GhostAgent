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
}

export interface JobManagerStats {
  activeJobs: number;
  totalJobsProcessed: number;
  pendingJobs: number;
}

export class JobManager {
  private readonly jobs: Map<string, JobRecord> = new Map();
  private readonly config: JobManagerConfig;
  private totalJobsProcessed = 0;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(config: JobManagerConfig) {
    this.config = config;
    this.startCleanupTimer();
  }

  private startCleanupTimer(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldJobs();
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

  getJob(jobId: string): JobRecord {
    const record = this.jobs.get(jobId);
    if (!record) {
      throw new NotFoundError(`Job not found: ${jobId}`);
    }
    return record;
  }

  getJobStatus(jobId: string): { status: JobStatus; result?: SandboxResult } {
    const record = this.getJob(jobId);
    return {
      status: record.job.status,
      result: record.result,
    };
  }

  cancelJob(jobId: string): boolean {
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

    return {
      activeJobs,
      pendingJobs,
      totalJobsProcessed: this.totalJobsProcessed,
    };
  }

  listJobs(limit = 100): Array<{ id: string; status: JobStatus; createdAt: Date }> {
    const jobs: Array<{ id: string; status: JobStatus; createdAt: Date }> = [];
    
    for (const [id, record] of this.jobs.entries()) {
      jobs.push({
        id,
        status: record.job.status,
        createdAt: record.job.createdAt,
      });

      if (jobs.length >= limit) {
        break;
      }
    }

    return jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
