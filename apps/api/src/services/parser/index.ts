import type { ProjectFile } from '../../types/index.js';
import {
  type ParsedResponse,
  type ParsedFile,
  type ParseMetadata,
  type ValidationOptions,
  type SanitizationOptions,
  type ParserError,
  DEFAULT_VALIDATION_OPTIONS,
  DEFAULT_SANITIZATION_OPTIONS,
  CONFIG_FILES,
} from './types.js';
import {
  extractFilesWithDetails,
  detectResponseFormat,
  extractFiles,
  parseJsonResponse,
  extractCodeBlocksOnly,
  hasValidFileStructure,
} from './extractor.js';
import {
  validateProjectStructure,
  validateFilePath,
  validateJsonSyntax,
  checkBasicSyntax,
  isConfigFile,
  checkRequiredFiles,
} from './validator.js';
import {
  sanitizeCode,
  sanitizeCodeWithDetails,
  sanitizeFilePath,
  normalizeLineEndings,
  sanitizeForStorage,
  sanitizeMultipleFiles,
  escapeHtmlContent,
  unescapeHtmlContent,
} from './sanitizer.js';

export function parseResponse(
  rawResponse: string,
  options: {
    validation?: Partial<ValidationOptions>;
    sanitization?: Partial<SanitizationOptions>;
  } = {}
): ParsedResponse {
  const startTime = Date.now();
  const errors: ParserError[] = [];
  const warnings: string[] = [];

  const extractionResult = extractFilesWithDetails(rawResponse);

  errors.push(...extractionResult.errors);

  if (extractionResult.files.length === 0) {
    return createEmptyResponse(rawResponse, extractionResult.format, errors, startTime);
  }

  const validationOpts = { ...DEFAULT_VALIDATION_OPTIONS, ...options.validation };
  const sanitizationOpts = { ...DEFAULT_SANITIZATION_OPTIONS, ...options.sanitization };

  const parsedFiles: ParsedFile[] = [];
  const languages = new Set<string>();
  let totalSize = 0;
  let hasConfigFiles = false;

  for (const extractedFile of extractionResult.files) {
    const sanitized = sanitizeCodeWithDetails(
      extractedFile.content,
      extractedFile.language,
      sanitizationOpts
    );

    warnings.push(...sanitized.warnings);

    const pathErrors = validateFilePath(extractedFile.path);
    const fileErrors: ParserError[] = pathErrors.map((e) => ({
      code: e.code as ParserError['code'],
      message: e.message,
      path: e.path,
    }));

    const isConfig = isConfigFile(extractedFile.path);
    if (isConfig) {
      hasConfigFiles = true;
    }

    const fileSize = sanitized.sanitized.length;
    totalSize += fileSize;
    languages.add(extractedFile.language);

    parsedFiles.push({
      path: sanitizeFilePath(extractedFile.path),
      content: sanitized.sanitized,
      language: extractedFile.language,
      size: fileSize,
      detectedLanguage: extractedFile.language,
      isConfig,
      isValid: fileErrors.length === 0,
      errors: fileErrors,
      warnings: sanitized.warnings,
    });
  }

  const validationResult = validateProjectStructure(
    parsedFiles.map((f) => ({ path: f.path, content: f.content, language: f.language })),
    validationOpts
  );

  for (const validationError of validationResult.errors) {
    errors.push({
      code: validationError.code as ParserError['code'],
      message: validationError.message,
      path: validationError.path,
    });
  }

  warnings.push(...validationResult.warnings.map((w) => w.message));

  const metadata: ParseMetadata = {
    parsedAt: new Date().toISOString(),
    formatDetected: extractionResult.format,
    totalFiles: parsedFiles.length,
    totalSize,
    languages: Array.from(languages),
    hasConfigFiles,
    parsingDurationMs: Date.now() - startTime,
  };

  return {
    success: errors.length === 0,
    format: extractionResult.format,
    files: parsedFiles,
    rawResponse,
    errors,
    warnings,
    metadata,
  };
}

function createEmptyResponse(
  rawResponse: string,
  format: ParsedResponse['format'],
  errors: ParserError[],
  startTime: number
): ParsedResponse {
  return {
    success: false,
    format,
    files: [],
    rawResponse,
    errors,
    warnings: [],
    metadata: {
      parsedAt: new Date().toISOString(),
      formatDetected: format,
      totalFiles: 0,
      totalSize: 0,
      languages: [],
      hasConfigFiles: false,
      parsingDurationMs: Date.now() - startTime,
    },
  };
}

export function parseResponseQuick(rawResponse: string): ProjectFile[] {
  return extractFiles(rawResponse);
}

export function validateAndSanitize(
  files: ProjectFile[],
  options: {
    validation?: Partial<ValidationOptions>;
    sanitization?: Partial<SanitizationOptions>;
  } = {}
): {
  files: ProjectFile[];
  validation: ReturnType<typeof validateProjectStructure>;
  sanitizedCount: number;
} {
  const validationOpts = { ...DEFAULT_VALIDATION_OPTIONS, ...options.validation };
  const sanitizationOpts = { ...DEFAULT_SANITIZATION_OPTIONS, ...options.sanitization };

  const sanitizedFiles = sanitizeMultipleFiles(
    files.map((f) => ({
      path: f.path,
      content: f.content,
      language: f.language,
    })),
    sanitizationOpts
  );

  const processedFiles: ProjectFile[] = sanitizedFiles.map((f) => ({
    path: f.path,
    content: f.content,
    language: f.language,
  }));

  const validation = validateProjectStructure(processedFiles, validationOpts);

  const sanitizedCount = sanitizedFiles.filter((f) => f.sanitizationResult.modified).length;

  return {
    files: processedFiles,
    validation,
    sanitizedCount,
  };
}

export {
  extractFiles,
  extractFilesWithDetails,
  detectResponseFormat,
  parseJsonResponse,
  extractCodeBlocksOnly,
  hasValidFileStructure,
} from './extractor.js';

export {
  validateProjectStructure,
  validateFilePath,
  validateJsonSyntax,
  checkBasicSyntax,
  isConfigFile,
  checkRequiredFiles,
} from './validator.js';

export {
  sanitizeCode,
  sanitizeCodeWithDetails,
  sanitizeFilePath,
  normalizeLineEndings,
  sanitizeForStorage,
  sanitizeMultipleFiles,
  escapeHtmlContent,
  unescapeHtmlContent,
} from './sanitizer.js';

export type {
  ResponseFormat,
  ParserErrorCode,
  ParserError,
  ParsedFile,
  ParsedResponse,
  ParseMetadata,
  ExtractionResult,
  ExtractedFile,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ValidationOptions,
  SanitizationResult,
  SanitizationOptions,
  LanguageSyntaxCheck,
  SyntaxCheckResult,
  JsonFileStructure,
  JsonFileEntry,
  CodeBlockMatch,
  FileMarkerMatch,
} from './types.js';

export {
  DEFAULT_VALIDATION_OPTIONS,
  DEFAULT_SANITIZATION_OPTIONS,
  LANGUAGE_EXTENSIONS,
  CONFIG_FILES,
  HARMFUL_PATTERNS,
  ParserException,
} from './types.js';
