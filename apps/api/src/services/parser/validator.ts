import type { ProjectFile } from '../../types/index.js';
import {
  type ValidationResult,
  type ValidationError,
  type ValidationWarning,
  type ValidationOptions,
  type ParsedFile,
  type SyntaxCheckResult,
  DEFAULT_VALIDATION_OPTIONS,
  CONFIG_FILES,
  ParserException,
} from './types.js';

export function validateProjectStructure(
  files: ProjectFile[],
  options: Partial<ValidationOptions> = {}
): ValidationResult {
  const opts = { ...DEFAULT_VALIDATION_OPTIONS, ...options };
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  const checkedRules: string[] = [];

  if (opts.maxFiles && files.length > opts.maxFiles) {
    errors.push({
      code: 'MAX_FILES_EXCEEDED',
      message: `Too many files: ${files.length} (max: ${opts.maxFiles})`,
      severity: 'error',
    });
  }
  checkedRules.push('max_files');

  let totalSize = 0;
  for (const file of files) {
    const fileSize = file.content.length;
    totalSize += fileSize;

    if (opts.maxFileSize && fileSize > opts.maxFileSize) {
      errors.push({
        code: 'FILE_TOO_LARGE',
        message: `File too large: ${file.path} (${fileSize} bytes, max: ${opts.maxFileSize})`,
        path: file.path,
        severity: 'error',
      });
    }
  }
  checkedRules.push('file_size');

  if (opts.maxTotalSize && totalSize > opts.maxTotalSize) {
    errors.push({
      code: 'TOTAL_SIZE_EXCEEDED',
      message: `Total size too large: ${totalSize} bytes (max: ${opts.maxTotalSize})`,
      severity: 'error',
    });
  }
  checkedRules.push('total_size');

  if (opts.validatePaths) {
    for (const file of files) {
      const pathErrors = validateFilePath(file.path);
      errors.push(...pathErrors);
    }
  }
  checkedRules.push('path_validation');

  if (opts.requiredFiles && opts.requiredFiles.length > 0) {
    const filePaths = new Set(files.map((f) => f.path));
    for (const required of opts.requiredFiles) {
      if (!filePaths.has(required)) {
        errors.push({
          code: 'MISSING_REQUIRED_FILE',
          message: `Missing required file: ${required}`,
          path: required,
          severity: 'error',
        });
      }
    }
  }
  checkedRules.push('required_files');

  if (opts.allowedExtensions && opts.allowedExtensions.length > 0) {
    for (const file of files) {
      const ext = getFileExtension(file.path);
      if (ext && !opts.allowedExtensions.includes(ext)) {
        warnings.push({
          code: 'UNEXPECTED_EXTENSION',
          message: `Unexpected file extension: ${file.path}`,
          path: file.path,
          severity: 'warning',
        });
      }
    }
  }
  checkedRules.push('allowed_extensions');

  if (opts.disallowedPatterns && opts.disallowedPatterns.length > 0) {
    for (const file of files) {
      for (const pattern of opts.disallowedPatterns) {
        if (pattern.test(file.content)) {
          warnings.push({
            code: 'DISALLOWED_PATTERN',
            message: `File contains disallowed pattern: ${file.path}`,
            path: file.path,
            severity: 'warning',
          });
          break;
        }
      }
    }
  }
  checkedRules.push('disallowed_patterns');

  if (opts.validateJson) {
    for (const file of files) {
      if (isJsonFile(file.path)) {
        const jsonResult = validateJsonSyntax(file.content, file.path);
        errors.push(...jsonResult.errors);
        warnings.push(...jsonResult.warnings);
      }
    }
  }
  checkedRules.push('json_validation');

  if (opts.checkSyntax) {
    for (const file of files) {
      const syntaxResult = checkBasicSyntax(file.content, file.language, file.path);
      errors.push(...syntaxResult.errors);
      warnings.push(...syntaxResult.warnings);
    }
  }
  checkedRules.push('syntax_check');

  const duplicatePaths = findDuplicatePaths(files);
  for (const path of duplicatePaths) {
    errors.push({
      code: 'DUPLICATE_PATH',
      message: `Duplicate file path: ${path}`,
      path,
      severity: 'error',
    });
  }
  checkedRules.push('duplicate_paths');

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    checkedRules,
  };
}

