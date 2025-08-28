# Quick Start Guide

## 🎯 Project Overview

This RAG Pipeline transforms meeting transcripts into strategic project insights using:
- **Fireflies** for meeting transcription
- **Cloudflare Workers** for processing pipeline
- **Supabase** for vector storage and database
- **OpenAI** for embeddings and AI analysis

## 🚀 Getting Started

### 1. Prerequisites

- Node.js 18+
- Cloudflare account
- Supabase account
- Fireflies API access
- OpenAI API key

### 2. Initial Setup

```bash
# Clone and enter the project
cd rag-pipeline-project

# Run the setup script
chmod +x setup.sh
./setup.sh

# Or manually:
npm install
cp .env.example .env.local
```

### 3. Configure Environment Variables

Edit `.env.local` with your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-key

# Fireflies
FIREFLIES_API_KEY=your-fireflies-key

# Cloudflare
CLOUDFLARE_ACCOUNT_ID=your-account-id
```

### 4. Database Setup

1. Go to your Supabase project SQL editor
2. Run migrations in order:
   - `packages/database/migrations/001_initial_schema.sql`
   - `packages/database/migrations/002_vector_search_functions.sql`

### 5. Deploy Workers

```bash
# Login to Cloudflare
wrangler login

# Deploy all workers
npm run deploy:workers

# Or deploy individually:
cd apps/workers/fireflies-ingest
wrangler deploy

cd ../vectorize
wrangler deploy

cd ../ai-chat
wrangler deploy
```

### 6. Configure Fireflies Webhook

1. Go to Fireflies settings
2. Add webhook URL: `https://fireflies-ingest.your-subdomain.workers.dev/webhook`
3. Select events: "Transcript Completed"

### 7. Start Development

```bash
# Start all services
npm run dev

# Or start individually:
npm run dev --workspace=@rag/web
npm run dev --workspace=@rag/workers
```

## 📁 Project Structure

```
rag-pipeline-project/
├── apps/
│   ├── web/                    # Next.js frontend
│   └── workers/                # Cloudflare Workers
│       ├── fireflies-ingest/   # Syncs transcripts
│       ├── vectorize/          # Creates embeddings
│       ├── ai-chat/           # Chat interface
│       └── insights/          # Insight generation
├── packages/
│   ├── database/              # Supabase schemas
│   ├── shared/                # Shared utilities
│   └── ai-context/            # AI context management
└── docs/                       # Documentation
```

## 🔄 Data Flow

1. **Meeting occurs** → Fireflies records & transcribes
2. **Webhook triggers** → Ingest Worker fetches transcript
3. **Processing begins** → Vectorize Worker:
   - Loads project context
   - Assigns to project
   - Chunks transcript
   - Generates embeddings
   - Extracts insights
4. **User queries** → AI Chat Worker:
   - Retrieves relevant chunks
   - Generates strategic response
   - Updates insights

## 🎯 Key Features

### Intelligent Project Assignment
- Multi-signal matching (title, participants, keywords)
- Confidence scoring
- Human review for low-confidence matches

### Advanced Chunking
- Semantic overlap for context
- Speaker-aware segmentation
- Temporal preservation

### Multi-Dimensional Analysis
- **Semantic**: Core meaning
- **Temporal**: Time patterns
- **Relational**: Dependencies
- **Emotional**: Sentiment

### Strategic Insights
- Decisions tracking
- Risk identification
- Opportunity detection
- Action item extraction
- Cross-project patterns

## 🧪 Testing

```bash
# Run all tests
npm test

# Test vector search
curl -X POST https://ai-chat.your-subdomain.workers.dev/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What were the key decisions from last week?",
    "conversationId": "test-123",
    "projectId": "your-project-id"
  }'
```

## 📊 Monitoring

- **Cloudflare Dashboard**: Worker analytics
- **Supabase Dashboard**: Database metrics
- **Application Logs**: Check worker logs in Cloudflare

## 🐛 Troubleshooting

### Common Issues

1. **Vector search not working**
   - Ensure pgvector extension is enabled
   - Check embedding dimensions match (1536)
   - Verify indexes are created

2. **Workers not deploying**
   - Check wrangler.toml configuration
   - Verify account ID and API tokens
   - Ensure KV namespaces are created

3. **No meeting chunks created**
   - Check OpenAI API key is valid
   - Verify Supabase connection
   - Check worker logs for errors

## 📚 Additional Resources

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Supabase Vector Docs](https://supabase.com/docs/guides/ai/vector-columns)
- [Fireflies API Docs](https://docs.fireflies.ai/api)
- [OpenAI Embeddings](https://platform.openai.com/docs/guides/embeddings)

## 🤝 Support

For issues or questions:
1. Check the [README.md](README.md)
2. Review worker logs
3. Check Supabase logs
4. Open an issue on GitHub

---

Happy building! 🚀
