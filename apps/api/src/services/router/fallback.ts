import type { LLMResponse } from '../llm/types.js';
import type {
  TaskType,
  FallbackChain,
  ExecutionResult,
  RetryOptions,
} from './types.js';
import { DEFAULT_FALLBACK_CHAINS, DEFAULT_RETRY_OPTIONS } from './types.js';
import { ModelHealthTracker, getHealthTracker } from './health.js';
import { retryWithBackoff } from './retry.js';

export type ModelHandler = (modelId: string) => Promise<LLMResponse>;

export interface FallbackOptions {
  retryOptions?: Partial<RetryOptions>;
  skipUnavailableModels?: boolean;
  onFallback?: (fromModel: string, toModel: string, error: Error) => void;
  onModelAttempt?: (modelId: string, attempt: number) => void;
}

export class FallbackExecutor {
  private fallbackChains: FallbackChain[];
  private healthTracker: ModelHealthTracker;

  constructor(
    fallbackChains: FallbackChain[] = DEFAULT_FALLBACK_CHAINS,
    healthTracker?: ModelHealthTracker
  ) {
    this.fallbackChains = fallbackChains;
    this.healthTracker = healthTracker || getHealthTracker();
  }

  getFallbackChain(taskType: TaskType): string[] {
    const chain = this.fallbackChains.find(c => c.taskType === taskType);
    return chain ? [...chain.models] : [];
  }

  getAvailableFallbackChain(taskType: TaskType): string[] {
    const chain = this.getFallbackChain(taskType);
    return this.healthTracker.getAvailableModels(chain);
  }

  async executeWithFallback(
    taskType: TaskType,
    handler: ModelHandler,
    options: FallbackOptions = {}
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const chain = options.skipUnavailableModels
      ? this.getAvailableFallbackChain(taskType)
      : this.getFallbackChain(taskType);

    if (chain.length === 0) {
      throw new Error(`No models available for task type: ${taskType}`);
    }

    const fallbacksAttempted: string[] = [];
    let lastError: Error | undefined;
    let totalAttempts = 0;

    for (let i = 0; i < chain.length; i++) {
      const modelId = chain[i];

      if (i > 0) {
        fallbacksAttempted.push(modelId);
        if (options.onFallback && lastError) {
          options.onFallback(chain[i - 1], modelId, lastError);
        }
      }

      if (options.skipUnavailableModels && !this.healthTracker.canAttemptRequest(modelId)) {
        continue;
      }

      if (options.onModelAttempt) {
        options.onModelAttempt(modelId, i + 1);
      }

      const retryConfig: Partial<RetryOptions> = {
        ...DEFAULT_RETRY_OPTIONS,
        ...options.retryOptions,
      };

      const result = await retryWithBackoff(
        async () => {
          const requestStart = Date.now();
          try {
            const response = await handler(modelId);
            const responseTime = Date.now() - requestStart;
            this.healthTracker.recordSuccess(modelId, responseTime);
            return response;
          } catch (error: any) {
            this.healthTracker.recordFailure(modelId, error);
            throw error;
          }
        },
        retryConfig
      );

      totalAttempts += result.attempts;

      if (result.success) {
        return {
          response: result.result!,
          modelUsed: modelId,
          fallbacksAttempted,
          totalAttempts,
          totalTimeMs: Date.now() - startTime,
        };
      }

      lastError = result.error;
    }

    throw lastError || new Error('All fallback models failed');
  }

  async executeWithPrimaryAndFallback(
    primaryModel: string,
    taskType: TaskType,
    handler: ModelHandler,
    options: FallbackOptions = {}
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const fallbacksAttempted: string[] = [];
    let totalAttempts = 0;

    if (options.onModelAttempt) {
      options.onModelAttempt(primaryModel, 1);
    }

    const retryConfig: Partial<RetryOptions> = {
      ...DEFAULT_RETRY_OPTIONS,
      ...options.retryOptions,
    };

    const primaryResult = await retryWithBackoff(
      async () => {
        const requestStart = Date.now();
        try {
          const response = await handler(primaryModel);
          const responseTime = Date.now() - requestStart;
          this.healthTracker.recordSuccess(primaryModel, responseTime);
          return response;
        } catch (error: any) {
          this.healthTracker.recordFailure(primaryModel, error);
          throw error;
        }
      },
      retryConfig
    );

    totalAttempts += primaryResult.attempts;

    if (primaryResult.success) {
      return {
        response: primaryResult.result!,
        modelUsed: primaryModel,
        fallbacksAttempted,
        totalAttempts,
        totalTimeMs: Date.now() - startTime,
      };
    }

    const fallbackChain = this.getFallbackChain(taskType)
      .filter(m => m !== primaryModel);

    if (fallbackChain.length === 0) {
      throw primaryResult.error || new Error('Primary model failed and no fallbacks available');
    }

    for (let i = 0; i < fallbackChain.length; i++) {
      const modelId = fallbackChain[i];
      fallbacksAttempted.push(modelId);

      if (options.onFallback && primaryResult.error) {
        const prevModel = i === 0 ? primaryModel : fallbackChain[i - 1];
        options.onFallback(prevModel, modelId, primaryResult.error);
      }

      if (options.skipUnavailableModels && !this.healthTracker.canAttemptRequest(modelId)) {
        continue;
      }

      if (options.onModelAttempt) {
        options.onModelAttempt(modelId, i + 2);
      }

      const result = await retryWithBackoff(
        async () => {
          const requestStart = Date.now();
          try {
            const response = await handler(modelId);
            const responseTime = Date.now() - requestStart;
            this.healthTracker.recordSuccess(modelId, responseTime);
            return response;
          } catch (error: any) {
            this.healthTracker.recordFailure(modelId, error);
            throw error;
          }
        },
        retryConfig
      );

      totalAttempts += result.attempts;

      if (result.success) {
        return {
          response: result.result!,
          modelUsed: modelId,
          fallbacksAttempted,
          totalAttempts,
          totalTimeMs: Date.now() - startTime,
        };
      }
    }

    throw primaryResult.error || new Error('All models failed');
  }

  updateFallbackChains(chains: FallbackChain[]): void {
    this.fallbackChains = chains;
  }

  addFallbackChain(chain: FallbackChain): void {
    const existingIndex = this.fallbackChains.findIndex(c => c.taskType === chain.taskType);
    if (existingIndex >= 0) {
      this.fallbackChains[existingIndex] = chain;
    } else {
      this.fallbackChains.push(chain);
    }
  }

  getFallbackChains(): FallbackChain[] {
    return [...this.fallbackChains];
  }
}

let defaultExecutor: FallbackExecutor | null = null;

export function getFallbackExecutor(): FallbackExecutor {
  if (!defaultExecutor) {
    defaultExecutor = new FallbackExecutor();
  }
  return defaultExecutor;
}

export function resetFallbackExecutor(): void {
  defaultExecutor = null;
}

export function createFallbackExecutor(
  chains?: FallbackChain[],
  healthTracker?: ModelHealthTracker
): FallbackExecutor {
  return new FallbackExecutor(chains, healthTracker);
}

export async function executeWithFallback(
  taskType: TaskType,
  handler: ModelHandler,
  options?: FallbackOptions
): Promise<ExecutionResult> {
  return getFallbackExecutor().executeWithFallback(taskType, handler, options);
}
