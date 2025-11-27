/**
 * GitHub Issues Operations
 * Functions for issue-related GitHub API operations
 */

import type { GitHubClient } from './client.js';
import type { IssueInfo, IssueLabel, GitHubUser } from '../types.js';

/**
 * Options for creating an issue
 */
export interface CreateIssueOptions {
  title: string;
  body?: string;
  labels?: string[];
  assignees?: string[];
  milestone?: number;
}

/**
 * Options for updating an issue
 */
export interface UpdateIssueOptions {
  title?: string;
  body?: string;
  state?: 'open' | 'closed';
  stateReason?: 'completed' | 'not_planned' | 'reopened';
  labels?: string[];
  assignees?: string[];
  milestone?: number | null;
}

/**
 * Options for listing issues
 */
export interface ListIssueOptions {
  state?: 'open' | 'closed' | 'all';
  labels?: string;
  sort?: 'created' | 'updated' | 'comments';
  direction?: 'asc' | 'desc';
  since?: Date;
  perPage?: number;
  page?: number;
  assignee?: string;
  creator?: string;
  mentioned?: string;
  milestone?: string | number;
}

/**
 * Comment information
 */
export interface CommentInfo {
  id: number;
  body: string;
  user: GitHubUser;
  createdAt: Date;
  updatedAt: Date;
  htmlUrl?: string;
}

/**
 * GitHub API issue response
 */
interface GitHubIssueResponse {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  html_url: string;
  created_at: string;
  updated_at: string;
  user: {
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  };
  labels: Array<{
    id: number;
    name: string;
    color: string;
    description?: string;
  }>;
  assignees: Array<{
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  }>;
}

/**
 * GitHub API comment response
 */
interface GitHubCommentResponse {
  id: number;
  body: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  user: {
    id: number;
    login: string;
    type: 'User' | 'Bot' | 'Organization';
    avatar_url?: string;
  };
}

/**
 * Issues Operations Class
 * Provides methods for managing issues via GitHub API
 */
export class IssuesOperations {
  private readonly client: GitHubClient;

  constructor(client: GitHubClient) {
    this.client = client;
  }

  /**
   * Create a new issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param options - Issue creation options
   * @returns Information about the created issue
   */
  async createIssue(
    owner: string,
    repo: string,
    options: CreateIssueOptions
  ): Promise<IssueInfo> {
    const body: Record<string, unknown> = {
      title: options.title,
    };

    if (options.body !== undefined) body.body = options.body;
    if (options.labels) body.labels = options.labels;
    if (options.assignees) body.assignees = options.assignees;
    if (options.milestone !== undefined) body.milestone = options.milestone;

    const response = await this.client.post<GitHubIssueResponse>(
      `/repos/${owner}/${repo}/issues`,
      body
    );

    return this.mapIssue(response.data);
  }

  /**
   * Get issue information
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @returns Issue information
   */
  async getIssue(
    owner: string,
    repo: string,
    number: number
  ): Promise<IssueInfo> {
    const response = await this.client.get<GitHubIssueResponse>(
      `/repos/${owner}/${repo}/issues/${number}`
    );

    return this.mapIssue(response.data);
  }

  /**
   * Update an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param updates - Updates to apply
   * @returns Updated issue information
   */
  async updateIssue(
    owner: string,
    repo: string,
    number: number,
    updates: UpdateIssueOptions
  ): Promise<IssueInfo> {
    const body: Record<string, unknown> = {};

    if (updates.title !== undefined) body.title = updates.title;
    if (updates.body !== undefined) body.body = updates.body;
    if (updates.state !== undefined) body.state = updates.state;
    if (updates.stateReason !== undefined) body.state_reason = updates.stateReason;
    if (updates.labels !== undefined) body.labels = updates.labels;
    if (updates.assignees !== undefined) body.assignees = updates.assignees;
    if (updates.milestone !== undefined) body.milestone = updates.milestone;

    const response = await this.client.patch<GitHubIssueResponse>(
      `/repos/${owner}/${repo}/issues/${number}`,
      body
    );

    return this.mapIssue(response.data);
  }

  /**
   * Close an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param reason - Close reason ('completed' or 'not_planned')
   */
  async closeIssue(
    owner: string,
    repo: string,
    number: number,
    reason: 'completed' | 'not_planned' = 'completed'
  ): Promise<void> {
    await this.updateIssue(owner, repo, number, {
      state: 'closed',
      stateReason: reason,
    });
  }

  /**
   * Reopen a closed issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   */
  async reopenIssue(
    owner: string,
    repo: string,
    number: number
  ): Promise<void> {
    await this.updateIssue(owner, repo, number, {
      state: 'open',
      stateReason: 'reopened',
    });
  }

  /**
   * Add a comment to an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param body - Comment body
   * @returns Information about the created comment
   */
  async addIssueComment(
    owner: string,
    repo: string,
    number: number,
    body: string
  ): Promise<CommentInfo> {
    const response = await this.client.post<GitHubCommentResponse>(
      `/repos/${owner}/${repo}/issues/${number}/comments`,
      { body }
    );

    return this.mapComment(response.data);
  }

