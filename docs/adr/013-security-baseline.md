# ADR-013: Security Baseline & Compliance

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent handles sensitive data and requires strong security:
- **User data**: GitHub tokens, email addresses, preferences
- **Generated code**: Potentially proprietary business logic
- **API keys**: LLM, IPFS, GitHub App credentials
- **Session management**: Authentication tokens
- **Payment data**: (Future) Billing information

Security requirements:
- **OWASP Top 10 compliance**: Prevent common vulnerabilities
- **Data encryption**: At rest and in transit
- **Access control**: Role-based permissions
- **Audit logging**: Track security-relevant events
- **Secrets management**: Secure storage of credentials
- **Rate limiting**: Prevent abuse
- **Input validation**: Prevent injection attacks

Compliance needs:
- **GDPR**: User data privacy (EU users)
- **SOC 2**: (Future) Enterprise customers
- **GitHub App Security**: Secure handling of installation tokens

## Decision

**We will implement a defense-in-depth security strategy with automated security tooling.**

### Security Layers

| Layer | Controls | Tools |
|-------|----------|-------|
| **Application** | Input validation, output encoding, CSRF protection | Zod, Fastify schema validation |
| **Authentication** | OAuth 2.0, session management, JWT | NextAuth, @fastify/jwt |
| **Authorization** | RBAC, API key scoping | Custom middleware |
| **Data** | Encryption at rest/transit, secure deletion | PostgreSQL TDE, HTTPS |
| **Infrastructure** | Network isolation, secrets management | Railway, Vercel env vars |
| **Monitoring** | Audit logging, anomaly detection | Pino, Sentry |
| **Dependencies** | Vulnerability scanning, SCA | Snyk, npm audit |

## Consequences

### Positive
- **Defense in Depth**: Multiple security layers
- **Automated Scanning**: Catch vulnerabilities early
- **Standards Compliance**: OWASP, GDPR-ready
- **Developer Experience**: Security built into workflow
- **Auditability**: Complete security event logs
- **Low Overhead**: Minimal performance impact

### Negative
- **Complexity**: More code for security checks
- **Development Time**: Security reviews add time
- **False Positives**: Security scanners can be noisy
- **Maintenance**: Keep security tools updated
- **Learning Curve**: Team needs security training

### Neutral
- Need to establish security review process
- Requires regular dependency updates
- Security testing in CI/CD

## Alternatives Considered

### Alternative 1: Manual Security Reviews Only
- **Pros**:
  - Simple, no tooling overhead
  - Human judgment
- **Cons**:
  - Slow, error-prone
  - Doesn't scale
  - Misses automated checks
- **Why rejected**: 
  - Automated tools catch more issues faster

### Alternative 2: Enterprise Security Platform (Snyk Enterprise, Veracode)
- **Pros**:
  - Comprehensive coverage
  - Compliance reports
  - Dedicated support
- **Cons**:
  - Expensive ($500-2000/month)
  - Overkill for startup
  - Complex setup
- **Why rejected**: 
  - Too expensive for current scale
  - Free/affordable tools sufficient

### Alternative 3: Minimal Security (Move Fast)
- **Pros**:
  - Fast development
  - No overhead
- **Cons**:
  - High risk
  - Regulatory issues
  - User trust damage
- **Why rejected**: 
  - Unacceptable risk
  - Security is non-negotiable

## Implementation

### 1. Input Validation

```typescript
// Fastify schema validation
import { Type } from '@sinclair/typebox'
import S from 'fluent-json-schema'

const GenerateSchema = Type.Object({
  prompt: Type.String({ 
    minLength: 10, 
    maxLength: 10000,
    pattern: '^[a-zA-Z0-9\\s.,!?-]+$' // Prevent code injection
  }),
  language: Type.Enum(['javascript', 'python', 'go', 'rust']),
  template: Type.Optional(Type.String({ maxLength: 100 }))
})

// Zod for Next.js
import { z } from 'zod'

const projectSchema = z.object({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z0-9-_]+$/),
  description: z.string().max(500),
  isPublic: z.boolean()
})
```

### 2. Authentication & Authorization

```typescript
// JWT verification middleware (Fastify)
import { FastifyRequest, FastifyReply } from 'fastify'

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const token = request.headers.authorization?.split(' ')[1]
    if (!token) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const decoded = await request.server.jwt.verify(token)
    request.user = decoded
  } catch (err) {
    return reply.status(401).send({ error: 'Invalid token' })
  }
}

// Role-based access control
export async function requireRole(role: 'user' | 'admin') {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || request.user.role !== role) {
      return reply.status(403).send({ error: 'Forbidden' })
    }
  }
}

// Usage
app.get('/api/admin/users', {
  preHandler: [authenticate, requireRole('admin')]
}, async (request, reply) => {
  // Admin-only endpoint
})
```

