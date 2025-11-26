import type { GenerateOptions, LLMResponse } from '../llm/types.js';
import { getModelConfig, estimateTokenCount } from '../llm/config.js';
import type {
  TaskType,
  RouterRequest,
  ModelSelection,
  ComplexityAnalysis,
  ComplexityIndicators,
  ExecutionResult,
  RouterConfig,
  HealthStatus,
} from './types.js';
import { DEFAULT_ROUTER_CONFIG, COMPLEXITY_KEYWORDS } from './types.js';
import { ModelHealthTracker, getHealthTracker, createHealthTracker } from './health.js';
import { FallbackExecutor, createFallbackExecutor, type FallbackOptions, type ModelHandler } from './fallback.js';

const SIMPLE_TOKEN_THRESHOLD = 2000;
const COMPLEX_TOKEN_THRESHOLD = 6000;
const SIMPLE_FEATURE_THRESHOLD = 1;
const COMPLEX_FEATURE_THRESHOLD = 3;

export class ModelRouter {
  private config: RouterConfig;
  private healthTracker: ModelHealthTracker;
  private fallbackExecutor: FallbackExecutor;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private healthCheckFns: Map<string, () => Promise<boolean>> = new Map();

  constructor(config: Partial<RouterConfig> = {}) {
    this.config = {
      ...DEFAULT_ROUTER_CONFIG,
      ...config,
    };

    this.healthTracker = config.enableCircuitBreaker !== false
      ? createHealthTracker(this.config.circuitBreakerConfig)
      : getHealthTracker();

    this.fallbackExecutor = createFallbackExecutor(
      this.config.fallbackChains,
      this.healthTracker
    );
  }

  analyzeComplexity(request: RouterRequest): ComplexityAnalysis {
    const prompt = request.prompt.toLowerCase();
    const indicators = this.extractIndicators(request);
    const { taskType, confidence, reasoning } = this.determineTaskType(prompt, indicators);

    return {
      taskType,
      indicators,
      confidence,
      reasoning,
    };
  }

  selectModel(request: RouterRequest): ModelSelection {
    if (request.requestedModel) {
      const modelConfig = getModelConfig(request.requestedModel);
      if (modelConfig) {
        return {
          primaryModel: request.requestedModel,
          fallbackModels: this.getFallbacksForModel(request.requestedModel),
          taskType: 'complex',
          reasoning: `Using explicitly requested model: ${request.requestedModel}`,
        };
      }
    }

    const analysis = this.analyzeComplexity(request);
    const primaryModel = this.selectPrimaryModel(analysis.taskType, request.language);
    const fallbackModels = this.fallbackExecutor.getFallbackChain(analysis.taskType)
      .filter(m => m !== primaryModel);

    return {
      primaryModel,
      fallbackModels,
      taskType: analysis.taskType,
      reasoning: analysis.reasoning,
    };
  }

  async executeWithFallback(
    request: RouterRequest,
    handler: ModelHandler,
    options?: FallbackOptions
  ): Promise<ExecutionResult> {
    const selection = this.selectModel(request);

    return this.fallbackExecutor.executeWithPrimaryAndFallback(
      selection.primaryModel,
      selection.taskType,
      handler,
      {
        skipUnavailableModels: this.config.enableCircuitBreaker,
        retryOptions: this.config.defaultRetryOptions,
        ...options,
      }
    );
  }

  async executeForTaskType(
    taskType: TaskType,
    handler: ModelHandler,
    options?: FallbackOptions
  ): Promise<ExecutionResult> {
    return this.fallbackExecutor.executeWithFallback(taskType, handler, {
      skipUnavailableModels: this.config.enableCircuitBreaker,
      retryOptions: this.config.defaultRetryOptions,
      ...options,
    });
  }

  checkModelHealth(modelId: string): HealthStatus {
    return this.healthTracker.getHealthStatus(modelId);
  }

