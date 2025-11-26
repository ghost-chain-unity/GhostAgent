import type { ProjectFile } from '../../types/index.js';

export type ResponseFormat = 'json' | 'markdown' | 'mixed' | 'unknown';

export type ParserErrorCode =
  | 'PARSE_ERROR'
  | 'INVALID_JSON'
  | 'INVALID_FORMAT'
  | 'NO_FILES_FOUND'
  | 'EXTRACTION_ERROR'
  | 'VALIDATION_ERROR'
  | 'SANITIZATION_ERROR'
  | 'PATH_TRAVERSAL'
  | 'CONTENT_TOO_LARGE'
  | 'INVALID_PATH'
  | 'MISSING_REQUIRED_FILE';

export interface ParserError {
  code: ParserErrorCode;
  message: string;
  path?: string;
  details?: Record<string, unknown>;
}

export interface ParsedFile extends ProjectFile {
  size: number;
  detectedLanguage: string;
  isConfig: boolean;
  isValid: boolean;
  errors: ParserError[];
  warnings: string[];
}

export interface ParsedResponse {
  success: boolean;
  format: ResponseFormat;
  files: ParsedFile[];
  rawResponse: string;
  errors: ParserError[];
  warnings: string[];
  metadata: ParseMetadata;
}

export interface ParseMetadata {
  parsedAt: string;
  formatDetected: ResponseFormat;
  totalFiles: number;
  totalSize: number;
  languages: string[];
  hasConfigFiles: boolean;
  parsingDurationMs: number;
}

export interface ExtractionResult {
  success: boolean;
  files: ExtractedFile[];
  format: ResponseFormat;
  errors: ParserError[];
}

export interface ExtractedFile {
  path: string;
  content: string;
  language: string;
  startIndex: number;
  endIndex: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  checkedRules: string[];
}

export interface ValidationError {
  code: string;
  message: string;
  path?: string;
  line?: number;
  column?: number;
  severity: 'error';
}

export interface ValidationWarning {
  code: string;
  message: string;
  path?: string;
  severity: 'warning';
}

export interface ValidationOptions {
  maxFileSize?: number;
  maxTotalSize?: number;
  maxFiles?: number;
  requiredFiles?: string[];
  allowedExtensions?: string[];
  disallowedPatterns?: RegExp[];
  validateJson?: boolean;
  validatePaths?: boolean;
  checkSyntax?: boolean;
}

export interface SanitizationResult {
  sanitized: string;
  modified: boolean;
  removedPatterns: string[];
  warnings: string[];
}

export interface SanitizationOptions {
  removeHarmfulPatterns?: boolean;
  escapeHtml?: boolean;
  normalizeLineEndings?: boolean;
  trimWhitespace?: boolean;
  maxLineLength?: number;
  preserveIndentation?: boolean;
}

export interface LanguageSyntaxCheck {
  language: string;
  check: (content: string) => SyntaxCheckResult;
}

export interface SyntaxCheckResult {
  valid: boolean;
  errors: SyntaxError[];
}

export interface SyntaxError {
  line: number;
  column?: number;
  message: string;
}

export interface JsonFileStructure {
  files: JsonFileEntry[];
}

export interface JsonFileEntry {
  path: string;
  content: string;
  language?: string;
}

export interface CodeBlockMatch {
  fullMatch: string;
  language: string;
  content: string;
  startIndex: number;
  endIndex: number;
}

export interface FileMarkerMatch {
  path: string;
  startIndex: number;
}

export const DEFAULT_VALIDATION_OPTIONS: ValidationOptions = {
  maxFileSize: 1024 * 1024,
  maxTotalSize: 10 * 1024 * 1024,
  maxFiles: 100,
  requiredFiles: [],
  allowedExtensions: [],
  disallowedPatterns: [],
  validateJson: true,
  validatePaths: true,
  checkSyntax: true,
};

export const DEFAULT_SANITIZATION_OPTIONS: SanitizationOptions = {
  removeHarmfulPatterns: true,
  escapeHtml: false,
  normalizeLineEndings: true,
  trimWhitespace: true,
  maxLineLength: 10000,
  preserveIndentation: true,
};

export const LANGUAGE_EXTENSIONS: Record<string, string[]> = {
  javascript: ['js', 'mjs', 'cjs'],
  typescript: ['ts', 'mts', 'cts'],
  python: ['py', 'pyw'],
  go: ['go'],
  rust: ['rs'],
  java: ['java'],
  cpp: ['cpp', 'cc', 'cxx', 'c++', 'hpp', 'h'],
  c: ['c', 'h'],
  json: ['json'],
  yaml: ['yaml', 'yml'],
  toml: ['toml'],
  markdown: ['md', 'markdown'],
  html: ['html', 'htm'],
  css: ['css'],
  scss: ['scss', 'sass'],
  sql: ['sql'],
  shell: ['sh', 'bash', 'zsh'],
  dockerfile: ['dockerfile'],
  xml: ['xml'],
};

export const CONFIG_FILES = new Set([
  'package.json',
  'tsconfig.json',
  'jsconfig.json',
  'pyproject.toml',
  'requirements.txt',
  'Cargo.toml',
  'go.mod',
  'go.sum',
  '.eslintrc',
  '.eslintrc.json',
  '.prettierrc',
  '.prettierrc.json',
  'docker-compose.yml',
  'docker-compose.yaml',
  'Dockerfile',
  '.gitignore',
  '.env.example',
  'Makefile',
  'README.md',
]);

export const HARMFUL_PATTERNS = [
  /eval\s*\(/gi,
  /new\s+Function\s*\(/gi,
  /document\.write\s*\(/gi,
  /innerHTML\s*=/gi,
  /outerHTML\s*=/gi,
  /__proto__/gi,
  /constructor\s*\[\s*['"]prototype['"]\s*\]/gi,
  /process\.exit\s*\(/gi,
  /child_process/gi,
  /require\s*\(\s*['"]fs['"]\s*\)/gi,
  /import\s+.*from\s+['"]fs['"]/gi,
  /rm\s+-rf\s+\//gi,
  /sudo\s+/gi,
  /chmod\s+777/gi,
  /curl\s+.*\|\s*sh/gi,
  /wget\s+.*\|\s*sh/gi,
];

export class ParserException extends Error {
  readonly code: ParserErrorCode;
  readonly path?: string;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: ParserErrorCode,
    path?: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ParserException';
    this.code = code;
    this.path = path;
    this.details = details;
  }

  static parseError(message: string, details?: Record<string, unknown>): ParserException {
    return new ParserException(message, 'PARSE_ERROR', undefined, details);
  }

  static invalidJson(message: string, path?: string): ParserException {
    return new ParserException(message, 'INVALID_JSON', path);
  }

  static noFilesFound(): ParserException {
    return new ParserException('No files found in response', 'NO_FILES_FOUND');
  }

  static pathTraversal(path: string): ParserException {
    return new ParserException(
      `Path traversal detected: ${path}`,
      'PATH_TRAVERSAL',
      path
    );
  }

  static contentTooLarge(path: string, size: number, maxSize: number): ParserException {
    return new ParserException(
      `File content too large: ${path} (${size} bytes, max: ${maxSize})`,
      'CONTENT_TOO_LARGE',
      path,
      { size, maxSize }
    );
  }

  static invalidPath(path: string, reason: string): ParserException {
    return new ParserException(
      `Invalid path: ${path} - ${reason}`,
      'INVALID_PATH',
      path
    );
  }

  static missingRequiredFile(path: string): ParserException {
    return new ParserException(
      `Missing required file: ${path}`,
      'MISSING_REQUIRED_FILE',
      path
    );
  }
}
