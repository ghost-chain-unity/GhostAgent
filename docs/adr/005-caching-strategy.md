# ADR-005: Caching Strategy - Dragonfly

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent requires high-performance caching for:
- **Session management**: User authentication tokens, session data
- **Rate limiting**: API quota tracking per user/IP
- **LLM response caching**: Expensive model inference results
- **GitHub API responses**: External API call reduction
- **Generated project metadata**: Project information, statistics

Traditional caching solutions:
- **Redis**: Industry standard, mature ecosystem
- **Memcached**: Simple, fast, but limited features
- **Dragonfly**: New Redis-compatible solution with better performance

Performance requirements:
- < 1ms p95 latency for cache operations
- Support for 100K+ concurrent connections
- Memory efficiency (high hit ratio with limited RAM)
- Multi-threaded performance
- Redis protocol compatibility (seamless migration)

## Decision

**We will use Dragonfly as our primary caching solution.**

Dragonfly is a Redis-compatible in-memory datastore that offers:
- **25x higher throughput** than Redis (on same hardware)
- **Multi-threaded architecture** (utilizes all CPU cores)
- **Lower memory footprint** (uses less RAM for same dataset)
- **Redis protocol compatible** (drop-in replacement)
- **Built-in TLS support**
- **Snapshot + AOF persistence**

## Consequences

### Positive
- **Performance**: 25x throughput improvement over Redis
- **Cost Efficiency**: Lower memory usage = lower hosting costs
- **Scalability**: Better multi-core utilization
- **Migration Path**: Redis-compatible = easy migration from Redis client libraries
- **Modern Architecture**: Built with C++20, optimized for modern hardware
- **Persistence**: Built-in snapshot and AOF for data durability

### Negative
- **Ecosystem Maturity**: Newer project, smaller community than Redis
- **Hosting Options**: Fewer managed hosting providers
- **Feature Parity**: Some Redis modules not yet supported
- **Learning Curve**: Team needs to learn Dragonfly-specific optimizations
- **Risk**: Less battle-tested in production than Redis

### Neutral
- Need to deploy Dragonfly instance (Railway or self-hosted)
- Redis client libraries work but may not leverage all Dragonfly features
- Monitoring tools need to support Redis protocol

## Alternatives Considered

### Alternative 1: Redis (Standard)
- **Pros**: 
  - Industry standard, proven at scale
  - Huge ecosystem (RedisInsight, Redis Enterprise, etc)
  - Many managed providers (Upstash, Redis Labs, AWS ElastiCache)
  - Extensive documentation and community support
