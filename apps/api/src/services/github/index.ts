/**
 * GitHub Service Module
 * Core service for GitHub App integration
 */

export * from './types.js';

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
  GitHubAuth,
  getDefaultAuth,
  resetDefaultAuth,
} from './auth/index.js';

export {
  verifyWebhookSignature,
  verifyWebhookWithHeaders,
  parseWebhookHeaders,
  hasSignatureHeader,
  processWebhook,
  createWebhookEvent,
  PushEventHandler,
  PullRequestEventHandler,
  InstallationEventHandler,
  IssuesEventHandler,
  WebhookDispatcher,
  getWebhookDispatcher,
  resetWebhookDispatcher,
  type WebhookHeaders,
  type WebhookResult,
  type WebhookResultStatus,
  type WebhookHandler,
} from './webhooks/index.js';

export {
  GitHubClient,
  createGitHubClient,
  GitHubOperations,
  createGitHubOperations,
  RepositoryOperations,
  createRepositoryOperations,
  BranchOperations,
  createBranchOperations,
  CommitOperations,
  createCommitOperations,
  PullRequestOperations,
  createPullRequestOperations,
  IssuesOperations,
  createIssuesOperations,
  type RateLimitInfo,
  type RequestOptions,
  type GitHubResponse,
  type PaginationInfo,
  type ListRepoOptions,
  type FileContent,
  type DirectoryEntry,
  type CreateCommitOptions,
  type CommitFilesOptions,
  type CommitResult,
  type CreatePROptions,
  type UpdatePROptions,
  type MergeOptions,
  type MergeResult,
  type ListPROptions,
  type CreateIssueOptions,
  type UpdateIssueOptions,
  type ListIssueOptions,
  type CommentInfo,
} from './operations/index.js';
