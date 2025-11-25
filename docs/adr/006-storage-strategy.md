# ADR-006: Storage Strategy - IPFS

## Status
Accepted

## Date
2025-11-24

## Context

Ghost Agent generates and stores various types of content:
- **Generated projects**: Full project files (HTML, CSS, JS, config files)
- **Zip archives**: Packaged projects for download
- **Project templates**: Reusable project scaffolds
- **Plugin bundles**: Community plugins and extensions
- **Version history**: File changes over time

Current situation:
- Local file system storage (not scalable)
- No redundancy or backup
- Not suitable for production deployment
- No content deduplication

Storage requirements:
- **Decentralized**: No single point of failure
- **Content-addressable**: Immutable, verifiable content
- **Scalable**: Support thousands of projects
- **Cost-effective**: Lower than traditional cloud storage
- **Fast retrieval**: CDN-compatible for global access
- **Version control**: Track file history naturally

## Decision

**We will use IPFS (InterPlanetary File System) for content storage.**

IPFS provides:
- **Content-addressable storage**: Each file gets a unique CID (Content Identifier)
- **Decentralized**: No single point of failure, distributed network
- **Deduplication**: Identical content stored once across the network
- **Immutability**: Content cannot be changed (new version = new CID)
- **CDN-compatible**: IPFS gateways can be cached
- **Cost-effective**: Pinning services cheaper than S3/R2
- **Web3 ready**: Native integration with blockchain if needed

We will use a **hybrid approach**:
- **Pinning Service**: **Pinata** for reliable persistence (selected for best reliability + DX in MVP phase)
- **IPFS Gateway**: Pinata public/dedicated gateway with Cloudflare CDN for fast retrieval
- **Metadata Storage**: PostgreSQL for CID-to-project mapping and version history

## Consequences

### Positive
- **True Immutability**: Content cannot be modified, only versioned
- **Automatic Deduplication**: Same files stored once (save storage)
- **Decentralized**: No vendor lock-in, multiple providers
- **Cost Savings**: 50-70% cheaper than S3 for static content
- **Natural Versioning**: Each version has unique CID
- **Global Distribution**: Content replicated across IPFS nodes
- **Web3 Compatible**: Future-proof for blockchain integration
- **Verifiable Content**: CID cryptographically verifies content integrity

### Negative
- **Learning Curve**: Team needs to learn IPFS concepts (CID, pinning, gateways)
- **Retrieval Speed**: First request may be slower (gateway caching helps)
- **Garbage Collection**: Need to manage pinned vs unpinned content
- **Limited Mutability**: Cannot update files, only create new versions
- **Gateway Dependency**: Rely on gateway availability for HTTP access
- **Cost Monitoring**: Pinning costs scale with storage size

### Neutral
- Need to maintain CID-to-metadata mapping in PostgreSQL
- Requires Kubo IPFS node deployment (Docker)
- Requires Pinata account and API keys (production pinning)
- Requires CDN setup in front of IPFS gateway for performance (Cloudflare recommended)

## Alternatives Considered

### Alternative 1: AWS S3
- **Pros**:
  - Industry standard, battle-tested
  - Rich ecosystem (CloudFront CDN, Lambda integration)
  - Mature tooling and SDKs
  - Excellent performance
- **Cons**:
  - Expensive (especially egress costs)
  - Vendor lock-in
  - Centralized (single point of failure)
  - No content addressing or deduplication
- **Why rejected**: 
  - Higher costs at scale
  - Centralized architecture conflicts with decentralized vision
  - No built-in content deduplication

### Alternative 2: Cloudflare R2
- **Pros**:
  - S3-compatible API
  - Zero egress costs (huge cost savings)
  - Cloudflare CDN integration
  - Better pricing than S3
- **Cons**:
  - Still centralized
  - Vendor lock-in
  - No content addressing
  - No deduplication
- **Why rejected**: 
  - While cheaper than S3, IPFS offers better long-term cost structure
  - Centralized architecture

