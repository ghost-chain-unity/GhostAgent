import { z } from 'zod';

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'timeout';

export type SupportedLanguage = 
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'go'
  | 'rust'
  | 'bash'
  | 'shell';

export interface ResourceLimits {
  maxCpuTime: number;
  maxMemoryMb: number;
  maxProcesses: number;
  maxFileSize: number;
  maxFiles: number;
  maxOutputSize: number;
}

export interface RuntimeConfig {
  language: SupportedLanguage;
  version?: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
  workingDir?: string;
}

export interface SandboxFile {
  path: string;
  content: string;
  encoding?: 'utf8' | 'base64';
  executable?: boolean;
}

export interface SandboxJob {
  id: string;
  files: SandboxFile[];
  command: string[];
  language?: SupportedLanguage;
  timeout: number;
  resourceLimits: ResourceLimits;
  env?: Record<string, string>;
  createdAt: Date;
  status: JobStatus;
  workspaceDir?: string;
}

export interface ExecutionMetrics {
  startTime: Date;
  endTime?: Date;
  durationMs?: number;
  peakMemoryMb?: number;
  cpuTimeMs?: number;
}

export interface SandboxResult {
  id: string;
  status: JobStatus;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal?: string;
  metrics: ExecutionMetrics;
  error?: string;
  timedOut: boolean;
  truncated: boolean;
}

export interface ExecutionContext {
  job: SandboxJob;
  workspaceDir: string;
  startTime: Date;
  abortController: AbortController;
}

export const DEFAULT_RESOURCE_LIMITS: ResourceLimits = {
  maxCpuTime: 30000,
  maxMemoryMb: 256,
  maxProcesses: 10,
  maxFileSize: 10 * 1024 * 1024,
  maxFiles: 100,
  maxOutputSize: 1024 * 1024,
};

export const DEFAULT_TIMEOUT = 30000;

export const SandboxFileSchema = z.object({
  path: z.string().min(1).max(500),
  content: z.string().max(10 * 1024 * 1024),
  encoding: z.enum(['utf8', 'base64']).optional().default('utf8'),
  executable: z.boolean().optional().default(false),
});

export const ResourceLimitsSchema = z.object({
  maxCpuTime: z.number().min(1000).max(300000).optional(),
  maxMemoryMb: z.number().min(16).max(2048).optional(),
  maxProcesses: z.number().min(1).max(50).optional(),
  maxFileSize: z.number().min(1024).max(100 * 1024 * 1024).optional(),
  maxFiles: z.number().min(1).max(1000).optional(),
  maxOutputSize: z.number().min(1024).max(10 * 1024 * 1024).optional(),
});

export const RunJobRequestSchema = z.object({
  files: z.array(SandboxFileSchema).min(0).max(100).optional().default([]),
  cmd: z.array(z.string()).min(1).max(100),
  language: z.enum(['javascript', 'typescript', 'python', 'go', 'rust', 'bash', 'shell']).optional(),
  timeout: z.number().min(1000).max(300000).optional().default(DEFAULT_TIMEOUT),
  resourceLimits: ResourceLimitsSchema.optional(),
  env: z.record(z.string()).optional(),
});

export type RunJobRequest = z.infer<typeof RunJobRequestSchema>;

export interface RunJobResponse {
  id: string;
  status: JobStatus;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  ok: boolean;
  metrics?: ExecutionMetrics;
  error?: string;
}

export interface JobStatusResponse {
  id: string;
  status: JobStatus;
  createdAt: string;
  result?: SandboxResult;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  activeJobs: number;
  totalJobsProcessed: number;
  timestamp: string;
}

export interface ErrorResponse {
  error: string;
  code: string;
  message: string;
  details?: unknown;
}

export class SandboxError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: unknown
  ) {
    super(message);
    this.name = 'SandboxError';
  }
}

export class ValidationError extends SandboxError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class ExecutionError extends SandboxError {
  constructor(message: string, details?: unknown) {
    super(message, 'EXECUTION_ERROR', 500, details);
    this.name = 'ExecutionError';
  }
}

export class TimeoutError extends SandboxError {
  constructor(message: string, details?: unknown) {
    super(message, 'TIMEOUT_ERROR', 408, details);
    this.name = 'TimeoutError';
  }
}

export class NotFoundError extends SandboxError {
  constructor(message: string) {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class ResourceLimitViolationError extends SandboxError {
  constructor(
    message: string,
    public violationType: 'cpu' | 'memory' | 'processes' | 'files' | 'output' | 'disk',
    public currentValue: number,
    public limitValue: number
  ) {
    super(message, 'RESOURCE_LIMIT_VIOLATION', 429, { violationType, currentValue, limitValue });
    this.name = 'ResourceLimitViolationError';
  }
}

export class SecurityViolationError extends SandboxError {
  constructor(
    message: string,
    public violationType: 'path_traversal' | 'forbidden_path' | 'network_access' | 'forbidden_command' | 'permission_denied',
    details?: unknown
  ) {
    super(message, 'SECURITY_VIOLATION', 403, { violationType, ...details as object });
    this.name = 'SecurityViolationError';
  }
}

export class PathTraversalError extends SecurityViolationError {
  constructor(
    message: string,
    public attemptedPath: string,
    public resolvedPath: string
  ) {
    super(message, 'path_traversal', { attemptedPath, resolvedPath });
    this.name = 'PathTraversalError';
  }
}

export class ForbiddenPathAccessError extends SecurityViolationError {
  constructor(message: string, public path: string) {
    super(message, 'forbidden_path', { path });
    this.name = 'ForbiddenPathAccessError';
  }
}

export class NetworkAccessDeniedError extends SecurityViolationError {
  constructor(
    message: string,
    public host: string,
    public reason: 'not_whitelisted' | 'dns_blocked' | 'timeout' | 'connection_limit'
  ) {
    super(message, 'network_access', { host, reason });
    this.name = 'NetworkAccessDeniedError';
  }
}

export class WorkspaceLimitError extends SandboxError {
  constructor(
    message: string,
    public currentSizeMb: number,
    public limitMb: number
  ) {
    super(message, 'WORKSPACE_LIMIT_EXCEEDED', 507, { currentSizeMb, limitMb });
    this.name = 'WorkspaceLimitError';
  }
}

export interface SecurityConfig {
  enableResourceLimits: boolean;
  enableNetworkIsolation: boolean;
  enableFilesystemIsolation: boolean;
  enableProcessMonitoring: boolean;
  allowedHosts: string[];
  forbiddenPaths: string[];
  readOnlyPaths: string[];
}
