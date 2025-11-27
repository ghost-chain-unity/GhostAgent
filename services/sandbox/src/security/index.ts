import type { SandboxFile, SandboxJob, SupportedLanguage } from '../types/index.js';
import { SecurityViolationError } from '../types/index.js';
import type { Logger } from 'pino';
import {
  SecurityScanner,
  createScanner,
  type ScanResult,
  type ScannerOptions,
  type ScanFinding,
} from './scanner.js';
import {
  InputSanitizer,
  createSanitizer,
  type SanitizeResult,
  type SanitizerOptions,
} from './sanitizer.js';
import {
  MalwareScanner,
  createMalwareScanner,
  type MalwareScanResult,
  type MalwareScannerOptions,
  type MalwareDetection,
} from './malware.js';
import {
  AuditLogger,
  createAuditLogger,
  getAuditLogger,
  type AuditEvent,
  type AuditLoggerConfig,
} from './audit.js';

export * from './scanner.js';
export * from './sanitizer.js';
export * from './malware.js';
export * from './audit.js';

export interface SecurityPipelineConfig {
  enableScanning: boolean;
  enableMalwareDetection: boolean;
  enableSanitization: boolean;
  enableAuditLogging: boolean;
  blockOnSecurityIssues: boolean;
  blockOnMalware: boolean;
  scannerOptions?: Partial<ScannerOptions>;
  malwareScannerOptions?: Partial<MalwareScannerOptions>;
  sanitizerOptions?: Partial<SanitizerOptions>;
  auditLoggerConfig?: Partial<AuditLoggerConfig>;
}

export interface SecurityCheckResult {
  passed: boolean;
  blocked: boolean;
  scanResult?: ScanResult;
  malwareScanResult?: MalwareScanResult;
  sanitizationApplied: boolean;
  sanitizedFiles?: SandboxFile[];
  sanitizedCommand?: string[];
  sanitizedEnv?: Record<string, string>;
  warnings: string[];
  errors: string[];
  auditEvents: AuditEvent[];
}

const DEFAULT_PIPELINE_CONFIG: SecurityPipelineConfig = {
  enableScanning: true,
  enableMalwareDetection: true,
  enableSanitization: true,
  enableAuditLogging: true,
  blockOnSecurityIssues: true,
  blockOnMalware: true,
};

export class SecurityPipeline {
  private config: SecurityPipelineConfig;
  private scanner: SecurityScanner;
  private malwareScanner: MalwareScanner;
  private sanitizer: InputSanitizer;
  private auditLogger: AuditLogger;
  private logger?: Logger;

  constructor(config: Partial<SecurityPipelineConfig> = {}, logger?: Logger) {
    this.config = { ...DEFAULT_PIPELINE_CONFIG, ...config };
    this.logger = logger;

    this.scanner = createScanner(this.config.scannerOptions);
    this.malwareScanner = createMalwareScanner(this.config.malwareScannerOptions);
    this.sanitizer = createSanitizer(this.config.sanitizerOptions);
    this.auditLogger = createAuditLogger(this.config.auditLoggerConfig);
  }

  async processJob(job: SandboxJob): Promise<SecurityCheckResult> {
    const result: SecurityCheckResult = {
      passed: true,
      blocked: false,
      sanitizationApplied: false,
      warnings: [],
      errors: [],
      auditEvents: [],
    };

    try {
      if (this.config.enableAuditLogging) {
        const event = this.auditLogger.logSecurityScanStart(job.id);
        result.auditEvents.push(event);
      }

      if (this.config.enableSanitization) {
        await this.applySanitization(job, result);
      }

      if (this.config.enableScanning) {
        await this.runSecurityScan(job, result);
      }

      if (this.config.enableMalwareDetection) {
        await this.runMalwareScan(job, result);
      }

      this.checkCommand(job, result);

      if (result.blocked) {
        result.passed = false;
        
        if (this.config.enableAuditLogging) {
          const event = this.auditLogger.logSecurityViolation(job.id, 'pipeline_blocked', {
            errors: result.errors,
            warnings: result.warnings,
          });
          result.auditEvents.push(event);
        }
      }

      this.logger?.debug({
        jobId: job.id,
        passed: result.passed,
        blocked: result.blocked,
        scanFindings: result.scanResult?.findings.length || 0,
        malwareDetections: result.malwareScanResult?.detections.length || 0,
        sanitizationApplied: result.sanitizationApplied,
      }, 'Security pipeline completed');

      return result;
    } catch (error) {
      this.logger?.error({ jobId: job.id, error }, 'Security pipeline error');
      
      result.passed = false;
      result.blocked = true;
      result.errors.push(error instanceof Error ? error.message : String(error));
      
      return result;
    }
  }

