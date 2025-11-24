# LLm Web Builder - Monorepo Scaffold
This scaffold includes:
- Turborepo + PNPM workspace
- apps/api (Fastify orchestrator)
- apps/studio (Next.js minimal)
- packages/github-service (helpers)
- services/tgi (TGI Dockerfile)
- infra/docker-compose.yml for local dev

Run locally:
1. Fill .env (copy from .env.example)
2. pnpm install
3. pnpm dev  # uses turbo to run dev for apps (you may run apps individually)
4. docker compose -f infra/docker-compose.yml up --build  # starts local TGI (if available)

Deployment:
- Deploy apps/studio to Vercel
- Deploy apps/api to Railway (Dockerfile included)
- Deploy services/tgi to Railway or GPU-capable host

