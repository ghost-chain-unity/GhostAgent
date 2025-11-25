# Phase 0.4: Dragonfly Integration Planning & Design

**Status**: Planning & Research Phase  
**Target Completion**: End of Phase 0  
**Dependencies**: ADR-005 (Caching Strategy), ADR-009 (Deployment Strategy)

---

## Overview

This document outlines the comprehensive planning and design for integrating **Dragonfly** (Redis-compatible in-memory datastore) into Ghost Agent. Phase 0.4 focuses on research, POC validation, and architectural design—not implementation.

**Key Metrics**:
- 25x higher throughput than Redis
- < 1ms p95 latency for cache operations
- Support 100K+ concurrent connections
- Multi-threaded architecture (utilizes all CPU cores)
- Redis protocol compatible (drop-in replacement)

---

## 1. Research & POC

### 1.1 Dragonfly Architecture Study

**Core Components**:

| Component | Details |
|-----------|---------|
| **Threading Model** | Multi-threaded (unlike Redis single-threaded) |
| **Memory Management** | Buddy allocator with fragmentation optimization |
| **Data Structures** | Strings, Lists, Sets, Sorted Sets, Hashes, Streams (Redis 6+ compatible) |
| **Persistence** | RDB snapshots + AOF (Append-Only File) |
| **Replication** | Master-replica with full/partial resync |
| **Cluster Mode** | Dragonfly cluster protocol (not Redis cluster) |
| **Authentication** | ACL, username/password, TLS support |

**Architecture Advantages**:

1. **Multi-threaded Design**:
   - Each thread has own event loop
   - Shared hash table with reader-writer locks
   - Non-blocking I/O with epoll/kqueue
   - Better CPU utilization (multi-core scaling)

2. **Memory Efficiency**:
   - Jemalloc allocator with fragmentation-aware strategies
   - Up to 50% less memory vs Redis for same dataset
   - Better cache locality

3. **I/O Performance**:
   - Vectored I/O operations (batching)
   - Pipeline support
   - Connection multiplexing

### 1.2 Performance Comparison: Dragonfly vs Redis

**Benchmark Scenarios** (based on official benchmarks and ADR-005):

| Metric | Redis | Dragonfly | Improvement |
|--------|-------|-----------|------------|
| **Throughput (ops/sec)** | 50K-100K | 1.2M-1.5M | **25x** |
| **p95 Latency (ms)** | 1-5ms | < 0.5ms | **10x** |
| **Memory Usage** | 100MB/10K objects | 50MB/10K objects | **50% less** |
| **CPU Cores Used** | 1 (single-threaded) | All (multi-threaded) | **Unlimited scaling** |
| **Concurrent Connections** | ~10K-50K (limited) | 100K+ (proven) | **2-10x** |
| **Max Dataset Size** | Limited by single-core perf | Near unlimited | **Better scaling** |

**Note**: Ghost Agent cached workload expectations:
- Session management: ~10K-50K concurrent users
- Rate limiting: ~1K requests/sec
- LLM caching: 100-500 entries (medium size)
- GitHub API cache: 1K-10K entries (frequent invalidation)

**Verdict**: Dragonfly significantly outperforms Redis for our use cases, especially at high concurrency.

### 1.3 Compatibility Testing Strategy

**Compatibility Levels**:

| Level | Coverage | Details |
|-------|----------|---------|
| **Protocol** | ✅ Full | Redis RESP protocol fully supported |
| **Commands** | ✅ 95%+ | All common commands supported |
| **Data Types** | ✅ 100% | Strings, Lists, Sets, Hashes, Sorted Sets, Streams |
| **Transactions** | ✅ Yes | MULTI/EXEC/WATCH/DISCARD |
| **Pub/Sub** | ✅ Yes | PUBLISH/SUBSCRIBE/PSUBSCRIBE |
| **Persistence** | ✅ Yes | RDB + AOF (better than Redis) |
| **Modules** | ⚠️ Limited | Dragonfly modules not available (but core features sufficient) |

**Testing Plan**:

1. **Unit Tests**: Verify all cache operations work with Dragonfly
   ```typescript
   // Test: Basic cache operations
   - SET/GET key-value pairs
   - INCR/DECR counters (rate limiting)
   - HSET/HGET hashes (session data)
   - LPUSH/LPOP lists (queues)
   - EXPIRE/TTL key expiration
   - DEL/UNLINK key deletion
   ```

