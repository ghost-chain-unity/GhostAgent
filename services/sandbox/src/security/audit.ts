import fs from 'fs';
import path from 'path';
import type { SandboxJob, SandboxResult, JobStatus } from '../types/index.js';
import type { ScanResult } from './scanner.js';
import type { MalwareScanResult } from './malware.js';

export type AuditEventType =
  | 'execution_start'
  | 'execution_complete'
  | 'execution_error'
  | 'execution_timeout'
  | 'security_scan_start'
  | 'security_scan_complete'
  | 'security_violation'
  | 'malware_detected'
  | 'resource_limit_exceeded'
  | 'blocked_operation'
  | 'file_access'
  | 'network_access'
  | 'process_spawn'
  | 'sandbox_created'
  | 'sandbox_destroyed';

export type AuditSeverity = 'debug' | 'info' | 'warn' | 'error' | 'critical';

export interface AuditEvent {
  id: string;
  timestamp: string;
  type: AuditEventType;
  severity: AuditSeverity;
  jobId?: string;
  userId?: string;
  message: string;
  details?: Record<string, unknown>;
  metadata?: {
    ip?: string;
    userAgent?: string;
    requestId?: string;
  };
}

export interface ResourceUsageLog {
  jobId: string;
  timestamp: string;
  cpuTimeMs: number;
  memoryMb: number;
  peakMemoryMb: number;
  networkBytesIn?: number;
  networkBytesOut?: number;
  fileOperations?: number;
  processCount?: number;
}

export interface SecurityEventLog {
  jobId: string;
  timestamp: string;
  eventType: 'scan_result' | 'blocked_operation' | 'violation';
  severity: AuditSeverity;
  findings?: number;
  blockedPatterns?: string[];
  details?: Record<string, unknown>;
}

export interface AuditLoggerConfig {
  logDir: string;
  logFileName: string;
  maxFileSizeMb: number;
  maxFiles: number;
  rotationEnabled: boolean;
  consoleOutput: boolean;
  minSeverity: AuditSeverity;
  includeStackTrace: boolean;
}

const DEFAULT_CONFIG: AuditLoggerConfig = {
  logDir: '/tmp/sandbox-logs',
  logFileName: 'sandbox-audit.log',
  maxFileSizeMb: 10,
  maxFiles: 5,
  rotationEnabled: true,
  consoleOutput: process.env.NODE_ENV !== 'production',
  minSeverity: 'info',
  includeStackTrace: false,
};

const SEVERITY_LEVELS: Record<AuditSeverity, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  critical: 4,
};

export class AuditLogger {
  private config: AuditLoggerConfig;
  private currentLogFile: string;
  private writeStream: fs.WriteStream | null = null;
  private eventCounter: number = 0;

  constructor(config: Partial<AuditLoggerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.currentLogFile = path.join(this.config.logDir, this.config.logFileName);
    this.ensureLogDir();
  }

  private ensureLogDir(): void {
    try {
      if (!fs.existsSync(this.config.logDir)) {
        fs.mkdirSync(this.config.logDir, { recursive: true });
      }
    } catch {
    }
  }

  private generateEventId(): string {
    this.eventCounter++;
    const timestamp = Date.now().toString(36);
    const counter = this.eventCounter.toString(36).padStart(4, '0');
    const random = Math.random().toString(36).substring(2, 6);
    return `evt_${timestamp}_${counter}_${random}`;
  }

  private shouldLog(severity: AuditSeverity): boolean {
    return SEVERITY_LEVELS[severity] >= SEVERITY_LEVELS[this.config.minSeverity];
  }

  private formatEvent(event: AuditEvent): string {
    return JSON.stringify(event) + '\n';
  }

  private async rotateLogIfNeeded(): Promise<void> {
    if (!this.config.rotationEnabled) return;

    try {
      const stats = fs.statSync(this.currentLogFile);
      const fileSizeMb = stats.size / (1024 * 1024);

      if (fileSizeMb >= this.config.maxFileSizeMb) {
        await this.rotateLog();
      }
    } catch {
    }
  }

