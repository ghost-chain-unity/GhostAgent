# ADR-003: Backend Framework - Fastify

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent needs a high-performance backend API for:
- Project generation (LLM orchestration)
- GitHub integration (webhooks, OAuth, API calls)
- File management (upload, download, IPFS)
- Sandbox execution (code running)
- Rate limiting and caching
- WebSocket support (real-time updates)

Performance requirements:
- Handle 1000+ req/s for generation endpoints
- < 100ms API response time (p95)
- Minimal memory footprint
- Fast startup time (serverless-friendly)

Development requirements:
- TypeScript support
- Plugin system (extensibility)
- Schema validation (request/response)
- Easy testing
- Good developer experience

## Decision

**We will use Fastify as the backend framework.**

Fastify is a high-performance web framework for Node.js focused on speed and developer experience.

Key features:
- **Performance**: 30% faster than Express, 65k req/s
- **Schema-based validation**: JSON Schema for all routes
- **Type safety**: Full TypeScript support
- **Plugin system**: Encapsulated, reusable plugins
- **Async/await**: First-class async support
- **Low overhead**: Minimal abstraction over Node.js

Configuration:
- **Language**: TypeScript (migrating from JavaScript)
- **Validation**: Fluent JSON Schema / Zod
- **Logging**: pino (high-performance logger)
- **Testing**: tap / vitest
- **Plugins**: @fastify/cors, @fastify/jwt, @fastify/websocket

## Consequences

### Positive
- **Performance**: 2-3x faster than Express
- **Type Safety**: Schema-to-TypeScript code generation
- **Developer Experience**: Excellent TypeScript support
- **Validation**: Built-in request/response validation
- **Plugin Ecosystem**: Encapsulated, testable plugins
- **Async-first**: No callback hell, modern async/await
- **Low Memory**: Smaller footprint than Express
- **Production Ready**: Used by Netflix, Microsoft, Uber

### Negative
- **Learning Curve**: Different from Express (less familiar)
- **Smaller Community**: Less StackOverflow answers than Express
- **Plugin System**: More opinionated than Express middleware
- **Breaking Changes**: Fastify v5 has breaking changes
- **Less Middleware**: Fewer third-party middlewares than Express

### Neutral
- Need to migrate existing code from JavaScript to TypeScript
- Schema validation adds boilerplate (but improves safety)
- Plugin system requires understanding encapsulation

## Alternatives Considered

### Alternative 1: Express
- **Pros**:
  - Industry standard, huge community
  - Massive middleware ecosystem
  - Easy to learn
  - Proven at scale
