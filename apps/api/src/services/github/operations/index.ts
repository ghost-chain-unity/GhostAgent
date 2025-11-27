/**
 * GitHub Operations Module
 * Exports all GitHub API operation classes and provides a unified interface
 */

import { GitHubClient } from './client.js';
import { RepositoryOperations } from './repository.js';
import { BranchOperations } from './branch.js';
import { CommitOperations } from './commit.js';
import { PullRequestOperations } from './pull-request.js';
import { IssuesOperations } from './issues.js';
import type { RateLimitInfo } from './client.js';

export {
  GitHubClient,
  createGitHubClient,
  type RateLimitInfo,
  type RequestOptions,
  type GitHubResponse,
  type PaginationInfo,
} from './client.js';

export {
  RepositoryOperations,
  createRepositoryOperations,
  type ListRepoOptions,
  type FileContent,
  type DirectoryEntry,
} from './repository.js';

export {
  BranchOperations,
  createBranchOperations,
} from './branch.js';

export {
  CommitOperations,
  createCommitOperations,
  type CreateCommitOptions,
  type CommitFilesOptions,
  type CommitResult,
} from './commit.js';

export {
  PullRequestOperations,
  createPullRequestOperations,
  type CreatePROptions,
  type UpdatePROptions,
  type MergeOptions,
  type MergeResult,
  type ListPROptions,
} from './pull-request.js';

export {
  IssuesOperations,
  createIssuesOperations,
  type CreateIssueOptions,
  type UpdateIssueOptions,
  type ListIssueOptions,
  type CommentInfo,
} from './issues.js';

/**
 * GitHubOperations
 * Unified class providing access to all GitHub API operations
 */
export class GitHubOperations {
  public readonly client: GitHubClient;
  public readonly repositories: RepositoryOperations;
  public readonly branches: BranchOperations;
  public readonly commits: CommitOperations;
  public readonly pullRequests: PullRequestOperations;
  public readonly issues: IssuesOperations;

  /**
   * Create a new GitHubOperations instance
   * @param token - GitHub access token (installation token or personal access token)
   */
  constructor(token: string) {
    this.client = new GitHubClient(token);
    this.repositories = new RepositoryOperations(this.client);
    this.branches = new BranchOperations(this.client);
    this.commits = new CommitOperations(this.client);
    this.pullRequests = new PullRequestOperations(this.client);
    this.issues = new IssuesOperations(this.client);
  }

  /**
   * Get current rate limit information
   * @returns Rate limit info or null if no requests made
   */
  getRateLimit(): RateLimitInfo | null {
    return this.client.getRateLimit();
  }
}

/**
 * Create a GitHubOperations instance
 * Factory function for creating a fully configured GitHub operations client
 * @param token - GitHub access token
 * @returns Configured GitHubOperations instance
 */
export function createGitHubOperations(token: string): GitHubOperations {
  return new GitHubOperations(token);
}
