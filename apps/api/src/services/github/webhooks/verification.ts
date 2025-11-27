/**
 * GitHub Webhook Verification
 * Handles webhook signature verification and header parsing
 */

import crypto from 'crypto';

/**
 * Parsed webhook headers from GitHub
 */
export interface WebhookHeaders {
  /** The event type (e.g., 'push', 'pull_request') */
  event: string;
  /** Unique delivery ID for this webhook */
  delivery: string;
  /** Legacy SHA-1 signature (X-Hub-Signature) */
  signature?: string;
  /** SHA-256 signature (X-Hub-Signature-256) */
  signature256?: string;
}

/**
 * Verify webhook signature using HMAC-SHA256
 * Uses constant-time comparison to prevent timing attacks
 * 
 * @param payload - Raw webhook payload as string or Buffer
 * @param signature - Signature from X-Hub-Signature-256 header (sha256=...)
 * @param secret - Webhook secret configured in GitHub App
 * @returns true if signature is valid, false otherwise
 */
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string
): boolean {
  if (!signature || !secret) {
    return false;
  }

  const payloadBuffer = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf-8');
  
  let algorithm: string;
  let expectedSignature: string;

  if (signature.startsWith('sha256=')) {
    algorithm = 'sha256';
    expectedSignature = signature.slice(7);
  } else if (signature.startsWith('sha1=')) {
    algorithm = 'sha1';
    expectedSignature = signature.slice(5);
  } else {
    return false;
  }

  const hmac = crypto.createHmac(algorithm, secret);
  hmac.update(payloadBuffer);
  const computedSignature = hmac.digest('hex');

  try {
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    const computedBuffer = Buffer.from(computedSignature, 'hex');

    if (expectedBuffer.length !== computedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, computedBuffer);
  } catch {
    return false;
  }
}

/**
 * Verify webhook signature using SHA-256 (preferred)
 * Falls back to SHA-1 if SHA-256 signature is not available
 * 
 * @param payload - Raw webhook payload
 * @param headers - Parsed webhook headers
 * @param secret - Webhook secret
 * @returns true if signature is valid
 */
export function verifyWebhookWithHeaders(
  payload: string | Buffer,
  headers: WebhookHeaders,
  secret: string
): boolean {
  if (headers.signature256) {
    return verifyWebhookSignature(payload, headers.signature256, secret);
  }
  
  if (headers.signature) {
    return verifyWebhookSignature(payload, headers.signature, secret);
  }
  
  return false;
}

/**
 * Parse webhook headers from incoming request
 * Handles case-insensitive header names
 * 
 * @param headers - Raw headers from HTTP request
 * @returns Parsed WebhookHeaders object
 * @throws Error if required headers are missing
 */
export function parseWebhookHeaders(
  headers: Record<string, string | string[] | undefined>
): WebhookHeaders {
  const normalizedHeaders: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(headers)) {
    const normalizedKey = key.toLowerCase();
    normalizedHeaders[normalizedKey] = Array.isArray(value) ? value[0] : (value || '');
  }

  const event = normalizedHeaders['x-github-event'];
  const delivery = normalizedHeaders['x-github-delivery'];
  const signature = normalizedHeaders['x-hub-signature'];
  const signature256 = normalizedHeaders['x-hub-signature-256'];

  if (!event) {
    throw new Error('Missing required header: X-GitHub-Event');
  }

  if (!delivery) {
    throw new Error('Missing required header: X-GitHub-Delivery');
  }

  return {
    event,
    delivery,
    signature: signature || undefined,
    signature256: signature256 || undefined,
  };
}

/**
 * Check if the webhook has a valid signature header
 * 
 * @param headers - Parsed webhook headers
 * @returns true if at least one signature header is present
 */
export function hasSignatureHeader(headers: WebhookHeaders): boolean {
  return Boolean(headers.signature256 || headers.signature);
}
