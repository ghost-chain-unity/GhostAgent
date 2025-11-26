# Ghost Agent Deployment Guide

This guide covers deploying Ghost Agent to production using Vercel (frontend) and Railway (backend).

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Users (Internet)                         │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
    ┌─────────────┐              ┌──────────────┐
    │   Vercel    │              │   Railway    │
    │  (Studio)   │              │  (API + DB)  │
    │ Next.js 14  │◄────────────►│  Fastify     │
    │ CDN Edge    │              │  PostgreSQL  │
    └─────────────┘              │  Dragonfly   │
                                 └──────────────┘
                                        │
                        ┌───────────────┼───────────────┐
                        ▼               ▼               ▼
                    ┌────────┐      ┌────────┐      ┌────────┐
                    │ TGI    │      │ Pinata │      │GitHub  │
                    │ (LLM)  │      │ (IPFS) │      │ (Code) │
                    └────────┘      └────────┘      └────────┘
```

## Prerequisites

1. **GitHub Account** with repository access
2. **Vercel Account** connected to GitHub
3. **Railway Account** with payment method
4. **GitHub Secrets configured:**
   - `RAILWAY_TOKEN` - Railway API token
   - `VERCEL_TOKEN` - Vercel API token
   - `VERCEL_ORG_ID` - Vercel organization ID
   - `VERCEL_PROJECT_ID` - Vercel project ID
   - Sensitive environment variables

## Frontend Deployment (Vercel)

### 1. Initial Setup

```bash
# Create Vercel project (one-time)
vercel --prod --yes

# This will:
# - Create project on Vercel dashboard
# - Link to your GitHub repository
# - Build and deploy automatically
```

### 2. Environment Variables

Set in Vercel Dashboard → Settings → Environment Variables:

```env
NEXT_PUBLIC_AGENT_URL=https://api.ghostagent.com
NEXTAUTH_URL=https://ghostagent.com
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
NEXTAUTH_SECRET=generate_with_openssl_rand_hex_32
```

### 3. Custom Domain

1. Go to Vercel Dashboard → Domains
2. Add your custom domain (ghostagent.com)
3. Update DNS records per Vercel instructions
4. Wait for SSL certificate (5-10 minutes)

### 4. Preview Deployments

Every push to non-main branches creates preview deployments:
- Preview URL: `https://studio-[random].vercel.app`
- Automatically deleted after PR merge

## Backend Deployment (Railway)

### 1. Create Railway Project

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize Railway project
railway init
```

### 2. Create PostgreSQL Service

Railway Dashboard → Create → Database → PostgreSQL 16:

```yaml
Name: ghost-agent-postgres
Version: 16
Disk: 5GB (auto-scales)
Backups: Daily enabled
SSL: Enforced
```

### 3. Create Dragonfly Service

Railway Dashboard → Create → Custom Service:

```dockerfile
FROM docker.dragonflydb.io/dragonflydb/dragonfly:latest
CMD ["dragonfly", "--requirepass", "$DRAGONFLY_PASSWORD", "--maxmemory", "2gb"]
```

### 4. Deploy API Service

```bash
# Set environment variables in Railway
railway service:add api

# Configure variables
railway env set DATABASE_URL=${{Postgres.DATABASE_URL}}
railway env set DRAGONFLY_URL=${{Dragonfly.DRAGONFLY_URL}}
railway env set PORT=3001
railway env set NODE_ENV=production

# Deploy
railway up
```

### 5. Environment Variables

Required in Railway:

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
DRAGONFLY_URL=${{Dragonfly.DRAGONFLY_URL}}
LLM_ENDPOINT=https://tgi.ghostagent.com
IPFS_API_URL=https://api.pinata.cloud
IPFS_JWT=your_pinata_jwt
GITHUB_APP_ID=your_github_app_id
GITHUB_PRIVATE_KEY=your_github_private_key
NEXTAUTH_SECRET=same_as_vercel
NODE_ENV=production
LOG_LEVEL=info
```

## LLM Service (TGI) Deployment

### Option 1: Railway GPU (Recommended for MVP)

