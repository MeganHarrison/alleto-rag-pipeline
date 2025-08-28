-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Projects table (master data for all projects)
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'blocked', 'complete', 'cancelled')),
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  
  -- Key identifiers for matching
  aliases TEXT[] DEFAULT '{}',
  keywords TEXT[] DEFAULT '{}',
  team_members TEXT[] DEFAULT '{}',
  stakeholders TEXT[] DEFAULT '{}',
  
  -- Current state
  current_phase VARCHAR(100),
  start_date DATE,
  end_date DATE,
  budget DECIMAL(12, 2),
  budget_used DECIMAL(12, 2) DEFAULT 0,
  completion_percentage INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID,
  
  -- Search optimization
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) STORED
);

-- Meetings table (raw meeting data from Fireflies)
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id VARCHAR(255) UNIQUE, -- Fireflies transcript ID
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  
  -- Basic info
  title VARCHAR(500) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER,
  participants TEXT[] DEFAULT '{}',
  
  -- Transcript data
  transcript_text TEXT,
  transcript_sentences JSONB, -- Array of {text, speaker, startTime, endTime}
  summary TEXT,
  action_items TEXT[],
  questions TEXT[],
  
  -- Metrics
  metrics JSONB, -- Talk time, sentiment, etc.
  
  -- Assignment metadata
  assignment_confidence DECIMAL(3, 2), -- 0.00 to 1.00
  assignment_signals JSONB,
  
  -- Processing status
  processing_status VARCHAR(20) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  processing_error TEXT,
  
  -- Source info
  source VARCHAR(50) DEFAULT 'fireflies',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Meeting chunks table (vectorized segments)
CREATE TABLE meeting_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  
  -- Content
  content TEXT NOT NULL,
  chunk_type VARCHAR(50), -- 'decision', 'risk', 'action', 'discussion', etc.
  chunk_index INTEGER NOT NULL,
  
  -- Timestamps
  start_timestamp INTEGER, -- seconds from meeting start
  end_timestamp INTEGER,
  
  -- Speaker info
  speaker_info JSONB, -- {primary_speaker, participants, talk_time_distribution}
  
  -- Embeddings (multi-dimensional)
  embedding vector(1536), -- Semantic embedding
  temporal_embedding vector(256), -- Time-based patterns
  relational_embedding vector(256), -- Relationship/dependency patterns
  
  -- Metadata and insights
  metadata JSONB, -- Flexible storage for chunk-specific data
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Indexes for vector search
  CONSTRAINT chunk_index_unique UNIQUE (meeting_id, chunk_index)
);

-- Project insights table (extracted insights)
CREATE TABLE project_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE,
  
  -- Insight details
  type VARCHAR(50) NOT NULL CHECK (type IN ('decision', 'risk', 'opportunity', 'action', 'milestone', 'blocker')),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  
  -- Scoring
  confidence DECIMAL(3, 2) DEFAULT 0.5, -- 0.00 to 1.00
  impact VARCHAR(20) DEFAULT 'medium' CHECK (impact IN ('critical', 'high', 'medium', 'low')),
  urgency VARCHAR(20) DEFAULT 'medium' CHECK (urgency IN ('immediate', 'high', 'medium', 'low')),
  
  -- Status tracking
  status VARCHAR(50) DEFAULT 'identified' CHECK (status IN ('identified', 'acknowledged', 'in_progress', 'resolved', 'dismissed')),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  
  -- Source tracking
  source_chunks UUID[], -- References to meeting_chunks
  extracted_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Metadata
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Action items table (tracked tasks)
CREATE TABLE action_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE,
  insight_id UUID REFERENCES project_insights(id) ON DELETE SET NULL,
  
  -- Task details
  title VARCHAR(500) NOT NULL,
  description TEXT,
  assignee VARCHAR(255),
  assignee_email VARCHAR(255),
  
  -- Scheduling
  due_date DATE,
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  estimated_hours DECIMAL(5, 2),
  
  -- Status
  status VARCHAR(50) DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'blocked', 'done', 'cancelled')),
  blockers TEXT[],
  dependencies UUID[], -- Other action_items that must be completed first
  
  -- Completion tracking
  completed_at TIMESTAMPTZ,
  completion_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project health table (aggregated metrics)
