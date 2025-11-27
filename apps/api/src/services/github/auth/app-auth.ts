/**
 * GitHub App Authentication
 * Handles JWT creation and installation token management
 */

import jwt from 'jsonwebtoken';
import type { GitHubAppConfig, InstallationToken } from '../types.js';
import { GitHubAuthError, GitHubApiError, GitHubRateLimitError } from '../types.js';
import { getTokenCache } from './token-cache.js';

const GITHUB_API_BASE = 'https://api.github.com';
const JWT_EXPIRY_SECONDS = 10 * 60; // 10 minutes
const JWT_ISSUED_AT_DRIFT_SECONDS = 60; // Account for clock drift

/**
 * Get GitHub App configuration from environment variables
 * @returns GitHubAppConfig object
 * @throws GitHubAuthError if required env vars are missing
 */
export function getAppConfig(): GitHubAppConfig {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_PRIVATE_KEY;
  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!appId) {
    throw GitHubAuthError.missingConfig('GITHUB_APP_ID');
  }
  if (!privateKey) {
    throw GitHubAuthError.missingConfig('GITHUB_PRIVATE_KEY');
  }
  if (!webhookSecret) {
    throw GitHubAuthError.missingConfig('GITHUB_WEBHOOK_SECRET');
  }

  return {
    appId,
    privateKey: privateKey.replace(/\\n/g, '\n'),
    webhookSecret,
  };
}

/**
 * Create a signed JWT for GitHub App authentication
 * @param config - GitHub App configuration
 * @returns Signed JWT string
 */
export function createAppJWT(config: GitHubAppConfig): string {
  const now = Math.floor(Date.now() / 1000);

  const payload = {
    iat: now - JWT_ISSUED_AT_DRIFT_SECONDS,
    exp: now + JWT_EXPIRY_SECONDS,
    iss: config.appId,
  };

  return jwt.sign(payload, config.privateKey, { algorithm: 'RS256' });
}

/**
 * Get an installation access token from GitHub
 * Uses cached token if valid, otherwise fetches a new one
 * @param installationId - GitHub installation ID
 * @param config - Optional GitHub App configuration (uses env vars if not provided)
 * @returns Installation access token
 * @throws GitHubAuthError on authentication failure
 * @throws GitHubApiError on API errors
 */
export async function getInstallationToken(
  installationId: number,
  config?: GitHubAppConfig
): Promise<InstallationToken> {
  const cache = getTokenCache();
  const cachedToken = cache.get(installationId);

  if (cachedToken) {
    return cachedToken;
  }

  return refreshInstallationToken(installationId, config);
}

/**
 * Force refresh an installation access token
 * Always fetches a new token from GitHub, bypassing cache
 * @param installationId - GitHub installation ID
 * @param config - Optional GitHub App configuration (uses env vars if not provided)
 * @returns Fresh installation access token
 * @throws GitHubAuthError on authentication failure
 * @throws GitHubApiError on API errors
 */
export async function refreshInstallationToken(
  installationId: number,
  config?: GitHubAppConfig
): Promise<InstallationToken> {
  const appConfig = config || getAppConfig();
  const appJwt = createAppJWT(appConfig);

  const url = `${GITHUB_API_BASE}/app/installations/${installationId}/access_tokens`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${appJwt}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    await handleApiError(response, installationId);
  }

  const data = await response.json() as {
    token: string;
    expires_at: string;
    permissions: Record<string, string>;
    repository_selection: 'all' | 'selected';
    repositories?: Array<{ id: number }>;
  };

  const token: InstallationToken = {
    token: data.token,
    expiresAt: new Date(data.expires_at),
    permissions: data.permissions,
    repositorySelection: data.repository_selection,
    repositoryIds: data.repositories?.map(r => r.id),
  };

  const cache = getTokenCache();
  cache.set(installationId, token);

  return token;
}

/**
 * Validate if an installation token is still valid
 * Considers tokens invalid 5 minutes before actual expiry
 * @param token - Installation token to validate
 * @returns true if token is valid and has sufficient time remaining
 */
export function validateInstallationToken(token: InstallationToken): boolean {
  const now = Date.now();
  const expiresAt = token.expiresAt.getTime();
  const bufferMs = 5 * 60 * 1000; // 5 minutes

  return expiresAt - now > bufferMs;
}

/**
 * Invalidate a cached installation token
 * @param installationId - GitHub installation ID
 */
export function invalidateInstallationToken(installationId: number): void {
  const cache = getTokenCache();
  cache.invalidate(installationId);
}

/**
 * Handle API error responses
 * @param response - Fetch Response object
 * @param installationId - Installation ID for context
 * @throws Appropriate GitHubError subclass
 */
async function handleApiError(response: Response, installationId: number): Promise<never> {
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  if (response.status === 429) {
    throw GitHubRateLimitError.fromHeaders(headers);
  }

  let errorMessage = `GitHub API error: ${response.status}`;
  try {
    const errorData = await response.json() as { message?: string; documentation_url?: string };
    errorMessage = errorData.message || errorMessage;
  } catch {
    // Ignore JSON parsing errors
  }

  if (response.status === 401) {
    throw new GitHubAuthError(errorMessage, { installationId });
  }

  if (response.status === 404) {
    throw GitHubApiError.notFound(`Installation ${installationId}`, { installationId });
  }

  throw new GitHubApiError(
    errorMessage,
    response.status,
    response.status >= 500,
    {
      installationId,
      endpoint: `/app/installations/${installationId}/access_tokens`,
      method: 'POST',
    }
  );
}
