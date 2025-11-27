/**
 * GitHub Authentication Module
 * Exports all authentication-related functionality
 */

import type { GitHubAppConfig, InstallationToken } from '../types.js';
import {
  createAppJWT,
  getAppConfig,
  getInstallationToken,
  refreshInstallationToken,
  validateInstallationToken,
  invalidateInstallationToken,
} from './app-auth.js';
import { TokenCache, getTokenCache, resetTokenCache } from './token-cache.js';

export {
  createAppJWT,
  getAppConfig,
  getInstallationToken,
  refreshInstallationToken,
  validateInstallationToken,
  invalidateInstallationToken,
  TokenCache,
  getTokenCache,
  resetTokenCache,
};

/**
 * GitHubAuth class combining JWT creation and token management
 * Provides a unified interface for all GitHub authentication operations
 */
export class GitHubAuth {
  private config: GitHubAppConfig;
  private tokenCache: TokenCache;

  /**
   * Create a new GitHubAuth instance
   * @param config - Optional GitHub App configuration (uses env vars if not provided)
   */
  constructor(config?: GitHubAppConfig) {
    this.config = config || getAppConfig();
    this.tokenCache = getTokenCache();
  }

  /**
   * Get the GitHub App configuration
   * @returns GitHub App configuration
   */
  getConfig(): GitHubAppConfig {
    return this.config;
  }

  /**
   * Create a signed JWT for GitHub App authentication
   * @returns Signed JWT string
   */
  createJWT(): string {
    return createAppJWT(this.config);
  }

  /**
   * Get an installation access token
   * Uses cached token if valid, otherwise fetches a new one
   * @param installationId - GitHub installation ID
   * @returns Installation access token
   */
  async getToken(installationId: number): Promise<InstallationToken> {
    return getInstallationToken(installationId, this.config);
  }

  /**
   * Force refresh an installation access token
   * @param installationId - GitHub installation ID
   * @returns Fresh installation access token
   */
  async refreshToken(installationId: number): Promise<InstallationToken> {
    return refreshInstallationToken(installationId, this.config);
  }

  /**
   * Validate if an installation token is still valid
   * @param token - Installation token to validate
   * @returns true if token is valid
   */
  validateToken(token: InstallationToken): boolean {
    return validateInstallationToken(token);
  }

  /**
   * Invalidate a cached installation token
   * @param installationId - GitHub installation ID
   */
  invalidateToken(installationId: number): void {
    this.tokenCache.invalidate(installationId);
  }

  /**
   * Clear all cached tokens
   */
  clearCache(): void {
    this.tokenCache.clear();
  }

  /**
   * Get the number of cached tokens
   * @returns Number of tokens in cache
   */
  getCacheSize(): number {
    return this.tokenCache.size();
  }

  /**
   * Check if an installation has a valid cached token
   * @param installationId - GitHub installation ID
   * @returns true if a valid token exists
   */
  hasCachedToken(installationId: number): boolean {
    return this.tokenCache.has(installationId);
  }

  /**
   * Remove expired tokens from cache
   * @returns Number of tokens removed
   */
  pruneCache(): number {
    return this.tokenCache.prune();
  }
}

let defaultGitHubAuth: GitHubAuth | null = null;

/**
 * Get the default GitHubAuth singleton instance
 * @returns The global GitHubAuth instance
 */
export function getDefaultAuth(): GitHubAuth {
  if (!defaultGitHubAuth) {
    defaultGitHubAuth = new GitHubAuth();
  }
  return defaultGitHubAuth;
}

/**
 * Reset the default GitHubAuth singleton (useful for testing)
 */
export function resetDefaultAuth(): void {
  if (defaultGitHubAuth) {
    defaultGitHubAuth.clearCache();
  }
  defaultGitHubAuth = null;
  resetTokenCache();
}
