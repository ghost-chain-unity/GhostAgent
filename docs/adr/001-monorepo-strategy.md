# ADR-001: Monorepo Strategy - Turborepo + pnpm

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent consists of multiple interconnected applications and packages:
- **Frontend**: Next.js studio application
- **Backend**: Fastify API server
- **Services**: TGI (LLM), Sandbox (code execution)
- **Shared Packages**: GitHub helpers, utilities, types

Project organization strategies:
- **Polyrepo**: Separate repositories for each app/package
- **Monorepo**: Single repository with multiple packages
- **Monolith**: Single large application

Challenges:
- Code sharing between frontend and backend (types, utilities)
- Consistent versioning and dependency management
- Coordinated deployments and testing
- Developer experience (DX) and onboarding

## Decision

**We will use a monorepo with Turborepo and pnpm workspaces.**

Structure:
```
/
├── apps/
│   ├── studio/          # Next.js frontend
│   ├── api/             # Fastify backend
│   └── ...
├── packages/
│   ├── github-service/  # Shared GitHub utilities
│   ├── types/           # Shared TypeScript types
│   └── ...
├── services/
│   ├── tgi/            # LLM service
│   └── sandbox/        # Code execution
└── pnpm-workspace.yaml
```

**Why Turborepo?**
- Built-in remote caching (faster CI/CD)
- Parallel task execution
- Smart dependency graphs
- Zero-config for most use cases
- Excellent developer experience

**Why pnpm?**
- Fastest package manager (3x faster than npm)
- Efficient disk space usage (content-addressable storage)
- Strict dependency resolution (no phantom dependencies)
- Built-in workspace support

## Consequences

### Positive
- **Code Sharing**: Easy to share types, utilities between apps
- **Atomic Changes**: Single PR can update frontend + backend
- **Consistent Dependencies**: One lock file, synchronized versions
- **Fast Builds**: Turborepo caching = 85% faster CI/CD
- **Better DX**: Single `pnpm install`, unified scripts
- **Type Safety**: Shared TypeScript types between apps
- **Easier Refactoring**: Cross-package changes in one commit

### Negative
- **Learning Curve**: Team needs to understand monorepo concepts
- **Build Complexity**: More sophisticated build orchestration
- **Git History**: All changes in one repo (harder to track individual apps)
- **CI/CD Setup**: Requires smart caching and selective builds
- **Larger Repo**: More files to clone (mitigated by shallow clones)

### Neutral
- Need to configure Turborepo pipeline
- Requires pnpm installation on all environments
- Need workspace-aware tooling (ESLint, TypeScript)

## Alternatives Considered

### Alternative 1: Polyrepo (Multiple Repositories)
- **Pros**: 
  - Independent versioning per app
  - Smaller repo sizes
  - Clear ownership boundaries
  - Simpler CI/CD per repo
- **Cons**:
  - Difficult to share code (need to publish packages)
  - Coordinated changes require multiple PRs
  - Dependency hell (version mismatches)
  - Slower development (cross-repo changes)
- **Why rejected**: 
  - Too much overhead for a small team
  - Frontend/backend share many types and utilities

### Alternative 2: Nx Monorepo
- **Pros**:
  - More features than Turborepo (code generation, graph visualization)
  - Strong Angular/React integration
  - Mature ecosystem
- **Cons**:
  - Heavier, more opinionated
  - Steeper learning curve
  - More configuration required
  - Slower than Turborepo for simple use cases
- **Why rejected**: 
  - Overkill for our needs
  - Turborepo is simpler and faster

### Alternative 3: Lerna
- **Pros**:
  - Pioneer of monorepo tooling
  - Good for library publishing
- **Cons**:
  - Slower than modern alternatives
  - Less active development (archived in 2022, revived by Nx)
  - No built-in caching
- **Why rejected**: 
  - Outdated compared to Turborepo
  - Poor performance

### Alternative 4: Rush
- **Pros**:
  - Designed for large-scale monorepos
  - Strong at Microsoft (dogfooded)
- **Cons**:
  - Complex setup
  - Optimized for 100+ packages (overkill)
  - Smaller community
- **Why rejected**: 
  - Too enterprise-focused
  - Turborepo better for small-medium teams

## Implementation

### Workspace Configuration
```yaml
# pnpm-workspace.yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'services/*'
```

### Turborepo Pipeline
```json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    }
  }
}
```

### Package Scripts
```json
{
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint"
  }
}
```

## Success Metrics

- [x] All apps/packages in single repo
- [x] Shared types between apps working
- [x] Turborepo caching enabled
- [ ] CI/CD build time < 3 minutes (with cache)
- [ ] Developer setup time < 5 minutes
- [ ] Zero phantom dependencies

## References

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [pnpm Workspaces](https://pnpm.io/workspaces)
- [Vercel Monorepo Guide](https://vercel.com/docs/monorepos)
- [Monorepo.tools Comparison](https://monorepo.tools/)

## Related ADRs

- [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js in apps/studio
- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify in apps/api
