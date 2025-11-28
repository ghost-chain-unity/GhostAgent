import type { SandboxJob, SandboxResult, JobStatus } from '../types/index.js';

export const JobPriority = {
  CRITICAL: 0,
  HIGH: 1,
  NORMAL: 2,
  LOW: 3,
} as const;

export type JobPriorityLevel = typeof JobPriority[keyof typeof JobPriority];

export type JobPriorityName = keyof typeof JobPriority;

export interface QueuedJob extends SandboxJob {
  queuedAt: Date;
  priority: JobPriorityLevel;
  attempts: number;
  maxAttempts: number;
  lastAttemptAt?: Date;
  scheduledAt?: Date;
  starvationScore: number;
}

export interface QueueConfig {
  maxConcurrency: number;
  maxQueueSize: number;
  defaultPriority: JobPriorityLevel;
  maxRetries: number;
  retryDelayMs: number;
  starvationThresholdMs: number;
  starvationBoostInterval: number;
}

export const DEFAULT_QUEUE_CONFIG: QueueConfig = {
  maxConcurrency: 10,
  maxQueueSize: 1000,
  defaultPriority: JobPriority.NORMAL,
  maxRetries: 3,
  retryDelayMs: 1000,
  starvationThresholdMs: 30000,
  starvationBoostInterval: 10000,
};

export type QueuedJobStatus = 'pending' | 'queued' | 'running' | 'completed' | 'failed';

export interface QueueJobResult {
  job: QueuedJob;
  result?: SandboxResult;
  error?: string;
  completedAt?: Date;
}

export interface QueueStats {
  pending: number;
  queued: number;
  running: number;
  completed: number;
  failed: number;
  totalProcessed: number;
  averageWaitTimeMs: number;
  averageExecutionTimeMs: number;
}

export interface QueueEvents {
  onJobQueued?: (job: QueuedJob) => void;
  onJobStarted?: (job: QueuedJob) => void;
  onJobCompleted?: (job: QueuedJob, result: SandboxResult) => void;
  onJobFailed?: (job: QueuedJob, error: Error) => void;
  onJobRetry?: (job: QueuedJob, attempt: number) => void;
  onQueueEmpty?: () => void;
  onQueueFull?: () => void;
}

export class QueueFullError extends Error {
  constructor(message: string, public currentSize: number, public maxSize: number) {
    super(message);
    this.name = 'QueueFullError';
  }
}

export class JobNotFoundError extends Error {
  constructor(message: string, public jobId: string) {
    super(message);
    this.name = 'JobNotFoundError';
  }
}

export class JobCancelledError extends Error {
  constructor(message: string, public jobId: string) {
    super(message);
    this.name = 'JobCancelledError';
  }
}

export function priorityNameToLevel(name: JobPriorityName): JobPriorityLevel {
  return JobPriority[name];
}

export function priorityLevelToName(level: JobPriorityLevel): JobPriorityName {
  const entries = Object.entries(JobPriority) as [JobPriorityName, JobPriorityLevel][];
  const found = entries.find(([_, value]) => value === level);
  return found ? found[0] : 'NORMAL';
}
