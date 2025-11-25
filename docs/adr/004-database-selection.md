# ADR-004: Database Selection - PostgreSQL

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent needs persistent storage for:
- **User data**: Authentication, profiles, preferences
- **Projects**: Generated project metadata, settings
- **IPFS mappings**: CID to project relationships
- **GitHub data**: Repository info, webhook events, installations
- **Analytics**: Usage stats, generation metrics
- **Sessions**: User sessions (complement to Dragonfly cache)

Data characteristics:
- **Relational**: Users → Projects → Files (clear relationships)
- **ACID requirements**: Critical for project generation (atomicity)
- **Moderate scale**: 10K-100K users initially
- **Complex queries**: Joins, aggregations, analytics
- **JSON support**: Flexible metadata storage

Deployment constraints:
- Must run on Railway (our backend host)
- Managed service preferred (no manual DB ops)
- Automatic backups and point-in-time recovery
- Scalability path (read replicas, connection pooling)

## Decision

**We will use PostgreSQL as our primary database.**

Specifically:
- **Version**: PostgreSQL 16+ (latest stable)
- **Hosting**: Railway PostgreSQL (managed)
- **ORM**: Drizzle ORM (TypeScript-first, lightweight)
- **Migrations**: Drizzle Kit
- **Backups**: Railway automatic daily backups
- **Connection pooling**: PgBouncer (Railway built-in)

## Consequences

### Positive
- **ACID Compliance**: Reliable transactions for critical operations
- **JSON Support**: JSONB for flexible metadata (best-in-class JSON)
- **Performance**: Excellent query performance with proper indexing
- **Mature**: 30+ years of development, battle-tested
- **Rich Features**: Full-text search, geo-spatial, arrays, CTEs
- **Railway Integration**: Native support, automatic backups
- **TypeScript ORM**: Drizzle provides end-to-end type safety
- **Ecosystem**: Huge community, tools, documentation
- **Scalability**: Read replicas, partitioning, sharding options
- **Open Source**: No vendor lock-in, can self-host if needed

### Negative
- **Learning Curve**: SQL knowledge required (vs NoSQL)
- **Schema Migrations**: Need to manage schema changes
- **Vertical Scaling Limits**: Eventually need horizontal scaling
- **Write Scalability**: Harder to scale writes than NoSQL
- **Connection Limits**: Need pooling for serverless (Railway handles this)

### Neutral
- Need to design schema upfront (less flexible than NoSQL)
- Requires understanding of indexing and query optimization
- ORM adds abstraction layer (Drizzle is lightweight)

## Alternatives Considered

### Alternative 1: MongoDB
- **Pros**:
  - Flexible schema (no migrations)
  - Easy horizontal scaling
  - Great for rapid prototyping
  - JSON-native storage
- **Cons**:
  - No ACID guarantees across documents (until v4)
  - Weaker query language than SQL
  - Less mature for complex joins
  - Railway MongoDB less integrated than PostgreSQL
- **Why rejected**: 
  - Need strong ACID for project generation
  - Relational data (users, projects, files)
  - PostgreSQL's JSONB better than MongoDB for our use case

### Alternative 2: MySQL/MariaDB
- **Pros**:
  - Battle-tested, mature
  - Good performance
  - Wide hosting support
  - Similar to PostgreSQL
- **Cons**:
  - Weaker JSON support than PostgreSQL
  - Less advanced features (no CTEs before 8.0)
  - MariaDB fragmentation
  - PostgreSQL has better Railway integration
- **Why rejected**: 
  - PostgreSQL has better JSON support (critical for metadata)
  - PostgreSQL more feature-rich

### Alternative 3: Supabase (PostgreSQL + BaaS)
- **Pros**:
  - PostgreSQL + real-time + auth
  - Great developer experience
  - Auto-generated APIs
  - Built-in auth