  private async applySanitization(job: SandboxJob, result: SecurityCheckResult): Promise<void> {
    const sanitizedFiles: SandboxFile[] = [];

    for (const file of job.files) {
      const sanitizedContent = this.sanitizer.sanitizeFileContent(file.content, file.path);
      const sanitizedPath = this.sanitizer.sanitizePath(file.path, job.workspaceDir);

      if (sanitizedContent.modified || sanitizedPath.modified) {
        result.sanitizationApplied = true;
        result.warnings.push(...sanitizedContent.warnings);
        result.warnings.push(...sanitizedPath.warnings);
      }

      if (!sanitizedPath.value) {
        result.errors.push(`Invalid file path after sanitization: ${file.path}`);
        result.blocked = true;
        continue;
      }

      sanitizedFiles.push({
        ...file,
        path: sanitizedPath.value,
        content: sanitizedContent.value,
      });
    }

    result.sanitizedFiles = sanitizedFiles;

    const sanitizedCommand = this.sanitizer.sanitizeCommand(job.command);
    if (sanitizedCommand.modified) {
      result.sanitizationApplied = true;
      result.warnings.push(...sanitizedCommand.warnings);
    }
    result.sanitizedCommand = sanitizedCommand.value;

    if (job.env) {
      const sanitizedEnv = this.sanitizer.sanitizeEnvVars(job.env);
      if (sanitizedEnv.modified) {
        result.sanitizationApplied = true;
        result.warnings.push(...sanitizedEnv.warnings);
      }
      result.sanitizedEnv = sanitizedEnv.value;
    }
  }

  private async runSecurityScan(job: SandboxJob, result: SecurityCheckResult): Promise<void> {
    const filesToScan = result.sanitizedFiles || job.files;
    const scanResult = this.scanner.scan(filesToScan, job.language);
    result.scanResult = scanResult;

    if (this.config.enableAuditLogging) {
      const event = this.auditLogger.logSecurityScanComplete(job.id, scanResult);
      result.auditEvents.push(event);
    }

    if (!scanResult.passed) {
      const criticalFindings = scanResult.findings.filter((f) => f.severity === 'critical');
      const highFindings = scanResult.findings.filter((f) => f.severity === 'high');

      for (const finding of criticalFindings) {
        result.errors.push(`[CRITICAL] ${finding.message} in ${finding.file || 'unknown'}:${finding.line || 0}`);
      }

      for (const finding of highFindings) {
        result.warnings.push(`[HIGH] ${finding.message} in ${finding.file || 'unknown'}:${finding.line || 0}`);
      }

      if (this.config.blockOnSecurityIssues && scanResult.blockedPatterns.length > 0) {
        result.blocked = true;
        
        if (this.config.enableAuditLogging) {
          const event = this.auditLogger.logSecurityViolation(job.id, 'security_scan_blocked', {
            blockedPatterns: scanResult.blockedPatterns,
            findingsCount: scanResult.findings.length,
          });
          result.auditEvents.push(event);
        }
      }
    }

    const commandToCheck = result.sanitizedCommand || job.command;
    const commandFindings = this.scanner.scanCommand(commandToCheck);
    
    if (commandFindings.length > 0) {
      for (const finding of commandFindings) {
        result.errors.push(`[COMMAND] ${finding.message}`);
      }
      
      if (this.config.blockOnSecurityIssues) {
        result.blocked = true;
      }
    }
  }

  private async runMalwareScan(job: SandboxJob, result: SecurityCheckResult): Promise<void> {
    const filesToScan = result.sanitizedFiles || job.files;
    const malwareScanResult = this.malwareScanner.scan(filesToScan);
    result.malwareScanResult = malwareScanResult;

    if (!malwareScanResult.clean) {
      if (this.config.enableAuditLogging) {
        const event = this.auditLogger.logMalwareDetected(job.id, malwareScanResult);
        result.auditEvents.push(event);
      }

      for (const detection of malwareScanResult.detections) {
        const severity = detection.threatLevel === 'critical' ? 'CRITICAL' : detection.threatLevel.toUpperCase();
        result.errors.push(
          `[MALWARE:${severity}] ${detection.signatureName}: ${detection.description} in ${detection.file || 'unknown'}`
        );
      }

      if (this.config.blockOnMalware) {
        result.blocked = true;
      }
    }

    const commandToCheck = result.sanitizedCommand || job.command;
    if (this.malwareScanner.checkForForkBomb(commandToCheck)) {
      result.errors.push('[MALWARE:CRITICAL] Fork bomb detected in command');
      result.blocked = true;

      if (this.config.enableAuditLogging) {
        const event = this.auditLogger.logSecurityViolation(job.id, 'fork_bomb_detected', {
          command: commandToCheck.join(' '),
        });
        result.auditEvents.push(event);
      }
    }
  }

