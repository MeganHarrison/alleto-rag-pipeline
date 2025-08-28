# PLANNING DOCUMENT - THINK BEFORE YOU CODE
# 📋 Current Implementation Plan

## 🎯 Current Objective
[Claude should update this with current task]

---

## 📝 Planning Template (USE FOR EVERY FEATURE)

### Feature: [Name]
**Date**: [Date]
**Status**: Planning | In Progress | Testing | Complete

#### 1. Requirements Analysis
- [ ] Read relevant section in PRD.md
- [ ] Understand the data flow
- [ ] Identify dependencies
- [ ] List affected components

#### 2. Technical Design
```typescript
// Define interfaces FIRST
interface [Name] {
  // Complete type definition
}
```

#### 3. Files to Create/Modify
- [ ] File: `path/to/file.ts` - Purpose
- [ ] File: `path/to/test.ts` - Test file
- [ ] File: `path/to/types.ts` - Type definitions

#### 4. Implementation Steps
1. Create type definitions
2. Implement core logic
3. Add error handling
4. Create unit tests
5. Create integration tests
6. Manual testing
7. Update documentation

#### 5. Test Scenarios
- [ ] Happy path: [Description]
- [ ] Error case: [Description]
- [ ] Edge case: [Description]
- [ ] Performance: [Description]

#### 6. Success Criteria
- [ ] All TypeScript types defined
- [ ] No `any` types used
- [ ] All tests passing
- [ ] Manual testing completed
- [ ] No console errors
- [ ] Performance < 2s

---

## 🏗️ System Architecture Reminders

### Data Flow
```
1. Fireflies Webhook
   ↓
2. Storage Upload (Supabase bucket: 'meetings')
   ↓
3. Storage Trigger (Automatic)
   ↓
4. Database Record (meetings table)
   ↓
5. Vectorization Worker (Cloudflare)
   ↓
6. Chunks + Embeddings (meeting_chunks table)
   ↓
7. Insights Generation (meeting_insights table)
   ↓
8. UI Updates (Real-time via subscriptions)
```

### Key Relationships
```sql
projects (1) ←→ (∞) meetings
meetings (1) ←→ (∞) meeting_chunks
meetings (1) ←→ (∞) meeting_insights
projects (1) ←→ (1) project_health
```

### Critical Functions That Must Work
```typescript
// 1. Project Context Loading (BEFORE processing)
const context = await loadProjectContext();

// 2. Smart Project Assignment
const assignment = await assignToProject(meeting, context);

// 3. Multi-dimensional Embeddings
const embeddings = {
  semantic: vector(1536),
  temporal: vector(256),
  relational: vector(256)
};

// 4. Vector Search
const results = await searchMeetingChunks(queryEmbedding);
```

---

## 🚨 Common Pitfalls to Avoid

### ❌ DON'T DO THIS:
```typescript
// Processing without context
async function processMeeting(meeting: any) { // NO any!
  const chunks = meeting.text.split('.'); // Too simple!
  const embedding = await getEmbedding(chunks); // Missing context!
}
```

### ✅ DO THIS INSTEAD:
```typescript
// Processing WITH context
async function processMeeting(meeting: Meeting): Promise<ProcessedMeeting> {
  // Load context FIRST
  const projectContext = await loadProjectContext();
  
  // Smart assignment
  const assignment = await assignToProject(meeting, projectContext);
  
  // Intelligent chunking
  const chunks = await createSemanticChunks(meeting, {
    projectContext,
    chunkSize: 500,
    overlap: 100,
    preserveContext: true
  });
  
  // Multi-dimensional embeddings
  const processedChunks = await Promise.all(
    chunks.map(chunk => processChunkWithContext(chunk, assignment))
  );
  
  return {
    meeting,
    assignment,
    chunks: processedChunks,
    insights: await extractInsights(processedChunks)
  };
}
```

---

## 🧪 Testing Strategy

### 1. Unit Tests (Required for EVERY function)
```typescript
// src/lib/meetings/__tests__/processor.test.ts
describe('MeetingProcessor', () => {
  it('should load project context before processing', async () => {
    // Test that context is loaded FIRST
  });
  
  it('should assign meeting to correct project', async () => {
    // Test assignment logic
  });
  
  it('should handle errors gracefully', async () => {
    // Test error scenarios
  });
});
```

### 2. Integration Tests (API routes)
```typescript
// src/app/api/meetings/__tests__/route.test.ts
describe('POST /api/meetings/upload', () => {
  it('should trigger full processing pipeline', async () => {
    // Upload → Storage → DB → Vectorization
  });
});
```

### 3. E2E Tests (Critical user flows)
```typescript
// tests/e2e/meeting-upload.spec.ts
test('upload and process meeting', async ({ page }) => {
  // 1. Login
  // 2. Navigate to meetings
  // 3. Upload file
  // 4. Verify processing
  // 5. Check insights generated
});
```

---

## 📊 Performance Requirements

### Must Meet These Targets:
- API Response: < 200ms (p95)
- Meeting Processing: < 30s total
- Vector Search: < 500ms
- Chat Response: < 2s initial
- UI Interaction: < 100ms

### How to Test Performance:
```bash
# Run performance tests
npm run test:performance

# Check bundle size
npm run analyze

# Monitor in browser
# Open DevTools → Performance → Record
```

---

## 🎨 Design Requirements

### Premium UI Checklist:
- [ ] No default shadcn styling
- [ ] Custom animations (Framer Motion)
- [ ] Glass morphism effects
- [ ] Smooth transitions (300ms)
- [ ] Proper loading states
- [ ] Empty states designed
- [ ] Error states elegant
- [ ] Mobile responsive

### Color Usage:
```css
/* Premium monochrome + gold accent */
--primary: #000000;
--accent: #D4AF37;
--background: #FFFFFF;
--muted: #F9FAFB;
```

---

## 🔄 Git Workflow

### Before Starting Work:
```bash
git pull origin main
npm install
npm run check:all
```

### Before Committing:
```bash
npm run test:all
npm run lint:fix
npm run type-check
```

### Commit Message Format:
```
feat: Add meeting processing pipeline
fix: Resolve vector search timeout
test: Add integration tests for chat API
docs: Update setup instructions
refactor: Improve chunking algorithm
```

---

## 📚 Required Reading Order

1. **CONTEXT_HANDOFF.md** - Project overview
2. **PRD.md** - Complete requirements
3. **PROGRESS.md** - Current status
4. **.claude-rules** - Mandatory rules
5. **This file** - Planning before coding

---

## 🎯 Today's Focus

[Claude should update this section with specific tasks]

### Morning:
- [ ] Task 1
- [ ] Task 2

### Afternoon:
- [ ] Task 3
- [ ] Task 4

### Before Ending:
- [ ] Run all tests
- [ ] Update PROGRESS.md
- [ ] Commit changes
- [ ] Update TASKS.md

---

**Remember**: PLAN → CODE → TEST → VERIFY → COMMIT
Never skip steps. Quality over speed.
