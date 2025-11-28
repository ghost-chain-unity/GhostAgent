import { execa, ExecaError } from 'execa';
import type { ChildProcess } from 'child_process';
import type {
  ExecutionContext,
  SandboxResult,
  SandboxJob,
  ExecutionMetrics,
  JobStatus,
} from '../types/index.js';
import {
  ResourceLimitViolationError,
  SecurityViolationError,
} from '../types/index.js';
import { 
  truncateOutput, 
  sanitizeEnvVars, 
  now, 
  elapsedMs,
  cleanupWorkspace,
} from '../utils/index.js';
import type { Logger } from 'pino';
import { 
  ResourceLimiter, 
  TimeoutManager, 
  OutputLimiter,
  type ResourceUsage,
} from './resource-limiter.js';
import { SecureFilesystem, PathTraversalError, ForbiddenPathError } from './filesystem.js';
import { NetworkIsolation } from './network.js';
import { 
  type SandboxSecurityConfig,
  type ResourceLimitsConfig,
  getLimitsForLanguage,
  loadSecurityConfig,
  convertFromResourceLimits,
} from '../config/limits.js';
import {
  SecurityPipeline,
  type SecurityPipelineConfig,
  type SecurityCheckResult,
  throwIfBlocked,
} from '../security/index.js';
import {
  ResultCache,
  type CacheConfig,
  type CachedResult,
  type CacheStats,
} from '../cache/index.js';
import { LogStreamManager } from './log-stream.js';

export interface ExecutorConfig {
  storageDir: string;
  cleanupOnComplete: boolean;
  logger: Logger;
  securityConfig?: SandboxSecurityConfig;
  enableSecurityFeatures?: boolean;
  securityPipelineConfig?: Partial<SecurityPipelineConfig>;
  cacheConfig?: Partial<CacheConfig>;
  enableCache?: boolean;
  logStreamManager?: LogStreamManager;
}

export interface SecureExecutionContext extends ExecutionContext {
  resourceLimiter?: ResourceLimiter;
  timeoutManager?: TimeoutManager;
  outputLimiter?: OutputLimiter;
  childProcess?: ChildProcess;
  resourceUsage?: ResourceUsage;
}

export class SandboxExecutor {
  private readonly config: ExecutorConfig;
  private readonly securityConfig: SandboxSecurityConfig;
  private readonly filesystem: SecureFilesystem;
  private readonly network: NetworkIsolation;
  private readonly enableSecurity: boolean;
  private readonly securityPipeline: SecurityPipeline;
  private readonly cache: ResultCache | null;
  private readonly enableCache: boolean;
  private readonly logStreamManager: LogStreamManager | null;

  constructor(config: ExecutorConfig) {
    this.config = config;
    this.enableSecurity = config.enableSecurityFeatures ?? true;
    this.enableCache = config.enableCache ?? false;
    this.logStreamManager = config.logStreamManager ?? null;
    this.securityConfig = config.securityConfig ?? loadSecurityConfig();
    
    this.filesystem = new SecureFilesystem({
      config: {
        ...this.securityConfig.filesystem,
        baseWorkspaceDir: config.storageDir,
      },
      logger: config.logger,
    });

    this.network = new NetworkIsolation({
      config: this.securityConfig.network,
      logger: config.logger,
    });

    this.securityPipeline = new SecurityPipeline(
      {
        enableScanning: this.enableSecurity,
        enableMalwareDetection: this.enableSecurity,
        enableSanitization: this.enableSecurity,
        enableAuditLogging: true,
        blockOnSecurityIssues: this.enableSecurity,
        blockOnMalware: this.enableSecurity,
        ...config.securityPipelineConfig,
      },
      config.logger
    );

    this.cache = this.enableCache
      ? new ResultCache({
          config: config.cacheConfig,
          logger: config.logger,
        })
      : null;

    if (config.cleanupOnComplete) {
      this.filesystem.startCleanupScheduler();
    }
  }