  /**
   * List issues in a repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param options - Listing options
   * @returns Array of issue information
   */
  async listIssues(
    owner: string,
    repo: string,
    options?: ListIssueOptions
  ): Promise<IssueInfo[]> {
    const params = new URLSearchParams();
    if (options?.state) params.set('state', options.state);
    if (options?.labels) params.set('labels', options.labels);
    if (options?.sort) params.set('sort', options.sort);
    if (options?.direction) params.set('direction', options.direction);
    if (options?.since) params.set('since', options.since.toISOString());
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));
    if (options?.assignee) params.set('assignee', options.assignee);
    if (options?.creator) params.set('creator', options.creator);
    if (options?.mentioned) params.set('mentioned', options.mentioned);
    if (options?.milestone !== undefined) params.set('milestone', String(options.milestone));

    const queryString = params.toString();
    const endpoint = `/repos/${owner}/${repo}/issues${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubIssueResponse[]>(endpoint);
      return response.data
        .filter(issue => !('pull_request' in issue))
        .map(issue => this.mapIssue(issue));
    }

    const issues = await this.client.paginate<GitHubIssueResponse>(endpoint);
    return issues
      .filter(issue => !('pull_request' in issue))
      .map(issue => this.mapIssue(issue));
  }

  /**
   * Add labels to an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param labels - Labels to add
   */
  async addLabels(
    owner: string,
    repo: string,
    number: number,
    labels: string[]
  ): Promise<void> {
    await this.client.post(
      `/repos/${owner}/${repo}/issues/${number}/labels`,
      { labels }
    );
  }

  /**
   * Remove a label from an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param label - Label name to remove
   */
  async removeLabel(
    owner: string,
    repo: string,
    number: number,
    label: string
  ): Promise<void> {
    await this.client.delete(
      `/repos/${owner}/${repo}/issues/${number}/labels/${encodeURIComponent(label)}`
    );
  }

  /**
   * Set labels on an issue (replaces all existing labels)
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param labels - Labels to set
   */
  async setLabels(
    owner: string,
    repo: string,
    number: number,
    labels: string[]
  ): Promise<void> {
    await this.client.put(
      `/repos/${owner}/${repo}/issues/${number}/labels`,
      { labels }
    );
  }

  /**
   * Add assignees to an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param assignees - Usernames to assign
   */
  async addAssignees(
    owner: string,
    repo: string,
    number: number,
    assignees: string[]
  ): Promise<void> {
    await this.client.post(
      `/repos/${owner}/${repo}/issues/${number}/assignees`,
      { assignees }
    );
  }

  /**
   * Remove assignees from an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param assignees - Usernames to remove
   */
  async removeAssignees(
    owner: string,
    repo: string,
    number: number,
    assignees: string[]
  ): Promise<void> {
    await this.client.delete(
      `/repos/${owner}/${repo}/issues/${number}/assignees`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }

  /**
   * List comments on an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param options - Listing options
   * @returns Array of comments
   */
  async listComments(
    owner: string,
    repo: string,
    number: number,
    options?: { since?: Date; perPage?: number; page?: number }
  ): Promise<CommentInfo[]> {
    const params = new URLSearchParams();
    if (options?.since) params.set('since', options.since.toISOString());
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));

    const queryString = params.toString();
    const endpoint = `/repos/${owner}/${repo}/issues/${number}/comments${queryString ? `?${queryString}` : ''}`;

    if (options?.page) {
      const response = await this.client.get<GitHubCommentResponse[]>(endpoint);
      return response.data.map(comment => this.mapComment(comment));
    }

    const comments = await this.client.paginate<GitHubCommentResponse>(endpoint);
    return comments.map(comment => this.mapComment(comment));
  }

  /**
   * Update a comment
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param commentId - Comment ID
   * @param body - New comment body
   * @returns Updated comment
   */
  async updateComment(
    owner: string,
    repo: string,
    commentId: number,
    body: string
  ): Promise<CommentInfo> {
    const response = await this.client.patch<GitHubCommentResponse>(
      `/repos/${owner}/${repo}/issues/comments/${commentId}`,
      { body }
    );

    return this.mapComment(response.data);
  }

  /**
   * Delete a comment
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param commentId - Comment ID
   */
  async deleteComment(
    owner: string,
    repo: string,
    commentId: number
  ): Promise<void> {
    await this.client.delete(
      `/repos/${owner}/${repo}/issues/comments/${commentId}`
    );
  }

  /**
   * Lock an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   * @param reason - Lock reason
   */
  async lockIssue(
    owner: string,
    repo: string,
    number: number,
    reason?: 'off-topic' | 'too heated' | 'resolved' | 'spam'
  ): Promise<void> {
    const body: Record<string, unknown> = {};
    if (reason) body.lock_reason = reason;

    await this.client.put(
      `/repos/${owner}/${repo}/issues/${number}/lock`,
      body
    );
  }

  /**
   * Unlock an issue
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param number - Issue number
   */
  async unlockIssue(
    owner: string,
    repo: string,
    number: number
  ): Promise<void> {
    await this.client.delete(
      `/repos/${owner}/${repo}/issues/${number}/lock`
    );
  }

  /**
   * Map GitHub API issue response to IssueInfo
   */
  private mapIssue(data: GitHubIssueResponse): IssueInfo {
    return {
      number: data.number,
      title: data.title,
      body: data.body,
      state: data.state,
      labels: data.labels.map(label => this.mapLabel(label)),
      assignees: data.assignees.map(assignee => this.mapUser(assignee)),
      user: this.mapUser(data.user),
      htmlUrl: data.html_url,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  /**
   * Map GitHub API label to IssueLabel
   */
  private mapLabel(data: { id: number; name: string; color: string; description?: string }): IssueLabel {
    return {
      id: data.id,
      name: data.name,
      color: data.color,
      description: data.description,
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
   * Map GitHub API comment response to CommentInfo
   */
  private mapComment(data: GitHubCommentResponse): CommentInfo {
    return {
      id: data.id,
      body: data.body,
      user: this.mapUser(data.user),
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      htmlUrl: data.html_url,
    };
  }
}

/**
 * Create issues operations instance
 * @param client - GitHubClient instance
 * @returns IssuesOperations instance
 */
export function createIssuesOperations(client: GitHubClient): IssuesOperations {
  return new IssuesOperations(client);
}
