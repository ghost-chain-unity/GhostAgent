import type { ProjectFile } from '../../types/index.js';
import {
  type ResponseFormat,
  type ExtractionResult,
  type ExtractedFile,
  type CodeBlockMatch,
  type FileMarkerMatch,
  type JsonFileStructure,
  type ParserError,
  LANGUAGE_EXTENSIONS,
  ParserException,
} from './types.js';

const CODE_BLOCK_REGEX = /```(\w+)?\n([\s\S]*?)```/g;
const JSON_STRUCTURE_REGEX = /\{[\s\S]*"files"\s*:\s*\[[\s\S]*\][\s\S]*\}/;
const FILE_MARKER_REGEX = /^#{1,4}\s+([^\n]+\.[a-zA-Z0-9]+)\s*$/gm;
const FILE_PATH_IN_COMMENT_REGEX = /^(?:\/\/|#|\/\*|\*|<!--)\s*(?:file:|filename:|path:)?\s*([^\s*\/]+\.[a-zA-Z0-9]+)/im;

export function detectResponseFormat(content: string): ResponseFormat {
  const trimmed = content.trim();

  if (trimmed.startsWith('{') && JSON_STRUCTURE_REGEX.test(trimmed)) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed.files)) {
        return 'json';
      }
    } catch {
      const jsonMatch = content.match(JSON_STRUCTURE_REGEX);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.files)) {
            return 'mixed';
          }
        } catch {
        }
      }
    }
  }

  if (JSON_STRUCTURE_REGEX.test(content)) {
    return 'mixed';
  }

  if (FILE_MARKER_REGEX.test(content) || CODE_BLOCK_REGEX.test(content)) {
    return 'markdown';
  }

  return 'unknown';
}

export function extractFiles(content: string): ProjectFile[] {
  const result = extractFilesWithDetails(content);
  return result.files.map((f) => ({
    path: f.path,
    content: f.content,
    language: f.language,
  }));
}

export function extractFilesWithDetails(content: string): ExtractionResult {
  const format = detectResponseFormat(content);
  const errors: ParserError[] = [];
  let files: ExtractedFile[] = [];

  try {
    switch (format) {
      case 'json':
        files = extractFromJson(content);
        break;
      case 'markdown':
        files = extractFromMarkdown(content);
        break;
      case 'mixed':
        files = extractFromMixed(content);
        break;
      default:
        files = attemptFallbackExtraction(content);
    }

    if (files.length === 0) {
      errors.push({
        code: 'NO_FILES_FOUND',
        message: 'No files could be extracted from the response',
      });
    }
  } catch (error) {
    errors.push({
      code: 'EXTRACTION_ERROR',
      message: error instanceof Error ? error.message : 'Unknown extraction error',
    });
  }

  return {
    success: files.length > 0 && errors.length === 0,
    files,
    format,
    errors,
  };
}

function extractFromJson(content: string): ExtractedFile[] {
  const trimmed = content.trim();
  let jsonContent: JsonFileStructure;

  try {
    jsonContent = JSON.parse(trimmed);
  } catch {
    const match = content.match(JSON_STRUCTURE_REGEX);
    if (!match) {
      throw ParserException.invalidJson('Could not parse JSON structure');
    }
    try {
      jsonContent = JSON.parse(match[0]);
    } catch (e) {
      throw ParserException.invalidJson('Invalid JSON in matched structure');
    }
  }

  if (!jsonContent.files || !Array.isArray(jsonContent.files)) {
    throw ParserException.parseError('JSON structure missing "files" array');
  }

  return jsonContent.files.map((file, index) => {
    if (!file.path || typeof file.path !== 'string') {
      throw ParserException.parseError(`File at index ${index} missing valid "path"`);
    }
    if (typeof file.content !== 'string') {
      throw ParserException.parseError(`File "${file.path}" missing valid "content"`);
    }

    const language = file.language || detectLanguageFromPath(file.path);

    return {
      path: normalizePath(file.path),
      content: file.content,
      language,
      startIndex: 0,
      endIndex: content.length,
    };
  });
}

