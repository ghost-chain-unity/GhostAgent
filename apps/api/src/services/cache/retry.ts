interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  exponentialBase: number;
  jitter: boolean;
  retryableErrors?: string[];
}

interface RetryContext {
  attempt: number;
  error?: Error;
  startTime: number;
}

export class CacheRetryError extends Error {
  public readonly attempts: number;
  public readonly lastError: Error;
  public readonly elapsedMs: number;

  constructor(message: string, attempts: number, lastError: Error, elapsedMs: number) {
    super(message);
    this.name = 'CacheRetryError';
    this.attempts = attempts;
    this.lastError = lastError;
    this.elapsedMs = elapsedMs;
  }
}

const DEFAULT_RETRYABLE_ERRORS = [
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ECONNRESET',
  'ERR_SOCKET_CONNECTION_TIMEOUT',
  'NR_CLOSED',
  'CONNECTION_CLOSED',
  'MOVED',
  'ASK',
  'CLUSTERDOWN',
  'TRYAGAIN',
];

export function isRetryableError(error: Error, customRetryable?: string[]): boolean {
  const retryablePatterns = [
    ...DEFAULT_RETRYABLE_ERRORS,
    ...(customRetryable || []),
  ];

  const errorString = `${error.name} ${error.message}`;
  
  return retryablePatterns.some(pattern => 
    errorString.includes(pattern)
  );
}

export function calculateDelay(
  attempt: number,
  options: RetryOptions
): number {
  let delay = options.baseDelayMs * Math.pow(options.exponentialBase, attempt - 1);
  
  delay = Math.min(delay, options.maxDelayMs);
  
  if (options.jitter) {
    const jitterFactor = 0.5 + Math.random() * 0.5;
    delay = Math.floor(delay * jitterFactor);
  }
  
  return delay;
}

export async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function withRetry<T>(
  operation: (context: RetryContext) => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const fullOptions: RetryOptions = {
    maxRetries: options.maxRetries ?? 3,
    baseDelayMs: options.baseDelayMs ?? 1000,
    maxDelayMs: options.maxDelayMs ?? 10000,
    exponentialBase: options.exponentialBase ?? 2,
    jitter: options.jitter ?? true,
    retryableErrors: options.retryableErrors,
  };

  const startTime = Date.now();
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= fullOptions.maxRetries + 1; attempt++) {
    const context: RetryContext = {
      attempt,
      error: lastError,
      startTime,
    };

    try {
      return await operation(context);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt > fullOptions.maxRetries) {
        break;
      }

      if (!isRetryableError(lastError, fullOptions.retryableErrors)) {
        throw lastError;
      }

      const delay = calculateDelay(attempt, fullOptions);
      await sleep(delay);
    }
  }

  const elapsedMs = Date.now() - startTime;
  throw new CacheRetryError(
    `Operation failed after ${fullOptions.maxRetries + 1} attempts`,
    fullOptions.maxRetries + 1,
    lastError!,
    elapsedMs
  );
}

export class CircuitBreaker {
  private failures = 0;
  private lastFailure: number | null = null;
  private state: 'closed' | 'open' | 'half-open' = 'closed';

  constructor(
    private readonly threshold: number = 5,
    private readonly resetTimeMs: number = 30000,
    private readonly halfOpenRequests: number = 3
  ) {}

  private halfOpenSuccesses = 0;

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (this.lastFailure && Date.now() - this.lastFailure >= this.resetTimeMs) {
        this.state = 'half-open';
        this.halfOpenSuccesses = 0;
      } else {
        throw new Error('Circuit breaker is open');
      }
    }

    try {
      const result = await operation();
      
      if (this.state === 'half-open') {
        this.halfOpenSuccesses++;
        if (this.halfOpenSuccesses >= this.halfOpenRequests) {
          this.reset();
        }
      } else {
        this.reset();
      }
      
      return result;
    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  private recordFailure(): void {
    this.failures++;
    this.lastFailure = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'open';
    }
  }

  private reset(): void {
    this.failures = 0;
    this.lastFailure = null;
    this.state = 'closed';
    this.halfOpenSuccesses = 0;
  }

  getState(): 'closed' | 'open' | 'half-open' {
    return this.state;
  }

  getStats() {
    return {
      state: this.state,
      failures: this.failures,
      lastFailure: this.lastFailure,
      threshold: this.threshold,
      resetTimeMs: this.resetTimeMs,
    };
  }
}

export function createCacheCircuitBreaker(): CircuitBreaker {
  return new CircuitBreaker(
    parseInt(process.env.CACHE_CIRCUIT_THRESHOLD || '5', 10),
    parseInt(process.env.CACHE_CIRCUIT_RESET_MS || '30000', 10),
    parseInt(process.env.CACHE_CIRCUIT_HALF_OPEN || '3', 10)
  );
}
