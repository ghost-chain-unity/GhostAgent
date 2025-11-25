# ADR-011: Testing Strategy - Vitest + Playwright

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent requires comprehensive testing to ensure:
- **Code quality**: Catch bugs before production
- **Refactoring confidence**: Safe to change code
- **Regression prevention**: Don't break existing features
- **Documentation**: Tests as living documentation
- **CI/CD integration**: Automated testing in pipeline

Testing needs:
- **Unit tests**: Individual functions, utilities
- **Integration tests**: API endpoints, database queries
- **Component tests**: React components, UI elements
- **End-to-end tests**: Complete user flows
- **Performance tests**: API response times, page load

Constraints:
- Monorepo structure (multiple packages)
- TypeScript codebase
- Next.js frontend + Fastify backend
- Limited team size (prioritize high-value tests)

## Decision

**We will use a layered testing strategy with Vitest and Playwright.**

### Test Framework Distribution

| Layer | Framework | Purpose |
|-------|-----------|---------|
| **Unit Tests** | Vitest | Fast, isolated function/class testing |
| **Integration Tests** | Vitest + Supertest | API endpoint testing |
| **Component Tests** | Vitest + React Testing Library | React component testing |
| **E2E Tests** | Playwright | Full user flow testing |

### Testing Philosophy
- **Test Pyramid**: Many unit tests, some integration tests, few E2E tests
- **Coverage Goal**: 70% overall, 90% for critical paths
- **Test First**: Write tests for bugs before fixing
- **Fast Feedback**: Unit tests < 10s, full suite < 5min

## Consequences

### Positive
- **Vitest Speed**: 10x faster than Jest (native ESM)
- **TypeScript Native**: No transform configuration needed
- **Vite Ecosystem**: Same config as Next.js/Vite apps
- **Playwright Reliability**: Flake-free E2E tests
- **Multi-Browser**: Test Chrome, Firefox, Safari
- **Parallel Execution**: Fast CI/CD pipeline
- **Watch Mode**: Instant feedback during development

### Negative
- **Learning Curve**: Team needs to learn Vitest API (different from Jest)
- **Migration Cost**: Existing tests need rewrite if moving from Jest
- **E2E Maintenance**: Playwright tests can be brittle
- **CI Time**: E2E tests add 5-10 minutes to pipeline
- **Test Data Management**: Need fixtures and factories

### Neutral
- Need to configure code coverage tools
- Requires test database for integration tests
- E2E tests need staging environment

## Alternatives Considered

### Alternative 1: Jest
- **Pros**:
  - Industry standard
  - Huge ecosystem
  - Familiar to most developers
  - Great documentation
- **Cons**:
  - Slower than Vitest (no native ESM)
  - Complex config for TypeScript
  - Heavier dependencies
- **Why rejected**: 
  - Vitest 10x faster, same API
  - Better TypeScript support

### Alternative 2: Mocha + Chai
- **Pros**:
  - Flexible, modular
  - Long-standing ecosystem
  - BDD-style assertions
- **Cons**:
  - Requires manual setup
  - No snapshot testing
  - Slower than Vitest
  - More configuration
- **Why rejected**: 
  - Vitest more modern, zero-config

### Alternative 3: Cypress (E2E)
- **Pros**:
  - Great DX (visual test runner)
  - Time-travel debugging
  - Component testing support
- **Cons**:
  - Slower than Playwright
  - No multi-browser (limited)
  - Flaky network handling
  - Heavier runtime
- **Why rejected**: 
  - Playwright faster, more reliable
  - Better multi-browser support

### Alternative 4: AVA
- **Pros**:
  - Minimal, fast
  - Concurrent test execution
  - Simple API
- **Cons**:
  - Smaller ecosystem
  - No snapshot testing
  - Less TypeScript support
  - Limited assertions
- **Why rejected**: 
  - Vitest more feature-complete

## Implementation

### Vitest Configuration

```typescript
// vitest.config.ts (root)
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/test/**'
      ],
      thresholds: {
        global: {
          statements: 70,
          branches: 70,
          functions: 70,
          lines: 70
        }
      }
    },
    setupFiles: ['./test/setup.ts']
  }
})
```

### Unit Test Example

