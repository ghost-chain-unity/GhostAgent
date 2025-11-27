import type { ChildProcess } from 'child_process';
import type { Logger } from 'pino';
import type { ResourceLimitsConfig } from '../config/limits.js';

export interface ResourceUsage {
  cpuTimeMs: number;
  memoryMb: number;
  maxMemoryMb: number;
  processCount: number;
}

export interface ResourceLimiterConfig {
  limits: ResourceLimitsConfig;
  logger: Logger;
  onLimitExceeded?: (type: ResourceViolationType, usage: ResourceUsage) => void;
  checkIntervalMs?: number;
}

export type ResourceViolationType = 
  | 'cpu_time_exceeded'
  | 'memory_exceeded'
  | 'process_limit_exceeded'
  | 'timeout_exceeded'
  | 'output_size_exceeded';

export class ResourceLimitError extends Error {
  constructor(
    message: string,
    public readonly violationType: ResourceViolationType,
    public readonly usage: ResourceUsage,
    public readonly limit: number
  ) {
    super(message);
    this.name = 'ResourceLimitError';
  }
}

export class ResourceLimiter {
  private readonly config: ResourceLimiterConfig;
  private monitoringIntervals: Map<number, NodeJS.Timeout> = new Map();
  private readonly processUsage: Map<number, ResourceUsage> = new Map();
  private readonly checkIntervalMs: number;

  constructor(config: ResourceLimiterConfig) {
    this.config = config;
    this.checkIntervalMs = config.checkIntervalMs ?? 100;
  }

  getUlimitArgs(): string[] {
    const { limits } = this.config;
    const args: string[] = [];

    args.push('-t', String(Math.ceil(limits.maxCpuTimeMs / 1000)));
    args.push('-v', String(limits.maxMemoryMb * 1024));
    args.push('-m', String(limits.maxMemoryMb * 1024));
    args.push('-u', String(limits.maxProcesses));
    args.push('-f', String(Math.ceil(limits.maxFileSizeBytes / 1024)));
    args.push('-n', String(limits.maxOpenFiles));
    args.push('-s', String(limits.maxStackSizeMb * 1024));

    return args;
  }

  getResourceLimitEnv(): Record<string, string> {
    const { limits } = this.config;

    return {
      SANDBOX_MAX_CPU_TIME_MS: String(limits.maxCpuTimeMs),
      SANDBOX_MAX_MEMORY_MB: String(limits.maxMemoryMb),
      SANDBOX_MAX_PROCESSES: String(limits.maxProcesses),
      SANDBOX_MAX_FILE_SIZE: String(limits.maxFileSizeBytes),
      SANDBOX_MAX_OUTPUT_SIZE: String(limits.maxOutputSizeBytes),
      NODE_OPTIONS: `--max-old-space-size=${limits.maxMemoryMb}`,
    };
  }

  wrapCommandWithLimits(command: string, args: string[]): { command: string; args: string[] } {
    const ulimitArgs = this.getUlimitArgs();
    const ulimitCmd = `ulimit ${ulimitArgs.join(' ')} 2>/dev/null;`;
    
    const niceCmd = `nice -n ${this.config.limits.nicePriority}`;
    
    const wrappedCmd = `${ulimitCmd} ${niceCmd} ${command} ${args.map(a => `"${a.replace(/"/g, '\\"')}"`).join(' ')}`;

    return {
      command: '/bin/sh',
      args: ['-c', wrappedCmd],
    };
  }

  startMonitoring(process: ChildProcess): void {
    const pid = process.pid;
    if (!pid) {
      this.config.logger.warn('Cannot monitor process without PID');
      return;
    }

    this.processUsage.set(pid, {
      cpuTimeMs: 0,
      memoryMb: 0,
      maxMemoryMb: 0,
      processCount: 1,
    });

    const interval = setInterval(() => {
      this.checkResourceUsage(pid, process);
    }, this.checkIntervalMs);

    this.monitoringIntervals.set(pid, interval);
    this.config.logger.debug({ pid }, 'Started resource monitoring');
  }

  stopMonitoring(pid: number): ResourceUsage | undefined {
    const interval = this.monitoringIntervals.get(pid);
    if (interval) {
      clearInterval(interval);
      this.monitoringIntervals.delete(pid);
    }

    const usage = this.processUsage.get(pid);
    this.processUsage.delete(pid);

    this.config.logger.debug({ pid, usage }, 'Stopped resource monitoring');
    return usage;
  }

  private checkResourceUsage(pid: number, process: ChildProcess): void {
    const usage = this.getProcessResourceUsage();

    const currentUsage = this.processUsage.get(pid);
    if (currentUsage) {
      currentUsage.cpuTimeMs = usage.cpuTimeMs;
      currentUsage.memoryMb = usage.memoryMb;
      currentUsage.maxMemoryMb = Math.max(currentUsage.maxMemoryMb, usage.memoryMb);
    }

    const { limits } = this.config;

    if (usage.memoryMb > limits.maxMemoryMb) {
      this.handleLimitExceeded('memory_exceeded', usage, limits.maxMemoryMb, process);
    }
  }

  private getProcessResourceUsage(): ResourceUsage {
    const usage = process.resourceUsage();

    const cpuTimeMs = Math.round((usage.userCPUTime + usage.systemCPUTime) / 1000);
    const memoryMb = Math.round(process.memoryUsage().rss / (1024 * 1024));

    return {
      cpuTimeMs,
      memoryMb,
      maxMemoryMb: memoryMb,
      processCount: 1,
    };
  }

  private handleLimitExceeded(
    type: ResourceViolationType,
    usage: ResourceUsage,
    limit: number,
    childProcess: ChildProcess
  ): void {
    this.config.logger.warn(
      { type, usage, limit, pid: childProcess.pid },
      'Resource limit exceeded'
    );

    this.config.onLimitExceeded?.(type, usage);

    try {
      childProcess.kill('SIGTERM');

      setTimeout(() => {
        try {
          if (!childProcess.killed) {
            childProcess.kill('SIGKILL');
          }
        } catch {
        }
      }, 1000);
    } catch (error) {
      this.config.logger.error({ error, pid: childProcess.pid }, 'Failed to kill process');
    }
  }

  getUsage(pid: number): ResourceUsage | undefined {
    return this.processUsage.get(pid);
  }

  cleanup(): void {
    for (const [pid, interval] of this.monitoringIntervals) {
      clearInterval(interval);
      this.monitoringIntervals.delete(pid);
      this.processUsage.delete(pid);
    }
  }
}

