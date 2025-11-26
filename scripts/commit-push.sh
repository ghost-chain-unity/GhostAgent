#!/bin/bash

##############################################################################
# Interactive Commit & Push Script
# 
# Purpose: User-friendly commit and push with status display
# Usage:   bash scripts/commit-push.sh
#          bash scripts/commit-push.sh "feat: add new feature"
# 
# Features:
# - Shows current branch and uncommitted changes
# - Interactive or direct commit message input
# - Automatic push to current branch
# - Conventional commit format
##############################################################################

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if in git repo
if ! git rev-parse --git-dir > /dev/null 2>&1; then
  echo -e "${RED}❌ Not in a git repository!${NC}"
  exit 1
fi

# Get current branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

# Get git status
CHANGES=$(git status --porcelain)

if [ -z "$CHANGES" ]; then
  echo -e "${YELLOW}⚠️  No changes to commit${NC}"
  exit 0
fi

echo -e "${BLUE}=================================="
echo "📝 Commit & Push${NC}"
echo -e "${BLUE}==================================${NC}"
echo ""

# Show status
echo -e "${BLUE}📍 Branch:${NC} $CURRENT_BRANCH"
echo ""
echo -e "${BLUE}📋 Changes:${NC}"
echo "$CHANGES" | head -10
if [ $(echo "$CHANGES" | wc -l) -gt 10 ]; then
  echo "... and $(( $(echo "$CHANGES" | wc -l) - 10 )) more"
fi
echo ""

# Commit message - from argument or prompt
if [ -z "$1" ]; then
  echo -e "${BLUE}Commit message formats:${NC}"
  echo "  feat:  New feature"
  echo "  fix:   Bug fix"
  echo "  docs:  Documentation"
  echo "  lock:  Lock design tokens"
  echo "  chore: Maintenance"
  echo ""
  read -p "📝 Commit message: " COMMIT_MESSAGE
else
  COMMIT_MESSAGE="$1"
fi

if [ -z "$COMMIT_MESSAGE" ]; then
  echo -e "${RED}❌ Commit message cannot be empty${NC}"
  exit 1
fi

# Confirm
echo ""
echo -e "${YELLOW}Ready to commit and push?${NC}"
echo "  Message: $COMMIT_MESSAGE"
echo "  Branch: $CURRENT_BRANCH"
echo ""
read -p "Continue? (y/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo -e "${YELLOW}⏭️  Cancelled${NC}"
  exit 0
fi

# Stage, commit, push
echo ""
echo -e "${BLUE}📤 Staging changes...${NC}"
git add -A

echo -e "${BLUE}📝 Creating commit...${NC}"
git commit -m "$COMMIT_MESSAGE"

echo -e "${BLUE}🚀 Pushing to origin/$CURRENT_BRANCH...${NC}"
git push origin "$CURRENT_BRANCH"

# Show result
LATEST_COMMIT=$(git log -1 --oneline)
echo ""
echo -e "${GREEN}✅ Done!${NC}"
echo -e "${GREEN}Commit: $LATEST_COMMIT${NC}"
echo ""