export function validateFilePath(path: string): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!path || path.trim().length === 0) {
    errors.push({
      code: 'EMPTY_PATH',
      message: 'File path cannot be empty',
      severity: 'error',
    });
    return errors;
  }

  if (path.length > 255) {
    errors.push({
      code: 'PATH_TOO_LONG',
      message: `Path too long: ${path.length} characters (max: 255)`,
      path,
      severity: 'error',
    });
  }

  if (path.includes('..')) {
    errors.push({
      code: 'PATH_TRAVERSAL',
      message: `Path traversal detected: ${path}`,
      path,
      severity: 'error',
    });
  }

  if (path.startsWith('/') || /^[a-zA-Z]:/.test(path)) {
    errors.push({
      code: 'ABSOLUTE_PATH',
      message: `Absolute paths not allowed: ${path}`,
      path,
      severity: 'error',
    });
  }

  const invalidChars = /[<>:"|?*\x00-\x1f]/;
  if (invalidChars.test(path)) {
    errors.push({
      code: 'INVALID_PATH_CHARS',
      message: `Path contains invalid characters: ${path}`,
      path,
      severity: 'error',
    });
  }

  if (path.includes('//') || path.includes('\\\\')) {
    errors.push({
      code: 'INVALID_PATH_FORMAT',
      message: `Invalid path format: ${path}`,
      path,
      severity: 'error',
    });
  }

  const segments = path.split('/');
  for (const segment of segments) {
    if (segment === '.' || segment === '..') {
      continue;
    }
    if (segment.length > 100) {
      errors.push({
        code: 'PATH_SEGMENT_TOO_LONG',
        message: `Path segment too long: ${segment}`,
        path,
        severity: 'error',
      });
    }
  }

  return errors;
}

export function validateJsonSyntax(
  content: string,
  path?: string
): { errors: ValidationError[]; warnings: ValidationWarning[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  try {
    JSON.parse(content);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON';
    const lineMatch = message.match(/at position (\d+)/);
    let line: number | undefined;

    if (lineMatch) {
      const position = parseInt(lineMatch[1], 10);
      line = content.slice(0, position).split('\n').length;
    }

    errors.push({
      code: 'INVALID_JSON',
      message: `JSON syntax error: ${message}`,
      path,
      line,
      severity: 'error',
    });
  }

  return { errors, warnings };
}

export function checkBasicSyntax(
  content: string,
  language: string,
  path?: string
): { errors: ValidationError[]; warnings: ValidationWarning[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  switch (language) {
    case 'javascript':
    case 'typescript':
      checkJavaScriptSyntax(content, path, errors, warnings);
      break;
    case 'python':
      checkPythonSyntax(content, path, errors, warnings);
      break;
    case 'json':
      const jsonResult = validateJsonSyntax(content, path);
      errors.push(...jsonResult.errors);
      warnings.push(...jsonResult.warnings);
      break;
    case 'yaml':
      checkYamlSyntax(content, path, errors, warnings);
      break;
    case 'html':
      checkHtmlSyntax(content, path, errors, warnings);
      break;
  }

  return { errors, warnings };
}

function checkJavaScriptSyntax(
  content: string,
  path: string | undefined,
  errors: ValidationError[],
  warnings: ValidationWarning[]
): void {
  const lines = content.split('\n');

  let braceCount = 0;
  let bracketCount = 0;
  let parenCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const inString = false;

    for (const char of line) {
      if (!inString) {
        switch (char) {
          case '{':
            braceCount++;
            break;
          case '}':
            braceCount--;
            break;
          case '[':
            bracketCount++;
            break;
          case ']':
            bracketCount--;
            break;
          case '(':
            parenCount++;
            break;
          case ')':
            parenCount--;
            break;
        }
      }
    }

    if (braceCount < 0 || bracketCount < 0 || parenCount < 0) {
      errors.push({
        code: 'UNMATCHED_BRACKET',
        message: `Unmatched closing bracket at line ${i + 1}`,
        path,
        line: i + 1,
        severity: 'error',
      });
      break;
    }
  }

  if (braceCount !== 0) {
    warnings.push({
      code: 'UNMATCHED_BRACES',
      message: `Unmatched braces: ${braceCount > 0 ? 'missing' : 'extra'} ${Math.abs(braceCount)} closing brace(s)`,
      path,
      severity: 'warning',
    });
  }

  if (bracketCount !== 0) {
    warnings.push({
      code: 'UNMATCHED_BRACKETS',
      message: `Unmatched brackets: ${bracketCount > 0 ? 'missing' : 'extra'} ${Math.abs(bracketCount)} closing bracket(s)`,
      path,
      severity: 'warning',
    });
  }

  if (parenCount !== 0) {
    warnings.push({
      code: 'UNMATCHED_PARENS',
      message: `Unmatched parentheses: ${parenCount > 0 ? 'missing' : 'extra'} ${Math.abs(parenCount)} closing paren(s)`,
      path,
      severity: 'warning',
    });
  }
}

function checkPythonSyntax(
  content: string,
  path: string | undefined,
  errors: ValidationError[],
  warnings: ValidationWarning[]
): void {
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trimEnd();

    if (/^\s+/.test(line) && line.includes('\t') && line.includes(' ')) {
      if (line.match(/^\t+ /) || line.match(/^ +\t/)) {
        warnings.push({
          code: 'MIXED_INDENTATION',
          message: `Mixed tabs and spaces at line ${i + 1}`,
          path,
          severity: 'warning',
        });
      }
    }

    const colonPatterns = [
      /^(def|class|if|elif|else|for|while|try|except|finally|with|async\s+def|async\s+for|async\s+with)\b/,
    ];

    for (const pattern of colonPatterns) {
      if (pattern.test(trimmed) && !trimmed.endsWith(':') && !trimmed.includes(':')) {
        warnings.push({
          code: 'MISSING_COLON',
          message: `Possibly missing colon at line ${i + 1}`,
          path,
          severity: 'warning',
        });
      }
    }
  }
}

