# Production Deployment Guide: Vercel + Railway

This guide covers deploying Ghost Agent to production using **Vercel** (frontend) and **Railway** (backend).

---

## 🚀 Pre-Deployment Checklist

### General Requirements
- [ ] Domain name(s) registered
- [ ] GitHub OAuth App created for production
- [ ] All secrets generated securely
- [ ] Database backups configured
- [ ] Monitoring/alerting setup planned

---

## 📋 Railway Deployment (Backend API)

### Step 1: Prepare Railway Environment

1. **Create Railway project** at https://railway.app
2. **Provision PostgreSQL database**:
   - In Railway dashboard: New → Database → PostgreSQL
   - Store connection string as `DATABASE_URL`

3. **Provision Dragonfly cache**:
   - New → Database → Add Dragonfly
   - Note: Dragonfly URL for env variable

4. **Get service URLs**:
   - PostgreSQL: `${{ POSTGRES_URL }}`
   - Dragonfly: `${{ DRAGONFLY_URL }}`

### Step 2: Configure Environment Variables

Create environment variables in Railway dashboard:

```bash
# ===== CRITICAL: Database =====
DATABASE_URL=postgresql://[user]:[password]@[host]:5432/ghost_agent

# ===== Server Configuration =====
PORT=3001
HOST=0.0.0.0
NODE_ENV=production

# ===== CRITICAL: Secrets =====
NEXTAUTH_SECRET=<generated-secret-openssl-rand-base64-32>
JWT_SECRET=<generated-secret-openssl-rand-base64-32>

# ===== Frontend URL (for CORS) =====
CORS_ORIGIN=https://your-studio-domain.vercel.app

# ===== LLM Configuration =====
LLM_ENDPOINT=https://your-tgi-endpoint.com
MODEL_IDS=deepseek-coder-33b,qwen-32b,starcoder-7b
HUGGING_FACE_HUB_TOKEN=hf_xxxxx

# ===== Dragonfly/Redis =====
DRAGONFLY_HOST=${{ DRAGONFLY_PRIVATE_HOST }}
DRAGONFLY_PORT=6379
DRAGONFLY_PASSWORD=${{ DRAGONFLY_PASSWORD }}

# ===== IPFS/Pinata =====
IPFS_ENDPOINT=https://api.pinata.cloud
IPFS_API_KEY=your-pinata-api-key
IPFS_API_SECRET=your-pinata-api-secret
IPFS_GATEWAY_URL=https://gateway.pinata.cloud

# ===== GitHub Integration =====
GITHUB_APP_ID=your-github-app-id
GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----
GITHUB_WEBHOOK_SECRET=your-webhook-secret

# ===== Logging =====
LOG_LEVEL=info
```

### Step 3: Deploy Backend

1. **Connect GitHub repository** to Railway
2. **Select `Dockerfile`** from `apps/api/Dockerfile`
3. **Set build context** to `.` (root)
4. **Deploy** (Railway auto-deploys on push to main)

### Step 4: Verify Deployment

```bash
# Test API endpoint
curl https://api-production-xxxx.railway.app/api/v1/health

# Should return:
# { "status": "ok", "message": "API is running" }
```

---

## 🎨 Vercel Deployment (Frontend)

### Step 1: Create Vercel Project

1. Go to https://vercel.com
2. Import GitHub repository
3. Select `Next.js` framework
4. Set root directory to `apps/studio`

### Step 2: Configure Environment Variables

In Vercel Project Settings → Environment Variables, add:

```bash
# ===== CRITICAL: API Configuration =====
NEXT_PUBLIC_AGENT_URL=https://api-production-xxxx.railway.app
NEXT_PUBLIC_API_BASE_URL=https://api-production-xxxx.railway.app/api/v1

# ===== CRITICAL: NextAuth Configuration =====
NEXTAUTH_URL=https://your-studio-domain.vercel.app
NEXTAUTH_SECRET=<must-match-backend-secret>

# ===== GitHub OAuth (Production App) =====
GITHUB_CLIENT_ID=your-production-github-oauth-id
GITHUB_CLIENT_SECRET=your-production-github-oauth-secret

# ===== Optional: Analytics =====
NEXT_PUBLIC_ANALYTICS_ID=
```

### Step 3: Configure GitHub OAuth App

For production GitHub OAuth:

1. Go to **GitHub Settings → Developer settings → OAuth Apps**
2. Create new OAuth App
3. Set:
   - **Application name**: Ghost Agent Studio (Production)
   - **Homepage URL**: `https://your-studio-domain.vercel.app`
   - **Authorization callback URL**: `https://your-studio-domain.vercel.app/api/auth/callback/github`
4. Copy **Client ID** and **Client Secret** to Vercel

### Step 4: Deploy Frontend

1. Click **Deploy** in Vercel dashboard
2. Vercel auto-deploys on push to main

### Step 5: Verify Deployment

```bash
# Visit your frontend
https://your-studio-domain.vercel.app

# Test GitHub OAuth login
# Should redirect to GitHub, then back to app
```

---

## 🔐 GitHub App Setup (Optional but Recommended)

### For Automated Code Fixes via GitHub

1. Create GitHub App at https://github.com/settings/apps/new
2. Configure:
   - **Webhook URL**: `https://api-production-xxxx.railway.app/api/v1/webhooks/github`
   - **Webhook events**: `pull_request`, `issues`, `push`
   - **Permissions**: Read/write access to code, PRs, issues
