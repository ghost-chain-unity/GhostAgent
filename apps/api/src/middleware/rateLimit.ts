import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

/**
 * Rate limiting configuration
 * Ready for Dragonfly integration in Phase 2.4
 */
export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

/**
 * Default rate limit configurations for different API endpoints
 */
export const RateLimitPresets = {
  // Public endpoints - higher limits
  public: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
  } as RateLimitConfig,

  // Authenticated endpoints - moderate limits
  authenticated: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
  } as RateLimitConfig,

  // Strict limits for expensive operations
  generation: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 5,
  } as RateLimitConfig,

  // File upload limits
  upload: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
  } as RateLimitConfig,
};

/**
 * Rate limiting middleware (placeholder for Dragonfly integration)
 * Will be implemented in Phase 2.4 with actual Dragonfly backend
 */
export function createRateLimitMiddleware(config: RateLimitConfig) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    // TODO: Implement Dragonfly-backed rate limiting in Phase 2.4
    // For now, this is a placeholder that allows all requests
    // The middleware will be enhanced to track:
    // - Requests per IP
    // - Requests per API key
    // - Requests per user
  };
}

/**
 * Setup rate limiting middleware for specific routes
 * Example: app.register(setupRateLimiting, { preset: 'public' })
 */
export async function setupRateLimiting(
  app: FastifyInstance,
  options: { preset: keyof typeof RateLimitPresets }
) {
  const config = RateLimitPresets[options.preset];

  app.addHook('preHandler', async (request, reply) => {
    // Placeholder hook - actual implementation in Phase 2.4
    // Will check Dragonfly for rate limit status
  });
}
