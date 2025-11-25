# ADR-007: Authentication Strategy - NextAuth + GitHub OAuth

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent requires authentication for:
- **User identification**: Track who generates projects
- **GitHub integration**: Access user's GitHub repositories
- **Project ownership**: Associate projects with users
- **Rate limiting**: Per-user quotas
- **Paid features**: Premium model access, priority generation

Authentication requirements:
- OAuth with GitHub (primary identity provider)
- Session management (server-side preferred)
- JWT tokens for API access
- Secure, industry-standard implementation
- Low maintenance overhead

User flows:
1. **Landing page** → Sign in with GitHub → Dashboard
2. **Dashboard** → Generate project → Access GitHub repos
3. **GitHub App** → Install → Grant permissions → Use in Ghost Agent

## Decision

**We will use NextAuth.js with GitHub OAuth as the primary authentication method.**

Implementation:
- **Provider**: NextAuth.js v5 (Auth.js)
- **Strategy**: GitHub OAuth 2.0
- **Session**: Database sessions (PostgreSQL)
- **Tokens**: JWT for API authentication
- **Adapter**: Drizzle Adapter (PostgreSQL)

### Authentication Flow

```
User → Next.js App → NextAuth → GitHub OAuth
  ↓
GitHub redirects back with code
  ↓
NextAuth exchanges code for access token
  ↓
Store session in PostgreSQL
  ↓
Return session cookie to user
  ↓
Subsequent requests → Verify session → Grant access
```

## Consequences

### Positive
- **Easy Setup**: NextAuth handles OAuth complexity
- **GitHub Native**: Seamless GitHub integration
- **Type Safety**: Full TypeScript support
- **Secure**: Industry-standard OAuth 2.0
- **Flexible**: Can add more providers (Google, Discord, etc)
- **Session Management**: Built-in session handling
- **Database Sessions**: More secure than JWT-only
- **API Authentication**: Generate JWT for API calls
- **Next.js Integration**: Perfect fit for Next.js 14

### Negative
- **GitHub Dependency**: Users must have GitHub account
- **OAuth Complexity**: Need to configure GitHub App
- **Session Storage**: Database writes on every auth (mitigated by Dragonfly cache)
- **Provider Lock-in**: Switching providers requires migration
- **Token Refresh**: Need to handle GitHub token expiry

### Neutral
- Need to create GitHub OAuth App
- Session table in PostgreSQL (managed by Drizzle Adapter)
- Need to secure `NEXTAUTH_SECRET`

## Alternatives Considered

### Alternative 1: Clerk
- **Pros**:
  - Beautiful pre-built UI components
  - Multi-provider out of box
  - User management dashboard
  - Excellent DX
- **Cons**:
  - Vendor lock-in (proprietary)
  - Expensive ($25/month for 10K users)
  - External dependency (service downtime = our downtime)
  - Less control over auth flow
- **Why rejected**: 
  - Vendor lock-in unacceptable
  - NextAuth is free and open-source
  - We only need GitHub OAuth (Clerk overkill)

### Alternative 2: Auth0
- **Pros**:
  - Enterprise-grade
  - Multi-provider support
  - Advanced features (MFA, SSO)
  - Great documentation
- **Cons**:
  - Expensive (starts at $23/month)
  - Overkill for simple OAuth
  - External dependency
  - Complex configuration
- **Why rejected**: 
  - Cost too high for MVP
  - NextAuth sufficient for GitHub OAuth

### Alternative 3: Supabase Auth
- **Pros**:
  - Free tier generous
  - Email + social auth
  - Row-level security
  - PostgreSQL-backed
- **Cons**:
  - Vendor lock-in
  - Need to use Supabase database
  - We already use Railway PostgreSQL
  - Less Next.js integration than NextAuth
- **Why rejected**: 
  - We use Railway, not Supabase
  - NextAuth better for Next.js

### Alternative 4: Passport.js
- **Pros**:
  - Battle-tested (10+ years)
  - Huge provider ecosystem
  - Framework-agnostic
  - Flexible
- **Cons**:
  - Not designed for Next.js
  - More manual setup
  - No React components
  - Callback-based (outdated)
- **Why rejected**: 
  - NextAuth built specifically for Next.js
  - Better developer experience

### Alternative 5: Custom JWT Auth
- **Pros**:
  - Full control
  - No dependencies
  - Lightweight
- **Cons**:
  - Security risk (rolling your own auth)
  - Need to implement OAuth from scratch
  - No session management
  - More maintenance
- **Why rejected**: 
  - Security nightmare
  - Reinventing the wheel
  - NextAuth handles this better

## Implementation

### NextAuth Configuration

