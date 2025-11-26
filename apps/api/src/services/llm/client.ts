import {
  LLMError,
  type LLMResponse,
  type LLMStreamChunk,
  type GenerateOptions,
  type TGIGenerateRequest,
  type TGIGenerateResponse,
  type TGIStreamToken,
  type ClientConfig,
} from './types.js';
import {
  getModelConfig,
  estimateTokenCount,
  DEFAULT_CLIENT_CONFIG,
  DEFAULT_GENERATION_PARAMETERS,
} from './config.js';

export class LLMClient {
  private config: ClientConfig;

  constructor(config: Partial<ClientConfig> = {}) {
    this.config = {
      ...DEFAULT_CLIENT_CONFIG,
      ...config,
      endpoint: config.endpoint || process.env.LLM_ENDPOINT || DEFAULT_CLIENT_CONFIG.endpoint,
    };
  }

  async generate(options: GenerateOptions): Promise<LLMResponse> {
    const startTime = Date.now();
    const modelConfig = getModelConfig(options.model);

    if (!modelConfig) {
      throw LLMError.modelNotFound(options.model);
    }

    const requestBody = this.buildTGIRequest(options, modelConfig.defaultParameters);
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), options.timeout || this.config.timeout);

        try {
          const response = await fetch(`${this.config.endpoint}/generate`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });

          clearTimeout(timeout);

          if (!response.ok) {
            const errorData = await this.parseErrorResponse(response);
            throw this.mapHttpError(response.status, errorData);
          }

          const data = await response.json() as TGIGenerateResponse;
          const endTime = Date.now();

          return this.buildLLMResponse(
            options.model,
            options.prompt,
            data,
            startTime,
            endTime
          );
        } finally {
          clearTimeout(timeout);
        }
      } catch (error: any) {
        lastError = error;

        if (error.name === 'AbortError') {
          throw LLMError.timeoutError(`Request timed out after ${options.timeout || this.config.timeout}ms`);
        }

        if (error instanceof LLMError) {
          if (!error.retryable || attempt === this.config.maxRetries - 1) {
            throw error;
          }
        }

        if (attempt < this.config.maxRetries - 1) {
          await this.delay(this.config.retryDelay * Math.pow(2, attempt));
        }
      }
    }

    throw lastError || LLMError.generationError('Max retries exceeded');
  }

  async *generateStream(options: GenerateOptions): AsyncGenerator<LLMStreamChunk> {
    const modelConfig = getModelConfig(options.model);

    if (!modelConfig) {
      throw LLMError.modelNotFound(options.model);
    }

    const requestBody = this.buildTGIRequest(options, modelConfig.defaultParameters);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || this.config.timeout);

    try {
      const response = await fetch(`${this.config.endpoint}/generate_stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await this.parseErrorResponse(response);
        throw this.mapHttpError(response.status, errorData);
      }

      if (!response.body) {
        throw LLMError.generationError('Response body is null');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data:')) {
            const jsonStr = line.slice(5).trim();
            if (jsonStr) {
              try {
                const data = JSON.parse(jsonStr) as TGIStreamToken;
                yield this.mapStreamToken(data);
              } catch {
              }
            }
          }
        }
      }

      if (buffer && buffer.startsWith('data:')) {
        const jsonStr = buffer.slice(5).trim();
        if (jsonStr) {
          try {
            const data = JSON.parse(jsonStr) as TGIStreamToken;
            yield this.mapStreamToken(data);
          } catch {
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw LLMError.timeoutError(`Stream timed out after ${options.timeout || this.config.timeout}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  async generateWithRetry(
    options: GenerateOptions,
    maxRetries: number = 3
  ): Promise<LLMResponse> {
    const originalRetries = this.config.maxRetries;
    this.config.maxRetries = maxRetries;

    try {
      return await this.generate(options);
    } finally {
      this.config.maxRetries = originalRetries;
    }
  }

  async collectStream(options: GenerateOptions): Promise<string> {
    const chunks: string[] = [];

    for await (const chunk of this.generateStream(options)) {
      chunks.push(chunk.token);
    }

    return chunks.join('');
  }

  async healthCheck(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      try {
        const response = await fetch(`${this.config.endpoint}/health`, {
          method: 'GET',
          signal: controller.signal,
        });

        return response.ok;
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      return false;
    }
  }

  async getModelInfo(): Promise<Record<string, unknown> | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      try {
        const response = await fetch(`${this.config.endpoint}/info`, {
          method: 'GET',
          signal: controller.signal,
        });

        if (!response.ok) {
          return null;
        }

        return await response.json() as Record<string, unknown>;
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      return null;
    }
  }

  private buildTGIRequest(
    options: GenerateOptions,
    defaultParams: typeof DEFAULT_GENERATION_PARAMETERS
  ): TGIGenerateRequest {
    const prompt = options.systemPrompt
      ? `${options.systemPrompt}\n\n${options.prompt}`
      : options.prompt;

    const temperature = options.temperature ?? defaultParams.temperature ?? 0.2;

    return {
      inputs: prompt,
      parameters: {
        max_new_tokens: options.maxTokens ?? defaultParams.maxTokens ?? 4096,
        temperature,
        top_p: options.topP ?? defaultParams.topP,
        top_k: options.topK ?? defaultParams.topK,
        do_sample: temperature > 0,
        stop: options.stopSequences ?? defaultParams.stopSequences,
        repetition_penalty: defaultParams.repetitionPenalty,
        return_full_text: false,
      },
      stream: options.stream,
    };
  }

  private buildLLMResponse(
    model: string,
    prompt: string,
    tgiResponse: TGIGenerateResponse,
    startTime: number,
    endTime: number
  ): LLMResponse {
    const promptTokens = estimateTokenCount(prompt);
    const completionTokens = tgiResponse.details?.generated_tokens ?? estimateTokenCount(tgiResponse.generated_text);

    let finishReason: 'stop' | 'length' | 'error' = 'stop';
    if (tgiResponse.details?.finish_reason === 'length') {
      finishReason = 'length';
    }

    return {
      id: this.generateResponseId(),
      model,
      generatedText: tgiResponse.generated_text,
      finishReason,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      timing: {
        startTime,
        endTime,
        durationMs: endTime - startTime,
      },
    };
  }

  private mapStreamToken(token: TGIStreamToken): LLMStreamChunk {
    const isLast = token.details !== undefined || token.generated_text !== null;

    let finishReason: 'stop' | 'length' | 'error' | undefined;
    if (token.details?.finish_reason === 'length') {
      finishReason = 'length';
    } else if (isLast) {
      finishReason = 'stop';
    }

    return {
      token: token.token.text,
      isLast,
      generatedText: token.generated_text ?? undefined,
      finishReason,
    };
  }

  private async parseErrorResponse(response: Response): Promise<string> {
    try {
      const data = await response.json() as { error?: string; message?: string };
      return data.error || data.message || JSON.stringify(data);
    } catch {
      return await response.text();
    }
  }

  private mapHttpError(status: number, message: string): LLMError {
    switch (status) {
      case 400:
        return LLMError.invalidRequest(message);
      case 404:
        return LLMError.modelNotFound(message);
      case 429:
        return LLMError.rateLimitError(message);
      case 503:
      case 502:
      case 504:
        return LLMError.connectionError(message);
      default:
        return LLMError.generationError(message);
    }
  }

  private generateResponseId(): string {
    return `llm-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getConfig(): Readonly<ClientConfig> {
    return { ...this.config };
  }

  updateConfig(config: Partial<ClientConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

export function createLLMClient(config?: Partial<ClientConfig>): LLMClient {
  return new LLMClient(config);
}

let defaultClient: LLMClient | null = null;

export function getDefaultClient(): LLMClient {
  if (!defaultClient) {
    defaultClient = new LLMClient();
  }
  return defaultClient;
}

export function resetDefaultClient(): void {
  defaultClient = null;
}
