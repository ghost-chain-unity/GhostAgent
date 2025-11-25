# Security Policy & Guidelines

This document outlines Ghost Agent's security practices, compliance standards, and how to report security vulnerabilities.

## Security Overview

Ghost Agent implements **defense-in-depth security** across multiple layers:

| Layer | Controls | Tools |
|-------|----------|-------|
| **Application** | Input validation, output encoding, CSRF protection | Zod, Fastify schema validation |
| **Authentication** | OAuth 2.0, session management, JWT | NextAuth, @fastify/jwt |
| **Authorization** | RBAC, API key scoping | Custom middleware |
| **Data** | Encryption at rest/transit, secure deletion | PostgreSQL, HTTPS |
| **Infrastructure** | Network isolation, secrets management | Railway, Vercel |
| **Monitoring** | Audit logging, anomaly detection | Pino, Sentry |
| **Dependencies** | Vulnerability scanning, SCA | npm audit, Snyk |

## OWASP Top 10 Compliance

### 1. Injection Attacks
**Status**: ✅ Mitigated

- **SQL Injection**: Use Drizzle ORM (parameterized queries)
- **Command Injection**: Avoid `exec()`, use `child_process.spawn()` with args array
- **Code Injection**: Sanitize LLM prompts, use Zod validation

```typescript
// ✅ Good - Parameterized query
const user = await db.select().from(users).where(eq(users.id, userId));

// ❌ Bad - Vulnerable to SQL injection
const user = await db.query(`SELECT * FROM users WHERE id = ${userId}`);
```

### 2. Broken Authentication
**Status**: ✅ Mitigated

- NextAuth with GitHub OAuth 2.0
- JWT tokens with 24-hour expiration
- Secure session storage
- CSRF token validation

```typescript
// All API routes require valid JWT
export async function projectRoutes(app: FastifyInstance) {
  app.get('/api/v1/projects', {
    onRequest: [app.authenticate], // JWT verification
    handler: async (request, reply) => {
      // Protected endpoint
    }
  });
}
```

### 3. Sensitive Data Exposure
**Status**: ✅ Mitigated

- HTTPS only (enforced in production)
- Environment variables for secrets (never committed)
- Encrypted password storage (bcrypt via NextAuth)
- Audit logging for sensitive operations
- No PII in logs (sanitize before logging)

```typescript
// ✅ Good - Sensitive info not logged
app.log.info({ userId, action: 'project_created' });

// ❌ Bad - Leaks sensitive data
app.log.info({ user: userData, password, token });
```

### 4. XML External Entities (XXE)
**Status**: ✅ Not Applicable

Ghost Agent doesn't process XML files.

### 5. Broken Access Control
**Status**: ✅ Mitigated

- Role-based access control (RBAC)
- User can only access own projects
- Admin endpoints restricted
- Rate limiting to prevent abuse

```typescript
// Only owner can delete their project
app.delete('/api/v1/projects/:id', async (request, reply) => {
  const projectId = request.params.id;
  const userId = request.user.id; // From JWT
  
  const project = await db.select().from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
  
  if (project.length === 0) {
    return reply.code(403).send({ error: 'Forbidden' });
  }
  
  await db.delete(projects).where(eq(projects.id, projectId));
});
```

### 6. Security Misconfiguration
**Status**: ✅ Mitigated

- Security headers configured (CORS, CSP, HSTS)
- Dependencies regularly updated
- Security scanning in CI/CD
- Production secrets in Railway/Vercel, not committed
- Error messages don't leak stack traces in production

### 7. Cross-Site Scripting (XSS)
**Status**: ✅ Mitigated

- React escapes JSX content by default
- Next.js sanitizes output
- Content Security Policy headers
- No dangerouslySetInnerHTML without sanitization

```typescript
// ✅ Good - React automatically escapes
<div>{userContent}</div>

// ❌ Bad - XSS vulnerability
<div dangerouslySetInnerHTML={{ __html: userContent }} />
```

### 8. Insecure Deserialization
**Status**: ✅ Mitigated

- No `eval()` or `Function()` constructor
- JSON.parse with Zod validation
- Type checking for all deserialized objects

### 9. Using Components with Known Vulnerabilities
**Status**: ✅ Mitigated

- `npm audit` run in CI/CD
- Snyk scans for vulnerabilities
- Weekly dependency updates
- Security patches applied immediately

```bash
# Run dependency check
pnpm audit
npm audit fix

# CI/CD check
npm audit --audit-level=moderate
```