### Alternative 3: GitHub Releases
- **Pros**:
  - Free for public repositories
  - Integrated with GitHub workflow
  - CDN by default
- **Cons**:
  - 2GB file size limit
  - Not designed for high-volume storage
  - Rate limits
  - Tied to GitHub (vendor lock-in)
- **Why rejected**: 
  - Not scalable for production use
  - File size and rate limits too restrictive

### Alternative 4: Arweave
- **Pros**:
  - Permanent storage (pay once, store forever)
  - Blockchain-based immutability
  - No ongoing costs
- **Cons**:
  - Higher upfront costs
  - Slower retrieval than IPFS
  - Less mature ecosystem
  - Cannot delete content (true immutability)
- **Why rejected**: 
  - Higher costs for temporary/test projects
  - Need ability to delete old projects (GDPR, user request)

## Implementation Plan

### Phase 0.5: Planning & Design ✅ COMPLETED
**Research & Architecture**:
- IPFS fundamentals: CID (Content Identifier), DAG structure, pinning concepts, immutability
- Performance comparison: IPFS 50-70% cheaper than AWS S3 ($24/year vs $1,107 for 100GB)
  - IPFS: $0.02-0.05/GB/mo storage + $0 egress = <$5/month for MVP
  - AWS S3: $0.023/GB/mo storage + $0.09/GB egress = expensive at scale
  - Cloudflare R2: $0.015/GB/mo storage + $0 egress = cheaper but centralized
- Node implementations: Kubo (Go, production-ready) for backend, js-ipfs for browsers
- Pinning services: **Pinata selected** ($20/mo Starter - best reliability + DX)

**Key Design Decisions**:
- **Architecture**: Kubo node (Docker) + Pinata (pinning service) + Dedicated gateway + Cloudflare CDN
  - Upload flow: Project files → Kubo node → Pinata pins → Gateway accessible
  - Download flow: Query DB for CID → Construct gateway URL → CDN serves (cached)
  
- **Content addressing strategy**:
  - CID v1 with SHA2-256 hashing (deterministic)
  - Each file/block gets unique CID
  - Root directory CID changes only when content changes
  - Deduplication: Identical content = same CID (storage savings)
  
- **Version control**:
  - IPFS natural versioning: Each update = new CID
  - PostgreSQL tracks: version_number → root_cid mapping
  - Users can access any historical version via CID
  
- **Metadata schema** (PostgreSQL):
  ```sql
  ipfs_content:
    - project_id (UUID)
    - root_cid (Content Identifier)
    - pinning_status (pending/pinned/failed/unpinned)
    - size_bytes, file_count, content_hash
    - uploaded_at, pinned_at, unpinned_at
    
  ipfs_versions:
    - ipfs_content_id (FK)
    - version_number
    - root_cid
    - created_at, change_message
  ```

