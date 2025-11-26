import type { GenerateOptions, LLMResponse } from '../llm/types.js';

export type TaskType = 'simple' | 'complex' | 'fix';

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface ComplexityIndicators {
  promptLength: number;
  estimatedTokens: number;
  hasTests: boolean;
  hasCI: boolean;
  hasDocker: boolean;
  hasDatabase: boolean;
  hasAuthentication: boolean;
  hasAPI: boolean;
  isFullApp: boolean;
  featureCount: number;
}

export interface ComplexityAnalysis {
  taskType: TaskType;
  indicators: ComplexityIndicators;
  confidence: number;
  reasoning: string;
}

export interface ModelSelection {
  primaryModel: string;
  fallbackModels: string[];
  taskType: TaskType;
  reasoning: string;
}

export interface RouterRequest {
  prompt: string;
  language: string;
  template?: string;
  requestedModel?: string;
  features?: {
    includeTests?: boolean;
    includeCI?: boolean;
    includeDocker?: boolean;
    includeDatabase?: boolean;
    includeAuth?: boolean;
  };
  options?: Partial<GenerateOptions>;
}

export interface FallbackChain {
  taskType: TaskType;
  models: string[];
}

export interface ModelHealthInfo {
  modelId: string;
  status: HealthStatus;
  lastCheck: number;
  lastSuccessfulRequest: number | null;
  averageResponseTime: number | null;
  successRate: number;
  consecutiveFailures: number;
  totalRequests: number;
  totalFailures: number;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  halfOpenRequests: number;
}

export interface CircuitBreakerState {
  state: CircuitState;
  failures: number;
  lastFailure: number | null;
  lastStateChange: number;
  halfOpenSuccesses: number;
}

export interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableErrors: string[];
  retryableStatusCodes: number[];
  onRetry?: (attempt: number, error: Error, delayMs: number) => void;
}

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: Error;
  attempts: number;
  totalTimeMs: number;
}

export interface ExecutionResult {
  response: LLMResponse;
  modelUsed: string;
  fallbacksAttempted: string[];
  totalAttempts: number;
  totalTimeMs: number;
}

export interface RouterConfig {
  enableHealthChecks: boolean;
  healthCheckIntervalMs: number;
  enableCircuitBreaker: boolean;
  circuitBreakerConfig: CircuitBreakerConfig;
  defaultRetryOptions: RetryOptions;
  fallbackChains: FallbackChain[];
}

export const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  resetTimeoutMs: 30000,
  halfOpenRequests: 3,
};

export const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableErrors: ['CONNECTION_ERROR', 'TIMEOUT_ERROR', 'GENERATION_ERROR'],
  retryableStatusCodes: [502, 503, 504],
};

export const DEFAULT_FALLBACK_CHAINS: FallbackChain[] = [
  {
    taskType: 'simple',
    models: ['starcoder2-7b', 'codeqwen-1.5-7b', 'codellama-13b-instruct'],
  },
  {
    taskType: 'complex',
    models: ['deepseek-coder-33b', 'qwen2.5-coder-32b', 'starcoder2-7b'],
  },
  {
    taskType: 'fix',
    models: ['codellama-13b-instruct', 'deepseek-coder-33b', 'qwen2.5-coder-32b'],
  },
];

export const DEFAULT_ROUTER_CONFIG: RouterConfig = {
  enableHealthChecks: true,
  healthCheckIntervalMs: 60000,
  enableCircuitBreaker: true,
  circuitBreakerConfig: DEFAULT_CIRCUIT_BREAKER_CONFIG,
  defaultRetryOptions: DEFAULT_RETRY_OPTIONS,
  fallbackChains: DEFAULT_FALLBACK_CHAINS,
};

export const COMPLEXITY_KEYWORDS = {
  simple: [
    'simple', 'basic', 'hello world', 'example', 'demo', 'test',
    'script', 'utility', 'helper', 'snippet', 'one-liner',
  ],
  complex: [
    'full', 'complete', 'production', 'enterprise', 'scalable',
    'microservice', 'api', 'rest', 'graphql', 'authentication',
    'database', 'orm', 'middleware', 'logging', 'monitoring',
    'docker', 'kubernetes', 'ci/cd', 'pipeline', 'deployment',
  ],
  features: {
    tests: ['test', 'testing', 'jest', 'mocha', 'pytest', 'unittest', 'spec', 'coverage'],
    ci: ['ci', 'cd', 'pipeline', 'github actions', 'gitlab', 'jenkins', 'circleci'],
    docker: ['docker', 'container', 'dockerfile', 'compose', 'kubernetes', 'k8s'],
    database: ['database', 'db', 'sql', 'postgres', 'mysql', 'mongodb', 'redis', 'orm', 'prisma', 'drizzle'],
    auth: ['auth', 'authentication', 'authorization', 'login', 'signup', 'jwt', 'oauth', 'session'],
    api: ['api', 'rest', 'graphql', 'endpoint', 'route', 'controller', 'service'],
  },
};