- **Cons**:
  - Additional vendor lock-in
  - More expensive than Railway PostgreSQL
  - We already have NextAuth (don't need Supabase auth)
  - Extra complexity
- **Why rejected**: 
  - Railway PostgreSQL simpler, cheaper
  - We don't need BaaS features (have custom API)

### Alternative 4: PlanetScale (MySQL)
- **Pros**:
  - Serverless MySQL
  - Excellent branching for schema changes
  - Great developer experience
  - Free tier generous
- **Cons**:
  - Based on MySQL (weaker JSON)
  - No foreign keys (by design)
  - Railway not primary platform
  - Vendor lock-in
- **Why rejected**: 
  - Need foreign keys for data integrity
  - Railway PostgreSQL better integrated

### Alternative 5: SQLite (with Turso/Cloudflare D1)
- **Pros**:
  - Extremely fast reads
  - Serverless-native
  - Simple, single file
  - Great for edge deployment
- **Cons**:
  - Weak concurrent writes
  - No network access (need proxy)
  - Limited horizontal scaling
  - Not mature for distributed systems
- **Why rejected**: 
  - Need concurrent write support (multiple users generating)
  - PostgreSQL more proven for web apps

## Implementation

### Database Schema (Drizzle ORM)

```typescript
// schema/users.ts
import { pgTable, uuid, varchar, timestamp, json } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  githubId: varchar('github_id', { length: 100 }).unique(),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  preferences: json('preferences').$type<UserPreferences>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
})

// schema/projects.ts
export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  ipfsCid: varchar('ipfs_cid', { length: 100 }),
  template: varchar('template', { length: 100 }),
  language: varchar('language', { length: 50 }),
  metadata: json('metadata').$type<ProjectMetadata>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
})

// schema/ipfs_content.ts
export const ipfsContent = pgTable('ipfs_content', {
  id: uuid('id').primaryKey().defaultRandom(),
  cid: varchar('cid', { length: 100 }).notNull().unique(),
  contentType: varchar('content_type', { length: 50 }).notNull(),
  projectId: uuid('project_id').references(() => projects.id),
  fileName: varchar('file_name', { length: 255 }),
  fileSize: bigint('file_size', { mode: 'number' }),
  mimeType: varchar('mime_type', { length: 100 }),
  pinned: boolean('pinned').default(true),
  pinExpiry: timestamp('pin_expiry'),
  createdAt: timestamp('created_at').defaultNow()
})
```

### Database Client Setup

```typescript
// lib/db.ts
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // Connection pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

export const db = drizzle(pool, { schema })

// Example query
import { eq } from 'drizzle-orm'

const user = await db.query.users.findFirst({
  where: eq(users.email, 'user@example.com'),
  with: {
    projects: true // Include related projects
  }
})
```

### Migration Workflow

```bash
# Generate migration
pnpm drizzle-kit generate:pg

# Apply migration (development)
pnpm drizzle-kit push:pg

# Apply migration (production)
pnpm drizzle-kit migrate
```

## Indexing Strategy

```sql
-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_github_id ON users(github_id);

-- Project queries
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);

-- IPFS lookups
CREATE UNIQUE INDEX idx_ipfs_cid ON ipfs_content(cid);
CREATE INDEX idx_ipfs_project_id ON ipfs_content(project_id);

-- Full-text search on project names/descriptions
CREATE INDEX idx_projects_search ON projects USING gin(to_tsvector('english', name || ' ' || description));
```

## Backup & Recovery

### Railway Automatic Backups
- Daily automated backups
- Point-in-time recovery (7 days)
- One-click restore in Railway dashboard

### Manual Backup
```bash
# Export database
pg_dump $DATABASE_URL > backup.sql

# Restore database
psql $DATABASE_URL < backup.sql
```

## Performance Optimization

### Connection Pooling
- Use PgBouncer (Railway built-in)
- Max 20 connections per instance
- Transaction pooling for better throughput

### Query Optimization
- Add indexes for frequent queries
- Use `EXPLAIN ANALYZE` for slow queries
- Implement query result caching in Dragonfly
- Use read replicas for analytics queries

### Monitoring
- Railway built-in metrics (CPU, memory, connections)
- Slow query logging (`log_min_duration_statement`)
- Connection pool monitoring

## Success Metrics

- [ ] PostgreSQL 16 deployed on Railway
- [ ] Drizzle ORM configured and migrations working
- [ ] All tables created with proper indexes
- [ ] Connection pooling enabled (PgBouncer)
- [ ] Automatic backups verified
- [ ] Query performance < 50ms (p95)
- [ ] Zero downtime during migrations

## References

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Railway PostgreSQL](https://docs.railway.app/databases/postgresql)
- [PostgreSQL Performance Tips](https://wiki.postgresql.org/wiki/Performance_Optimization)

## Related ADRs

- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly for caching
- [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS CID mappings in PostgreSQL
- [ADR-007: Authentication](./007-authentication.md) - User table for auth
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway hosting