```typescript
// app/api/auth/[...nextauth]/route.ts
import NextAuth from 'next-auth'
import GitHub from 'next-auth/providers/github'
import { DrizzleAdapter } from '@auth/drizzle-adapter'
import { db } from '@/lib/db'

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'read:user user:email repo' // GitHub permissions
        }
      }
    })
  ],
  session: {
    strategy: 'database', // Store sessions in PostgreSQL
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async session({ session, user }) {
      // Add user ID to session
      session.user.id = user.id
      return session
    },
    async jwt({ token, account }) {
      // Store GitHub access token
      if (account) {
        token.accessToken = account.access_token
      }
      return token
    }
  }
})
```

### Database Schema (Drizzle Adapter)

```typescript
// NextAuth auto-creates these tables via Drizzle Adapter
// schema/auth.ts

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull(),
  emailVerified: timestamp('email_verified'),
  image: varchar('image', { length: 500 }),
})

export const accounts = pgTable('accounts', {
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(),
  provider: varchar('provider', { length: 50 }).notNull(),
  providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: varchar('token_type', { length: 50 }),
  scope: varchar('scope', { length: 255 }),
  id_token: text('id_token'),
})

export const sessions = pgTable('sessions', {
  sessionToken: varchar('session_token', { length: 255 }).primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires').notNull(),
})
```

### Protected Routes

```typescript
// middleware.ts (Next.js Middleware)
import { auth } from '@/app/api/auth/[...nextauth]/route'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const isAuth = !!req.auth
  const isAuthPage = req.nextUrl.pathname.startsWith('/auth')
  const isDashboard = req.nextUrl.pathname.startsWith('/dashboard')

  if (isDashboard && !isAuth) {
    // Redirect to login
    return NextResponse.redirect(new URL('/auth/signin', req.url))
  }

  if (isAuthPage && isAuth) {
    // Already logged in, redirect to dashboard
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
```

### Client-Side Usage

```typescript
// components/SignInButton.tsx
'use client'
import { signIn, signOut, useSession } from 'next-auth/react'

export function SignInButton() {
  const { data: session } = useSession()

  if (session) {
    return (
      <button onClick={() => signOut()}>
        Sign out {session.user?.name}
      </button>
    )
  }

  return (
    <button onClick={() => signIn('github')}>
      Sign in with GitHub
    </button>
  )
}
```

### Server-Side Usage

```typescript
// app/dashboard/page.tsx
import { auth } from '@/app/api/auth/[...nextauth]/route'
import { redirect } from 'next/navigation'

export default async function Dashboard() {
  const session = await auth()
  
  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div>
      <h1>Welcome, {session.user?.name}</h1>
    </div>
  )
}
```

### API Authentication

```typescript
// Fastify API JWT verification
import { FastifyRequest } from 'fastify'
import jwt from 'jsonwebtoken'

async function authenticate(request: FastifyRequest) {
  const token = request.headers.authorization?.split(' ')[1]
  
  if (!token) {
    throw new Error('Unauthorized')
  }

  const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET!)
  return decoded as { userId: string }
}

// Usage in route
app.post('/api/generate', async (request, reply) => {
  const { userId } = await authenticate(request)
  
  // User authenticated, proceed with generation
})
```

## GitHub OAuth Setup

### Create GitHub OAuth App
1. Go to GitHub Settings → Developer settings → OAuth Apps
2. Create new OAuth App:
   - **Application name**: Ghost Agent
   - **Homepage URL**: `https://ghostagent.com`
   - **Authorization callback URL**: `https://ghostagent.com/api/auth/callback/github`
3. Get Client ID and Client Secret
4. Store in environment variables

### Environment Variables
```bash
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
NEXTAUTH_SECRET=generate_with_openssl_rand_base64_32
NEXTAUTH_URL=https://your-domain.com
```

## Security Considerations

### Session Security
- HttpOnly cookies (prevent XSS)
- Secure flag (HTTPS only)
- SameSite=Lax (CSRF protection)
- Short session expiry (30 days)

### Token Storage
- Never expose access tokens to client
- Refresh tokens stored encrypted in database
- API tokens use short expiry (1 hour)

### Rate Limiting
- Limit login attempts (5 per minute)
- Cache sessions in Dragonfly (reduce DB load)

## Success Metrics

- [x] NextAuth configured with GitHub provider
- [x] SessionProvider wrapper added
- [ ] Protected routes working (middleware)
- [ ] GitHub OAuth flow tested
- [ ] Session persistence in PostgreSQL
- [ ] API authentication with JWT working
- [ ] Zero security vulnerabilities

## References

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [GitHub OAuth Guide](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [Drizzle Adapter](https://authjs.dev/reference/adapter/drizzle)
- [Auth.js Security](https://authjs.dev/concepts/security)

## Related ADRs

- [ADR-002: Frontend Framework](./002-frontend-framework.md) - Next.js integration
- [ADR-004: Database Selection](./004-database-selection.md) - Session storage
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Session caching
