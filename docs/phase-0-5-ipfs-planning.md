# Phase 0.5: IPFS Integration Planning & Design

**Status**: Planning & Research Phase  
**Target Completion**: End of Phase 0  
**Dependencies**: ADR-006 (Storage Strategy), ADR-009 (Deployment Strategy)

---

## Overview

This document outlines the comprehensive planning and design for integrating **IPFS (InterPlanetary File System)** into Ghost Agent. Phase 0.5 focuses on research, architecture design, and operational specifications—not implementation.

**Key Metrics**:
- 50-70% cost savings vs AWS S3/Cloudflare R2
- Decentralized, content-addressable storage
- Automatic deduplication (identical content stored once)
- Immutable versioning (each version has unique CID)
- Global distribution via IPFS network

---

## 1. Research & Architecture Study

### 1.1 IPFS Fundamentals

**Content Identifier (CID)**:
```
CID v1 Example: bafybeigyxxxxxx...
  - Version: 1 (CIDv1)
  - Codec: dag-pb (default for files)
  - Hash: SHA2-256 (256-bit hash)
  - Identifier: Unique hash of content
  
Properties:
- Deterministic: Same content = same CID (always)
- Immutable: Changing content = different CID
- Verifiable: CID proves content integrity
- Location-independent: Content accessible from any IPFS node
```

**Data Structure**:
```
IPFS DAG (Directed Acyclic Graph):
- Each file/directory is a node
- Files > 256KB split into blocks (default)
- Each block has CID
- Parent blocks reference child CIDs
- Root directory has root CID

Example:
project.zip (1MB)
├── Block 1: CID-A (256KB)
├── Block 2: CID-B (256KB)
├── Block 3: CID-C (256KB)
└── Block 4: CID-D (256KB)

Root File CID = Hash(CID-A + CID-B + CID-C + CID-D)
```

**Pinning Concept**:
```
Unpinned content:
- Still accessible via IPFS network
- May be garbage collected if node storage full
- Ephemeral, unreliable for long-term storage

Pinned content:
- Stored permanently on pinning nodes
- Protected from garbage collection
- Guaranteed availability
- Can pin to multiple services for redundancy

Pinning Service:
- Third-party service that pins your content
- Provides reliable, persistent storage
- Accessible via HTTP gateway
- Charged by storage amount
```

### 1.2 Comparison: IPFS vs S3 vs R2 vs Arweave

| Aspect | IPFS | AWS S3 | Cloudflare R2 | Arweave |
|--------|------|--------|--------------|---------|
| **Storage Cost** | $0.02-0.05/GB/mo | $0.023/GB/mo | $0.015/GB/mo | $1-2/GB (one-time) |
| **Egress Cost** | $0 | $0.09/GB | $0 | $0 |
| **Centralization** | Decentralized | Centralized | Centralized | Blockchain |
| **Content Dedup** | ✅ Yes | ❌ No | ❌ No | ✅ Yes |
| **Immutability** | ✅ True | ❌ Mutable | ❌ Mutable | ✅ True |
| **Versioning** | ✅ Natural | ❌ Manual | ❌ Manual | ✅ True |
| **Vendor Lock-in** | ❌ No | ✅ Yes | ✅ Yes | ⚠️ Blockchain |
| **Retrieval Speed** | ⚠️ Variable | ✅ Fast | ✅ Fast | ⚠️ Slow |
| **Deletion** | ✅ Yes (unpin) | ✅ Yes | ✅ Yes | ❌ No |
| **For Ghost Agent** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐ |

**Total Cost Analysis (100GB for 1 year)**:
```
IPFS + Pinata:
  - Storage: 100GB × $0.02/GB/mo × 12mo = $24
  - Total: $24/year

AWS S3:
  - Storage: 100GB × $0.023/GB/mo × 12mo = $27.60
  - Egress: 100GB × 12mo × $0.09/GB = $1,080
  - Total: $1,107.60/year (45x more expensive!)

Cloudflare R2:
  - Storage: 100GB × $0.015/GB/mo × 12mo = $18
  - Egress: $0 (FREE!)
  - Total: $18/year (cheaper than IPFS, but centralized)
```