  getModelHealthInfo(modelId: string) {
    return this.healthTracker.getHealth(modelId);
  }

  getAllHealthInfo() {
    return this.healthTracker.getAllHealthInfo();
  }

  registerHealthCheck(modelId: string, checkFn: () => Promise<boolean>): void {
    this.healthCheckFns.set(modelId, checkFn);
  }

  startPeriodicHealthChecks(): void {
    if (this.healthCheckInterval) {
      return;
    }

    if (!this.config.enableHealthChecks) {
      return;
    }

    this.healthCheckInterval = setInterval(
      () => this.runHealthChecks(),
      this.config.healthCheckIntervalMs
    );

    this.runHealthChecks();
  }

  stopPeriodicHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  private async runHealthChecks(): Promise<void> {
    const checks = Array.from(this.healthCheckFns.entries());

    await Promise.all(
      checks.map(async ([modelId, checkFn]) => {
        try {
          await this.healthTracker.checkHealth(modelId, checkFn);
        } catch {
        }
      })
    );
  }

  recordSuccess(modelId: string, responseTimeMs: number): void {
    this.healthTracker.recordSuccess(modelId, responseTimeMs);
  }

  recordFailure(modelId: string, error?: Error): void {
    this.healthTracker.recordFailure(modelId, error);
  }

  isModelAvailable(modelId: string): boolean {
    return this.healthTracker.isModelAvailable(modelId);
  }

  canAttemptRequest(modelId: string): boolean {
    return this.healthTracker.canAttemptRequest(modelId);
  }

  getAvailableModels(taskType: TaskType): string[] {
    const chain = this.fallbackExecutor.getFallbackChain(taskType);
    return this.healthTracker.getAvailableModels(chain);
  }

  resetHealth(modelId?: string): void {
    if (modelId) {
      this.healthTracker.resetHealth(modelId);
    } else {
      this.healthTracker.resetAll();
    }
  }

  updateConfig(config: Partial<RouterConfig>): void {
    this.config = { ...this.config, ...config };

    if (config.fallbackChains) {
      this.fallbackExecutor.updateFallbackChains(config.fallbackChains);
    }
  }

  getConfig(): Readonly<RouterConfig> {
    return { ...this.config };
  }

  private extractIndicators(request: RouterRequest): ComplexityIndicators {
    const prompt = request.prompt.toLowerCase();
    const estimatedTokens = estimateTokenCount(request.prompt);

    const detectFeature = (keywords: string[]): boolean => {
      return keywords.some(kw => prompt.includes(kw));
    };

    const hasTests = request.features?.includeTests ||
      detectFeature(COMPLEXITY_KEYWORDS.features.tests);
    const hasCI = request.features?.includeCI ||
      detectFeature(COMPLEXITY_KEYWORDS.features.ci);
    const hasDocker = request.features?.includeDocker ||
      detectFeature(COMPLEXITY_KEYWORDS.features.docker);
    const hasDatabase = request.features?.includeDatabase ||
      detectFeature(COMPLEXITY_KEYWORDS.features.database);
    const hasAuthentication = request.features?.includeAuth ||
      detectFeature(COMPLEXITY_KEYWORDS.features.auth);
    const hasAPI = detectFeature(COMPLEXITY_KEYWORDS.features.api);

    const featureCount = [hasTests, hasCI, hasDocker, hasDatabase, hasAuthentication, hasAPI]
      .filter(Boolean).length;

    const isFullApp = COMPLEXITY_KEYWORDS.complex.some(kw => prompt.includes(kw)) ||
      featureCount >= COMPLEX_FEATURE_THRESHOLD;

    return {
      promptLength: request.prompt.length,
      estimatedTokens,
      hasTests,
      hasCI,
      hasDocker,
      hasDatabase,
      hasAuthentication,
      hasAPI,
      isFullApp,
      featureCount,
    };
  }

