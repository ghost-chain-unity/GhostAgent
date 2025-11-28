/**
 * Sandbox Service Types
 * Phase 2.6 - Secure Code Execution
 */

export type SupportedLanguage = 'javascript' | 'typescript' | 'python' | 'go' | 'rust';

export type ExecutionStatus = 'queued' | 'running' | 'completed' | 'failed' | 'timeout' | 'cancelled';

export interface ResourceLimits {
  cpuTimeMs: number;
  memoryMb: number;
  timeoutMs: number;
  maxOutputBytes: number;
}

export interface ExecutionRequest {
  id: string;
  code: string;
  language: SupportedLanguage;
  stdin?: string;
  args?: string[];
  env?: Record<string, string>;
  limits?: Partial<ResourceLimits>;
  projectId?: string;
  userId?: string;
}

export interface ExecutionResult {
  id: string;
  status: ExecutionStatus;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  startedAt: Date;
  completedAt: Date | null;
  duration: number | null;
  memoryUsed: number | null;
  error?: string;
}

export interface ExecutionJob {
  id: string;
  request: ExecutionRequest;
  status: ExecutionStatus;
  result: ExecutionResult | null;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  priority: number;
  retries: number;
  maxRetries: number;
}

export interface SandboxConfig {
  maxConcurrentJobs: number;
  defaultLimits: ResourceLimits;
  enableNetworkIsolation: boolean;
  enableFilesystemSandbox: boolean;
  tempDir: string;
  cleanupIntervalMs: number;
  jobRetentionMs: number;
}

export interface SecurityScanResult {
  safe: boolean;
  issues: SecurityIssue[];
  score: number;
  scannedAt: Date;
}

export interface SecurityIssue {
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  message: string;
  line?: number;
  column?: number;
  code?: string;
}

export interface AuditLogEntry {
  id: string;
  jobId: string;
  userId?: string;
  projectId?: string;
  action: 'create' | 'start' | 'complete' | 'fail' | 'cancel' | 'timeout';
  language: SupportedLanguage;
  codeHash: string;
  result?: Partial<ExecutionResult>;
  securityScan?: SecurityScanResult;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

export interface ExecutionLog {
  timestamp: Date;
  type: 'stdout' | 'stderr' | 'system';
  message: string;
}

export interface JobQueueStats {
  pending: number;
  running: number;
  completed: number;
  failed: number;
  avgDurationMs: number;
  totalExecutions: number;
}
