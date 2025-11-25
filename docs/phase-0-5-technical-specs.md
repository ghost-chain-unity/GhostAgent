# Phase 0.5: Technical Specifications - IPFS Integration

**Document Type**: Technical Specifications  
**Audience**: Backend engineers, DevOps, Infrastructure  
**Dependency**: phase-0-5-ipfs-planning.md

---

## 1. IPFS Node Specifications

### 1.1 Kubo (Go) Configuration

**Development Environment**:
```yaml
# docker-compose.yml
ipfs:
  image: ipfs/kubo:latest
  container_name: ghost-ipfs-dev
  ports:
    - "5001:5001"      # RPC API
    - "8080:8080"      # HTTP Gateway
    - "4001:4001/tcp"  # Swarm (DHT)
    - "4001:4001/udp"  # Swarm (DHT)
  volumes:
    - ipfs-data:/data/ipfs
    - ipfs-export:/export
  environment:
    IPFS_PATH: /data/ipfs
  command:
    - daemon
    - --migrate
  networks:
    - ghost-network
```

**Configuration**:
```
IPFS Config (~/.ipfs/config):
{
  "Datastore": {
    "BloomFilterSize": 0,
    "GCPeriod": "1h"  // Garbage collection every 1 hour
  },
  "Swarm": {
    "ConnMgr": {
      "GracePeriod": "20s",
      "HighWater": 900,
      "LowWater": 600
    }
  },
  "Gateway": {
    "NoFetch": false,
    "PathPrefixes": [],
    "HTTPHeaders": {
      "Access-Control-Allow-Origin": ["*"]
    }
  },
  "AutoNAT": {
    "ServiceMode": "enabled"
  }
}
```

**Production Environment**:
```yaml
# Railway/Kubernetes deployment
kubo:
  image: ipfs/kubo:latest
  container_name: ghost-ipfs-prod
  resources:
    memory: "2Gi"
    cpu: "1"
  ports:
    - "5001:5001"
    - "8080:8080"
    - "4001:4001/tcp"
  volumes:
    - ipfs-data:/data/ipfs
    - ipfs-export:/export
  healthcheck:
    test: ["CMD", "ipfs", "id"]
    interval: 30s
    timeout: 10s
    retries: 3
  restart: unless-stopped
```

### 1.2 Performance Specifications

| Metric | Value | Notes |
|--------|-------|-------|
| **Upload Speed** | 10-50 MB/s | Depends on network, typically faster for small files |
| **Download Speed** | 10-50 MB/s | Limited by IPFS network speed, faster with CDN |
| **CID Computation** | 10-100 ms | For typical 1-10 MB files |
| **Max File Size** | Unlimited | Limited by disk space only |
| **Block Size** | 256KB | Default, can be configured |
| **Max Connections** | 1000+ | Configurable, depends on system limits |
| **Memory Usage** | 100-500 MB | Depends on content size and configuration |
| **Disk Usage** | Variable | Content + blockstore overhead (~10%) |

### 1.3 Storage Configuration

**Development**:
```
Storage: 10GB (sufficient for testing)
BlockStore: flat (simple, slow for large datasets)
Cleanup: Auto-GC every 1 hour
```

**Production**:
```
Storage: 100GB (scalable to 1TB)
BlockStore: flatfs (production-ready)
Cleanup: GC triggered at 80% capacity
Maintenance: Daily cleanup job
```

---

## 2. Pinning Service Integration

### 2.1 Pinata Configuration

**API Endpoint**:
```
Base: https://api.pinata.cloud
Auth: JWT or API Key
Rate Limits: 
  - Free: 10 requests/min
  - Starter: 100 requests/min
  - Professional: Custom
```

**API Credentials Setup**:
```typescript
// Environment variables
PINATA_API_KEY=your_api_key_here
PINATA_API_SECRET=your_api_secret_here
PINATA_JWT=your_jwt_token_here  // For newer auth
```

**Client Library**:
```bash
pnpm add pinata
pnpm add -D @types/pinata
```

### 2.2 Pinning Operations

