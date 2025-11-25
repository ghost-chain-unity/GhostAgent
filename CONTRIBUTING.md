# Contributing to Ghost Agent

Thank you for your interest in contributing to Ghost Agent! This document outlines our development workflow, code standards, and how to submit contributions.

## Development Workflow - Trunk-Based Development

We follow **trunk-based development** to ensure fast, continuous integration:

### Branching Strategy
- **Main branch**: `main` (always production-ready)
- **Feature branches**: `feature/description` or `feat/description`
- **Bugfix branches**: `fix/description` or `bugfix/description`
- **Chore branches**: `chore/description`

### Commit Convention (Conventional Commits)

```
<type>(<scope>): <subject>
<BLANK LINE>
<body>
<BLANK LINE>
<footer>
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style changes (formatting, semicolons, etc)
- `refactor`: Code refactoring without changing functionality
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Build, dependencies, tooling

**Examples**:
```
feat(api): add project deletion endpoint
fix(db): handle null values in project metadata
docs(readme): update installation instructions
refactor(middleware): extract cors setup to separate file
```

### Pull Request Process

1. **Create feature branch** from `main`:
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make changes** and ensure:
   - Tests pass: `pnpm test`
   - Linting passes: `pnpm lint`
   - Types check: `pnpm type-check`
   - Code is formatted: `pnpm format`

3. **Commit with conventional messages**:
   ```bash
   git add .
   git commit -m "feat(api): add project endpoint"
   ```

4. **Push and create PR**:
   ```bash
   git push origin feature/my-feature
   ```

5. **PR Requirements**:
   - ✅ All CI checks pass
   - ✅ At least one approval
   - ✅ Tests included for new features (>70% coverage)
   - ✅ Documentation updated if needed
   - ✅ No conflicts with `main`

6. **Merge strategy**: Squash and merge (single commit per feature)

## Code Standards

### TypeScript
- Strict mode enabled
- No `any` types (use proper types or `unknown` with type guards)
- Explicit return types for functions

### File Organization
```
src/
├── db/              # Database layer (Drizzle ORM)
├── middleware/      # Fastify middleware
├── routes/          # API route handlers
├── services/        # Business logic services
├── types/           # TypeScript type definitions
└── index.ts         # Main entry point
```

### Naming Conventions
- **Files**: kebab-case (e.g., `user-service.ts`)
- **Directories**: kebab-case (e.g., `src/middleware`)
- **Functions**: camelCase (e.g., `getUserById()`)
- **Classes**: PascalCase (e.g., `UserService`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_REQUESTS`)
- **Enums**: PascalCase (e.g., `UserRole`)
- **Types/Interfaces**: PascalCase (e.g., `UserResponse`)

### Code Style
- 100 character line limit
- 2 spaces indentation
- Single quotes for strings
- Trailing commas in multi-line objects/arrays
- Arrow functions preferred over `function` keyword

### Example Code
```typescript
// ✅ Good
export async function generateProject(
  prompt: string,
  options: GenerateOptions
): Promise<ProjectResponse> {
  const validated = GenerateSchema.parse({ prompt, options });
  const result = await llmService.generate(validated);
  return result;
}

// ❌ Bad
export async function generateProject(prompt: any, options: any) {
  return await llmService.generate(prompt, options);
}
```

## Documentation Standards

### README Files
- Should be at directory root
- Include purpose, usage, and examples
- Link to related ADRs for architecture decisions

### Code Comments
- Comment **why**, not **what** (code shows what)
- Use `//` for single-line comments
- Use `/* */` for multi-line comments
- Doc comments for functions and types:

```typescript
/**
 * Generates a project from user prompt using LLM
 * @param prompt - User's project description
 * @param options - Generation options (model, language, etc)
 * @returns Generated project files and metadata
 * @throws {ValidationError} If prompt or options are invalid
 */
export async function generateProject(
  prompt: string,
  options: GenerateOptions
): Promise<ProjectResponse> {
  // Implementation
}
```

### ADR References
Link to relevant ADRs in code/docs:
```markdown
See [ADR-003: Backend Framework](./docs/adr/003-backend-framework.md) for why we chose Fastify
```

## Testing Standards (ADR-011)

### Test Pyramid
- **Unit Tests** (70%): Utilities, validators, business logic
- **Integration Tests** (20%): API endpoints, database queries
- **E2E Tests** (10%): Critical user workflows

### Coverage Goals
- Overall: **70% minimum**
- Critical paths: **90% minimum**
- CI fails if coverage drops

### Running Tests
```bash
# Unit and integration tests
pnpm test

# Watch mode for development
pnpm test:watch

# E2E tests (needs staging server)
pnpm test:e2e

# Coverage report
pnpm test:coverage
```

### Test File Organization
```
src/
├── db/
│   ├── schema.ts
│   └── schema.test.ts
├── routes/
│   ├── projects.ts
│   └── projects.test.ts
```

## Security Standards (ADR-013)

### Input Validation
- Always validate API inputs with Zod schemas
- Sanitize user data before database queries
- Validate file uploads (size, type)

### Secrets Management
- Never commit `.env` files or secrets
- Use `process.env` for all secrets
- Rotate secrets regularly in production
- Document required env vars in `.env.example`

### OWASP Top 10 Compliance
1. ✅ Input validation (Zod)
2. ✅ CORS middleware
3. ✅ Rate limiting (planned)
4. ✅ SQL injection protection (Drizzle ORM)
5. ✅ Broken auth (NextAuth + JWT)
6. ✅ Security logging (Pino)
7. ✅ HTTPS only in production
8. ✅ Dependency scanning (npm audit)

## Performance Standards

### API Response Time Budget
- Health check: < 50ms
- Project list: < 500ms
- Project generation: < 60s (with LLM)
- Create/Update/Delete: < 200ms

### UI Load Time Budget
- First paint: < 1s
- Interaction ready: < 3s
- Core Web Vitals: LCP < 2.5s, CLS < 0.1

## Pre-Commit Setup

We use Husky and lint-staged for automated checks:

```bash
# Install hooks
pnpm install

# Hooks run automatically on commit:
# - ESLint (fix violations)
# - Prettier (format code)
# - Type check (TypeScript)
```

## Getting Help

- **Questions**: Create a discussion
- **Bugs**: Create an issue with reproduction steps
- **Security issues**: Email security@ghostagent.dev (do NOT create public issue)
- **Architecture**: See `/docs/adr/` for design decisions

## Code of Conduct

- Be respectful and inclusive
- Give and receive constructive feedback
- Focus on ideas, not people
- No harassment or discrimination

---

**Version**: 1.0  
**Last Updated**: November 25, 2025