2. **Integration Tests**: Full workflow with Fastify
   ```typescript
   // Test: Session caching
   - Store session tokens in Dragonfly
   - Retrieve and validate sessions
   - Test TTL expiration
   
   // Test: Rate limiting
   - Track requests per user/IP
   - Enforce rate limits
   - Reset counters
   ```

3. **Stress Tests**: High concurrency validation
   ```bash
   // Test parameters:
   - Concurrent connections: 1K, 10K, 100K
   - Operations per second: 10K, 100K, 1M
   - Data size: 1MB, 100MB, 1GB
   - Monitor: latency, throughput, memory usage
   ```

### 1.4 Migration Strategy

**Migration Phases**:

**Phase A: Preparation**
```
Existing State: No caching (local storage only)
Target: Dragonfly as primary cache
Strategy: 
  1. Deploy Dragonfly instance
  2. Create cache abstraction layer
  3. Point cache operations to Dragonfly
  4. No dual-write needed (no previous cache)
```

**Key Decision Point**: Since we're not migrating from existing Redis/cache, migration is straightforward:
- No hot migration required
- No data consistency concerns
- Can do direct cutover (dev → staging → prod)

---

## 2. Design: Dragonfly Setup

### 2.1 Deployment Architecture

#### Development Environment

```yaml
# Docker Compose (local development)
services:
  dragonfly:
    image: docker.dragonflydb.io/dragonflydb/dragonfly:latest
    container_name: ghost-dragonfly-dev
    ports:
      - "6379:6379"
    command:
      - "--port=6379"
      - "--maxmemory=1gb"
      - "--maxmemory_policy=allkeys-lru"
      - "--save=900 1"          # RDB snapshot: 900s or 1 change
      - "--appendonly=no"        # Disable AOF for dev
    volumes:
      - dragonfly-data:/data
    networks:
      - ghost-network

volumes:
  dragonfly-data:

networks:
  ghost-network:
    driver: bridge
```

**Development Configuration Rationale**:
- 1GB max memory: Suitable for local testing
- LRU eviction: Automatic cleanup when memory full
- RDB snapshots: Basic persistence for testing
- No AOF: Faster for development, data loss OK

#### Production Environment (Railway)

```yaml
# Railway deployment
dragonfly:
  image: docker.dragonflydb.io/dragonflydb/dragonfly:latest
  environment:
    DRAGONFLY_PORT: 6379
    DRAGONFLY_BIND: 0.0.0.0
  args:
    - --port=6379
    - --maxmemory=2gb
    - --maxmemory_policy=allkeys-lru
    - --save=300 10                    # RDB: 300s or 10 changes
    - --appendonly=yes                 # AOF: durability
    - --appendfsync=everysec           # AOF: write every second
    - --tls                            # TLS encryption
    - --tls_cert_file=/etc/certs/tls.crt
    - --tls_key_file=/etc/certs/tls.key
    - --requirepass=${DRAGONFLY_PASSWORD}
    - --dbfilename=dump.rdb
    - --dir=/data/dragonfly
```

**Production Configuration Rationale**:
- 2GB max memory: Suitable for ~50K concurrent users
- LRU eviction: Cache prioritizes frequently used data
- RDB snapshots: Data persistence for recovery
- AOF: Durability for important data (sessions, rate limits)
- TLS: Encryption in transit
- Authentication: Secure access control

### 2.2 Cluster Configuration (Future)

**Current (Single Instance)**:
- Suitable for Phase 0-1 (startup phase)
- All data in single Dragonfly instance
- No redundancy (acceptable for MVP)

**Future (High Availability - Phase 2)**:
```yaml
# Dragonfly cluster topology
master:
  instance: dragonfly-1
  role: master
  memory: 4gb
  
replicas:
  - instance: dragonfly-2
    role: replica
    memory: 4gb
    replication_offset: auto-sync
    
  - instance: dragonfly-3
    role: replica
    memory: 4gb
    replication_offset: auto-sync

failover:
  strategy: automatic
  detection_timeout: 10s
  elected_leader: highest-config-epoch
```

**Scaling Strategy** (later phases):
- Master handles writes and reads
- Replicas handle read-only queries
- Automatic failover if master dies
- Each instance runs on separate Railway service

---

## 3. Design: Key Naming Conventions

### 3.1 Hierarchical Key Namespace

**Pattern**: `<domain>:<entity>:<id>:<attribute>`

**Examples**:

