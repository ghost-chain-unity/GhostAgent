# Ghost Agent API Documentation

## Overview

Ghost Agent REST API provides endpoints for project generation, management, and code execution. The API is built with Fastify and includes comprehensive validation, error handling, and rate limiting.

**Base URL**: `https://api.ghostagent.com/api/v1` (Production)
**Development**: `http://localhost:3001/api/v1`

## Authentication

All API requests (except public endpoints) require authentication via bearer token or GitHub OAuth.

```bash
Authorization: Bearer YOUR_JWT_TOKEN
```

For GitHub integration, use GitHub App installation tokens:

```bash
Authorization: Bearer github_pat_YOUR_GITHUB_TOKEN
```

## Rate Limiting

- **Authenticated requests**: 1000 requests/hour
- **Unauthenticated requests**: 100 requests/hour
- **Rate limit headers**:
  - `X-RateLimit-Limit`: Request limit
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Reset timestamp

## Error Responses

All error responses follow standard format:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": {
    "field": "name",
    "message": "Name is required"
  }
}
```

### Common Status Codes

- `200`: Success
- `201`: Created
- `400`: Bad Request (validation error)
- `401`: Unauthorized (missing/invalid token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (duplicate resource)
- `422`: Unprocessable Entity (semantic error)
- `429`: Too Many Requests (rate limited)
- `500`: Internal Server Error

## Endpoints

### Health Check

#### `GET /health`

Health check endpoint for monitoring.

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2025-01-26T12:00:00Z",
  "uptime": 3600,
  "version": "1.0.0"
}
```

---

### Projects

#### `GET /projects`

List all projects for authenticated user with pagination.

**Query Parameters**:
- `page` (number, default: 1) - Page number
- `limit` (number, default: 20, max: 100) - Items per page
- `sortBy` (string, default: "createdAt") - Sort field: `name`, `createdAt`, `updatedAt`
- `sortOrder` (string, default: "desc") - Sort order: `asc`, `desc`

**Response**:
```json
{
  "data": [
    {
      "id": "project-123",
      "name": "my-project",
      "description": "My awesome project",
      "template": "next-js-starter",
      "status": "completed",
      "createdAt": "2025-01-26T12:00:00Z",
      "updatedAt": "2025-01-26T12:05:00Z"
    }
  ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 20,
    "pages": 3
  }
}
```

---

#### `POST /projects`

Create a new project.

**Request Body**:
```json
{
  "name": "my-project",
  "description": "Project description",
  "template": "next-js-starter",
  "customization": {
    "language": "typescript",
    "styling": "tailwind",
    "features": ["authentication", "database"]
  }
}
```

**Response**: `201 Created`
```json
{
  "id": "project-123",
  "name": "my-project",
  "description": "Project description",
  "status": "created",
  "createdAt": "2025-01-26T12:00:00Z"
}
```

---

#### `GET /projects/{projectId}`

Fetch project details with all files.

**Response**:
```json
{
  "id": "project-123",
  "name": "my-project",
  "status": "completed",
  "files": [
    {
      "path": "package.json",
      "size": 1024,
      "contentHash": "abc123",
      "ipfsHash": "QmXxxx"
    }
  ],
  "createdAt": "2025-01-26T12:00:00Z"
}
```

---

#### `PATCH /projects/{projectId}`

Update project metadata.

**Request Body**:
```json
{
  "name": "updated-name",
  "description": "Updated description"
}
```

---

#### `DELETE /projects/{projectId}`

Soft delete a project (marks as deleted, doesn't remove files).

**Response**: `204 No Content`

---

### Code Generation

#### `POST /generate/project`

Generate a new project using AI.

**Request Body**:
```json
{
  "description": "Create a React dashboard for monitoring metrics",
  "template": "react-starter",
  "options": {
    "language": "typescript",
    "framework": "react",
    "styling": "tailwind",
    "withTests": true,
    "withDocs": true
  }
}
```

**Response**: `202 Accepted` (Streaming)
```json
{
  "jobId": "gen-job-123",
  "status": "processing",
  "progress": 0,
  "estimatedTime": 120
}
```

**Server-Sent Events Stream**:
```
data: {"type": "progress", "progress": 25}
data: {"type": "step", "step": "Creating project structure"}
data: {"type": "file", "path": "src/App.tsx", "content": "..."}
data: {"type": "complete", "projectId": "project-123"}
```

---

#### `GET /models`

List available AI models and their capabilities.

**Response**:
```json
{
  "models": [
    {
      "id": "deepseek-coder-33b",
      "name": "DeepSeek Coder 33B",
      "provider": "HuggingFace",
      "capabilities": ["code-generation", "code-review", "documentation"],
      "contextWindow": 32000,
      "maxTokens": 8000,
      "costPer1kTokens": 0.001
    },
    {
      "id": "qwen-coder-32b",
      "name": "Qwen Coder 32B",
      "provider": "Alibaba",
      "capabilities": ["code-generation", "code-review"],
      "contextWindow": 32000,
      "maxTokens": 8000,
      "costPer1kTokens": 0.0008
    }
  ]
}
```

---

## Webhooks

### GitHub Integration Events

Subscribe to project events via GitHub webhooks:

```json
{
  "event": "pull_request",
  "action": "opened",
  "projectId": "project-123",
  "prUrl": "https://github.com/user/repo/pull/123",
  "timestamp": "2025-01-26T12:00:00Z"
}
```

---

## SDK/Client Libraries

### JavaScript/TypeScript

```bash
npm install @ghostagent/sdk
```

```typescript
import { GhostAgent } from '@ghostagent/sdk';

const client = new GhostAgent({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.ghostagent.com/api/v1'
});

// Generate project
const job = await client.projects.generate({
  description: 'Create a React dashboard',
  template: 'react-starter'
});

// Poll for completion
const project = await job.waitForCompletion();
```

---

## Migration Guide

### v0 → v1

The API moved from `/api/v0` to `/api/v1` with breaking changes:

**Changed**:
- Project creation now requires `template` field
- Removed `/projects/{id}/download` endpoint (use file API instead)
- Changed rate limit headers format

**New Features**:
- Server-Sent Events for streaming responses
- Webhook subscriptions for GitHub events
- File-level IPFS pinning control

---

## Support & Resources

- **GitHub Issues**: [Report bugs](https://github.com/ghostagent/ghost-agent/issues)
- **Documentation**: [Full docs](https://docs.ghostagent.com)
- **Community**: [Discord](https://discord.gg/ghostagent)
- **Status**: [API Status Page](https://status.ghostagent.com)
