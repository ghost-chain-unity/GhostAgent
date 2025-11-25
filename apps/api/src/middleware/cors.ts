import { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';

export async function setupCors(app: FastifyInstance) {
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  });
}
