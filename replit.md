# LLM Web Builder - Monorepo

## Overview
This is a full-stack application for building web projects using Large Language Models (LLMs). The project is organized as a monorepo using Turborepo and pnpm workspaces.

**Current State**: Configured for Replit environment, frontend running on port 5000.

## Project Architecture

### Apps
- **apps/studio** - Next.js frontend application
  - Runs on port 5000 (0.0.0.0)
  - Uses NextAuth for GitHub authentication
  - Connects to the API backend for project generation

- **apps/api** - Fastify backend API
  - Runs on port 3001 (localhost)
  - Provides endpoints for project generation and GitHub integration
  - Uses LLM for code generation

### Packages
- **packages/github-service** - GitHub API helpers
- **packages/github-app** - GitHub App integration
- **packages/repo-fixer** - Repository fixing utilities
- **packages/self-update** - Self-update functionality

### Services
- **services/tgi** - Text Generation Interface (TGI) Docker service
- **services/sandbox** - Sandbox environment for code execution

## Recent Changes (Nov 24, 2025)
- ✅ Fixed fastify-cors package (replaced with @fastify/cors)
- ✅ Configured Next.js to run on 0.0.0.0:5000 for Replit proxy
- ✅ Configured API to bind to localhost:3001
- ✅ Added SessionProvider wrapper for NextAuth
- ✅ Installed all dependencies via pnpm
- ✅ Created workflow for Next.js Studio
- ✅ Configured deployment settings for autoscale

## Environment Variables

### Frontend (apps/studio/.env.local)
- `NEXT_PUBLIC_AGENT_URL` - URL to the backend API (default: http://localhost:3001)
- `GITHUB_CLIENT_ID` - GitHub OAuth client ID (optional, for authentication)
- `GITHUB_CLIENT_SECRET` - GitHub OAuth client secret (optional, for authentication)
- `NEXTAUTH_SECRET` - NextAuth secret for session management
- `NEXTAUTH_URL` - Full URL to the frontend application

### Backend/Root
- `HUGGING_FACE_HUB_TOKEN` - Token for Hugging Face model access
- `MODEL_IDS` - Comma-separated list of LLM model IDs
- `LLM_ENDPOINT` - URL to the LLM service (default: http://llm:8080)
- `STORAGE_DIR` - Directory for storing generated projects
- `GITHUB_APP_ID` - GitHub App ID for integration
- `GITHUB_PRIVATE_KEY` - GitHub App private key

## Development

### Running Locally
The workflow "Next.js Studio" is already configured to run the frontend:
```bash
cd apps/studio && pnpm dev
```

### Running the Backend (Optional)
If you need the API backend:
```bash
cd apps/api && pnpm dev
```

### Running Everything
```bash
pnpm dev  # Runs all apps using Turborepo
```

## Deployment
The project is configured for autoscale deployment:
- Build command: `cd apps/studio && pnpm install && pnpm build`
- Run command: `cd apps/studio && pnpm start`
- Frontend runs on port 5000

## Notes
- The LLM endpoint is optional and defaults to http://llm:8080
- GitHub authentication is optional but required for full functionality
- The project uses ES modules (type: "module" in package.json)
