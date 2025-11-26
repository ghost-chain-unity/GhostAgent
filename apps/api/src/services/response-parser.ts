import { createLogger } from '../middleware/logger.js';

const logger = createLogger();

export interface ParsedFile {
  path: string;
  content: string;
  language: string;
}

export interface ParsedProject {
  files: ParsedFile[];
  structure: string;
  errors?: string[];
}

/**
 * Extract code blocks from markdown-formatted LLM response
 */
export function extractCodeBlocks(text: string): Record<string, string> {
  const codeBlocks: Record<string, string> = {};
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  
  let match;
  let blockIndex = 0;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    const language = match[1] || 'text';
    const content = match[2].trim();
    
    if (content.length > 0) {
      codeBlocks[`block_${blockIndex}_${language}`] = content;
      blockIndex++;
    }
  }

  return codeBlocks;
}

/**
 * Try to parse JSON response from LLM
 */
export function tryParseJson(text: string): Record<string, any> | null {
  try {
    // Try direct JSON parse
    return JSON.parse(text);
  } catch {
    // Try to extract JSON from text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Extract file path from various formats
 */
function extractFilePath(line: string): string | null {
  // Try patterns like: ./src/index.ts, src/index.ts, /src/index.ts
  const patterns = [
    /^\s*["']?([.\\/\w\-]+(?:\/[\w\.\-]+)*)\/?["']?\s*[:=]/,
    /^\s*["']?([.\\/\w\-]+(?:\/[\w\.\-]+)*(?:\.\w+)?)\s*["']?\s*$/,
  ];

  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match) {
      return match[1].replace(/^\.\//, '').replace(/\/$/, '');
    }
  }
  return null;
}

/**
 * Detect file language from extension
 */
export function detectLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase();
  
  const languageMap: Record<string, string> = {
    'ts': 'typescript',
    'tsx': 'typescript',
    'js': 'javascript',
    'jsx': 'javascript',
    'py': 'python',
    'go': 'go',
    'rs': 'rust',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'h': 'c',
    'cs': 'csharp',
    'json': 'json',
    'yaml': 'yaml',
    'yml': 'yaml',
    'md': 'markdown',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'sql': 'sql',
    'sh': 'bash',
    'bash': 'bash',
    'dockerfile': 'dockerfile',
  };

  return languageMap[ext || ''] || ext || 'text';
}

/**
 * Parse structured project format (supports multiple formats)
 */
export function parseProjectStructure(text: string): ParsedProject {
  const errors: string[] = [];
  const files: ParsedFile[] = [];

  // Try JSON format first
  const jsonData = tryParseJson(text);
  if (jsonData && jsonData.files && Array.isArray(jsonData.files)) {
    for (const file of jsonData.files) {
      if (file.path && file.content) {
        files.push({
          path: file.path,
          content: file.content,
          language: file.language || detectLanguage(file.path),
        });
      }
    }
    return { files, structure: 'json' };
  }

  // Try code blocks format
  const codeBlocks = extractCodeBlocks(text);
  if (Object.keys(codeBlocks).length > 0) {
    let fileIndex = 1;
    for (const [key, content] of Object.entries(codeBlocks)) {
      const language = key.split('_')[2];
      const filename = `generated_${fileIndex}.${language === 'text' ? 'txt' : language}`;
      
      files.push({
        path: filename,
        content,
        language,
      });
      fileIndex++;
    }
    return { files, structure: 'code-blocks' };
  }

  errors.push('Could not parse project structure from LLM response');
  logger.warn({ responseLength: text.length }, 'Failed to parse project');

  return { files, structure: 'unknown', errors };
}

/**
 * Validate and clean generated files
 */
export function validateFiles(files: ParsedFile[]): { valid: ParsedFile[]; errors: string[] } {
  const errors: string[] = [];
  const valid: ParsedFile[] = [];

  for (const file of files) {
    // Validate path
    if (!file.path || file.path.trim().length === 0) {
      errors.push('File path is empty');
      continue;
    }

    // Prevent path traversal
    if (file.path.includes('..') || file.path.startsWith('/')) {
      errors.push(`Invalid file path: ${file.path}`);
      continue;
    }

    // Validate content
    if (!file.content || file.content.trim().length === 0) {
      errors.push(`File ${file.path} is empty`);
      continue;
    }

    // Validate size (max 1MB per file)
    if (file.content.length > 1024 * 1024) {
      errors.push(`File ${file.path} exceeds size limit`);
      continue;
    }

    valid.push(file);
  }

  return { valid, errors };
}

/**
 * Post-process and sanitize file content
 */
export function sanitizeContent(content: string): string {
  // Remove BOM if present
  if (content.charCodeAt(0) === 0xfeff) {
    content = content.slice(1);
  }

  // Normalize line endings
  content = content.replace(/\r\n/g, '\n');

  // Remove trailing whitespace from lines but preserve structure
  content = content
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n');

  // Ensure file ends with newline
  if (content.length > 0 && !content.endsWith('\n')) {
    content += '\n';
  }

  return content;
}

/**
 * Complete parsing pipeline
 */
export function parseGeneratedProject(llmResponse: string): ParsedProject {
  const parsed = parseProjectStructure(llmResponse);

  // Sanitize file contents
  const sanitized = parsed.files.map(file => ({
    ...file,
    content: sanitizeContent(file.content),
  }));

  // Validate files
  const { valid, errors: validationErrors } = validateFiles(sanitized);

  if (validationErrors.length > 0) {
    logger.warn({ errors: validationErrors }, 'File validation issues');
  }

  return {
    files: valid,
    structure: parsed.structure,
    errors: [...(parsed.errors || []), ...validationErrors],
  };
}
