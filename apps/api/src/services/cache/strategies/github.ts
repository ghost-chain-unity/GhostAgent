import { cacheClient } from '../client.js';
import { cacheKeys } from '../keys.js';
import { TTL } from '../config.js';
import { withRetry } from '../retry.js';

export interface GitHubUser {
  id: number;
  login: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
}

export interface GitHubRepository {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  description?: string;
  defaultBranch: string;
  language?: string;
  stars: number;
  forks: number;
  updatedAt: string;
}

export interface GitHubInstallation {
  id: number;
  account: {
    login: string;
    type: 'User' | 'Organization';
  };
  repositorySelection: 'all' | 'selected';
  permissions: Record<string, string>;
  createdAt: string;
}

export interface CachedToken {
  token: string;
  expiresAt: number;
  installationId: number;
  permissions: Record<string, string>;
}

class GitHubCache {
  async getUser(userId: string): Promise<GitHubUser | null> {
    const key = cacheKeys.githubUser(userId);
    return withRetry(async () => cacheClient.get<GitHubUser>(key));
  }

  async setUser(userId: string, user: GitHubUser): Promise<void> {
    const key = cacheKeys.githubUser(userId);
    await withRetry(async () => {
      await cacheClient.set(key, user, TTL.GITHUB_API);
    });
  }

  async getUserRepos(userId: string): Promise<GitHubRepository[] | null> {
    const key = cacheKeys.githubUser(userId, 'repos');
    return withRetry(async () => cacheClient.get<GitHubRepository[]>(key));
  }

  async setUserRepos(userId: string, repos: GitHubRepository[]): Promise<void> {
    const key = cacheKeys.githubUser(userId, 'repos');
    await withRetry(async () => {
      await cacheClient.set(key, repos, TTL.GITHUB_API);
    });
  }

  async invalidateUser(userId: string): Promise<void> {
    const pattern = `github:user:${userId}*`;
    const keys = await withRetry(async () => cacheClient.scan(pattern));
    
    for (const key of keys) {
      await withRetry(async () => cacheClient.del(key));
    }
  }

  async getRepo(owner: string, repo: string): Promise<GitHubRepository | null> {
    const key = cacheKeys.githubRepo(owner, repo);
    return withRetry(async () => cacheClient.get<GitHubRepository>(key));
  }

  async setRepo(
    owner: string,
    repo: string,
    repository: GitHubRepository
  ): Promise<void> {
    const key = cacheKeys.githubRepo(owner, repo);
    await withRetry(async () => {
      await cacheClient.set(key, repository, TTL.GITHUB_API);
    });
  }

  async getRepoBranches(
    owner: string,
    repo: string
  ): Promise<string[] | null> {
    const key = cacheKeys.githubRepo(owner, repo, 'branches');
    return withRetry(async () => cacheClient.get<string[]>(key));
  }

  async setRepoBranches(
    owner: string,
    repo: string,
    branches: string[]
  ): Promise<void> {
    const key = cacheKeys.githubRepo(owner, repo, 'branches');
    await withRetry(async () => {
      await cacheClient.set(key, branches, TTL.GITHUB_API);
    });
  }

  async getRepoContent(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<unknown | null> {
    const contentKey = ref ? `content:${ref}:${path}` : `content:${path}`;
    const key = cacheKeys.githubRepo(owner, repo, contentKey);
    return withRetry(async () => cacheClient.get(key));
  }

  async setRepoContent(
    owner: string,
    repo: string,
    path: string,
    content: unknown,
    ref?: string
  ): Promise<void> {
    const contentKey = ref ? `content:${ref}:${path}` : `content:${path}`;
    const key = cacheKeys.githubRepo(owner, repo, contentKey);
    await withRetry(async () => {
      await cacheClient.set(key, content, TTL.GITHUB_API);
    });
  }

  async invalidateRepo(owner: string, repo: string): Promise<void> {
    const pattern = `github:repo:${owner}:${repo}*`;
    const keys = await withRetry(async () => cacheClient.scan(pattern));
    
    for (const key of keys) {
      await withRetry(async () => cacheClient.del(key));
    }
  }

  async getInstallation(
    installationId: number | string
  ): Promise<GitHubInstallation | null> {
    const key = cacheKeys.githubInstallation(installationId);
    return withRetry(async () => cacheClient.get<GitHubInstallation>(key));
  }

  async setInstallation(
    installationId: number | string,
    installation: GitHubInstallation
  ): Promise<void> {
    const key = cacheKeys.githubInstallation(installationId);
    await withRetry(async () => {
      await cacheClient.set(key, installation, TTL.GITHUB_TOKEN);
    });
  }

  async invalidateInstallation(installationId: number | string): Promise<void> {
    const key = cacheKeys.githubInstallation(installationId);
    await withRetry(async () => cacheClient.del(key));
  }

  async getToken(installationId: number | string): Promise<CachedToken | null> {
    const key = cacheKeys.githubToken(installationId);
    const token = await withRetry(async () => cacheClient.get<CachedToken>(key));

    if (!token) {
      return null;
    }

    const bufferMs = 5 * 60 * 1000;
    if (token.expiresAt - Date.now() < bufferMs) {
      return null;
    }

    return token;
  }

  async setToken(
    installationId: number | string,
    token: string,
    expiresAt: Date | number,
    permissions: Record<string, string>
  ): Promise<void> {
    const key = cacheKeys.githubToken(installationId);
    const expiresAtMs = expiresAt instanceof Date ? expiresAt.getTime() : expiresAt;
    
    const ttl = Math.max(
      1,
      Math.floor((expiresAtMs - Date.now()) / 1000) - 300
    );

    const cachedToken: CachedToken = {
      token,
      expiresAt: expiresAtMs,
      installationId: Number(installationId),
      permissions,
    };

    await withRetry(async () => {
      await cacheClient.set(key, cachedToken, ttl);
    });
  }

  async invalidateToken(installationId: number | string): Promise<void> {
    const key = cacheKeys.githubToken(installationId);
    await withRetry(async () => cacheClient.del(key));
  }

  async markWebhookProcessed(deliveryId: string): Promise<boolean> {
    const key = cacheKeys.webhook(deliveryId);
    
    const wasNew = await withRetry(async () =>
      cacheClient.setNX(key, Date.now(), TTL.WEBHOOK_DEDUP)
    );

    return wasNew;
  }

  async isWebhookProcessed(deliveryId: string): Promise<boolean> {
    const key = cacheKeys.webhook(deliveryId);
    return withRetry(async () => cacheClient.exists(key));
  }

  async invalidateAll(): Promise<number> {
    const patterns = ['github:*', 'token:github:*', 'webhook:*'];
    let deleted = 0;

    for (const pattern of patterns) {
      const keys = await withRetry(async () => cacheClient.scan(pattern));
      for (const key of keys) {
        const result = await withRetry(async () => cacheClient.del(key));
        if (result > 0) deleted++;
      }
    }

    return deleted;
  }

  async getStats(): Promise<{
    users: number;
    repos: number;
    installations: number;
    tokens: number;
  }> {
    const [users, repos, installations, tokens] = await Promise.all([
      withRetry(async () => cacheClient.scan('github:user:*')),
      withRetry(async () => cacheClient.scan('github:repo:*')),
      withRetry(async () => cacheClient.scan('github:installation:*')),
      withRetry(async () => cacheClient.scan('token:github:*')),
    ]);

    return {
      users: users.length,
      repos: repos.length,
      installations: installations.length,
      tokens: tokens.length,
    };
  }
}

export const githubCache = new GitHubCache();

export { GitHubCache };
