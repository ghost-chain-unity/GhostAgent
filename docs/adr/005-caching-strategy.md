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

### Phase 1: Setup & Testing
1. Deploy Dragonfly instance on Railway
2. Test performance benchmarks vs Redis
3. Validate Redis client compatibility
4. Configure persistence (snapshot + AOF)

### Phase 2: Integration
1. Create Dragonfly client wrapper (ioredis compatible)
2. Implement connection pooling
3. Add retry logic and circuit breakers
4. Create caching middleware for Fastify

### Phase 3: Migration
1. Deploy Dragonfly alongside existing local storage
2. Implement dual-write (write to both)
3. Validate data consistency
4. Switch reads to Dragonfly
5. Remove local storage layer

### Phase 4: Optimization
1. Implement cache warming strategies
2. Configure eviction policies (LRU, LFU)
3. Setup monitoring and alerting
4. Performance tuning (connection pool, pipeline)

## Deployment Strategy

### Development
```bash
# Docker Compose
dragonfly:
  image: docker.dragonflydb.io/dragonflydb/dragonfly:latest
  ports:
    - "6379:6379"
  command: ["--maxmemory=1gb"]
```

### Production (Railway)
- Deploy Dragonfly as Railway service
- Configure persistence: `--dbfilename dump.rdb --dir /data`
- Set memory limit: `--maxmemory=2gb --maxmemory_policy=allkeys-lru`
- Enable TLS: `--tls --tls_cert_file --tls_key_file`

## Success Metrics

- [ ] Cache hit ratio > 90%
- [ ] p95 latency < 1ms for cache operations
- [ ] Support 100K+ concurrent connections
- [ ] Memory usage < 50% of Redis baseline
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
