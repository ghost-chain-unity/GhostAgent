# Deploy Guide

1. Provision Railway project(s):
   - Create Service: api (Docker)
   - Create Service: tgi (Docker, GPU plan if needed)
   - Create Volume or configure S3/R2 storage
2. Set environment variables on Railway:
   - HUGGING_FACE_HUB_TOKEN
   - MODEL_ID(s)
   - GITHUB_APP_ID
   - GITHUB_PRIVATE_KEY
3. Deploy apps/api via Railway Dockerfile (apps/api/Dockerfile)
4. Build and deploy services/tgi via Railway or GPU host
5. Deploy apps/studio to Vercel and configure NEXT_PUBLIC_AGENT_URL
6. Set NextAuth GitHub app credentials

Notes:
- For large models (>13B) prefer GPU hosts (RunPod, Lambda Labs, AWS). Railway may not provide GPUs.
- Use Cloudflare R2 or S3 for artifact storage.