```typescript
// packages/github-service/src/api.test.ts
import { describe, it, expect, vi } from 'vitest'
import { GitHubClient } from './api'

describe('GitHubClient', () => {
  it('should fetch user repositories', async () => {
    const client = new GitHubClient('fake-token')
    const repos = await client.getUserRepos('username')
    
    expect(repos).toBeInstanceOf(Array)
    expect(repos[0]).toHaveProperty('name')
    expect(repos[0]).toHaveProperty('full_name')
  })

  it('should handle API errors gracefully', async () => {
    const client = new GitHubClient('invalid-token')
    
    await expect(
      client.getUserRepos('nonexistent')
    ).rejects.toThrow('GitHub API error')
  })
})
```

### Integration Test Example

```typescript
// apps/api/test/routes/generate.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { buildApp } from '../../src/app'
import type { FastifyInstance } from 'fastify'

describe('POST /api/v1/generate', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildApp()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should generate a project from prompt', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/generate',
      payload: {
        prompt: 'Create a React todo app',
        language: 'javascript'
      }
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toHaveProperty('projectId')
    expect(response.json().files).toBeInstanceOf(Array)
  })

  it('should validate request body', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/generate',
      payload: {
        // Missing required fields
      }
    })

    expect(response.statusCode).toBe(400)
  })
})
```

### Component Test Example

```typescript
// apps/studio/components/ProjectCard.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProjectCard } from './ProjectCard'

describe('ProjectCard', () => {
  it('should render project name', () => {
    render(
      <ProjectCard 
        name="My Project" 
        description="A cool project"
        createdAt={new Date()}
      />
    )
    
    expect(screen.getByText('My Project')).toBeInTheDocument()
    expect(screen.getByText('A cool project')).toBeInTheDocument()
  })

  it('should handle click events', async () => {
    const handleClick = vi.fn()
    render(<ProjectCard name="Test" onClick={handleClick} />)
    
    await userEvent.click(screen.getByRole('button'))
    expect(handleClick).toHaveBeenCalledOnce()
  })
})
```

### Playwright E2E Test

```typescript
// e2e/project-generation.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Project Generation Flow', () => {
  test('should generate project from dashboard', async ({ page }) => {
    // Login
    await page.goto('/')
    await page.click('text=Sign in with GitHub')
    // ... GitHub OAuth flow mock
    
    // Navigate to dashboard
    await page.goto('/dashboard')
    
    // Start generation
    await page.click('text=New Project')
    await page.fill('[name="prompt"]', 'Create a React app')
    await page.selectOption('[name="language"]', 'javascript')
    await page.click('text=Generate')
    
    // Wait for generation
    await expect(page.locator('text=Generating...')).toBeVisible()
    await expect(page.locator('text=Project ready!')).toBeVisible({
      timeout: 30000 // LLM can take time
    })
    
    // Verify project created
    await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
  })
})
```

### Playwright Configuration

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5000',
    reuseExistingServer: !process.env.CI,
  },
})
```

## CI/CD Integration

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  unit-integration:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm test
      - run: pnpm test:coverage
      
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
      
      - run: pnpm install
      - run: npx playwright install --with-deps
      - run: pnpm test:e2e
      
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## Test Data Management

### Database Fixtures
```typescript
// test/fixtures/users.ts
export const testUsers = {
  alice: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'alice@example.com',
    name: 'Alice',
    githubId: '123456'
  },
  bob: {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'bob@example.com',
    name: 'Bob',
    githubId: '789012'
  }
}
```

### Factory Pattern
```typescript
// test/factories/project.factory.ts
import { faker } from '@faker-js/faker'

export function createProject(override = {}) {
  return {
    id: faker.string.uuid(),
    name: faker.lorem.words(3),
    description: faker.lorem.sentence(),
    userId: faker.string.uuid(),
    createdAt: new Date(),
    ...override
  }
}
```

## Coverage Requirements

| Component | Min Coverage | Critical Paths |
|-----------|--------------|----------------|
| **Utilities** | 90% | 100% |
| **API Routes** | 80% | 90% |
| **Services** | 80% | 95% |
| **Components** | 70% | N/A |
| **Overall** | 70% | 85% |

## Success Metrics

- [ ] Vitest configured for all packages
- [ ] Playwright setup with CI integration
- [ ] Unit tests for critical utilities (>90% coverage)
- [ ] Integration tests for all API routes
- [ ] E2E tests for main user flows (login, generate, download)
- [ ] Coverage report in CI/CD
- [ ] Test suite runs in < 5 minutes
- [ ] Zero flaky tests in E2E

## References

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-testing-mistakes)

## Related ADRs

- [ADR-001: Monorepo Strategy](./001-monorepo-strategy.md) - Test configuration per package
- [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js testing
- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify testing