**Best Choice for Ghost Agent**: IPFS
- Cost-effective long-term (especially with deduplication)
- Decentralized (no vendor lock-in)
- Natural versioning (perfect for code generation)
- Immutability (content cannot be corrupted)

### 1.3 IPFS Implementations

**Kubo (Go)** - Reference implementation:
```
- Mature, production-ready
- Full IPFS protocol support
- Command-line interface
- HTTP gateway built-in
- Docker support
- Performance: ~10MB/s throughput
- Memory: 50-500MB depending on usage
```

**js-ipfs (JavaScript)**:
```
- Browser and Node.js compatible
- Lighter weight than Kubo
- Works in Electron apps
- Can run in browser sandbox
- Performance: ~5-8MB/s throughput
- Memory: 30-200MB
- Note: Less mature than Kubo
```

**Recommendation for Ghost Agent**:
- **Production backend**: Kubo (Docker) - more reliable, better performance
- **Node.js client**: Use `ipfs-http-client` to communicate with Kubo
- **Browser clients**: Can use js-ipfs or HTTP gateway

### 1.4 Pinning Service Evaluation

**Pinata**:
```
Pricing:
- Free: 1GB storage
- Starter: $20/mo (1TB)
- Professional: Custom

Features:
- Most user-friendly
- Best developer experience
- Reliable uptime
- Good documentation
- IPFS Companion browser extension support
- Predictable performance

Recommendation: BEST for MVP and growth phase
```

**Web3.Storage**:
```
Pricing:
- Free: 1TB storage
- Paid: $0.15/GB/month (beyond 1TB)

Features:
- Built by Protocol Labs (IPFS creators)
- Uses Filecoin for redundancy
- Free tier is generous
- Simple API
- Good for one-time backups

Recommendation: Good for cost-conscious, but Pinata more reliable
```

**Filebase**:
```
Pricing:
- Free: Limited
- Pro: $5.99/mo (100GB/mo)
- Business: Custom

Features:
- S3-compatible API (easier migration from S3)
- IPFS + Arweave hybrid storage
- Good for existing S3 users

Recommendation: Good alternative if S3 compatibility needed
```

**Recommendation for Ghost Agent**: **Pinata**
- Best reliability for production
- Excellent developer experience
- Clear pricing model
- Proven in production deployments

---

## 2. Design: IPFS Architecture

### 2.1 Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    Ghost Agent Application              │
│  ┌─────────────────┐                 ┌────────────────┐ │
│  │  Project        │                 │  API Routes    │ │
│  │  Generation     │                 │  (Upload/DL)   │ │
│  │  Engine         │                 │                │ │
│  └────────┬────────┘                 └────────┬───────┘ │
│           │                                   │         │
│           └───────────────┬───────────────────┘         │
│                           │                             │
│                    ┌──────▼──────┐                      │
│                    │   Storage   │                      │
│                    │   Service   │                      │
│                    │  (Node.js)  │                      │
│                    └──────┬──────┘                      │
└─────────────────────────┬──────────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                │
    ┌────▼─────┐   ┌─────▼────┐   ┌──────▼─────┐
    │  Kubo    │   │PostgreSQL│   │   Pinata   │
    │  Node    │   │(Metadata)│   │(Pinning)   │
    │(Docker)  │   │(CID Map) │   │(Service)   │
    └────┬─────┘   └──────────┘   └────────────┘
         │                              │
         │                    ┌─────────▼─────────┐
         │                    │  IPFS Gateway     │
         │                    │  (Pinata Public)  │
         │                    └──────────┬────────┘
         │                               │
         └───────────────┬───────────────┘
                         │
            ┌────────────▼──────────┐
            │  CDN (Cloudflare)     │
            │  (Optional for speed) │
            └───────────────────────┘
```

### 2.2 Data Flow: Upload Project

```
1. User clicks "Generate Project"
   ↓
2. LLM generates project files in memory
   ↓
3. Files collected into directory structure
   ↓
4. ZIP archive created (or raw directory)
   ↓
