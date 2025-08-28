# Product Requirements Document (PRD)
# RAG Pipeline - Intelligent Project Management System

## Executive Summary

An AI-powered project management system that transforms meeting transcripts into strategic insights using advanced RAG (Retrieval-Augmented Generation) technology. The system automatically processes Fireflies meeting recordings, extracts actionable intelligence, and provides a strategic AI assistant for project managers and executives.

## Product Vision

Create a premium, enterprise-grade platform that acts as an intelligent project management layer over meeting data, providing:
- Automatic insight extraction from meetings
- Strategic project health monitoring
- Cross-project pattern recognition
- Executive-level decision support

## Technical Architecture

### Core Technologies
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui (heavily customized for premium feel)
- **AI Framework**: Vercel AI SDK v4 (latest features)
- **Database**: Supabase (PostgreSQL + pgvector)
- **Storage**: Supabase Storage Buckets
- **Workers**: Cloudflare Workers (Edge Computing)
- **Embeddings**: OpenAI text-embedding-3-large
- **Chat Model**: GPT-4-turbo / Claude-3-opus
- **Transcription**: Fireflies.ai

### Key Features

#### 1. Persistent Conversations
- **Technology**: AI SDK's persistent chat with Redis/Supabase backend
- **Purpose**: Maintain context across sessions (addressing Claude's conversation limits)
- **Implementation**: Conversation state stored in Supabase with vector embeddings

#### 2. Autonomous Processing Pipeline
1. Fireflies webhook → Meeting uploaded to Supabase Storage
2. Storage trigger → Meeting record created in database
3. Database trigger → Vectorization process initiated
4. Vectorization complete → Insights generation triggered
5. Insights saved → UI updates in real-time

#### 3. Multi-dimensional Analysis
- Semantic embeddings (meaning)
- Temporal embeddings (time patterns)
- Relational embeddings (dependencies)
- Sentiment analysis (team morale)

## Database Schema & Relationships

### Core Tables

```sql
projects (1) ←→ (many) meetings
meetings (1) ←→ (many) meeting_chunks
meetings (1) ←→ (many) meeting_insights
projects (1) ←→ (many) project_insights
projects (1) ←→ (1) project_health
```

### Detailed Schema

#### 1. Projects Table
```typescript
interface Project {
  id: UUID
  name: string
  description: string
  status: 'planning' | 'active' | 'blocked' | 'complete'
  priority: 'critical' | 'high' | 'medium' | 'low'
  
  // Matching fields for intelligent assignment
  aliases: string[]
  keywords: string[]
  team_members: string[]
  stakeholders: string[]
  
  // Project metadata
  current_phase: string
  start_date: Date
  end_date: Date
  budget: number
  budget_used: number
  completion_percentage: number
  
  // Relationships
  meetings: Meeting[]
  insights: ProjectInsight[]
  health: ProjectHealth
}
```

#### 2. Meetings Table
```typescript
interface Meeting {
  id: UUID
  project_id: UUID // Foreign key to projects
  external_id: string // Fireflies transcript ID
  
  // Meeting data
  title: string
  date: DateTime
  duration_minutes: number
  participants: string[]
  
  // Storage reference
  storage_path: string // Path in Supabase Storage
  markdown_url: string // Public URL to markdown file
  
  // Transcript data
  transcript_text: string
  transcript_sentences: TranscriptSentence[]
  summary: string
  
  // Processing metadata
  assignment_confidence: number // 0-1
  assignment_signals: string[]
  processing_status: 'pending' | 'processing' | 'completed' | 'failed'
  
  // Relationships
  chunks: MeetingChunk[]
  insights: MeetingInsight[]
}
```

#### 3. Meeting Chunks Table
```typescript
interface MeetingChunk {
  id: UUID
  meeting_id: UUID
  project_id: UUID
  
  // Content
  content: string
  chunk_type: 'decision' | 'risk' | 'action' | 'discussion'
  chunk_index: number
  
  // Embeddings
  embedding: vector(1536)
  temporal_embedding: vector(256)
  relational_embedding: vector(256)
  
  // Rich metadata
  metadata: {
    speakers: string[]
    timestamp_start: number
    timestamp_end: number
    sentiment_score: number
    keywords: string[]
    entities: string[]
    topics: string[]
    confidence: number
    extracted_data: {
      dates?: Date[]
      numbers?: number[]
      people?: string[]
      companies?: string[]
    }
  }
}
```

#### 4. Meeting Insights Table
```typescript
interface MeetingInsight {
  id: UUID
  meeting_id: UUID
  project_id: UUID
  
  // Insight data
  type: 'summary' | 'decision' | 'risk' | 'action' | 'opportunity'
  title: string
  description: string
  
  // Importance metrics
  priority: 'critical' | 'high' | 'medium' | 'low'
  confidence: number // 0-1
  impact_score: number // 0-10
  
  // Extracted information
  affected_team_members: string[]
  due_date?: Date
  dependencies: string[]
  
  // Status tracking
  status: 'new' | 'acknowledged' | 'in_progress' | 'resolved'
  resolved_at?: DateTime
  resolution_notes?: string
  
  // Source tracking
  source_chunks: UUID[] // Which chunks this came from
  extraction_method: 'ai' | 'rule_based' | 'manual'
  
  created_at: DateTime
  updated_at: DateTime
}
```

## Complete File Tree

```
rag-pipeline-project/
├── .env.local
├── .env.example
├── .gitignore
├── .eslintrc.json
├── .prettierrc
├── next.config.js
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── turbo.json
├── README.md
├── PRD.md (this file)
├── PROGRESS.md
├── QUICKSTART.md
├── setup.sh
│
├── apps/
│   ├── web/                              # Next.js Application
│   │   ├── package.json
│   │   ├── next.config.js
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   ├── postcss.config.js
│   │   │
│   │   ├── public/
│   │   │   ├── favicon.ico
│   │   │   ├── logo.svg
│   │   │   └── assets/
│   │   │       ├── icons/
│   │   │       └── images/
│   │   │
│   │   ├── src/
│   │   │   ├── app/                     # App Router
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   ├── globals.css
│   │   │   │   ├── providers.tsx
│   │   │   │   │
│   │   │   │   ├── (auth)/
│   │   │   │   │   ├── login/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── register/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── layout.tsx
│   │   │   │   │
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   ├── page.tsx         # Dashboard home
│   │   │   │   │   │
│   │   │   │   │   ├── projects/
│   │   │   │   │   │   ├── page.tsx     # Projects list
│   │   │   │   │   │   ├── new/
│   │   │   │   │   │   │   └── page.tsx
│   │   │   │   │   │   └── [id]/
│   │   │   │   │   │       ├── page.tsx # Project details
│   │   │   │   │   │       ├── meetings/
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── insights/
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── analytics/
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       └── settings/
│   │   │   │   │   │           └── page.tsx
│   │   │   │   │   │
│   │   │   │   │   ├── meetings/
│   │   │   │   │   │   ├── page.tsx     # All meetings
│   │   │   │   │   │   └── [id]/
│   │   │   │   │   │       ├── page.tsx # Meeting details
│   │   │   │   │   │       └── transcript/
│   │   │   │   │   │           └── page.tsx
│   │   │   │   │   │
│   │   │   │   │   ├── insights/
│   │   │   │   │   │   ├── page.tsx     # All insights
│   │   │   │   │   │   └── [id]/
│   │   │   │   │   │       └── page.tsx
│   │   │   │   │   │
│   │   │   │   │   ├── chat/
│   │   │   │   │   │   ├── page.tsx     # AI Assistant
│   │   │   │   │   │   └── [conversationId]/
│   │   │   │   │   │       └── page.tsx
│   │   │   │   │   │
│   │   │   │   │   ├── analytics/
│   │   │   │   │   │   └── page.tsx     # Global analytics
│   │   │   │   │   │
│   │   │   │   │   └── settings/
│   │   │   │   │       ├── page.tsx
│   │   │   │   │       ├── team/
│   │   │   │   │       │   └── page.tsx
│   │   │   │   │       ├── integrations/
│   │   │   │   │       │   └── page.tsx
│   │   │   │   │       └── api-keys/
│   │   │   │   │           └── page.tsx
│   │   │   │   │
│   │   │   │   └── api/                 # API Routes
│   │   │   │       ├── auth/
│   │   │   │       │   └── [...supabase]/
│   │   │   │       │       └── route.ts
│   │   │   │       │
│   │   │   │       ├── chat/
│   │   │   │       │   ├── route.ts     # AI chat endpoint
│   │   │   │       │   └── stream/
│   │   │   │       │       └── route.ts
│   │   │   │       │
│   │   │   │       ├── projects/
│   │   │   │       │   ├── route.ts
│   │   │   │       │   └── [id]/
│   │   │   │       │       ├── route.ts
│   │   │   │       │       └── assign-meeting/
│   │   │   │       │           └── route.ts
│   │   │   │       │
│   │   │   │       ├── meetings/
│   │   │   │       │   ├── route.ts
│   │   │   │       │   ├── upload/
│   │   │   │       │   │   └── route.ts
│   │   │   │       │   └── [id]/
│   │   │   │       │       ├── route.ts
│   │   │   │       │       ├── vectorize/
│   │   │   │       │       │   └── route.ts
│   │   │   │       │       └── insights/
│   │   │   │       │           └── route.ts
│   │   │   │       │
│   │   │   │       ├── webhooks/
│   │   │   │       │   ├── fireflies/
│   │   │   │       │   │   └── route.ts
│   │   │   │       │   └── supabase/
│   │   │   │       │       └── route.ts
│   │   │   │       │
│   │   │   │       └── cron/
│   │   │   │           ├── sync-meetings/
│   │   │   │           │   └── route.ts
│   │   │   │           └── generate-insights/
│   │   │   │               └── route.ts
│   │   │   │
│   │   │   ├── components/
│   │   │   │   ├── ui/                  # shadcn components (customized)
│   │   │   │   │   ├── button.tsx
│   │   │   │   │   ├── card.tsx
│   │   │   │   │   ├── dialog.tsx
│   │   │   │   │   ├── dropdown-menu.tsx
│   │   │   │   │   ├── input.tsx
│   │   │   │   │   ├── label.tsx
│   │   │   │   │   ├── select.tsx
│   │   │   │   │   ├── separator.tsx
│   │   │   │   │   ├── sheet.tsx
│   │   │   │   │   ├── skeleton.tsx
│   │   │   │   │   ├── table.tsx
│   │   │   │   │   ├── tabs.tsx
│   │   │   │   │   ├── textarea.tsx
│   │   │   │   │   ├── toast.tsx
│   │   │   │   │   └── tooltip.tsx
│   │   │   │   │
│   │   │   │   ├── layout/
│   │   │   │   │   ├── header.tsx
│   │   │   │   │   ├── sidebar.tsx
│   │   │   │   │   ├── footer.tsx
│   │   │   │   │   ├── nav-menu.tsx
│   │   │   │   │   └── mobile-nav.tsx
│   │   │   │   │
│   │   │   │   ├── projects/
│   │   │   │   │   ├── project-card.tsx
│   │   │   │   │   ├── project-list.tsx
│   │   │   │   │   ├── project-grid.tsx
│   │   │   │   │   ├── project-health-indicator.tsx
│   │   │   │   │   ├── project-timeline.tsx
│   │   │   │   │   ├── project-metrics.tsx
│   │   │   │   │   └── project-form.tsx
│   │   │   │   │
│   │   │   │   ├── meetings/
│   │   │   │   │   ├── meeting-card.tsx
│   │   │   │   │   ├── meeting-list.tsx
│   │   │   │   │   ├── meeting-timeline.tsx
│   │   │   │   │   ├── transcript-viewer.tsx
│   │   │   │   │   ├── speaker-timeline.tsx
│   │   │   │   │   └── meeting-upload.tsx
│   │   │   │   │
│   │   │   │   ├── insights/
│   │   │   │   │   ├── insight-card.tsx
│   │   │   │   │   ├── insight-list.tsx
│   │   │   │   │   ├── insight-timeline.tsx
│   │   │   │   │   ├── risk-matrix.tsx
│   │   │   │   │   ├── decision-tree.tsx
│   │   │   │   │   └── action-tracker.tsx
│   │   │   │   │
│   │   │   │   ├── chat/
│   │   │   │   │   ├── chat-interface.tsx
│   │   │   │   │   ├── message-list.tsx
│   │   │   │   │   ├── message-input.tsx
│   │   │   │   │   ├── suggested-prompts.tsx
│   │   │   │   │   ├── conversation-sidebar.tsx
│   │   │   │   │   └── source-citations.tsx
│   │   │   │   │
│   │   │   │   ├── analytics/
│   │   │   │   │   ├── metrics-dashboard.tsx
│   │   │   │   │   ├── trend-chart.tsx
│   │   │   │   │   ├── heatmap.tsx
│   │   │   │   │   ├── sankey-diagram.tsx
│   │   │   │   │   └── kpi-cards.tsx
│   │   │   │   │
│   │   │   │   └── shared/
│   │   │   │       ├── loading-states.tsx
│   │   │   │       ├── error-boundary.tsx
│   │   │   │       ├── empty-state.tsx
│   │   │   │       ├── search-command.tsx
│   │   │   │       ├── theme-toggle.tsx
│   │   │   │       └── notification-center.tsx
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   ├── supabase/
│   │   │   │   │   ├── client.ts
│   │   │   │   │   ├── server.ts
│   │   │   │   │   ├── middleware.ts
│   │   │   │   │   └── types.ts
│   │   │   │   │
│   │   │   │   ├── ai/
│   │   │   │   │   ├── chat.ts
│   │   │   │   │   ├── embeddings.ts
│   │   │   │   │   ├── prompts.ts
│   │   │   │   │   └── streaming.ts
│   │   │   │   │
│   │   │   │   ├── api/
│   │   │   │   │   ├── client.ts
│   │   │   │   │   ├── fetcher.ts
│   │   │   │   │   └── error-handler.ts
│   │   │   │   │
│   │   │   │   └── utils/
│   │   │   │       ├── cn.ts
│   │   │   │       ├── format.ts
│   │   │   │       ├── validation.ts
│   │   │   │       └── constants.ts
│   │   │   │
│   │   │   ├── hooks/
│   │   │   │   ├── use-projects.ts
│   │   │   │   ├── use-meetings.ts
│   │   │   │   ├── use-insights.ts
│   │   │   │   ├── use-chat.ts
│   │   │   │   ├── use-realtime.ts
│   │   │   │   ├── use-auth.ts
│   │   │   │   └── use-toast.ts
│   │   │   │
│   │   │   ├── stores/
│   │   │   │   ├── chat-store.ts
│   │   │   │   ├── project-store.ts
│   │   │   │   └── ui-store.ts
│   │   │   │
│   │   │   ├── styles/
│   │   │   │   ├── globals.css
│   │   │   │   ├── components.css
│   │   │   │   └── premium-theme.css
│   │   │   │
│   │   │   └── types/
│   │   │       ├── database.types.ts
│   │   │       ├── api.types.ts
│   │   │       └── ui.types.ts
│   │   │
│   │   └── tests/
│   │       ├── unit/
│   │       ├── integration/
│   │       └── e2e/
│   │
│   └── workers/                          # Cloudflare Workers
│       ├── fireflies-ingest/
│       │   ├── package.json
│       │   ├── wrangler.toml
│       │   ├── tsconfig.json
│       │   └── src/
│       │       ├── index.ts
│       │       ├── types.ts
│       │       ├── fireflies-client.ts
│       │       ├── supabase-client.ts
│       │       └── webhook-handler.ts
│       │
│       ├── vectorize/
│       │   ├── package.json
│       │   ├── wrangler.toml
│       │   ├── tsconfig.json
│       │   └── src/
│       │       ├── index.ts
│       │       ├── types.ts
│       │       ├── project-assigner.ts
│       │       ├── chunk-processor.ts
│       │       ├── embeddings.ts
│       │       ├── insight-extractor.ts
│       │       └── metadata-enricher.ts
│       │
│       ├── ai-chat/
│       │   ├── package.json
│       │   ├── wrangler.toml
│       │   ├── tsconfig.json
│       │   └── src/
│       │       ├── index.ts
│       │       ├── types.ts
│       │       ├── strategic-advisor.ts
│       │       ├── context-builder.ts
│       │       ├── response-generator.ts
│       │       └── conversation-manager.ts
│       │
│       └── insights/
│           ├── package.json
│           ├── wrangler.toml
│           ├── tsconfig.json
│           └── src/
│               ├── index.ts
│               ├── types.ts
│               ├── pattern-analyzer.ts
│               ├── risk-assessor.ts
│               ├── opportunity-finder.ts
│               └── report-generator.ts
│
├── packages/
│   ├── database/
│   │   ├── package.json
│   │   ├── migrations/
│   │   │   ├── 001_initial_schema.sql
│   │   │   ├── 002_vector_search_functions.sql
│   │   │   ├── 003_storage_triggers.sql
│   │   │   ├── 004_rls_policies.sql
│   │   │   └── 005_indexes_optimization.sql
│   │   ├── seeds/
│   │   │   ├── projects.sql
│   │   │   ├── teams.sql
│   │   │   └── sample_data.sql
│   │   └── types/
│   │       └── generated.ts
│   │
│   ├── shared/
│   │   ├── package.json
│   │   ├── src/
│   │   │   ├── supabase-client.ts
│   │   │   ├── constants.ts
│   │   │   ├── types.ts
│   │   │   └── utils.ts
│   │   └── index.ts
│   │
│   └── ai-context/
│       ├── package.json
│       ├── src/
│       │   ├── project-context.ts
│       │   ├── meeting-context.ts
│       │   ├── insight-patterns.ts
│       │   └── prompts/
│       │       ├── system-prompts.ts
│       │       ├── extraction-prompts.ts
│       │       └── analysis-prompts.ts
│       └── index.ts
│
├── infrastructure/
│   ├── cloudflare/
│   │   ├── kv-namespaces.json
│   │   ├── worker-routes.json
│   │   └── deploy.sh
│   │
│   ├── supabase/
│   │   ├── config.toml
│   │   ├── functions/
│   │   └── storage-policies.sql
│   │
│   └── terraform/
│       ├── main.tf
│       ├── variables.tf
│       └── outputs.tf
│
└── docs/
    ├── architecture/
    │   ├── system-design.md
    │   ├── data-flow.md
    │   └── security.md
    ├── api/
    │   ├── rest-api.md
    │   ├── websocket.md
    │   └── webhooks.md
    └── deployment/
        ├── production.md
        ├── staging.md
        └── local-dev.md
```

## API Routes Documentation

### Authentication Routes

#### POST `/api/auth/login`
- **Purpose**: User authentication
- **Body**: `{ email: string, password: string }`
- **Response**: `{ user: User, session: Session }`

#### POST `/api/auth/register`
- **Purpose**: User registration
- **Body**: `{ email: string, password: string, name: string }`
- **Response**: `{ user: User }`

#### POST `/api/auth/logout`
- **Purpose**: End user session
- **Response**: `{ success: boolean }`

### Project Routes

#### GET `/api/projects`
- **Purpose**: List all projects with pagination
- **Query**: `?page=1&limit=10&status=active&sort=updated_at`
- **Response**: `{ projects: Project[], total: number }`

#### GET `/api/projects/[id]`
- **Purpose**: Get project details with health metrics
- **Response**: `{ project: Project, health: ProjectHealth, recentMeetings: Meeting[] }`

#### POST `/api/projects`
- **Purpose**: Create new project
- **Body**: `Project` object
- **Response**: `{ project: Project }`

#### PATCH `/api/projects/[id]`
- **Purpose**: Update project
- **Body**: Partial `Project` object
- **Response**: `{ project: Project }`

#### POST `/api/projects/[id]/assign-meeting`
- **Purpose**: Manually assign meeting to project
- **Body**: `{ meetingId: string }`
- **Response**: `{ success: boolean, confidence: number }`

### Meeting Routes

#### GET `/api/meetings`
- **Purpose**: List all meetings
- **Query**: `?projectId=uuid&startDate=iso&endDate=iso`
- **Response**: `{ meetings: Meeting[], total: number }`

#### GET `/api/meetings/[id]`
- **Purpose**: Get meeting details with chunks and insights
- **Response**: `{ meeting: Meeting, chunks: MeetingChunk[], insights: MeetingInsight[] }`

#### POST `/api/meetings/upload`
- **Purpose**: Upload meeting transcript
- **Body**: FormData with markdown file
- **Response**: `{ meeting: Meeting, processingJobId: string }`
- **Process**: 
  1. Upload to Supabase Storage bucket "meetings"
  2. Create meeting record
  3. Trigger vectorization

#### POST `/api/meetings/[id]/vectorize`
- **Purpose**: Trigger vectorization for meeting
- **Response**: `{ jobId: string, status: 'processing' }`

#### GET `/api/meetings/[id]/insights`
- **Purpose**: Get insights for specific meeting
- **Response**: `{ insights: MeetingInsight[] }`

### Chat Routes (AI SDK Integration)

#### POST `/api/chat`
- **Purpose**: Non-streaming chat completion
- **Body**: 
```typescript
{
  messages: Message[]
  conversationId: string
  projectId?: string
  model?: 'gpt-4-turbo' | 'claude-3-opus'
}
```
- **Response**: `{ message: string, sources: Source[] }`

#### POST `/api/chat/stream`
- **Purpose**: Streaming chat with AI SDK
- **Body**: Same as `/api/chat`
- **Response**: Server-sent events stream
- **Implementation**: Uses Vercel AI SDK's streaming features

### Webhook Routes

#### POST `/api/webhooks/fireflies`
- **Purpose**: Receive Fireflies transcript completions
- **Headers**: `X-Fireflies-Signature` for verification
- **Body**: Fireflies webhook payload
- **Process**:
  1. Verify signature
  2. Download transcript
  3. Save to Supabase Storage
  4. Create meeting record
  5. Trigger processing pipeline

#### POST `/api/webhooks/supabase`
- **Purpose**: Handle Supabase Storage events
- **Trigger**: New file in "meetings" bucket
- **Process**:
  1. Create meeting record if not exists
  2. Trigger vectorization
  3. Generate insights

### Cron Routes

#### POST `/api/cron/sync-meetings`
- **Purpose**: Sync meetings from Fireflies
- **Schedule**: Every 30 minutes
- **Auth**: Bearer token required

#### POST `/api/cron/generate-insights`
- **Purpose**: Generate insights for unprocessed meetings
- **Schedule**: Every hour
- **Auth**: Bearer token required

## Supabase Storage Structure

```
buckets/
├── meetings/                    # Meeting transcript storage
│   ├── {project_id}/
│   │   ├── {meeting_id}/
│   │   │   ├── transcript.md   # Original markdown
│   │   │   ├── metadata.json   # Meeting metadata
│   │   │   └── attachments/    # Any attachments
│   │   │       └── *.pdf
│
├── exports/                     # Generated reports
│   ├── {project_id}/
│   │   ├── reports/
│   │   │   └── {date}_report.pdf
│   │   └── insights/
│   │       └── {date}_insights.csv
│
└── avatars/                     # User avatars
    └── {user_id}.png
```

## Processing Pipeline

### 1. Meeting Ingestion Flow
```mermaid
Fireflies Meeting → Webhook → Storage Upload → DB Record → Vectorization Trigger
```

### 2. Vectorization Process
```mermaid
Load Project Context → Assign to Project → Chunk Transcript → Generate Embeddings → Extract Insights → Update Health
```

### 3. Chat Interaction Flow
```mermaid
User Query → Load Context → Vector Search → Build Context → Generate Response → Store History → Update Insights
```

## Design System

### Core Design Principles
1. **Minimalist Luxury**: Inspired by high-end fashion (Chanel)
2. **Technical Elegance**: Following Vercel/Next.js aesthetics
3. **Data Clarity**: Supabase-style information architecture
4. **Premium Feel**: Custom animations and micro-interactions

### Color Palette
```css
:root {
  /* Primary - Deep Black & Pure White */
  --primary-black: #000000;
  --primary-white: #FFFFFF;
  
  /* Accent - Subtle Gold */
  --accent-gold: #D4AF37;
  --accent-gold-light: #F4E4BC;
  
  /* Grays - Sophisticated Scale */
  --gray-950: #030712;
  --gray-900: #111827;
  --gray-800: #1F2937;
  --gray-700: #374151;
  --gray-600: #4B5563;
  --gray-500: #6B7280;
  --gray-400: #9CA3AF;
  --gray-300: #D1D5DB;
  --gray-200: #E5E7EB;
  --gray-100: #F3F4F6;
  --gray-50: #F9FAFB;
  
  /* Semantic Colors */
  --success: #10B981;
  --warning: #F59E0B;
  --error: #EF4444;
  --info: #3B82F6;
}
```

### Typography
```css
--font-display: 'Inter Display', sans-serif;  /* Headings */
--font-body: 'Inter', sans-serif;             /* Body text */
--font-mono: 'JetBrains Mono', monospace;     /* Code */
```

### Component Styling
- **Cards**: Subtle shadows with hover lift effect
- **Buttons**: Minimal borders, focus on typography
- **Navigation**: Floating glass-morphism effect
- **Charts**: Monochromatic with accent highlights
- **Tables**: Clean lines, generous spacing
- **Forms**: Large touch targets, clear focus states

## Security & Compliance

### Authentication
- Supabase Auth with Row Level Security (RLS)
- JWT tokens with refresh rotation
- MFA support for enterprise accounts

### Data Security
- All data encrypted at rest
- TLS 1.3 for data in transit
- Audit logs for all data access
- GDPR compliant data handling

### API Security
- Rate limiting per endpoint
- API key rotation
- Webhook signature verification
- CORS configuration per environment

## Performance Requirements

### Frontend
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3.5s
- Lighthouse Score: > 90

### Backend
- API Response Time: < 200ms (p95)
- Vectorization: < 30s per meeting
- Chat Response: < 2s initial response
- Insight Generation: < 10s per meeting

### Scalability
- Support 10,000+ meetings
- 100+ concurrent users
- 1M+ vector embeddings
- Real-time updates via WebSocket

## Deployment Strategy

### Environments
1. **Development**: Local + Supabase local
2. **Staging**: Vercel Preview + Supabase staging
3. **Production**: Vercel + Supabase production + Cloudflare Workers

### CI/CD Pipeline
```yaml
1. Code Push → GitHub
2. GitHub Actions → Run tests
3. Vercel → Deploy preview
4. Cloudflare → Deploy workers
5. Supabase → Run migrations
6. Smoke tests → Verify deployment
```

## Success Metrics

### User Engagement
- Daily Active Users (DAU)
- Average session duration
- Chat interactions per user
- Insights viewed per project

### System Performance
- Processing success rate > 99%
- Insight accuracy > 85%
- User satisfaction score > 4.5/5
- System uptime > 99.9%

### Business Impact
- Time saved per project manager
- Decision velocity improvement
- Risk identification rate
- Project success rate improvement

## Future Enhancements

### Phase 2 (Q2 2024)
- Multi-language support
- Mobile applications (iOS/Android)
- Advanced analytics dashboard
- Custom insight rules engine

### Phase 3 (Q3 2024)
- Third-party integrations (Slack, Teams, Jira)
- Predictive project outcomes
- Automated report generation
- Team collaboration features

### Phase 4 (Q4 2024)
- Enterprise SSO/SAML
- On-premise deployment option
- Industry-specific insight models
- AI-powered project recommendations

---

Last Updated: January 2024
Version: 1.0.0
