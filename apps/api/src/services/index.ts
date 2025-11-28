/**
 * Services module - Core business logic
 */

export * from './github/index.js';
export * from './llm/index.js';
export * from './parser/index.js';
export * from './prompts/index.js';

export {
  withRetry as routerWithRetry,
  calculateBackoffDelay as routerCalculateDelay,
  ModelRouter,
  getRouter,
  resetRouter,
  createRouter,
  selectModel,
  analyzeComplexity,
  executeWithFallback,
  FallbackExecutor,
  getFallbackExecutor,
  resetFallbackExecutor,
  createFallbackExecutor,
  executeFallbackChain,
  ModelHealthTracker,
  getHealthTracker,
  resetHealthTracker,
  createHealthTracker,
  RetryExecutor,
  createRetryExecutor,
  retryWithBackoff,
  retryWithBackoffThrow,
  isRetryableError as routerIsRetryableError,
  CircuitBreakerState,
  DEFAULT_CIRCUIT_BREAKER_CONFIG,
  DEFAULT_RETRY_OPTIONS,
  DEFAULT_FALLBACK_CHAINS,
  DEFAULT_ROUTER_CONFIG,
  COMPLEXITY_KEYWORDS,
} from './router/index.js';

export * as cache from './cache/index.js';

export {
  cacheClient,
  DragonflyClient,
  loadCacheConfig,
  CacheConfigSchema,
  TTL,
  CACHE_PREFIXES,
  cacheKeys,
  CacheKeyGenerator,
  withRetry as cacheWithRetry,
  CircuitBreaker as CacheCircuitBreaker,
  createCacheCircuitBreaker,
  CacheRetryError,
  isRetryableError as cacheIsRetryableError,
  calculateDelay as cacheCalculateDelay,
  sleep,
  cacheMiddleware,
  cachePlugin,
  invalidateCache,
  invalidateUserCache,
  invalidateProjectCache,
  getCacheStats,
  cacheInvalidator,
  CacheInvalidator,
  cacheAnalytics,
  CacheAnalytics,
  sessionCache,
  SessionCache,
  rateLimiter,
  RateLimiter,
  RATE_LIMIT_PRESETS,
  llmCache,
  LLMCache,
  githubCache,
  GitHubCache,
  initializeCache,
  shutdownCache,
  isCacheReady,
} from './cache/index.js';

export type {
  CacheConfig,
  KeyOptions,
  InvalidationResult,
  TaggedCacheOptions,
  CacheMetrics,
  CacheHealthStatus,
  DailyStats,
  SessionData,
  SessionOptions,
  RateLimitResult,
  RateLimitConfig,
  LLMCacheEntry,
  LLMCacheOptions,
  GitHubUser as CacheGitHubUser,
  GitHubRepository as CacheGitHubRepository,
  GitHubInstallation as CacheGitHubInstallation,
  CachedToken,
} from './cache/index.js';

export * as sandbox from './sandbox/index.js';

export {
  securityScanner,
  SecurityScanner,
  codeExecutor,
  CodeExecutor,
  jobQueue,
  JobQueue,
  sandboxAuditLogger,
  SandboxAuditLogger,
  loadSandboxConfig,
  DEFAULT_RESOURCE_LIMITS,
  DEFAULT_SANDBOX_CONFIG,
  LANGUAGE_LIMITS,
  LANGUAGE_COMMANDS,
  LANGUAGE_FILE_EXTENSIONS,
  DANGEROUS_PATTERNS,
} from './sandbox/index.js';

export type {
  SupportedLanguage,
  ExecutionStatus,
  ResourceLimits,
  ExecutionRequest,
  ExecutionResult,
  ExecutionJob,
  SandboxConfig,
  SecurityScanResult,
  SecurityIssue,
  AuditLogEntry,
  ExecutionLog,
  JobQueueStats,
} from './sandbox/index.js';