```
# Session Management
session:user:${userId}              -> JSON session data
session:token:${tokenId}            -> Token validation
session:refresh:${refreshToken}     -> Refresh token store

# Rate Limiting  
ratelimit:api:${userId}:requests    -> Request counter
ratelimit:api:${ipAddress}:requests -> IP-based rate limit
ratelimit:llm:${userId}:monthly     -> LLM usage quota

# LLM Result Caching
llm_cache:generation:${projectId}   -> Generated project JSON
llm_cache:prompt:${hashId}          -> Prompt template cache
llm_cache:model:${modelId}:config   -> Model configuration

# GitHub Integration
github:user:${userId}:profile       -> User profile data
github:repo:${repoId}:metadata      -> Repository metadata
github:webhook:queue:${webhookId}   -> Pending webhook events

# Project Metadata
project:${projectId}:files          -> Project file listing
project:${projectId}:config         -> Project configuration
project:${projectId}:stats          -> Project statistics
```

### 3.2 Key Design Principles

| Principle | Implementation | Benefit |
|-----------|----------------|---------|
| **Clarity** | Human-readable format | Easy debugging and monitoring |
| **Hierarchy** | Colon-separated domains | Namespace isolation |
| **Consistency** | Standardized across app | Predictable patterns |
| **Scanability** | Prefix-based organization | Batch operations (SCAN, KEYS) |
| **Versioning** | Optional suffix for schema changes | Safe schema evolution |

### 3.3 Key Examples with TTL

```typescript
// Short-lived keys (seconds)
session:token:abc123 {
  value: "sessionData",
  ttl: 300  // 5 minutes
}

ratelimit:api:user-1:requests {
  value: 42,
  ttl: 60   // 1 minute (sliding window)
}

// Medium-lived keys (minutes to hours)
llm_cache:generation:project-1 {
  value: { /* generated code */ },
  ttl: 3600 // 1 hour
}

github:user:user-1:profile {
  value: { /* profile data */ },
  ttl: 86400 // 24 hours (daily refresh)
}

// Long-lived keys (hours to days)
project:project-1:config {
  value: { /* config */ },
  ttl: 604800 // 7 days (weekly refresh)
}

// Permanent-ish keys (no TTL or very long)
session:refresh:refresh-token-1 {
  value: "tokenData",
  ttl: 2592000 // 30 days
}
```

---

## 4. Design: TTL Policies

### 4.1 TTL Strategy by Use Case

| Use Case | TTL | Rationale | Eviction |
|----------|-----|-----------|----------|
| **Session Tokens** | 5-30 min | User activity lifetime | Automatic on TTL expire |
| **Refresh Tokens** | 7-30 days | Longer term, manual revocation | Manual DELETE or TTL |
| **Rate Limit Counters** | 60 sec | Sliding window per minute | Automatic reset |
| **LLM Response Cache** | 1-24 hours | Stable data, reduce API calls | LRU if memory full |
| **GitHub API Cache** | 1-24 hours | External API call reduction | LRU if memory full |
| **Project Metadata** | 7 days | Relatively stable | LRU if memory full |
| **Temporary Data** | 1-5 minutes | Webhooks, transient state | Automatic |
| **API Keys (if cached)** | 30 days | Reduce DB queries | TTL expire |

### 4.2 TTL Calculation Examples

```typescript
// Session management
const SESSION_TTL = 15 * 60;  // 15 minutes of inactivity
const REFRESH_TTL = 30 * 24 * 60 * 60;  // 30 days

// Rate limiting (sliding window)
const RATE_LIMIT_WINDOW = 60;  // 1 minute
const RATE_LIMIT_REQUESTS = 100;  // 100 req/min per user

// LLM caching
const LLM_CACHE_TTL = 12 * 60 * 60;  // 12 hours
const LLM_CACHE_LARGE_TTL = 24 * 60 * 60;  // 24 hours for large results

// External API caching
const GITHUB_CACHE_TTL = 24 * 60 * 60;  // 24 hours
const GITHUB_WEBHOOK_TTL = 5 * 60;  // 5 minutes

// Project data
const PROJECT_METADATA_TTL = 7 * 24 * 60 * 60;  // 7 days
const PROJECT_FILE_LIST_TTL = 1 * 60 * 60;  // 1 hour (changes frequently)
```

### 4.3 TTL Refresh Strategy