  async execute(job: SandboxJob): Promise<SandboxResult> {
    const { logger } = this.config;
    const metrics: ExecutionMetrics = {
      startTime: now(),
    };

    if (this.cache) {
      const cached = this.cache.get(job.files, job.command, job.language, job.env);
      if (cached) {
        logger.info({
          jobId: job.id,
          cacheKey: cached.cacheMetadata.cacheKey,
          hitCount: cached.cacheMetadata.hitCount,
        }, 'Cache hit - returning cached result');

        return {
          ...cached.result,
          id: job.id,
          metrics: {
            startTime: now(),
            endTime: now(),
            durationMs: 0,
          },
        };
      }
    }

    const securityCheckResult = await this.runSecurityChecks(job);
    
    if (securityCheckResult.blocked) {
      metrics.endTime = now();
      metrics.durationMs = elapsedMs(metrics.startTime);

      const errorMessages = securityCheckResult.errors.join('; ');
      logger.warn({
        jobId: job.id,
        blocked: true,
        errors: securityCheckResult.errors,
        warnings: securityCheckResult.warnings,
      }, 'Job blocked by security checks');

      return {
        id: job.id,
        status: 'failed',
        stdout: '',
        stderr: `Security check failed: ${errorMessages}`,
        exitCode: 1,
        metrics,
        error: `Security check failed: ${errorMessages}`,
        timedOut: false,
        truncated: false,
      };
    }

    const processedJob = this.applySecurityResults(job, securityCheckResult);

    const limits = this.getJobLimits(processedJob);
    
    const resourceLimiter = this.enableSecurity ? new ResourceLimiter({
      limits,
      logger,
      onLimitExceeded: (type, usage) => {
        logger.warn({ jobId: processedJob.id, type, usage }, 'Resource limit exceeded');
        const currentValue = type === 'memory_exceeded' ? usage.memoryMb : usage.cpuTimeMs;
        const limitValue = type === 'memory_exceeded' ? limits.maxMemoryMb : limits.maxCpuTimeMs;
        this.securityPipeline.getAuditLogger().logResourceLimitExceeded(
          processedJob.id,
          type,
          currentValue,
          limitValue
        );
      },
    }) : undefined;

    const timeoutManager = new TimeoutManager(logger);
    const outputLimiter = new OutputLimiter(limits.maxOutputSizeBytes);

    const workspace = this.filesystem.createWorkspace(processedJob.id);
    
    this.securityPipeline.getAuditLogger().logSandboxCreated(processedJob.id, workspace.path);

    if (this.logStreamManager) {
      this.logStreamManager.createStream(processedJob.id);
      this.logStreamManager.emit(processedJob.id, 'system', 'Execution started');
    }
    
    const context: SecureExecutionContext = {
      job: { ...processedJob, workspaceDir: workspace.path },
      workspaceDir: workspace.path,
      startTime: metrics.startTime,
      abortController: new AbortController(),
      resourceLimiter,
      timeoutManager,
      outputLimiter,
    };

    logger.info({ 
      jobId: processedJob.id, 
      workspaceDir: workspace.path,
      securityEnabled: this.enableSecurity,
      securityChecksPassed: securityCheckResult.passed,
      sanitizationApplied: securityCheckResult.sanitizationApplied,
      limits: {
        cpuTimeMs: limits.maxCpuTimeMs,
        memoryMb: limits.maxMemoryMb,
        processes: limits.maxProcesses,
      },
    }, 'Starting secure job execution');

    this.securityPipeline.getAuditLogger().logExecutionStart(processedJob);

    try {
      await this.writeFilesSecurely(workspace.id, processedJob);
      logger.debug({ jobId: processedJob.id, fileCount: processedJob.files.length }, 'Files written to workspace');

      const result = await this.runCommandSecurely(context, limits);
      
      metrics.endTime = now();
      metrics.durationMs = elapsedMs(metrics.startTime);
      
      if (context.resourceUsage) {
        metrics.peakMemoryMb = context.resourceUsage.maxMemoryMb;
        metrics.cpuTimeMs = context.resourceUsage.cpuTimeMs;
      }

      logger.info(
        { 
          jobId: processedJob.id, 
          durationMs: metrics.durationMs,
          exitCode: result.exitCode,
          status: result.status,
          peakMemoryMb: metrics.peakMemoryMb,
        },
        'Job execution completed'
      );

      const finalResult: SandboxResult = {
        ...result,
        metrics,
      };

      if (this.logStreamManager) {
        this.logStreamManager.complete(processedJob.id, {
          exitCode: finalResult.exitCode,
          signal: finalResult.signal,
          finalStats: {
            totalLogs: this.logStreamManager.getBufferedLogs(processedJob.id).length,
            durationMs: metrics.durationMs ?? 0,
          },
        });
      }

      this.securityPipeline.getAuditLogger().logExecutionComplete(processedJob, finalResult);

      if (context.resourceUsage) {
        this.securityPipeline.getAuditLogger().logResourceUsage({
          jobId: processedJob.id,
          timestamp: new Date().toISOString(),
          cpuTimeMs: context.resourceUsage.cpuTimeMs,
          memoryMb: context.resourceUsage.memoryMb,
          peakMemoryMb: context.resourceUsage.maxMemoryMb,
        });
      }

      if (this.cache && finalResult.status === 'completed') {
        const cacheKey = this.cache.set(
          finalResult,
          job.files,
          job.command,
          job.language,
          job.env
        );
        logger.debug({ jobId: job.id, cacheKey }, 'Result cached');
      }

      return finalResult;
    } catch (error) {
      metrics.endTime = now();
      metrics.durationMs = elapsedMs(metrics.startTime);

      logger.error({ jobId: processedJob.id, error }, 'Job execution failed');

      if (this.logStreamManager) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        this.logStreamManager.error(processedJob.id, errorMessage);
      }

      if (error instanceof Error) {
        this.securityPipeline.getAuditLogger().logExecutionError(processedJob, error);
      }

      return this.createErrorResult(processedJob.id, error, metrics);
    } finally {
      timeoutManager.clearTimeout(processedJob.id);
      
      if (resourceLimiter && context.childProcess?.pid) {
        context.resourceUsage = resourceLimiter.stopMonitoring(context.childProcess.pid);
      }
      resourceLimiter?.cleanup();

      if (this.config.cleanupOnComplete) {
        this.securityPipeline.getAuditLogger().logSandboxDestroyed(processedJob.id, workspace.path);
        this.filesystem.deleteWorkspace(workspace.id);
      }
    }
  }

  private async runSecurityChecks(job: SandboxJob): Promise<SecurityCheckResult> {
    const { logger } = this.config;

    logger.debug({ jobId: job.id }, 'Running security checks');

    try {
      const result = await this.securityPipeline.processJob(job);

      if (result.warnings.length > 0) {
        logger.debug({
          jobId: job.id,
          warnings: result.warnings,
        }, 'Security check warnings');
      }

      return result;
    } catch (error) {
      logger.error({ jobId: job.id, error }, 'Security check error');
      
      return {
        passed: false,
        blocked: true,
        sanitizationApplied: false,
        warnings: [],
        errors: [error instanceof Error ? error.message : String(error)],
        auditEvents: [],
      };
    }
  }

  private applySecurityResults(job: SandboxJob, result: SecurityCheckResult): SandboxJob {
    if (!result.sanitizationApplied) {
      return job;
    }

    return {
      ...job,
      files: result.sanitizedFiles ?? job.files,
      command: result.sanitizedCommand ?? job.command,
      env: result.sanitizedEnv ?? job.env,
    };
  }

  private getJobLimits(job: SandboxJob): ResourceLimitsConfig {
    const languageLimits = getLimitsForLanguage(job.language);
    const jobLimits = convertFromResourceLimits(job.resourceLimits);
    
    return {
      ...languageLimits,
      maxCpuTimeMs: Math.min(languageLimits.maxCpuTimeMs, jobLimits.maxCpuTimeMs),
      maxMemoryMb: Math.min(languageLimits.maxMemoryMb, jobLimits.maxMemoryMb),
      maxProcesses: Math.min(languageLimits.maxProcesses, jobLimits.maxProcesses),
      maxFileSizeBytes: Math.min(languageLimits.maxFileSizeBytes, jobLimits.maxFileSizeBytes),
      maxFiles: Math.min(languageLimits.maxFiles, jobLimits.maxFiles),
      maxOutputSizeBytes: Math.min(languageLimits.maxOutputSizeBytes, jobLimits.maxOutputSizeBytes),
    };
  }

  private async writeFilesSecurely(workspaceId: string, job: SandboxJob): Promise<void> {
    for (const file of job.files) {
      try {
        await this.filesystem.writeFile(workspaceId, file);
      } catch (error) {
        if (error instanceof PathTraversalError) {
          throw new SecurityViolationError(
            `Path traversal detected: ${file.path}`,
            'path_traversal',
            { path: file.path }
          );
        }
        if (error instanceof ForbiddenPathError) {
          throw new SecurityViolationError(
            `Forbidden path access: ${file.path}`,
            'forbidden_path',
            { path: file.path }
          );
        }
        throw error;
      }
    }
  }

  private async runCommandSecurely(
    context: SecureExecutionContext,
    limits: ResourceLimitsConfig
  ): Promise<Omit<SandboxResult, 'metrics'>> {
    const { job, workspaceDir, abortController, resourceLimiter, timeoutManager, outputLimiter } = context;
    let [command, ...args] = job.command;

    if (!command) {
      throw new Error('No command specified');
    }

    if (this.enableSecurity && !this.filesystem.isExecutableAllowed(command)) {
      const allowedCommands = ['node', 'python', 'python3', 'go', 'rustc', 'cargo', 'bash', 'sh'];
      if (!allowedCommands.includes(command)) {
        throw new SecurityViolationError(
          `Command not allowed: ${command}`,
          'forbidden_command',
          { command }
        );
      }
    }

    const baseEnv = this.buildSecureEnv(job, limits);
    
    let wrappedCommand = command;
    let wrappedArgs = args;
    
    if (this.enableSecurity && resourceLimiter) {
      const wrapped = resourceLimiter.wrapCommandWithLimits(command, args);
      wrappedCommand = wrapped.command;
      wrappedArgs = wrapped.args;
    }

    let timedOut = false;
    const timeoutAbortController = timeoutManager?.createTimeout(
      job.id,
      job.timeout,
      () => {
        timedOut = true;
        abortController.abort();
      }
    );

    const signal = timeoutAbortController?.signal ?? abortController.signal;

    try {
      const subprocess = execa(wrappedCommand, wrappedArgs, {
        cwd: workspaceDir,
        timeout: job.timeout + 1000,
        env: baseEnv,
        signal,
        maxBuffer: limits.maxOutputSizeBytes,
        reject: false,
        detached: false,
      });

      if (subprocess.pid && resourceLimiter) {
        context.childProcess = subprocess as unknown as ChildProcess;
        resourceLimiter.startMonitoring(subprocess as unknown as ChildProcess);
      }

      if (this.logStreamManager && subprocess.stdout) {
        subprocess.stdout.on('data', (chunk: Buffer) => {
          const content = chunk.toString('utf8');
          const lines = content.split('\n');
          for (const line of lines) {
            if (line) {
              this.logStreamManager?.emit(job.id, 'stdout', line);
            }
          }
        });
      }

      if (this.logStreamManager && subprocess.stderr) {
        subprocess.stderr.on('data', (chunk: Buffer) => {
          const content = chunk.toString('utf8');
          const lines = content.split('\n');
          for (const line of lines) {
            if (line) {
              this.logStreamManager?.emit(job.id, 'stderr', line);
            }
          }
        });
      }

      const result = await subprocess;

      let stdout = result.stdout || '';
      let stderr = result.stderr || '';
      let truncated = false;

      if (outputLimiter) {
        const stdoutResult = outputLimiter.addChunk(stdout);
        stdout = stdoutResult.data;
        truncated = stdoutResult.truncated;
        
        if (!truncated) {
          outputLimiter.reset();
          const stderrResult = outputLimiter.addChunk(stderr);
          stderr = stderrResult.data;
          truncated = stderrResult.truncated;
        }
      } else {
        const stdoutResult = truncateOutput(stdout, limits.maxOutputSizeBytes);
        const stderrResult = truncateOutput(stderr, limits.maxOutputSizeBytes);
        stdout = stdoutResult.output;
        stderr = stderrResult.output;
        truncated = stdoutResult.truncated || stderrResult.truncated;
      }

      if (resourceLimiter && subprocess.pid) {
        context.resourceUsage = resourceLimiter.getUsage(subprocess.pid);
      }

      const finalTimedOut = timedOut || result.timedOut || false;
      const status: JobStatus = finalTimedOut
        ? 'timeout'
        : result.failed
          ? 'failed'
          : 'completed';

      return {
        id: job.id,
        status,
        stdout,
        stderr,
        exitCode: result.exitCode ?? null,
        signal: result.signal,
        timedOut: finalTimedOut,
        truncated,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        if (timedOut) {
          return {
            id: job.id,
            status: 'timeout',
            stdout: '',
            stderr: `Execution timed out after ${job.timeout}ms`,
            exitCode: null,
            timedOut: true,
            truncated: false,
          };
        }
        return {
          id: job.id,
          status: 'cancelled',
          stdout: '',
          stderr: 'Job was cancelled',
          exitCode: null,
          timedOut: false,
          truncated: false,
        };
      }

      const execaError = error as ExecaError;
      
      if (execaError.timedOut || timedOut) {
        return {
          id: job.id,
          status: 'timeout',
          stdout: execaError.stdout || '',
          stderr: execaError.stderr || `Command timed out after ${job.timeout}ms`,
          exitCode: null,
          timedOut: true,
          truncated: false,
        };
      }

      throw error;
    }
  }

  private buildSecureEnv(job: SandboxJob, limits: ResourceLimitsConfig): Record<string, string> {
    const sanitizedEnv = sanitizeEnvVars(job.env);
    
    const secureEnv: Record<string, string> = {
      PATH: '/usr/local/bin:/usr/bin:/bin',
      HOME: job.workspaceDir || '/tmp',
      TMPDIR: job.workspaceDir || '/tmp',
      SANDBOX_JOB_ID: job.id,
      SANDBOX_SECURE_MODE: this.enableSecurity ? 'true' : 'false',
    };

    if (this.enableSecurity) {
      secureEnv.NODE_OPTIONS = `--max-old-space-size=${limits.maxMemoryMb}`;
      secureEnv.SANDBOX_MAX_MEMORY_MB = String(limits.maxMemoryMb);
      secureEnv.SANDBOX_MAX_CPU_TIME_MS = String(limits.maxCpuTimeMs);
      secureEnv.SANDBOX_MAX_PROCESSES = String(limits.maxProcesses);
    }

    const networkEnv = this.network.getNetworkEnvVars();

    return {
      ...secureEnv,
      ...networkEnv,
      ...sanitizedEnv,
    };
  }

  private createErrorResult(
    jobId: string,
    error: unknown,
    metrics: ExecutionMetrics
  ): SandboxResult {
    let errorMessage: string;
    let status: JobStatus = 'failed';

    if (error instanceof SecurityViolationError) {
      errorMessage = `Security violation: ${error.message}`;
    } else if (error instanceof ResourceLimitViolationError) {
      errorMessage = `Resource limit exceeded: ${error.message}`;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      errorMessage = String(error);
    }

    return {
      id: jobId,
      status,
      stdout: '',
      stderr: errorMessage,
      exitCode: 1,
      metrics,
      error: errorMessage,
      timedOut: false,
      truncated: false,
    };
  }

  cancelJob(context: ExecutionContext): void {
    context.abortController.abort();
    this.config.logger.info({ jobId: context.job.id }, 'Job cancellation requested');
  }

  getFilesystem(): SecureFilesystem {
    return this.filesystem;
  }

  getNetwork(): NetworkIsolation {
    return this.network;
  }

  getSecurityConfig(): SandboxSecurityConfig {
    return this.securityConfig;
  }

  getSecurityPipeline(): SecurityPipeline {
    return this.securityPipeline;
  }

  getCache(): ResultCache | null {
    return this.cache;
  }

  getLogStreamManager(): LogStreamManager | null {
    return this.logStreamManager;
  }

  getCacheStats(): CacheStats | null {
    return this.cache?.getStats() ?? null;
  }

  isCacheEnabled(): boolean {
    return this.enableCache && this.cache !== null;
  }

  clearCache(): void {
    this.cache?.clear();
    this.config.logger.info('Execution result cache cleared');
  }

  pruneExpiredCache(): number {
    if (!this.cache) {
      return 0;
    }
    const pruned = this.cache.pruneExpired();
    this.config.logger.debug({ pruned }, 'Pruned expired cache entries');
    return pruned;
  }

  shutdown(): void {
    this.filesystem.stopCleanupScheduler();
    this.filesystem.cleanupAllWorkspaces();
    this.securityPipeline.close();
    if (this.cache) {
      this.cache.clear();
      this.config.logger.debug('Cache cleared during shutdown');
    }
  }
}
