import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import type { Logger } from 'pino';
import type { FilesystemConfig } from '../config/limits.js';
import type { SandboxFile } from '../types/index.js';

export class PathTraversalError extends Error {
  constructor(
    message: string,
    public readonly attemptedPath: string,
    public readonly resolvedPath: string,
    public readonly allowedBase: string
  ) {
    super(message);
    this.name = 'PathTraversalError';
  }
}

export class ForbiddenPathError extends Error {
  constructor(
    message: string,
    public readonly path: string
  ) {
    super(message);
    this.name = 'ForbiddenPathError';
  }
}

export class WorkspaceSizeLimitError extends Error {
  constructor(
    message: string,
    public readonly currentSizeMb: number,
    public readonly limitMb: number
  ) {
    super(message);
    this.name = 'WorkspaceSizeLimitError';
  }
}

export interface WorkspaceInfo {
  id: string;
  path: string;
  createdAt: Date;
  sizeMb: number;
  fileCount: number;
}

export interface FilesystemServiceConfig {
  config: FilesystemConfig;
  logger: Logger;
}

export class SecureFilesystem {
  private readonly config: FilesystemConfig;
  private readonly logger: Logger;
  private readonly workspaces: Map<string, WorkspaceInfo> = new Map();
  private cleanupInterval?: NodeJS.Timeout;

  constructor({ config, logger }: FilesystemServiceConfig) {
    this.config = config;
    this.logger = logger;
    this.ensureBaseDirectory();
  }

  private ensureBaseDirectory(): void {
    if (!fs.existsSync(this.config.baseWorkspaceDir)) {
      fs.mkdirSync(this.config.baseWorkspaceDir, { recursive: true, mode: 0o755 });
      this.logger.info({ dir: this.config.baseWorkspaceDir }, 'Created base workspace directory');
    }
  }

  createWorkspace(jobId?: string): WorkspaceInfo {
    const id = jobId || uuidv4();
    const workspacePath = path.join(this.config.baseWorkspaceDir, id);

    if (fs.existsSync(workspacePath)) {
      throw new Error(`Workspace already exists: ${id}`);
    }

    fs.mkdirSync(workspacePath, { recursive: true, mode: 0o755 });

    const info: WorkspaceInfo = {
      id,
      path: workspacePath,
      createdAt: new Date(),
      sizeMb: 0,
      fileCount: 0,
    };

    this.workspaces.set(id, info);
    this.logger.debug({ workspaceId: id, path: workspacePath }, 'Created workspace');

    return info;
  }

  validatePath(basePath: string, targetPath: string): string {
    const resolvedBase = path.resolve(basePath);
    const resolvedTarget = path.resolve(basePath, targetPath);

    if (!resolvedTarget.startsWith(resolvedBase + path.sep) && resolvedTarget !== resolvedBase) {
      throw new PathTraversalError(
        `Path traversal detected: ${targetPath}`,
        targetPath,
        resolvedTarget,
        resolvedBase
      );
    }

    for (const forbidden of this.config.forbiddenPaths) {
      if (resolvedTarget.startsWith(forbidden)) {
        throw new ForbiddenPathError(
          `Access to forbidden path: ${forbidden}`,
          resolvedTarget
        );
      }
    }

    return resolvedTarget;
  }

  isPathForbidden(targetPath: string): boolean {
    const resolved = path.resolve(targetPath);
    return this.config.forbiddenPaths.some((forbidden) => 
      resolved.startsWith(forbidden) || resolved === forbidden
    );
  }

  isPathReadOnly(targetPath: string): boolean {
    const resolved = path.resolve(targetPath);
    return this.config.readOnlyPaths.some((readOnly) => 
      resolved.startsWith(readOnly) || resolved === readOnly
    );
  }

  async writeFile(
    workspaceId: string,
    file: SandboxFile
  ): Promise<void> {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    const filePath = this.validatePath(workspace.path, file.path);
    const fileDir = path.dirname(filePath);

    if (!fs.existsSync(fileDir)) {
      fs.mkdirSync(fileDir, { recursive: true, mode: 0o755 });
    }

    const content = file.encoding === 'base64'
      ? Buffer.from(file.content, 'base64')
      : file.content;

    const contentSize = Buffer.byteLength(content);
    const newTotalSize = workspace.sizeMb + contentSize / (1024 * 1024);

    if (newTotalSize > this.config.maxWorkspaceSizeMb) {
      throw new WorkspaceSizeLimitError(
        `Workspace size limit exceeded`,
        newTotalSize,
        this.config.maxWorkspaceSizeMb
      );
    }

    fs.writeFileSync(filePath, content, file.encoding === 'base64' ? undefined : 'utf8');

    if (file.executable) {
      fs.chmodSync(filePath, 0o755);
    } else {
      fs.chmodSync(filePath, 0o644);
    }

    workspace.sizeMb = newTotalSize;
    workspace.fileCount += 1;

    this.logger.debug({ workspaceId, file: file.path, size: contentSize }, 'File written');
  }

