# Multi-stage build for Fastify API
FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies
COPY pnpm-lock.yaml ./
RUN npm install -g pnpm@9 && pnpm fetch

# Development stage
FROM base AS development

COPY . .
RUN pnpm install --offline

EXPOSE 3001

CMD ["pnpm", "dev"]

# Production stage
FROM base AS production

WORKDIR /app

ENV NODE_ENV=production
ENV STORAGE_DIR=/data/storage

RUN npm install -g pnpm@9 && \
    mkdir -p /data/storage

COPY pnpm-lock.yaml ./
RUN pnpm fetch --prod

COPY . .
RUN pnpm install --offline --prod

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3001/api/v1/health || exit 1

CMD ["pnpm", "start"]
