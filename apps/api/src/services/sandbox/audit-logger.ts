/**
 * Audit Logger for Sandbox Execution
 * Phase 2.6 - Sandbox Security
 */

import crypto from 'crypto';
import { getDb } from '../../db/index.js';
import { auditLogs } from '../../db/schema.js';
import type {
  AuditLogEntry,
  ExecutionRequest,
  ExecutionResult,
  SecurityScanResult,
  SupportedLanguage,
} from './types.js';
import { securityScanner } from './security-scanner.js';

export class SandboxAuditLogger {
  async log(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<string> {
    const id = `audit_${crypto.randomBytes(8).toString('hex')}`;
    const timestamp = new Date();

    const logEntry: AuditLogEntry = {
      ...entry,
      id,
      timestamp,
    };

    try {
      const db = getDb();
      await db.insert(auditLogs).values({
        userId: entry.userId,
        event: `sandbox:${entry.action}`,
        action: entry.action,
        resourceType: 'sandbox_job',
        resourceId: entry.jobId,
        changes: {
          language: entry.language,
          codeHash: entry.codeHash,
          result: entry.result,
          securityScan: entry.securityScan,
        },
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      });
    } catch (error) {
      console.error('Failed to persist audit log to database:', error);
    }

    return id;
  }

  async logJobCreated(
    request: ExecutionRequest,
    securityScan: SecurityScanResult,
    ipAddress?: string,
    userAgent?: string
  ): Promise<string> {
    return this.log({
      jobId: request.id,
      userId: request.userId,
      projectId: request.projectId,
      action: 'create',
      language: request.language,
      codeHash: securityScanner.hashCode(request.code),
      securityScan,
      ipAddress,
      userAgent,
    });
  }

  async logJobStarted(
    jobId: string,
    language: SupportedLanguage,
    codeHash: string,
    userId?: string,
    projectId?: string
  ): Promise<string> {
    return this.log({
      jobId,
      userId,
      projectId,
      action: 'start',
      language,
      codeHash,
    });
  }

  async logJobCompleted(
    jobId: string,
    language: SupportedLanguage,
    codeHash: string,
    result: ExecutionResult,
    userId?: string,
    projectId?: string
  ): Promise<string> {
    return this.log({
      jobId,
      userId,
      projectId,
      action: 'complete',
      language,
      codeHash,
      result: {
        status: result.status,
        exitCode: result.exitCode,
        duration: result.duration,
        memoryUsed: result.memoryUsed,
      },
    });
  }

  async logJobFailed(
    jobId: string,
    language: SupportedLanguage,
    codeHash: string,
    error: string,
    userId?: string,
    projectId?: string
  ): Promise<string> {
    return this.log({
      jobId,
      userId,
      projectId,
      action: 'fail',
      language,
      codeHash,
      result: {
        status: 'failed',
        error,
      },
    });
  }

  async logJobCancelled(
    jobId: string,
    language: SupportedLanguage,
    codeHash: string,
    userId?: string,
    projectId?: string
  ): Promise<string> {
    return this.log({
      jobId,
      userId,
      projectId,
      action: 'cancel',
      language,
      codeHash,
    });
  }

  async logJobTimeout(
    jobId: string,
    language: SupportedLanguage,
    codeHash: string,
    timeoutMs: number,
    userId?: string,
    projectId?: string
  ): Promise<string> {
    return this.log({
      jobId,
      userId,
      projectId,
      action: 'timeout',
      language,
      codeHash,
      result: {
        status: 'timeout',
        error: `Execution exceeded timeout of ${timeoutMs}ms`,
      },
    });
  }
}

export const sandboxAuditLogger = new SandboxAuditLogger();
