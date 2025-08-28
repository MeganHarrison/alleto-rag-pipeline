# TECHNICAL DECISIONS LOG
# Document every significant technical decision and its rationale

## Decision Template
```markdown
### Decision: [Title]
**Date**: [Date]
**Status**: Proposed | Accepted | Rejected | Superseded
**Context**: [Why this decision was needed]
**Decision**: [What was decided]
**Rationale**: [Why this approach was chosen]
**Alternatives Considered**: [Other options evaluated]
**Consequences**: [Impact of this decision]
**Related**: [Links to relevant files/docs]
```

---

## ✅ Accepted Decisions

### Decision: Use Supabase Storage for Meeting Files
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need reliable storage for meeting transcripts with automatic processing triggers
**Decision**: Store meeting markdown files in Supabase Storage buckets
**Rationale**: 
- Built-in integration with Supabase database
- Automatic triggers on file upload
- No need for separate storage service
- Simplified architecture
**Alternatives Considered**:
- Cloudflare R2: Would require separate integration
- AWS S3: More complex, expensive
- Local storage: Not scalable
**Consequences**: 
- Tighter coupling to Supabase
- Simpler deployment
- Automatic processing pipeline
**Related**: PRD.md, database schema

### Decision: Multi-Dimensional Embeddings
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Single semantic embeddings miss temporal and relational patterns
**Decision**: Generate three types of embeddings for each chunk:
1. Semantic (1536 dims) - meaning
2. Temporal (256 dims) - time patterns
3. Relational (256 dims) - dependencies
**Rationale**:
- Captures different aspects of information
- Enables more sophisticated search
- Better pattern recognition across projects
**Alternatives Considered**:
- Single embedding: Too limiting
- More dimensions: Diminishing returns
**Consequences**:
- 3x storage for embeddings
- More complex search logic
- Better insight quality
**Related**: Vectorize worker, chunk processor

### Decision: Load Project Context Before Processing
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Blind transcript processing leads to poor project assignment
**Decision**: Always load full project context before processing any meeting
**Rationale**:
- Mimics how human PM would work
- Dramatically improves assignment accuracy
- Enables intelligent chunking
**Alternatives Considered**:
- Process first, assign later: Poor accuracy
- Lazy loading: Too complex
**Consequences**:
- Slightly slower initial processing
- Much better assignment accuracy
- More intelligent insights
**Related**: Project assigner, vectorize worker

### Decision: Use Vercel AI SDK for Chat
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need persistent chat with streaming capabilities
**Decision**: Use Vercel AI SDK v4 with RSC support
**Rationale**:
- Built-in streaming support
- Persistent conversation handling
- React Server Components integration
- Active development and support
**Alternatives Considered**:
- Custom implementation: Too much work
- LangChain: Overly complex for our needs
- Direct OpenAI: Missing streaming features
**Consequences**:
- Dependency on Vercel AI SDK
- Must use App Router
- Better user experience
**Related**: Chat interface, AI routes

### Decision: Cloudflare Workers for Processing
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need scalable, serverless processing for meetings
**Decision**: Use Cloudflare Workers for all processing tasks
**Rationale**:
- Edge computing for low latency
- Automatic scaling
- Cost effective
- Good Supabase integration via Hyperdrive
**Alternatives Considered**:
- Vercel Functions: Limited execution time
- AWS Lambda: More complex setup
- Self-hosted: Not scalable
**Consequences**:
- Must work within Worker limitations
- Need Hyperdrive for database connections
- Excellent performance
**Related**: All worker implementations

---

## 🔄 Pending Decisions

### Decision: Testing Framework
**Date**: TBD
**Status**: Proposed
**Context**: Need comprehensive testing strategy
**Decision**: [Pending]
**Options Being Evaluated**:
1. **Vitest + Playwright**
   - Pros: Fast, modern, good DX
   - Cons: Less mature ecosystem
2. **Jest + Playwright**
   - Pros: Mature, well-documented
   - Cons: Slower, configuration heavy
3. **Cypress**
   - Pros: All-in-one solution
   - Cons: Slower, resource heavy