- **Cons**:
  - Slower (20k req/s vs Fastify's 65k)
  - No built-in validation
  - Callback-based (harder async)
  - No TypeScript-first design
- **Why rejected**: 
  - Performance critical for LLM orchestration
  - Fastify's validation reduces bugs

### Alternative 2: Koa
- **Pros**:
  - Modern async/await
  - Minimal, unopinionated
  - Cleaner than Express
  - Middleware composition
- **Cons**:
  - Slower than Fastify
  - No built-in validation
  - Smaller community than Express
  - Less TypeScript support
- **Why rejected**: 
  - Fastify offers better performance + validation
  - Koa doesn't add enough over Fastify

### Alternative 3: Hono
- **Pros**:
  - Ultra-fast (EdgeRuntime optimized)
  - TypeScript-first
  - Modern API design
  - Cloudflare Workers support
- **Cons**:
  - Very new (less battle-tested)
  - Small ecosystem
  - Optimized for edge (we use Railway)
  - Limited plugins
- **Why rejected**: 
  - Too new for production
  - We're not deploying to edge (Railway uses VMs)

### Alternative 4: NestJS
- **Pros**:
  - Full-featured framework
  - Angular-like architecture
  - Excellent TypeScript support
  - Built-in DI, validation, ORM
- **Cons**:
  - Heavy, opinionated
  - Steep learning curve
  - Slower than Fastify
  - Overkill for API-only service
- **Why rejected**: 
  - Too heavyweight for our needs
  - We don't need full framework features

### Alternative 5: tRPC (with Next.js)
- **Pros**:
  - End-to-end type safety
  - No REST boilerplate
  - Great DX for monorepos
  - React Query integration
- **Cons**:
  - Tight coupling with frontend
  - No REST API (hard for external integrations)
  - Requires TypeScript on both ends
  - Not suitable for webhooks
- **Why rejected**: 
  - Need REST API for GitHub webhooks
  - Want independent backend deployment

## Implementation

### Project Structure
```
apps/api/
├── src/
│   ├── index.ts                # Entry point
│   ├── app.ts                  # Fastify app
│   ├── routes/
│   │   ├── generate.ts         # Project generation
│   │   ├── github.ts           # GitHub webhooks
│   │   └── health.ts           # Health check
│   ├── plugins/
│   │   ├── auth.ts             # JWT authentication
│   │   ├── cors.ts             # CORS config
│   │   └── dragonfly.ts        # Caching
│   ├── services/
│   │   ├── llm.ts              # LLM client
│   │   ├── github.ts           # GitHub API
│   │   └── ipfs.ts             # IPFS storage
│   └── schemas/
│       └── generate.ts         # Request/response schemas
└── test/
    └── routes/
```

### Fastify Server Setup
```typescript
// src/app.ts
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: 'info',
      transport: {
        target: 'pino-pretty'
      }
    }
  })

  // Plugins
  await app.register(cors, {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*'
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET!
  })

  // Routes
  await app.register(import('./routes/generate'), { prefix: '/api/v1' })
  await app.register(import('./routes/github'), { prefix: '/api/webhooks' })

  return app
}

// src/index.ts
import { buildApp } from './app'

async function start() {
  const app = await buildApp()
  
  await app.listen({
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 3001
  })
}

start()
```

### Route with Schema Validation
```typescript
// src/routes/generate.ts
import { FastifyPluginAsync } from 'fastify'
import { Type, Static } from '@sinclair/typebox'

const GenerateSchema = Type.Object({
  prompt: Type.String({ minLength: 10, maxLength: 1000 }),
  template: Type.Optional(Type.String()),
  language: Type.Enum(['javascript', 'python', 'go'])
})

type GenerateRequest = Static<typeof GenerateSchema>

export const generateRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: GenerateRequest }>('/generate', {
    schema: {
      body: GenerateSchema,
      response: {
        200: Type.Object({
          projectId: Type.String(),
          files: Type.Array(Type.Object({
            path: Type.String(),
            content: Type.String()
          }))
        })
      }
    }
  }, async (request, reply) => {
    const { prompt, template, language } = request.body
    
    // LLM generation logic
    const result = await generateProject(prompt, template, language)
    
    return result
  })
}
```

## Performance Optimizations

### Built-in Features
- Schema compilation (faster validation)
- Route prefixing (faster routing)
- Async logging (non-blocking)
- Connection pooling (database)

### Custom Optimizations
- Dragonfly caching for LLM responses
- Streaming responses for large files
- Request coalescing for duplicate calls
- Rate limiting with Dragonfly

## Success Metrics

- [x] Fastify server running on port 3001
- [x] Basic routes implemented (health, generate)
- [ ] API response time < 100ms (p95)
- [ ] Support 1000+ req/s under load
- [ ] 100% route schema validation
- [ ] Full TypeScript migration complete

## References

- [Fastify Documentation](https://www.fastify.io/)
- [Fastify TypeScript Guide](https://www.fastify.io/docs/latest/Reference/TypeScript/)
- [Fastify Plugins](https://www.fastify.io/ecosystem/)
- [Fastify Benchmarks](https://www.fastify.io/benchmarks/)

## Related ADRs

- [ADR-001: Monorepo Strategy](./001-monorepo-strategy.md) - Fastify in apps/api
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly integration
- [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS integration
- [ADR-008: LLM Strategy](./008-llm-strategy.md) - LLM orchestration
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway deployment
