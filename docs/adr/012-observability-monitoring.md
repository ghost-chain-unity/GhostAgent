# ADR-012: Observability & Monitoring Strategy

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent requires comprehensive observability for:
- **Performance monitoring**: Track API latency, LLM inference time
- **Error tracking**: Catch and diagnose production errors
- **Usage analytics**: Understand user behavior, feature adoption
- **Cost monitoring**: Track LLM costs, storage usage, infrastructure spend
- **Alerts**: Proactive notification of issues

Observability pillars:
- **Logs**: Structured application logs
- **Metrics**: Quantitative measurements (latency, throughput)
- **Traces**: Distributed request tracing
- **Alerts**: Automated incident detection

Constraints:
- Small team (need simple, automated solutions)
- Multi-service architecture (Next.js, Fastify, TGI, PostgreSQL)
- Budget-conscious (prefer affordable or free tiers)
- Developer-friendly (good DX for debugging)

## Decision

**We will use a tiered observability strategy with native platform tools and selective third-party services.**

### Observability Stack

| Pillar | Tool | Purpose |
|--------|------|---------|
| **Logs** | Railway Logs + pino | Structured logging, search |
| **Metrics** | Railway Metrics + Vercel Analytics | Infrastructure, frontend RUM |
| **Errors** | Sentry (optional) | Production error tracking |
| **APM** | Hyperdx/Highlight.io (optional) | Full-stack observability |
| **Uptime** | Better Uptime (free) | External monitoring, alerts |
| **Dashboards** | Grafana Cloud (free tier) | Unified dashboards |

### Implementation Approach
- **Phase 1 (MVP)**: Use native platform tools (Railway, Vercel)
- **Phase 2 (Growth)**: Add Sentry for error tracking
- **Phase 3 (Scale)**: Add full APM (Hyperdx or Highlight.io)

## Consequences

### Positive
- **Low Cost**: Native tools free, optional upgrades later
- **Zero Config**: Railway/Vercel provide built-in monitoring
- **Developer Experience**: Fast setup, minimal overhead
- **Scalable**: Can upgrade to full observability as needed
- **Integrated**: Works with existing deployment platforms
- **Real-time**: Instant feedback on issues

### Negative
- **Limited Retention**: Free tiers have short log retention (7 days)
- **No Distributed Tracing**: Native tools don't provide traces
- **Fragmented**: Multiple dashboards (Railway, Vercel, etc)
- **Query Limitations**: Basic search, no advanced queries
- **No Correlation**: Hard to correlate frontend + backend issues

### Neutral
- Need to aggregate metrics manually if needed
- Requires setting up alerts per platform
- May outgrow free tiers as scale increases

## Alternatives Considered

### Alternative 1: Datadog
- **Pros**:
  - Industry-leading APM
  - Unified observability (logs, metrics, traces)
  - Great UI, powerful queries
  - Machine learning anomaly detection
- **Cons**:
  - Expensive ($15-31/host/month)
  - Complex setup
  - Overkill for MVP
  - Lock-in with proprietary agent
- **Why rejected**: 
  - Too expensive for startup phase
  - Native tools sufficient initially

### Alternative 2: New Relic
- **Pros**:
  - Comprehensive monitoring
  - Good free tier (100GB/month)
  - APM + infrastructure monitoring
  - User session replay
- **Cons**:
  - Complex configuration
  - Heavy agent overhead
  - Expensive after free tier
  - Steeper learning curve
- **Why rejected**: 
  - More complex than needed for MVP
  - Agent adds performance overhead

### Alternative 3: Grafana Stack (Self-Hosted)
- **Pros**:
  - Open-source, full control
  - Powerful visualization
  - Loki (logs) + Prometheus (metrics) + Tempo (traces)
  - No vendor lock-in
- **Cons**:
  - Requires self-hosting (operational overhead)
  - Complex setup and maintenance
  - Need to manage retention and storage
  - Team needs Grafana expertise
