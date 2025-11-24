# Architecture Decision Records (ADR)

## What is an ADR?

An Architecture Decision Record (ADR) captures an important architectural decision made along with its context and consequences.

## Why ADRs?

- **Consistency**: Ensure all team members understand architectural decisions
- **Knowledge Transfer**: New team members can understand why decisions were made
- **Change Management**: Track evolution of architectural decisions over time
- **Avoid Repeating Mistakes**: Learn from past decisions

## ADR Index

### Infrastructure & Deployment
- [ADR-001: Monorepo Strategy](./001-monorepo-strategy.md) - Turborepo + pnpm
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway + Vercel

### Frontend
- [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js

### Backend
- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify
- [ADR-004: Database Selection](./004-database-selection.md) - PostgreSQL
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly
- [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS

### Authentication & Security
- [ADR-007: Authentication](./007-authentication.md) - NextAuth + GitHub

### AI/ML
- [ADR-008: LLM Strategy](./008-llm-strategy.md) - TGI + Multi-Model

## Creating a New ADR

1. Copy `template.md` to a new file with the next sequential number
2. Fill in all sections
3. Get feedback from team
4. Mark as "Accepted" when consensus is reached
5. Update this README with a link to the new ADR

## ADR Lifecycle

```
Proposed → Accepted → [Deprecated | Superseded]
```

- **Proposed**: Under discussion
- **Accepted**: Team has agreed and is implementing
- **Deprecated**: No longer relevant but kept for historical context
- **Superseded**: Replaced by a newer ADR (link to the new one)
