/**
 * GitHub Webhooks Module
 * Entry point for webhook processing functionality
 */

export {
  verifyWebhookSignature,
  verifyWebhookWithHeaders,
  parseWebhookHeaders,
  hasSignatureHeader,
  type WebhookHeaders,
} from './verification.js';

export {
  type WebhookResult,
  type WebhookResultStatus,
  type WebhookHandler,
  PushEventHandler,
  PullRequestEventHandler,
  InstallationEventHandler,
  IssuesEventHandler,
  WebhookDispatcher,
  getWebhookDispatcher,
  resetWebhookDispatcher,
} from './handlers.js';

import type { WebhookEvent } from '../types.js';
import type { WebhookHeaders } from './verification.js';
import type { WebhookResult } from './handlers.js';
import { verifyWebhookWithHeaders } from './verification.js';
import { getWebhookDispatcher } from './handlers.js';
import { GitHubError } from '../types.js';

/**
 * Process a raw webhook payload
 * Verifies signature and dispatches to appropriate handler
 * 
 * @param rawPayload - Raw webhook payload as Buffer
 * @param headers - Parsed webhook headers
 * @param secret - Webhook secret for verification
 * @returns Processing result
 * @throws GitHubError if verification fails
 */
export async function processWebhook(
  rawPayload: Buffer,
  headers: WebhookHeaders,
  secret: string
): Promise<WebhookResult> {
  if (!verifyWebhookWithHeaders(rawPayload, headers, secret)) {
    throw new GitHubError(
      'Invalid webhook signature',
      'WEBHOOK_ERROR',
      401,
      false,
      { event: headers.event, delivery: headers.delivery }
    );
  }

  const payload = JSON.parse(rawPayload.toString('utf-8'));

  const event: WebhookEvent = {
    id: headers.delivery,
    name: headers.event,
    payload,
    signature: headers.signature256 || headers.signature || '',
    timestamp: new Date(),
  };

  const dispatcher = getWebhookDispatcher();
  return dispatcher.dispatch(event);
}

/**
 * Create a webhook event object from raw data
 * Does not perform verification (call verifyWebhookWithHeaders first)
 * 
 * @param rawPayload - Raw webhook payload
 * @param headers - Parsed webhook headers
 * @returns Webhook event object
 */
export function createWebhookEvent(
  rawPayload: Buffer | string,
  headers: WebhookHeaders
): WebhookEvent {
  const payloadString = Buffer.isBuffer(rawPayload) 
    ? rawPayload.toString('utf-8') 
    : rawPayload;
  
  const payload = JSON.parse(payloadString);

  return {
    id: headers.delivery,
    name: headers.event,
    payload,
    signature: headers.signature256 || headers.signature || '',
    timestamp: new Date(),
  };
}