```bash
# Create Railway GPU service with TGI image
railway service:add tgi

# Set environment
railway env set MODEL_ID=deepseek-ai/deepseek-coder-33b-instruct
railway env set MAX_TOTAL_TOKENS=16384
railway env set CUDA_VISIBLE_DEVICES=0

# Configure instance: A10G GPU, 32GB memory
```

### Option 2: Modal.com (Recommended for scaling)

```python
# Deploy with Modal
modal deploy tgi_service.py

# Get endpoint URL and set in Railway:
railway env set LLM_ENDPOINT=https://your-modal-endpoint
```

## CI/CD Automation

### GitHub Actions Workflows

Both workflows run on:
- Push to `main` branch
- Pull requests to `main`
- Manual trigger via GitHub UI

**Workflow Files:**
- `.github/workflows/deploy-api.yml` - API deployment to Railway
- `.github/workflows/deploy-studio.yml` - Studio deployment to Vercel

### Required Secrets

Add to GitHub Secrets (Settings → Secrets → New repository secret):

```
RAILWAY_TOKEN=your_railway_api_token
VERCEL_TOKEN=your_vercel_api_token
VERCEL_ORG_ID=your_vercel_org_id
VERCEL_PROJECT_ID=your_vercel_project_id
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_APP_ID=your_github_app_id
GITHUB_PRIVATE_KEY=your_github_private_key
NEXT_PUBLIC_AGENT_URL=https://api.ghostagent.com
```

## Monitoring & Logs

### Vercel Logs

```bash
vercel logs --prod --follow
```

### Railway Logs

```bash
railway logs --follow
```

### Error Tracking

- **Sentry**: For error tracking (Phase 2 implementation)
- **LogTail**: For centralized logs (Phase 2 implementation)
- **Better Uptime**: For uptime monitoring (Phase 2 implementation)

## Rollback Strategy

### Vercel Rollback

```bash
# View deployment history
vercel list

# Rollback to previous deployment
vercel rollback [deployment-id]
```

### Railway Rollback

```bash
# View deployment history
railway deployment list

# Rollback to previous version
railway deployment rollback [version-id]
```

## Database Migrations

```bash
# Run migrations on Railway database
railway env set NODE_ENV=production
railway run npm run db:migrate

# Verify migrations
railway shell psql
```

## Cost Estimation

### Monthly Costs (MVP)

| Service | Cost | Notes |
|---------|------|-------|
| Vercel Pro | $20/month | Team features, unlimited deployments |
| Railway API | $50/month | 1GB RAM, moderate traffic |
| Railway PostgreSQL | $25/month | 5GB disk, auto-backups |
| Railway Dragonfly | $15/month | 1GB memory, caching |
| Railway TGI (GPU) | $200/month | A10G, 8hr/day usage |
| Pinata (IPFS) | $20/month | 1TB pinning storage |
| **Total** | **~$330/month** | MVP scale (< 100 users) |

### Optimization Tips

- Scale down during off-hours with cron jobs
- Use Upstash for Dragonfly (serverless, cheaper)
- Move TGI to Modal.com for pay-per-use pricing
- Implement CDN caching to reduce bandwidth

## Troubleshooting

### Deploy Failures

```bash
# Check build logs
vercel logs --prod

# For Railway:
railway logs --follow
```

### Database Connection Issues

```bash
# Verify DATABASE_URL is set
railway env

# Test connection
railway shell psql -c "SELECT version();"
```

### Performance Issues

```bash
# Check CPU/Memory usage
railway metrics

# View response times
vercel analytics
```

## Production Checklist

- [ ] Database backups enabled (daily)
- [ ] SSL certificates active on custom domain
- [ ] Error tracking configured (Sentry)
- [ ] Logs centralization setup (LogTail)
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Security headers set
- [ ] API key rotation scheduled
- [ ] Monitoring alerts configured
- [ ] Incident response plan documented

## References

- [Vercel Documentation](https://vercel.com/docs)
- [Railway Documentation](https://docs.railway.app)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Fastify on Railway](https://railway.app/docs/guides/fastify)
- [ADR-009: Deployment Strategy](../docs/adr/009-deployment-strategy.md)
