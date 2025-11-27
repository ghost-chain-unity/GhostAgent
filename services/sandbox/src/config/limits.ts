import { z } from 'zod';
import type { SupportedLanguage, ResourceLimits } from '../types/index.js';

export const ResourceLimitsConfigSchema = z.object({
  maxCpuTimeMs: z.number().min(1000).max(600000).default(30000),
  maxMemoryMb: z.number().min(16).max(4096).default(256),
  maxProcesses: z.number().min(1).max(100).default(10),
  maxFileSizeBytes: z.number().min(1024).max(500 * 1024 * 1024).default(10 * 1024 * 1024),
  maxFiles: z.number().min(1).max(1000).default(100),
  maxOutputSizeBytes: z.number().min(1024).max(50 * 1024 * 1024).default(1024 * 1024),
  maxOpenFiles: z.number().min(10).max(1024).default(256),
  maxStackSizeMb: z.number().min(1).max(64).default(8),
  nicePriority: z.number().min(0).max(19).default(10),
});

export type ResourceLimitsConfig = z.infer<typeof ResourceLimitsConfigSchema>;

export const NetworkConfigSchema = z.object({
  enabled: z.boolean().default(false),
  allowedHosts: z.array(z.string()).default([]),
  dnsServers: z.array(z.string()).default(['8.8.8.8', '8.8.4.4']),
  connectionTimeoutMs: z.number().min(1000).max(60000).default(10000),
  maxConnectionsPerHost: z.number().min(1).max(100).default(10),
});

export type NetworkConfig = z.infer<typeof NetworkConfigSchema>;

export const FilesystemConfigSchema = z.object({
  baseWorkspaceDir: z.string().default('/tmp/sandbox-workspaces'),
  workspaceRetentionMs: z.number().min(60000).max(86400000).default(3600000),
  maxWorkspaceSizeMb: z.number().min(10).max(1024).default(100),
  readOnlyPaths: z.array(z.string()).default([
    '/etc/passwd',
    '/etc/shadow',
    '/etc/sudoers',
    '/root',
    '/home',
    '/var/log',
    '/proc',
    '/sys',
  ]),
  forbiddenPaths: z.array(z.string()).default([
    '/etc/shadow',
    '/etc/sudoers',
    '/root/.ssh',
    '/var/run/docker.sock',
  ]),
  allowedExecutables: z.array(z.string()).default([
    '/usr/bin/node',
    '/usr/bin/python3',
    '/usr/bin/python',
    '/usr/bin/go',
    '/usr/bin/rustc',
    '/usr/bin/cargo',
    '/bin/bash',
    '/bin/sh',
  ]),
});

export type FilesystemConfig = z.infer<typeof FilesystemConfigSchema>;

export const SandboxSecurityConfigSchema = z.object({
  resources: ResourceLimitsConfigSchema.default({}),
  network: NetworkConfigSchema.default({}),
  filesystem: FilesystemConfigSchema.default({}),
  enableResourceMonitoring: z.boolean().default(true),
  killOnLimitExceeded: z.boolean().default(true),
  gracefulShutdownMs: z.number().min(100).max(10000).default(1000),
});

export type SandboxSecurityConfig = z.infer<typeof SandboxSecurityConfigSchema>;

export const DEFAULT_LIMITS: ResourceLimitsConfig = {
  maxCpuTimeMs: 30000,
  maxMemoryMb: 256,
  maxProcesses: 10,
  maxFileSizeBytes: 10 * 1024 * 1024,
  maxFiles: 100,
  maxOutputSizeBytes: 1024 * 1024,
  maxOpenFiles: 256,
  maxStackSizeMb: 8,
  nicePriority: 10,
};

export const LANGUAGE_LIMITS: Record<SupportedLanguage, Partial<ResourceLimitsConfig>> = {
  javascript: {
    maxMemoryMb: 256,
    maxCpuTimeMs: 30000,
  },
  typescript: {
    maxMemoryMb: 512,
    maxCpuTimeMs: 60000,
  },
  python: {
    maxMemoryMb: 256,
    maxCpuTimeMs: 30000,
  },
  go: {
    maxMemoryMb: 512,
    maxCpuTimeMs: 60000,
  },
  rust: {
    maxMemoryMb: 1024,
    maxCpuTimeMs: 120000,
  },
  bash: {
    maxMemoryMb: 128,
    maxCpuTimeMs: 30000,
    maxProcesses: 5,
  },
  shell: {
    maxMemoryMb: 128,
    maxCpuTimeMs: 30000,
    maxProcesses: 5,
  },
};

export const PACKAGE_MANAGER_HOSTS = [
  'registry.npmjs.org',
  'npm.pkg.github.com',
  'pypi.org',
  'files.pythonhosted.org',
  'proxy.golang.org',
  'sum.golang.org',
  'crates.io',
  'static.crates.io',
  'index.crates.io',
];

export function mergeLimits(
  base: ResourceLimitsConfig,
  overrides?: Partial<ResourceLimitsConfig>
): ResourceLimitsConfig {
  if (!overrides) {
    return { ...base };
  }

  return {
    ...base,
    ...Object.fromEntries(
      Object.entries(overrides).filter(([, v]) => v !== undefined)
    ),
  } as ResourceLimitsConfig;
}

export function getLimitsForLanguage(
  language?: SupportedLanguage,
  customOverrides?: Partial<ResourceLimitsConfig>
): ResourceLimitsConfig {
  let limits = { ...DEFAULT_LIMITS };

  if (language && LANGUAGE_LIMITS[language]) {
    limits = mergeLimits(limits, LANGUAGE_LIMITS[language]);
  }

  if (customOverrides) {
    limits = mergeLimits(limits, customOverrides);
  }

  return limits;
}

