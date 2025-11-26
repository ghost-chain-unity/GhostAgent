#!/bin/bash

##############################################################################
# Quick Push Script (Shorthand)
# 
# Purpose: Ultra-fast commit & push with minimal interaction
# Usage:   bash scripts/quick-push.sh "commit message"
#          bash scripts/quick-push.sh  # Uses default message
# 
# Features:
# - No confirmations
# - Stages all changes
# - Commits and pushes immediately
# - Perfect for rapid development iterations
##############################################################################

set -e

COMMIT_MESSAGE="${1:-chore: update code}"
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

# Quick validation
if ! git rev-parse --git-dir > /dev/null 2>&1; then
  echo "❌ Not in a git repository!"
  exit 1
fi

# Check if there are changes
if [ -z "$(git status --porcelain)" ]; then
  echo "⚠️  Nothing to commit"
  exit 0
fi

echo "📝 Committing: $COMMIT_MESSAGE"
git add -A && git commit -m "$COMMIT_MESSAGE" && git push origin "$CURRENT_BRANCH"

echo "✅ Done! $(git log -1 --oneline)"
