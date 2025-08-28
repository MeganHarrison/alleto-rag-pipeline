# RAG Pipeline Project - Intelligent Project Management System

## 🚀 Overview

An advanced RAG (Retrieval-Augmented Generation) pipeline that transforms meeting transcripts into strategic project insights using Cloudflare Workers, Supabase, and AI-powered analysis.

## 🏗️ Architecture

### Core Components

1. **Fireflies Ingest Worker** - Syncs meeting transcripts from Fireflies
2. **Vectorize Worker** - Processes transcripts into embeddings with project context
3. **AI Agent Chat Worker** - Strategic PM agent for conversational insights
4. **Insights Generation Component** - Automated insight extraction and categorization

### Tech Stack

- **Frontend**: Next.js 14, Tailwind CSS, TypeScript
- **Backend**: Cloudflare Workers, Supabase
- **AI/ML**: OpenAI Embeddings, Vector Search
- **Database**: Supabase (PostgreSQL with pgvector)
- **External**: Fireflies API

## 📁 Project Structure

```
rag-pipeline-project/
├── apps/
│   ├── web/                    # Next.js frontend
│   └── workers/                # Cloudflare Workers
│       ├── fireflies-ingest/
│       ├── vectorize/
│       ├── ai-chat/
│       └── insights/
├── packages/
│   ├── database/              # Supabase schemas & migrations
│   ├── shared/                # Shared types & utilities
│   └── ai-context/            # AI context management
├── infrastructure/
│   ├── cloudflare/           # Worker configs
│   └── supabase/             # Database setup
└── docs/                      # Documentation
```

## 🚦 Getting Started

### Prerequisites

- Node.js 18+
- Cloudflare Workers account
- Supabase account
- Fireflies API access
- OpenAI API key

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/rag-pipeline-project.git
cd rag-pipeline-project

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your credentials
```

### Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Fireflies
FIREFLIES_API_KEY=your_fireflies_api_key

# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
```

## 🔄 Workflow

### 1. Meeting Ingestion
- Fireflies webhook triggers on new recordings
- Ingest worker fetches and stores transcripts
- Deduplication ensures no duplicate processing

### 2. Intelligent Vectorization
- Load project context BEFORE processing
- Smart project assignment using multiple signals
- Context-aware chunking preserves meaning
- Multi-dimensional embeddings (semantic, temporal, relational)

### 3. Insight Generation
- Automatic categorization (decisions, risks, opportunities, actions)
- Confidence scoring and impact assessment
- Cross-project pattern recognition
- Predictive analysis

### 4. Strategic Chat Interface
- Natural language queries about projects
- Real-time retrieval from vector store
- Context-aware responses with citations
- Strategic recommendations

## 🎯 Key Features

### Smart Project Linking
- Automatic project detection from transcript content
- Multi-signal matching (title, participants, keywords)
- Confidence scoring for assignments
- Human review workflow for low-confidence matches

### Advanced Chunking Strategies
- Semantic overlap for context preservation
- Speaker-aware segmentation
- Timestamp preservation
- Metadata enrichment

### Multi-Dimensional Analysis
- **Semantic**: Core meaning and content
- **Temporal**: Time-based patterns and trends
- **Relational**: Cross-project dependencies
- **Emotional**: Sentiment and team morale

### Predictive Capabilities
- Success probability scoring
- Risk materialization predictions
- Timeline confidence intervals
- Resource optimization suggestions

## 📊 Database Schema

### Core Tables
- `meetings` - Raw meeting data
- `meeting_chunks` - Vectorized chunks
- `projects` - Project master data
- `project_insights` - Extracted insights
- `action_items` - Tracked action items

### Vector Search Functions
- `search_meeting_chunks` - Semantic search
- `match_documents` - Document similarity
- `cross_project_patterns` - Pattern matching

## 🛠️ Development

### Local Development

```bash
# Start Next.js development server
npm run dev

# Start Cloudflare Workers locally
npm run workers:dev

# Run database migrations
npm run db:migrate
```

### Testing

```bash
# Run all tests
npm test

# Test specific worker
npm run test:worker:vectorize

# Integration tests
npm run test:integration
```

### Deployment

```bash
# Deploy all workers
npm run deploy:workers

# Deploy Next.js to Vercel
npm run deploy:web

# Apply database migrations
npm run db:migrate:prod
```

## 📈 Monitoring & Observability

- Worker metrics in Cloudflare Dashboard
- Supabase query performance monitoring
- Custom analytics dashboard for insights
- Error tracking with Sentry

## 🔐 Security

- Row Level Security (RLS) in Supabase
- API key rotation schedule
- Encrypted storage for sensitive data
- Rate limiting on all endpoints

## 🤝 Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Fireflies for meeting transcription
- Cloudflare for edge computing
- Supabase for vector database
- OpenAI for embeddings

## 📞 Support

For support, email support@example.com or join our Slack channel.

---

Built with ❤️ for smarter project management
