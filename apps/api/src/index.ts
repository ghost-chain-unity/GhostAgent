import Fastify from 'fastify';
import 'dotenv/config';
import { createLogger, setupLogger } from './middleware/logger.js';
import { setupCors } from './middleware/cors.js';
import { setupErrorHandler } from './middleware/error.js';
import { setupApiKeyAuth, setupJwtAuth } from './middleware/auth.js';
import { 
  setupGlobalRateLimit, 
  createRateLimitMiddleware, 
  RateLimitPresets,
  getGlobalStore 
} from './middleware/rateLimit.js';
import { initializeDb } from './db/index.js';
import { healthRoutes } from './routes/health.js';
import { projectRoutes } from './routes/projects.js';
import { fileRoutes } from './routes/files.js';
import { generateRoutes } from './routes/generate.js';
import { modelRoutes } from './routes/models.js';
import { apiKeyRoutes } from './routes/api-keys.js';
import { templateRoutes } from './routes/templates.js';
import { webhookRoutes } from './routes/webhooks.js';
import { cacheRoutes } from './routes/cache.js';
import { githubRoutes } from './routes/github/index.js';
import { storageRoutes } from './routes/storage.js';
import { sandboxRoutes } from './routes/sandbox.js';

const PORT = parseInt(process.env.PORT ?? '3001');
const HOST = process.env.HOST ?? '0.0.0.0';
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://localhost/ghost_agent';
const API_VERSION = 'v1';

async function start() {
  const app = Fastify({
    requestIdLogLabel: 'reqId',
    disableRequestLogging: false,
    logger: true,
  });
  const logger = createLogger();

  try {
    // Setup middleware in order
    await setupLogger(app, logger);
    await setupCors(app);
    setupErrorHandler(app);
    await setupApiKeyAuth(app);
    await setupJwtAuth(app);

    // Setup global rate limiting (adaptive: uses authenticated limits for API key/JWT users)
    await setupGlobalRateLimit(app);

    // Initialize database
    try {
      initializeDb(DATABASE_URL);
      logger.info('✅ Database initialized');
    } catch (error) {
      logger.warn('⚠️ Database connection failed - running in mock mode', error);
    }

    // Register routes with API versioning
    await healthRoutes(app);
    await projectRoutes(app);
    await fileRoutes(app);
    await generateRoutes(app);
    await modelRoutes(app);
    await apiKeyRoutes(app);
    await templateRoutes(app);
    await webhookRoutes(app);
    await cacheRoutes(app);
    await githubRoutes(app);
    await app.register(storageRoutes, { prefix: '/api/v1/storage' });
    await sandboxRoutes(app);

    // Add API info endpoint
    app.get('/api/info', async () => ({
      name: 'Ghost Agent API',
      version: API_VERSION,
      status: 'operational',
      timestamp: new Date().toISOString(),
    }));

    // Start server
    await app.listen({ port: PORT, host: HOST });
    logger.info(`🚀 API server running at http://${HOST}:${PORT}/api/${API_VERSION}`);
    logger.info(`📊 Health check: http://${HOST}:${PORT}/api/v1/health`);
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
}

start();
