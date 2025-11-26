import crypto from 'crypto';

export const FILE_SIZE_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MAX_PROJECT_SIZE: 50 * 1024 * 1024,
} as const;

export const BLOCKED_EXTENSIONS = [
  '.exe', '.dll', '.so', '.dylib',
  '.bat', '.cmd', '.sh', '.bash',
  '.msi', '.deb', '.rpm',
  '.bin', '.com', '.scr',
  '.ps1', '.vbs', '.wsf',
] as const;

export const BINARY_EXTENSIONS = [
  '.exe', '.dll', '.so', '.dylib', '.bin',
  '.zip', '.tar', '.gz', '.rar', '.7z',
  '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.ico', '.webp',
  '.mp3', '.wav', '.ogg', '.flac',
  '.mp4', '.avi', '.mkv', '.mov', '.webm',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx',
  '.class', '.pyc', '.o', '.a',
] as const;

export const TEXT_EXTENSIONS = [
  '.txt', '.md', '.json', '.yaml', '.yml', '.toml',
  '.js', '.ts', '.jsx', '.tsx', '.mjs', '.cjs',
  '.py', '.rb', '.go', '.rs', '.java', '.c', '.cpp', '.h', '.hpp',
  '.html', '.css', '.scss', '.sass', '.less',
  '.sql', '.graphql', '.prisma',
  '.env', '.gitignore', '.dockerignore',
  '.xml', '.svg',
  '.sh', '.bash', '.zsh',
  '.lua', '.php', '.swift', '.kt', '.scala',
] as const;

export const MIME_TYPES: Record<string, string> = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.yaml': 'text/yaml',
  '.yml': 'text/yaml',
  '.toml': 'text/plain',
  '.js': 'application/javascript',
  '.ts': 'application/typescript',
  '.jsx': 'application/javascript',
  '.tsx': 'application/typescript',
  '.mjs': 'application/javascript',
  '.cjs': 'application/javascript',
  '.py': 'text/x-python',
  '.rb': 'text/x-ruby',
  '.go': 'text/x-go',
  '.rs': 'text/x-rust',
  '.java': 'text/x-java',
  '.c': 'text/x-c',
  '.cpp': 'text/x-c++',
  '.h': 'text/x-c',
  '.hpp': 'text/x-c++',
  '.html': 'text/html',
  '.css': 'text/css',
  '.scss': 'text/x-scss',
  '.sass': 'text/x-sass',
  '.less': 'text/x-less',
  '.sql': 'application/sql',
  '.graphql': 'application/graphql',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.sh': 'text/x-shellscript',
  '.bash': 'text/x-shellscript',
  '.lua': 'text/x-lua',
  '.php': 'text/x-php',
  '.swift': 'text/x-swift',
  '.kt': 'text/x-kotlin',
  '.scala': 'text/x-scala',
  '.zip': 'application/zip',
};

export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filename.slice(lastDot).toLowerCase();
}

export function isBlockedFile(filename: string): boolean {
  const ext = getFileExtension(filename);
  return BLOCKED_EXTENSIONS.includes(ext as typeof BLOCKED_EXTENSIONS[number]);
}

export function isBinaryFile(filename: string): boolean {
  const ext = getFileExtension(filename);
  return BINARY_EXTENSIONS.includes(ext as typeof BINARY_EXTENSIONS[number]);
}

export function isTextFile(filename: string): boolean {
  const ext = getFileExtension(filename);
  if (TEXT_EXTENSIONS.includes(ext as typeof TEXT_EXTENSIONS[number])) {
    return true;
  }
  if (!ext) {
    return true;
  }
  return !isBinaryFile(filename);
}

export function getMimeType(filename: string): string {
  const ext = getFileExtension(filename);
  return MIME_TYPES[ext] || 'application/octet-stream';
}

export function calculateChecksum(content: string | Buffer): string {
  const data = typeof content === 'string' ? content : content.toString('utf-8');
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function detectLanguage(filename: string): string | null {
  const ext = getFileExtension(filename);
  const languageMap: Record<string, string> = {
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.py': 'python',
    '.rb': 'ruby',
    '.go': 'go',
    '.rs': 'rust',
    '.java': 'java',
    '.c': 'c',
    '.cpp': 'cpp',
    '.h': 'c',
    '.hpp': 'cpp',
    '.html': 'html',
    '.css': 'css',
    '.scss': 'scss',
    '.sass': 'sass',
    '.less': 'less',
    '.json': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toml': 'toml',
    '.md': 'markdown',
    '.sql': 'sql',
    '.graphql': 'graphql',
    '.xml': 'xml',
    '.svg': 'svg',
    '.sh': 'shell',
    '.bash': 'shell',
    '.lua': 'lua',
    '.php': 'php',
    '.swift': 'swift',
    '.kt': 'kotlin',
    '.scala': 'scala',
  };
  return languageMap[ext] || null;
}

export function sanitizePath(path: string): string {
  const normalized = path
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  
  const segments = normalized.split('/').filter(segment => {
    if (!segment || segment === '.' || segment === '..') {
      return false;
    }
    if (/[<>:"|?*\x00-\x1f]/.test(segment)) {
      return false;
    }
    return true;
  });
  
  return segments.join('/');
}

export function validateFilePath(path: string): { valid: boolean; error?: string } {
  if (!path || path.trim() === '') {
    return { valid: false, error: 'File path is required' };
  }
  
  const sanitized = sanitizePath(path);
  if (!sanitized) {
    return { valid: false, error: 'Invalid file path' };
  }
  
  if (sanitized.length > 500) {
    return { valid: false, error: 'File path too long (max 500 characters)' };
  }
  
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
}

export function parseRangeHeader(rangeHeader: string, fileSize: number): { start: number; end: number } | null {
  const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
  if (!match) return null;

  const start = match[1] ? parseInt(match[1], 10) : 0;
  const end = match[2] ? parseInt(match[2], 10) : fileSize - 1;

  if (start >= fileSize || end >= fileSize || start > end) {
    return null;
  }

  return { start, end };
}
