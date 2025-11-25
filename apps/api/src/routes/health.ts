import { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async (request, reply) => {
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