function extractFromMarkdown(content: string): ExtractedFile[] {
  const files: ExtractedFile[] = [];
  const fileMarkers = findFileMarkers(content);
  const codeBlocks = findCodeBlocks(content);

  if (fileMarkers.length > 0) {
    for (let i = 0; i < fileMarkers.length; i++) {
      const marker = fileMarkers[i];
      const nextMarker = fileMarkers[i + 1];
      const sectionEnd = nextMarker ? nextMarker.startIndex : content.length;
      const sectionContent = content.slice(marker.startIndex, sectionEnd);

      const blocksInSection = codeBlocks.filter(
        (block) => block.startIndex >= marker.startIndex && block.endIndex <= sectionEnd
      );

      if (blocksInSection.length > 0) {
        const block = blocksInSection[0];
        files.push({
          path: normalizePath(marker.path),
          content: block.content.trim(),
          language: block.language || detectLanguageFromPath(marker.path),
          startIndex: block.startIndex,
          endIndex: block.endIndex,
        });
      }
    }
  } else {
    for (const block of codeBlocks) {
      const path = extractPathFromCodeBlock(block, content);
      if (path) {
        files.push({
          path: normalizePath(path),
          content: block.content.trim(),
          language: block.language || detectLanguageFromPath(path),
          startIndex: block.startIndex,
          endIndex: block.endIndex,
        });
      }
    }
  }

  return deduplicateFiles(files);
}

function extractFromMixed(content: string): ExtractedFile[] {
  const jsonMatch = content.match(JSON_STRUCTURE_REGEX);

  if (jsonMatch) {
    try {
      const jsonFiles = extractFromJson(jsonMatch[0]);
      if (jsonFiles.length > 0) {
        return jsonFiles;
      }
    } catch {
    }
  }

  return extractFromMarkdown(content);
}

function attemptFallbackExtraction(content: string): ExtractedFile[] {
  const codeBlocks = findCodeBlocks(content);

  const files: ExtractedFile[] = [];

  for (const block of codeBlocks) {
    if (block.content.trim().length > 0) {
      const lines = block.content.split('\n');
      const firstLine = lines[0]?.trim() || '';

      const pathMatch = firstLine.match(FILE_PATH_IN_COMMENT_REGEX);
      const path = pathMatch
        ? pathMatch[1]
        : generateFileName(block.language, files.length);

      files.push({
        path: normalizePath(path),
        content: block.content.trim(),
        language: block.language || 'text',
        startIndex: block.startIndex,
        endIndex: block.endIndex,
      });
    }
  }

  return files;
}

