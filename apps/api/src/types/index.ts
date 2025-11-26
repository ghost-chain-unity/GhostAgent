export interface GenerateRequest {
  prompt: string;
  language: string;
  template?: string;
  model?: 'auto' | 'deepseek-33b' | 'qwen-32b' | 'starcoder-7b';
  advanced?: {
    maxTokens?: number;
    temperature?: number;
    includeTests?: boolean;
    includeREADME?: boolean;
  };
}

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
}

export interface GenerateResponse {
  projectId: string;
  status: 'generating' | 'completed' | 'failed';
  files: ProjectFile[];
  metadata: {
    language: string;
    framework?: string;
    libraries?: string[];
    estimatedSize?: string;
  };
  ipfsCid?: string;
  downloadUrl?: string;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    statusCode: number;
    details?: Record<string, unknown>;
    requestId: string;
    timestamp: string;
  };
}

export interface User {
  id: string;
  email: string;
  name?: string;
  githubId?: string;
  avatarUrl?: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
  scope: string[];
  iat: number;
  exp: number;
}

export type ApiKeyScope = 'read:projects' | 'write:projects' | 'generate';

export interface ApiKeyPayload {
  apiKeyId: string;
  userId: string;
  scopes: ApiKeyScope[];
}

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  keyPrefix: string;
  scopes: ApiKeyScope[];
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
}

export interface CreateApiKeyResponse {
  id: string;
  name: string;
  key: string;
  keyPrefix: string;
  scopes: ApiKeyScope[];
  expiresAt: Date | null;
  createdAt: Date;
}

export interface ListApiKeysResponse {
  apiKeys: Omit<ApiKey, 'userId'>[];
  total: number;
}
