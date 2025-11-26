import type {
  HealthStatus,
  CircuitState,
  ModelHealthInfo,
  CircuitBreakerConfig,
  CircuitBreakerState,
} from './types.js';
import { DEFAULT_CIRCUIT_BREAKER_CONFIG } from './types.js';

const DEGRADED_THRESHOLD_MS = 5000;
const UNHEALTHY_FAILURE_RATE = 0.5;
const DEGRADED_FAILURE_RATE = 0.2;
const MINIMUM_REQUESTS_FOR_STATS = 10;

export class ModelHealthTracker {
  private healthInfo: Map<string, ModelHealthInfo> = new Map();
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = {
      ...DEFAULT_CIRCUIT_BREAKER_CONFIG,
      ...config,
    };
  }

  getHealth(modelId: string): ModelHealthInfo {
    let info = this.healthInfo.get(modelId);
    if (!info) {
      info = this.createDefaultHealthInfo(modelId);
      this.healthInfo.set(modelId, info);
    }
    return { ...info };
  }

  getHealthStatus(modelId: string): HealthStatus {
    const info = this.getHealth(modelId);
    return info.status;
  }

  recordSuccess(modelId: string, responseTimeMs: number): void {
    const info = this.getOrCreateHealthInfo(modelId);

    info.totalRequests++;
    info.lastSuccessfulRequest = Date.now();
    info.consecutiveFailures = 0;

    if (info.averageResponseTime === null) {
      info.averageResponseTime = responseTimeMs;
    } else {
      const alpha = 0.2;
      info.averageResponseTime = alpha * responseTimeMs + (1 - alpha) * info.averageResponseTime;
    }

    info.successRate = (info.totalRequests - info.totalFailures) / info.totalRequests;
    info.status = this.calculateStatus(info);
    info.lastCheck = Date.now();

    this.healthInfo.set(modelId, info);
    this.handleCircuitBreakerSuccess(modelId);
  }

  recordFailure(modelId: string, error?: Error): void {
    const info = this.getOrCreateHealthInfo(modelId);

    info.totalRequests++;
    info.totalFailures++;
    info.consecutiveFailures++;
    info.successRate = (info.totalRequests - info.totalFailures) / info.totalRequests;
    info.status = this.calculateStatus(info);
    info.lastCheck = Date.now();

    this.healthInfo.set(modelId, info);
    this.handleCircuitBreakerFailure(modelId);
  }

  async checkHealth(
    modelId: string,
    healthCheckFn: () => Promise<boolean>
  ): Promise<HealthStatus> {
    const startTime = Date.now();

    try {
      const isHealthy = await healthCheckFn();
      const responseTime = Date.now() - startTime;

      if (isHealthy) {
        this.recordSuccess(modelId, responseTime);
      } else {
        this.recordFailure(modelId);
      }
    } catch {
      this.recordFailure(modelId);
    }

    return this.getHealthStatus(modelId);
  }

  isModelAvailable(modelId: string): boolean {
    const circuitState = this.getCircuitState(modelId);

    if (circuitState.state === 'open') {
      if (Date.now() - circuitState.lastStateChange >= this.config.resetTimeoutMs) {
        this.transitionToHalfOpen(modelId);
        return true;
      }
      return false;
    }

    return true;
  }

  canAttemptRequest(modelId: string): boolean {
    if (!this.isModelAvailable(modelId)) {
      return false;
    }

    const status = this.getHealthStatus(modelId);
    return status !== 'unhealthy';
  }

  getCircuitState(modelId: string): CircuitBreakerState {
    let state = this.circuitBreakers.get(modelId);
    if (!state) {
      state = this.createDefaultCircuitState();
      this.circuitBreakers.set(modelId, state);
    }
    return { ...state };
  }

  resetCircuitBreaker(modelId: string): void {
    this.circuitBreakers.set(modelId, this.createDefaultCircuitState());
  }

  resetHealth(modelId: string): void {
    this.healthInfo.set(modelId, this.createDefaultHealthInfo(modelId));
    this.resetCircuitBreaker(modelId);
  }

  resetAll(): void {
    this.healthInfo.clear();
    this.circuitBreakers.clear();
  }

  getHealthyModels(modelIds: string[]): string[] {
    return modelIds.filter(id => {
      const status = this.getHealthStatus(id);
      return status === 'healthy' && this.isModelAvailable(id);
    });
  }

  getAvailableModels(modelIds: string[]): string[] {
    return modelIds.filter(id => this.canAttemptRequest(id));
  }

  getAllHealthInfo(): Map<string, ModelHealthInfo> {
    return new Map(this.healthInfo);
  }

  private getOrCreateHealthInfo(modelId: string): ModelHealthInfo {
    let info = this.healthInfo.get(modelId);
    if (!info) {
      info = this.createDefaultHealthInfo(modelId);
      this.healthInfo.set(modelId, info);
    }
    return info;
  }

  private createDefaultHealthInfo(modelId: string): ModelHealthInfo {
    return {
      modelId,
      status: 'healthy',
      lastCheck: Date.now(),
      lastSuccessfulRequest: null,
      averageResponseTime: null,
      successRate: 1.0,
      consecutiveFailures: 0,
      totalRequests: 0,
      totalFailures: 0,
    };
  }

  private createDefaultCircuitState(): CircuitBreakerState {
    return {
      state: 'closed',
      failures: 0,
      lastFailure: null,
      lastStateChange: Date.now(),
      halfOpenSuccesses: 0,
    };
  }

  private calculateStatus(info: ModelHealthInfo): HealthStatus {
    if (info.consecutiveFailures >= this.config.failureThreshold) {
      return 'unhealthy';
    }

    if (info.totalRequests >= MINIMUM_REQUESTS_FOR_STATS) {
      if (info.successRate < (1 - UNHEALTHY_FAILURE_RATE)) {
        return 'unhealthy';
      }
      if (info.successRate < (1 - DEGRADED_FAILURE_RATE)) {
        return 'degraded';
      }
    }

    if (info.averageResponseTime !== null && info.averageResponseTime > DEGRADED_THRESHOLD_MS) {
      return 'degraded';
    }

    return 'healthy';
  }

  private handleCircuitBreakerSuccess(modelId: string): void {
    const state = this.getCircuitState(modelId);

    if (state.state === 'half-open') {
      state.halfOpenSuccesses++;

      if (state.halfOpenSuccesses >= this.config.halfOpenRequests) {
        state.state = 'closed';
        state.failures = 0;
        state.halfOpenSuccesses = 0;
        state.lastStateChange = Date.now();
      }

      this.circuitBreakers.set(modelId, state);
    } else if (state.state === 'closed' && state.failures > 0) {
      state.failures = Math.max(0, state.failures - 1);
      this.circuitBreakers.set(modelId, state);
    }
  }

  private handleCircuitBreakerFailure(modelId: string): void {
    const state = this.getCircuitState(modelId);

    state.failures++;
    state.lastFailure = Date.now();

    if (state.state === 'half-open') {
      state.state = 'open';
      state.lastStateChange = Date.now();
      state.halfOpenSuccesses = 0;
    } else if (state.state === 'closed' && state.failures >= this.config.failureThreshold) {
      state.state = 'open';
      state.lastStateChange = Date.now();
    }

    this.circuitBreakers.set(modelId, state);
  }

  private transitionToHalfOpen(modelId: string): void {
    const state = this.getCircuitState(modelId);
    state.state = 'half-open';
    state.halfOpenSuccesses = 0;
    state.lastStateChange = Date.now();
    this.circuitBreakers.set(modelId, state);
  }
}

let defaultTracker: ModelHealthTracker | null = null;

export function getHealthTracker(): ModelHealthTracker {
  if (!defaultTracker) {
    defaultTracker = new ModelHealthTracker();
  }
  return defaultTracker;
}

export function resetHealthTracker(): void {
  if (defaultTracker) {
    defaultTracker.resetAll();
  }
  defaultTracker = null;
}

export function createHealthTracker(config?: Partial<CircuitBreakerConfig>): ModelHealthTracker {
  return new ModelHealthTracker(config);
}
