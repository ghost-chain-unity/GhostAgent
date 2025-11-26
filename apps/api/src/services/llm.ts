import { createLogger } from '../middleware/logger.js';

const logger = createLogger();

export interface GenerateOptions {
  model: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
}

export interface LLMResponse {
  text: string;
  tokens: number;
  model: string;
}

/**
 * LLM Client for Text Generation Inference (TGI)
 * Supports multi-model generation with fallback
 */
export class LLMClient {
  private endpoint: string;
  private timeout: number;

  constructor(endpoint?: string, timeout = 120000) {
    this.endpoint = endpoint || process.env.LLM_ENDPOINT || 'http://localhost:8080';
    this.timeout = timeout;
  }

  /**
   * Generate text using specified model
   */
  async generate(options: GenerateOptions): Promise<LLMResponse> {
    const {
      model,
      prompt,
      maxTokens = 4096,
      temperature = 0.2,
      topP = 0.95,
    } = options;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      logger.debug({ model, promptLength: prompt.length }, 'Generating with LLM');

      const response = await fetch(`${this.endpoint}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: maxTokens,
            temperature,
            top_p: topP,
            do_sample: temperature > 0,
            stop: ['</code>', '<|endoftext|>', '```\n\n'],
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.text();
        logger.error({ status: response.status, error }, 'LLM API error');
        throw new Error(`LLM error: ${response.status} - ${error}`);
      }

      const data = await response.json() as any;
      const text = Array.isArray(data) ? data[0]?.generated_text || '' : data.generated_text || '';

      logger.debug({ model, textLength: text.length }, 'Generation complete');

      return {
        text,
        tokens: maxTokens,
        model,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      logger.error({ error, model }, 'LLM generation failed');
      throw error;
    }
  }

  /**
   * Generate with streaming responses
   * Returns ReadableStream for SSE or websocket
   */
  async generateStream(options: GenerateOptions): Promise<ReadableStream<string>> {
    const {
      model,
      prompt,
      maxTokens = 4096,
      temperature = 0.2,
      topP = 0.95,
    } = options;

    logger.debug({ model, promptLength: prompt.length }, 'Starting streaming generation');

    const response = await fetch(`${this.endpoint}/generate_stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: maxTokens,
          temperature,
          top_p: topP,
          do_sample: temperature > 0,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM streaming error: ${response.status}`);
    }

    return response.body as ReadableStream<string>;
  }

  /**
   * Health check for LLM service
   */
  async health(): Promise<boolean> {
    try {
      const response = await fetch(`${this.endpoint}/health`, {
        timeout: 5000,
      });
      return response.ok;
    } catch {
      logger.warn('LLM health check failed');
      return false;
    }
  }
}

export const llmClient = new LLMClient();
