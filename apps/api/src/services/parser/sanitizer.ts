import {
  type SanitizationResult,
  type SanitizationOptions,
  DEFAULT_SANITIZATION_OPTIONS,
  HARMFUL_PATTERNS,
} from './types.js';

export function sanitizeCode(
  code: string,
  language: string,
  options: Partial<SanitizationOptions> = {}
): string {
  const result = sanitizeCodeWithDetails(code, language, options);
  return result.sanitized;
}

export function sanitizeCodeWithDetails(
  code: string,
  language: string,
  options: Partial<SanitizationOptions> = {}
): SanitizationResult {
  const opts = { ...DEFAULT_SANITIZATION_OPTIONS, ...options };
  let sanitized = code;
  let modified = false;
  const removedPatterns: string[] = [];
  const warnings: string[] = [];

  if (opts.normalizeLineEndings) {
    const normalized = normalizeLineEndings(sanitized);
    if (normalized !== sanitized) {
      sanitized = normalized;
      modified = true;
    }
  }

  if (opts.removeHarmfulPatterns) {
    const result = removeHarmfulPatterns(sanitized, language);
    if (result.modified) {
      sanitized = result.code;
      modified = true;
      removedPatterns.push(...result.removedPatterns);
      warnings.push(...result.warnings);
    }
  }

  if (opts.escapeHtml && shouldEscapeHtml(language)) {
    const escaped = escapeHtmlContent(sanitized);
    if (escaped !== sanitized) {
      sanitized = escaped;
      modified = true;
    }
  }

  if (opts.trimWhitespace) {
    const trimmed = trimWhitespace(sanitized, opts.preserveIndentation ?? true);
    if (trimmed !== sanitized) {
      sanitized = trimmed;
      modified = true;
    }
  }

  if (opts.maxLineLength) {
    const truncated = truncateLongLines(sanitized, opts.maxLineLength);
    if (truncated.modified) {
      sanitized = truncated.code;
      modified = true;
      warnings.push(`Truncated ${truncated.linesAffected} lines exceeding ${opts.maxLineLength} characters`);
    }
  }

  return {
    sanitized,
    modified,
    removedPatterns,
    warnings,
  };
}

export function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function removeHarmfulPatterns(
  code: string,
  language: string
): { code: string; modified: boolean; removedPatterns: string[]; warnings: string[] } {
  let result = code;
  let modified = false;
  const removedPatterns: string[] = [];
  const warnings: string[] = [];

  const skipLanguages = ['markdown', 'text', 'plaintext', 'md'];
  if (skipLanguages.includes(language.toLowerCase())) {
    return { code: result, modified, removedPatterns, warnings };
  }

  for (const pattern of HARMFUL_PATTERNS) {
    const matches = result.match(pattern);
    if (matches) {
      warnings.push(`Potentially harmful pattern detected: ${pattern.source}`);

      if (isCriticalPattern(pattern)) {
        const original = result;
        result = result.replace(pattern, (match) => {
          removedPatterns.push(match);
          return `/* [REMOVED: potentially harmful code] */`;
        });
        if (result !== original) {
          modified = true;
        }
      }
    }
  }

  return { code: result, modified, removedPatterns, warnings };
}

function isCriticalPattern(pattern: RegExp): boolean {
  const criticalPatterns = [
    /rm\s+-rf\s+\//gi,
    /sudo\s+/gi,
    /chmod\s+777/gi,
    /curl\s+.*\|\s*sh/gi,
    /wget\s+.*\|\s*sh/gi,
  ];

  return criticalPatterns.some((p) => p.source === pattern.source);
}

function shouldEscapeHtml(language: string): boolean {
  const htmlLikeLanguages = ['html', 'htm', 'xml', 'svg', 'jsx', 'tsx'];
  return !htmlLikeLanguages.includes(language.toLowerCase());
}

export function escapeHtmlContent(content: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
  };

  return content.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

export function unescapeHtmlContent(content: string): string {
  const htmlEntities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#x27;': "'",
    '&#39;': "'",
  };

  return content.replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (entity) => htmlEntities[entity] || entity);
}