### 3. SQL Injection Prevention

```typescript
// Drizzle ORM (parameterized queries)
import { eq, and } from 'drizzle-orm'

// Safe (parameterized)
const user = await db.query.users.findFirst({
  where: eq(users.email, userEmail)
})

// NEVER do this (vulnerable to SQL injection)
// const user = await db.execute(`SELECT * FROM users WHERE email = '${userEmail}'`)
```

### 4. XSS Prevention

```typescript
// React automatically escapes content
function ProjectCard({ project }) {
  // Safe - React escapes HTML
  return <div>{project.description}</div>
}

// For raw HTML (use with caution)
import DOMPurify from 'isomorphic-dompurify'

function UnsafeContent({ html }) {
  const clean = DOMPurify.sanitize(html)
  return <div dangerouslySetInnerHTML={{ __html: clean }} />
}
```

### 5. CSRF Protection

```typescript
// Next.js middleware
import { csrf } from '@edge-runtime/csrf'

export const middleware = csrf({
  secret: process.env.CSRF_SECRET!,
})

// Exclude API routes (use JWT auth instead)
export const config = {
  matcher: ['/((?!api).*)'],
}
```

### 6. Rate Limiting

```typescript
// Fastify rate limiting with Dragonfly
import rateLimit from '@fastify/rate-limit'

app.register(rateLimit, {
  max: 100, // Max requests
  timeWindow: '15 minutes',
  cache: 10000,
  redis: dragonflyClient, // Use Dragonfly for distributed rate limiting
  skipOnError: true,
  keyGenerator: (request) => {
    return request.user?.id || request.ip
  }
})

// Stricter limits for expensive endpoints
app.post('/api/v1/generate', {
  config: {
    rateLimit: {
      max: 10,
      timeWindow: '1 hour'
    }
  }
}, async (request, reply) => {
  // LLM generation (expensive)
})
```

### 7. Secrets Management

```bash
# Railway environment variables (encrypted)
DATABASE_URL=${{Postgres.DATABASE_URL}}  # Auto-injected
DRAGONFLY_URL=${{Dragonfly.DRAGONFLY_URL}}
GITHUB_PRIVATE_KEY=${{secrets.GITHUB_PRIVATE_KEY}}  # Encrypted
NEXTAUTH_SECRET=${{secrets.NEXTAUTH_SECRET}}

# Never commit secrets to git
# Use .env.example for documentation only
```

```typescript
// Validate required secrets on startup
const requiredSecrets = [
  'DATABASE_URL',
  'NEXTAUTH_SECRET',
  'GITHUB_CLIENT_SECRET'
]

for (const secret of requiredSecrets) {
  if (!process.env[secret]) {
    throw new Error(`Missing required secret: ${secret}`)
  }
}
```

### 8. Secure Headers

```typescript
// Next.js security headers
/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ]
  }
}
```

```typescript
// Fastify helmet (security headers)
import helmet from '@fastify/helmet'

app.register(helmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    }
  }
})
```

### 9. Audit Logging

```typescript
// Security event logging
import { logger } from './logger'

function auditLog(event: string, data: Record<string, any>) {
  logger.info({
    event,
    timestamp: new Date().toISOString(),
    ...data
  }, 'Security audit log')
}

// Usage
auditLog('user.login', { userId: user.id, ip: request.ip })
auditLog('project.delete', { userId, projectId, reason: 'user request' })
auditLog('api_key.created', { userId, scopes: ['read', 'write'] })
auditLog('auth.failed', { email, ip, reason: 'invalid password' })
```

### 10. Dependency Scanning

```yaml
# .github/workflows/security.yml
name: Security

on: [push, pull_request]

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      # Dependency vulnerability scanning
      - name: Run Snyk
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high
      
      # SAST (Static Application Security Testing)
      - name: Run Semgrep
        uses: returntocorp/semgrep-action@v1
        with:
          config: >-
            p/security-audit
            p/owasp-top-ten
      
      # Secret scanning
      - name: Gitleaks
        uses: gitleaks/gitleaks-action@v2
```

## GDPR Compliance

### Data Privacy Measures

