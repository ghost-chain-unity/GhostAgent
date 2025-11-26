import { LLMError } from '../llm/types.js';
import type { RetryOptions, RetryResult } from './types.js';
import { DEFAULT_RETRY_OPTIONS } from './types.js';

export function calculateBackoffDelay(
  attempt: number,
  options: Pick<RetryOptions, 'baseDelayMs' | 'maxDelayMs' | 'backoffMultiplier'>
): number {
  const delay = options.baseDelayMs * Math.pow(options.backoffMultiplier, attempt);
  const jitter = Math.random() * 0.1 * delay;
  return Math.min(delay + jitter, options.maxDelayMs);
}

export function isRetryableError(error: Error, options: RetryOptions): boolean {
  if (error instanceof LLMError) {
    if (!error.retryable) {
      return false;
    }
    if (options.retryableStatusCodes.includes(error.statusCode)) {
      return true;
    }
    if (options.retryableErrors.includes(error.code)) {
      return true;
    }
    return false;
  }

  if (error.name === 'AbortError') {
    return true;
  }

  if (error.message.includes('ECONNREFUSED') ||
      error.message.includes('ETIMEDOUT') ||
      error.message.includes('ENOTFOUND') ||
      error.message.includes('network') ||
      error.message.includes('fetch failed')) {
    return true;
  }

  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<RetryResult<T>> {
  const config: RetryOptions = {
    ...DEFAULT_RETRY_OPTIONS,
    ...options,
  };

  const startTime = Date.now();
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      const result = await fn();
      return {
        success: true,
        result,
        attempts: attempt + 1,
        totalTimeMs: Date.now() - startTime,
      };
    } catch (error: any) {
      lastError = error;

      if (attempt >= config.maxRetries) {
        break;
      }

      if (!isRetryableError(error, config)) {
        break;
      }

      const delayMs = calculateBackoffDelay(attempt, config);

      if (config.onRetry) {
        config.onRetry(attempt + 1, error, delayMs);
      }

      await delay(delayMs);
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: config.maxRetries + 1,
    totalTimeMs: Date.now() - startTime,
  };
}

export async function retryWithBackoffThrow<T>(
  fn: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const result = await retryWithBackoff(fn, options);

  if (!result.success) {
    throw result.error || new Error('Retry failed with unknown error');
  }

  return result.result!;
}

export class RetryExecutor {
  private options: RetryOptions;

  constructor(options: Partial<RetryOptions> = {}) {
    this.options = {
      ...DEFAULT_RETRY_OPTIONS,
      ...options,
    };
  }

  async execute<T>(fn: () => Promise<T>): Promise<RetryResult<T>> {
    return retryWithBackoff(fn, this.options);
  }

  async executeThrow<T>(fn: () => Promise<T>): Promise<T> {
    return retryWithBackoffThrow(fn, this.options);
  }

  withOptions(options: Partial<RetryOptions>): RetryExecutor {
    return new RetryExecutor({
      ...this.options,
      ...options,
    });
  }

  getOptions(): Readonly<RetryOptions> {
    return { ...this.options };
  }
}

export function createRetryExecutor(options: Partial<RetryOptions> = {}): RetryExecutor {
  return new RetryExecutor(options);
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  return retryWithBackoffThrow(fn, { maxRetries });
}