  private checkCommand(job: SandboxJob, result: SecurityCheckResult): void {
    const command = result.sanitizedCommand || job.command;
    
    if (command.length === 0 || !command[0]) {
      result.errors.push('Empty command provided');
      result.blocked = true;
      return;
    }

    const commandName = command[0];
    const blockedCommands = [
      'rm', 'rmdir', 'dd', 'mkfs', 'fdisk', 'mount', 'umount',
      'sudo', 'su', 'passwd', 'useradd', 'userdel',
      'reboot', 'shutdown', 'halt', 'poweroff', 'init',
      'nc', 'netcat', 'socat',
    ];

    const basename = commandName.split('/').pop() ?? commandName;
    if (blockedCommands.includes(basename)) {
      result.errors.push(`Blocked command: ${basename}`);
      result.blocked = true;

      if (this.config.enableAuditLogging) {
        this.auditLogger.logBlockedOperation(job.id, 'blocked_command', {
          command: commandName,
          args: command.slice(1),
        });
      }
    }
  }

  quickScan(files: SandboxFile[], language?: SupportedLanguage): {
    securityResult: ScanResult;
    malwareResult: MalwareScanResult;
  } {
    const securityResult = this.scanner.scan(files, language);
    const malwareResult = this.malwareScanner.scan(files);

    return {
      securityResult,
      malwareResult,
    };
  }

  validateFile(file: SandboxFile, language?: SupportedLanguage): {
    valid: boolean;
    findings: ScanFinding[];
    malwareDetections: MalwareDetection[];
  } {
    const scanFindings = this.scanner.scanFile(file, language);
    const malwareDetections = this.malwareScanner.scanFile(file);

    return {
      valid: scanFindings.length === 0 && malwareDetections.length === 0,
      findings: scanFindings,
      malwareDetections,
    };
  }

  sanitizeInput(input: {
    files?: SandboxFile[];
    command?: string[];
    env?: Record<string, string>;
    workspaceDir?: string;
  }): {
    files?: SandboxFile[];
    command?: string[];
    env?: Record<string, string>;
    modified: boolean;
    warnings: string[];
  } {
    const result: ReturnType<typeof this.sanitizeInput> = {
      modified: false,
      warnings: [],
    };

    if (input.files) {
      result.files = input.files.map((file) => {
        const contentResult = this.sanitizer.sanitizeFileContent(file.content, file.path);
        const pathResult = this.sanitizer.sanitizePath(file.path, input.workspaceDir);

        if (contentResult.modified || pathResult.modified) {
          result.modified = true;
          result.warnings.push(...contentResult.warnings, ...pathResult.warnings);
        }

        return {
          ...file,
          path: pathResult.value || file.path,
          content: contentResult.value,
        };
      });
    }

    if (input.command) {
      const commandResult = this.sanitizer.sanitizeCommand(input.command);
      if (commandResult.modified) {
        result.modified = true;
        result.warnings.push(...commandResult.warnings);
      }
      result.command = commandResult.value;
    }

    if (input.env) {
      const envResult = this.sanitizer.sanitizeEnvVars(input.env);
      if (envResult.modified) {
        result.modified = true;
        result.warnings.push(...envResult.warnings);
      }
      result.env = envResult.value;
    }

    return result;
  }

  getAuditLogger(): AuditLogger {
    return this.auditLogger;
  }

  getScanner(): SecurityScanner {
    return this.scanner;
  }

  getMalwareScanner(): MalwareScanner {
    return this.malwareScanner;
  }

  getSanitizer(): InputSanitizer {
    return this.sanitizer;
  }

  getConfig(): SecurityPipelineConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<SecurityPipelineConfig>): void {
    this.config = { ...this.config, ...updates };

    if (updates.scannerOptions) {
      this.scanner = createScanner(updates.scannerOptions);
    }
    if (updates.malwareScannerOptions) {
      this.malwareScanner = createMalwareScanner(updates.malwareScannerOptions);
    }
    if (updates.sanitizerOptions) {
      this.sanitizer = createSanitizer(updates.sanitizerOptions);
    }
    if (updates.auditLoggerConfig) {
      this.auditLogger = createAuditLogger(updates.auditLoggerConfig);
    }
  }

  close(): void {
    this.auditLogger.close();
  }
}

export function createSecurityPipeline(
  config?: Partial<SecurityPipelineConfig>,
  logger?: Logger
): SecurityPipeline {
  return new SecurityPipeline(config, logger);
}

let defaultPipeline: SecurityPipeline | null = null;

export function getSecurityPipeline(
  config?: Partial<SecurityPipelineConfig>,
  logger?: Logger
): SecurityPipeline {
  if (!defaultPipeline) {
    defaultPipeline = new SecurityPipeline(config, logger);
  }
  return defaultPipeline;
}

export function throwIfBlocked(result: SecurityCheckResult, jobId: string): void {
  if (result.blocked) {
    const errorMessages = result.errors.join('; ');
    throw new SecurityViolationError(
      `Security check failed for job ${jobId}: ${errorMessages}`,
      'path_traversal',
      { errors: result.errors, warnings: result.warnings }
    );
  }
}
