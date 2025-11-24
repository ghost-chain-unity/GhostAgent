# 01 - Getting Started

This document walks through initial setup for the monorepo (local dev and deploy).

1. Install prerequisites:
   - Node 20+, pnpm, Docker, Docker Compose
2. Copy .env.example to .env and fill values.
3. Install dependencies at repository root:
```bash
pnpm install
```
4. Run local services needed for development:
```bash
# start TGI + Agent via docker-compose (optional)
docker compose -f infra/docker-compose.yml up --build
# In separate shells:
pnpm --filter apps/api dev
pnpm --filter apps/studio dev
pnpm --filter services/sandbox start
```
5. Visit:
   - Studio: http://localhost:3000
   - API: http://localhost:3001
   - Sandbox: http://localhost:4002
   - TGI: http://localhost:8080

If using Railway/Vercel for deployment, follow the deployment guide in docs/02_deploy.md.
