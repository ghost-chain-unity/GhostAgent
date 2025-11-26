# Multi-stage build for Next.js Frontend
FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies
COPY pnpm-lock.yaml ./
RUN npm install -g pnpm@9 && pnpm fetch

# Development stage
FROM base AS development

COPY . .
RUN pnpm install --offline

EXPOSE 5000

ENV NEXT_TELEMETRY_DISABLED=1

CMD ["pnpm", "dev"]

# Build stage
FROM base AS builder

COPY . .
RUN pnpm install --offline && \
    pnpm build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm install -g pnpm@9

COPY pnpm-lock.yaml ./
RUN pnpm fetch --prod

COPY --from=builder /app/apps/studio/.next ./apps/studio/.next
COPY --from=builder /app/apps/studio/public ./apps/studio/public
COPY --from=builder /app/apps/studio/package.json ./apps/studio/package.json
COPY package.json pnpm-workspace.yaml ./

RUN pnpm install --offline --prod

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:5000 || exit 1

CMD ["cd apps/studio && pnpm start"]