- **Why rejected**: 
  - Too much ops work for small team
  - Cloud native tools simpler

### Alternative 4: Honeycomb
- **Pros**:
  - Best-in-class distributed tracing
  - Great for microservices debugging
  - Powerful query language
  - Generous free tier
- **Cons**:
  - Expensive beyond free tier ($0.001/event)
  - Learning curve for query language
  - Primarily tracing-focused
  - Need instrumentation code
- **Why rejected**: 
  - Overkill for current architecture
  - Can add later if needed

## Implementation

### Phase 1: Native Platform Monitoring (MVP)

#### Railway Logs (Backend)
```javascript
// apps/api/src/app.ts
import pino from 'pino'

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname'
    }
  }
})

// Structured logging
logger.info({ userId: '123', projectId: 'abc' }, 'Project generated')
logger.error({ err }, 'LLM generation failed')
```

#### Request Logging Middleware
```typescript
// Fastify request logging
app.addHook('onRequest', async (request, reply) => {
  request.log.info({
    method: request.method,
    url: request.url,
    userAgent: request.headers['user-agent']
  }, 'Incoming request')
})

app.addHook('onResponse', async (request, reply) => {
  request.log.info({
    method: request.method,
    url: request.url,
    statusCode: reply.statusCode,
    responseTime: reply.getResponseTime()
  }, 'Request completed')
})
```

#### Vercel Analytics (Frontend)
```typescript
// apps/studio/app/layout.tsx
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
```

#### Custom Metrics
```typescript
// lib/metrics.ts
export const metrics = {
  generation: {
    duration: (ms: number, model: string) => {
      logger.info({ metric: 'generation_duration', value: ms, model })
    },
    cost: (tokens: number, model: string) => {
      const cost = calculateCost(tokens, model)
      logger.info({ metric: 'generation_cost', value: cost, model, tokens })
    }
  },
  api: {
    request: (endpoint: string, statusCode: number, duration: number) => {
      logger.info({ 
        metric: 'api_request',
        endpoint,
        statusCode,
        duration
      })
    }
  }
}

// Usage
const start = Date.now()
const result = await llm.generate(prompt)
metrics.generation.duration(Date.now() - start, 'deepseek-coder-33b')
```

### Phase 2: Error Tracking (Growth)

#### Sentry Setup
```bash
pnpm add @sentry/nextjs @sentry/node
```

```javascript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1, // Sample 10% of transactions
  beforeSend(event, hint) {
    // Filter out sensitive data
    if (event.request?.headers) {
      delete event.request.headers.authorization
    }
    return event
  }
})
```

```typescript
// apps/api/src/app.ts
import * as Sentry from '@sentry/node'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
  ],
  tracesSampleRate: 0.1,
})

// Error handler
app.setErrorHandler(async (error, request, reply) => {
  Sentry.captureException(error, {
    contexts: {
      fastify: {
        method: request.method,
        url: request.url,
        params: request.params
      }
    }
  })
  
  reply.status(500).send({ error: 'Internal Server Error' })
})
```

### Uptime Monitoring

```yaml
# Better Uptime configuration (via UI)
Checks:
  - Name: Ghost Agent Frontend
    URL: https://ghostagent.com
    Interval: 3 minutes
    Expected Status: 200
    
  - Name: Ghost Agent API Health
    URL: https://api.ghostagent.com/health
    Interval: 5 minutes
    Expected Status: 200
    
  - Name: TGI Service
    URL: https://api.ghostagent.com/api/v1/models
    Interval: 10 minutes
    Expected Status: 200

Alerts:
  - Slack webhook on downtime
  - Email on 3 consecutive failures
```

### Dashboards

#### Custom Grafana Dashboard
```yaml
# Grafana Cloud (free tier)
Data Sources:
  - Railway Metrics (via Prometheus)
  - Vercel Analytics (via webhook)
  - PostgreSQL (for custom queries)

Panels:
  - API Latency (p50, p95, p99)
  - LLM Generation Time (by model)
  - Error Rate (per endpoint)
  - Active Users (Vercel RUM)
  - Database Connections
  - Dragonfly Hit Rate
  - IPFS Upload/Download
  - Cost Tracking (LLM tokens, storage)
```

