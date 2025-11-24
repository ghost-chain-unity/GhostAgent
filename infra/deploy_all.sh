#!/usr/bin/env bash
# deploy_all.sh - automate deployment steps (dry-run friendly)
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "Root: $ROOT_DIR"

echo "STEP 0: Ensure env variables are set (see .env.example)"
if [ ! -f "$ROOT_DIR/.env" ]; then
  echo ".env file missing. Copy .env.example to .env and edit."
  exit 1
fi

# load env (simple)
export $(grep -v '^#' $ROOT_DIR/.env | xargs)

echo "STEP 1: Build and push TGI image (if using custom host)"
if [ -n "${DO_DEPLOY_TGI:-}" ]; then
  echo "Building TGI image..."
  docker build -t llm-tgi:latest services/tgi
  echo "NOTE: push to your registry as needed (aws ecr/ghcr)"
fi

echo "STEP 2: Deploy API to Railway (requires railway CLI configured)"
if command -v railway >/dev/null 2>&1; then
  cd apps/api
  if [ "${DO_DEPLOY_API:-}" = "1" ]; then
    echo "Deploying api via railway..."
    railway up --service api || echo "railway up failed; please deploy via Railway dashboard"
  else
    echo "Skipping API deploy (set DO_DEPLOY_API=1 to enable)"
  fi
  cd - >/dev/null
else
  echo "Railway CLI not found - skipping API auto deploy"
fi

echo "STEP 3: Deploy studio to Vercel (requires Vercel CLI)"
if command -v vercel >/dev/null 2>&1; then
  cd apps/studio
  if [ "${DO_DEPLOY_STUDIO:-}" = "1" ]; then
    vercel --prod --yes || echo "vercel deploy failed; check Vercel project config"
  else
    echo "Skipping studio deploy (set DO_DEPLOY_STUDIO=1 to enable)"
  fi
  cd - >/dev/null
else
  echo "Vercel CLI not found - skipping studio auto deploy"
fi

echo "STEP 4: Deploy sandbox (optional)"
if [ "${DO_DEPLOY_SANDBOX:-}" = "1" ]; then
  docker build -t sandbox-runner:latest services/sandbox
  docker run -d --name sandbox-runner -p 4002:4002 sandbox-runner:latest
fi

echo "All requested deploy steps completed (or skipped). Review output for errors."