  async writeFiles(
    workspaceId: string,
    files: SandboxFile[]
  ): Promise<void> {
    for (const file of files) {
      await this.writeFile(workspaceId, file);
    }
  }

  readFile(workspaceId: string, filePath: string): string {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    const resolvedPath = this.validatePath(workspace.path, filePath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    return fs.readFileSync(resolvedPath, 'utf8');
  }

  listFiles(workspaceId: string, subPath?: string): string[] {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      throw new Error(`Workspace not found: ${workspaceId}`);
    }

    const targetPath = subPath 
      ? this.validatePath(workspace.path, subPath)
      : workspace.path;

    if (!fs.existsSync(targetPath)) {
      return [];
    }

    const entries: string[] = [];
    this.listFilesRecursive(targetPath, workspace.path, entries);
    return entries;
  }

  private listFilesRecursive(dir: string, basePath: string, entries: string[]): void {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      const relativePath = path.relative(basePath, fullPath);

      if (item.isDirectory()) {
        this.listFilesRecursive(fullPath, basePath, entries);
      } else {
        entries.push(relativePath);
      }
    }
  }

  deleteWorkspace(workspaceId: string): boolean {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return false;
    }

    try {
      if (fs.existsSync(workspace.path)) {
        fs.rmSync(workspace.path, { recursive: true, force: true });
      }
      this.workspaces.delete(workspaceId);
      this.logger.debug({ workspaceId }, 'Workspace deleted');
      return true;
    } catch (error) {
      this.logger.error({ workspaceId, error }, 'Failed to delete workspace');
      return false;
    }
  }

  getWorkspace(workspaceId: string): WorkspaceInfo | undefined {
    return this.workspaces.get(workspaceId);
  }

  getWorkspaceSize(workspaceId: string): number {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace || !fs.existsSync(workspace.path)) {
      return 0;
    }

    return this.calculateDirectorySize(workspace.path) / (1024 * 1024);
  }

  private calculateDirectorySize(dir: string): number {
    let totalSize = 0;

    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        totalSize += this.calculateDirectorySize(fullPath);
      } else {
        const stats = fs.statSync(fullPath);
        totalSize += stats.size;
      }
    }

    return totalSize;
  }

  startCleanupScheduler(): void {
    if (this.cleanupInterval) {
      return;
    }

    const cleanupIntervalMs = Math.min(this.config.workspaceRetentionMs / 4, 60000);

    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredWorkspaces();
    }, cleanupIntervalMs);

    this.logger.info(
      { intervalMs: cleanupIntervalMs, retentionMs: this.config.workspaceRetentionMs },
      'Started workspace cleanup scheduler'
    );
  }

  stopCleanupScheduler(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
      this.logger.info('Stopped workspace cleanup scheduler');
    }
  }

  cleanupExpiredWorkspaces(): number {
    const now = Date.now();
    let cleaned = 0;

    for (const [id, workspace] of this.workspaces) {
      const age = now - workspace.createdAt.getTime();
      if (age > this.config.workspaceRetentionMs) {
        if (this.deleteWorkspace(id)) {
          cleaned++;
        }
      }
    }

    if (cleaned > 0) {
      this.logger.info({ cleaned }, 'Cleaned up expired workspaces');
    }

    return cleaned;
  }

  cleanupAllWorkspaces(): number {
    let cleaned = 0;
    for (const id of [...this.workspaces.keys()]) {
      if (this.deleteWorkspace(id)) {
        cleaned++;
      }
    }
    return cleaned;
  }

  getStats(): {
    workspaceCount: number;
    totalSizeMb: number;
    oldestWorkspace: Date | null;
  } {
    let totalSizeMb = 0;
    let oldestWorkspace: Date | null = null;

    for (const workspace of this.workspaces.values()) {
      totalSizeMb += workspace.sizeMb;
      if (!oldestWorkspace || workspace.createdAt < oldestWorkspace) {
        oldestWorkspace = workspace.createdAt;
      }
    }

    return {
      workspaceCount: this.workspaces.size,
      totalSizeMb,
      oldestWorkspace,
    };
  }

  sanitizePath(inputPath: string): string {
    return inputPath
      .replace(/\.\./g, '')
      .replace(/^\/+/, '')
      .replace(/\/+/g, '/')
      .replace(/[<>:"|?*\x00-\x1f]/g, '')
      .trim();
  }

  isExecutableAllowed(executablePath: string): boolean {
    if (this.config.allowedExecutables.length === 0) {
      return true;
    }

    const resolved = path.resolve(executablePath);
    return this.config.allowedExecutables.some((allowed) => 
      resolved === allowed || resolved.startsWith(allowed + path.sep)
    );
  }
}
