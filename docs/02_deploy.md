# 02 - Deployment Guide (Detailed)

This document contains step-by-step deploy instructions for each component.

## Prepare Environment Variables
Copy `.env.example` to `.env` and fill values for:
- HUGGING_FACE_HUB_TOKEN
- MODEL_ID(s)
- GITHUB_APP_ID
- GITHUB_PRIVATE_KEY
- NEXTAUTH_SECRET
- VERCEL/RAILWAY secrets

## Deploy TGI (recommended on GPU host)
1. Choose a host (RunPod, Lambda Labs, AWS, or Railway with GPU plan).
2. Build and push Docker image OR use the public TGI image with model id set via env.
3. Example (Docker run):
```bash
docker run --gpus all -p 8080:8080 -e MODEL_ID=deepseek-coder-7b -e HUGGING_FACE_HUB_TOKEN=$HUGGING_FACE_HUB_TOKEN ghcr.io/huggingface/text-generation-inference:1.4
```

## Deploy API to Railway (Docker)
1. Create Railway project and service.
2. Set service to use Dockerfile at `apps/api/Dockerfile`.
3. Add environment variables in Railway dashboard (copy from .env).
4. Deploy and note public URL.

## Deploy Studio to Vercel
1. Create Vercel project and link to `apps/studio` folder.
2. Add environment variables in Vercel dashboard (NEXT_PUBLIC_API_URL, NEXTAUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET).
3. Deploy via Vercel UI or GitHub integration.

## Deploy Sandbox
- Sandbox can run on Railway or other host. Use `services/sandbox/Dockerfile` and set SANDBOX_STORAGE env if needed.

## Post-Deployment
- Test the `/generate` endpoint.
- Install GitHub App (use packages/github-app/manifest.yml) and copy credentials to Railway env.
- Configure CORS and firewall rules to allow Vercel to contact API.
