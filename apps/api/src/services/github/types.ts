/**
 * GitHub Service Types
 * Core type definitions for GitHub App integration
 */

export type GitHubErrorCode =
  | 'AUTH_ERROR'
  | 'API_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'WEBHOOK_ERROR'
  | 'INSTALLATION_ERROR';

/**
 * GitHub App configuration
 */
export interface GitHubAppConfig {
  appId: string;
  privateKey: string;
  webhookSecret: string;
}

/**
 * Installation access token from GitHub
 */
export interface InstallationToken {
  token: string;
  expiresAt: Date;
  permissions: Record<string, string>;
  repositorySelection: 'all' | 'selected';
  repositoryIds?: number[];
}

/**
 * Webhook event received from GitHub
 */
export interface WebhookEvent {
  id: string;
  name: string;
  payload: WebhookPayload;
  signature: string;
  timestamp: Date;
}

/**
 * GitHub user information
 */
export interface GitHubUser {
  id: number;
  login: string;
  type: 'User' | 'Bot' | 'Organization';
  avatarUrl?: string;
}

/**
 * GitHub installation information
 */
export interface GitHubInstallation {
  id: number;
  account: GitHubUser;
  repositorySelection: 'all' | 'selected';
  permissions: Record<string, string>;
}

/**
 * Generic webhook payload structure
 */
export interface WebhookPayload {
  action?: string;
  sender: GitHubUser;
  repository?: RepositoryInfo;
  installation?: GitHubInstallation;
}

/**
 * Repository information
 */
export interface RepositoryInfo {
  id: number;
  name: string;
  fullName: string;
  owner: GitHubUser;
  defaultBranch: string;
  private: boolean;
  htmlUrl?: string;
  cloneUrl?: string;
  sshUrl?: string;
}

/**
 * Git reference (branch/tag head)
 */
export interface GitRef {
  ref: string;
  sha: string;
}

/**
 * Pull request information
 */
export interface PullRequestInfo {
  number: number;
  title: string;
  body: string | null;
  head: GitRef;
  base: GitRef;
  state: 'open' | 'closed';
  merged: boolean;
  mergedAt?: Date;
  draft?: boolean;
  user: GitHubUser;
  htmlUrl?: string;
}

/**
 * Commit author information
 */
export interface CommitAuthor {
  name: string;
  email: string;
  date?: Date;
}

/**
 * Commit information
 */
export interface CommitInfo {
  sha: string;
  message: string;
  author: CommitAuthor;
  timestamp: Date;
  url?: string;
}

/**
 * File change for commits
 */
export interface FileChange {
  path: string;
  content: string;
  mode: '100644' | '100755' | '120000' | '160000' | '040000';
  encoding: 'utf-8' | 'base64';
}

/**
 * Branch information
 */
export interface BranchInfo {
  name: string;
  sha: string;
  protected: boolean;
}

/**
 * Issue label
 */
export interface IssueLabel {
  id: number;
  name: string;
  color: string;
  description?: string;
}

/**
 * Issue information
 */
export interface IssueInfo {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  labels: IssueLabel[];
  assignees: GitHubUser[];
  user: GitHubUser;
  htmlUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Push event payload
 */
export interface PushEventPayload extends WebhookPayload {
  ref: string;
  before: string;
  after: string;
  created: boolean;
  deleted: boolean;
  forced: boolean;
  commits: CommitInfo[];
  headCommit: CommitInfo | null;
  pusher: {
    name: string;
    email: string;
  };
}

/**
 * Pull request event payload
 */
export interface PullRequestEventPayload extends WebhookPayload {
  action: 'opened' | 'closed' | 'reopened' | 'synchronize' | 'edited' | 'review_requested' | 'review_request_removed' | 'labeled' | 'unlabeled' | 'assigned' | 'unassigned';
  number: number;
  pullRequest: PullRequestInfo;
}

/**
 * Installation event payload
 */
export interface InstallationEventPayload extends WebhookPayload {
  action: 'created' | 'deleted' | 'suspend' | 'unsuspend' | 'new_permissions_accepted';
  installation: GitHubInstallation;
  repositories?: RepositoryInfo[];
}

/**
 * Issues event payload
 */
export interface IssuesEventPayload extends WebhookPayload {
  action: 'opened' | 'edited' | 'deleted' | 'closed' | 'reopened' | 'labeled' | 'unlabeled' | 'assigned' | 'unassigned' | 'milestoned' | 'demilestoned';
  issue: IssueInfo;
  label?: IssueLabel;
  assignee?: GitHubUser;
}

/**
 * Base GitHub error class
 */
export class GitHubError extends Error {
  readonly code: GitHubErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: GitHubErrorCode,
    statusCode: number = 500,
    retryable: boolean = false,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'GitHubError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }
}

/**
 * Authentication-related GitHub error
 */
export class GitHubAuthError extends GitHubError {
  constructor(
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message, 'AUTH_ERROR', 401, false, details);
    this.name = 'GitHubAuthError';
  }

  static invalidCredentials(message: string = 'Invalid GitHub App credentials'): GitHubAuthError {
    return new GitHubAuthError(message);
  }

  static tokenExpired(message: string = 'Installation token has expired'): GitHubAuthError {
    return new GitHubAuthError(message);
  }

  static missingConfig(field: string): GitHubAuthError {
    return new GitHubAuthError(`Missing required configuration: ${field}`);
  }
}

/**
 * API-related GitHub error
 */
export class GitHubApiError extends GitHubError {
  readonly endpoint?: string;
  readonly method?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    retryable: boolean = false,
    details?: Record<string, unknown> & { endpoint?: string; method?: string }
  ) {
    super(message, 'API_ERROR', statusCode, retryable, details);
    this.name = 'GitHubApiError';
    this.endpoint = details?.endpoint;
    this.method = details?.method;
  }

  static notFound(resource: string, details?: Record<string, unknown>): GitHubApiError {
    return new GitHubApiError(`Resource not found: ${resource}`, 404, false, details);
  }

  static serverError(message: string): GitHubApiError {
    return new GitHubApiError(message, 500, true);
  }

  static badRequest(message: string, details?: Record<string, unknown>): GitHubApiError {
    return new GitHubApiError(message, 400, false, details);
  }
}

/**
 * Rate limit exceeded error
 */
export class GitHubRateLimitError extends GitHubError {
  readonly resetAt: Date;
  readonly limit: number;
  readonly remaining: number;

  constructor(
    message: string,
    resetAt: Date,
    limit: number,
    remaining: number
  ) {
    super(message, 'RATE_LIMIT_ERROR', 429, true, {
      resetAt: resetAt.toISOString(),
      limit,
      remaining,
    });
    this.name = 'GitHubRateLimitError';
    this.resetAt = resetAt;
    this.limit = limit;
    this.remaining = remaining;
  }

  static fromHeaders(headers: Record<string, string>): GitHubRateLimitError {
    const limit = parseInt(headers['x-ratelimit-limit'] || '60', 10);
    const remaining = parseInt(headers['x-ratelimit-remaining'] || '0', 10);
    const resetTimestamp = parseInt(headers['x-ratelimit-reset'] || '0', 10);
    const resetAt = new Date(resetTimestamp * 1000);

    return new GitHubRateLimitError(
      `Rate limit exceeded. Resets at ${resetAt.toISOString()}`,
      resetAt,
      limit,
      remaining
    );
  }

  getRetryAfterMs(): number {
    return Math.max(0, this.resetAt.getTime() - Date.now());
  }
}