function findCodeBlocks(content: string): CodeBlockMatch[] {
  const blocks: CodeBlockMatch[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(CODE_BLOCK_REGEX.source, 'g');

  while ((match = regex.exec(content)) !== null) {
    blocks.push({
      fullMatch: match[0],
      language: normalizeLanguage(match[1] || ''),
      content: match[2],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }

  return blocks;
}

function findFileMarkers(content: string): FileMarkerMatch[] {
  const markers: FileMarkerMatch[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(FILE_MARKER_REGEX.source, 'gm');

  while ((match = regex.exec(content)) !== null) {
    const path = match[1].trim();
    if (isValidFilePath(path)) {
      markers.push({
        path,
        startIndex: match.index,
      });
    }
  }

  return markers;
}

function extractPathFromCodeBlock(block: CodeBlockMatch, content: string): string | null {
  const beforeBlock = content.slice(Math.max(0, block.startIndex - 200), block.startIndex);
  const lines = beforeBlock.split('\n').reverse();

  for (const line of lines.slice(0, 5)) {
    const trimmed = line.trim();

    const headerMatch = trimmed.match(/^#{1,4}\s+(.+\.[a-zA-Z0-9]+)$/);
    if (headerMatch) {
      return headerMatch[1];
    }

    const boldMatch = trimmed.match(/^\*\*(.+\.[a-zA-Z0-9]+)\*\*:?$/);
    if (boldMatch) {
      return boldMatch[1];
    }

    const pathLikeMatch = trimmed.match(/^([a-zA-Z0-9_\-./]+\.[a-zA-Z0-9]+):?\s*$/);
    if (pathLikeMatch && isValidFilePath(pathLikeMatch[1])) {
      return pathLikeMatch[1];
    }
  }

  const firstLine = block.content.split('\n')[0]?.trim() || '';
  const commentMatch = firstLine.match(FILE_PATH_IN_COMMENT_REGEX);
  if (commentMatch) {
    return commentMatch[1];
  }

  return null;
}

function detectLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';

  for (const [language, extensions] of Object.entries(LANGUAGE_EXTENSIONS)) {
    if (extensions.includes(ext)) {
      return language;
    }
  }

  if (path.toLowerCase() === 'dockerfile') {
    return 'dockerfile';
  }

  if (path.toLowerCase() === 'makefile') {
    return 'makefile';
  }

  return ext || 'text';
}

function normalizeLanguage(lang: string): string {
  const lowered = lang.toLowerCase().trim();

  const aliases: Record<string, string> = {
    js: 'javascript',
    ts: 'typescript',
    py: 'python',
    rb: 'ruby',
    rs: 'rust',
    sh: 'shell',
    bash: 'shell',
    zsh: 'shell',
    yml: 'yaml',
    md: 'markdown',
    jsx: 'javascript',
    tsx: 'typescript',
  };

  return aliases[lowered] || lowered || 'text';
}

function normalizePath(path: string): string {
  let normalized = path
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .trim();

  if (normalized.startsWith('./')) {
    normalized = normalized.slice(2);
  }

  return normalized;
}

function isValidFilePath(path: string): boolean {
  if (!path || path.length === 0 || path.length > 255) {
    return false;
  }

  if (path.includes('..') || path.includes('//')) {
    return false;
  }

  if (/^[a-zA-Z]:/.test(path)) {
    return false;
  }

  const validPathRegex = /^[a-zA-Z0-9_\-./]+\.[a-zA-Z0-9]+$/;
  return validPathRegex.test(path);
}

function generateFileName(language: string, index: number): string {
  const extensions: Record<string, string> = {
    javascript: 'js',
    typescript: 'ts',
    python: 'py',
    go: 'go',
    rust: 'rs',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    ruby: 'rb',
    php: 'php',
    shell: 'sh',
    json: 'json',
    yaml: 'yaml',
    toml: 'toml',
    markdown: 'md',
    html: 'html',
    css: 'css',
    sql: 'sql',
  };

  const ext = extensions[language] || 'txt';
  return `file_${index + 1}.${ext}`;
}

function deduplicateFiles(files: ExtractedFile[]): ExtractedFile[] {
  const seen = new Map<string, ExtractedFile>();

  for (const file of files) {
    const existing = seen.get(file.path);
    if (!existing || file.content.length > existing.content.length) {
      seen.set(file.path, file);
    }
  }

  return Array.from(seen.values());
}

export function parseJsonResponse(content: string): JsonFileStructure | null {
  try {
    const trimmed = content.trim();

    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed.files)) {
        return parsed;
      }
    }

    const match = content.match(JSON_STRUCTURE_REGEX);
    if (match) {
      const parsed = JSON.parse(match[0]);
      if (Array.isArray(parsed.files)) {
        return parsed;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function extractCodeBlocksOnly(content: string): CodeBlockMatch[] {
  return findCodeBlocks(content);
}

export function hasValidFileStructure(content: string): boolean {
  const format = detectResponseFormat(content);
  if (format === 'unknown') {
    return false;
  }

  try {
    const result = extractFilesWithDetails(content);
    return result.files.length > 0;
  } catch {
    return false;
  }
}
