/**
 * GitHub Webhook Event Handlers
 * Implements handlers for different GitHub webhook event types
 */

import type {
  WebhookEvent,
  WebhookPayload,
  PushEventPayload,
  PullRequestEventPayload,
  InstallationEventPayload,
  IssuesEventPayload,
  CommitInfo,
  RepositoryInfo,
} from '../types.js';

/**
 * Result status of webhook processing
 */
export type WebhookResultStatus = 'success' | 'skipped' | 'error';

/**
 * Result of processing a webhook event
 */
export interface WebhookResult {
  /** Processing status */
  status: WebhookResultStatus;
  /** Description of action taken */
  action: string;
  /** Event type that was processed */
  eventType: string;
  /** Optional error details */
  error?: {
    message: string;
    code?: string;
  };
  /** Optional additional data from processing */
  data?: Record<string, unknown>;
}

/**
 * Interface for webhook event handlers
 */
export interface WebhookHandler<T extends WebhookPayload = WebhookPayload> {
  /** Event types this handler supports */
  readonly eventTypes: string[];
  
  /**
   * Handle a webhook event
   * @param event - The webhook event to handle
   * @returns Result of processing
   */
  handle(event: WebhookEvent & { payload: T }): Promise<WebhookResult>;
  
  /**
   * Check if this handler can process the given event
   * @param eventType - The event type to check
   */
  canHandle(eventType: string): boolean;
}

/**
 * Base class for webhook handlers with common functionality
 */
abstract class BaseWebhookHandler<T extends WebhookPayload = WebhookPayload> 
  implements WebhookHandler<T> {
  abstract readonly eventTypes: string[];

  abstract handle(event: WebhookEvent & { payload: T }): Promise<WebhookResult>;

  canHandle(eventType: string): boolean {
    return this.eventTypes.includes(eventType);
  }

  protected createResult(
    status: WebhookResultStatus,
    action: string,
    eventType: string,
    data?: Record<string, unknown>,
    error?: { message: string; code?: string }
  ): WebhookResult {
    return {
      status,
      action,
      eventType,
      ...(data && { data }),
      ...(error && { error }),
    };
  }
}

/**
 * Handler for push events
 * Extracts commit information and changed files
 */
export class PushEventHandler extends BaseWebhookHandler<PushEventPayload> {
  readonly eventTypes = ['push'];

  async handle(event: WebhookEvent & { payload: PushEventPayload }): Promise<WebhookResult> {
    const { payload } = event;

    if (payload.deleted) {
      return this.createResult('skipped', 'Branch deleted, no action taken', 'push', {
        ref: payload.ref,
        deleted: true,
      });
    }

    const branch = payload.ref.replace('refs/heads/', '');
    const commits = payload.commits || [];
    const repository = payload.repository;

    const commitSummary = commits.map((commit: CommitInfo) => ({
      sha: commit.sha.substring(0, 7),
      message: commit.message.split('\n')[0],
      author: commit.author.name,
    }));

    return this.createResult('success', `Processed push to ${branch}`, 'push', {
      branch,
      commitCount: commits.length,
      repository: repository ? {
        name: repository.name,
        fullName: repository.fullName,
        owner: repository.owner.login,
      } : undefined,
      commits: commitSummary,
      headCommit: payload.headCommit ? {
        sha: payload.headCommit.sha.substring(0, 7),
        message: payload.headCommit.message.split('\n')[0],
      } : undefined,
      pusher: payload.pusher,
      forced: payload.forced,
      created: payload.created,
    });
  }
}

/**
 * Handler for pull request events
 * Handles PR opened, closed, merged, synchronized
 */
export class PullRequestEventHandler extends BaseWebhookHandler<PullRequestEventPayload> {
  readonly eventTypes = ['pull_request'];

  async handle(event: WebhookEvent & { payload: PullRequestEventPayload }): Promise<WebhookResult> {
    const { payload } = event;
    const { action, pullRequest, number } = payload;
    const repository = payload.repository;

    const validActions = ['opened', 'closed', 'reopened', 'synchronize', 'edited'];
    if (!validActions.includes(action)) {
      return this.createResult('skipped', `Skipped action: ${action}`, 'pull_request', {
        action,
        number,
      });
    }

    let actionDescription: string;
    switch (action) {
      case 'opened':
        actionDescription = `PR #${number} opened: ${pullRequest.title}`;
        break;
      case 'closed':
        actionDescription = pullRequest.merged
          ? `PR #${number} merged`
          : `PR #${number} closed without merge`;
        break;
      case 'reopened':
        actionDescription = `PR #${number} reopened`;
        break;
      case 'synchronize':
        actionDescription = `PR #${number} updated with new commits`;
        break;
      case 'edited':
        actionDescription = `PR #${number} edited`;
        break;
      default:
        actionDescription = `PR #${number} ${action}`;
    }

    return this.createResult('success', actionDescription, 'pull_request', {
      action,
      number,
      title: pullRequest.title,
      state: pullRequest.state,
      merged: pullRequest.merged,
      draft: pullRequest.draft,
      head: {
        ref: pullRequest.head.ref,
        sha: pullRequest.head.sha.substring(0, 7),
      },
      base: {
        ref: pullRequest.base.ref,
        sha: pullRequest.base.sha.substring(0, 7),
      },
      repository: repository ? {
        name: repository.name,
        fullName: repository.fullName,
        owner: repository.owner.login,
      } : undefined,
      user: pullRequest.user.login,
    });
  }
}

/**
 * Handler for installation events
 * Handles installed, uninstalled, suspend, unsuspend
 */
export class InstallationEventHandler extends BaseWebhookHandler<InstallationEventPayload> {
  readonly eventTypes = ['installation', 'installation_repositories'];