- **Gateway options**:
  - MVP: Pinata public gateway (https://gateway.pinata.cloud/ipfs/{CID})
  - Production: Pinata dedicated gateway (https://ghost-agent-ipfs.gateway.pinata.cloud/ipfs/{CID})
  - Future: Custom domain with Cloudflare CDN for speed
  
- **Pinning strategy**:
  - Automatic pinning to Pinata on upload (after Kubo verifies CID)
  - Redundancy: Single Pinata sufficient for MVP (Pinata has multiple internal nodes for HA)
  - Future: Multi-provider (Pinata + Web3.Storage + Filebase) for Phase 2+ redundancy
  - Garbage collection: Unpin on project deletion (immediate cost savings)
  
- **Error handling & retry**:
  - Exponential backoff for pinning requests
  - CID verification (re-compute and compare)
  - Gateway fallback if one unavailable
  - Graceful degradation if Pinata down
  
- **Performance targets**:
  - Upload: 10-50 MB/s (depends on network)
  - Download: <500ms first request (gateway), <100ms cached (CDN)
  - CID computation: 10-100ms for typical 1-10MB files
  - Storage: <$5/month for MVP, scales cost-effectively

- **Cost analysis** (MVP Scale: 50 projects/month, 500KB avg):
  - Storage: ~10GB/year = $2 (Pinata)
  - Deduplication saves: 30-50% (identical templates)
  - vs S3 same period: ~$100+ (including egress)
  - Cost winner: IPFS by 50x!

- **Security & compliance**:
  - Content verification: CID proves integrity
  - GDPR compliance: Projects can be unpinned (deleted)
  - Public access: Via gateway (no auth, but CID is unguessable)
  - Private projects: Future - private gateway + JWT auth

- **Disaster recovery**:
  - IPFS node restart: Quick recovery (5 min)
  - Re-pinning: Automatic if Pinata fails
  - Data backup: CID metadata in PostgreSQL (immutable content on IPFS)
  - Recovery: Restore metadata + re-pin to Pinata

**Monitoring & Alerting**:
- Pinata storage quota, API rate limits
- Gateway response times, cache hit ratios
- Content deduplication savings
- Cost tracking (actual vs projected)

**Risk Mitigation**:
- Gateway availability: Use multiple gateways, CDN caching
- Large file uploads: Implement chunking + progress tracking
- IPFS node reliability: Docker health checks, auto-restart
- CID mismatches: Verify checksums, implement tests

## Pinning Service Selection

### Pinata ⭐ SELECTED
- **Pricing**: $20/month Starter (1TB, unlimited API calls)
- **Pros**: Most mature, reliable uptime, best DX, analytics included
- **Cons**: Higher cost vs alternatives
- **Decision rationale**: Reliability > cost for MVP phase

### Web3.Storage (Alternative for future)
- **Pricing**: Free tier (1TB), then $0.15/GB/month
- **Pros**: Protocol Labs (IPFS creators), generous free tier
- **Cons**: Newer service, less battle-tested for production
- **Decision**: Deferred to Phase 2 for multi-provider redundancy

### Filebase (Alternative for future)
- **Pricing**: $5.99/month (100GB/mo)
- **Pros**: S3-compatible API, cheaper than Pinata
- **Cons**: Less IPFS-native, less DX compared to Pinata
- **Decision**: Deferred to Phase 2 for cost optimization phase

**Future Roadmap**: Phase 2+ multi-provider strategy (Pinata primary + Web3.Storage secondary + Filebase tertiary) for geographic redundancy and cost optimization

## Implementation Plan

### Phase 1: Infrastructure Setup
1. Deploy Kubo node on Railway (or self-hosted)
2. Create Pinata account and get API keys
3. Configure dedicated gateway (or use public)
4. Setup Cloudflare CDN in front of gateway
5. Create environment variables for secrets

### Phase 2: Integration Layer
1. Create IPFS client wrapper (ipfs-http-client)
2. Create Pinata pinning wrapper (pinata SDK)
3. Implement file upload with chunking
4. Add progress tracking for large uploads
5. Implement retry logic with exponential backoff

### Phase 3: Application Integration
1. Implement project upload flow (LLM → IPFS)
2. Create CID-to-project mapping in PostgreSQL
3. Implement download flow (CID → gateway URL)
4. Add version tracking (store all CIDs)
5. Implement garbage collection (unpin on delete)

### Phase 4: Optimization & Monitoring
1. Setup gateway caching (CDN cache headers)
2. Implement content deduplication detection
3. Add IPFS analytics (storage usage, costs)
4. Create monitoring & alerting for gateway/pinning
5. Performance optimization (parallel uploads, optimized CID computation)

## Database Schema

**IPFS Content Table** (matches Phase 0.5 planning):
```sql
CREATE TABLE ipfs_content (
  id SERIAL PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES projects(id),
  root_cid VARCHAR(256) NOT NULL UNIQUE,
  pinata_request_id VARCHAR(256),
  pinning_status ENUM('pending', 'pinned', 'failed', 'unpinned'),
  size_bytes BIGINT,
  file_count INT,
  content_hash VARCHAR(256),  -- SHA256 of entire content
  uploaded_at TIMESTAMP DEFAULT NOW(),
  pinned_at TIMESTAMP,
  unpinned_at TIMESTAMP,
  metadata JSONB,  -- Custom metadata: template_used, language, framework, etc
  
  FOREIGN KEY (project_id) REFERENCES projects(id),
  INDEX (project_id),
  INDEX (root_cid),
  INDEX (pinning_status)
);

-- Version History Table
CREATE TABLE ipfs_versions (
  id SERIAL PRIMARY KEY,
  ipfs_content_id INT NOT NULL REFERENCES ipfs_content(id),
  version_number INT NOT NULL,
  root_cid VARCHAR(256) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  created_by_user_id UUID REFERENCES users(id),
  change_message TEXT,
  
  UNIQUE (ipfs_content_id, version_number),
  INDEX (ipfs_content_id)
);

-- Deduplication Tracking
CREATE TABLE ipfs_dedup_hashes (
  id SERIAL PRIMARY KEY,
  content_hash VARCHAR(256) UNIQUE NOT NULL,
  root_cid VARCHAR(256) NOT NULL,
  first_seen TIMESTAMP,
  reference_count INT DEFAULT 1,
  
  INDEX (content_hash)
);
```

## Deployment Strategy

### Development
```bash
# Docker Compose - Kubo node for local IPFS operations
kubo:
  image: ipfs/kubo:latest
  container_name: ghost-ipfs-dev
  ports:
    - "5001:5001"      # RPC API
    - "8080:8080"      # HTTP Gateway
    - "4001:4001/tcp"  # Swarm
    - "4001:4001/udp"  # Swarm
  volumes:
    - ipfs-data:/data/ipfs
  networks:
    - ghost-network
```

**Node.js Client**:
```typescript
import { create } from 'ipfs-http-client'

const client = create({
  host: 'localhost',
  port: 5001,
  protocol: 'http'
})

// Upload to local Kubo
const result = await client.add(content)
const cid = result.cid.toString()
```

### Production (Railway + Pinata)
```typescript
// Use Pinata SDK for production pinning
import pinataSDK from 'pinata'

const pinata = new pinataSDK({
  pinataApiKey: process.env.PINATA_API_KEY,
  pinataSecretApiKey: process.env.PINATA_API_SECRET
})

// Pin to Pinata
const result = await pinata.pinByHash(cid, {
  pinataMetadata: { name, keyvalues: { project_id } }
})

// Retrieve via Pinata gateway
const url = `https://gateway.pinata.cloud/ipfs/${cid}`
// Or dedicated gateway:
const url = `https://ghost-agent-ipfs.gateway.pinata.cloud/ipfs/${cid}`
```

**Environment Variables**:
```
PINATA_API_KEY: Your Pinata API key
PINATA_API_SECRET: Your Pinata API secret
IPFS_GATEWAY_URL: https://gateway.pinata.cloud (or dedicated)
IPFS_UPLOAD_TIMEOUT: 300000 (5 minutes)
```

## Success Metrics

- [ ] 100% content deduplication working
- [ ] < 2s upload time for typical projects (< 10MB)
- [ ] < 1s retrieval time via CDN
- [ ] 99.9% pinning service uptime
- [ ] 50%+ cost savings vs S3 baseline
- [ ] Zero data loss (all uploads pinned successfully)

## References

- [IPFS Documentation](https://docs.ipfs.tech/)
- [Web3.Storage Docs](https://web3.storage/docs/)
- [Pinata Documentation](https://docs.pinata.cloud/)
- [Filebase IPFS](https://docs.filebase.com/ipfs/)
- [IPFS HTTP Client](https://github.com/ipfs/js-ipfs/tree/master/packages/ipfs-http-client)

## Related ADRs

- [ADR-004: Database Selection](./004-database-selection.md) - PostgreSQL for CID metadata
- [ADR-005: Caching Strategy](./005-caching-strategy.md) - Dragonfly for content caching
- [ADR-009: Deployment Strategy](./009-deployment-strategy.md) - Railway deployment
