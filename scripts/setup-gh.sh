#!/bin/bash

##############################################################################
# GitHub CLI Setup Script (HTTPS + GITHUB_TOKEN)
# 
# Purpose: Authenticate GitHub CLI with HTTPS protocol using GITHUB_TOKEN
# Usage:   bash scripts/setup-gh.sh
# 
# Requirements:
# - GITHUB_TOKEN must be set as a Replit secret
# - GitHub CLI (gh) must be installed
##############################################################################

set -e

echo "🔐 GitHub CLI Setup (HTTPS Mode)"
echo "=================================="
echo ""

# Check if GITHUB_TOKEN is available
if [ -z "$GITHUB_TOKEN" ]; then
  echo "❌ ERROR: GITHUB_TOKEN is not set!"
  echo ""
  echo "📋 To fix this:"
  echo "   1. Go to: https://github.com/settings/tokens"
  echo "   2. Generate new token with scopes:"
  echo "      - repo (Full control of private repositories)"
  echo "      - workflow (Actions)"
  echo "   3. Add to Replit secrets as GITHUB_TOKEN"
  echo "   4. Run this script again"
  echo ""
  exit 1
fi

# Check if GitHub CLI is installed
if ! command -v gh &> /dev/null; then
  echo "❌ ERROR: GitHub CLI not found!"
  echo ""
  echo "📋 To install: Run 'which gh' or install via your package manager"
  exit 1
fi

echo "✅ GITHUB_TOKEN found (length: ${#GITHUB_TOKEN})"
echo "✅ GitHub CLI version: $(gh --version)"
echo ""

# Check if already authenticated
if gh auth status > /dev/null 2>&1; then
  CURRENT_USER=$(gh api user --jq '.login' 2>/dev/null || echo "unknown")
  echo "ℹ️  Already authenticated as: @$CURRENT_USER"
  echo ""
  read -p "Re-authenticate? (y/n): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "✅ Setup skipped"
    exit 0
  fi
  echo ""
fi

# Authenticate using GITHUB_TOKEN
echo "🔑 Authenticating with GITHUB_TOKEN..."
echo "$GITHUB_TOKEN" | gh auth login --with-token

echo ""
echo "✅ GitHub CLI authenticated successfully!"
echo ""
echo "🌐 Protocol: HTTPS (configured automatically by gh)"
echo "📝 Token storage: Secure (gh manages this)"
echo ""
echo "📌 Next steps:"
echo "   1. Test: gh repo create <name> --public/--private"
echo "   2. Or use: bash scripts/commit-push.sh"
echo ""