## Key Metrics to Track

### Performance Metrics
- **API Latency**: p50, p95, p99 response time per endpoint
- **LLM Inference Time**: Time per generation (by model)
- **Database Query Time**: Slow query detection (>100ms)
- **Cache Hit Rate**: Dragonfly cache effectiveness
- **Page Load Time**: Time to Interactive (TTI), First Contentful Paint (FCP)

### Business Metrics
- **Daily Active Users** (DAU)
- **Projects Generated** (per day/week/month)
- **Conversion Rate** (signup → first generation)
- **Retention** (D1, D7, D30)
- **LLM Cost** (per user, per project)

### Reliability Metrics
- **Uptime**: 99.9% SLA target
- **Error Rate**: <1% of requests
- **Failed Generations**: LLM failures per day
- **Database Connection Pool**: Utilization %

## Alerting Rules

```yaml
# Railway Alert Configuration
Alerts:
  - Name: High API Latency
    Condition: p95 > 1000ms for 5 minutes
    Severity: Warning
    
  - Name: Error Rate Spike
    Condition: Error rate > 5% for 10 minutes
    Severity: Critical
    
  - Name: Database Connection Pool Full
    Condition: Connections > 90% for 5 minutes
    Severity: Critical
    
  - Name: LLM Service Down
    Condition: Health check fails 3 times
    Severity: Critical
    
  - Name: High LLM Cost
    Condition: Daily cost > $100
    Severity: Warning

Notification Channels:
  - Slack: #ghost-agent-alerts
  - Email: team@ghostagent.com
  - PagerDuty: (for Critical only)
```

## Log Retention Policy

| Environment | Retention | Storage |
|-------------|-----------|---------|
| **Development** | 3 days | Railway free tier |
| **Staging** | 7 days | Railway free tier |
| **Production** | 30 days | Railway Pro ($5/month extra storage) |
| **Archives** | 1 year | S3 Glacier ($0.004/GB/month) |

## Cost Estimation

### MVP Phase (Native Tools)
- Railway Logs: $0 (included in Railway plan)
- Vercel Analytics: $0 (included in Vercel Pro)
- Better Uptime: $0 (free tier, 3 monitors)
- **Total**: $0/month

### Growth Phase (with Sentry)
- Railway Logs: $0
- Vercel Analytics: $0
- Sentry: $26/month (Team plan, 100K errors)
- Better Uptime: $0
- **Total**: ~$26/month

### Scale Phase (with APM)
- Railway Logs: $20/month (extended retention)
- Vercel Analytics: $0
- Sentry: $26/month
- Hyperdx/Highlight: $50/month
- Better Uptime: $0
- **Total**: ~$96/month

## Success Metrics

- [ ] Structured logging implemented (pino)
- [ ] Vercel Analytics deployed
- [ ] Railway metrics dashboard configured
- [ ] Uptime monitoring setup (Better Uptime)
- [ ] Custom metrics for LLM cost tracking
- [ ] Alert rules configured for critical issues
- [ ] Mean Time to Detection (MTTD) < 5 minutes
- [ ] Mean Time to Resolution (MTTR) < 30 minutes

## References

- [Railway Observability](https://docs.railway.app/reference/observability)
- [Vercel Analytics](https://vercel.com/docs/analytics)
- [Pino Logging](https://getpino.io/)
- [Sentry Documentation](https://docs.sentry.io/)
- [Better Uptime](https://betteruptime.com/)

## Related ADRs

- [ADR-003: Backend Framework](./003-backend-framework.md) - Fastify logging integration
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Platform monitoring
- [ADR-011: Testing Strategy](./011-testing-strategy.md) - Test coverage metrics
