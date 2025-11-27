import path from 'path';

export interface SanitizeResult<T = string> {
  value: T;
  modified: boolean;
  removedPatterns: string[];
  warnings: string[];
}

export interface SanitizerOptions {
  stripNullBytes: boolean;
  normalizeLineEndings: boolean;
  removeControlChars: boolean;
  maxLength?: number;
  allowedCharsPattern?: RegExp;
}

const DEFAULT_SANITIZER_OPTIONS: SanitizerOptions = {
  stripNullBytes: true,
  normalizeLineEndings: true,
  removeControlChars: true,
};

const DANGEROUS_FILE_PATTERNS = [
  { pattern: /\beval\s*\(\s*["'`]/g, replacement: '/* [BLOCKED: eval] */' },
  { pattern: /new\s+Function\s*\(\s*["'`]/g, replacement: '/* [BLOCKED: Function constructor] */' },
  { pattern: /document\.write\s*\(/g, replacement: '/* [BLOCKED: document.write] */' },
  { pattern: /innerHTML\s*=/g, replacement: '/* [BLOCKED: innerHTML] */ textContent =' },
  { pattern: /outerHTML\s*=/g, replacement: '/* [BLOCKED: outerHTML] */ textContent =' },
  { pattern: /<script\b[^>]*>[\s\S]*?<\/script>/gi, replacement: '<!-- [BLOCKED: script tag] -->' },
  { pattern: /javascript\s*:/gi, replacement: '[BLOCKED]' },
  { pattern: /on\w+\s*=/gi, replacement: 'data-blocked-' },
];

const SHELL_DANGEROUS_CHARS = /[;&|`$(){}[\]<>\\!]/g;
const PATH_DANGEROUS_PATTERNS = [
  /\.\./g,
  /^~\//,
  /^\//,
  /^[a-zA-Z]:\\/,
  /\0/g,
  /%2e%2e/gi,
  /%252e%252e/gi,
];

const DANGEROUS_ENV_KEYS = new Set([
  'PATH',
  'LD_LIBRARY_PATH',
  'LD_PRELOAD',
  'DYLD_LIBRARY_PATH',
  'DYLD_INSERT_LIBRARIES',
  'PYTHONPATH',
  'NODE_PATH',
  'RUBYLIB',
  'PERL5LIB',
  'CLASSPATH',
  'HOME',
  'USER',
  'SHELL',
  'TERM',
  'PWD',
  'OLDPWD',
  'IFS',
  'CDPATH',
  'GLOBIGNORE',
  'BASH_ENV',
  'ENV',
  'PROMPT_COMMAND',
]);

const DANGEROUS_ENV_VALUE_PATTERNS = [
  /[;&|`$(){}[\]<>]/g,
  /\.\./g,
  /\/etc\//g,
  /\/root\//g,
  /\/proc\//g,
  /\/sys\//g,
];

export class InputSanitizer {
  private options: SanitizerOptions;

  constructor(options: Partial<SanitizerOptions> = {}) {
    this.options = { ...DEFAULT_SANITIZER_OPTIONS, ...options };
  }

  sanitizeFileContent(content: string, fileName?: string): SanitizeResult {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let modified = false;
    let result = content;

    if (this.options.stripNullBytes) {
      const originalLength = result.length;
      result = result.replace(/\0/g, '');
      if (result.length !== originalLength) {
        modified = true;
        removedPatterns.push('null_bytes');
        warnings.push('Null bytes removed from content');
      }
    }

    if (this.options.normalizeLineEndings) {
      const normalized = result.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      if (normalized !== result) {
        result = normalized;
        modified = true;
      }
    }

    if (this.options.removeControlChars) {
      const cleaned = result.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
      if (cleaned !== result) {
        result = cleaned;
        modified = true;
        removedPatterns.push('control_chars');
        warnings.push('Control characters removed');
      }
    }

    const ext = fileName ? path.extname(fileName).toLowerCase() : '';
    const isExecutable = ['.js', '.ts', '.py', '.sh', '.bash', '.rb', '.pl'].includes(ext);

    if (isExecutable) {
      for (const { pattern, replacement } of DANGEROUS_FILE_PATTERNS) {
        const matches = result.match(pattern);
        if (matches) {
          result = result.replace(pattern, replacement);
          modified = true;
          removedPatterns.push(pattern.source);
          warnings.push(`Dangerous pattern neutralized: ${pattern.source}`);
        }
      }
    }

    if (this.options.maxLength && result.length > this.options.maxLength) {
      result = result.slice(0, this.options.maxLength);
      modified = true;
      warnings.push(`Content truncated to ${this.options.maxLength} characters`);
    }

    return {
      value: result,
      modified,
      removedPatterns,
      warnings,
    };
  }

  sanitizeCommandArg(arg: string): SanitizeResult {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let modified = false;
    let result = arg;

    result = result.replace(/\0/g, '');
    if (result !== arg) {
      modified = true;
      removedPatterns.push('null_bytes');
    }

    const dangerousMatches = result.match(SHELL_DANGEROUS_CHARS);
    if (dangerousMatches) {
      const escaped = result.replace(SHELL_DANGEROUS_CHARS, (char) => `\\${char}`);
      if (escaped !== result) {
        result = escaped;
        modified = true;
        removedPatterns.push('shell_metacharacters');
        warnings.push('Shell metacharacters escaped');
      }
    }

    if (result.startsWith('-')) {
      result = `./${result}`;
      modified = true;
      warnings.push('Argument starting with dash prefixed with ./ to prevent option injection');
    }

    const pathTraversal = result.match(/\.\.\//g);
    if (pathTraversal) {
      result = result.replace(/\.\.\//g, '');
      modified = true;
      removedPatterns.push('path_traversal');
      warnings.push('Path traversal sequences removed');
    }

    return {
      value: result,
      modified,
      removedPatterns,
      warnings,
    };
  }

  sanitizeCommand(command: string[]): SanitizeResult<string[]> {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let modified = false;

    const sanitizedArgs = command.map((arg, index) => {
      if (index === 0) {
        const cmdResult = this.sanitizeCommandName(arg);
        if (cmdResult.modified) {
          modified = true;
          removedPatterns.push(...cmdResult.removedPatterns);
          warnings.push(...cmdResult.warnings);
        }
        return cmdResult.value;
      }

      const argResult = this.sanitizeCommandArg(arg);
      if (argResult.modified) {
        modified = true;
        removedPatterns.push(...argResult.removedPatterns);
        warnings.push(...argResult.warnings);
      }
      return argResult.value;
    });

    return {
      value: sanitizedArgs,
      modified,
      removedPatterns,
      warnings,
    };
  }

  private sanitizeCommandName(command: string): SanitizeResult {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let result = command;
    let modified = false;

    result = result.replace(/\0/g, '');

    const blockedCommands = [
      'rm', 'rmdir', 'dd', 'mkfs', 'fdisk', 'mount', 'umount',
      'sudo', 'su', 'passwd', 'useradd', 'userdel', 'usermod',
      'groupadd', 'groupdel', 'groupmod', 'chown', 'chmod',
      'reboot', 'shutdown', 'halt', 'poweroff', 'init',
      'kill', 'killall', 'pkill', 'nohup',
      'nc', 'netcat', 'socat', 'telnet',
      'wget', 'curl', 'scp', 'sftp', 'rsync', 'ftp',
    ];

    const commandName = path.basename(result);
    if (blockedCommands.includes(commandName)) {
      warnings.push(`Blocked command: ${commandName}`);
      removedPatterns.push(`blocked_command:${commandName}`);
      return {
        value: 'echo',
        modified: true,
        removedPatterns,
        warnings,
      };
    }

    return {
      value: result,
      modified,
      removedPatterns,
      warnings,
    };
  }

  sanitizeEnvVar(key: string, value: string): SanitizeResult<{ key: string; value: string } | null> {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];

    if (DANGEROUS_ENV_KEYS.has(key.toUpperCase())) {
      warnings.push(`Blocked dangerous environment variable: ${key}`);
      removedPatterns.push(`blocked_env_key:${key}`);
      return {
        value: null,
        modified: true,
        removedPatterns,
        warnings,
      };
    }

    let sanitizedValue = value;
    let modified = false;

    sanitizedValue = sanitizedValue.replace(/\0/g, '');
    if (sanitizedValue !== value) {
      modified = true;
      removedPatterns.push('null_bytes');
    }

    for (const pattern of DANGEROUS_ENV_VALUE_PATTERNS) {
      if (pattern.test(sanitizedValue)) {
        sanitizedValue = sanitizedValue.replace(pattern, '');
        modified = true;
        removedPatterns.push(pattern.source);
        warnings.push(`Dangerous pattern removed from env value: ${pattern.source}`);
      }
    }

    if (sanitizedValue.length > 4096) {
      sanitizedValue = sanitizedValue.slice(0, 4096);
      modified = true;
      warnings.push('Environment variable value truncated to 4096 characters');
    }

    return {
      value: { key, value: sanitizedValue },
      modified,
      removedPatterns,
      warnings,
    };
  }

  sanitizeEnvVars(env: Record<string, string>): SanitizeResult<Record<string, string>> {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    const result: Record<string, string> = {};
    let modified = false;

    for (const [key, value] of Object.entries(env)) {
      const sanitized = this.sanitizeEnvVar(key, value);
      if (sanitized.modified) {
        modified = true;
        removedPatterns.push(...sanitized.removedPatterns);
        warnings.push(...sanitized.warnings);
      }
      if (sanitized.value) {
        result[sanitized.value.key] = sanitized.value.value;
      }
    }

    return {
      value: result,
      modified,
      removedPatterns,
      warnings,
    };
  }

  sanitizePath(inputPath: string, baseDir?: string): SanitizeResult {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let result = inputPath;
    let modified = false;

    result = result.replace(/\0/g, '');
    if (result !== inputPath) {
      modified = true;
      removedPatterns.push('null_bytes');
    }

    result = result.replace(/%2e%2e/gi, '').replace(/%252e%252e/gi, '');
    if (result !== inputPath) {
      modified = true;
      removedPatterns.push('url_encoded_traversal');
      warnings.push('URL-encoded path traversal sequences removed');
    }

    result = path.normalize(result);

    if (result.includes('..')) {
      result = result.split('/').filter((segment) => segment !== '..').join('/');
      modified = true;
      removedPatterns.push('path_traversal');
      warnings.push('Path traversal sequences removed');
    }

    if (result.startsWith('/') || /^[a-zA-Z]:/.test(result)) {
      result = result.replace(/^\/+/, '').replace(/^[a-zA-Z]:[\\/]?/, '');
      modified = true;
      removedPatterns.push('absolute_path');
      warnings.push('Absolute path converted to relative');
    }

    if (result.startsWith('~/')) {
      result = result.slice(2);
      modified = true;
      removedPatterns.push('home_expansion');
      warnings.push('Home directory expansion removed');
    }

    if (baseDir) {
      const resolvedPath = path.resolve(baseDir, result);
      const resolvedBase = path.resolve(baseDir);
      
      if (!resolvedPath.startsWith(resolvedBase + path.sep) && resolvedPath !== resolvedBase) {
        warnings.push('Path escapes base directory');
        return {
          value: '',
          modified: true,
          removedPatterns: [...removedPatterns, 'path_escape'],
          warnings,
        };
      }
    }

    const dangerousPaths = ['/etc/', '/root/', '/proc/', '/sys/', '/dev/', '/var/run/'];
    for (const dangerous of dangerousPaths) {
      if (result.includes(dangerous)) {
        modified = true;
        removedPatterns.push(`dangerous_path:${dangerous}`);
        warnings.push(`Dangerous path component removed: ${dangerous}`);
        result = result.replace(new RegExp(dangerous.replace(/\//g, '\\/'), 'g'), '');
      }
    }

    return {
      value: result,
      modified,
      removedPatterns,
      warnings,
    };
  }

  stripHtmlTags(input: string): SanitizeResult {
    const removedPatterns: string[] = [];
    const warnings: string[] = [];
    let modified = false;

    const stripped = input.replace(/<[^>]*>/g, '');
    if (stripped !== input) {
      modified = true;
      removedPatterns.push('html_tags');
      warnings.push('HTML tags stripped');
    }

    return {
      value: stripped,
      modified,
      removedPatterns,
      warnings,
    };
  }

  escapeForShell(input: string): string {
    return `'${input.replace(/'/g, "'\\''")}'`;
  }

  escapeForRegex(input: string): string {
    return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

export function createSanitizer(options?: Partial<SanitizerOptions>): InputSanitizer {
  return new InputSanitizer(options);
}

export function sanitizeFileContent(content: string, fileName?: string): SanitizeResult {
  const sanitizer = new InputSanitizer();
  return sanitizer.sanitizeFileContent(content, fileName);
}

export function sanitizePath(inputPath: string, baseDir?: string): SanitizeResult {
  const sanitizer = new InputSanitizer();
  return sanitizer.sanitizePath(inputPath, baseDir);
}

export function sanitizeCommand(command: string[]): SanitizeResult<string[]> {
  const sanitizer = new InputSanitizer();
  return sanitizer.sanitizeCommand(command);
}

export function sanitizeEnvVars(env: Record<string, string>): SanitizeResult<Record<string, string>> {
  const sanitizer = new InputSanitizer();
  return sanitizer.sanitizeEnvVars(env);
}
