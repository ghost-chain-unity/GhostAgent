# Architecture

Frontend (Vercel) -> Backend API (Railway) -> TGI (Railway or GPU host) -> Storage (R2/Railway Volume)

Components:
- apps/studio: Next.js UI with GitHub-only auth
- apps/api: Fastify API orchestrator
- services/tgi: HuggingFace Text Generation Inference container
- services/sandbox: lightweight runner for verification
- packages/github-app: helpers to manage GitHub App auth
- packages/repo-fixer: worker to prepare workspace and apply patches
- plugins/: plugin skeleton for additional features
