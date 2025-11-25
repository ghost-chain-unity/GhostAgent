import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export async function setupCors(app: FastifyInstance) {
  await app.register(require('@fastify/cors'), {
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  });
}