**Pin File by CID**:
```typescript
import pinataSDK from 'pinata';

const pinata = new pinataSDK({
  pinataApiKey: process.env.PINATA_API_KEY,
  pinataSecretApiKey: process.env.PINATA_API_SECRET
});

async function pinCID(cid: string, metadata: any) {
  const result = await pinata.pinByHash(cid, {
    pinataMetadata: {
      name: metadata.name,
      keyvalues: {
        project_id: metadata.project_id,
        version: metadata.version
      }
    }
  });
  
  return result.id;  // Pinata request ID
}
```

**Unpin File**:
```typescript
async function unpinCID(cid: string) {
  await pinata.unpin(cid);
}
```

**Query Pin Status**:
```typescript
async function getPinStatus(cid: string) {
  const data = await pinata.pinList({
    filters: {
      status: 'pinned',
      hashContains: cid
    }
  });
  
  return data.rows[0];  // Returns pin status
}
```

**Pin Statistics**:
```typescript
async function getUserStats() {
  const data = await pinata.pinningServices.userPinPolicy();
  
  return {
    used_storage: data.data.pinPolicyUsed,
    max_storage: data.data.pinPolicy,
    percentage_used: (data.data.pinPolicyUsed / data.data.pinPolicy) * 100
  };
}
```

### 2.3 Error Handling

```typescript
async function pinWithRetry(
  cid: string,
  maxRetries = 3,
  baseDelay = 1000
) {
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await pinata.pinByHash(cid);
    } catch (error) {
      lastError = error;
      
      if (error.status === 429) {
        // Rate limited - exponential backoff
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
      } else if (error.status >= 500) {
        // Server error - retry
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
      } else {
        // Client error - don't retry
        throw error;
      }
    }
  }
  
  throw lastError;
}
```

---

## 3. IPFS HTTP Gateway Specifications

### 3.1 Gateway URLs

**Pinata Public Gateway** (for MVP):
```
Base: https://gateway.pinata.cloud

Access Patterns:
- File: https://gateway.pinata.cloud/ipfs/{CID}
- Directory: https://gateway.pinata.cloud/ipfs/{DIR_CID}/
- Subdomain: https://{CID}.ipfs.dweb.link (alternative)
```

**Pinata Dedicated Gateway** (for production):
```
Setup:
1. Request dedicated gateway from Pinata
2. Configure custom subdomain: ghost-agent-ipfs.gateway.pinata.cloud
3. Setup domain routing

Base: https://ghost-agent-ipfs.gateway.pinata.cloud

Access Patterns:
- File: https://ghost-agent-ipfs.gateway.pinata.cloud/ipfs/{CID}
- Rate Limits: Higher than public gateway
- Analytics: Available via Pinata dashboard
- SLA: 99.5% uptime
```

**Custom Domain** (future production):
```
Setup:
1. Own domain: files.ghost-agent.app
2. CNAME to Pinata gateway
3. Configure SSL certificate

Example:
files.ghost-agent.app CNAME → ghost-agent-ipfs.gateway.pinata.cloud
```

### 3.2 Gateway Caching Strategy

**HTTP Headers**:
```
Cache-Control: public, max-age=31536000  // 1 year (immutable)
Content-Type: application/octet-stream
Content-Disposition: attachment; filename="project.zip"
```

**Cloudflare CDN Configuration**:
```
Rule: Immutable IPFS Content
- Path: /ipfs/*
- Browser Cache TTL: 1 year
- Cache Level: Cache Everything
- Origin Cache Control: Respect
```

### 3.3 Gateway Performance

| Metric | Target | Notes |
|--------|--------|-------|
| First byte | < 500ms | From IPFS network |
| With CDN cache | < 100ms | Cached response |
| Throughput | > 10 Mbps | Typical, depends on IPFS network |
| Availability | 99.5%+ | Pinata SLA |
| Max connections | 1000+ | Per instance |

---

## 4. Client Library Integration

### 4.1 ipfs-http-client Setup

**Installation**:
```bash
pnpm add ipfs-http-client
pnpm add -D @types/ipfs-http-client
```

**Basic Client**:
```typescript
// ipfs-client.ts
import { create } from 'ipfs-http-client';
import type { IPFS } from 'ipfs-core-types';

const createIPFSClient = (): IPFS.IPFS => {
  const url = process.env.IPFS_API_URL || 'http://localhost:5001';
  
  return create({
    host: new URL(url).hostname,
    port: parseInt(new URL(url).port) || 5001,
    protocol: new URL(url).protocol.replace(':', ''),
    timeout: 30000,
  });
};

export const ipfs = createIPFSClient();
```