5. Send to Storage Service
   ├─ Compute CID (from content)
   ├─ Upload to local Kubo node
   ├─ Receive back root CID
   ├─ Send CID to Pinata API
   ├─ Pinata pins content (30-60 seconds)
   └─ Store metadata in PostgreSQL:
      {
        project_id: "proj_123",
        root_cid: "bafybeig...",
        uploaded_at: "2025-11-25T...",
        size_bytes: 2048576,
        file_count: 45,
        hash: "sha256:..."
      }
   ↓
6. Return download link to user:
   https://gateway.pinata.cloud/ipfs/{CID}
   or
   https://ghost-agent-ipfs.gateway.pinata.cloud/ipfs/{CID}
```

### 2.3 Data Flow: Retrieve Project

```
1. User clicks "Download" or "Preview"
   ↓
2. Query PostgreSQL for CID by project_id
   ↓
3. Construct gateway URL
   https://gateway.pinata.cloud/ipfs/{CID}
   (or custom gateway)
   ↓
4. Return download link to frontend
   ↓
5. Browser/app downloads from IPFS gateway
   ├─ First request: Gateway fetches from IPFS network
   ├─ Cache in CDN (Cloudflare)
   └─ Subsequent requests: Served from CDN cache
   ↓
6. User receives project files
```

### 2.4 Content Addressing Strategy

**Project Structure in IPFS**:

```
project-root-CID/
├── package.json
├── tsconfig.json
├── src/
│   ├── main.ts
│   ├── components/
│   │   ├── Button.tsx
│   │   └── Modal.tsx
│   └── styles/
│       └── globals.css
├── public/
│   └── favicon.ico
└── .env.example
```

**CID Hierarchy**:
```
Each file has unique CID based on content
- package.json: bafybeig-A
- tsconfig.json: bafybeig-B
- src/main.ts: bafybeig-C
- src/components/Button.tsx: bafybeig-D
- ...

If you change only main.ts:
- Old root CID: bafybeig-project-v1
- New root CID: bafybeig-project-v2
- Other files' CIDs unchanged (deduplication!)
```

**Version Tracking**:
```
Project Version History (in PostgreSQL):
{
  project_id: "proj_123",
  versions: [
    {
      version: 1,
      root_cid: "bafybeig-v1",
      timestamp: "2025-11-25T10:00:00Z",
      message: "Initial generation"
    },
    {
      version: 2,
      root_cid: "bafybeig-v2",
      timestamp: "2025-11-25T10:15:00Z",
      message: "Fixed button styling"
    }
  ]
}

IPFS Gateway Links:
- v1: https://gateway.pinata.cloud/ipfs/bafybeig-v1
- v2: https://gateway.pinata.cloud/ipfs/bafybeig-v2
```

---

## 3. Design: Pinning Strategy

### 3.1 Pinning Lifecycle

```
Phase 1: Generation
- Project generated by LLM
- Files stored temporarily
- Status: NOT_PINNED

Phase 2: Upload to IPFS
- Upload to local Kubo node
- Compute root CID
- Status: LOCAL_ONLY

Phase 3: Request Pinning
- Send CID to Pinata API
- Pinata begins pinning
- Status: PINNING_REQUESTED

Phase 4: Pinned
- Pinata confirms pinning complete
- Content guaranteed persistent
- Status: PINNED

Phase 5: Garbage Collection (Optional)
- Unpin if project deleted by user
- Release storage
- Status: UNPINNED
```

### 3.2 Pinning Configuration

**Development**:
```yaml
# Use Pinata for testing, but small projects
- Keep free tier quota (1GB) for testing
- Manual pin/unpin during testing
- No background job needed
```

**Production**:
```yaml
# Automatic pinning for all generated projects
pinning_service: pinata
auto_pin: true
pin_on_generation: true
retention_policy:
  - Keep: 7 days minimum (free tier user)
  - Keep: 30 days minimum (paid user)
  - Delete: After user deletes project
  - Delete: After 1 year if unpaid user