```typescript
// User data deletion (GDPR Right to Erasure)
export async function deleteUserData(userId: string) {
  await db.transaction(async (tx) => {
    // Delete user projects
    await tx.delete(projects).where(eq(projects.userId, userId))
    
    // Delete IPFS content
    await tx.delete(ipfsContent).where(eq(ipfsContent.userId, userId))
    
    // Anonymize audit logs (keep for compliance)
    await tx.update(auditLogs)
      .set({ userId: 'DELETED', email: 'deleted@example.com' })
      .where(eq(auditLogs.userId, userId))
    
    // Delete user account
    await tx.delete(users).where(eq(users.id, userId))
  })
  
  auditLog('user.deleted', { userId, reason: 'GDPR request' })
}

// Data export (GDPR Right to Data Portability)
export async function exportUserData(userId: string) {
  const userData = await db.query.users.findFirst({
    where: eq(users.id, userId),
    with: {
      projects: true,
      auditLogs: true
    }
  })
  
  return {
    format: 'JSON',
    data: userData,
    generatedAt: new Date().toISOString()
  }
}
```

### Cookie Consent

```typescript
// Cookie banner component
import { useState } from 'react'
import Cookies from 'js-cookie'

export function CookieBanner() {
  const [show, setShow] = useState(!Cookies.get('cookie-consent'))
  
  const acceptCookies = () => {
    Cookies.set('cookie-consent', 'accepted', { expires: 365 })
    setShow(false)
  }
  
  if (!show) return null
  
  return (
    <div className="fixed bottom-0 inset-x-0 pb-2 sm:pb-5">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="p-2 rounded-lg bg-blue-600 shadow-lg sm:p-3">
          <p className="text-white">
            We use cookies to improve your experience. 
            <button onClick={acceptCookies}>Accept</button>
          </p>
        </div>
      </div>
    </div>
  )
}
```

## Security Checklist

### Pre-Deployment
- [ ] All secrets in environment variables (not committed)
- [ ] HTTPS enforced (Railway/Vercel auto-HTTPS)
- [ ] Security headers configured
- [ ] Input validation on all endpoints
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (content escaping)
- [ ] CSRF protection enabled
- [ ] Rate limiting configured
- [ ] Authentication working (NextAuth)
- [ ] Authorization rules enforced (RBAC)

### Post-Deployment
- [ ] Dependency scanning enabled (Snyk)
- [ ] SAST scanning enabled (Semgrep)
- [ ] Secret scanning enabled (Gitleaks)
- [ ] Audit logging active
- [ ] Security monitoring (Sentry)
- [ ] Uptime monitoring (Better Uptime)
- [ ] SSL certificate valid (auto-renewed)
- [ ] GDPR compliance measures active

## Security Incident Response

```markdown
### Incident Response Plan

1. **Detection** (via monitoring/alerts)
   - Sentry error spike
   - Unusual traffic patterns
   - Failed authentication attempts
   - Security scanner alerts

2. **Assessment** (< 30 minutes)
   - Identify affected systems
   - Estimate scope and impact
   - Classify severity (Low/Medium/High/Critical)

3. **Containment** (< 2 hours)
   - Isolate affected systems
   - Revoke compromised credentials
   - Block malicious IPs
   - Enable maintenance mode if needed

4. **Eradication** (< 24 hours)
   - Patch vulnerabilities
   - Remove malware/backdoors
   - Update dependencies
   - Rotate all secrets

5. **Recovery** (< 48 hours)
   - Restore from backups if needed
   - Verify system integrity
   - Resume normal operations
   - Monitor for recurrence

6. **Post-Incident** (< 1 week)
   - Root cause analysis
   - Update security controls
   - Improve monitoring
   - Document lessons learned
```

## Success Metrics

- [ ] Zero critical vulnerabilities in production
- [ ] 100% HTTPS coverage
- [ ] Automated security scans in CI/CD
- [ ] <1% failed authentication rate
- [ ] Security audit logging enabled
- [ ] GDPR compliance measures active
- [ ] Mean Time to Remediate (MTTR) < 48 hours for high-severity issues
- [ ] Zero security-related user data breaches

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/)
- [GDPR Compliance Guide](https://gdpr.eu/)
- [Next.js Security](https://nextjs.org/docs/advanced-features/security-headers)
- [Fastify Security](https://www.fastify.io/docs/latest/Guides/Security/)

## Related ADRs

- [ADR-007: Authentication](./007-authentication.md) - OAuth security
- [ADR-012: Observability](./012-observability-monitoring.md) - Security monitoring
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Infrastructure security