### 4.2 Content Upload

**Single File Upload**:
```typescript
async function uploadFile(
  content: Buffer,
  fileName: string
): Promise<string> {
  const result = await ipfs.add(
    { path: fileName, content },
    { pin: true }
  );
  
  return result.cid.toString();
}
```

**Directory Upload**:
```typescript
async function uploadDirectory(
  files: Array<{ path: string; content: Buffer }>
): Promise<string> {
  const results = await ipfs.addAll(files, { pin: true });
  
  // Root CID is the last result
  const rootCID = results[results.length - 1].cid.toString();
  
  return rootCID;
}
```

**Large File with Progress**:
```typescript
async function uploadLargeFile(
  filePath: string,
  onProgress?: (bytes: number) => void
): Promise<string> {
  const fs = await import('fs/promises');
  const content = await fs.readFile(filePath);
  
  const result = await ipfs.add(
    { path: filePath, content },
    {
      pin: true,
      progress: onProgress
    }
  );
  
  return result.cid.toString();
}
```

### 4.3 Content Retrieval

**Download File**:
```typescript
async function downloadFile(cid: string): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  
  for await (const chunk of ipfs.cat(cid)) {
    chunks.push(chunk);
  }
  
  return Buffer.concat(chunks);
}
```

**List Directory**:
```typescript
async function listDirectory(cid: string): Promise<any[]> {
  const files = [];
  
  for await (const file of ipfs.ls(cid)) {
    files.push({
      name: file.name,
      type: file.type,
      size: file.size,
      cid: file.cid.toString()
    });
  }
  
  return files;
}
```

---

## 5. Operational Specifications

### 5.1 Monitoring Metrics

**Kubo Node Health**:
```
GET /api/v0/id
├─ ID: Peer ID
├─ Addresses: Multiaddr list
├─ AgentVersion: Version info
└─ ProtocolVersion: Protocol version

GET /api/v0/stats/bw
├─ TotalIn: Bytes received
├─ TotalOut: Bytes sent
├─ RateIn: Current inbound rate
└─ RateOut: Current outbound rate

GET /api/v0/repo/stat
├─ NumObjects: Number of blocks
├─ RepoSize: Total size
├─ StorageMax: Max storage
└─ RepoPath: Storage path
```

**Pinata Integration Health**:
```
- Account Status: Active/Inactive
- Storage Used: Current usage
- Storage Limit: Max allowed
- Monthly Cost: Current billing
- API Health: Response times, error rates
```

### 5.2 Alerting Rules

```
CRITICAL:
- IPFS node down (health check fails)
- Pinata API unreachable
- Storage quota exceeded (>95%)
- CID verification fails

WARNING:
- High latency (>5s for uploads)
- Storage nearing quota (>80%)
- Pinata rate limit approaching
- Gateway timeout rate > 1%
```

### 5.3 Backup & Recovery

**IPFS Blockstore Backup**:
```bash
# Export content to files
ipfs get -o backup/ /ipfs/{CID}

# Upload to external storage
tar -czf backup.tar.gz backup/
aws s3 cp backup.tar.gz s3://backups/ipfs/

# Restore from backup
aws s3 cp s3://backups/ipfs/backup.tar.gz .
tar -xzf backup.tar.gz
ipfs add -r backup/
```

**Database Backup** (IPFS metadata):
```sql
-- Export CID mapping
SELECT * FROM ipfs_content TO '/backup/ipfs_content.csv';

-- Restore
COPY ipfs_content FROM '/backup/ipfs_content.csv';
```

---

## 6. Cost Specifications

### 6.1 Pricing Models

**Pinata Pricing**:
```
Free Tier:
- 1GB storage
- No pinning fee
- Rate limit: 10 req/min

Starter ($20/month):
- 1TB storage
- Unlimited API calls
- Advanced analytics

Professional (custom):
- Custom storage
- Priority support
- SLA guarantee
```

**Estimated Monthly Costs**:
```
100GB storage:
- Pinata: ~$2 (free tier) → $3 (paid tier)
- AWS S3: ~$2.30 + $9 egress = $11.30
- Cloudflare R2: ~$1.50 (zero egress)
- IPFS + Pinata: $3 (winning!)

For Ghost Agent MVP:
- Generated projects: ~50/month
- Avg project size: 500KB
- Monthly growth: +10GB
- Estimated cost: <$5/month for first year
```

