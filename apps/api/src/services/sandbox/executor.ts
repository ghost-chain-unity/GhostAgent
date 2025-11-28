/**
 * Code Execution Engine
 * Phase 2.6 - Secure Code Execution with isolated-vm and child processes
 */

import { spawn, ChildProcess } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { EventEmitter } from 'events';
import type {
  ExecutionRequest,
  ExecutionResult,
  ExecutionLog,
  SupportedLanguage,
  ResourceLimits,
} from './types.js';
import {
  DEFAULT_RESOURCE_LIMITS,
  LANGUAGE_LIMITS,
  LANGUAGE_COMMANDS,
  LANGUAGE_FILE_EXTENSIONS,
  loadSandboxConfig,
  enforceResourceLimits,
  ALLOWED_RUNTIME_PATHS,
  sanitizeArgs,
} from './config.js';
import { securityScanner } from './security-scanner.js';

const BLOCKED_ENV_VARS = [
  'DATABASE_URL', 'PGPASSWORD', 'PGHOST', 'PGUSER', 'PGDATABASE',
  'AWS_SECRET_ACCESS_KEY', 'AWS_ACCESS_KEY_ID',
  'GITHUB_TOKEN', 'GH_TOKEN', 'GITHUB_APP_PRIVATE_KEY',
  'API_KEY', 'SECRET_KEY', 'PRIVATE_KEY', 'PASSWORD',
  'DRAGONFLY_URL', 'REDIS_URL', 'CACHE_URL',
  'PINATA_API_KEY', 'PINATA_JWT', 'IPFS_API_KEY',
  'PATH', 'LD_PRELOAD', 'LD_LIBRARY_PATH', 'DYLD_INSERT_LIBRARIES',
  'DYLD_LIBRARY_PATH', 'DYLD_FRAMEWORK_PATH', 'SHELL', 'TERM',
  'NODE_PATH', 'PYTHONPATH', 'GOPATH', 'CARGO_HOME', 'RUSTUP_HOME',
];

const ABSOLUTE_RUNTIME_PATHS: Record<string, string> = {
  node: '/home/runner/.nix-profile/bin/node',
  python3: '/home/runner/.nix-profile/bin/python3',
  go: '/home/runner/.nix-profile/bin/go',
  cargo: '/home/runner/.nix-profile/bin/cargo',
  npx: '/home/runner/.nix-profile/bin/npx',
  tsc: '/home/runner/.nix-profile/bin/npx',
};

export class CodeExecutor extends EventEmitter {
  private readonly config = loadSandboxConfig();
  private readonly activeProcesses: Map<string, ChildProcess> = new Map();

  constructor() {
    super();
    this.ensureTempDir();
  }

  private async ensureTempDir(): Promise<void> {
    try {
      await fs.mkdir(this.config.tempDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create sandbox temp directory:', error);
    }
  }

  async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    const startTime = Date.now();
    const logs: ExecutionLog[] = [];

    const limits = this.mergeResourceLimits(
      request.language,
      request.limits
    );

    const securityScan = securityScanner.scan(request.code, request.language);
    if (!securityScan.safe) {
      return {
        id: request.id,
        status: 'failed',
        stdout: '',
        stderr: `Security scan failed: ${securityScan.issues.map(i => i.message).join('; ')}`,
        exitCode: 1,
        startedAt: new Date(startTime),
        completedAt: new Date(),
        duration: Date.now() - startTime,
        memoryUsed: null,
        error: 'Code failed security scan',
      };
    }

    const sanitizedCode = securityScanner.sanitize(request.code, request.language);

    const sandboxDir = await this.createSandbox(request.id, sanitizedCode, request.language);

    try {
      const sanitizedEnv = this.sanitizeEnv(request.env);

      const result = await this.executeInSandbox(
        request.id,
        sandboxDir,
        request.language,
        limits,
        request.stdin,
        request.args,
        sanitizedEnv,
        logs
      );

      return result;
    } finally {
      await this.cleanupSandbox(sandboxDir);
    }
  }

  private mergeResourceLimits(
    language: SupportedLanguage,
    customLimits?: Partial<ResourceLimits>
  ): ResourceLimits {
    const languageDefaults = LANGUAGE_LIMITS[language] || {};
    const merged = {
      ...DEFAULT_RESOURCE_LIMITS,
      ...languageDefaults,
      ...customLimits,
    };
    return enforceResourceLimits(merged);
  }