### 10. Insufficient Logging & Monitoring
**Status**: ✅ Mitigated

- All security events logged with Pino
- Audit trail for user actions
- Error tracking with Sentry
- Monitoring setup in production

## Secrets Management

### Environment Variables
Store in Railway/Vercel, never commit:

```
# .env.example (SAFE - no secrets here)
DATABASE_URL=postgresql://localhost/ghost_agent
GITHUB_CLIENT_ID=your_client_id

# .env (NEVER commit)
DATABASE_URL=postgresql://user:password@host/db
GITHUB_CLIENT_SECRET=xxxxx
JWT_SECRET=xxxxx
```

### Required Secrets
- `DATABASE_URL` - PostgreSQL connection
- `GITHUB_CLIENT_ID` - GitHub OAuth app
- `GITHUB_CLIENT_SECRET` - GitHub OAuth app
- `GITHUB_PRIVATE_KEY` - GitHub App private key
- `GITHUB_WEBHOOK_SECRET` - GitHub webhook verification
- `JWT_SECRET` - Session signing key
- `NEXTAUTH_SECRET` - NextAuth encryption key
- `HUGGING_FACE_HUB_TOKEN` - LLM model access
- `IPFS_API_KEY` - Pinata/IPFS credentials

### Rotation Policy
- Rotate critical secrets quarterly
- Rotate immediately if compromised
- Use Railway/Vercel's secret management UI

## Data Protection

### User Data
- ✅ Email address (required, used for login)
- ✅ GitHub ID (required, for authentication)
- ✅ Avatar URL (optional, from GitHub)
- ✅ Preferences (optional, encrypted in DB)
- ⚠️ GitHub access token (stored securely by NextAuth)

### Project Data
- ✅ Source code (user-generated, stored in IPFS)
- ✅ Metadata (language, framework, timestamps)
- ✅ Access logs (who generated, when)

### Deletion Policy
- User can request account deletion
- Deletes user data and associated projects
- IPFS content remains (decentralized storage)
- Audit logs kept for 90 days

## Audit Logging

Log security-relevant events:

```typescript
// Audit log events
await db.insert(auditLogs).values({
  userId: user.id,
  event: 'project_created',
  action: 'CREATE',
  resourceType: 'project',
  resourceId: projectId,
  changes: { name, language, template },
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
});
```

## Incident Response

### Reporting Security Vulnerabilities
**DO NOT** create public GitHub issues for security vulnerabilities.

Email: `security@ghostagent.dev`

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if known)

We aim to respond within 48 hours and will:
1. Acknowledge receipt
2. Assess severity (CVSS score)
3. Develop and test fix
4. Release security patch
5. Publish security advisory

### Severity Levels
- **Critical** (CVSS 9-10): Immediate fix required, data breach risk
- **High** (CVSS 7-8): Fix within 1 week
- **Medium** (CVSS 4-6): Fix within 2 weeks
- **Low** (CVSS 0-3): Fix in next release

## Security Testing

### Dependency Scanning
```bash
# Check for vulnerabilities
pnpm audit

# Fix automatically
pnpm audit fix
```

### Static Analysis
```bash
# TypeScript type checking
pnpm type-check

# ESLint security rules
pnpm lint
```

### Dynamic Testing
- E2E tests cover security workflows
- Manual penetration testing (quarterly)
- Automated OWASP scanning in CI/CD

## Compliance

### GDPR (EU Users)
- ✅ Collect only necessary data
- ✅ User can export data
- ✅ User can delete account
- ✅ Data processing agreement available
- ✅ Privacy policy updated

### SOC 2 (Future)
- [ ] Audit trail and logging
- [ ] Access controls documented
- [ ] Encryption at rest and transit
- [ ] Incident response plan
- [ ] Vendor management

## Security Best Practices for Developers

### Do's ✅
- Use environment variables for secrets
- Validate all inputs with Zod
- Use parameterized queries (Drizzle ORM)
- Log security events
- Use HTTPS in production
- Implement rate limiting
- Use strong passwords (for tests)
- Review security changes carefully

### Don'ts ❌
- Don't hardcode secrets in code
- Don't use `eval()` or `Function()`
- Don't log sensitive data
- Don't use HTTP in production
- Don't skip security reviews
- Don't delay security updates
- Don't trust user input
- Don't commit `.env` files

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [GDPR Compliance Checklist](https://gdpr-info.eu/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [CWE Top 25](https://cwe.mitre.org/top25/)

---

**Version**: 1.0  
**Last Updated**: November 25, 2025  
**Next Review**: May 25, 2026