  async handle(event: WebhookEvent & { payload: InstallationEventPayload }): Promise<WebhookResult> {
    const { payload } = event;
    const { action, installation, repositories } = payload;

    let actionDescription: string;
    switch (action) {
      case 'created':
        actionDescription = `App installed for ${installation.account.login}`;
        break;
      case 'deleted':
        actionDescription = `App uninstalled from ${installation.account.login}`;
        break;
      case 'suspend':
        actionDescription = `App suspended for ${installation.account.login}`;
        break;
      case 'unsuspend':
        actionDescription = `App unsuspended for ${installation.account.login}`;
        break;
      case 'new_permissions_accepted':
        actionDescription = `New permissions accepted for ${installation.account.login}`;
        break;
      default:
        actionDescription = `Installation ${action} for ${installation.account.login}`;
    }

    const repositoryNames = repositories?.map((repo: RepositoryInfo) => repo.name) || [];

    return this.createResult('success', actionDescription, 'installation', {
      action,
      installationId: installation.id,
      account: {
        id: installation.account.id,
        login: installation.account.login,
        type: installation.account.type,
      },
      repositorySelection: installation.repositorySelection,
      permissions: installation.permissions,
      repositories: repositoryNames,
    });
  }
}

/**
 * Handler for issues events
 * Handles opened, closed, edited, labeled
 */
export class IssuesEventHandler extends BaseWebhookHandler<IssuesEventPayload> {
  readonly eventTypes = ['issues'];

  async handle(event: WebhookEvent & { payload: IssuesEventPayload }): Promise<WebhookResult> {
    const { payload } = event;
    const { action, issue, label } = payload;
    const repository = payload.repository;

    const validActions = ['opened', 'closed', 'edited', 'reopened', 'labeled', 'unlabeled'];
    if (!validActions.includes(action)) {
      return this.createResult('skipped', `Skipped action: ${action}`, 'issues', {
        action,
        number: issue.number,
      });
    }

    let actionDescription: string;
    switch (action) {
      case 'opened':
        actionDescription = `Issue #${issue.number} opened: ${issue.title}`;
        break;
      case 'closed':
        actionDescription = `Issue #${issue.number} closed`;
        break;
      case 'reopened':
        actionDescription = `Issue #${issue.number} reopened`;
        break;
      case 'edited':
        actionDescription = `Issue #${issue.number} edited`;
        break;
      case 'labeled':
        actionDescription = `Label '${label?.name}' added to issue #${issue.number}`;
        break;
      case 'unlabeled':
        actionDescription = `Label '${label?.name}' removed from issue #${issue.number}`;
        break;
      default:
        actionDescription = `Issue #${issue.number} ${action}`;
    }

    return this.createResult('success', actionDescription, 'issues', {
      action,
      number: issue.number,
      title: issue.title,
      state: issue.state,
      labels: issue.labels.map(l => l.name),
      repository: repository ? {
        name: repository.name,
        fullName: repository.fullName,
        owner: repository.owner.login,
      } : undefined,
      user: issue.user.login,
      label: label ? {
        name: label.name,
        color: label.color,
      } : undefined,
    });
  }
}

/**
 * Default handler for unrecognized events
 */
class DefaultHandler extends BaseWebhookHandler {
  readonly eventTypes: string[] = [];

  canHandle(_eventType: string): boolean {
    return true;
  }

  async handle(event: WebhookEvent): Promise<WebhookResult> {
    return this.createResult('skipped', `No handler for event type: ${event.name}`, event.name, {
      eventId: event.id,
      action: event.payload.action,
    });
  }
}

/**
 * Webhook event dispatcher
 * Routes events to appropriate handlers
 */
export class WebhookDispatcher {
  private handlers: WebhookHandler[] = [];
  private defaultHandler: DefaultHandler;

  constructor() {
    this.defaultHandler = new DefaultHandler();
    this.registerDefaultHandlers();
  }

  /**
   * Register default event handlers
   */
  private registerDefaultHandlers(): void {
    this.register(new PushEventHandler());
    this.register(new PullRequestEventHandler());
    this.register(new InstallationEventHandler());
    this.register(new IssuesEventHandler());
  }

  /**
   * Register a custom event handler
   * @param handler - Handler to register
   */
  register(handler: WebhookHandler): void {
    this.handlers.push(handler);
  }

  /**
   * Dispatch an event to the appropriate handler
   * @param event - Webhook event to dispatch
   * @returns Result from the handler
   */
  async dispatch(event: WebhookEvent): Promise<WebhookResult> {
    const handler = this.handlers.find(h => h.canHandle(event.name));

    if (handler) {
      try {
        return await handler.handle(event);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return {
          status: 'error',
          action: `Handler error for ${event.name}`,
          eventType: event.name,
          error: {
            message: errorMessage,
            code: 'HANDLER_ERROR',
          },
        };
      }
    }

    return this.defaultHandler.handle(event);
  }

  /**
   * Get list of supported event types
   */
  getSupportedEventTypes(): string[] {
    const types = new Set<string>();
    for (const handler of this.handlers) {
      for (const eventType of handler.eventTypes) {
        types.add(eventType);
      }
    }
    return Array.from(types);
  }
}

/**
 * Singleton dispatcher instance
 */
let dispatcherInstance: WebhookDispatcher | null = null;

/**
 * Get the singleton webhook dispatcher instance
 */
export function getWebhookDispatcher(): WebhookDispatcher {
  if (!dispatcherInstance) {
    dispatcherInstance = new WebhookDispatcher();
  }
  return dispatcherInstance;
}

/**
 * Reset the dispatcher instance (useful for testing)
 */
export function resetWebhookDispatcher(): void {
  dispatcherInstance = null;
}