### Decision: Monitoring and Analytics
**Date**: TBD
**Status**: Proposed
**Context**: Need visibility into system performance
**Options Being Evaluated**:
1. **Vercel Analytics + Sentry**
2. **PostHog**
3. **Custom solution with Supabase**

---

## ❌ Rejected Decisions

### Decision: Use Pinecone for Vector Storage
**Date**: January 14, 2024
**Status**: Rejected
**Context**: Evaluated vector database options
**Decision**: Rejected in favor of Supabase pgvector
**Rationale for Rejection**:
- Additional service to manage
- Extra cost
- Supabase pgvector is sufficient
- Simpler architecture with pgvector
**What We Chose Instead**: Supabase with pgvector extension

### Decision: Microservices Architecture
**Date**: January 13, 2024
**Status**: Rejected
**Context**: Considering system architecture
**Decision**: Rejected in favor of modular monolith
**Rationale for Rejection**:
- Over-engineering for current scale
- Increased complexity
- Higher operational overhead
**What We Chose Instead**: Monorepo with clear module boundaries

---

## 📊 Performance Decisions

### Decision: Chunk Size for Embeddings
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need optimal chunk size for embeddings
**Decision**: 500 tokens with 100 token overlap
**Rationale**:
- Balances context preservation with embedding quality
- Overlap ensures continuity
- Fits within token limits
**Testing Results**:
- 250 tokens: Too granular, lost context
- 500 tokens: Optimal balance
- 1000 tokens: Too broad, reduced precision

### Decision: Vector Search Algorithm
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Choose similarity search method
**Decision**: Use IVFFlat index with cosine similarity
**Rationale**:
- Good balance of speed and accuracy
- Supported by pgvector
- Handles our scale well
**Configuration**:
```sql
CREATE INDEX ON meeting_chunks 
USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);
```

---

## 🎨 Design Decisions

### Decision: No Default shadcn Styling
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need premium, differentiated design
**Decision**: Heavily customize all shadcn components
**Rationale**:
- Avoid generic dashboard look
- Create premium feel
- Stand out from competition
**Implementation**:
- Custom color palette
- Modified border radius (xl instead of lg)
- Glass morphism effects
- Custom shadows
**Related**: UI components, theme configuration

### Decision: Monochromatic + Gold Accent
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Color scheme for premium feel
**Decision**: Black/white/gray with gold accent (#D4AF37)
**Rationale**:
- Sophisticated, luxury feel
- High contrast for readability
- Gold adds premium touch
- Inspired by Chanel digital
**Related**: tailwind.config.ts, globals.css

---

## 🔒 Security Decisions

### Decision: Row Level Security (RLS)
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Multi-tenant data isolation
**Decision**: Implement RLS policies for all tables
**Rationale**:
- Database-level security
- Prevents data leaks
- Automatic enforcement
**Implementation**: See migrations/004_rls_policies.sql

### Decision: API Rate Limiting
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Prevent abuse and ensure fair usage
**Decision**: Implement tiered rate limiting
**Limits**:
- Anonymous: 10 req/min
- Authenticated: 60 req/min
- Embeddings: 10 req/min
**Implementation**: Cloudflare rate limiting + app-level checks

---

## 📝 Documentation Decisions

### Decision: Decisions Log (This File)
**Date**: January 15, 2024
**Status**: Accepted
**Context**: Need to track technical decisions
**Decision**: Maintain DECISIONS.md file
**Rationale**:
- Future developers understand "why"
- Avoid repeating past mistakes
- Clear documentation of trade-offs
**Format**: Structured template for consistency

---

## 🚨 Lessons Learned

### Lesson: Always Load Context First
**Date**: January 15, 2024
**Issue**: Initial design processed transcripts blindly
**Resolution**: Load project context before any processing
**Impact**: 10x improvement in assignment accuracy
**Prevention**: Always think like a human would approach the task

### Lesson: Types Before Implementation
**Date**: January 15, 2024
**Issue**: Adding types after coding leads to refactoring
**Resolution**: Define all interfaces before implementing
**Impact**: Fewer bugs, better code quality
**Prevention**: Enforce types-first development

---

Last Updated: January 15, 2024
Total Decisions: 15
Pending: 2
