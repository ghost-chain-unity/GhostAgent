# Complete End-to-End Deployment Guide: Ghost Agent Production

**A comprehensive, step-by-step guide to deploy Ghost Agent to production on Vercel + Railway with full LLM integration.**

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Architecture Overview](#architecture-overview)
3. [Step 1: LLM Setup](#step-1-llm-setup)
4. [Step 2: Railway Backend Setup](#step-2-railway-backend-setup)
5. [Step 3: Vercel Frontend Setup](#step-3-vercel-frontend-setup)
6. [Step 4: GitHub Integration](#step-4-github-integration)
7. [Step 5: External Services](#step-5-external-services)
8. [Step 6: End-to-End Testing](#step-6-end-to-end-testing)
9. [Monitoring & Maintenance](#monitoring--maintenance)

---

## Prerequisites

### Accounts Required
- [ ] GitHub account with repository
- [ ] Railway account (https://railway.app)
- [ ] Vercel account (https://vercel.com)
- [ ] Hugging Face account (https://huggingface.co) - for model access
- [ ] Pinata account (https://pinata.cloud) - for IPFS storage
- [ ] GitHub OAuth App credentials

### Tools Required
```bash
# Install these locally
brew install git nodejs railway vercel

# Or via npm
npm install -g railway vercel
```

### Secrets to Generate

```bash
# Generate NEXTAUTH_SECRET (must be 32+ characters)
openssl rand -base64 32
# Example output: X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5

# Generate JWT_SECRET
openssl rand -base64 32

# Save these somewhere safe (password manager, .env file, etc)
```

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCTION ARCHITECTURE                   │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐
│   VERCEL         │  ← Next.js Frontend
│   (Studio)       │     Domain: studio.ghostagent.com
└────────┬─────────┘
         │ HTTPS
         ▼
┌──────────────────────────────────────────────────────────────┐
│   RAILWAY BACKEND                                            │
│   ┌─────────────────────────────────────────────────────────┤
│   │ Ghost Agent API (Fastify)                               │
│   │ Domain: api.ghostagent.com:3001                         │
│   └──────┬──────────────────────────────────────────────────┤
│          │
│    ┌─────┴─────┬──────────┬──────────┐
│    │            │          │          │
│    ▼            ▼          ▼          ▼
│  ┌───────┐  ┌──────────┐  ┌────────┐ ┌──────┐
│  │  DB   │  │ Dragonfly│  │ TGI    │ │IPFS  │
│  │(PG)   │  │ (cache)  │  │(Models)│ │Pinata│
│  └───────┘  └──────────┘  └────────┘ └──────┘
└──────────────────────────────────────────────────────────────┘

External Services:
├─ GitHub OAuth (authentication)
├─ GitHub App (code management)
├─ Pinata (IPFS storage)
└─ HuggingFace Hub (LLM models)
```

---

## Step 1: LLM Setup (Most Important!)

### 1.1: Choose Your LLM Deployment Option

**Option A: Railway GPU (Always-On, Recommended)**
- Cost: ~$1,800-3,240/month
- Latency: ~2-10 seconds per request
- Best for: Production with consistent traffic
- [→ See Railway GPU Setup Guide](#railway-gpu-setup)

**Option B: Modal.com (Serverless, Cost-Effective)**
- Cost: $0.10-0.20 per request (~$100-500/month typical)
- Latency: 10-30 seconds (includes cold start)
- Best for: MVP, variable traffic, development
- [→ See Modal.com Setup Guide](#modalcom-setup)

**Option C: Local (Development Only)**
- Cost: Just your GPU
- Latency: <2 seconds
- Best for: Development, testing
- [→ See Local Setup Guide](#local-setup)

### 1.2: Railway GPU Setup

```bash
# 1. Create Railway TGI Service
railway login
railway service create text-generation-inference

# 2. Set environment in Railway dashboard:
MODEL_ID=deepseek-ai/deepseek-coder-33b-instruct
PORT=8080
HUGGING_FACE_TOKEN=hf_xxxxx
QUANTIZE=bitsandbytes-nf4  # Reduces memory by 50%

# 3. Select GPU: A100 40GB (recommended)
# Cost: ~$4.50/hour (~$3,240/month)

# 4. Wait for deployment (45-80 minutes)
railway logs -f

# 5. Get public URL
railway env list
# Example: https://tgi-prod-xxxxx.railway.app

# 6. Test endpoint
curl https://tgi-prod-xxxxx.railway.app/health
```

### 1.3: Modal.com Setup

```bash
# 1. Create Modal account and get API token
# https://modal.com/account

# 2. Create deployment
modal deploy --name=ghost-agent-tgi

# 3. Get endpoint URL from output
# https://username--ghost-agent-tgi.modal.run

# 4. Test
curl https://username--ghost-agent-tgi.modal.run/health
```

---

## Step 2: Railway Backend Setup

### 2.1: Create Railway Services

```bash
# Login to Railway
railway login

# Create project
railway project create ghost-agent

# Add services
railway service create postgres      # PostgreSQL database
railway service create dragonfly     # Cache layer
railway service create api           # Ghost Agent API
```

### 2.2: Configure PostgreSQL

```bash
# In Railway Dashboard → Postgres Service → Variables
POSTGRES_USER=ghost_user
POSTGRES_PASSWORD=$(openssl rand -base64 32)
POSTGRES_DB=ghost_agent

# Get connection string
railway env list POSTGRES_URL
# Save this as DATABASE_URL
```

### 2.3: Configure Dragonfly

```bash
# In Railway Dashboard → Dragonfly Service → Variables
# Usually auto-configured, just copy connection string

# Get connection details
railway env list | grep DRAGONFLY
# Save DRAGONFLY_HOST and DRAGONFLY_PORT
```

### 2.4: Configure Ghost Agent API

```bash
# In Railway Dashboard → API Service → Add Variables

# === CRITICAL DATABASE ===
DATABASE_URL=postgresql://ghost_user:password@host:5432/ghost_agent

# === CRITICAL SECRETS ===
NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
JWT_SECRET=$(openssl rand -base64 32)

# === SERVER CONFIG ===
PORT=3001
HOST=0.0.0.0
NODE_ENV=production
LOG_LEVEL=info

# === LLM (from Step 1) ===
LLM_ENDPOINT=https://tgi-prod-xxxxx.railway.app
HUGGING_FACE_HUB_TOKEN=hf_xxxxx
MODEL_IDS=deepseek-coder-33b,qwen-32b,starcoder-7b

# === CACHING ===
DRAGONFLY_HOST=dragonfly-service.railway.internal
DRAGONFLY_PORT=6379
DRAGONFLY_PASSWORD=xxx  # if required

# === CORS (will update after Vercel setup) ===
CORS_ORIGIN=http://localhost:5000  # Update after Vercel deployment

# === IPFS/STORAGE ===
IPFS_ENDPOINT=https://api.pinata.cloud
IPFS_API_KEY=your-pinata-api-key
IPFS_API_SECRET=your-pinata-api-secret
IPFS_GATEWAY_URL=https://gateway.pinata.cloud

# === GITHUB INTEGRATION ===
GITHUB_APP_ID=123456
GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...
GITHUB_WEBHOOK_SECRET=xxxxx
```

### 2.5: Deploy API

```bash
# Connect GitHub repository
railway link

# Deploy
railway service deploy

# Verify
curl https://api-prod-xxxxx.railway.app/api/v1/health
# Expected: {"status":"ok"}
```

---

## Step 3: Vercel Frontend Setup

### 3.1: Create Vercel Project

```bash
# Option A: Via CLI
vercel link
vercel env pull

# Option B: Via Dashboard
# 1. Go to https://vercel.com/new
# 2. Select "Next.js"
# 3. Import GitHub repository
# 4. Set root directory: apps/studio
```

### 3.2: Configure Environment Variables

```bash
# In Vercel Dashboard → Settings → Environment Variables

# === CRITICAL: API CONFIGURATION ===
NEXT_PUBLIC_AGENT_URL=https://api-prod-xxxxx.railway.app
NEXT_PUBLIC_API_BASE_URL=https://api-prod-xxxxx.railway.app/api/v1

# === CRITICAL: NEXTAUTH ===
NEXTAUTH_URL=https://studio.ghostagent.com
NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5

# === GITHUB OAUTH ===
GITHUB_CLIENT_ID=your-production-oauth-id
GITHUB_CLIENT_SECRET=your-production-oauth-secret
```

### 3.3: Setup GitHub OAuth App (Production)

```bash
# Create NEW OAuth app for production
# Go to GitHub Settings → Developer settings → OAuth Apps

# 1. Application name: Ghost Agent Studio (Production)
# 2. Homepage URL: https://studio.ghostagent.com
# 3. Authorization callback URL: https://studio.ghostagent.com/api/auth/callback/github
# 4. Copy Client ID and Secret to Vercel
```

### 3.4: Deploy Frontend

```bash
# Deploy via CLI
vercel deploy --prod

# Or push to main branch (auto-deploys)
git push origin main

# Verify
curl https://studio.ghostagent.com
# Should return HTML (200 OK)
```

### 3.5: Update Backend CORS

After Vercel deployment, update backend:

```bash
# In Railway → API Service → Variables
CORS_ORIGIN=https://studio.ghostagent.com
```

---

## Step 4: GitHub Integration

### 4.1: Create GitHub App (Optional but Recommended)

```bash
# Go to GitHub Settings → Developer settings → GitHub Apps → New GitHub App

# Fill in:
GitHub App name: Ghost Agent Production
Homepage URL: https://studio.ghostagent.com
Webhook URL: https://api-prod-xxxxx.railway.app/api/v1/webhooks/github
Webhook Active: ✓
Events to subscribe to: push, pull_request, issues

# Set Permissions:
- Repository code: Read & Write
- Pull requests: Read & Write
- Issues: Read & Write
- Commit statuses: Read & Write
```

### 4.2: Configure GitHub App in Railway

```bash
# Copy from GitHub App settings to Railway env vars
GITHUB_APP_ID=123456
GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----
GITHUB_WEBHOOK_SECRET=your-webhook-secret
```

---

## Step 5: External Services

### 5.1: Pinata (IPFS Storage)

```bash
# 1. Sign up at https://pinata.cloud
# 2. Create API Key
# 3. Add to Railway env vars:
IPFS_API_KEY=your-api-key
IPFS_API_SECRET=your-api-secret

# 4. Verify
curl -H "Authorization: Bearer $IPFS_API_KEY" \
  https://api.pinata.cloud/data/testAuthentication
```

### 5.2: Hugging Face Token

```bash
# 1. Go to https://huggingface.co/settings/tokens
# 2. Create token with "read" scope
# 3. Add to Railway env vars:
HUGGING_FACE_HUB_TOKEN=hf_xxxxx
```

---

## Step 6: End-to-End Testing

### 6.1: Health Checks

```bash
# API Health
curl https://api-prod-xxxxx.railway.app/api/v1/health
# Expected: {"status":"ok"}

# Frontend Health
curl -I https://studio.ghostagent.com
# Expected: HTTP 200

# LLM Health
curl https://tgi-prod-xxxxx.railway.app/health
# Expected: {"status":"ok"}

# Database Connection
psql postgresql://ghost_user:password@host:5432/ghost_agent
# Should connect without error
```

### 6.2: Test Key Workflows

**Test 1: GitHub OAuth Login**
```bash
# 1. Visit https://studio.ghostagent.com
# 2. Click "Sign in with GitHub"
# 3. Authorize app
# 4. Should redirect to dashboard
```

**Test 2: Project Generation**
```bash
# 1. Click "Start Build"
# 2. Select template
# 3. Enter project name
# 4. Click "Generate"
# 5. Should see progress
# 6. Download project
```

**Test 3: Code Quality**
```bash
# Backend logs should show:
# ✅ Database initialized
# ✅ Global rate limiting enabled
# 🚀 API server running at https://api-prod-xxxxx.railway.app
```

---

## Monitoring & Maintenance

### Weekly Tasks
- [ ] Check API logs for errors: Railway Dashboard → Logs
- [ ] Monitor database disk space
- [ ] Check LLM inference latency
- [ ] Review error rates (target < 1%)

### Monthly Tasks
- [ ] Review cost optimization
- [ ] Update dependencies
- [ ] Backup database
- [ ] Security audit logs

### Emergency Procedures
- **API Down**: Rollback to previous Railway deployment
- **Database Issue**: Restore from backup
- **LLM Slow**: Increase GPU resources or scale horizontally

---

## 💰 Final Cost Summary

| Service | Component | Cost/Month |
|---------|-----------|-----------|
| Railway | PostgreSQL (1GB) | $7 |
| Railway | Dragonfly (1GB) | $7 |
| Railway | API (auto-scale) | $5-20 |
| Railway | TGI GPU (A100) | $3,240 |
| Vercel | Frontend Pro | $20 |
| Pinata | IPFS Storage | $20 |
| **TOTAL** | | **~$3,299/month** |

**Cost Optimization:**
- Use Modal instead of Railway TGI: ~$100-500/month
- Use cheaper GPU (V100): ~$1,800/month instead of A100
- Use Hobby tier on Vercel: Free instead of $20

---

## ✅ Final Verification

- [ ] API responding on Railway URL
- [ ] Frontend deployed on Vercel
- [ ] GitHub OAuth working
- [ ] Project generation working
- [ ] LLM inference working
- [ ] Database connected
- [ ] Cache working
- [ ] IPFS storage working
- [ ] All env vars configured
- [ ] Monitoring setup complete

---

## 📚 Additional Resources

- [LLM Setup Guide](./LLM_SETUP_GUIDE.md)
- [API Documentation](./API_DOCUMENTATION.md)
- [Troubleshooting Guide](./05_troubleshooting_quick.md)
- [Architecture Decisions](./adr/)

---

**🎉 Congratulations! Ghost Agent is now live in production!**

---

## 🔐 Secrets & Environment Variables

This section was expanded into a dedicated guide. See [Secrets Setup Guide](./SECRETS_SETUP_GUIDE.md) for complete information on:

- Generating secrets securely (NEXTAUTH_SECRET, JWT_SECRET, etc.)
- Setting secrets in Railway, Vercel, and local environments
- GitHub OAuth and GitHub App secrets setup
- Third-party service secrets (HuggingFace, Pinata)
- Secret rotation procedures
- Security best practices
- Emergency procedures

### Quick Reference:

**Generate Secrets:**
```bash
openssl rand -base64 32  # For NEXTAUTH_SECRET, JWT_SECRET, etc.
```

**Store Secrets:**
- Railway: Dashboard → Service → Variables
- Vercel: Dashboard → Settings → Environment Variables
- Local: .env.local (never commit!)

**Secrets Required:**
- NEXTAUTH_SECRET (32+ chars)
- JWT_SECRET (32+ chars)
- GITHUB_CLIENT_SECRET (from GitHub OAuth App)
- GITHUB_PRIVATE_KEY (from GitHub App)
- GITHUB_WEBHOOK_SECRET (32+ chars)
- HUGGING_FACE_HUB_TOKEN
- IPFS_API_KEY & IPFS_API_SECRET

**For complete secrets setup, see: [docs/SECRETS_SETUP_GUIDE.md](./SECRETS_SETUP_GUIDE.md)**