3. Get **App ID** and **Private Key**
4. Add to Railway environment variables:
   ```bash
   GITHUB_APP_ID=xxxxx
   GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----
   GITHUB_WEBHOOK_SECRET=your-webhook-secret
   ```

---

## 📊 Post-Deployment Validation

### Health Checks

```bash
# Backend health
curl https://api-production-xxxx.railway.app/api/v1/health

# Frontend health (check status code 200)
curl -I https://your-studio-domain.vercel.app

# API info endpoint
curl https://api-production-xxxx.railway.app/api/info
```

### Database Validation

```bash
# Connect to Railway PostgreSQL
psql postgresql://user:pass@host:5432/ghost_agent

# Check tables created
\dt

# Verify migrations ran
SELECT * FROM audit.log LIMIT 1;
```

### Test Key Workflows

1. **GitHub OAuth Login**:
   - [ ] Visit `/` (landing page)
   - [ ] Click "GitHub Sign In"
   - [ ] Authorize app
   - [ ] Redirects to dashboard

2. **Project Generation**:
   - [ ] Start project generation wizard
   - [ ] Select template
   - [ ] Trigger generation
   - [ ] Download project

3. **GitHub Integration**:
   - [ ] Select repository
   - [ ] Select branch
   - [ ] Create commit
   - [ ] Verify push to GitHub

---

## 🚨 Troubleshooting

### Frontend Can't Connect to Backend

**Symptom**: API calls fail with CORS error

**Solution**:
1. Verify `NEXT_PUBLIC_AGENT_URL` is set to Railway backend URL
2. Verify backend `CORS_ORIGIN` matches frontend domain
3. Check Railway backend logs for CORS errors
4. Restart both deployments

### Database Connection Failed

**Symptom**: Backend startup fails with "Connection refused"

**Solution**:
1. Verify `DATABASE_URL` is correct in Railway env vars
2. Check Railway PostgreSQL is running
3. Restart PostgreSQL service in Railway
4. Check Railway logs for connection errors

### GitHub OAuth Redirect Mismatch

**Symptom**: "Redirect URL mismatch" error after GitHub login

**Solution**:
1. Verify GitHub OAuth app settings
2. Set **Authorization callback URL** to: `https://your-studio-domain.vercel.app/api/auth/callback/github`
3. Set `NEXTAUTH_URL` to match your Vercel domain
4. Redeploy frontend

### Secrets Not Loading

**Symptom**: API startup logs show "missing NEXTAUTH_SECRET"

**Solution**:
1. Verify all CRITICAL env vars are set in Railway
2. Restart Railway deployment
3. Check Railway logs confirm env vars loaded

---

## 📈 Monitoring & Maintenance

### Railway Monitoring

- **Logs**: View in Railway dashboard → Logs tab
- **Metrics**: CPU, memory, network usage
- **Alerts**: Set up alerts for high resource usage

### Vercel Monitoring

- **Analytics**: Vercel Analytics dashboard
- **Web Vitals**: Core Web Vitals tracking
- **Logs**: View in Vercel dashboard → Functions logs

### Regular Maintenance

- [ ] Monitor database disk space
- [ ] Check cache hit rates (Dragonfly)
- [ ] Review API error logs weekly
- [ ] Update dependencies monthly
- [ ] Test disaster recovery procedures

---

## 🔄 Rollback Procedures

### Railway Rollback

1. Go to Railway dashboard → Deployments
2. Find previous successful deployment
3. Click "Redeploy"

### Vercel Rollback

1. Go to Vercel dashboard → Deployments
2. Find previous successful deployment
3. Click "Promote to Production"

---

## 💰 Cost Estimation

### Monthly Cost (Approximate)

- **Railway PostgreSQL**: $7/month (1GB)
- **Railway Dragonfly**: $7/month (1GB)
- **Railway API Server**: $5-15/month (auto-scaling)
- **Vercel Frontend**: $20/month (Pro plan) or $0 (Hobby)
- **Pinata IPFS**: $20/month (Starter) or $0 (1GB free)

**Total**: ~$40-70/month for production setup

---

## ✅ Deployment Complete!

Your Ghost Agent instance is now live on:
- **Frontend**: https://your-studio-domain.vercel.app
- **Backend API**: https://api-production-xxxx.railway.app
- **Health check**: https://api-production-xxxx.railway.app/api/v1/health

---

## 🤖 LLM & Text Generation Inference Setup

This section was expanded into a dedicated guide. See [LLM Setup Guide](./LLM_SETUP_GUIDE.md) for complete information on:

- Deploying TGI on Railway with GPU
- Deploying TGI on Modal.com (serverless)
- Local TGI setup for development
- Cost analysis and optimization
- Troubleshooting

### Quick Links:
- **Railway GPU**: Most reliable, ~$1,800-3,240/month
- **Modal.com**: Cost-effective, $0.10-0.20/request
- **Local**: Development only, just GPU cost

### Critical Environment Variables:
```bash
LLM_ENDPOINT=https://your-tgi-endpoint.com
HUGGING_FACE_HUB_TOKEN=hf_xxxxx
MODEL_IDS=deepseek-coder-33b,qwen-32b,starcoder-7b
```

**For complete step-by-step LLM setup, see: [docs/LLM_SETUP_GUIDE.md](./LLM_SETUP_GUIDE.md)**