CREATE TABLE project_health (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE UNIQUE,
  
  -- Health metrics
  health_score INTEGER DEFAULT 70 CHECK (health_score >= 0 AND health_score <= 100),
  momentum VARCHAR(20) DEFAULT 'steady' CHECK (momentum IN ('accelerating', 'steady', 'slowing', 'stalled')),
  risk_level VARCHAR(20) DEFAULT 'medium' CHECK (risk_level IN ('critical', 'high', 'medium', 'low')),
  
  -- Activity metrics
  last_activity TIMESTAMPTZ,
  meeting_count INTEGER DEFAULT 0,
  decision_count INTEGER DEFAULT 0,
  open_action_items INTEGER DEFAULT 0,
  
  -- Trend data
  health_trend JSONB, -- Array of {date, score} for graphing
  sentiment_trend JSONB, -- Array of {date, score}
  
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- Meeting insights table (aggregated per meeting)
CREATE TABLE meeting_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE UNIQUE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  
  -- Aggregated insights
  summary TEXT,
  decisions JSONB DEFAULT '[]',
  risks JSONB DEFAULT '[]',
  opportunities JSONB DEFAULT '[]',
  action_items JSONB DEFAULT '[]',
  
  -- Scores
  sentiment_score DECIMAL(3, 2), -- -1.00 to 1.00
  engagement_score DECIMAL(3, 2), -- 0.00 to 1.00
  productivity_score DECIMAL(3, 2), -- 0.00 to 1.00
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Company context table (organization-wide settings)
CREATE TABLE company_context (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Goals and initiatives
  goals JSONB DEFAULT '[]',
  strategic_initiatives JSONB DEFAULT '[]',
  okrs JSONB DEFAULT '[]',
  
  -- Constraints and policies
  resource_constraints JSONB DEFAULT '[]',
  policies JSONB DEFAULT '[]',
  
  -- Team structure
  org_structure JSONB,
  
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams table
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  expertise_areas TEXT[] DEFAULT '{}',
  current_capacity DECIMAL(3, 2) DEFAULT 1.0, -- 0.00 to 1.00
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Team members table
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE,
  role VARCHAR(100),
  skills TEXT[] DEFAULT '{}',
  availability DECIMAL(3, 2) DEFAULT 1.0, -- 0.00 to 1.00
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_meetings_project_id ON meetings(project_id);
CREATE INDEX idx_meetings_date ON meetings(date DESC);
CREATE INDEX idx_meetings_processing_status ON meetings(processing_status);
CREATE INDEX idx_meeting_chunks_meeting_id ON meeting_chunks(meeting_id);
CREATE INDEX idx_meeting_chunks_project_id ON meeting_chunks(project_id);
CREATE INDEX idx_project_insights_project_id ON project_insights(project_id);
CREATE INDEX idx_project_insights_type ON project_insights(type);
CREATE INDEX idx_project_insights_status ON project_insights(status);
CREATE INDEX idx_action_items_project_id ON action_items(project_id);
CREATE INDEX idx_action_items_status ON action_items(status);
CREATE INDEX idx_action_items_assignee ON action_items(assignee);

-- Full-text search indexes
CREATE INDEX idx_projects_search ON projects USING GIN(search_vector);
CREATE INDEX idx_meetings_title ON meetings USING GIN(to_tsvector('english', title));
CREATE INDEX idx_meeting_chunks_content ON meeting_chunks USING GIN(to_tsvector('english', content));

-- Vector similarity indexes (for semantic search)
CREATE INDEX idx_meeting_chunks_embedding ON meeting_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX idx_meeting_chunks_temporal ON meeting_chunks USING ivfflat (temporal_embedding vector_cosine_ops) WITH (lists = 50);
CREATE INDEX idx_meeting_chunks_relational ON meeting_chunks USING ivfflat (relational_embedding vector_cosine_ops) WITH (lists = 50);

-- Create update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_insights_updated_at BEFORE UPDATE ON project_insights
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_action_items_updated_at BEFORE UPDATE ON action_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();