# Multi-stage build for Sandbox Service (TypeScript)
FROM node:20-alpine AS base

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ git

COPY package.json tsconfig.json ./
RUN npm install

# Build stage
FROM base AS builder

COPY src ./src
RUN npm run build

# Development stage
FROM base AS development

COPY . .

EXPOSE 4002

CMD ["npm", "run", "dev"]

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Install runtime dependencies
RUN apk add --no-cache python3 bash git

COPY package.json ./
RUN npm install --production

# Copy built artifacts from builder stage
COPY --from=builder /app/dist ./dist

# Create workspaces directory
RUN mkdir -p /app/workspaces

EXPOSE 4002

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:4002/health || exit 1

CMD ["npm", "start"]
