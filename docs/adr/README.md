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
- ✅ [ADR-001: Monorepo Strategy](./001-monorepo-strategy.md) - Turborepo + pnpm
- ✅ [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway + Vercel

### Frontend
- ✅ [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js 14 with App Router
- ✅ [ADR-010: Frontend Design Strategy](./010-frontend-design-strategy.md) - Glassmorphism + Neobrutalism Hybrid

### Backend
- ✅ [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify
- ✅ [ADR-004: Database Selection](./004-database-selection.md) - PostgreSQL + Drizzle ORM
- ✅ [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly (25x faster than Redis)
- ✅ [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS (decentralized, cost-effective)

### Authentication & Security
- ✅ [ADR-007: Authentication](./007-authentication.md) - NextAuth + GitHub OAuth

### AI/ML
- 🚧 [ADR-008: LLM Strategy](./008-llm-strategy.md) - TGI + Multi-Model (DeepSeek, Qwen, StarCoder)

### Quality & Operations
- ✅ [ADR-011: Testing Strategy](./011-testing-strategy.md) - Vitest + Playwright
- ✅ [ADR-012: Observability & Monitoring](./012-observability-monitoring.md) - Railway Metrics + Vercel Analytics
- ✅ [ADR-013: Security Baseline](./013-security-baseline.md) - OWASP + GDPR Compliance

**Legend**: ✅ Accepted | 🚧 Proposed | ❌ Deprecated | ♻️ Superseded

---

## Phase Documentation

### Phase 0.2: System Design Documentation
- ✅ [System Design Documentation](./0-2-system-design.md) - Complete architecture, API design, and database schema
  - C4 architecture diagrams (context, container, component levels)
  - Complete API specification (8 endpoints with request/response examples)
  - Database ERD and Drizzle ORM schema
  - Data flow diagrams for project generation and GitHub integration
  - Production deployment architecture (Railway + Vercel)

---

## Summary

**Total ADRs**: 13  
**Accepted**: 12  
**Proposed**: 1 (ADR-008 pending TGI implementation)
**Phase Documentation**: 1 (Phase 0.2 System Design complete)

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