  private async rotateLog(): Promise<void> {
    if (this.writeStream) {
      this.writeStream.end();
      this.writeStream = null;
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const baseName = path.basename(this.config.logFileName, '.log');
    const rotatedName = `${baseName}-${timestamp}.log`;
    const rotatedPath = path.join(this.config.logDir, rotatedName);

    try {
      fs.renameSync(this.currentLogFile, rotatedPath);
    } catch {
    }

    await this.cleanupOldLogs();
  }

  private async cleanupOldLogs(): Promise<void> {
    try {
      const files = fs.readdirSync(this.config.logDir);
      const logFiles = files
        .filter((f) => f.startsWith(path.basename(this.config.logFileName, '.log')))
        .map((f) => ({
          name: f,
          path: path.join(this.config.logDir, f),
          mtime: fs.statSync(path.join(this.config.logDir, f)).mtime.getTime(),
        }))
        .sort((a, b) => b.mtime - a.mtime);

      if (logFiles.length > this.config.maxFiles) {
        const toDelete = logFiles.slice(this.config.maxFiles);
        for (const file of toDelete) {
          fs.unlinkSync(file.path);
        }
      }
    } catch {
    }
  }

  private writeToFile(content: string): void {
    try {
      fs.appendFileSync(this.currentLogFile, content);
    } catch {
    }
  }

  private writeToConsole(event: AuditEvent): void {
    if (!this.config.consoleOutput) return;

    const colorMap: Record<AuditSeverity, string> = {
      debug: '\x1b[90m',
      info: '\x1b[36m',
      warn: '\x1b[33m',
      error: '\x1b[31m',
      critical: '\x1b[35m',
    };

    const reset = '\x1b[0m';
    const color = colorMap[event.severity];
    const prefix = `[${event.timestamp}] [${event.severity.toUpperCase()}]`;
    
    console.log(`${color}${prefix}${reset} ${event.message}`, event.details || '');
  }

  log(
    type: AuditEventType,
    severity: AuditSeverity,
    message: string,
    options: {
      jobId?: string;
      userId?: string;
      details?: Record<string, unknown>;
      metadata?: AuditEvent['metadata'];
    } = {}
  ): AuditEvent {
    const event: AuditEvent = {
      id: this.generateEventId(),
      timestamp: new Date().toISOString(),
      type,
      severity,
      message,
      jobId: options.jobId,
      userId: options.userId,
      details: options.details,
      metadata: options.metadata,
    };

    if (this.shouldLog(severity)) {
      this.rotateLogIfNeeded();
      this.writeToFile(this.formatEvent(event));
      this.writeToConsole(event);
    }

    return event;
  }

  logExecutionStart(job: SandboxJob): AuditEvent {
    return this.log('execution_start', 'info', `Job execution started: ${job.id}`, {
      jobId: job.id,
      details: {
        language: job.language,
        fileCount: job.files.length,
        timeout: job.timeout,
        resourceLimits: job.resourceLimits,
      },
    });
  }

  logExecutionComplete(job: SandboxJob, result: SandboxResult): AuditEvent {
    const severity = result.status === 'completed' ? 'info' : 'warn';
    return this.log('execution_complete', severity, `Job execution completed: ${job.id}`, {
      jobId: job.id,
      details: {
        status: result.status,
        exitCode: result.exitCode,
        durationMs: result.metrics?.durationMs,
        timedOut: result.timedOut,
        truncated: result.truncated,
      },
    });
  }

  logExecutionError(job: SandboxJob, error: Error): AuditEvent {
    return this.log('execution_error', 'error', `Job execution failed: ${job.id}`, {
      jobId: job.id,
      details: {
        errorName: error.name,
        errorMessage: error.message,
        stack: this.config.includeStackTrace ? error.stack : undefined,
      },
    });
  }

  logExecutionTimeout(job: SandboxJob, timeoutMs: number): AuditEvent {
    return this.log('execution_timeout', 'warn', `Job execution timed out: ${job.id}`, {
      jobId: job.id,
      details: {
        timeoutMs,
        configuredTimeout: job.timeout,
      },
    });
  }

  logSecurityScanStart(jobId: string): AuditEvent {
    return this.log('security_scan_start', 'debug', `Security scan started for job: ${jobId}`, {
      jobId,
    });
  }

  logSecurityScanComplete(jobId: string, result: ScanResult): AuditEvent {
    const severity = result.passed ? 'info' : 'warn';
    return this.log('security_scan_complete', severity, `Security scan completed for job: ${jobId}`, {
      jobId,
      details: {
        passed: result.passed,
        findingsCount: result.findings.length,
        scannedFiles: result.scannedFiles,
        scanDurationMs: result.scanDurationMs,
        blockedPatterns: result.blockedPatterns,
        findingsBySeverity: this.groupFindingsBySeverity(result),
      },
    });
  }

  private groupFindingsBySeverity(result: ScanResult): Record<string, number> {
    const grouped: Record<string, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
    };

    for (const finding of result.findings) {
      const severity = finding.severity;
      const currentCount = grouped[severity];
      if (typeof currentCount === 'number') {
        grouped[severity] = currentCount + 1;
      }
    }

    return grouped;
  }

  logSecurityViolation(
    jobId: string,
    violationType: string,
    details: Record<string, unknown>
  ): AuditEvent {
    return this.log('security_violation', 'critical', `Security violation detected: ${violationType}`, {
      jobId,
      details: {
        violationType,
        ...details,
      },
    });
  }

