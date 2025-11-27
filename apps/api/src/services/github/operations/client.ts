/**
 * GitHub API Client
 * Typed wrapper for GitHub REST API with automatic error handling and retry logic
 */

import {
  GitHubApiError,
  GitHubAuthError,
  GitHubRateLimitError,
} from '../types.js';

const GITHUB_API_BASE = 'https://api.github.com';
const DEFAULT_TIMEOUT = 30000;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

/**
 * Rate limit information from GitHub API headers
 */
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  used: number;
}

/**
 * Request options for GitHub API calls
 */
export interface RequestOptions {
  timeout?: number;
  retries?: number;
  headers?: Record<string, string>;
}

/**
 * Response from GitHub API
 */
export interface GitHubResponse<T> {
  data: T;
  status: number;
  headers: Headers;
  rateLimit: RateLimitInfo;
}

/**
 * Pagination information from Link header
 */
export interface PaginationInfo {
  next?: string;
  prev?: string;
  first?: string;
  last?: string;
}

/**
 * GitHub API Client
 * Provides authenticated access to GitHub REST API with automatic error handling,
 * rate limit management, and retry logic for transient errors.
 */
export class GitHubClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private lastRateLimit: RateLimitInfo | null = null;

  /**
   * Create a new GitHub API client
   * @param token - GitHub access token (installation token or personal access token)
   * @param baseUrl - Base URL for GitHub API (defaults to https://api.github.com)
   */
  constructor(token: string, baseUrl: string = GITHUB_API_BASE) {
    this.token = token;
    this.baseUrl = baseUrl;
  }

  /**
   * Get the current rate limit information
   * @returns Last known rate limit info or null if no requests made yet
   */
  getRateLimit(): RateLimitInfo | null {
    return this.lastRateLimit;
  }

  /**
   * Make a GET request to the GitHub API
   * @param endpoint - API endpoint (e.g., '/repos/owner/repo')
   * @param options - Request options
   * @returns API response with data and metadata
   */
  async get<T>(endpoint: string, options?: RequestOptions): Promise<GitHubResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, options);
  }

  /**
   * Make a POST request to the GitHub API
   * @param endpoint - API endpoint
   * @param body - Request body
   * @param options - Request options
   * @returns API response with data and metadata
   */
  async post<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<GitHubResponse<T>> {
    return this.request<T>('POST', endpoint, body, options);
  }

  /**
   * Make a PATCH request to the GitHub API
   * @param endpoint - API endpoint
   * @param body - Request body
   * @param options - Request options
   * @returns API response with data and metadata
   */
  async patch<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<GitHubResponse<T>> {
    return this.request<T>('PATCH', endpoint, body, options);
  }

  /**
   * Make a PUT request to the GitHub API
   * @param endpoint - API endpoint
   * @param body - Request body
   * @param options - Request options
   * @returns API response with data and metadata
   */
  async put<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<GitHubResponse<T>> {
    return this.request<T>('PUT', endpoint, body, options);
  }

  /**
   * Make a DELETE request to the GitHub API
   * @param endpoint - API endpoint
   * @param options - Request options
   * @returns API response with data and metadata
   */
  async delete<T>(endpoint: string, options?: RequestOptions): Promise<GitHubResponse<T>> {
    return this.request<T>('DELETE', endpoint, undefined, options);
  }

  /**
   * Fetch all pages of a paginated endpoint
   * @param endpoint - API endpoint
   * @param options - Request options
   * @returns Combined array of all pages
   */
  async paginate<T>(endpoint: string, options?: RequestOptions): Promise<T[]> {
    const results: T[] = [];
    let url: string | undefined = endpoint;

    while (url) {
      const response = await this.get<T[]>(url, options);
      results.push(...response.data);
      
      const pagination = this.parseLinkHeader(response.headers.get('link'));
      url = pagination.next;
    }

    return results;
  }

  /**
   * Parse Link header for pagination
   * @param linkHeader - Link header value
   * @returns Parsed pagination info
   */
  parseLinkHeader(linkHeader: string | null): PaginationInfo {
    const pagination: PaginationInfo = {};
    
    if (!linkHeader) {
      return pagination;
    }

    const links = linkHeader.split(',');
    for (const link of links) {
      const match = link.match(/<([^>]+)>;\s*rel="([^"]+)"/);
      if (match) {
        const [, url, rel] = match;
        const endpoint = url.replace(this.baseUrl, '');
        if (rel === 'next') pagination.next = endpoint;
        if (rel === 'prev') pagination.prev = endpoint;
        if (rel === 'first') pagination.first = endpoint;
        if (rel === 'last') pagination.last = endpoint;
      }
    }

    return pagination;
  }

  /**
   * Core request method with retry logic and error handling
   */
  private async request<T>(
    method: string,
    endpoint: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<GitHubResponse<T>> {
    const maxRetries = options?.retries ?? MAX_RETRIES;
    const timeout = options?.timeout ?? DEFAULT_TIMEOUT;
    
    let lastError: Error | undefined;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.executeRequest<T>(method, endpoint, body, timeout, options?.headers);
      } catch (error) {
        lastError = error as Error;
        
        if (!this.shouldRetry(error as Error, attempt, maxRetries)) {
          throw error;
        }
        
        const delay = this.getRetryDelay(error as Error, attempt);
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * Execute a single request to the GitHub API
   */
  private async executeRequest<T>(
    method: string,
    endpoint: string,
    body: unknown | undefined,
    timeout: number,
    extraHeaders?: Record<string, string>
  ): Promise<GitHubResponse<T>> {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseUrl}${endpoint}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${this.token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...extraHeaders,
      };

      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      this.updateRateLimit(response.headers);

      if (!response.ok) {
        await this.handleErrorResponse(response, method, endpoint);
      }

      const data = response.status === 204 ? ({} as T) : await response.json() as T;

      return {
        data,
        status: response.status,
        headers: response.headers,
        rateLimit: this.lastRateLimit!,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Update rate limit information from response headers
   */
  private updateRateLimit(headers: Headers): void {
    const limit = parseInt(headers.get('x-ratelimit-limit') || '60', 10);
    const remaining = parseInt(headers.get('x-ratelimit-remaining') || '60', 10);
    const resetTimestamp = parseInt(headers.get('x-ratelimit-reset') || '0', 10);
    const used = parseInt(headers.get('x-ratelimit-used') || '0', 10);

    this.lastRateLimit = {
      limit,
      remaining,
      reset: new Date(resetTimestamp * 1000),
      used,
    };
  }

  /**
   * Handle error responses from GitHub API
   */
  private async handleErrorResponse(
    response: Response,
    method: string,
    endpoint: string
  ): Promise<never> {
    const headers = this.headersToRecord(response.headers);
    
    if (response.status === 429) {
      throw GitHubRateLimitError.fromHeaders(headers);
    }

    let errorMessage = `GitHub API error: ${response.status}`;
    let errorDetails: Record<string, unknown> = {};
    
    try {
      const errorData = await response.json() as { 
        message?: string; 
        documentation_url?: string;
        errors?: Array<{ message?: string; code?: string }>;
      };
      errorMessage = errorData.message || errorMessage;
      errorDetails = {
        documentationUrl: errorData.documentation_url,
        errors: errorData.errors,
      };
    } catch {
      // Ignore JSON parsing errors
    }

    if (response.status === 401 || response.status === 403) {
      throw new GitHubAuthError(errorMessage, { 
        endpoint, 
        method,
        ...errorDetails,
      });
    }

    if (response.status === 404) {
      throw GitHubApiError.notFound(endpoint, { 
        endpoint, 
        method,
        ...errorDetails,
      });
    }

    if (response.status === 422) {
      throw new GitHubApiError(
        errorMessage,
        422,
        false,
        { 
          endpoint, 
          method, 
          code: 'VALIDATION_ERROR',
          ...errorDetails,
        }
      );
    }

    const retryable = response.status >= 500;
    throw new GitHubApiError(
      errorMessage,
      response.status,
      retryable,
      { endpoint, method, ...errorDetails }
    );
  }

  /**
   * Convert Headers to a plain object
   */
  private headersToRecord(headers: Headers): Record<string, string> {
    const record: Record<string, string> = {};
    headers.forEach((value, key) => {
      record[key.toLowerCase()] = value;
    });
    return record;
  }

  /**
   * Determine if a request should be retried
   */
  private shouldRetry(error: Error, attempt: number, maxRetries: number): boolean {
    if (attempt >= maxRetries) {
      return false;
    }

    if (error instanceof GitHubRateLimitError) {
      return true;
    }

    if (error instanceof GitHubApiError && error.retryable) {
      return true;
    }

    if (error.name === 'AbortError') {
      return true;
    }

    return false;
  }

  /**
   * Calculate delay before retry
   */
  private getRetryDelay(error: Error, attempt: number): number {
    if (error instanceof GitHubRateLimitError) {
      const retryAfter = error.getRetryAfterMs();
      return Math.min(retryAfter, 60000);
    }

    return RETRY_DELAY_MS * Math.pow(2, attempt);
  }

  /**
   * Sleep for specified duration
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Create a new GitHub client instance
 * @param token - GitHub access token
 * @returns Configured GitHubClient instance
 */
export function createGitHubClient(token: string): GitHubClient {
  return new GitHubClient(token);
}