function checkYamlSyntax(
  content: string,
  path: string | undefined,
  errors: ValidationError[],
  warnings: ValidationWarning[]
): void {
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.includes('\t') && line.trimStart() !== line) {
      errors.push({
        code: 'YAML_TAB_INDENT',
        message: `YAML files cannot use tabs for indentation at line ${i + 1}`,
        path,
        line: i + 1,
        severity: 'error',
      });
    }

    if (line.includes(': ') && line.trim().endsWith(':')) {
      warnings.push({
        code: 'YAML_TRAILING_COLON',
        message: `Possibly incorrect YAML syntax at line ${i + 1}`,
        path,
        severity: 'warning',
      });
    }
  }
}

function checkHtmlSyntax(
  content: string,
  path: string | undefined,
  errors: ValidationError[],
  warnings: ValidationWarning[]
): void {
  const voidElements = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ]);

  const openTagRegex = /<([a-zA-Z][a-zA-Z0-9-]*)[^>]*(?<!\/)\s*>/gi;
  const closeTagRegex = /<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>/gi;

  const openTags: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = openTagRegex.exec(content)) !== null) {
    const tagName = match[1].toLowerCase();
    if (!voidElements.has(tagName)) {
      openTags.push(tagName);
    }
  }

  while ((match = closeTagRegex.exec(content)) !== null) {
    const tagName = match[1].toLowerCase();
    const lastOpen = openTags.pop();
    if (lastOpen !== tagName) {
      if (lastOpen) {
        openTags.push(lastOpen);
      }
    }
  }

  if (openTags.length > 0) {
    warnings.push({
      code: 'UNCLOSED_HTML_TAGS',
      message: `Possibly unclosed HTML tags: ${openTags.join(', ')}`,
      path,
      severity: 'warning',
    });
  }
}

function findDuplicatePaths(files: ProjectFile[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const file of files) {
    const normalizedPath = file.path.toLowerCase();
    if (seen.has(normalizedPath)) {
      duplicates.add(file.path);
    }
    seen.add(normalizedPath);
  }

  return Array.from(duplicates);
}

function isJsonFile(path: string): boolean {
  return path.endsWith('.json');
}

function getFileExtension(path: string): string | null {
  const match = path.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : null;
}

export function validateParsedFiles(files: ParsedFile[]): ValidationResult {
  const projectFiles: ProjectFile[] = files.map((f) => ({
    path: f.path,
    content: f.content,
    language: f.language,
  }));

  return validateProjectStructure(projectFiles);
}

export function isConfigFile(path: string): boolean {
  const fileName = path.split('/').pop() || path;
  return CONFIG_FILES.has(fileName);
}

export function validateContentLength(content: string, maxLength: number): boolean {
  return content.length <= maxLength;
}

export function checkRequiredFiles(
  files: ProjectFile[],
  required: string[]
): { missing: string[]; found: string[] } {
  const filePaths = new Set(files.map((f) => f.path));
  const missing: string[] = [];
  const found: string[] = [];

  for (const req of required) {
    if (filePaths.has(req)) {
      found.push(req);
    } else {
      missing.push(req);
    }
  }

  return { missing, found };
}
