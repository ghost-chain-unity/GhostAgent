import type { FastifyInstance } from 'fastify';
import type { FastifyRequest, FastifyReply } from 'fastify';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async (_request: FastifyRequest, _reply: FastifyReply) => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: 'ok',
        cache: 'ok',
        llm: 'ok',
        storage: 'ok',
      },
    };
  });
}
