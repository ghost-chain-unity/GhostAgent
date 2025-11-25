# Phase 0.4: Technical Specifications - Dragonfly Integration

**Document Type**: Technical Specifications  
**Audience**: Backend engineers, DevOps  
**Dependency**: phase-0-4-dragonfly-planning.md

---

## 1. Cache Tier Specifications

### 1.1 Memory Configuration

**Development**:
```
Max Memory: 1GB
Eviction Policy: allkeys-lru (evict any key using LRU)
Persistence: RDB snapshots every 900s or 1 change
Expected Hit Ratio: 85-90%
```

**Production**:
```
Max Memory: 2GB
Eviction Policy: allkeys-lru
Persistence: 
  - RDB: every 300s or 10 changes
  - AOF: every second (fsync)
Expected Hit Ratio: 90-95%
Expected Size: 500MB-1.5GB (typical workload)
```

### 1.2 Data Size Expectations

```
Session data per user: 1-5 KB
Rate limit counters: 100 bytes
LLM cache entry: 50-500 KB
GitHub API cache: 10-100 KB
Project metadata: 5-50 KB
```

**Capacity Calculation** (2GB max memory):
```
Conservative estimate:
- 50K active sessions @ 3KB = 150MB
- 100K rate limit counters @ 100B = 10MB  
- 1K LLM cache entries @ 100KB = 100MB
- 5K GitHub caches @ 20KB = 100MB
- 1K project metadata @ 20KB = 20MB
---
Total: ~380MB (18% of 2GB)
Headroom: 1.6GB for spikes and overhead
```

**Scaling (if needed)**:
```
For 200K+ concurrent users:
- Increase max memory to 4-8GB
- Deploy multiple instances (master + replicas)
- Implement consistent hashing for sharding
```

### 1.3 Performance Targets

| Metric | Target | Notes |
|--------|--------|-------|
| Read latency (p50) | < 0.1ms | Average case |
| Read latency (p95) | < 0.5ms | 95th percentile |
| Read latency (p99) | < 1ms | 99th percentile |
| Write latency (p50) | < 0.2ms | Average case |
| Write latency (p95) | < 1ms | 95th percentile |
| Throughput (reads) | 100K+ ops/sec | Per instance |
| Throughput (writes) | 50K+ ops/sec | Per instance |
| Hit ratio | 90%+ | Cache effectiveness |
| Connection capacity | 100K+ | Concurrent connections |

---

## 2. API/Protocol Specifications

### 2.1 Supported Commands (Verified)

**String Commands**:
```
GET, SET, SETEX, PSETEX, SETNX, SETRANGE
GETRANGE, APPEND, STRLEN, INCR, INCRBY, DECR, DECRBY
GETSET, MGET, MSET, MSETNX
```

**Hash Commands**:
```
HSET, HGET, HMSET, HMGET, HGETALL
HDEL, HEXISTS, HLEN, HKEYS, HVALS
HINCRBY, HINCRBYFLOAT, HSCAN, HSTRLEN
```

**List Commands**:
```
LPUSH, RPUSH, LPOP, RPOP, LLEN, LINDEX
LRANGE, LTRIM, LSET, LREM, LINSERT
RPOPLPUSH, BRPOPLPUSH (with timeout)
```

**Set Commands**:
```
SADD, SREM, SMEMBERS, SCARD, SISMEMBER
SINTER, SUNION, SDIFF, SINTERSTORE, SUNIONSTORE, SDIFFSTORE
SPOP, SRANDMEMBER, SMOVE, SSCAN
```

**Sorted Set Commands**:
```
ZADD, ZREM, ZSCORE, ZCARD, ZCOUNT, ZRANGE
ZREVRANGE, ZRANGEBYSCORE, ZREVRANGEBYSCORE, ZRANK, ZREVRANK
ZINCRBY, ZREMRANGEBYRANK, ZREMRANGEBYSCORE, ZSCAN
```

**Key Commands**:
```
DEL, UNLINK, EXISTS, TYPE, KEYS, SCAN, RANDOMKEY
EXPIRE, EXPIREAT, TTL, PTTL, PERSIST
RENAME, RENAMENX, MOVE, DUMP, RESTORE
```

**Transaction Commands**:
```
MULTI, EXEC, DISCARD, WATCH, UNWATCH
```

**Pub/Sub Commands**:
```
PUBLISH, SUBSCRIBE, UNSUBSCRIBE, PSUBSCRIBE, PUNSUBSCRIBE
PUBSUB (CHANNELS, NUMSUB, NUMPAT)
```

**Connection Commands**:
```
AUTH, SELECT, ECHO, PING, QUIT, RESET, CLIENT (LIMITED)
```

**Server Commands**:
```
INFO, DBSIZE, FLUSHDB, FLUSHALL, SAVE, BGSAVE
LASTSAVE, SHUTDOWN, CONFIG GET/SET (LIMITED)
```

### 2.2 Unsupported/Limited Features