  private sanitizeEnv(userEnv?: Record<string, string>): Record<string, string> {
    if (!userEnv) return {};
    const sanitized: Record<string, string> = {};
    for (const [key, value] of Object.entries(userEnv)) {
      const upperKey = key.toUpperCase();
      const isBlocked = BLOCKED_ENV_VARS.some(blocked => 
        upperKey.includes(blocked) || upperKey === blocked
      );
      if (!isBlocked && /^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
        sanitized[key] = String(value).substring(0, 1000);
      }
    }
    return sanitized;
  }

  private resolveCommand(cmd: string, cwd?: string): string | null {
    if (cmd.startsWith('./') || cmd.startsWith('../')) {
      if (cwd) {
        const resolvedPath = path.resolve(cwd, cmd);
        if (resolvedPath.startsWith(this.config.tempDir)) {
          return resolvedPath;
        }
      }
      return null;
    }
    
    const basename = path.basename(cmd);
    const absolutePath = ABSOLUTE_RUNTIME_PATHS[basename];
    if (!absolutePath) {
      return null;
    }
    return absolutePath;
  }

  private async createSandbox(
    jobId: string,
    code: string,
    language: SupportedLanguage
  ): Promise<string> {
    const sandboxId = `${jobId}-${crypto.randomBytes(4).toString('hex')}`;
    const sandboxDir = path.join(this.config.tempDir, sandboxId);

    await fs.mkdir(sandboxDir, { recursive: true });

    const fileName = `main${LANGUAGE_FILE_EXTENSIONS[language]}`;
    const filePath = path.join(sandboxDir, fileName);
    await fs.writeFile(filePath, code, 'utf-8');

    if (language === 'go') {
      const goMod = `module sandbox
go 1.21
`;
      await fs.writeFile(path.join(sandboxDir, 'go.mod'), goMod, 'utf-8');
    }

    if (language === 'rust') {
      const cargoToml = `[package]
name = "sandbox"
version = "0.1.0"
edition = "2021"

[[bin]]
name = "main"
path = "main.rs"
`;
      await fs.writeFile(path.join(sandboxDir, 'Cargo.toml'), cargoToml, 'utf-8');
    }

    return sandboxDir;
  }

  private async executeInSandbox(
    jobId: string,
    sandboxDir: string,
    language: SupportedLanguage,
    limits: ResourceLimits,
    stdin?: string,
    args?: string[],
    env?: Record<string, string>,
    logs?: ExecutionLog[]
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const commandConfig = LANGUAGE_COMMANDS[language];

    if (commandConfig.compile) {
      const compileResult = await this.runProcess(
        jobId,
        sandboxDir,
        commandConfig.compile,
        limits,
        undefined,
        undefined,
        env,
        logs
      );

      if (compileResult.exitCode !== 0) {
        return {
          id: jobId,
          status: 'failed',
          stdout: compileResult.stdout,
          stderr: `Compilation failed: ${compileResult.stderr}`,
          exitCode: compileResult.exitCode,
          startedAt: new Date(startTime),
          completedAt: new Date(),
          duration: Date.now() - startTime,
          memoryUsed: null,
          error: 'Compilation failed',
        };
      }
    }

    const fileName = `main${LANGUAGE_FILE_EXTENSIONS[language]}`;
    let runCommand: string[];
    const safeArgs = sanitizeArgs(args || []);

    if (language === 'go' || language === 'rust') {
      runCommand = [...commandConfig.run, ...safeArgs];
    } else {
      runCommand = [...commandConfig.run, fileName, ...safeArgs];
    }

    const result = await this.runProcess(
      jobId,
      sandboxDir,
      runCommand,
      limits,
      stdin,
      args,
      env,
      logs
    );

    return {
      id: jobId,
      status: result.timedOut ? 'timeout' : (result.exitCode === 0 ? 'completed' : 'failed'),
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
      startedAt: new Date(startTime),
      completedAt: new Date(),
      duration: Date.now() - startTime,
      memoryUsed: result.memoryUsed,
      error: result.timedOut ? 'Execution timed out' : undefined,
    };
  }

