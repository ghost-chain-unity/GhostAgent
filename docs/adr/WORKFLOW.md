# ADR Workflow Guide

## Purpose

This guide explains how to create, review, and manage Architecture Decision Records (ADRs) for Ghost Agent.

---

## When to Create an ADR

Create an ADR for **significant architectural decisions** that:
- Affect multiple components or services
- Have long-term consequences
- Involve trade-offs between alternatives
- Impact developer workflow or user experience
- Require team consensus

**Examples**:
- ✅ Choosing a database (PostgreSQL vs MongoDB)
- ✅ Selecting a frontend framework (Next.js vs Remix)
- ✅ Defining deployment strategy (Vercel vs Railway)
- ❌ Changing a button color (too trivial)
- ❌ Adding a new npm package (unless it's a major dependency)

---

## ADR Workflow

### 1️⃣ Identify the Decision

Ask yourself:
- What problem are we solving?
- What are the constraints?
- What are the alternatives?
- What are the consequences?

### 2️⃣ Create the ADR

```bash
# Copy the template
cp docs/adr/template.md docs/adr/XXX-your-title.md

# Replace XXX with the next sequential number
# Example: 011-api-versioning-strategy.md
```

### 3️⃣ Fill in the Sections

Use the [MADR format](https://adr.github.io/madr/):

#### **Status**
- `Proposed` - Under discussion
- `Accepted` - Approved and implemented
- `Deprecated` - No longer relevant
- `Superseded` - Replaced by newer ADR (link to it)

#### **Date**
- Use `YYYY-MM-DD` format (ISO 8601)

#### **Context**
- Describe the problem and constraints
- Explain why this decision is needed
- Include relevant background information

#### **Decision**
- State the chosen solution clearly
- Explain what will be done
- Include code examples if helpful

#### **Consequences**
- **Positive**: Benefits of this decision
- **Negative**: Trade-offs and costs
- **Neutral**: Other considerations

#### **Alternatives Considered**
- List at least 2-3 alternatives
- For each, explain:
  - Pros
  - Cons
  - Why rejected

#### **References**
- Link to documentation
- Related discussions (GitHub issues, Slack threads)
- Related ADRs

### 4️⃣ Review Process

1. **Self-review**: Read your ADR aloud, check for clarity
2. **Peer review**: Share in team chat or PR
3. **Discussion**: Address feedback, iterate
4. **Approval**: Mark as `Accepted` when consensus reached

### 5️⃣ Update the Index

Add your ADR to `docs/adr/README.md` under the appropriate category.

### 6️⃣ Implement

Once accepted, implement the decision and reference the ADR in:
- PR descriptions
- Code comments (for complex implementations)
- Documentation

---

## ADR Lifecycle

```mermaid
graph LR
    A[Proposed] --> B{Consensus?}
    B -->|Yes| C[Accepted]
    B -->|No| D[Rejected/Abandoned]
    C --> E{Still Relevant?}
    E -->|No| F[Deprecated]
    E -->|Replaced| G[Superseded]
```

### Status Transitions

- **Proposed → Accepted**: Team agrees, decision is implemented
- **Proposed → Rejected**: Team disagrees, ADR is abandoned (don't delete, keep for history)
- **Accepted → Deprecated**: Decision no longer relevant (tech obsolete, requirements changed)
- **Accepted → Superseded**: Replaced by a better decision (link to new ADR)

---

## Examples of Good ADRs

### ✅ Good ADR: Clear and Actionable

```markdown
## Decision
We will use Dragonfly as our caching solution.

Dragonfly offers:
- 25x higher throughput than Redis
- Multi-threaded architecture
- Redis protocol compatibility (drop-in replacement)

## Consequences
### Positive
- Better performance (25x throughput)
- Lower memory usage
- Easy migration from Redis

### Negative
- Smaller community than Redis
- Fewer hosting providers
```

### ❌ Bad ADR: Vague and Incomplete

```markdown
## Decision
We should use a fast cache.

## Consequences
It will be faster.
```

**Problems**:
- Doesn't specify which cache
- No alternatives considered
- Consequences too vague

---

## Tips for Writing ADRs

### 1. Be Specific
❌ "Use a modern frontend framework"  
✅ "Use Next.js 14 with App Router"

### 2. Explain Trade-offs
Every decision has pros and cons. Be honest about both.

### 3. Consider Alternatives
Always list 2-3 alternatives and explain why they were rejected. This shows you did your homework.

### 4. Use Code Examples
For technical decisions, include code snippets showing how the decision will be implemented.

### 5. Keep it Concise
Aim for 500-1000 words. If longer, consider splitting into multiple ADRs.

### 6. Link Related ADRs
Reference other ADRs that are affected by or related to this decision.

---

## Updating Existing ADRs

### When to Update
- Fix typos or formatting
- Add missing references
- Clarify ambiguous sections

### When NOT to Update
- Change the decision (create a new ADR instead)
- Remove consequences (keep history intact)

### How to Supersede an ADR

```markdown
## Status
Superseded by [ADR-015: New Caching Strategy](./015-new-caching-strategy.md)

## Superseded Date
2025-12-01

## Reason
Dragonfly hosting became too expensive. Migrated to Upstash Redis for cost optimization.
```

---

## Tools

### ADR Tools (Optional)
- [adr-tools](https://github.com/npryce/adr-tools) - CLI for managing ADRs
- [log4brains](https://github.com/thomvaill/log4brains) - ADR manager with web UI

We use **manual workflow** (simpler for small teams).

---

## Questions?

If you're unsure whether something needs an ADR:
1. Ask yourself: "Will this decision affect the team 6 months from now?"
2. If yes → Create an ADR
3. If no → Document in code comments or README

**When in doubt, create the ADR.** It's better to over-document than under-document.

---

## Phase Documentation vs ADRs

### When to Create Phase Documentation
Phase documentation summarizes work completed during a phase and references related ADRs:
- Use for documenting system designs, architecture details, workflows
- Name as `0-X-description.md` for Phase 0.X deliverables
- Include in ADR README under "Phase Documentation" section
- Link to related ADRs for decision context

### Example: Phase 0.2 System Design
```markdown
# 0-2-system-design.md
Comprehensive system design documentation including:
- C4 architecture diagrams (referencing ADR-001, ADR-009)
- Complete API specification (referencing ADR-003, ADR-004)
- Database schema (referencing ADR-004)
- Data flow diagrams (referencing all infrastructure ADRs)
```

---

## References

- [MADR (Markdown ADR)](https://adr.github.io/madr/)
- [ADR GitHub Organization](https://adr.github.io/)
- [Thoughtworks Technology Radar - ADRs](https://www.thoughtworks.com/radar/techniques/lightweight-architecture-decision-records)
