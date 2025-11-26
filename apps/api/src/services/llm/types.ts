export type ModelTier = 'fast' | 'quality' | 'specialized';

export type ModelCapability =
  | 'code-generation'
  | 'code-completion'
  | 'code-fixing'
  | 'code-explanation'
  | 'sql-generation'
  | 'instruction-following';

export type SupportedLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'go'
  | 'rust'
  | 'java'
  | 'cpp'
  | 'sql';

export interface GenerationParameters {
  temperature?: number;
  topP?: number;
  topK?: number;
  maxTokens?: number;
  stopSequences?: string[];
  repetitionPenalty?: number;
  doSample?: boolean;
}

export interface ModelConfig {
  id: string;
  name: string;
  tier: ModelTier;
  endpoint?: string;
  maxTokens: number;
  contextWindow: number;
  defaultParameters: GenerationParameters;
  costPerInputToken: number;
  costPerOutputToken: number;
  capabilities: ModelCapability[];
  supportedLanguages: SupportedLanguage[];
  description: string;
}

export interface LLMRequest {
  model: string;
  prompt: string;
  parameters?: GenerationParameters;
  stream?: boolean;
  systemPrompt?: string;
}

export interface LLMResponse {
  id: string;
  model: string;
  generatedText: string;
  finishReason: 'stop' | 'length' | 'error';
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  timing: {
    startTime: number;
    endTime: number;
    durationMs: number;
  };
}

export interface LLMStreamChunk {
  token: string;
  isLast: boolean;
  generatedText?: string;
  finishReason?: 'stop' | 'length' | 'error';
}

export interface LLMStreamResponse {
  id: string;
  model: string;
  stream: AsyncGenerator<LLMStreamChunk>;
}

export type LLMErrorCode =
  | 'CONNECTION_ERROR'
  | 'TIMEOUT_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'INVALID_REQUEST'
  | 'MODEL_NOT_FOUND'
  | 'GENERATION_ERROR'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR';

export class LLMError extends Error {
  readonly code: LLMErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: LLMErrorCode,
    statusCode: number = 500,
    retryable: boolean = false,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'LLMError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }

  static connectionError(message: string): LLMError {
    return new LLMError(message, 'CONNECTION_ERROR', 503, true);
  }

  static timeoutError(message: string): LLMError {
    return new LLMError(message, 'TIMEOUT_ERROR', 504, true);
  }

  static rateLimitError(message: string, retryAfter?: number): LLMError {
    return new LLMError(message, 'RATE_LIMIT_ERROR', 429, true, { retryAfter });
  }

  static invalidRequest(message: string, details?: Record<string, unknown>): LLMError {
    return new LLMError(message, 'INVALID_REQUEST', 400, false, details);
  }

  static modelNotFound(modelId: string): LLMError {
    return new LLMError(`Model not found: ${modelId}`, 'MODEL_NOT_FOUND', 404, false);
  }

  static generationError(message: string): LLMError {
    return new LLMError(message, 'GENERATION_ERROR', 500, true);
  }
}

export interface GenerateOptions {
  model: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  stopSequences?: string[];
  stream?: boolean;
  systemPrompt?: string;
  timeout?: number;
}

export interface TGIGenerateRequest {
  inputs: string;
  parameters: {
    max_new_tokens: number;
    temperature: number;
    top_p?: number;
    top_k?: number;
    do_sample: boolean;
    stop?: string[];
    repetition_penalty?: number;
    return_full_text?: boolean;
  };
  stream?: boolean;
}

export interface TGIGenerateResponse {
  generated_text: string;
  details?: {
    finish_reason: 'length' | 'eos_token' | 'stop_sequence';
    generated_tokens: number;
    seed?: number;
  };
}

export interface TGIStreamToken {
  token: {
    id: number;
    text: string;
    logprob: number;
    special: boolean;
  };
  generated_text: string | null;
  details?: {
    finish_reason: 'length' | 'eos_token' | 'stop_sequence';
    generated_tokens: number;
  };
}

export interface ClientConfig {
  endpoint: string;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
  defaultModel: string;
}