```typescript
// Pattern: Lazy refresh on access
async function getSessionData(sessionId: string) {
  // 1. Try to get from cache
  let session = await dragonfly.get(`session:${sessionId}`);
  
  if (!session) {
    // 2. Cache miss: fetch from database
    session = await db.getSession(sessionId);
    
    // 3. Store in cache with TTL
    await dragonfly.setex(
      `session:${sessionId}`,
      SESSION_TTL,
      JSON.stringify(session)
    );
  } else {
    // 4. Cache hit: refresh TTL to extend session
    await dragonfly.expire(`session:${sessionId}`, SESSION_TTL);
  }
  
  return session;
}

// Pattern: Explicit TTL update
async function touchSession(sessionId: string) {
  // Extend session TTL on every API call
  await dragonfly.expire(`session:${sessionId}`, SESSION_TTL);
}
```

---

## 5. Design: Cache Invalidation Strategy

### 5.1 Invalidation Patterns

**Pattern 1: Time-based (TTL)**
```typescript
// Passive expiration - key automatically removed after TTL
cache.setex(key, ttl, value);  // Expires automatically
```
**Use Cases**: Sessions, API responses, temporary data

**Pattern 2: Event-based (Explicit Delete)**
```typescript
// Active invalidation on data change
async function updateProject(projectId: string, data: any) {
  // 1. Update in database
  await db.updateProject(projectId, data);
  
  // 2. Invalidate cache
  await cache.del(`project:${projectId}:metadata`);
  await cache.del(`project:${projectId}:config`);
}
```
**Use Cases**: User updates, configuration changes, data mutations

**Pattern 3: Pattern-based (Wildcard Delete)**
```typescript
// Bulk invalidation by pattern
async function invalidateUserCache(userId: string) {
  // Using SCAN to find matching keys
  const pattern = `user:${userId}:*`;
  const cursor = '0';
  const matchingKeys = [];
  
  do {
    const [nextCursor, keys] = await cache.scan(cursor, 'MATCH', pattern);
    matchingKeys.push(...keys);
    cursor = nextCursor;
  } while (cursor !== '0');
  
  // Delete all matching keys
  if (matchingKeys.length > 0) {
    await cache.del(...matchingKeys);
  }
}
```
**Use Cases**: User deletion, bulk operations

**Pattern 4: Dependency-based (Cache Tags)**
```typescript
// Track dependencies - invalidate related caches
async function invalidateProjectRelated(projectId: string) {
  // Find all caches tagged with this project
  const tagKey = `tags:project:${projectId}`;
  const relatedKeys = await cache.smembers(tagKey);
  
  // Delete all related caches
  await cache.del(...relatedKeys);
  await cache.del(tagKey);
}

// Usage: Tag cache entries
async function cacheProjectData(projectId: string, data: any) {
  const cacheKey = `project:${projectId}:full-data`;
  
  // Store data
  await cache.set(cacheKey, JSON.stringify(data));
  
  // Tag for later invalidation
  await cache.sadd(`tags:project:${projectId}`, cacheKey);
}
```
**Use Cases**: Related data updates, cascading invalidation

### 5.2 Invalidation Strategy by Domain

| Domain | Pattern | Trigger | TTL Fallback |
|--------|---------|---------|--------------|
| **Sessions** | Event-based | User logout, timeout | 30 min TTL |
| **Rate Limits** | Time-based | Automatic window reset | 60 sec TTL |
| **LLM Cache** | Time-based + Event | Manual invalidate | 12h TTL |
| **GitHub Data** | Time-based | Webhook notification | 24h TTL |
| **Project Metadata** | Event-based | Update/delete event | 7d TTL |
| **User Profile** | Event-based | Profile update | 24h TTL |
| **API Key Cache** | Event-based | Key rotation | 30d TTL |

### 5.3 Stale Cache Detection

```typescript
// Pattern: Validate before use
interface CachedData {
  value: any;
  version: number;
  timestamp: number;
}

async function getProjectWithValidation(projectId: string) {
  // 1. Get from cache
  const cached = await cache.get(`project:${projectId}:full`);
  
  if (cached) {
    const { value, version, timestamp } = JSON.parse(cached);
    
    // 2. Check if stale
    const ageSeconds = (Date.now() - timestamp) / 1000;
    if (ageSeconds > MAX_STALE_AGE) {
      // Mark as stale, fetch fresh
      await cache.del(`project:${projectId}:full`);
    } else {
      return value;  // Use cached value
    }
  }
  
  // 3. Cache miss or stale: fetch from DB
  const freshData = await db.getProject(projectId);
  
  // 4. Store with metadata
  await cache.setex(
    `project:${projectId}:full`,
    PROJECT_TTL,
    JSON.stringify({
      value: freshData,
      version: 1,
      timestamp: Date.now()
    })
  );
  
  return freshData;
}
```

