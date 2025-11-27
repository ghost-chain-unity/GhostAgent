/**
 * GitHub Repository Operations
 * Functions for repository-related GitHub API operations
 */

import type { GitHubClient } from './client.js';
import type { RepositoryInfo, BranchInfo, GitHubUser } from '../types.js';

/**
 * Options for listing user repositories
 */
export interface ListRepoOptions {
  type?: 'all' | 'owner' | 'public' | 'private' | 'member';
  sort?: 'created' | 'updated' | 'pushed' | 'full_name';
  direction?: 'asc' | 'desc';
  perPage?: number;
  page?: number;
}

/**
 * File content returned from repository
 */
export interface FileContent {
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  encoding?: 'base64';
  size: number;
  name: string;
  path: string;
  content?: string;
  sha: string;
  url: string;
  htmlUrl?: string;
  downloadUrl?: string;
}

/**
 * Directory entry when listing directory contents
 */
export interface DirectoryEntry {
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  size: number;
  name: string;
  path: string;
  sha: string;
  url: string;
  htmlUrl?: string;
  downloadUrl?: string;
}

/**
 * Raw repository response from GitHub API
 */
interface GitHubRepositoryResponse {
  id: number;
  name: string;
  full_name: string;
  owner: {
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  };
  default_branch: string;
  private: boolean;
  html_url?: string;
  clone_url?: string;
  ssh_url?: string;
}

/**
 * Raw branch response from GitHub API
 */
interface GitHubBranchResponse {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

/**
 * Raw content response from GitHub API
 */
interface GitHubContentResponse {
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  encoding?: 'base64';
  size: number;
  name: string;
  path: string;
  content?: string;
  sha: string;
  url: string;
  html_url?: string;
  download_url?: string;
}

/**
 * Repository Operations Class
 * Provides methods for interacting with GitHub repositories
 */
export class RepositoryOperations {
  private readonly client: GitHubClient;

  constructor(client: GitHubClient) {
    this.client = client;
  }

  /**
   * Get repository information
   * @param owner - Repository owner (user or organization)
   * @param repo - Repository name
   * @returns Repository information
   */
  async getRepository(owner: string, repo: string): Promise<RepositoryInfo> {
    const response = await this.client.get<GitHubRepositoryResponse>(
      `/repos/${owner}/${repo}`
    );
    return this.mapRepository(response.data);
  }