  private runProcess(
    jobId: string,
    cwd: string,
    command: string[],
    limits: ResourceLimits,
    stdin?: string,
    _args?: string[],
    env?: Record<string, string>,
    logs?: ExecutionLog[]
  ): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
    memoryUsed: number | null;
    timedOut: boolean;
  }> {
    return new Promise((resolve) => {
      const [cmd, ...cmdArgs] = command;
      
      const resolvedCmd = this.resolveCommand(cmd, cwd);
      if (!resolvedCmd) {
        this.emitLog(logs, 'system', `Command not allowed: ${cmd}`);
        return resolve({
          stdout: '',
          stderr: `Security: Command "${cmd}" is not in the allowlist`,
          exitCode: 1,
          memoryUsed: null,
          timedOut: false,
        });
      }
      
      const SAFE_PATH = '/home/runner/.nix-profile/bin:/usr/bin:/bin';
      
      const processEnv: NodeJS.ProcessEnv = {
        PATH: SAFE_PATH,
        HOME: cwd,
        TMPDIR: cwd,
        TMP: cwd,
        TEMP: cwd,
        NODE_OPTIONS: `--max-old-space-size=${limits.memoryMb}`,
        LANG: 'en_US.UTF-8',
        LC_ALL: 'en_US.UTF-8',
      };

      if (this.config.enableNetworkIsolation) {
        processEnv.NO_PROXY = '*';
        processEnv.no_proxy = '*';
      }

      const childProcess = spawn(resolvedCmd, cmdArgs, {
        cwd,
        env: processEnv,
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: limits.timeoutMs,
      });

      this.activeProcesses.set(jobId, childProcess);

      let stdout = '';
      let stderr = '';
      let timedOut = false;
      let memoryUsed: number | null = null;

      const timeoutId = setTimeout(() => {
        timedOut = true;
        childProcess.kill('SIGKILL');
        this.emitLog(logs, 'system', `Process killed: timeout exceeded (${limits.timeoutMs}ms)`);
      }, limits.timeoutMs);

      if (stdin) {
        childProcess.stdin.write(stdin);
        childProcess.stdin.end();
      } else {
        childProcess.stdin.end();
      }

      childProcess.stdout.on('data', (data: Buffer) => {
        const chunk = data.toString();
        if (stdout.length + chunk.length <= limits.maxOutputBytes) {
          stdout += chunk;
          this.emitLog(logs, 'stdout', chunk);
          this.emit('output', { jobId, type: 'stdout', data: chunk });
        }
      });

      childProcess.stderr.on('data', (data: Buffer) => {
        const chunk = data.toString();
        if (stderr.length + chunk.length <= limits.maxOutputBytes) {
          stderr += chunk;
          this.emitLog(logs, 'stderr', chunk);
          this.emit('output', { jobId, type: 'stderr', data: chunk });
        }
      });

      childProcess.on('close', (code: number | null) => {
        clearTimeout(timeoutId);
        this.activeProcesses.delete(jobId);

        resolve({
          stdout: stdout.trim(),
          stderr: stderr.trim(),
          exitCode: code ?? (timedOut ? 137 : 1),
          memoryUsed,
          timedOut,
        });
      });

      childProcess.on('error', (error: Error) => {
        clearTimeout(timeoutId);
        this.activeProcesses.delete(jobId);
        this.emitLog(logs, 'system', `Process error: ${error.message}`);

        resolve({
          stdout: stdout.trim(),
          stderr: `${stderr.trim()}\nProcess error: ${error.message}`,
          exitCode: 1,
          memoryUsed,
          timedOut: false,
        });
      });
    });
  }

  private emitLog(logs: ExecutionLog[] | undefined, type: ExecutionLog['type'], message: string): void {
    if (logs) {
      logs.push({ timestamp: new Date(), type, message });
    }
  }

  async cancel(jobId: string): Promise<boolean> {
    const process = this.activeProcesses.get(jobId);
    if (process) {
      process.kill('SIGKILL');
      this.activeProcesses.delete(jobId);
      return true;
    }
    return false;
  }

  private async cleanupSandbox(sandboxDir: string): Promise<void> {
    try {
      await fs.rm(sandboxDir, { recursive: true, force: true });
    } catch (error) {
      console.error(`Failed to cleanup sandbox ${sandboxDir}:`, error);
    }
  }

  getActiveJobCount(): number {
    return this.activeProcesses.size;
  }

  isJobActive(jobId: string): boolean {
    return this.activeProcesses.has(jobId);
  }
}

export const codeExecutor = new CodeExecutor();
