# Multi-stage build for Sandbox Service
FROM node:20-alpine AS base

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ git

COPY package.json ./
RUN npm install

# Development stage
FROM base AS development

COPY . .

EXPOSE 3002

CMD ["npm", "start"]

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Install runtime dependencies
RUN apk add --no-cache python3 bash git

COPY package.json ./
RUN npm install --production

COPY . .

EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3002 || exit 1

CMD ["npm", "start"]
