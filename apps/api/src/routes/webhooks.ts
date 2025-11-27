/**
 * GitHub Webhook Routes
 * Handles incoming webhook events from GitHub
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getAppConfig } from '../services/github/auth/index.js';
import { GitHubError, GitHubAuthError } from '../services/github/types.js';
import {
  parseWebhookHeaders,
  hasSignatureHeader,
  processWebhook,
  type WebhookResult,
} from '../services/github/webhooks/index.js';

/**
 * Register webhook routes
 * @param app - Fastify instance
 */
export async function webhookRoutes(app: FastifyInstance) {
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (_req, body, done) => {
      done(null, body);
    }
  );

  /**
   * POST /api/v1/webhooks/github
   * Receives and processes GitHub webhook events
   */
  app.post(
    '/api/v1/webhooks/github',
    {
      config: {
        rawBody: true,
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const requestId = request.id;
      const startTime = Date.now();

      try {
        const rawBody = request.body as Buffer;

        if (!rawBody || rawBody.length === 0) {
          request.log.warn({ requestId }, 'Empty webhook payload received');
          return reply.code(400).send({
            error: {
              code: 'INVALID_PAYLOAD',
              message: 'Empty or missing webhook payload',
              statusCode: 400,
              requestId,
              timestamp: new Date().toISOString(),
            },
          });
        }

        let headers;
        try {
          headers = parseWebhookHeaders(request.headers);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Invalid headers';
          request.log.warn({ requestId, error: errorMessage }, 'Invalid webhook headers');
          return reply.code(400).send({
            error: {
              code: 'INVALID_HEADERS',
              message: errorMessage,
              statusCode: 400,
              requestId,
              timestamp: new Date().toISOString(),
            },
          });
        }

        if (!hasSignatureHeader(headers)) {
          request.log.warn(
            { requestId, event: headers.event, delivery: headers.delivery },
            'Missing webhook signature'
          );
          return reply.code(401).send({
            error: {
              code: 'MISSING_SIGNATURE',
              message: 'Webhook signature is required',
              statusCode: 401,
              requestId,
              timestamp: new Date().toISOString(),
            },
          });
        }

        let config;
        try {
          config = getAppConfig();
        } catch (error) {
          if (error instanceof GitHubAuthError) {
            request.log.error(
              { requestId, error: error.message },
              'GitHub App not configured'
            );
            return reply.code(503).send({
              error: {
                code: 'SERVICE_UNAVAILABLE',
                message: 'Webhook processing service unavailable',
                statusCode: 503,
                requestId,
                timestamp: new Date().toISOString(),
              },
            });
          }
          throw error;
        }

        request.log.info(
          {
            requestId,
            event: headers.event,
            delivery: headers.delivery,
            payloadSize: rawBody.length,
          },
          'Processing webhook event'
        );

        let result: WebhookResult;
        try {
          result = await processWebhook(rawBody, headers, config.webhookSecret);
        } catch (error) {
          if (error instanceof GitHubError && error.code === 'WEBHOOK_ERROR') {
            request.log.warn(
              {
                requestId,
                event: headers.event,
                delivery: headers.delivery,
                error: error.message,
              },
              'Webhook signature verification failed'
            );
            return reply.code(401).send({
              error: {
                code: 'INVALID_SIGNATURE',
                message: 'Webhook signature verification failed',
                statusCode: 401,
                requestId,
                timestamp: new Date().toISOString(),
              },
            });
          }
          throw error;
        }

        const processingTime = Date.now() - startTime;

        request.log.info(
          {
            requestId,
            event: headers.event,
            delivery: headers.delivery,
            status: result.status,
            action: result.action,
            processingTimeMs: processingTime,
          },
          'Webhook processed successfully'
        );

        return reply.code(200).send({
          success: true,
          event: headers.event,
          delivery: headers.delivery,
          status: result.status,
          action: result.action,
          processingTimeMs: processingTime,
          timestamp: new Date().toISOString(),
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        request.log.error(
          {
            requestId,
            error: errorMessage,
            stack: error instanceof Error ? error.stack : undefined,
          },
          'Webhook processing failed'
        );

        return reply.code(500).send({
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An error occurred while processing the webhook',
            statusCode: 500,
            requestId,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * GET /api/v1/webhooks/github
   * Health check endpoint for webhook service
   */
  app.get('/api/v1/webhooks/github', async (_request: FastifyRequest, reply: FastifyReply) => {
    let configStatus = 'configured';
    try {
      getAppConfig();
    } catch {
      configStatus = 'not_configured';
    }

    return reply.code(200).send({
      service: 'github-webhooks',
      status: 'ok',
      configStatus,
      timestamp: new Date().toISOString(),
    });
  });
}