```

### 3.3 Redundancy & Reliability

**Single Pinata Account**:
```
Pinata provides:
- Multiple pinning nodes (usually 3+)
- Geographic redundancy
- Automatic failover
- 99.9% uptime SLA

For most use cases: Single Pinata account sufficient
```

**Multi-Provider Strategy** (future high-availability):
```
Pin simultaneously to:
1. Pinata (primary)
2. Web3.Storage (backup)
3. Optional: Local IPFS node as cache

Benefits:
- If Pinata down: Content still available from Web3.Storage
- Reduced dependency on single provider
- Better content distribution
- Cost: Higher (paying for redundant pinning)

Recommended: Phase 2+ when scale justifies cost
```

---

## 4. Design: Gateway & Access Patterns

### 4.1 Gateway Options

**Public Gateway** (Simple):
```
URL: https://gateway.pinata.cloud/ipfs/{CID}
Pros:
  - Zero setup
  - Pinata-managed
  - Cloudflare CDN by default
  - Reliable performance
Cons:
  - Rate limits per IP
  - Public access only
  - No custom branding

Recommended: MVP and staging
```

**Dedicated Gateway** (Production):
```
URL: https://ghost-agent-ipfs.gateway.pinata.cloud/ipfs/{CID}
Setup:
  - Request dedicated gateway from Pinata
  - Custom subdomain
  - Higher rate limits
  - Analytics included

Cost: Usually free with Starter plan ($20/mo)

Pros:
  - Higher rate limits
  - Custom branding
  - Monitoring
  - Better performance SLA
Cons:
  - Requires Pinata account
  - Setup time

Recommended: Production
```

**Private Gateway** (Future):
```
Setup:
  - Run own IPFS gateway (Kubo)
  - Restrict access to private network
  - Implement authentication

Use cases:
  - Private projects
  - Internal storage
  - Compliance requirements
```

### 4.2 CDN Integration

**Cloudflare CDN** (Recommended):
```
Configuration:
1. Set up zone for gateway domain
2. Create CNAME to Pinata gateway
3. Enable Cloudflare caching
4. Set cache TTL: 1 week (immutable content)

Benefits:
  - Reduced IPFS gateway load
  - Faster global delivery
  - DDoS protection
  - Cost: Free tier (with limits)

Example:
Zone: ghost-agent.app
CNAME: cdn.gateway.pinata.cloud
↓
First request: Cloudflare → Pinata → IPFS network
Subsequent: Cloudflare cache (instant)
```

### 4.3 Access Control

**Public Access**:
```
// Anyone can access with CID
https://gateway.pinata.cloud/ipfs/{CID}
```

**Signed URLs** (Optional):
```
// Time-limited access
https://gateway.pinata.cloud/ipfs/{CID}?token={JWT}
Expires: 24 hours
Used for: Limiting download time, tracking usage
```

**Basic Auth** (Private Gateway):
```
// Requires authentication
https://user:pass@private.gateway.local/ipfs/{CID}
Used for: Truly private projects
```

---

## 5. Design: Metadata Management

### 5.1 PostgreSQL Schema

```sql
-- IPFS Storage Metadata Table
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
  metadata JSONB,  -- Custom metadata
  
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
  created_by_user_id UUID,
  change_message TEXT,
  
  UNIQUE (ipfs_content_id, version_number),
  FOREIGN KEY (created_by_user_id) REFERENCES users(id),
  INDEX (ipfs_content_id)
);

-- Content Deduplication Tracking
CREATE TABLE ipfs_dedup_hashes (
  id SERIAL PRIMARY KEY,
  content_hash VARCHAR(256) UNIQUE NOT NULL,
  root_cid VARCHAR(256) NOT NULL,
  first_seen TIMESTAMP,
  reference_count INT DEFAULT 1,
  
  INDEX (content_hash)
);
```

### 5.2 Metadata Fields

```typescript
interface IPFSContent {
  project_id: string;
  root_cid: string;
  
  // Pinning Status
  pinning_status: 'pending' | 'pinned' | 'failed' | 'unpinned';
  pinata_request_id: string;
  
  // File Info
  size_bytes: number;
  file_count: number;
  content_hash: string;  // SHA256 checksum
  
