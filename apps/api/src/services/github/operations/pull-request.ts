/**
 * GitHub Pull Request Operations
 * Functions for pull request-related GitHub API operations
 */

import type { GitHubClient } from './client.js';
import type { PullRequestInfo, GitHubUser, GitRef } from '../types.js';

/**
 * Options for creating a pull request
 */
export interface CreatePROptions {
  owner: string;
  repo: string;
  title: string;
  body?: string;
  head: string;
  base: string;
  draft?: boolean;
  maintainerCanModify?: boolean;
}

/**
 * Options for updating a pull request
 */
export interface UpdatePROptions {
  title?: string;
  body?: string;
  state?: 'open' | 'closed';
  base?: string;
  maintainerCanModify?: boolean;
}

/**
 * Options for merging a pull request
 */
export interface MergeOptions {
  commitTitle?: string;
  commitMessage?: string;
  mergeMethod?: 'merge' | 'squash' | 'rebase';
  sha?: string;
}

/**
 * Result of a merge operation
 */
export interface MergeResult {
  sha: string;
  merged: boolean;
  message: string;
}

/**
 * Options for listing pull requests
 */
export interface ListPROptions {
  state?: 'open' | 'closed' | 'all';
  head?: string;
  base?: string;
  sort?: 'created' | 'updated' | 'popularity' | 'long-running';
  direction?: 'asc' | 'desc';
  perPage?: number;
  page?: number;
}

/**
 * GitHub API pull request response
 */
interface GitHubPRResponse {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  merged: boolean;
  merged_at: string | null;
  draft?: boolean;
  html_url: string;
  user: {
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  };
  head: {
    ref: string;
    sha: string;
  };
  base: {
    ref: string;
    sha: string;
  };
}

/**
 * Pull Request Operations Class
 * Provides methods for managing pull requests via GitHub API
 */
export class PullRequestOperations {
  private readonly client: GitHubClient;

  constructor(client: GitHubClient) {
    this.client = client;
  }

  /**
   * Create a new pull request
   * @param options - Pull request creation options
   * @returns Information about the created pull request
   */
  async createPullRequest(options: CreatePROptions): Promise<PullRequestInfo> {
    const { owner, repo, title, body, head, base, draft, maintainerCanModify } = options;

    const requestBody: Record<string, unknown> = {
      title,
      head,
      base,
    };

    if (body !== undefined) requestBody.body = body;
    if (draft !== undefined) requestBody.draft = draft;
    if (maintainerCanModify !== undefined) requestBody.maintainer_can_modify = maintainerCanModify;

    const response = await this.client.post<GitHubPRResponse>(
      `/repos/${owner}/${repo}/pulls`,
      requestBody
    );

    return this.mapPullRequest(response.data);
  }

  /**
   * Get pull request information
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @returns Pull request information
   */
  async getPullRequest(
    owner: string,
    repo: string,
    number: number
  ): Promise<PullRequestInfo> {
    const response = await this.client.get<GitHubPRResponse>(
      `/repos/${owner}/${repo}/pulls/${number}`
    );

    return this.mapPullRequest(response.data);
  }

  /**
   * Update a pull request
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @param updates - Updates to apply
   * @returns Updated pull request information
   */
  async updatePullRequest(
    owner: string,
    repo: string,
    number: number,
    updates: UpdatePROptions
  ): Promise<PullRequestInfo> {
    const body: Record<string, unknown> = {};

    if (updates.title !== undefined) body.title = updates.title;
    if (updates.body !== undefined) body.body = updates.body;
    if (updates.state !== undefined) body.state = updates.state;
    if (updates.base !== undefined) body.base = updates.base;
    if (updates.maintainerCanModify !== undefined) {
      body.maintainer_can_modify = updates.maintainerCanModify;
    }

    const response = await this.client.patch<GitHubPRResponse>(
      `/repos/${owner}/${repo}/pulls/${number}`,
      body
    );

    return this.mapPullRequest(response.data);
  }

  /**
   * Merge a pull request
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @param options - Merge options
   * @returns Merge result
   */
  async mergePullRequest(
    owner: string,
    repo: string,
    number: number,
    options?: MergeOptions
  ): Promise<MergeResult> {
    const body: Record<string, unknown> = {};

    if (options?.commitTitle) body.commit_title = options.commitTitle;
    if (options?.commitMessage) body.commit_message = options.commitMessage;
    if (options?.mergeMethod) body.merge_method = options.mergeMethod;
    if (options?.sha) body.sha = options.sha;

    const response = await this.client.put<{
      sha: string;
      merged: boolean;
      message: string;
    }>(`/repos/${owner}/${repo}/pulls/${number}/merge`, body);

    return {
      sha: response.data.sha,
      merged: response.data.merged,
      message: response.data.message,
    };
  }

  /**
   * Close a pull request without merging
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   */
  async closePullRequest(
    owner: string,
    repo: string,
    number: number
  ): Promise<void> {
    await this.updatePullRequest(owner, repo, number, { state: 'closed' });
  }

