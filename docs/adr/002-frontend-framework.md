# ADR-002: Frontend Framework - Next.js 14

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent needs a modern frontend framework for building the Studio application. Requirements:
- Server-side rendering (SSR) for SEO and performance
- Static generation (SSG) for marketing pages
- API routes for backend integration
- Fast development experience
- Production-ready deployment to Vercel
- TypeScript support
- React ecosystem compatibility

Use cases:
- Landing page (marketing, SEO-critical)
- Dashboard (authenticated, dynamic)
- Project generation wizard (interactive)
- Code editor integration
- GitHub OAuth authentication

## Decision

**We will use Next.js 14 with App Router.**

Key features we'll leverage:
- **App Router**: Modern routing with layouts and server components
- **Server Components**: Reduced JavaScript bundle, better performance
- **API Routes**: Backend endpoints in `/app/api`
- **Server Actions**: Form handling without client-side JS
- **Streaming SSR**: Progressive rendering for better UX
- **Image Optimization**: Built-in `next/image` component
- **Font Optimization**: `next/font` for web fonts

Configuration:
- **TypeScript**: Full type safety across app
- **Tailwind CSS**: Utility-first styling (glassmorphism + neobrutalism)
- **ESLint**: Next.js recommended config
- **Turbopack**: Fast local development (Next.js 14+)

## Consequences

### Positive
- **Performance**: SSR + static generation = fast page loads
- **SEO**: Server-rendered content crawlable by search engines
- **Developer Experience**: File-based routing, hot reload, TypeScript
- **Vercel Optimization**: Native deployment to Vercel (zero-config)
- **React 18**: Concurrent features, server components
- **API Routes**: Backend logic without separate server
- **Image Optimization**: Automatic WebP/AVIF conversion
- **Bundle Splitting**: Automatic code splitting per route

### Negative
- **Learning Curve**: App Router different from Pages Router
- **Server Components**: New mental model for data fetching
- **Opinionated**: Less flexibility than plain React
- **Vercel Lock-in**: Best experience on Vercel (but not required)
- **Build Complexity**: SSR adds complexity vs client-only SPA

### Neutral
- Need to configure for Replit (bind to 0.0.0.0:5000)
- Requires understanding of RSC (React Server Components)
- API routes coexist with Fastify backend (separate concerns)

## Alternatives Considered

### Alternative 1: Remix
- **Pros**:
  - Modern routing and data loading
  - Nested routes with layout support
  - Progressive enhancement focused
  - Great DX for forms
- **Cons**:
  - Smaller ecosystem than Next.js
  - Less mature deployment options
  - No built-in image optimization
  - Less Vercel integration
- **Why rejected**: 
  - Next.js more battle-tested
  - Better Vercel deployment (our production host)

### Alternative 2: SvelteKit
- **Pros**:
  - Less JavaScript to ship
  - Simpler mental model
  - Great performance
  - Modern routing
- **Cons**:
  - Smaller ecosystem
  - Less React library compatibility
  - Team less familiar with Svelte
  - Fewer UI libraries
- **Why rejected**: 
  - React ecosystem needed (react-live, monaco-editor)
  - Team expertise in React

### Alternative 3: Astro
- **Pros**:
  - Multi-framework support
  - Ultra-fast static sites
  - Partial hydration
  - Great for content-heavy sites
- **Cons**:
  - Less suited for dynamic apps
  - Limited client-side routing
  - Not ideal for dashboards
  - Smaller community
- **Why rejected**: 
  - Ghost Agent is app-focused, not content-focused
  - Need rich interactivity (code editor, real-time generation)

### Alternative 4: Create React App (CRA)
- **Pros**:
  - Simple, familiar
  - Pure client-side
  - Easy to understand
- **Cons**:
  - No SSR (poor SEO)
  - No API routes
  - Slower initial load
  - Deprecated (no longer maintained)
- **Why rejected**: 
  - Need SSR for landing page SEO
  - CRA officially deprecated by React team

### Alternative 5: Vite + React
- **Pros**:
  - Extremely fast dev server
  - Flexible, unopinionated
  - Great plugin ecosystem
  - Modern build tool
- **Cons**:
  - No SSR out of box
  - Need to wire SSR manually
  - No file-based routing
  - More configuration needed
- **Why rejected**: 
  - Next.js provides SSR + routing + API routes out of box
  - Would need to rebuild Next.js features manually

## Implementation

### Project Structure
```
apps/studio/
├── app/
│   ├── (marketing)/
│   │   ├── page.tsx           # Landing page (SSG)
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   │   └── page.tsx       # Dashboard (SSR)
│   │   ├── projects/
│   │   │   └── page.tsx       # Projects list
│   │   └── layout.tsx         # Auth layout
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts  # NextAuth
│   │   └── generate/route.ts            # Generation proxy
│   └── layout.tsx             # Root layout
├── components/
│   ├── ui/                    # Shadcn/ui components
│   └── features/              # Feature components
├── lib/
│   └── utils.ts
└── public/
    └── assets/
```

### Next.js Configuration
```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Use 0.0.0.0 for Replit proxy
  serverRuntimeConfig: {
    host: '0.0.0.0',
    port: 5000
  },
  
  // Allow CORS for API routes
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    ]
  },
  
  // Image optimization
  images: {
    domains: ['avatars.githubusercontent.com'],
  },
  
  // Experimental features
  experimental: {
    serverActions: true,
  },
}

module.exports = nextConfig
```

### Development Command
```json
{
  "scripts": {
    "dev": "next dev -H 0.0.0.0 -p 5000",
    "build": "next build",
    "start": "next start -H 0.0.0.0 -p 5000",
    "lint": "next lint"
  }
}
```

## Routing Strategy

### App Router Patterns
- **Marketing**: `(marketing)` group - SSG pages, public
- **Dashboard**: `(dashboard)` group - SSR pages, authenticated
- **API**: `/api` - Backend endpoints, server-only

### Data Fetching
- **Server Components**: Direct database/API calls (no client fetch)
- **Client Components**: React Query for dynamic data
- **Server Actions**: Form submissions, mutations

## Performance Optimization

### Automatic Optimizations
- Code splitting per route
- Image optimization (WebP/AVIF)
- Font optimization (next/font)
- CSS extraction and minification

### Manual Optimizations
- `loading.tsx` for instant feedback
- `error.tsx` for error boundaries
- Streaming with Suspense
- Dynamic imports for heavy components

## Success Metrics

- [x] Next.js 14 installed and configured
- [x] App Router structure created
- [x] Running on port 5000 (0.0.0.0)
- [ ] Landing page Lighthouse score > 90
- [ ] Dashboard Time to Interactive < 3s
- [ ] Bundle size < 200KB (first load JS)
- [ ] Core Web Vitals passing (LCP, FID, CLS)

## References

- [Next.js 14 Documentation](https://nextjs.org/docs)
- [App Router Guide](https://nextjs.org/docs/app)
- [React Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components)
- [Next.js Deployment (Vercel)](https://vercel.com/docs/frameworks/nextjs)

## Related ADRs

- [ADR-001: Monorepo Strategy](./001-monorepo-strategy.md) - Next.js in apps/studio
- [ADR-007: Authentication](./007-authentication.md) - NextAuth integration
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Vercel deployment
- [ADR-010: Frontend Design Strategy](./010-frontend-design-strategy.md) - UI implementation