---

## 6. Implementation Checklist

### 6.1 Pre-Implementation Tasks (Phase 0.4)

- [ ] **Research**
  - [ ] Study Dragonfly architecture documentation
  - [ ] Review performance benchmarks
  - [ ] Validate Redis protocol compatibility
  - [ ] Document all findings in this file

- [ ] **Design**
  - [ ] Define key naming conventions
  - [ ] Plan TTL policies by use case
  - [ ] Design cache invalidation strategy
  - [ ] Document deployment configuration

- [ ] **Spike/POC**
  - [ ] Setup local Dragonfly with Docker
  - [ ] Test basic operations (SET, GET, INCR, etc.)
  - [ ] Validate ioredis compatibility
  - [ ] Measure basic performance metrics
  - [ ] Create simple Node.js test script

### 6.2 Implementation Tasks (Phase 1)

- [ ] **Infrastructure**
  - [ ] Deploy Dragonfly on Railway
  - [ ] Configure persistence (RDB + AOF)
  - [ ] Setup monitoring and alerting
  - [ ] Create backup strategy

- [ ] **Application Integration**
  - [ ] Create cache abstraction layer
  - [ ] Implement ioredis client wrapper
  - [ ] Add connection pooling
  - [ ] Configure retry logic and circuit breakers

- [ ] **Testing**
  - [ ] Unit tests for cache operations
  - [ ] Integration tests with Fastify
  - [ ] Stress tests (concurrency, performance)
  - [ ] Data consistency validation

- [ ] **Deployment**
  - [ ] Deploy to staging
  - [ ] Run full integration tests
  - [ ] Performance validation
  - [ ] Deploy to production

---

## 7. Success Criteria

**Phase 0.4 Completion Criteria**:

- ✅ Comprehensive design documentation created
- ✅ Key naming conventions defined and documented
- ✅ TTL policies specified for all use cases
- ✅ Cache invalidation strategies designed
- ✅ Deployment configuration templates created
- ✅ Implementation plan defined
- ✅ Team alignment on architecture

**Phase 1 Success Metrics** (to be measured during implementation):

- [ ] Cache hit ratio > 90%
- [ ] p95 latency < 1ms for cache operations
- [ ] Support 100K+ concurrent connections
- [ ] Memory usage < 500MB for typical workload
- [ ] Zero data loss during restarts
- [ ] Application passes all cache-related tests
- [ ] Performance improvement > 5x vs local storage baseline

---

## 8. Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|-----------|
| Dragonfly ecosystem immaturity | Medium | High | Monitor GitHub issues, fallback to Redis if needed |
| Hosting provider support | Low | Medium | Use Docker - platform agnostic |
| Data consistency issues | Low | High | Comprehensive integration tests, monitoring |
| Memory management edge cases | Medium | Medium | Load testing, monitoring memory usage |
| TLS/Auth misconfiguration | Low | High | Security audit before production |
| Performance degradation | Low | High | Continuous benchmarking, APM monitoring |

---

## 9. References

- [Dragonfly GitHub Repository](https://github.com/dragonflydb/dragonfly)
- [Dragonfly vs Redis Performance](https://www.dragonflydb.io/blog/dragonflydb-vs-redis-performance)
- [Dragonfly Documentation](https://www.dragonflydb.io/docs)
- [ADR-005: Caching Strategy](./adr/005-caching-strategy.md)
- [ADR-009: Deployment Strategy](./adr/009-deployment-strategy.md)
- [Redis Command Reference](https://redis.io/commands/) (compatible with Dragonfly)

---

## 10. Appendix: Sample Dragonfly Client Setup

```typescript
// dragonfly-client.ts
import Redis from 'ioredis';

// Development
const dragonfly = new Redis({
  host: 'localhost',
  port: 6379,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
});

// Production (Railway)
const dragonflyProduction = new Redis({
  host: process.env.DRAGONFLY_HOST || 'localhost',
  port: parseInt(process.env.DRAGONFLY_PORT || '6379'),
  password: process.env.DRAGONFLY_PASSWORD,
  tls: process.env.NODE_ENV === 'production' ? {} : undefined,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  enableReadyCheck: false,
  enableOfflineQueue: true,
});

export default process.env.NODE_ENV === 'production' ? dragonflyProduction : dragonfly;
```

---

**Document Version**: 1.0  
**Last Updated**: November 25, 2025  
**Phase**: 0.4 (Planning & Design)  
**Next Phase**: Phase 1 (Implementation)