export class TimeoutManager {
  private readonly timeouts: Map<string, { 
    timeout: NodeJS.Timeout; 
    abortController: AbortController;
    startTime: number;
  }> = new Map();
  private readonly logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  createTimeout(
    id: string,
    timeoutMs: number,
    onTimeout: () => void
  ): AbortController {
    const abortController = new AbortController();
    const startTime = Date.now();

    const timeout = setTimeout(() => {
      this.logger.warn({ id, timeoutMs, elapsed: Date.now() - startTime }, 'Execution timeout');
      abortController.abort();
      onTimeout();
      this.timeouts.delete(id);
    }, timeoutMs);

    this.timeouts.set(id, { timeout, abortController, startTime });
    this.logger.debug({ id, timeoutMs }, 'Timeout created');

    return abortController;
  }

  clearTimeout(id: string): { elapsed: number } | undefined {
    const entry = this.timeouts.get(id);
    if (entry) {
      clearTimeout(entry.timeout);
      const elapsed = Date.now() - entry.startTime;
      this.timeouts.delete(id);
      this.logger.debug({ id, elapsed }, 'Timeout cleared');
      return { elapsed };
    }
    return undefined;
  }

  extendTimeout(id: string, additionalMs: number): boolean {
    const entry = this.timeouts.get(id);
    if (!entry) {
      return false;
    }

    clearTimeout(entry.timeout);
    
    const newTimeout = setTimeout(() => {
      entry.abortController.abort();
      this.timeouts.delete(id);
    }, additionalMs);

    entry.timeout = newTimeout;
    this.logger.debug({ id, additionalMs }, 'Timeout extended');
    return true;
  }

  getRemainingTime(id: string, originalTimeoutMs: number): number | undefined {
    const entry = this.timeouts.get(id);
    if (!entry) {
      return undefined;
    }

    const elapsed = Date.now() - entry.startTime;
    return Math.max(0, originalTimeoutMs - elapsed);
  }

  isAborted(id: string): boolean {
    return this.timeouts.get(id)?.abortController.signal.aborted ?? false;
  }

  cleanup(): void {
    for (const [id, entry] of this.timeouts) {
      clearTimeout(entry.timeout);
      entry.abortController.abort();
    }
    this.timeouts.clear();
  }
}

export class OutputLimiter {
  private readonly maxSize: number;
  private currentSize: number = 0;
  private truncated: boolean = false;

  constructor(maxSizeBytes: number) {
    this.maxSize = maxSizeBytes;
  }

  addChunk(chunk: string | Buffer): { data: string; truncated: boolean } {
    const chunkSize = Buffer.byteLength(chunk);
    const remainingSpace = this.maxSize - this.currentSize;

    if (remainingSpace <= 0) {
      this.truncated = true;
      return { data: '', truncated: true };
    }

    if (chunkSize <= remainingSpace) {
      this.currentSize += chunkSize;
      return { data: chunk.toString(), truncated: false };
    }

    const truncatedChunk = chunk.slice(0, remainingSpace).toString();
    this.currentSize = this.maxSize;
    this.truncated = true;
    
    return { 
      data: truncatedChunk + '\n... [OUTPUT TRUNCATED]', 
      truncated: true 
    };
  }

  get isTruncated(): boolean {
    return this.truncated;
  }

  get size(): number {
    return this.currentSize;
  }

  reset(): void {
    this.currentSize = 0;
    this.truncated = false;
  }
}