export function validateLimits(limits: Partial<ResourceLimitsConfig>): {
  valid: boolean;
  errors: string[];
  normalized: ResourceLimitsConfig;
} {
  const errors: string[] = [];

  try {
    const normalized = ResourceLimitsConfigSchema.parse({
      ...DEFAULT_LIMITS,
      ...limits,
    });

    if (normalized.maxMemoryMb < 16) {
      errors.push('Memory limit too low (minimum 16MB)');
    }

    if (normalized.maxCpuTimeMs < 1000) {
      errors.push('CPU time limit too low (minimum 1000ms)');
    }

    if (normalized.maxProcesses < 1) {
      errors.push('Process limit must be at least 1');
    }

    return {
      valid: errors.length === 0,
      errors,
      normalized,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        valid: false,
        errors: error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
        normalized: DEFAULT_LIMITS,
      };
    }
    throw error;
  }
}

export function loadSecurityConfig(): SandboxSecurityConfig {
  const config: Partial<SandboxSecurityConfig> = {
    resources: {
      maxCpuTimeMs: parseInt(process.env.SANDBOX_MAX_CPU_TIME_MS || '30000', 10),
      maxMemoryMb: parseInt(process.env.SANDBOX_MAX_MEMORY_MB || '256', 10),
      maxProcesses: parseInt(process.env.SANDBOX_MAX_PROCESSES || '10', 10),
      maxFileSizeBytes: parseInt(
        process.env.SANDBOX_MAX_FILE_SIZE || String(10 * 1024 * 1024),
        10
      ),
      maxFiles: parseInt(process.env.SANDBOX_MAX_FILES || '100', 10),
      maxOutputSizeBytes: parseInt(
        process.env.SANDBOX_MAX_OUTPUT_SIZE || String(1024 * 1024),
        10
      ),
      maxOpenFiles: parseInt(process.env.SANDBOX_MAX_OPEN_FILES || '256', 10),
      maxStackSizeMb: parseInt(process.env.SANDBOX_MAX_STACK_SIZE_MB || '8', 10),
      nicePriority: parseInt(process.env.SANDBOX_NICE_PRIORITY || '10', 10),
    },
    network: {
      enabled: process.env.SANDBOX_NETWORK_ENABLED === 'true',
      allowedHosts: process.env.SANDBOX_ALLOWED_HOSTS
        ? process.env.SANDBOX_ALLOWED_HOSTS.split(',').map((h) => h.trim())
        : PACKAGE_MANAGER_HOSTS,
      dnsServers: process.env.SANDBOX_DNS_SERVERS
        ? process.env.SANDBOX_DNS_SERVERS.split(',').map((s) => s.trim())
        : ['8.8.8.8', '8.8.4.4'],
      connectionTimeoutMs: parseInt(
        process.env.SANDBOX_NETWORK_TIMEOUT_MS || '10000',
        10
      ),
      maxConnectionsPerHost: parseInt(
        process.env.SANDBOX_MAX_CONNECTIONS_PER_HOST || '10',
        10
      ),
    },
    filesystem: {
      baseWorkspaceDir:
        process.env.SANDBOX_WORKSPACE_DIR || '/tmp/sandbox-workspaces',
      workspaceRetentionMs: parseInt(
        process.env.SANDBOX_WORKSPACE_RETENTION_MS || '3600000',
        10
      ),
      maxWorkspaceSizeMb: parseInt(
        process.env.SANDBOX_MAX_WORKSPACE_SIZE_MB || '100',
        10
      ),
      readOnlyPaths: [
        '/etc/passwd',
        '/etc/shadow',
        '/etc/sudoers',
        '/root',
        '/home',
        '/var/log',
        '/proc',
        '/sys',
      ],
      forbiddenPaths: [
        '/etc/shadow',
        '/etc/sudoers',
        '/root/.ssh',
        '/var/run/docker.sock',
      ],
      allowedExecutables: [
        '/usr/bin/node',
        '/usr/bin/python3',
        '/usr/bin/python',
        '/usr/bin/go',
        '/usr/bin/rustc',
        '/usr/bin/cargo',
        '/bin/bash',
        '/bin/sh',
      ],
    },
    enableResourceMonitoring:
      process.env.SANDBOX_ENABLE_MONITORING !== 'false',
    killOnLimitExceeded: process.env.SANDBOX_KILL_ON_LIMIT !== 'false',
    gracefulShutdownMs: parseInt(
      process.env.SANDBOX_GRACEFUL_SHUTDOWN_MS || '1000',
      10
    ),
  };

  return SandboxSecurityConfigSchema.parse(config);
}

export function convertToResourceLimits(config: ResourceLimitsConfig): ResourceLimits {
  return {
    maxCpuTime: config.maxCpuTimeMs,
    maxMemoryMb: config.maxMemoryMb,
    maxProcesses: config.maxProcesses,
    maxFileSize: config.maxFileSizeBytes,
    maxFiles: config.maxFiles,
    maxOutputSize: config.maxOutputSizeBytes,
  };
}

export function convertFromResourceLimits(limits: ResourceLimits): ResourceLimitsConfig {
  return {
    ...DEFAULT_LIMITS,
    maxCpuTimeMs: limits.maxCpuTime,
    maxMemoryMb: limits.maxMemoryMb,
    maxProcesses: limits.maxProcesses,
    maxFileSizeBytes: limits.maxFileSize,
    maxFiles: limits.maxFiles,
    maxOutputSizeBytes: limits.maxOutputSize,
  };
}
