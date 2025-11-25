import Fastify from 'fastify';
import dotenv from 'dotenv';
import { createLogger, setupLogger } from './middleware/logger.js';
import { setupCors } from './middleware/cors.js';
import { setupErrorHandler } from './middleware/error.js';
import { initializeDb } from './db/index.js';
import { healthRoutes } from './routes/health.js';
import { projectRoutes } from './routes/projects.js';
import { generateRoutes } from './routes/generate.js';
import { modelRoutes } from './routes/models.js';

dotenv.config();

const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || '127.0.0.1';
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://localhost/ghost_agent';

async function start() {
  const app = Fastify({ requestIdLogLabel: 'reqId', disableRequestLogging: false });
  const logger = createLogger();

  try {
    // Setup middleware
    await setupLogger(app, logger);
    await setupCors(app);
    setupErrorHandler(app);

    // Initialize database
    try {
      initializeDb(DATABASE_URL);
      logger.info('Database initialized');
    } catch (error) {
      logger.warn('Database connection failed - running in mock mode', error);
    }

    // Register routes
    await healthRoutes(app);
    await projectRoutes(app);
    await generateRoutes(app);
    await modelRoutes(app);

    // Start server
    await app.listen({ port: PORT, host: HOST });
    logger.info(`🚀 API server running at http://${HOST}:${PORT}`);
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
}

start();