- **Cons**:
  - Single-threaded architecture (doesn't utilize multi-core)
  - Higher memory usage
  - Lower throughput on same hardware
- **Why rejected**: 
  - Performance is critical for Ghost Agent's real-time features
  - Dragonfly offers Redis compatibility with better performance

### Alternative 2: Memcached
- **Pros**:
  - Very simple, fast
  - Multi-threaded
  - Lower memory overhead than Redis
- **Cons**:
  - Limited data structures (key-value only)
  - No persistence
  - No pub/sub support (needed for webhooks)
  - No built-in authentication
- **Why rejected**: 
  - Too limited for our use cases (need complex data structures)
  - No persistence is a deal-breaker for session management

### Alternative 3: KeyDB (Redis Fork)
- **Pros**:
  - Multi-threaded Redis fork
  - Redis-compatible
  - Active Replication support
- **Cons**:
  - Smaller community than Redis
  - Development pace slower than Dragonfly
  - Less performance improvement than Dragonfly
- **Why rejected**: 
  - Dragonfly offers better performance characteristics
  - Dragonfly has more active development

## Implementation Plan

### Phase 0.4: Planning & Design ✅ COMPLETED
**Research & Architecture**:
- Dragonfly architecture study: Multi-threaded design, 25x throughput (1.2M-1.5M ops/sec vs Redis 50K-100K)
- Performance comparison: Dragonfly superior in throughput, latency, memory efficiency, concurrent connections
- Compatibility testing: Full Redis RESP protocol support, 95%+ command compatibility, ioredis fully supported
- Migration strategy: Direct deployment (no existing cache to migrate from)

**Key Design Decisions**:
- **Key naming convention**: Hierarchical namespace `domain:entity:id:attribute`
  - Sessions: `session:user:${userId}`, `session:token:${tokenId}`, `session:refresh:${refreshToken}`
  - Rate limiting: `ratelimit:api:${userId}:requests`, `ratelimit:api:${ipAddress}:requests`
  - LLM cache: `llm_cache:generation:${projectId}`, `llm_cache:prompt:${hashId}`
  - GitHub: `github:user:${userId}:profile`, `github:repo:${repoId}:metadata`
  - Projects: `project:${projectId}:files`, `project:${projectId}:config`, `project:${projectId}:stats`

- **TTL policies by use case**:
  - Sessions: 5-30 min (user activity lifetime)
  - Rate limits: 60 sec (sliding window per minute)
  - LLM cache: 1-24 hours (stable data, reduce API calls)
  - GitHub API cache: 1-24 hours (external API call reduction)
  - Project metadata: 7 days (relatively stable)
  - Temporary data: 1-5 min (webhooks, transient state)
  - Refresh tokens: 7-30 days (longer term, manual revocation)

- **Cache invalidation strategies**:
  1. **Time-based (TTL)**: Passive expiration - automatic on TTL expire
  2. **Event-based**: Active invalidation on data change (explicit DELETE)
  3. **Pattern-based**: Wildcard delete by prefix (SCAN, bulk operations)
  4. **Dependency-based**: Cache tags for cascading invalidation

**Deployment Configuration**:
- **Development**: 1GB max memory, LRU eviction, RDB snapshots every 900s, no AOF
- **Production**: 2GB max memory, LRU eviction, RDB every 300s, AOF every second, TLS enabled, authentication required

**Performance Targets**:
- Cache hit ratio > 90%
- p95 latency < 1ms for cache operations
- Support 100K+ concurrent connections
- Memory usage < 500MB for typical MVP workload
- Zero data loss during restarts (persistence validation)

**Monitoring & Alerting**:
- Throughput: ops/sec, read/write rates, evicted keys/sec
- Latency: p50/p95/p99 for reads/writes, command latencies
- Cache efficiency: hit ratio %, miss ratio, eviction rate
- Resources: memory usage, CPU, network I/O
- Connections: connected clients, rejected connections, errors

**Risk Mitigation**:
- Ecosystem maturity: Monitor GitHub issues, fallback to Redis if needed
- Hosting support: Docker-based, platform agnostic
- Data consistency: Comprehensive integration tests, monitoring

### Phase 1: Setup & Testing
1. Deploy Dragonfly instance on Railway with TLS & authentication
2. Test performance benchmarks (ops/sec, latency, concurrency)
3. Validate ioredis client compatibility
4. Configure persistence (RDB snapshots + AOF)
5. Setup monitoring and alerting

### Phase 2: Integration
1. Create ioredis client wrapper with connection pooling
2. Implement retry logic and circuit breakers
3. Add health check middleware for Fastify
4. Create caching abstraction layer (generic cache interface)
5. Implement cache key helper functions

### Phase 3: Feature Implementation
1. Session management (store tokens with TTL)
2. Rate limiting (sliding window counters)
3. LLM response caching (with content-based keys)
4. GitHub API cache (with automatic invalidation)
5. Project metadata caching

### Phase 4: Optimization & Monitoring
1. Implement cache warming strategies
2. Configure eviction policies (LRU with automatic cleanup)
3. Setup APM monitoring (latency, throughput, errors)
4. Performance tuning (connection pool size, pipelining)
5. Cost optimization (memory usage analysis)

## Deployment Strategy

### Development
```yaml
# Docker Compose (in docker-compose.yml or equivalent)
dragonfly:
  image: docker.dragonflydb.io/dragonflydb/dragonfly:latest
  container_name: ghost-dragonfly-dev
  ports:
    - "6379:6379"
  command:
    - "--port=6379"
    - "--maxmemory=1gb"
    - "--maxmemory_policy=allkeys-lru"
    - "--save=900 1"          # RDB: 900s or 1 change
    - "--appendonly=no"        # Disable AOF for dev (speed)
  volumes:
    - dragonfly-data:/data
  networks:
    - ghost-network
```

### Production (Railway)
```yaml
# Railway deployment configuration
dragonfly:
  image: docker.dragonflydb.io/dragonflydb/dragonfly:latest
  command:
    - "--port=6379"
    - "--bind=0.0.0.0"
    - "--maxmemory=2gb"
    - "--maxmemory_policy=allkeys-lru"
    - "--save=300 10"                    # RDB: 300s or 10 changes
    - "--appendonly=yes"                 # AOF: durability
    - "--appendfsync=everysec"           # AOF: write every second
    - "--tls"                            # TLS encryption
    - "--requirepass=${DRAGONFLY_PASSWORD}"
    - "--dbfilename=dump.rdb"
    - "--dir=/data/dragonfly"
  volumes:
    - /data/dragonfly
  environment:
    DRAGONFLY_PASSWORD: "${DRAGONFLY_PASSWORD}"  # Railway secret
```

## Configuration Reference

**ioredis Client Setup** (Node.js/Fastify):
```typescript
import Redis from 'ioredis';

const cache = new Redis({
  host: process.env.DRAGONFLY_HOST || 'localhost',
  port: parseInt(process.env.DRAGONFLY_PORT || '6379'),
  password: process.env.DRAGONFLY_PASSWORD,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  enableReadyCheck: false,
  enableOfflineQueue: true,
  tls: process.env.NODE_ENV === 'production' ? {} : undefined,
});

cache.on('error', (err) => console.error('Cache error:', err));
cache.on('connect', () => console.log('Connected to Dragonfly'));
```

**Supported Commands** (Redis compatible):
- Strings: GET, SET, SETEX, INCR, DECR, APPEND, MGET, MSET
- Hashes: HSET, HGET, HMSET, HMGET, HGETALL, HINCRBY
- Lists: LPUSH, RPUSH, LPOP, RPOP, LRANGE, LLEN
- Sets: SADD, SREM, SMEMBERS, SINTER, SUNION, SDIFF
- Sorted Sets: ZADD, ZRANGE, ZRANGEBYSCORE, ZINCRBY
- Transactions: MULTI, EXEC, WATCH, DISCARD
- Pub/Sub: PUBLISH, SUBSCRIBE, PSUBSCRIBE (for webhooks)

## Success Metrics

- [ ] Cache hit ratio > 90%
- [ ] p95 latency < 1ms for cache operations
- [ ] Support 100K+ concurrent connections
- [ ] Memory usage < 500MB for typical MVP workload (50%+ savings vs Redis)
- [ ] Zero data loss during restarts (persistence validation)

## References

- [Dragonfly GitHub](https://github.com/dragonflydb/dragonfly)
- [Dragonfly vs Redis Benchmark](https://www.dragonflydb.io/blog/dragonflydb-vs-redis-performance)
- [Dragonfly Documentation](https://www.dragonflydb.io/docs)
- [Railway Dragonfly Template](https://railway.app/template/dragonfly)

## Related ADRs

- [ADR-004: Database Selection](./004-database-selection.md) - PostgreSQL for persistent data
- [ADR-006: Storage Strategy](./006-storage-strategy.md) - IPFS for file storage
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway deployment
