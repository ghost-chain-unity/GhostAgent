# Secrets & Environment Variables Setup Guide

Complete guide to generating, storing, and managing secrets for Ghost Agent production.

---

## 🔐 Secrets Overview

Ghost Agent requires several secrets for secure operation:

| Secret | Purpose | Length | Generated | Used By |
|--------|---------|--------|-----------|---------|
| `NEXTAUTH_SECRET` | NextAuth session encryption | 32+ chars | Once | Frontend + Backend |
| `JWT_SECRET` | API JWT token signing | 32+ chars | Once | Backend only |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth | Auto | Once | Frontend + Backend |
| `GITHUB_PRIVATE_KEY` | GitHub App authentication | Auto | Once | Backend only |
| `GITHUB_WEBHOOK_SECRET` | GitHub webhook verification | 32+ chars | Once | Backend only |
| `HUGGING_FACE_HUB_TOKEN` | HuggingFace model access | Auto | Once | Backend only |
| `IPFS_API_KEY` | Pinata authentication | Auto | Once | Backend only |
| `IPFS_API_SECRET` | Pinata authentication | Auto | Once | Backend only |
| `DRAGONFLY_PASSWORD` | Cache service password | 32+ chars | Optional | Backend only |
| `DATABASE_PASSWORD` | PostgreSQL password | 32+ chars | Once | Backend only |

---

## 🛠️ Generating Secrets

### Method 1: OpenSSL (Recommended)

```bash
# Generate 32-character secret
openssl rand -base64 32

# Example output:
# X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5

# Generate multiple at once
for i in {1..5}; do echo "Secret $i:"; openssl rand -base64 32; done
```

### Method 2: Node.js

```bash
# If you have Node.js installed
node -e "console.log(require('crypto').randomBytes(24).toString('base64'))"
```

### Method 3: Online Generator (Not Recommended for Production)

- https://generate.randomstring.com/?length=32&type=alphanumeric
- ⚠️ Only use if openssl/node not available
- Never use for highly sensitive secrets

---

## 📝 Step-by-Step Secret Setup

### 1. Generate All Secrets Locally

```bash
# Create secure secrets file (for your records only - NEVER commit to Git!)
cat > ~/.ghost-agent-secrets.txt << 'EOF'
NEXTAUTH_SECRET=$(openssl rand -base64 32)
JWT_SECRET=$(openssl rand -base64 32)
GITHUB_WEBHOOK_SECRET=$(openssl rand -base64 32)
DRAGONFLY_PASSWORD=$(openssl rand -base64 32)
DATABASE_PASSWORD=$(openssl rand -base64 32)
EOF

# Make it readable only by you
chmod 600 ~/.ghost-agent-secrets.txt

# Generate and display secrets
NEXTAUTH_SECRET=$(openssl rand -base64 32)
JWT_SECRET=$(openssl rand -base64 32)
GITHUB_WEBHOOK_SECRET=$(openssl rand -base64 32)
DRAGONFLY_PASSWORD=$(openssl rand -base64 32)
DATABASE_PASSWORD=$(openssl rand -base64 32)

echo "NEXTAUTH_SECRET: $NEXTAUTH_SECRET"
echo "JWT_SECRET: $JWT_SECRET"
echo "GITHUB_WEBHOOK_SECRET: $GITHUB_WEBHOOK_SECRET"
echo "DRAGONFLY_PASSWORD: $DRAGONFLY_PASSWORD"
echo "DATABASE_PASSWORD: $DATABASE_PASSWORD"
```

**⚠️ IMPORTANT:**
- Save these in a **password manager** (1Password, LastPass, Bitwarden)
- Never commit to Git
- Never share via email/Slack
- Store backup in secure location

---

## 🚂 Setting Secrets in Railway

### Via Railway Dashboard

```bash
# 1. Go to https://railway.app
# 2. Select your project
# 3. Go to API service
# 4. Click "Variables" tab
# 5. Add each secret:

NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
JWT_SECRET=K2mP7jL9nQ5rB3vX1xG6yW8aZ9dE2mS7kP0oU5F4hI
GITHUB_WEBHOOK_SECRET=T8pK3mL5nQ7rB2vX4xG9yW1aZ6dE8mS2kP5oU7F9hI
DRAGONFLY_PASSWORD=D9sK2mL4nQ6rB1vX3xG8yW0aZ5dE7mS1kP4oU6F8hI
DATABASE_PASSWORD=P5jK8mL1nQ3rB9vX2xG4yW6aZ0dE9mS3kP7oU1F5hI

# 6. Click Deploy to apply
```

### Via Railway CLI

```bash
# Set variable
railway variable add NEXTAUTH_SECRET X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5

# Verify
railway variable list

# Delete (if needed)
railway variable delete NEXTAUTH_SECRET
```

### Via Git Workflow