  /**
   * List pull requests
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param options - Listing options
   * @returns Array of pull request information
   */
  async listPullRequests(
    owner: string,
    repo: string,
    options?: ListPROptions
  ): Promise<PullRequestInfo[]> {
    const params = new URLSearchParams();
    if (options?.state) params.set('state', options.state);
    if (options?.head) params.set('head', options.head);
    if (options?.base) params.set('base', options.base);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.direction) params.set('direction', options.direction);
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));

    const queryString = params.toString();
    const endpoint = `/repos/${owner}/${repo}/pulls${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubPRResponse[]>(endpoint);
      return response.data.map(pr => this.mapPullRequest(pr));
    }

    const pullRequests = await this.client.paginate<GitHubPRResponse>(endpoint);
    return pullRequests.map(pr => this.mapPullRequest(pr));
  }

  /**
   * Add a review comment to a pull request
   * For general comments, omit path and line parameters
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @param body - Comment body
   * @param path - File path (for file-specific comments)
   * @param line - Line number (for line-specific comments)
   */
  async addReviewComment(
    owner: string,
    repo: string,
    number: number,
    body: string,
    path?: string,
    line?: number
  ): Promise<void> {
    if (path && line !== undefined) {
      await this.client.post(
        `/repos/${owner}/${repo}/pulls/${number}/comments`,
        {
          body,
          path,
          line,
          side: 'RIGHT',
        }
      );
    } else {
      await this.client.post(
        `/repos/${owner}/${repo}/issues/${number}/comments`,
        { body }
      );
    }
  }

  /**
   * Request reviewers for a pull request
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @param reviewers - Usernames of reviewers to request
   * @param teamReviewers - Team slugs to request as reviewers
   */
  async requestReviewers(
    owner: string,
    repo: string,
    number: number,
    reviewers?: string[],
    teamReviewers?: string[]
  ): Promise<void> {
    const body: Record<string, unknown> = {};
    if (reviewers && reviewers.length > 0) body.reviewers = reviewers;
    if (teamReviewers && teamReviewers.length > 0) body.team_reviewers = teamReviewers;

    if (Object.keys(body).length > 0) {
      await this.client.post(
        `/repos/${owner}/${repo}/pulls/${number}/requested_reviewers`,
        body
      );
    }
  }

  /**
   * Get the files changed in a pull request
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @returns Array of changed files
   */
  async getPullRequestFiles(
    owner: string,
    repo: string,
    number: number
  ): Promise<Array<{
    filename: string;
    status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied' | 'changed' | 'unchanged';
    additions: number;
    deletions: number;
    changes: number;
    patch?: string;
  }>> {
    interface FileResponse {
      filename: string;
      status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied' | 'changed' | 'unchanged';
      additions: number;
      deletions: number;
      changes: number;
      patch?: string;
    }

    const files = await this.client.paginate<FileResponse>(
      `/repos/${owner}/${repo}/pulls/${number}/files`
    );

    return files;
  }

  /**
   * Check if a pull request has been merged
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @returns true if merged
   */
  async isPullRequestMerged(
    owner: string,
    repo: string,
    number: number
  ): Promise<boolean> {
    try {
      await this.client.get(`/repos/${owner}/${repo}/pulls/${number}/merge`);
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Get the commits in a pull request
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Pull request number
   * @returns Array of commit information
   */
  async getPullRequestCommits(
    owner: string,
    repo: string,
    number: number
  ): Promise<Array<{
    sha: string;
    message: string;
    author: {
      name: string;
      email: string;
      date: Date;
    };
  }>> {
    interface CommitResponse {
      sha: string;
      commit: {
        message: string;
        author: {
          name: string;
          email: string;
          date: string;
        };
      };
    }

    const commits = await this.client.paginate<CommitResponse>(
      `/repos/${owner}/${repo}/pulls/${number}/commits`
    );

    return commits.map(c => ({
      sha: c.sha,
      message: c.commit.message,
      author: {
        name: c.commit.author.name,
        email: c.commit.author.email,
        date: new Date(c.commit.author.date),
      },
    }));
  }

  /**
   * Map GitHub API pull request response to PullRequestInfo
   */
  private mapPullRequest(data: GitHubPRResponse): PullRequestInfo {
    return {
      number: data.number,
      title: data.title,
      body: data.body,
      state: data.state,
      merged: data.merged,
      mergedAt: data.merged_at ? new Date(data.merged_at) : undefined,
      draft: data.draft,
      user: this.mapUser(data.user),
      head: this.mapRef(data.head),
      base: this.mapRef(data.base),
      htmlUrl: data.html_url,
    };
  }

  /**
   * Map GitHub API user response to GitHubUser
   */
  private mapUser(data: {
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  }): GitHubUser {
    return {
      id: data.id,
      login: data.login,
      type: data.type,
      avatarUrl: data.avatar_url,
    };
  }

  /**
   * Map GitHub API ref to GitRef
   */
  private mapRef(data: { ref: string; sha: string }): GitRef {
    return {
      ref: data.ref,
      sha: data.sha,
    };
  }
}

/**
 * Create pull request operations instance
 * @param client - GitHubClient instance
 * @returns PullRequestOperations instance
 */
export function createPullRequestOperations(client: GitHubClient): PullRequestOperations {
  return new PullRequestOperations(client);
}
