import { createHash } from 'crypto';
import type { SandboxFile, SupportedLanguage } from '../types/index.js';
import type { CacheKeyInput, CacheKeyOptions } from './types.js';
import { DEFAULT_KEY_OPTIONS } from './types.js';

const CACHE_PREFIX = 'sandbox:result';

export function hashContent(content: string): string {
  return createHash('sha256').update(content).digest('hex').substring(0, 16);
}

export function hashFiles(files: SandboxFile[]): string {
  const sortedFiles = [...files].sort((a, b) => a.path.localeCompare(b.path));
  
  const fileData = sortedFiles.map(file => ({
    path: file.path,
    content: file.content,
    encoding: file.encoding ?? 'utf8',
    executable: file.executable ?? false,
  }));

  const normalized = JSON.stringify(fileData);
  return hashContent(normalized);
}

export function hashCommand(command: string[]): string {
  const normalized = JSON.stringify(command);
  return hashContent(normalized);
}

export function hashEnv(env: Record<string, string> | undefined): string {
  if (!env || Object.keys(env).length === 0) {
    return '';
  }
  
  const sortedEntries = Object.entries(env).sort(([a], [b]) => a.localeCompare(b));
  const normalized = JSON.stringify(sortedEntries);
  return hashContent(normalized);
}

export function generateCacheKey(
  input: CacheKeyInput,
  options: Partial<CacheKeyOptions> = {}
): string {
  const opts = { ...DEFAULT_KEY_OPTIONS, ...options };
  
  const parts: string[] = [
    CACHE_PREFIX,
    opts.version,
  ];

  if (input.language) {
    parts.push(input.language);
  }

  parts.push(hashCommand(input.command));
  parts.push(hashFiles(input.files));

  if (opts.includeEnv && input.env) {
    const envHash = hashEnv(input.env);
    if (envHash) {
      parts.push(envHash);
    }
  }

  return parts.join(':');
}

export function generateCacheKeyFromJob(
  files: SandboxFile[],
  command: string[],
  language?: SupportedLanguage,
  env?: Record<string, string>,
  options: Partial<CacheKeyOptions> = {}
): string {
  return generateCacheKey({ files, command, language, env }, options);
}

export function parseCacheKey(key: string): {
  prefix: string;
  version: string;
  language?: SupportedLanguage;
  commandHash: string;
  filesHash: string;
  envHash?: string;
} | null {
  const parts = key.split(':');
  
  if (parts.length < 4 || parts[0] !== 'sandbox' || parts[1] !== 'result') {
    return null;
  }

  const version = parts[2];
  if (!version) {
    return null;
  }

  let idx = 3;
  
  const languages: SupportedLanguage[] = ['javascript', 'typescript', 'python', 'go', 'rust', 'bash', 'shell'];
  let language: SupportedLanguage | undefined;
  
  if (parts[idx] && languages.includes(parts[idx] as SupportedLanguage)) {
    language = parts[idx] as SupportedLanguage;
    idx++;
  }

  const commandHash = parts[idx];
  const filesHash = parts[idx + 1];

  if (!commandHash || !filesHash) {
    return null;
  }

  const envHash = parts[idx + 2];

  return {
    prefix: `${parts[0]}:${parts[1]}`,
    version,
    language,
    commandHash,
    filesHash,
    envHash,
  };
}

export function isCacheKeyValid(key: string): boolean {
  return parseCacheKey(key) !== null;
}

export class CacheKeyGenerator {
  private readonly options: CacheKeyOptions;

  constructor(options: Partial<CacheKeyOptions> = {}) {
    this.options = { ...DEFAULT_KEY_OPTIONS, ...options };
  }

  generate(input: CacheKeyInput): string {
    return generateCacheKey(input, this.options);
  }

  generateFromJob(
    files: SandboxFile[],
    command: string[],
    language?: SupportedLanguage,
    env?: Record<string, string>
  ): string {
    return generateCacheKeyFromJob(files, command, language, env, this.options);
  }

  parse(key: string) {
    return parseCacheKey(key);
  }

  validate(key: string): boolean {
    return isCacheKeyValid(key);
  }

  hashFiles(files: SandboxFile[]): string {
    return hashFiles(files);
  }

  hashCommand(command: string[]): string {
    return hashCommand(command);
  }
}

export const cacheKeyGenerator = new CacheKeyGenerator();