function trimWhitespace(content: string, preserveIndentation: boolean): string {
  const lines = content.split('\n');

  const trimmedLines = lines.map((line) => {
    if (preserveIndentation) {
      return line.trimEnd();
    }
    return line.trim();
  });

  let result = trimmedLines.join('\n');

  result = result.replace(/\n{3,}/g, '\n\n');

  result = result.trim();

  if (content.endsWith('\n')) {
    result += '\n';
  }

  return result;
}

function truncateLongLines(
  content: string,
  maxLength: number
): { code: string; modified: boolean; linesAffected: number } {
  const lines = content.split('\n');
  let modified = false;
  let linesAffected = 0;

  const truncatedLines = lines.map((line) => {
    if (line.length > maxLength) {
      modified = true;
      linesAffected++;
      return line.slice(0, maxLength) + '... [truncated]';
    }
    return line;
  });

  return {
    code: truncatedLines.join('\n'),
    modified,
    linesAffected,
  };
}

export function sanitizeFilePath(path: string): string {
  let sanitized = path
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .replace(/\.\./g, '')
    .trim();

  if (sanitized.startsWith('./')) {
    sanitized = sanitized.slice(2);
  }

  sanitized = sanitized.replace(/[<>:"|?*\x00-\x1f]/g, '_');

  const segments = sanitized.split('/');
  const cleanedSegments = segments
    .filter((s) => s !== '.' && s !== '..' && s.length > 0)
    .map((s) => (s.length > 100 ? s.slice(0, 100) : s));

  return cleanedSegments.join('/');
}

export function sanitizeJsonContent(content: string): string {
  try {
    const parsed = JSON.parse(content);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return content;
  }
}

export function removeNullBytes(content: string): string {
  return content.replace(/\x00/g, '');
}

export function normalizeIndentation(content: string, targetIndent: 'spaces' | 'tabs' = 'spaces', indentSize: number = 2): string {
  const lines = content.split('\n');

  const tabPattern = /^\t+/;
  const spacePattern = /^ +/;

  let useTabs = false;
  let detectedSpaceIndent = 2;

  for (const line of lines) {
    if (tabPattern.test(line)) {
      useTabs = true;
      break;
    }
    const spaceMatch = line.match(spacePattern);
    if (spaceMatch && spaceMatch[0].length > 0) {
      const spaces = spaceMatch[0].length;
      if (spaces === 2 || spaces === 4) {
        detectedSpaceIndent = spaces;
        break;
      }
    }
  }

  if ((useTabs && targetIndent === 'tabs') || (!useTabs && targetIndent === 'spaces')) {
    return content;
  }

  const convertedLines = lines.map((line) => {
    if (useTabs && targetIndent === 'spaces') {
      const match = line.match(tabPattern);
      if (match) {
        const indent = ' '.repeat(match[0].length * indentSize);
        return indent + line.slice(match[0].length);
      }
    } else if (!useTabs && targetIndent === 'tabs') {
      const match = line.match(spacePattern);
      if (match) {
        const tabCount = Math.floor(match[0].length / detectedSpaceIndent);
        const remainingSpaces = match[0].length % detectedSpaceIndent;
        const indent = '\t'.repeat(tabCount) + ' '.repeat(remainingSpaces);
        return indent + line.slice(match[0].length);
      }
    }
    return line;
  });

  return convertedLines.join('\n');
}

export function stripAnsiCodes(content: string): string {
  return content.replace(/\x1b\[[0-9;]*m/g, '');
}

export function sanitizeForStorage(content: string): string {
  let result = content;

  result = removeNullBytes(result);
  result = normalizeLineEndings(result);
  result = stripAnsiCodes(result);

  return result;
}

export function sanitizeMultipleFiles(
  files: Array<{ path: string; content: string; language: string }>,
  options: Partial<SanitizationOptions> = {}
): Array<{ path: string; content: string; language: string; sanitizationResult: SanitizationResult }> {
  return files.map((file) => {
    const sanitizedPath = sanitizeFilePath(file.path);
    const sanitizationResult = sanitizeCodeWithDetails(file.content, file.language, options);

    return {
      path: sanitizedPath,
      content: sanitizationResult.sanitized,
      language: file.language,
      sanitizationResult,
    };
  });
}