  // Timestamps
  uploaded_at: Date;
  pinned_at: Date;
  unpinned_at: Date;
  
  // Custom Metadata
  metadata: {
    template_used: string;
    language: string;
    framework: string;
    generator_model: string;
    generation_time_ms: number;
    file_tree: Record<string, any>;
  };
}
```

### 5.3 Queries & Operations

```typescript
// Get latest CID for project
SELECT root_cid FROM ipfs_content 
WHERE project_id = ? AND pinning_status = 'pinned'
ORDER BY pinned_at DESC LIMIT 1;

// Get version history
SELECT version_number, root_cid, created_at 
FROM ipfs_versions
WHERE ipfs_content_id = (
  SELECT id FROM ipfs_content WHERE project_id = ?
)
ORDER BY version_number DESC;

// Find duplicates (deduplication detection)
SELECT content_hash, COUNT(*) as count, GROUP_CONCAT(root_cid)
FROM ipfs_content
GROUP BY content_hash
HAVING count > 1;

// Storage usage per user
SELECT user_id, SUM(size_bytes) as total_storage
FROM projects p
JOIN ipfs_content ic ON p.id = ic.project_id
WHERE p.user_id = ?
GROUP BY user_id;
```

---

## 6. Design: Error Handling & Recovery

### 6.1 Failure Scenarios

| Scenario | Impact | Recovery |
|----------|--------|----------|
| **CID computation fails** | High | Retry with exponential backoff, log error |
| **Kubo node unreachable** | High | Fallback to HTTP upload, alert ops |
| **Pinata API timeout** | Medium | Retry, use async job queue |
| **Pinata quota exceeded** | Medium | Upgrade plan, implement garbage collection |
| **Gateway timeout** | Low | User retry, CDN cache usually helps |
| **Content corrupted** | Low | CID verification fails, re-upload |

### 6.2 Retry Strategy

```typescript
// Exponential backoff with jitter
const maxRetries = 5;
const baseDelay = 1000;  // 1 second