  logMalwareDetected(jobId: string, result: MalwareScanResult): AuditEvent {
    return this.log('malware_detected', 'critical', `Malware detected in job: ${jobId}`, {
      jobId,
      details: {
        detectionCount: result.detections.length,
        threatSummary: result.threatSummary,
        detections: result.detections.map((d) => ({
          signatureId: d.signatureId,
          category: d.category,
          threatLevel: d.threatLevel,
          file: d.file,
        })),
      },
    });
  }

  logResourceLimitExceeded(
    jobId: string,
    limitType: string,
    currentValue: number,
    limitValue: number
  ): AuditEvent {
    return this.log('resource_limit_exceeded', 'warn', `Resource limit exceeded: ${limitType}`, {
      jobId,
      details: {
        limitType,
        currentValue,
        limitValue,
        percentageUsed: Math.round((currentValue / limitValue) * 100),
      },
    });
  }

  logBlockedOperation(
    jobId: string,
    operationType: string,
    details: Record<string, unknown>
  ): AuditEvent {
    return this.log('blocked_operation', 'warn', `Operation blocked: ${operationType}`, {
      jobId,
      details: {
        operationType,
        ...details,
      },
    });
  }

  logResourceUsage(usage: ResourceUsageLog): AuditEvent {
    return this.log('execution_complete', 'debug', `Resource usage for job: ${usage.jobId}`, {
      jobId: usage.jobId,
      details: {
        cpuTimeMs: usage.cpuTimeMs,
        memoryMb: usage.memoryMb,
        peakMemoryMb: usage.peakMemoryMb,
        networkBytesIn: usage.networkBytesIn,
        networkBytesOut: usage.networkBytesOut,
        fileOperations: usage.fileOperations,
        processCount: usage.processCount,
      },
    });
  }

  logFileAccess(jobId: string, filePath: string, operation: 'read' | 'write' | 'delete'): AuditEvent {
    return this.log('file_access', 'debug', `File ${operation}: ${filePath}`, {
      jobId,
      details: {
        path: filePath,
        operation,
      },
    });
  }

  logNetworkAccess(
    jobId: string,
    host: string,
    port: number,
    allowed: boolean
  ): AuditEvent {
    const severity = allowed ? 'debug' : 'warn';
    return this.log('network_access', severity, `Network access ${allowed ? 'allowed' : 'blocked'}: ${host}:${port}`, {
      jobId,
      details: {
        host,
        port,
        allowed,
      },
    });
  }

  logProcessSpawn(jobId: string, command: string, args: string[]): AuditEvent {
    return this.log('process_spawn', 'debug', `Process spawned: ${command}`, {
      jobId,
      details: {
        command,
        args,
      },
    });
  }

  logSandboxCreated(jobId: string, workspaceDir: string): AuditEvent {
    return this.log('sandbox_created', 'debug', `Sandbox created for job: ${jobId}`, {
      jobId,
      details: {
        workspaceDir,
      },
    });
  }

  logSandboxDestroyed(jobId: string, workspaceDir: string): AuditEvent {
    return this.log('sandbox_destroyed', 'debug', `Sandbox destroyed for job: ${jobId}`, {
      jobId,
      details: {
        workspaceDir,
      },
    });
  }

  async getRecentLogs(count: number = 100): Promise<AuditEvent[]> {
    try {
      const content = fs.readFileSync(this.currentLogFile, 'utf-8');
      const lines = content.trim().split('\n').filter((l) => l);
      const recentLines = lines.slice(-count);
      
      return recentLines.map((line) => {
        try {
          return JSON.parse(line) as AuditEvent;
        } catch {
          return null;
        }
      }).filter((e): e is AuditEvent => e !== null);
    } catch {
      return [];
    }
  }

  async searchLogs(criteria: {
    type?: AuditEventType;
    severity?: AuditSeverity;
    jobId?: string;
    startTime?: Date;
    endTime?: Date;
    limit?: number;
  }): Promise<AuditEvent[]> {
    const logs = await this.getRecentLogs(1000);
    const limit = criteria.limit || 100;

    return logs
      .filter((event) => {
        if (criteria.type && event.type !== criteria.type) return false;
        if (criteria.severity && event.severity !== criteria.severity) return false;
        if (criteria.jobId && event.jobId !== criteria.jobId) return false;
        if (criteria.startTime && new Date(event.timestamp) < criteria.startTime) return false;
        if (criteria.endTime && new Date(event.timestamp) > criteria.endTime) return false;
        return true;
      })
      .slice(-limit);
  }

  getLogPath(): string {
    return this.currentLogFile;
  }

  close(): void {
    if (this.writeStream) {
      this.writeStream.end();
      this.writeStream = null;
    }
  }
}

let defaultLogger: AuditLogger | null = null;

export function getAuditLogger(config?: Partial<AuditLoggerConfig>): AuditLogger {
  if (!defaultLogger) {
    defaultLogger = new AuditLogger(config);
  }
  return defaultLogger;
}

export function createAuditLogger(config?: Partial<AuditLoggerConfig>): AuditLogger {
  return new AuditLogger(config);
}