```
Streams: Partial (basic operations only)
Modules: Not supported (use core features instead)
Cluster: Different protocol than Redis cluster
Sentinel: Not supported (use K8s or manual failover)
Geospatial: Limited support
HyperLogLog: Not supported
Bitmap: Limited support
```

### 2.3 Configuration Commands Supported

```
CONFIG GET maxmemory
CONFIG GET maxmemory_policy  
CONFIG GET save
CONFIG GET appendonly
CONFIG GET port
```

---

## 3. Client Library Integration

### 3.1 Recommended: ioredis

**Why ioredis**:
- Mature, well-maintained
- Full Redis protocol support
- Connection pooling
- Automatic reconnection
- Promise-based API
- TypeScript support

**Installation**:
```bash
pnpm add ioredis
pnpm add -D @types/ioredis
```

**Basic Setup**:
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
});

// Error handling
cache.on('error', (err) => {
  console.error('Cache error:', err);
});

cache.on('connect', () => {
  console.log('Connected to Dragonfly');
});
```

### 3.2 Connection Pooling Configuration

```typescript
const cache = new Redis({
  // Connection
  host: process.env.DRAGONFLY_HOST,
  port: parseInt(process.env.DRAGONFLY_PORT),
  
  // Authentication
  password: process.env.DRAGONFLY_PASSWORD,
  
  // Pooling
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  
  // Offline handling
  enableReadyCheck: false,
  enableOfflineQueue: true,
  
  // Connection limits
  socketKeepAlive: true,
  keepAliveInterval: 30000,
  
  // TLS (production only)
  tls: process.env.NODE_ENV === 'production' ? {} : undefined,
});
```

### 3.3 Connection Pooling for High Concurrency

```typescript
// For 100K+ concurrent connections, consider:
import Cluster from 'ioredis';

// If sharding needed (future phase)
const cache = new Cluster([
  {
    host: 'dragonfly-1',
    port: 6379,
  },
  {
    host: 'dragonfly-2',
    port: 6379,
  },
], {
  redisOptions: {
    password: process.env.DRAGONFLY_PASSWORD,
  },
});
```

---

## 4. Operational Specifications

### 4.1 Monitoring Metrics

**Key Metrics to Monitor**:

```
1. Throughput
   - ops_per_sec (overall)
   - read_ops_per_sec
   - write_ops_per_sec
   - evicted_keys_per_sec

2. Latency
   - read_latency_ms (p50, p95, p99)
   - write_latency_ms (p50, p95, p99)
   - command_latency_ms (by command type)

3. Cache Efficiency
   - hit_ratio (%) = hits / (hits + misses)
   - miss_ratio (%)
   - eviction_count (rate)
   - expired_keys_per_sec

4. Resource Usage
   - memory_used_bytes
   - memory_peak_bytes
   - memory_fragmentation_ratio
   - cpu_usage (%)
   - network_in_bytes_per_sec
   - network_out_bytes_per_sec

5. Connection Management
   - connected_clients
   - rejected_connections
   - connection_errors

6. Persistence
   - rdb_last_save_time
   - rdb_changes_since_last_save
   - aof_size_bytes
   - aof_current_rewrite_time_sec
```

### 4.2 Alerting Rules

```
CRITICAL:
- Memory usage > 90% of max_memory
- Cache hit ratio < 50%
- Connection errors increasing (rate > 10/min)
- Latency p95 > 5ms
- Eviction rate > 1000 keys/sec

WARNING:
- Memory usage > 75% of max_memory
- Cache hit ratio < 70%
- Latency p95 > 2ms
- Persistent errors increasing
- AOF size > 500MB
```

### 4.3 Backup & Recovery Strategy

**RDB Snapshots**:
```
Frequency: Every 5 minutes or 10 changes
Storage: Replicated to 3 locations
Recovery time: ~1 minute (typical)
Data loss: Up to 5 minutes (acceptable)
```

**AOF (Append-Only File)**:
```
Fsync policy: Every second
Recovery time: ~30 seconds
Data loss: Up to 1 second
Use case: Durability for important data
```

**Backup Procedure**:
```bash
# Manual backup
$ redis-cli BGSAVE  # Background save

# Copy RDB file
$ cp dump.rdb dump.rdb.$(date +%s).backup

# Upload to S3/IPFS
$ aws s3 cp dump.rdb.*.backup s3://backups/dragonfly/

# Restore
$ redis-cli SHUTDOWN
$ cp dump.rdb.backup dump.rdb
$ dragonfly --port 6379
```

---

## 5. Security Specifications

### 5.1 Authentication

```
Production Configuration:
- Require password: YES
- Use ACL: NO (single user mode acceptable)
- Password strength: 32+ chars, random, alphanumeric + symbols
- Rotation: Every 90 days

Environment Variables:
- DRAGONFLY_PASSWORD: Production password (Railway secret)
- DRAGONFLY_HOST: Endpoint (Railway-provided)
- DRAGONFLY_PORT: Port number (Railway-provided)
```

### 5.2 TLS/Encryption

```
Development: No TLS needed
Production: TLS 1.3 required
  - Certificates: Auto-managed by Railway
  - Cipher suites: Strong (no weak ciphers)
  - Certificate validation: Strict

