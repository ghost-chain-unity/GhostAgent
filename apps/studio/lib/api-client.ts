/**
 * Dynamic API Client Wrapper
 * Routes all API calls through environment-configured endpoint
 * Works in both development (localhost:3001) and production (Railway)
 */

export interface ApiClientConfig {
  baseURL: string;
  timeout?: number;
}

class ApiClient {
  private baseURL: string;
  private timeout: number;

  constructor(config: ApiClientConfig) {
    this.baseURL = config.baseURL || process.env.NEXT_PUBLIC_AGENT_URL || 'http://localhost:3001';
    this.timeout = config.timeout || 30000;
  }

  /**
   * Make API request with proper error handling
   */
  async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<{ data?: T; error?: string; status: number }> {
    try {
      const url = `${this.baseURL}${endpoint}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return {
          error: `API Error: ${response.status} ${response.statusText}`,
          status: response.status,
        };
      }

      const data = await response.json();
      return { data, status: response.status };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error',
        status: 0,
      };
    }
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, options?: RequestInit) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T>(endpoint: string, body?: unknown, options?: RequestInit) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * GET API base URL (for debugging)
   */
  getBaseURL(): string {
    return this.baseURL;
  }
}

/**
 * Singleton instance with environment-aware configuration
 */
const apiClient = new ApiClient({
  baseURL: process.env.NEXT_PUBLIC_AGENT_URL || 'http://localhost:3001',
  timeout: 30000,
});

export default apiClient;