```bash
# Create .env.production (for local reference only)
cat > apps/api/.env.production << 'EOF'
NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
JWT_SECRET=K2mP7jL9nQ5rB3vX1xG6yW8aZ9dE2mS7kP0oU5F4hI
EOF

# Add to .gitignore (NEVER commit!)
echo ".env.production" >> .gitignore

# Push code (without secrets!)
git push origin main

# Manually add secrets in Railway dashboard
```

---

## ☁️ Setting Secrets in Vercel

### Via Vercel Dashboard

```bash
# 1. Go to https://vercel.com/dashboard
# 2. Select your project
# 3. Settings → Environment Variables
# 4. Add each secret:

NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
NEXTAUTH_URL=https://studio.ghostagent.com
GITHUB_CLIENT_ID=your-github-oauth-id
GITHUB_CLIENT_SECRET=your-github-oauth-secret

# 5. Check "Production" checkbox
# 6. Click "Save"
# 7. Redeploy from "Deployments" tab
```

### Via Vercel CLI

```bash
# Login
vercel login

# Set variable
vercel env add NEXTAUTH_SECRET
# Paste: X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5

# Pull variables locally
vercel env pull

# Verify (creates .env.local)
cat .env.local | grep NEXTAUTH
```

### Via .env.local (Development Only)

```bash
# Create .env.local for local development
cat > apps/studio/.env.local << 'EOF'
# Development only - never commit!
NEXTAUTH_SECRET=dev-secret-key-change-in-production
NEXTAUTH_URL=http://localhost:5000
GITHUB_CLIENT_ID=your-local-oauth-id
GITHUB_CLIENT_SECRET=your-local-oauth-secret
EOF

# Add to .gitignore
echo ".env.local" >> .gitignore
```

---

## 🔑 GitHub OAuth & App Setup

### GitHub OAuth App Secrets

```bash
# 1. Go to https://github.com/settings/developers
# 2. Create OAuth App:
   - Application name: Ghost Agent Studio (Production)
   - Homepage URL: https://studio.ghostagent.com
   - Authorization callback URL: https://studio.ghostagent.com/api/auth/callback/github

# 3. Copy secrets to Vercel:
GITHUB_CLIENT_ID=Iv1.xxxxxxxxxxxxx
GITHUB_CLIENT_SECRET=c7xxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### GitHub App Secrets

```bash
# 1. Go to https://github.com/settings/apps
# 2. Create GitHub App:
   - GitHub App name: Ghost Agent (Production)
   - Homepage URL: https://studio.ghostagent.com
   - Webhook URL: https://api-prod-xxxxx.railway.app/api/v1/webhooks/github
   - Webhook Active: ✓

# 3. Generate private key:
   - Click "Generate a private key"
   - Download PEM file
   - Convert to single-line format:

# Convert multi-line PEM to single line
cat private_key.pem | tr '\n' '\\' | sed 's/\\/\\n/g' > private_key_single_line.txt

# Copy to Railway:
GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----
GITHUB_APP_ID=123456
GITHUB_WEBHOOK_SECRET=$(openssl rand -base64 32)
```

---

## 🎯 Third-Party Service Secrets

### HuggingFace Token

```bash
# 1. Go to https://huggingface.co/settings/tokens
# 2. Create Token with "read" scope
# 3. Copy to Railway:

HUGGING_FACE_HUB_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### Pinata API Keys

```bash
# 1. Go to https://pinata.cloud/keys
# 2. Create API Key
# 3. Copy to Railway:

IPFS_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxx
IPFS_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx

# Test:
curl -H "Authorization: Bearer $IPFS_API_KEY" \
  https://api.pinata.cloud/data/testAuthentication
```

---

## 🔄 Secret Rotation

### When to Rotate

- [ ] Quarterly (every 3 months)
- [ ] After employee departure
- [ ] After security incident
- [ ] If accidentally exposed

### How to Rotate

```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -base64 32)
echo "New secret: $NEW_SECRET"

# 2. Update in Railway
railway variable delete NEXTAUTH_SECRET
railway variable add NEXTAUTH_SECRET $NEW_SECRET

# 3. Update in Vercel (if needed)
vercel env add NEXTAUTH_SECRET
# Paste: $NEW_SECRET

# 4. Trigger redeploy
railway restart  # For backend
vercel deploy --prod  # For frontend

# 5. Verify
curl https://api-prod-xxxxx.railway.app/api/v1/health
curl https://studio.ghostagent.com

# 6. Document rotation
echo "Rotated NEXTAUTH_SECRET on $(date)" >> rotation_log.txt
```

---

## 🛡️ Security Best Practices

### DO ✅

```bash
# ✅ Use strong random secrets
openssl rand -base64 32

# ✅ Store in password manager
1Password, LastPass, Bitwarden, Vault

# ✅ Use different secrets per environment
- Development: dev-secret-change-me
- Staging: staging-secret-xxxxx
- Production: production-secret-xxxxx

# ✅ Rotate quarterly
- Document rotation date
- Keep previous version for 24h rollback

# ✅ Limit access
- Only devops/lead developers can rotate
- Never share in Slack/email
- Use secure channels (password manager notes)
```

