# ADR-009: Deployment Strategy - Railway (Backend) + Vercel (Frontend)

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent consists of multiple services that need production deployment:
- **Frontend**: Next.js Studio (public-facing, needs CDN)
- **Backend API**: Fastify server (private, needs databases)
- **TGI Service**: LLM inference (needs GPU)
- **PostgreSQL**: Database (managed)
- **Dragonfly**: Cache (managed)
- **IPFS**: Storage (pinning service)

Deployment requirements:
- **Development**: Replit (rapid development, collaboration)
- **Production**: Scalable, reliable, cost-effective
- **CI/CD**: Automated deployments from GitHub
- **Performance**: Low latency, global CDN
- **Monitoring**: Built-in metrics, logging, alerts

Constraints:
- Team of 1-3 developers (need simplicity)
- Budget-conscious (avoid overengineering)
- Startup velocity (ship fast, iterate)

## Decision

**We will use a hybrid deployment strategy:**

### Production Architecture

```
Frontend (Vercel)
    ↓
Backend API (Railway)
    ↓
    ├─→ PostgreSQL (Railway)
    ├─→ Dragonfly (Railway/Upstash)
    ├─→ TGI Service (Railway GPU / Modal)
    └─→ IPFS (Pinata/Web3.Storage)
```

### Service Breakdown

| Service | Platform | Reasoning |
|---------|----------|-----------|
| **Next.js Frontend** | Vercel | Native Next.js optimization, Edge CDN, zero-config |
| **Fastify API** | Railway | Docker support, managed DBs, simple pricing |
| **PostgreSQL** | Railway | Integrated with API, auto-backups, PgBouncer |
| **Dragonfly** | Railway | Docker deploy, or Upstash (managed) |
| **TGI (LLM)** | Railway GPU (later Modal) | GPU support, scalable |
| **IPFS** | Pinata/Web3.Storage | Managed pinning, CDN gateway |

## Consequences

### Positive
- **Simplicity**: Two main platforms (Vercel + Railway)
- **Native Integrations**: Each service on its best platform
- **Automatic Deployments**: Git push → auto-deploy
- **Scalability**: Auto-scaling for frontend, vertical for backend
- **Cost-Effective**: Pay-as-you-grow pricing
- **Developer Experience**: Great dashboards, logs, metrics
- **Zero DevOps**: No Kubernetes, no server management
- **Fast Iteration**: Deploy in seconds, not hours

### Negative
- **Platform Lock-in**: Harder to migrate (but not impossible)
- **Multiple Bills**: Vercel + Railway + Pinata invoices
- **Cross-Platform**: Need to coordinate deploys across platforms
- **Cost at Scale**: Can get expensive (need optimization later)
- **Limited Control**: Less flexibility than self-hosted

### Neutral
- Need environment variables synced across platforms
- Requires understanding of both Vercel and Railway
- Monitoring across multiple platforms

## Alternatives Considered

### Alternative 1: Full Vercel Stack (with Neon DB)
- **Pros**:
  - Single vendor (one bill, one dashboard)
  - Best Next.js performance
  - Serverless PostgreSQL (Neon)
  - Edge functions for API
- **Cons**:
  - Serverless not ideal for Fastify
  - No GPU support for TGI
  - Edge functions 50ms limit (too short for LLM)
  - More expensive for backend workloads
- **Why rejected**: 
  - Need long-running API for LLM generation
  - No GPU support

### Alternative 2: Full Railway Stack
- **Pros**:
  - Single vendor, unified billing
  - GPU support for TGI
  - Docker support (any stack)
  - Great database management
- **Cons**:
  - No global CDN for frontend (slower)
  - Not optimized for Next.js like Vercel
  - No edge deployment
  - Worse DX for frontend
- **Why rejected**: 
  - Vercel significantly better for Next.js
  - Frontend needs CDN (global users)

### Alternative 3: AWS (ECS + RDS + CloudFront)
- **Pros**:
  - Maximum flexibility
  - Cheapest at scale (Reserved Instances)
  - Full control
  - Enterprise features
- **Cons**:
  - Complex setup (hours to configure)
  - Need DevOps expertise
  - Expensive at small scale
  - Slow iteration speed
- **Why rejected**: 
  - Overkill for startup phase
  - We need velocity, not control

### Alternative 4: Render
- **Pros**:
  - Similar to Railway
  - Good Docker support
  - Unified platform
- **Cons**:
  - Slower than Railway
  - Weaker database offerings
  - No GPU support
  - Less mature
- **Why rejected**: 
  - Railway better GPU support
  - Worse DX than Vercel + Railway combo

### Alternative 5: Fly.io
- **Pros**:
  - Global edge deployment
  - Docker-native
  - Good performance
  - Machines (not containers)
- **Cons**:
  - More complex than Railway
  - Weaker managed databases
  - No GPU yet
  - Steeper learning curve
- **Why rejected**: 
  - Railway simpler for our use case
  - No GPU support

## Implementation

### Vercel Deployment (Frontend)

```bash
# vercel.json
{
  "framework": "nextjs",
  "buildCommand": "cd apps/studio && pnpm build",
  "installCommand": "pnpm install --frozen-lockfile",
  "outputDirectory": "apps/studio/.next",
  "regions": ["iad1", "sfo1"], # US East + West
  "env": {
    "NEXT_PUBLIC_API_URL": "https://api.ghostagent.com",
    "NEXTAUTH_URL": "https://ghostagent.com"
  }
}
```

**Environment Variables** (Vercel Dashboard):
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `NEXT_PUBLIC_API_URL`

**Deployment**: Auto-deploy from `main` branch (GitHub integration)

---

### Railway Deployment (Backend)

