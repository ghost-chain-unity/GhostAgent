import { createHash } from 'crypto';
import { CACHE_PREFIXES } from './config.js';

export interface KeyOptions {
  prefix?: string;
  namespace?: string;
  version?: string;
}

class CacheKeyGenerator {
  private defaultVersion = 'v1';

  private hash(data: string): string {
    return createHash('sha256').update(data).digest('hex').substring(0, 16);
  }

  private normalize(value: unknown): string {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return '';
    return JSON.stringify(value);
  }

  private buildKey(parts: string[], options: KeyOptions = {}): string {
    const segments: string[] = [];
    
    if (options.prefix) {
      segments.push(options.prefix);
    }
    
    if (options.version) {
      segments.push(options.version);
    }
    
    if (options.namespace) {
      segments.push(options.namespace);
    }
    
    segments.push(...parts.filter(Boolean));
    
    return segments.join(':');
  }

  session(userId: string, sessionId?: string): string {
    const parts = [userId];
    if (sessionId) {
      parts.push(sessionId);
    }
    return this.buildKey(parts, { 
      prefix: CACHE_PREFIXES.SESSION,
      version: this.defaultVersion,
    });
  }

  rateLimit(identifier: string, action: string, window?: string): string {
    const parts = [identifier, action];
    if (window) {
      parts.push(window);
    }
    return this.buildKey(parts, { 
      prefix: CACHE_PREFIXES.RATE_LIMIT,
    });
  }

  llmResponse(
    modelId: string,
    promptHash: string,
    parameters?: Record<string, unknown>
  ): string {
    let key = this.buildKey([modelId, promptHash], {
      prefix: CACHE_PREFIXES.LLM,
      version: this.defaultVersion,
    });
    
    if (parameters && Object.keys(parameters).length > 0) {
      const paramHash = this.hash(JSON.stringify(parameters));
      key += `:${paramHash}`;
    }
    
    return key;
  }

  llmPromptHash(prompt: string | object): string {
    const normalized = this.normalize(prompt);
    return this.hash(normalized);
  }

  githubRepo(owner: string, repo: string, resource?: string): string {
    const parts = [owner, repo];
    if (resource) {
      parts.push(resource);
    }
    return this.buildKey(parts, {
      prefix: CACHE_PREFIXES.GITHUB,
      namespace: 'repo',
    });
  }

  githubUser(userId: string, resource?: string): string {
    const parts = [userId];
    if (resource) {
      parts.push(resource);
    }
    return this.buildKey(parts, {
      prefix: CACHE_PREFIXES.GITHUB,
      namespace: 'user',
    });
  }

  githubInstallation(installationId: string | number): string {
    return this.buildKey([String(installationId)], {
      prefix: CACHE_PREFIXES.GITHUB,
      namespace: 'installation',
    });
  }

  githubToken(installationId: string | number): string {
    return this.buildKey([String(installationId), 'token'], {
      prefix: CACHE_PREFIXES.TOKEN,
      namespace: 'github',
    });
  }

  project(projectId: string, resource?: string): string {
    const parts = [projectId];
    if (resource) {
      parts.push(resource);
    }
    return this.buildKey(parts, {
      prefix: CACHE_PREFIXES.PROJECT,
      version: this.defaultVersion,
    });
  }

  projectMetadata(projectId: string): string {
    return this.project(projectId, 'metadata');
  }

  projectStats(projectId: string): string {
    return this.project(projectId, 'stats');
  }

  user(userId: string, resource?: string): string {
    const parts = [userId];
    if (resource) {
      parts.push(resource);
    }
    return this.buildKey(parts, {
      prefix: CACHE_PREFIXES.USER,
      version: this.defaultVersion,
    });
  }

  userPreferences(userId: string): string {
    return this.user(userId, 'preferences');
  }

  userQuota(userId: string): string {
    return this.user(userId, 'quota');
  }

  webhook(deliveryId: string): string {
    return this.buildKey([deliveryId], {
      prefix: CACHE_PREFIXES.WEBHOOK,
    });
  }

  lock(resource: string, resourceId: string): string {
    return this.buildKey([resource, resourceId], {
      prefix: CACHE_PREFIXES.LOCK,
    });
  }

  analytics(metric: string, period: string, identifier?: string): string {
    const parts = [metric, period];
    if (identifier) {
      parts.push(identifier);
    }
    return this.buildKey(parts, {
      prefix: CACHE_PREFIXES.ANALYTICS,
    });
  }

  custom(parts: string[], options: KeyOptions = {}): string {
    return this.buildKey(parts, options);
  }

  parseKey(key: string): { 
    prefix?: string; 
    namespace?: string; 
    version?: string; 
    parts: string[];
  } {
    const segments = key.split(':');
    const result: { 
      prefix?: string; 
      namespace?: string; 
      version?: string; 
      parts: string[];
    } = { parts: [] };

    for (const prefixKey of Object.keys(CACHE_PREFIXES)) {
      const prefix = CACHE_PREFIXES[prefixKey as keyof typeof CACHE_PREFIXES];
      if (key.startsWith(prefix)) {
        result.prefix = prefix;
        segments.shift();
        break;
      }
    }

    if (segments[0]?.match(/^v\d+$/)) {
      result.version = segments.shift();
    }

    result.parts = segments;

    return result;
  }
}

export const cacheKeys = new CacheKeyGenerator();

export { CacheKeyGenerator };
