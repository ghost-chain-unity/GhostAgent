import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import type { SandboxFile, ResourceLimits, DEFAULT_RESOURCE_LIMITS } from '../types/index.js';

export function generateJobId(): string {
  return uuidv4();
}

export function createWorkspaceDir(baseDir: string, jobId: string): string {
  const workspaceDir = path.join(baseDir, jobId);
  fs.mkdirSync(workspaceDir, { recursive: true });
  return workspaceDir;
}

export async function writeFilesToWorkspace(
  workspaceDir: string,
  files: SandboxFile[]
): Promise<void> {
  for (const file of files) {
    const filePath = path.join(workspaceDir, file.path);
    const fileDir = path.dirname(filePath);

    if (!isPathWithinWorkspace(workspaceDir, filePath)) {
      throw new Error(`Invalid file path: ${file.path} - path traversal detected`);
    }

    fs.mkdirSync(fileDir, { recursive: true });

    const content = file.encoding === 'base64'
      ? Buffer.from(file.content, 'base64')
      : file.content;

    fs.writeFileSync(filePath, content, file.encoding === 'base64' ? undefined : 'utf8');

    if (file.executable) {
      fs.chmodSync(filePath, 0o755);
    }
  }
}

export function isPathWithinWorkspace(workspaceDir: string, targetPath: string): boolean {
  const resolvedWorkspace = path.resolve(workspaceDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedWorkspace + path.sep) || 
         resolvedTarget === resolvedWorkspace;
}

export async function cleanupWorkspace(workspaceDir: string): Promise<void> {
  try {
    if (fs.existsSync(workspaceDir)) {
      fs.rmSync(workspaceDir, { recursive: true, force: true });
    }
  } catch (error) {
    console.error(`Failed to cleanup workspace ${workspaceDir}:`, error);
  }
}

export function truncateOutput(output: string, maxSize: number): { output: string; truncated: boolean } {
  if (output.length <= maxSize) {
    return { output, truncated: false };
  }

  const truncatedOutput = output.slice(0, maxSize);
  const truncationMarker = '\n... [OUTPUT TRUNCATED]';
  
  return {
    output: truncatedOutput + truncationMarker,
    truncated: true,
  };
}

export function mergeResourceLimits(
  defaults: ResourceLimits,
  overrides?: Partial<ResourceLimits>
): ResourceLimits {
  if (!overrides) {
    return { ...defaults };
  }

  return {
    maxCpuTime: overrides.maxCpuTime ?? defaults.maxCpuTime,
    maxMemoryMb: overrides.maxMemoryMb ?? defaults.maxMemoryMb,
    maxProcesses: overrides.maxProcesses ?? defaults.maxProcesses,
    maxFileSize: overrides.maxFileSize ?? defaults.maxFileSize,
    maxFiles: overrides.maxFiles ?? defaults.maxFiles,
    maxOutputSize: overrides.maxOutputSize ?? defaults.maxOutputSize,
  };
}

export function sanitizeEnvVars(env?: Record<string, string>): Record<string, string> {
  const sanitized: Record<string, string> = {};
  const dangerousKeys = ['PATH', 'LD_LIBRARY_PATH', 'LD_PRELOAD', 'HOME', 'USER'];

  if (!env) {
    return sanitized;
  }

  for (const [key, value] of Object.entries(env)) {
    if (!dangerousKeys.includes(key.toUpperCase())) {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  } else if (ms < 60000) {
    return `${(ms / 1000).toFixed(2)}s`;
  } else {
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(1);
    return `${minutes}m ${seconds}s`;
  }
}

export function now(): Date {
  return new Date();
}

export function elapsedMs(start: Date): number {
  return Date.now() - start.getTime();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}
