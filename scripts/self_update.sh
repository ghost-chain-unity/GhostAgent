#!/usr/bin/env bash
# Simple self-update: pull from origin and run pnpm install
set -e
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "Updating repo in $REPO_DIR"
cd "$REPO_DIR"
if [ -d .git ]; then
  git fetch origin
  git pull --ff-only origin main || { echo 'Auto-merge failed. Please merge manually.'; exit 1; }
else
  echo 'Not a git repo. Please git init and set origin to enable self-update.'
  exit 1
fi
pnpm install
echo 'Update complete.'