  /**
   * List repositories for the authenticated user
   * @param options - Listing options
   * @returns Array of repository information
   */
  async listUserRepositories(options?: ListRepoOptions): Promise<RepositoryInfo[]> {
    const params = new URLSearchParams();
    if (options?.type) params.set('type', options.type);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.direction) params.set('direction', options.direction);
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));

    const queryString = params.toString();
    const endpoint = `/user/repos${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubRepositoryResponse[]>(endpoint);
      return response.data.map(repo => this.mapRepository(repo));
    }

    const repositories = await this.client.paginate<GitHubRepositoryResponse>(endpoint);
    return repositories.map(repo => this.mapRepository(repo));
  }

  /**
   * List repositories for a specific user or organization
   * @param username - GitHub username or organization name
   * @param options - Listing options
   * @returns Array of repository information
   */
  async listRepositoriesForUser(
    username: string,
    options?: Omit<ListRepoOptions, 'type'>
  ): Promise<RepositoryInfo[]> {
    const params = new URLSearchParams();
    if (options?.sort) params.set('sort', options.sort);
    if (options?.direction) params.set('direction', options.direction);
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));

    const queryString = params.toString();
    const endpoint = `/users/${username}/repos${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubRepositoryResponse[]>(endpoint);
      return response.data.map(repo => this.mapRepository(repo));
    }

    const repositories = await this.client.paginate<GitHubRepositoryResponse>(endpoint);
    return repositories.map(repo => this.mapRepository(repo));
  }

  /**
   * Get the default branch name for a repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @returns Default branch name
   */
  async getDefaultBranch(owner: string, repo: string): Promise<string> {
    const repository = await this.getRepository(owner, repo);
    return repository.defaultBranch;
  }

  /**
   * List all branches in a repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param options - Pagination options
   * @returns Array of branch information
   */
  async listBranches(
    owner: string,
    repo: string,
    options?: { perPage?: number; page?: number; protected?: boolean }
  ): Promise<BranchInfo[]> {
    const params = new URLSearchParams();
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));
    if (options?.protected !== undefined) params.set('protected', String(options.protected));

    const queryString = params.toString();
    const endpoint = `/repos/${owner}/${repo}/branches${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubBranchResponse[]>(endpoint);
      return response.data.map(branch => this.mapBranch(branch));
    }

    const branches = await this.client.paginate<GitHubBranchResponse>(endpoint);
    return branches.map(branch => this.mapBranch(branch));
  }

  /**
   * Get repository content (file or directory)
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param path - Path to file or directory
   * @param ref - Git reference (branch, tag, or commit SHA)
   * @returns File content or directory listing
   */
  async getRepositoryContent(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<FileContent | DirectoryEntry[]> {
    const params = new URLSearchParams();
    if (ref) params.set('ref', ref);

    const queryString = params.toString();
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
    const endpoint = `/repos/${owner}/${repo}/contents/${normalizedPath}${queryString ? `?${queryString}` : ''}`;

    const response = await this.client.get<GitHubContentResponse | GitHubContentResponse[]>(endpoint);

    if (Array.isArray(response.data)) {
      return response.data.map(entry => this.mapDirectoryEntry(entry));
    }

    return this.mapFileContent(response.data);
  }

  /**
   * Get raw file content as string (decoded from base64)
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param path - Path to file
   * @param ref - Git reference (branch, tag, or commit SHA)
   * @returns Decoded file content as string
   */
  async getFileContent(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<string> {
    const content = await this.getRepositoryContent(owner, repo, path, ref);
    
    if (Array.isArray(content)) {
      throw new Error(`Path "${path}" is a directory, not a file`);
    }

    if (content.type !== 'file') {
      throw new Error(`Path "${path}" is not a file (type: ${content.type})`);
    }

    if (!content.content) {
      throw new Error(`File "${path}" has no content`);
    }

    return Buffer.from(content.content, 'base64').toString('utf-8');
  }

  /**
   * Check if a path exists in the repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param path - Path to check
   * @param ref - Git reference
   * @returns true if path exists
   */
  async pathExists(
    owner: string,
    repo: string,
    path: string,
    ref?: string
  ): Promise<boolean> {
    try {
      await this.getRepositoryContent(owner, repo, path, ref);
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Map GitHub API repository response to RepositoryInfo
   */
  private mapRepository(data: GitHubRepositoryResponse): RepositoryInfo {
    return {
      id: data.id,
      name: data.name,
      fullName: data.full_name,
      owner: this.mapUser(data.owner),
      defaultBranch: data.default_branch,
      private: data.private,
      htmlUrl: data.html_url,
      cloneUrl: data.clone_url,
      sshUrl: data.ssh_url,
    };
  }

  /**
   * Map GitHub API user response to GitHubUser
   */
  private mapUser(data: { id: number; login: string; type: 'User' | 'Bot' | 'Organization'; avatar_url?: string }): GitHubUser {
    return {
      id: data.id,
      login: data.login,
      type: data.type,
      avatarUrl: data.avatar_url,
    };
  }

  /**
   * Map GitHub API branch response to BranchInfo
   */
  private mapBranch(data: GitHubBranchResponse): BranchInfo {
    return {
      name: data.name,
      sha: data.commit.sha,
      protected: data.protected,
    };
  }

  /**
   * Map GitHub API content response to FileContent
   */
  private mapFileContent(data: GitHubContentResponse): FileContent {
    return {
      type: data.type,
      encoding: data.encoding,
      size: data.size,
      name: data.name,
      path: data.path,
      content: data.content,
      sha: data.sha,
      url: data.url,
      htmlUrl: data.html_url,
      downloadUrl: data.download_url,
    };
  }

  /**
   * Map GitHub API content response to DirectoryEntry
   */
  private mapDirectoryEntry(data: GitHubContentResponse): DirectoryEntry {
    return {
      type: data.type,
      size: data.size,
      name: data.name,
      path: data.path,
      sha: data.sha,
      url: data.url,
      htmlUrl: data.html_url,
      downloadUrl: data.download_url,
    };
  }
}

/**
 * Create repository operations instance
 * @param client - GitHubClient instance
 * @returns RepositoryOperations instance
 */
export function createRepositoryOperations(client: GitHubClient): RepositoryOperations {
  return new RepositoryOperations(client);
}