### 6.2 Cost Optimization

```
1. Deduplication: 
   - Identical projects = same CID
   - Save 30-50% storage with content addressing

2. Garbage Collection:
   - Delete unused projects monthly
   - Unpin from Pinata
   - Save ongoing costs

3. Tiered Retention:
   - New projects: Pin on Pinata
   - Old projects: Archive to S3 (cheaper)
   - Deleted projects: Unpin immediately

4. Compression:
   - ZIP project files before upload
   - Reduce size by 40-60%
   - Lower pinning costs
```

---

## 7. Security Specifications

### 7.1 Authentication

**API Key Management**:
```typescript
// Secure storage in environment variables
PINATA_API_KEY: Store in Railway secrets
PINATA_API_SECRET: Store in Railway secrets
IPFS_API_TOKEN: Optional for authentication
```

**JWT-based Access** (if private gateway):
```typescript
// Generate JWT for limited access
const jwt = require('jsonwebtoken');

const token = jwt.sign(
  { cid: 'bafybeig...', expiry: '24h' },
  process.env.JWT_SECRET
);
```

### 7.2 Content Verification

```typescript
// Verify CID integrity
async function verifyCIDIntegrity(
  content: Buffer,
  expectedCID: string
): Promise<boolean> {
  const { CID } = await import('multiformats/cid');
  const { sha256 } = await import('multiformats/hashes/sha2');
  
  // Compute actual CID
  const actualCID = CID.createV1(0x71, await sha256(content));
  
  return actualCID.toString() === expectedCID;
}
```

### 7.3 Data Privacy

```
Public Projects:
- Stored on IPFS (decentralized)
- Accessible via public gateway
- No encryption needed

Private Projects (future):
- Store on private IPFS gateway
- Require authentication
- Optional: Encrypt before storage
```

---

## 8. Scaling Specifications

### 8.1 Storage Scaling

**Phase 1 (MVP)** - <10GB:
- Single Kubo node
- Pinata free tier (1GB external)
- Public gateway sufficient

**Phase 2** - 10-100GB:
- Dedicated Kubo node (2GB RAM)
- Pinata Starter plan ($20/mo)
- Dedicated gateway recommended

**Phase 3** - 100GB-1TB:
- Multiple Kubo nodes (read replicas)
- Pinata Professional plan
- Custom domain + CDN

**Phase 4** - >1TB:
- IPFS cluster (HA setup)
- Multiple pinning services
- Regional gateways
```

### 8.2 Concurrency

```
Single Kubo Node:
- Concurrent uploads: ~100
- Concurrent downloads: ~1000
- Connection limit: 1000+

Scaling Strategy:
- Load balancer in front of node
- Multiple Kubo instances for read replicas
- Dedicated upload node
- Dedicated download gateway
```

---

## 9. Disaster Recovery (DR)

### 9.1 Failure Scenarios

| Scenario | Recovery Time | Data Loss | Mitigation |
|----------|---------------|-----------|-----------|
| IPFS node crash | 5 min | 0 | Auto-restart, health check |
| Kubo disk full | 30 min | 0 | Monitoring, cleanup job |
| Pinata API down | 30 min | 0 | Content still on node, re-pin later |
| Network partition | Auto | 0 | IPFS resilient to network issues |
| Corrupted content | Immediate | Recoverable | CID verification fails, re-upload |
| Data center failure | 1 hour | 0 | Multi-region Pinata, CDN cache |

### 9.2 Recovery Procedures

**IPFS Node Restart**:
```bash
# Docker restart
docker restart ghost-ipfs-dev

# Or via Kubernetes
kubectl restart pod ghost-ipfs-prod
```

**Re-pin to Pinata**:
```typescript
// If IPFS has content but not pinned
async function repinToPinata(cid: string) {
  const result = await pinata.pinByHash(cid);
  console.log(`Re-pinned ${cid}, request ID: ${result.id}`);
}
```

**Database Recovery**:
```sql
-- If metadata lost, rebuild from IPFS
SELECT ipfs id;  -- Get all pinned content
-- Reconstruct metadata from IPFS data
```

---

**Version**: 1.0  
**Last Updated**: November 25, 2025
