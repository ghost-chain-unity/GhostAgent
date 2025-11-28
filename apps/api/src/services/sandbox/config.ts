/**
 * Sandbox Service Configuration
 * Phase 2.6 - Secure Code Execution
 */

import type { SandboxConfig, ResourceLimits, SupportedLanguage } from './types.js';
import { z } from 'zod';

export const DEFAULT_RESOURCE_LIMITS: ResourceLimits = {
  cpuTimeMs: 10000,
  memoryMb: 128,
  timeoutMs: 30000,
  maxOutputBytes: 1024 * 1024,
};

export const MAX_RESOURCE_LIMITS: ResourceLimits = {
  cpuTimeMs: 30000,
  memoryMb: 256,
  timeoutMs: 60000,
  maxOutputBytes: 5 * 1024 * 1024,
};

export const ALLOWED_RUNTIME_PATHS: Record<string, string[]> = {
  node: ['/usr/bin/node', '/usr/local/bin/node', '/home/runner/.nix-profile/bin/node'],
  python3: ['/usr/bin/python3', '/usr/local/bin/python3', '/home/runner/.nix-profile/bin/python3'],
  go: ['/usr/bin/go', '/usr/local/go/bin/go', '/home/runner/.nix-profile/bin/go'],
  cargo: ['/usr/bin/cargo', '/home/runner/.cargo/bin/cargo', '/home/runner/.nix-profile/bin/cargo'],
  npx: ['/usr/bin/npx', '/usr/local/bin/npx', '/home/runner/.nix-profile/bin/npx'],
};

export function enforceResourceLimits(limits: Partial<ResourceLimits>): ResourceLimits {
  return {
    cpuTimeMs: Math.min(limits.cpuTimeMs ?? DEFAULT_RESOURCE_LIMITS.cpuTimeMs, MAX_RESOURCE_LIMITS.cpuTimeMs),
    memoryMb: Math.min(limits.memoryMb ?? DEFAULT_RESOURCE_LIMITS.memoryMb, MAX_RESOURCE_LIMITS.memoryMb),
    timeoutMs: Math.min(limits.timeoutMs ?? DEFAULT_RESOURCE_LIMITS.timeoutMs, MAX_RESOURCE_LIMITS.timeoutMs),
    maxOutputBytes: Math.min(limits.maxOutputBytes ?? DEFAULT_RESOURCE_LIMITS.maxOutputBytes, MAX_RESOURCE_LIMITS.maxOutputBytes),
  };
}

export const LANGUAGE_LIMITS: Record<SupportedLanguage, Partial<ResourceLimits>> = {
  javascript: {
    cpuTimeMs: 5000,
    memoryMb: 64,
    timeoutMs: 10000,
  },
  typescript: {
    cpuTimeMs: 10000,
    memoryMb: 128,
    timeoutMs: 20000,
  },
  python: {
    cpuTimeMs: 10000,
    memoryMb: 128,
    timeoutMs: 30000,
  },
  go: {
    cpuTimeMs: 15000,
    memoryMb: 256,
    timeoutMs: 45000,
  },
  rust: {
    cpuTimeMs: 30000,
    memoryMb: 256,
    timeoutMs: 60000,
  },
};

export const DEFAULT_SANDBOX_CONFIG: SandboxConfig = {
  maxConcurrentJobs: 5,
  defaultLimits: DEFAULT_RESOURCE_LIMITS,
  enableNetworkIsolation: true,
  enableFilesystemSandbox: true,
  tempDir: '/tmp/sandbox',
  cleanupIntervalMs: 60000,
  jobRetentionMs: 3600000,
};

export const SandboxConfigSchema = z.object({
  maxConcurrentJobs: z.number().int().min(1).max(20).default(5),
  defaultLimits: z.object({
    cpuTimeMs: z.number().int().min(1000).max(60000).default(10000),
    memoryMb: z.number().int().min(16).max(512).default(128),
    timeoutMs: z.number().int().min(1000).max(120000).default(30000),
    maxOutputBytes: z.number().int().min(1024).max(10485760).default(1048576),
  }),
  enableNetworkIsolation: z.boolean().default(true),
  enableFilesystemSandbox: z.boolean().default(true),
  tempDir: z.string().default('/tmp/sandbox'),
  cleanupIntervalMs: z.number().int().min(10000).default(60000),
  jobRetentionMs: z.number().int().min(60000).default(3600000),
});