Configuration:
--tls
--tls_cert_file=/etc/certs/tls.crt
--tls_key_file=/etc/certs/tls.key
```

### 5.3 Network Isolation

```
Development:
- Docker network (ghost-network)
- Only accessible from Fastify container

Production (Railway):
- Private network between services
- No public internet exposure
- Firewall rules: Only API service can access
```

### 5.4 Data Security

```
Sensitive Data in Cache:
- Session tokens: Hash before caching if possible
- API keys: Use short TTL, mark as sensitive
- User data: Encrypt if sensitive (future)

Non-sensitive Data:
- Rate limit counters: No encryption needed
- Cache keys: Audit regularly
- LLM results: Publicly cacheable
```

---

## 6. Disaster Recovery (DR)

### 6.1 Failure Scenarios

| Scenario | Recovery Time | RPO | Strategy |
|----------|---------------|-----|----------|
| Single key lost | Immediate | 0 | Regenerate from source |
| Instance crash | 1-2 minutes | 5 min (RDB) | Restore from RDB snapshot |
| Data corruption | 30 seconds | 1 sec (AOF) | Restore from AOF or RDB |
| Network partition | Auto-reconnect | Session loss | Graceful degradation |
| Disk failure | 5-10 minutes | RDB + backup | Deploy new instance |
| Total data loss | 30 minutes | Daily backup | Deploy from backup |

### 6.2 Recovery Procedures

**Cache Miss (Graceful Degradation)**:
```typescript
async function getWithFallback(key: string) {
  try {
    // Try cache
    const cached = await dragonfly.get(key);
    if (cached) return JSON.parse(cached);
  } catch (err) {
    // Cache unavailable - fetch from source
    console.warn('Cache miss, falling back to source:', err);
  }
  
  // Fetch from source (database, API, etc)
  return await fetchFromSource(key);
}
```

**Instance Restart**:
```bash
# Restart Dragonfly from Railway dashboard
# or via CLI:
railway service restart dragonfly

# Verify:
redis-cli ping  # Should return PONG
redis-cli info  # Check memory, stats
```

**Data Restore**:
```bash
# Restore from RDB backup
cp dump.rdb.backup dump.rdb
redis-cli shutdown
# Restart Dragonfly
dragonfly --port 6379

# Verify data
redis-cli dbsize  # Check number of keys
```

---

## 7. Performance Tuning

### 7.1 Command Optimization

**Batch Operations** (Pipeline):
```typescript
// Good: Pipeline multiple commands
const pipeline = cache.pipeline();
pipeline.get('key1');
pipeline.get('key2');
pipeline.set('key3', 'value3');
const results = await pipeline.exec();

// Avoid: Individual commands
await cache.get('key1');
await cache.get('key2');
await cache.set('key3', 'value3');
```

**Multi-key Operations**:
```typescript
// Good: MGET for multiple keys
const values = await cache.mget('key1', 'key2', 'key3');

// Avoid: Multiple GET calls
const val1 = await cache.get('key1');
const val2 = await cache.get('key2');
const val3 = await cache.get('key3');
```

### 7.2 Connection Management

```typescript
// Reuse connections
const cache = new Redis(config);

// Don't create new connection per request
app.use(async (req, res, next) => {
  req.cache = cache;  // Reuse shared connection
  next();
});
```

### 7.3 Memory Optimization

```
1. Use shorter key names (reduces overhead)
   Bad:  "user:profile:preferences:notification:email:frequency"
   Good: "user:${id}:prefs"

2. Compress large values (if > 1KB)
   const compressed = zlib.compress(largeValue);
   await cache.set(key, compressed);

3. Use appropriate data types
   Bad:  JSON string for lists
   Good: LPUSH, RPUSH (native lists)

4. Set TTLs to prevent memory bloat
   await cache.setex(key, 3600, value);  // 1 hour TTL
```

---

## 8. Appendix: Command Examples

### 8.1 Common Cache Patterns

```typescript
// Pattern 1: Get-or-set
async function getOrSet(key, ttl, fetcher) {
  let value = await cache.get(key);
  if (!value) {
    value = await fetcher();
    await cache.setex(key, ttl, JSON.stringify(value));
  }
  return JSON.parse(value);
}

// Pattern 2: Increment counter
async function incrementCounter(key, ttl = 60) {
  await cache.incr(key);
  await cache.expire(key, ttl);
}

// Pattern 3: Set membership
async function addToSet(key, member) {
  await cache.sadd(key, member);
}

// Pattern 4: Sorted set (leaderboard)
async function addScore(key, member, score) {
  await cache.zadd(key, score, member);
}

// Pattern 5: Hash for objects
async function setObject(key, data) {
  await cache.hset(key, data);
}
```

---

**Version**: 1.0  
**Last Updated**: November 25, 2025