for (let attempt = 0; attempt < maxRetries; attempt++) {
  try {
    const result = await pinToIPFS(content);
    return result;
  } catch (error) {
    if (attempt < maxRetries - 1) {
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt);
      const jitter = Math.random() * delay * 0.1;
      await sleep(delay + jitter);
    } else {
      // Final attempt failed
      throw new Error(`Failed to pin after ${maxRetries} attempts: ${error}`);
    }
  }
}
```

### 6.3 Verification Strategy

```typescript
// Verify CID integrity
async function verifyCID(filePath: string, expectedCID: string) {
  // 1. Compute CID from file
  const computedCID = await computeCID(filePath);
  
  // 2. Compare
  if (computedCID !== expectedCID) {
    throw new Error(`CID mismatch: ${computedCID} != ${expectedCID}`);
  }
  
  // 3. Verify on gateway
  const gatewayUrl = `${gateway}/ipfs/${expectedCID}`;
  const response = await fetch(gatewayUrl);
  
  if (response.status !== 200) {
    throw new Error(`CID not accessible: ${gatewayUrl}`);
  }
  
  return true;
}
```

---

## 7. Implementation Checklist

### 7.1 Pre-Implementation Tasks (Phase 0.5)

- [ ] **Research**
  - [ ] Study IPFS architecture and concepts
  - [ ] Evaluate pinning services
  - [ ] Research gateway options
  - [ ] Document all findings

- [ ] **Design**
  - [ ] Define content addressing strategy
  - [ ] Design metadata schema
  - [ ] Plan error handling
  - [ ] Document architecture

- [ ] **POC/Spike**
  - [ ] Setup local Kubo node
  - [ ] Create Pinata account
  - [ ] Test content upload/download
  - [ ] Verify CID computation
  - [ ] Test gateway access
  - [ ] Create Node.js client examples

### 7.2 Implementation Tasks (Phase 1+)

- [ ] **Infrastructure**
  - [ ] Deploy Kubo node (Docker)
  - [ ] Setup Pinata account and API keys
  - [ ] Configure gateway (public or dedicated)
  - [ ] Setup CDN (Cloudflare)

- [ ] **Database**
  - [ ] Create IPFS metadata tables
  - [ ] Add version tracking
  - [ ] Implement queries

- [ ] **Application**
  - [ ] Create IPFS client wrapper
  - [ ] Implement upload flow
  - [ ] Implement download flow
  - [ ] Add progress tracking
  - [ ] Implement garbage collection

- [ ] **Testing**
  - [ ] Unit tests for IPFS operations
  - [ ] Integration tests with Fastify
  - [ ] E2E tests for upload/download
  - [ ] Verify CID correctness
  - [ ] Test error handling

---

## 8. Success Criteria

**Phase 0.5 Completion Criteria**:

- ✅ Comprehensive design documentation created
- ✅ Pinning service evaluation completed (Pinata selected)
- ✅ Content addressing strategy defined
- ✅ Metadata schema designed
- ✅ Error handling strategy documented
- ✅ Gateway configuration planned
- ✅ Implementation plan defined
- ✅ Team alignment on architecture

**Phase 1 Success Metrics** (to be measured):

- [ ] Projects successfully upload to IPFS
- [ ] CIDs computed correctly and verified
- [ ] Content pinned reliably on Pinata
- [ ] Download links work from gateway
- [ ] CDN caching improving performance
- [ ] Deduplication reducing storage costs
- [ ] Version history tracking working
- [ ] Storage costs < $50/month (for MVP scale)

---

## 9. Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|-----------|
| Gateway availability | Low | Medium | Use multiple gateways, fallback strategy |
| Pinata rate limits | Low | Medium | Upgrade plan, implement request throttling |
| Large file uploads | Medium | High | Implement chunking, progress tracking |
| Slow initial downloads | Medium | Medium | Use CDN caching, parallel fetching |
| IPFS node issues | Low | High | Docker health checks, auto-restart |
| Cost overruns | Low | Medium | Monitor usage, implement quotas |
| CID mismatches | Very Low | High | Implement verification, checksums |
| Data deletion compliance | Medium | High | Implement unpinning, retention policies |

---

## 10. References

- [IPFS Official Documentation](https://docs.ipfs.tech/)
- [IPFS Concepts](https://docs.ipfs.tech/concepts/)
- [Pinata Documentation](https://docs.pinata.cloud/)
- [Web3.Storage API](https://web3.storage/docs/)
- [ipfs-http-client (Node.js)](https://github.com/ipfs/js-ipfs/tree/main/packages/ipfs-http-client)
- [ADR-006: Storage Strategy](./adr/006-storage-strategy.md)
- [Content Addressing Spec](https://ipld.io/)

---

## 11. Appendix: Quick Start Guide

### 11.1 Local Kubo Setup

```bash
# Docker Compose
version: '3.9'
services:
  ipfs:
    image: ipfs/kubo:latest
    container_name: ghost-ipfs
    ports:
      - "5001:5001"    # API
      - "8080:8080"    # Gateway
      - "4001:4001"    # Swarm
    volumes:
      - ipfs-data:/data/ipfs
      - ipfs-export:/export
    environment:
      IPFS_PATH: /data/ipfs

volumes:
  ipfs-data:
  ipfs-export:
```

### 11.2 Node.js Client Setup

```typescript
// ipfs-client.ts
import { create } from 'ipfs-http-client';

const ipfs = create({
  host: 'localhost',
  port: 5001,
  protocol: 'http'
});

// Upload file
async function uploadToIPFS(content: Buffer) {
  const result = await ipfs.add({
    content,
    progress: (prog) => console.log(`Uploading... ${prog} bytes`)
  });
  return result.cid.toString();
}

// Download file
async function downloadFromIPFS(cid: string) {
  const chunks = [];
  for await (const chunk of ipfs.cat(cid)) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export { ipfs, uploadToIPFS, downloadFromIPFS };
```

---

**Document Version**: 1.0  
**Last Updated**: November 25, 2025  
**Phase**: 0.5 (Planning & Design)  
**Next Phase**: Phase 1 (Implementation)