export function loadSandboxConfig(): SandboxConfig {
  const envConfig = {
    maxConcurrentJobs: parseInt(process.env.SANDBOX_MAX_CONCURRENT_JOBS ?? '5'),
    defaultLimits: {
      cpuTimeMs: parseInt(process.env.SANDBOX_CPU_TIME_MS ?? '10000'),
      memoryMb: parseInt(process.env.SANDBOX_MEMORY_MB ?? '128'),
      timeoutMs: parseInt(process.env.SANDBOX_TIMEOUT_MS ?? '30000'),
      maxOutputBytes: parseInt(process.env.SANDBOX_MAX_OUTPUT_BYTES ?? '1048576'),
    },
    enableNetworkIsolation: process.env.SANDBOX_NETWORK_ISOLATION !== 'false',
    enableFilesystemSandbox: process.env.SANDBOX_FS_SANDBOX !== 'false',
    tempDir: process.env.SANDBOX_TEMP_DIR ?? '/tmp/sandbox',
    cleanupIntervalMs: parseInt(process.env.SANDBOX_CLEANUP_INTERVAL_MS ?? '60000'),
    jobRetentionMs: parseInt(process.env.SANDBOX_JOB_RETENTION_MS ?? '3600000'),
  };

  const result = SandboxConfigSchema.safeParse(envConfig);
  if (!result.success) {
    console.warn('Invalid sandbox config, using defaults:', result.error.issues);
    return DEFAULT_SANDBOX_CONFIG;
  }

  return result.data;
}

export const DANGEROUS_PATTERNS: Record<SupportedLanguage, RegExp[]> = {
  javascript: [
    /\bprocess\s*\.\s*(exit|kill|env)/gi,
    /\brequire\s*\(\s*['"](?:child_process|fs|net|http|https|dgram|cluster|vm|repl)/gi,
    /\bimport\s+.*\s+from\s+['"](?:child_process|fs|net|http|https|dgram|cluster|vm|repl)/gi,
    /\beval\s*\(/gi,
    /\bFunction\s*\(/gi,
    /\bnew\s+Function\s*\(/gi,
    /\b__proto__\b/gi,
    /\bconstructor\s*\[\s*['"]prototype['"]\s*\]/gi,
    /\bglobal\s*\./gi,
    /\bglobalThis\s*\./gi,
  ],
  typescript: [
    /\bprocess\s*\.\s*(exit|kill|env)/gi,
    /\brequire\s*\(\s*['"](?:child_process|fs|net|http|https|dgram|cluster|vm|repl)/gi,
    /\bimport\s+.*\s+from\s+['"](?:child_process|fs|net|http|https|dgram|cluster|vm|repl)/gi,
    /\beval\s*\(/gi,
    /\bFunction\s*\(/gi,
    /\bnew\s+Function\s*\(/gi,
    /\b__proto__\b/gi,
    /\bconstructor\s*\[\s*['"]prototype['"]\s*\]/gi,
    /\bglobal\s*\./gi,
    /\bglobalThis\s*\./gi,
  ],
  python: [
    /\bimport\s+(?:os|sys|subprocess|socket|shutil|pickle|marshal)/gi,
    /\bfrom\s+(?:os|sys|subprocess|socket|shutil|pickle|marshal)\s+import/gi,
    /\bexec\s*\(/gi,
    /\beval\s*\(/gi,
    /\bcompile\s*\(/gi,
    /\b__import__\s*\(/gi,
    /\bopen\s*\([^)]*['"](?:\/etc|\/proc|\/sys|\/dev)/gi,
    /\bos\.system\s*\(/gi,
    /\bsubprocess\.(run|call|Popen|check_output)/gi,
  ],
  go: [
    /\bexec\.Command\s*\(/gi,
    /\bos\/exec/gi,
    /\bsyscall\./gi,
    /\bunsafe\./gi,
    /\breflect\.(?:New|MakeFunc)/gi,
    /\bnet\.(?:Dial|Listen)/gi,
    /\bhttp\.(?:Get|Post|Client)/gi,
    /\bos\.(?:Remove|Rename|Chmod|Chown|Exit)/gi,
  ],
  rust: [
    /\bstd::process::(?:Command|exit)/gi,
    /\bunsafe\s*\{/gi,
    /\bstd::fs::(?:remove|rename)/gi,
    /\bstd::net::/gi,
    /\blibc::/gi,
    /\bstd::env::(?:set_var|remove_var)/gi,
    /\bstd::os::unix::process/gi,
  ],
};

export const LANGUAGE_COMMANDS: Record<SupportedLanguage, { compile?: string[]; run: string[] }> = {
  javascript: {
    run: ['node', '--no-warnings'],
  },
  typescript: {
    run: ['node', '--no-warnings'],
  },
  python: {
    run: ['python3', '-u'],
  },
  go: {
    compile: ['go', 'build', '-o', 'main'],
    run: ['./main'],
  },
  rust: {
    compile: ['cargo', 'build', '--release'],
    run: ['./target/release/main'],
  },
};

export const BLOCKED_ARGS: string[] = [
  '-c', '-e', '--eval', '--exec', '-m', '--module',
  '-i', '--interactive', '--import', '--require',
  '-S', '--shell', '--login', '-',
];

export function sanitizeArgs(args: string[]): string[] {
  return args.filter(arg => {
    const lowerArg = arg.toLowerCase();
    return !BLOCKED_ARGS.some(blocked => 
      lowerArg === blocked || lowerArg.startsWith(blocked + '=')
    );
  });
}

export const LANGUAGE_FILE_EXTENSIONS: Record<SupportedLanguage, string> = {
  javascript: '.js',
  typescript: '.ts',
  python: '.py',
  go: '.go',
  rust: '.rs',
};
