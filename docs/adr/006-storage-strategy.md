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
- **Pinning Service**: Pinata/Web3.Storage/Filebase for reliable persistence
- **IPFS Gateway**: Public/private gateway with CDN for fast retrieval
- **Metadata Storage**: PostgreSQL for CID-to-project mapping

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
- Requires IPFS gateway setup (can use public or private)
- Need pinning service account (Pinata/Web3.Storage/Filebase)
- May need CDN in front of IPFS gateway for performance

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

### Phase 1: IPFS Setup
1. Select pinning service (evaluate Pinata vs Web3.Storage vs Filebase)
2. Setup pinning service account and API keys
3. Deploy IPFS gateway (or use public gateway)
4. Setup CDN in front of gateway (Cloudflare)

### Phase 2: Storage Layer
1. Create IPFS client library (ipfs-http-client)
2. Implement file upload with chunking (for large files)
3. Add progress tracking for uploads
4. Create CID-to-metadata mapping table (PostgreSQL)
5. Implement file download with retry logic

### Phase 3: Content Management
1. Implement content upload flow
2. Add automatic pinning on upload
3. Create garbage collection for unpinned content
4. Implement version control (track CID history)
5. Add bulk upload/download operations

### Phase 4: Optimization
1. Setup IPFS gateway caching (CDN)
2. Implement content deduplication detection
3. Add IPFS analytics (storage usage, CIDs, costs)
4. Create pinning management (pin/unpin logic)
5. Implement hybrid storage tiers (hot/warm/cold)

## Pinning Service Comparison

### Pinata
- **Pricing**: $20/month for 1TB
- **Pros**: Most mature, reliable, good DX
- **Cons**: Higher cost than alternatives

### Web3.Storage
- **Pricing**: Free tier (1TB), then $0.15/GB/month
- **Pros**: Protocol Labs (IPFS creators), generous free tier
- **Cons**: Newer service

### Filebase
- **Pricing**: $5.99/month for 1TB
- **Pros**: S3-compatible API, cheapest
- **Cons**: Less IPFS-native features

**Decision**: Start with **Web3.Storage** (free tier) → Evaluate **Filebase** for production (cost-effective)

## Database Schema

```sql
CREATE TABLE ipfs_content (
  id UUID PRIMARY KEY,
  cid TEXT NOT NULL UNIQUE,
  content_type VARCHAR(50) NOT NULL, -- 'project', 'template', 'plugin'
  project_id UUID REFERENCES projects(id),
  file_name TEXT,
  file_size BIGINT,
  mime_type VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  pinned BOOLEAN DEFAULT TRUE,
  pin_expiry TIMESTAMP,
  version INT DEFAULT 1,
  previous_cid TEXT REFERENCES ipfs_content(cid)
);

CREATE INDEX idx_ipfs_cid ON ipfs_content(cid);
CREATE INDEX idx_ipfs_project ON ipfs_content(project_id);
CREATE INDEX idx_ipfs_type ON ipfs_content(content_type);
```

## Deployment Strategy

### Development
```javascript
// Use js-ipfs for local development
import { create } from 'ipfs-http-client'

const client = create({
  host: 'localhost',
  port: 5001,
  protocol: 'http'
})
```

### Production
```javascript
// Use pinning service API
import { Web3Storage } from 'web3.storage'

const client = new Web3Storage({ 
  token: process.env.WEB3_STORAGE_TOKEN 
})

// Upload
const cid = await client.put(files)

// Retrieve via gateway
const url = `https://w3s.link/ipfs/${cid}`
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
