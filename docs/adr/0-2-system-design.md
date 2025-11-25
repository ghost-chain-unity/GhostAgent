# Phase 0.2: System Design Documentation

> **Status**: In Progress  
> **Date**: November 25, 2025  
> **Based on**: All 13 ADRs from Phase 0.1

This document provides comprehensive system design including architecture diagrams, API specifications, and database schema.

---

## Table of Contents
1. [System Architecture](#system-architecture)
2. [API Design](#api-design)
3. [Database Schema](#database-schema)
4. [Data Flow](#data-flow)
5. [Deployment Architecture](#deployment-architecture)

---

## System Architecture

### C4 Level 1: System Context Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                      Ghost Agent Platform                       │
│                                                                 │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐ │
│  │   Developers │      │  Product     │      │  Enterprises │ │
│  │   (Users)    │      │  Teams       │      │  (Teams)     │ │
│  └──────┬───────┘      └──────┬───────┘      └──────┬───────┘ │
│         │                     │                     │          │
│         └─────────────────────┼─────────────────────┘          │
│                               │                                │
│                    ┌──────────▼────────────┐                   │
│                    │  Ghost Agent Studio   │                   │
│                    │  (Next.js Frontend)   │                   │
│                    │  Port: 5000           │                   │
│                    └──────────┬────────────┘                   │
│                               │                                │
└───────────────────────────────┼────────────────────────────────┘
                                │
                 ┌──────────────┼──────────────┐
                 │              │              │
        ┌────────▼────────┐    │    ┌─────────▼─────────┐
        │ GitHub OAuth    │    │    │ GitHub App        │
        │ (OAuth 2.0)     │    │    │ (Webhooks)        │
        └─────────────────┘    │    └───────────────────┘
                               │
                 ┌─────────────▼──────────────┐
                 │  Ghost Agent Backend API   │
                 │  (Fastify)                 │
                 │  Port: 3001                │
                 └─────────────┬──────────────┘
                               │
            ┌──────────────────┼──────────────────┐
            │                  │                  │
     ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
     │ PostgreSQL  │   │ Dragonfly   │   │ TGI (LLM)   │
     │ (Database)  │   │ (Cache)     │   │ (Inference) │
     └─────────────┘   └─────────────┘   └──────┬──────┘
                                                 │
                                    ┌────────────┴────────────┐
                                    │                         │
                           ┌────────▼──────────┐   ┌─────────▼─────────┐
                           │ IPFS (Pinata)     │   │ GitHub API        │
                           │ (Storage)         │   │ (Integration)     │
                           └───────────────────┘   └───────────────────┘
```

### C4 Level 2: Container Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                     External Systems                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────┐    ┌─────────────────┐    ┌───────────────┐   │
│  │  GitHub OAuth   │    │ GitHub API      │    │ Hugging Face  │   │
│  │  Server         │    │ REST API        │    │ (Model Hub)   │   │
│  └────────┬────────┘    └────────┬────────┘    └────────┬──────┘   │
│           │                      │                      │           │
└───────────┼──────────────────────┼──────────────────────┼───────────┘
            │                      │                      │
            │ OAuth Flow           │ Webhooks/API Calls   │ Model Downloads
            │                      │                      │
┌───────────▼──────────────────────▼──────────────────────▼───────────┐
│                    Production Services (Vercel + Railway)          │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │              Studio Frontend (Next.js 14)                  │   │
│  │  - Landing Page (Marketing)                               │   │
│  │  - Dashboard (Authenticated)                              │   │
│  │  - Project Generator Wizard                               │   │
│  │  - Code Editor (Preview)                                  │   │
│  │  - Design: Glassmorphism + Neobrutalism                   │   │
│  └────────────────────────────────────────────────────────────┘   │
│           │                                                        │
│           └─────────────────┬──────────────────────────────────┐   │
│                             │                                  │   │
│  ┌─────────────────────────▼──────────────────────────┐        │   │
│  │           API Server (Fastify + TypeScript)        │        │   │
│  ├────────────────────────────────────────────────────┤        │   │
│  │ Routes:                                            │        │   │
│  │  ✓ POST /api/v1/generate                           │        │   │
│  │  ✓ GET /api/v1/projects                            │        │   │
│  │  ✓ GET /api/v1/projects/:id                        │        │   │
│  │  ✓ DELETE /api/v1/projects/:id                     │        │   │
│  │  ✓ POST /api/webhooks/github                       │        │   │
│  │  ✓ GET /api/v1/models                              │        │   │
│  │  ✓ POST /api/v1/fix                                │        │   │
│  │  ✓ GET /health                                     │        │   │
│  └────────────────────────────────────────────────────┘        │   │
│           │          │          │           │                  │   │
│           │          │          │           │                  │   │
│  ┌────────▼──┐ ┌─────▼──┐ ┌────▼────┐ ┌──▼──────┐            │   │
│  │PostgreSQL │ │Dragonfly
│ │TGI Service│ │Pinata  │            │   │
│  │           │ │        │ │          │ │IPFS    │            │   │
│  │ Users     │ │Cache   │ │LLM Model │ │Storage │            │   │
│  │ Projects  │ │Sessions│ │Inference│ │Files   │            │   │
│  │ IPFS CIDs │ │Rate    │ │         │ │Archive │            │   │
│  │           │ │Limiting│ │         │ │        │            │   │
│  └───────────┘ └────────┘ └─────────┘ └────────┘            │   │
│                                                              │   │
│                                                              │   │
└──────────────────────────────────────────────────────────────┼───┘
                                                               │
       ┌───────────────────────────────────────────────────────┘
       │
       ▼ (Replit Dev Environment)
    ┌──────────────────────────┐
    │ Local Development Setup  │
    │ - All services local     │
    │ - pnpm monorepo          │
    │ - Docker Compose         │
    └──────────────────────────┘
```

### C4 Level 3: API Service Components

```
┌──────────────────────────────────────────────────────────────┐
│            Fastify API Server (apps/api)                    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Request → Middleware Layer                                │
│    ├─ CORS (@fastify/cors)                                 │
│    ├─ JWT Verification (@fastify/jwt)                      │
│    ├─ Request Logging (Pino)                               │
│    ├─ Rate Limiting (Dragonfly)                            │
│    └─ Input Validation (Typebox/JSON Schema)               │
│                                                              │
│  Route Handlers                                             │
│    ├─ Generate Service                                      │
│    │  ├─ LLM Service (TGI Client)                          │
│    │  ├─ Project Builder                                    │
│    │  └─ IPFS Upload                                        │
│    ├─ GitHub Service                                        │
│    │  ├─ OAuth Handler                                      │
│    │  ├─ Webhook Handler                                    │
│    │  └─ Repo Operations                                    │
│    └─ Project Service                                       │
│       ├─ CRUD Operations                                    │
│       ├─ Metadata Management                                │
│       └─ Sharing & Collaboration                            │
│                                                              │
│  Service Layer                                              │
│    ├─ LLM Service                                           │
│    ├─ GitHub Service                                        │
│    ├─ IPFS Service                                          │
│    ├─ Cache Service (Dragonfly)                            │
│    └─ Database Service (Drizzle ORM)                        │
│                                                              │
│  Error Handling & Logging                                   │
│    ├─ Global Error Handler                                  │
│    ├─ Structured Logging (Pino)                            │
│    ├─ Error Monitoring (Sentry)                            │
│    └─ Audit Logging                                         │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## API Design

### API Versioning Strategy

- **Version**: `v1` (in path: `/api/v1/*`)
- **Future**: Backwards compatibility through request headers
- **Deprecation**: 12-month notice before removal

### Authentication & Authorization

```
All API requests require JWT token in Authorization header:

Authorization: Bearer {jwt_token}

Token obtained from:
1. NextAuth session (frontend)
2. GitHub OAuth flow
3. API Key (future enterprise feature)

Claims in JWT:
{
  "userId": "uuid",
  "email": "user@example.com",
  "role": "user|admin",
  "scope": ["read:projects", "write:projects", "read:repos"],
  "iat": 1234567890,
  "exp": 1234571490
}
```

### Core Endpoints

#### 1. Project Generation

```typescript
POST /api/v1/generate
Content-Type: application/json

Request:
{
  "prompt": "Create a React todo app with dark mode",
  "language": "javascript",
  "template": "react-app", // optional
  "model": "auto", // auto | deepseek-33b | qwen-32b | starcoder-7b
  "advanced": {
    "maxTokens": 4096,
    "temperature": 0.3,
    "includeTests": true,
    "includeREADME": true
  }
}

Response 200:
{
  "projectId": "uuid",
  "status": "generating",
  "estimatedTime": 25,
  "files": [
    {
      "path": "package.json",
      "content": "...",
      "language": "json"
    },
    {
      "path": "src/App.tsx",
      "content": "...",
      "language": "typescript"
    }
  ],
  "metadata": {
    "language": "javascript",
    "framework": "react",
    "libraries": ["react", "react-dom", "tailwindcss"],
    "estimatedSize": "2.5MB"
  },
  "ipfsCid": "QmXxxx...", // IPFS CID if uploaded
  "downloadUrl": "https://ghostagent.com/download/{projectId}.zip"
}

Errors:
400 Bad Request - Invalid prompt or parameters
401 Unauthorized - Missing/invalid JWT
429 Too Many Requests - Rate limit exceeded (10/hour for free users)
500 Internal Server Error - Generation failed
```

#### 2. List Projects

```typescript
GET /api/v1/projects?limit=10&offset=0&sort=created_at&order=desc

Response 200:
{
  "total": 42,
  "limit": 10,
  "offset": 0,
  "projects": [
    {
      "id": "uuid",
      "name": "Todo App",
      "description": "A React todo app",
      "language": "javascript",
      "template": "react-app",
      "ipfsCid": "QmXxxx...",
      "createdAt": "2025-11-25T10:30:00Z",
      "updatedAt": "2025-11-25T10:30:00Z",
      "isPublic": false,
      "downloadCount": 5,
      "stars": 2
    }
  ]
}
```

#### 3. Get Project Details

```typescript
GET /api/v1/projects/{projectId}

Response 200:
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Todo App",
  "description": "...",
  "language": "javascript",
  "template": "react-app",
  "ipfsCid": "QmXxxx...",
  "files": [
    { "path": "...", "size": 1024 },
  ],
  "metadata": {
    "generatedAt": "2025-11-25T10:30:00Z",
    "generationTime": 25, // seconds
    "model": "deepseek-33b",
    "inputTokens": 500,
    "outputTokens": 2000,
    "cost": 0.045
  },
  "repository": {
    "owner": "username",
    "name": "todo-app",
    "url": "https://github.com/username/todo-app",
    "branch": "main"
  },
  "sharing": {
    "isPublic": false,
    "sharedWith": ["email@example.com"],
    "invitations": []
  }
}
```

#### 4. Delete Project

```typescript
DELETE /api/v1/projects/{projectId}

Response 204 No Content

Side effects:
- Delete from PostgreSQL
- Unpin from IPFS
- Delete associated GitHub PR if open
```

#### 5. Fix Code (AI-Powered)

```typescript
POST /api/v1/fix
Content-Type: application/json

Request:
{
  "projectId": "uuid",
  "type": "bugs|style|performance|security",
  "focusArea": "components/App.tsx" // optional: specific file
}

Response 202 Accepted:
{
  "fixId": "uuid",
  "status": "analyzing",
  "issues": [
    {
      "file": "src/App.tsx",
      "line": 42,
      "severity": "high|medium|low",
      "issue": "Missing error boundary",
      "suggestion": "..."
    }
  ],
  "estimatedTime": 15
}
```

#### 6. GitHub Webhook Handler

```typescript
POST /api/webhooks/github
Content-Type: application/json
X-GitHub-Signature-256: sha256=...

Request:
{
  "action": "opened|synchronize",
  "pull_request": {
    "number": 123,
    "title": "...",
    "files": [...]
  },
  "repository": {
    "full_name": "username/repo",
    "url": "..."
  }
}

Response 200 OK:
{
  "status": "processing",
  "reviewId": "uuid"
}
```

#### 7. List Available Models

```typescript
GET /api/v1/models

Response 200:
{
  "models": [
    {
      "id": "deepseek-coder-33b",
      "name": "DeepSeek Coder 33B",
      "description": "Best for complex projects",
      "tier": "complex",
      "contextWindow": 32768,
      "maxTokens": 8192,
      "costPer1kTokens": 0.0045,
      "averageSpeed": "medium",
      "languages": ["javascript", "python", "go", "rust", "typescript"]
    }
  ],
  "defaultModel": "auto"
}
```

#### 8. Health Check

```typescript
GET /health

Response 200:
{
  "status": "ok",
  "timestamp": "2025-11-25T10:30:00Z",
  "services": {
    "database": "ok",
    "cache": "ok",
    "llm": "ok",
    "storage": "ok"
  }
}
```

### Error Response Format

```json
{
  "error": {
    "code": "GENERATION_TIMEOUT",
    "message": "Project generation exceeded maximum time limit",
    "statusCode": 504,
    "details": {
      "estimatedDuration": 45,
      "maxDuration": 30,
      "suggestion": "Try with a simpler prompt or smaller framework"
    },
    "requestId": "req-abc123def456",
    "timestamp": "2025-11-25T10:30:00Z"
  }
}
```

### Rate Limiting

```
Free Tier:
- 10 generations/hour
- 5 fixes/day
- 1000 API calls/hour

Pro Tier:
- Unlimited generations
- Unlimited fixes
- 10000 API calls/hour

Limits enforced via Dragonfly cache:
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 1234567890
```

---

## Database Schema

### Entity Relationship Diagram (ERD)

```
┌─────────────────────────────────────────────────────────────┐
│                      Database Schema                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Users Table                    Projects Table             │
│  ┌──────────────────────┐      ┌──────────────────────┐   │
│  │ id (UUID, PK)        │◄─────│ id (UUID, PK)        │   │
│  │ email (VARCHAR, UQ)  │      │ userId (FK)          │   │
│  │ name (VARCHAR)       │      │ name (VARCHAR)       │   │
│  │ githubId (VARCHAR)   │      │ description (TEXT)   │   │
│  │ avatar_url           │      │ language (VARCHAR)   │   │
│  │ preferences (JSONB)  │      │ template (VARCHAR)   │   │
│  │ createdAt            │      │ ipfsCid (VARCHAR)    │   │
│  │ updatedAt            │      │ metadata (JSONB)     │   │
│  └──────────────────────┘      │ isPublic (BOOLEAN)   │   │
│           │                    │ createdAt            │   │
│           │                    │ updatedAt            │   │
│           │                    └──────────────────────┘   │
│           │                             │                │
│           │         ┌───────────────────┘                │
│           │         │                                    │
│           │    ProjectFiles Table       IPFSContent      │
│           │    ┌──────────────────┐    ┌──────────────┐ │
│           │    │ id (UUID, PK)    │◄───│ id (UUID,PK) │ │
│           │    │ projectId (FK)   │    │ cid (VARCHAR)│ │
│           │    │ path (VARCHAR)   │    │ type (VARCHAR)
│           │    │ content (TEXT)   │    │ projectId(FK)│ │
│           │    │ language (VARCHAR)   │ fileName     │ │
│           │    │ size (BIGINT)    │    │ fileSize     │ │
│           │    │ checksum (VARCHAR)   │ mimeType     │ │
│           │    └──────────────────┘    │ pinned (BOOL)│ │
│           │                            │ pinExpiry    │ │
│           │                            │ version      │ │
│           │                            │ createdAt    │ │
│           │                            └──────────────┘ │
│           │                                              │
│    Accounts Table               Sessions Table          │
│    ┌──────────────────┐        ┌──────────────────┐   │
│    │ id (UUID, PK)    │◄───────│ id (UUID, PK)    │   │
│    │ userId (FK)      │        │ userId (FK)      │   │
│    │ type (VARCHAR)   │        │ token (VARCHAR)  │   │
│    │ provider (VARCHAR)        │ expiresAt        │   │
│    │ access_token     │        │ createdAt        │   │
│    │ refresh_token    │        │ updatedAt        │   │
│    │ expires_at       │        └──────────────────┘   │
│    │ scope (VARCHAR)  │                                │
│    └──────────────────┘                                │
│                                                        │
│    AuditLogs Table                                     │
│    ┌──────────────────────────────────────────┐       │
│    │ id (UUID, PK)                            │       │
│    │ userId (FK)                              │       │
│    │ event (VARCHAR)                          │       │
│    │ action (VARCHAR)                         │       │
│    │ resourceType (VARCHAR)                   │       │
│    │ resourceId (UUID)                        │       │
│    │ changes (JSONB)                          │       │
│    │ ipAddress (VARCHAR)                      │       │
│    │ userAgent (VARCHAR)                      │       │
│    │ createdAt (TIMESTAMP)                    │       │
│    └──────────────────────────────────────────┘       │
│                                                        │
└────────────────────────────────────────────────────────┘
```

### Drizzle ORM Schema

```typescript
// schema/users.ts
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  githubId: varchar('github_id', { length: 100 }).unique(),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  preferences: json('preferences').$type<UserPreferences>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
})

// schema/projects.ts
export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  language: varchar('language', { length: 50 }),
  template: varchar('template', { length: 100 }),
  ipfsCid: varchar('ipfs_cid', { length: 100 }),
  metadata: json('metadata').$type<ProjectMetadata>(),
  isPublic: boolean('is_public').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
})

// schema/projectFiles.ts
export const projectFiles = pgTable('project_files', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  path: varchar('path', { length: 500 }).notNull(),
  content: text('content').notNull(),
  language: varchar('language', { length: 50 }),
  size: bigint('size', { mode: 'number' }),
  checksum: varchar('checksum', { length: 64 })
})

// schema/ipfsContent.ts
export const ipfsContent = pgTable('ipfs_content', {
  id: uuid('id').primaryKey().defaultRandom(),
  cid: varchar('cid', { length: 100 }).notNull().unique(),
  contentType: varchar('content_type', { length: 50 }).notNull(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  fileName: varchar('file_name', { length: 255 }),
  fileSize: bigint('file_size', { mode: 'number' }),
  mimeType: varchar('mime_type', { length: 100 }),
  pinned: boolean('pinned').default(true),
  pinExpiry: timestamp('pin_expiry'),
  version: integer('version').default(1),
  previousCid: varchar('previous_cid', { length: 100 }).references((): any => ipfsContent.cid),
  createdAt: timestamp('created_at').defaultNow()
})

// schema/auditLogs.ts
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  event: varchar('event', { length: 100 }).notNull(),
  action: varchar('action', { length: 50 }).notNull(),
  resourceType: varchar('resource_type', { length: 50 }),
  resourceId: uuid('resource_id'),
  changes: json('changes'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: varchar('user_agent', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow()
})
```

### Indexes

```sql
-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_github_id ON users(github_id);

-- Project queries
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);
CREATE INDEX idx_projects_is_public ON projects(is_public);

-- Project files
CREATE INDEX idx_project_files_project_id ON project_files(project_id);
CREATE INDEX idx_project_files_path ON project_files(project_id, path);

-- IPFS lookups
CREATE UNIQUE INDEX idx_ipfs_cid ON ipfs_content(cid);
CREATE INDEX idx_ipfs_project_id ON ipfs_content(project_id);
CREATE INDEX idx_ipfs_created_at ON ipfs_content(created_at DESC);

-- Audit logs
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_event ON audit_logs(event);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Full-text search on project names/descriptions
CREATE INDEX idx_projects_search ON projects USING gin(
  to_tsvector('english', name || ' ' || coalesce(description, ''))
);
```

---

## Data Flow

### Project Generation Flow

```
┌─────────────────┐
│   User starts   │
│   generation    │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 1. Frontend sends prompt + preferences  │
│    POST /api/v1/generate               │
│    Request: {prompt, language, model}  │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 2. API validates request (Zod schema)  │
│    - Input validation                   │
│    - Rate limiting check (Dragonfly)   │
│    - Auth verification (JWT)            │
└────────┬────────────────────────────────┘
         │
         ├─── FAIL ──► Return 400/429/401 error
         │
         ▼
┌─────────────────────────────────────────┐
│ 3. Check cache (Dragonfly)              │
│    - Hash prompt + model                │
│    - Look for cached result             │
└────────┬────────────────────────────────┘
         │
         ├─── HIT ──► Return cached files (2-3ms)
         │
         ▼
┌─────────────────────────────────────────┐
│ 4. Model Selection Logic                │
│    - Analyze prompt complexity          │
│    - Check user preferences             │
│    - Select model (Deepseek/Qwen/SC)   │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 5. Build prompt with context            │
│    - Add system instructions            │
│    - Insert code examples (few-shot)   │
│    - Set generation parameters          │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 6. Call TGI Service (LLM Inference)     │
│    - POST to TGI endpoint                │
│    - Stream tokens for real-time UX     │
│    - Timeout after 60 seconds           │
└────────┬────────────────────────────────┘
         │
         ├─── TIMEOUT ──► Return 504 error
         ├─── ERROR ────► Return 500 error
         │
         ▼
┌─────────────────────────────────────────┐
│ 7. Parse LLM response                   │
│    - Extract JSON from markdown         │
│    - Validate file structure            │
│    - Sanitize code                      │
└────────┬────────────────────────────────┘
         │
         ├─── PARSE ERROR ──► Return 502 error
         │
         ▼
┌─────────────────────────────────────────┐
│ 8. Store in PostgreSQL                  │
│    - Create project record              │
│    - Store file contents                │
│    - Record metadata                    │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 9. Upload to IPFS (Pinata/Web3.Storage)│
│    - Bundle project files               │
│    - Upload to pinning service          │
│    - Get content ID (CID)               │
│    - Store CID in DB                    │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 10. Cache result (Dragonfly)            │
│     - Store with prompt hash key        │
│     - TTL: 7 days                       │
│     - Size: <50KB per entry             │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ 11. Return response to client           │
│     - Project ID                        │
│     - File contents                     │
│     - IPFS CID                          │
│     - Download URL                      │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────┐
│ User downloads  │
│ or pushes to GH │
└─────────────────┘
```

### GitHub Integration Flow

```
┌──────────────────┐
│ User installs    │
│ GitHub App       │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────────────┐
│ GitHub sends webhook event       │
│ (installation, pull_request, etc)│
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ POST /api/webhooks/github        │
│ Verify signature                 │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Process event by type            │
├─────────────────────────────────┤
│ - installation: Store app token │
│ - issues: Trigger auto-fix      │
│ - pr: Review & suggest fixes    │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Fetch repository details         │
│ (README, package.json, etc)      │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Run code analysis                │
│ (linting, security scan, etc)    │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Generate suggestions/fixes       │
│ Use LLM to improve code          │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Create pull request with changes │
│ POST to GitHub API               │
└────────┬─────────────────────────┘
         │
         ▼
┌──────────────────────────────────┐
│ Store PR details in DB           │
│ (tracking, audit logs)           │
└──────────────────────────────────┘
```

---

## Deployment Architecture

### Production Infrastructure

```
┌────────────────────────────────────────────────────────────────┐
│                    Production Environment                      │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ Vercel CDN (Global Edge)                              │    │
│  │ - Serves Next.js frontend                             │    │
│  │ - Static assets cached                                │    │
│  │ - Auto-scaling serverless functions                   │    │
│  └───────────────────────┬───────────────────────────────┘    │
│                          │                                    │
│                          ▼ (HTTPS)                            │
│                                                               │
│  ┌───────────────────────────────────────────────────────┐    │
│  │ Railway VPC (Private Network)                         │    │
│  ├───────────────────────────────────────────────────────┤    │
│  │                                                       │    │
│  │ ┌─────────────────────────────────────────────────┐  │    │
│  │ │ Fastify API Service (Node.js)                   │  │    │
│  │ │ - Port 3001 (internal)                          │  │    │
│  │ │ - Auto-restart on crash                         │  │    │
│  │ │ - Horizontal scaling: 1-3 instances             │  │    │
│  │ └─────┬──────────────────────────────────────┬────┘  │    │
│  │       │                                      │       │    │
│  │       ▼                    ┌────────────────┘        │    │
│  │                            ▼                        │    │
│  │ ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │    │
│  │ │ PostgreSQL   │  │  Dragonfly   │  │ TGI (GPU)  │ │    │
│  │ │ DB           │  │  Cache       │  │ Service    │ │    │
│  │ │ - Port 5432  │  │  - Port 6379 │  │ - Port 8080│ │    │
│  │ │ - 5GB storage│  │  - 2GB RAM   │  │ - A10G GPU │ │    │
│  │ │ - Auto backups  │  - Persistence │  │ - 32GB RAM │ │    │
│  │ └──────────────┘  └──────────────┘  └────────────┘ │    │
│  │                                                       │    │
│  └───────────────────────────────────────────────────────┘    │
│          │                            │                       │
│          └────────────────┬───────────┘                       │
│                           │ (Private outbound)               │
│          ┌────────────────┴───────────┐                      │
│          │                            │                      │
│          ▼                            ▼                      │
│  ┌──────────────────┐      ┌──────────────────┐             │
│  │ GitHub API       │      │ Hugging Face     │             │
│  │ (Public)         │      │ Hub (Model DL)   │             │
│  └──────────────────┘      └──────────────────┘             │
│                                                               │
│          ┌────────────────┬───────────┐                      │
│          ▼                ▼           ▼                      │
│  ┌──────────────────────────────────────────┐               │
│  │ External Services                        │               │
│  ├──────────────────────────────────────────┤               │
│  │ - Pinata/Web3.Storage (IPFS pinning)    │               │
│  │ - Sentry (error tracking)               │               │
│  │ - Better Uptime (monitoring)            │               │
│  └──────────────────────────────────────────┘               │
│                                                               │
└────────────────────────────────────────────────────────────────┘
```

### Environment-Specific Configs

**Development (Replit)**:
- All services local (Docker Compose)
- SQLite for quick testing
- In-memory cache
- Mock LLM responses
- Local IPFS node (optional)

**Staging (Railway Staging)**:
- Full Railway stack
- PostgreSQL (2GB)
- Dragonfly cache
- TGI with smallest model
- Web3.Storage pinning (free tier)

**Production (Railway + Vercel)**:
- PostgreSQL (auto-scaling)
- Dragonfly cluster mode
- TGI with full model suite
- Pinata premium (1TB)
- Vercel Edge caching

---

## Success Criteria for Phase 0.2

- [ ] Architecture diagrams created and understood by all stakeholders
- [ ] API schema documented and reviewed
- [ ] Database schema validated (no N+1 queries)
- [ ] Data flow diagrams updated based on ADRs
- [ ] Deployment architecture matches ADR-009
- [ ] All endpoints have clear request/response examples
- [ ] Error handling strategy documented
- [ ] Related to all 13 ADRs and cross-referenced

---

## Next Steps (Phase 0.3)

1. **Technology Standards**
   - Code style guide (ESLint config)
   - Git branching strategy (trunk-based)
   - PR review checklist
   - Security review process

2. **Code Generation**
   - Create Turborepo pipeline for monorepo
   - Generate OpenAPI/Swagger UI
   - Auto-generate API client (TypeScript)
   - Generate Drizzle migrations

3. **Development Workflow**
   - Setup local development guide
   - Docker Compose configuration
   - Environment variable templates
   - Testing setup instructions

---

**Version**: 1.0 (Complete)  
**Last Updated**: November 25, 2025  
**Status**: ✅ Ready for implementation