```dockerfile
# apps/api/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy monorepo files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api ./apps/api
COPY packages ./packages

# Install dependencies
RUN pnpm install --frozen-lockfile --filter=@ghostagent/api...

# Build
RUN pnpm --filter=@ghostagent/api build

EXPOSE 3001

CMD ["pnpm", "--filter=@ghostagent/api", "start"]
```

**Environment Variables** (Railway):
```bash
PORT=3001
NODE_ENV=production
DATABASE_URL=${{Postgres.DATABASE_URL}}  # Railway auto-injects
DRAGONFLY_URL=${{Dragonfly.DRAGONFLY_URL}}
IPFS_API_URL=https://api.pinata.cloud
IPFS_JWT=your_pinata_jwt
LLM_ENDPOINT=${{TGI.INTERNAL_URL}}
GITHUB_APP_ID=your_app_id
GITHUB_PRIVATE_KEY=your_private_key
NEXTAUTH_SECRET=same_as_vercel
```

**Deployment**: Auto-deploy from `main` branch

---

### Railway PostgreSQL

**Setup**: One-click template from Railway dashboard
- **Version**: PostgreSQL 16
- **Disk**: 5GB (start), auto-scale
- **Backups**: Daily automatic
- **Connection Pooling**: PgBouncer enabled
- **SSL**: Enforced

**Access**: Use `${{Postgres.DATABASE_URL}}` in Railway services

---

### Railway Dragonfly

```dockerfile
# Railway Dragonfly Template
FROM docker.dragonflydb.io/dragonflydb/dragonfly:latest

CMD ["dragonfly", "--requirepass", "$DRAGONFLY_PASSWORD", "--maxmemory", "2gb"]
```

**Alternative**: Use Upstash (managed, serverless pricing)

---

### TGI Deployment (Railway GPU)

```dockerfile
# Railway GPU service
FROM ghcr.io/huggingface/text-generation-inference:latest

ENV MODEL_ID=deepseek-ai/deepseek-coder-33b-instruct
ENV HUGGING_FACE_HUB_TOKEN=${{secrets.HF_TOKEN}}
ENV MAX_TOTAL_TOKENS=16384
ENV QUANTIZE=bitsandbytes-nf4

EXPOSE 8080

CMD ["--model-id", "$MODEL_ID", "--port", "8080"]
```

**Railway Config**:
- Instance: GPU (A10G or A100)
- Memory: 32GB+
- Storage: 100GB (for model weights)

**Cost Optimization** (later): Migrate to Modal for pay-per-use

---

### IPFS (Pinata)

**Setup**:
1. Create Pinata account
2. Get JWT token
3. Store in Railway env vars

**No deployment needed** (managed service)

---

## CI/CD Pipeline

### GitHub Actions (Optional, for Tests)

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm test
      - run: pnpm lint
```

**Deployment**: Automatic via Vercel + Railway GitHub integration (no Actions needed)

---

## Monitoring & Observability

### Vercel Analytics
- Real User Monitoring (RUM)
- Core Web Vitals
- Error tracking
- Deployment logs

### Railway Metrics
- CPU, Memory, Network usage
- Database metrics (connections, queries)
- Container logs (stdout/stderr)
- Deployment history

### Application Monitoring (Add Later)
- **Sentry**: Error tracking
- **LogTail**: Centralized logs
- **Axiom**: Analytics

---

## Cost Estimation

### MVP Phase (1-100 users)

| Service | Cost | Notes |
|---------|------|-------|
| **Vercel Pro** | $20/month | Needed for team features |
| **Railway** | ~$50/month | API + PostgreSQL + Dragonfly |
| **Railway GPU** | ~$200/month | TGI on A10G (8hr/day usage) |
| **Pinata** | $20/month | 1TB storage |
| **Total** | **~$290/month** | |

### Growth Phase (1K-10K users)

| Service | Cost | Notes |
|---------|------|-------|
| **Vercel Pro** | $20/month | Or Enterprise ($250+) |
| **Railway** | ~$150/month | Scaled instances |
| **Modal GPU** | ~$400/month | Serverless TGI (cost-optimized) |
| **Pinata** | $99/month | 10TB storage |
| **Total** | **~$670/month** | |

---

## Scaling Strategy

### Horizontal Scaling
- **Frontend**: Vercel auto-scales (serverless)
- **API**: Railway can run multiple instances
- **Database**: Read replicas (Railway)
- **Dragonfly**: Cluster mode (Railway or Upstash)

### Vertical Scaling
- **Database**: Upgrade to larger disk/memory (Railway)
- **API**: Upgrade to larger CPU/memory instance

### Migration Path (if needed)
- Vercel → Self-hosted on Railway (Docker)
- Railway → AWS/GCP (export database, redeploy)

---

## Success Metrics

- [x] Vercel project created and configured
- [ ] Railway services deployed (API, PostgreSQL, Dragonfly)
- [ ] TGI service running with model loaded
- [ ] Pinata account setup and working
- [ ] Auto-deployments from GitHub working
- [ ] Frontend < 3s Time to Interactive (global)
- [ ] API p95 latency < 500ms
- [ ] Zero-downtime deployments

---

## References

- [Vercel Documentation](https://vercel.com/docs)
- [Railway Documentation](https://docs.railway.app/)
- [Vercel + Railway Guide](https://railway.app/blog/vercel-railway)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

---

## Related ADRs

- [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js on Vercel
- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify on Railway
- [ADR-004: Database Selection](./004-database-selection.md) - PostgreSQL on Railway
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly on Railway
- [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS on Pinata
- [ADR-008: LLM Strategy](./008-llm-strategy.md) - TGI on Railway GPU