### DON'T ❌

```bash
# ❌ Commit to Git
git add .env  # NEVER!

# ❌ Use weak secrets
NEXTAUTH_SECRET=password123  # Too simple!

# ❌ Share via insecure channels
Slack: "secret is xyz123" ❌
Email: "Here's the prod secret" ❌

# ❌ Use same secret everywhere
dev_secret = prod_secret = staging_secret ❌

# ❌ Store in comments
# NEXTAUTH_SECRET=xyz123 ❌

# ❌ Hardcode in source code
const SECRET = "xyz123"  // ❌
```

---

## 🚨 Emergency Procedures

### Secret Accidentally Exposed

```bash
# 1. IMMEDIATELY revoke old secret
railway variable delete EXPOSED_SECRET

# 2. Generate new secret
NEW_SECRET=$(openssl rand -base64 32)

# 3. Update everywhere
railway variable add EXPOSED_SECRET $NEW_SECRET
vercel env add EXPOSED_SECRET $NEW_SECRET

# 4. Trigger redeploy
railway restart
vercel deploy --prod

# 5. Monitor logs for issues
railway logs -f

# 6. Document incident
echo "INCIDENT: $SECRET_NAME exposed on $(date), rotated immediately" >> incident_log.txt

# 7. If GitHub exposed: immediately regenerate GitHub tokens
#    Go to https://github.com/settings/tokens and delete exposed token
```

### Secret Rotation Checklist

- [ ] Generate new secret: `openssl rand -base64 32`
- [ ] Update Railway variable
- [ ] Update Vercel variable (if frontend needs it)
- [ ] Restart Railway: `railway restart`
- [ ] Redeploy Vercel: `vercel deploy --prod`
- [ ] Verify health check: `curl https://api-prod.../health`
- [ ] Test login: GitHub OAuth test
- [ ] Document: Add to rotation_log.txt
- [ ] Notify team (if applicable)

---

## 📋 Complete Secrets Checklist

### Development Setup

```bash
# apps/studio/.env.local
NEXTAUTH_SECRET=dev-secret-change-me
NEXTAUTH_URL=http://localhost:5000
GITHUB_CLIENT_ID=your-dev-oauth-id
GITHUB_CLIENT_SECRET=your-dev-oauth-secret

# apps/api/.env (development)
DATABASE_URL=postgresql://localhost/ghost_agent
JWT_SECRET=dev-jwt-secret-change-me
NEXTAUTH_SECRET=dev-secret-change-me  # Must match frontend
```

### Production Setup (Railway)

```bash
NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
JWT_SECRET=K2mP7jL9nQ5rB3vX1xG6yW8aZ9dE2mS7kP0oU5F4hI
GITHUB_APP_ID=123456
GITHUB_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----
GITHUB_WEBHOOK_SECRET=T8pK3mL5nQ7rB2vX4xG9yW1aZ6dE8mS2kP5oU7F9hI
HUGGING_FACE_HUB_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxx
IPFS_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxx
IPFS_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
DRAGONFLY_PASSWORD=D9sK2mL4nQ6rB1vX3xG8yW0aZ5dE7mS1kP4oU6F8hI
DATABASE_PASSWORD=P5jK8mL1nQ3rB9vX2xG4yW6aZ0dE9mS3kP7oU1F5hI
```

### Production Setup (Vercel)

```bash
NEXT_PUBLIC_AGENT_URL=https://api-prod-xxxxx.railway.app
NEXTAUTH_URL=https://studio.ghostagent.com
NEXTAUTH_SECRET=X7hK9pL2mQ8rN5vB3xG6yW1jF4aZ9dE2mS7kP0oU5
GITHUB_CLIENT_ID=Iv1.xxxxxxxxxxxxx
GITHUB_CLIENT_SECRET=c7xxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## ✅ Verification

### Test Each Secret

```bash
# NEXTAUTH_SECRET - should not error
echo $NEXTAUTH_SECRET | wc -c  # Should be > 32 chars

# JWT_SECRET - should not error
echo $JWT_SECRET | wc -c  # Should be > 32 chars

# GitHub OAuth
curl -H "Authorization: token $GITHUB_CLIENT_SECRET" \
  https://api.github.com/user

# HuggingFace token
curl -H "Authorization: Bearer $HUGGING_FACE_HUB_TOKEN" \
  https://huggingface.co/api/whoami

# Pinata API
curl -H "Authorization: Bearer $IPFS_API_KEY" \
  https://api.pinata.cloud/data/testAuthentication
```

---

## 📚 References

- [NextAuth.js Security](https://next-auth.js.org/configuration/options)
- [Railway Environment Variables](https://docs.railway.app/develop/variables)
- [Vercel Environment Variables](https://vercel.com/docs/environment-variables)
- [GitHub OAuth Apps](https://docs.github.com/en/apps/oauth-apps)
- [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