  private determineTaskType(
    prompt: string,
    indicators: ComplexityIndicators
  ): { taskType: TaskType; confidence: number; reasoning: string } {
    const isFixRequest = prompt.includes('fix') ||
      prompt.includes('bug') ||
      prompt.includes('error') ||
      prompt.includes('debug') ||
      prompt.includes('repair') ||
      prompt.includes('correct');

    if (isFixRequest) {
      return {
        taskType: 'fix',
        confidence: 0.9,
        reasoning: 'Detected fix/debug/error keywords indicating a code repair task',
      };
    }

    const hasSimpleKeywords = COMPLEXITY_KEYWORDS.simple.some(kw => prompt.includes(kw));

    if (hasSimpleKeywords && indicators.featureCount <= SIMPLE_FEATURE_THRESHOLD) {
      return {
        taskType: 'simple',
        confidence: 0.85,
        reasoning: 'Simple keywords detected with minimal features requested',
      };
    }

    if (indicators.estimatedTokens < SIMPLE_TOKEN_THRESHOLD &&
        indicators.featureCount <= SIMPLE_FEATURE_THRESHOLD &&
        !indicators.isFullApp) {
      return {
        taskType: 'simple',
        confidence: 0.75,
        reasoning: 'Short prompt with few features, likely a simple script or utility',
      };
    }

    if (indicators.isFullApp ||
        indicators.featureCount >= COMPLEX_FEATURE_THRESHOLD ||
        indicators.estimatedTokens > COMPLEX_TOKEN_THRESHOLD) {
      return {
        taskType: 'complex',
        confidence: 0.85,
        reasoning: `Complex project detected: ${indicators.featureCount} features, ` +
          `${indicators.estimatedTokens} estimated tokens, full app: ${indicators.isFullApp}`,
      };
    }

    if (indicators.featureCount > SIMPLE_FEATURE_THRESHOLD) {
      return {
        taskType: 'complex',
        confidence: 0.7,
        reasoning: `Multiple features requested (${indicators.featureCount})`,
      };
    }

    return {
      taskType: 'simple',
      confidence: 0.6,
      reasoning: 'Default to simple task type based on general analysis',
    };
  }

  private selectPrimaryModel(taskType: TaskType, language: string): string {
    switch (taskType) {
      case 'simple':
        return 'starcoder2-7b';

      case 'complex':
        if (language === 'python' || language === 'javascript' || language === 'typescript') {
          return 'deepseek-coder-33b';
        }
        return 'qwen2.5-coder-32b';

      case 'fix':
        return 'codellama-13b-instruct';

      default:
        return 'starcoder2-7b';
    }
  }

  private getFallbacksForModel(modelId: string): string[] {
    const allModels = [
      'deepseek-coder-33b',
      'qwen2.5-coder-32b',
      'starcoder2-7b',
      'codellama-13b-instruct',
      'codeqwen-1.5-7b',
    ];

    return allModels.filter(m => m !== modelId).slice(0, 2);
  }
}

let defaultRouter: ModelRouter | null = null;

export function getRouter(): ModelRouter {
  if (!defaultRouter) {
    defaultRouter = new ModelRouter();
  }
  return defaultRouter;
}

export function resetRouter(): void {
  if (defaultRouter) {
    defaultRouter.stopPeriodicHealthChecks();
  }
  defaultRouter = null;
}

export function createRouter(config?: Partial<RouterConfig>): ModelRouter {
  return new ModelRouter(config);
}

export function selectModel(request: RouterRequest): ModelSelection {
  return getRouter().selectModel(request);
}

export function analyzeComplexity(request: RouterRequest): ComplexityAnalysis {
  return getRouter().analyzeComplexity(request);
}

export async function executeWithFallback(
  request: RouterRequest,
  handler: ModelHandler,
  options?: FallbackOptions
): Promise<ExecutionResult> {
  return getRouter().executeWithFallback(request, handler, options);
}
