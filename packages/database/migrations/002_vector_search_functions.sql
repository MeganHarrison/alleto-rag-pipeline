-- Vector search function for semantic similarity
CREATE OR REPLACE FUNCTION search_meeting_chunks(
  query_embedding vector(1536),
  match_count int DEFAULT 10,
  match_threshold float DEFAULT 0.7,
  project_filter UUID DEFAULT NULL
)
RETURNS TABLE (
  chunk_id UUID,
  meeting_id UUID,
  project_id UUID,
  content TEXT,
  chunk_type VARCHAR,
  similarity float,
  metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    mc.id AS chunk_id,
    mc.meeting_id,
    mc.project_id,
    mc.content,
    mc.chunk_type,
    1 - (mc.embedding <=> query_embedding) AS similarity,
    mc.metadata
  FROM meeting_chunks mc
  WHERE 
    (project_filter IS NULL OR mc.project_id = project_filter)
    AND mc.embedding IS NOT NULL
    AND 1 - (mc.embedding <=> query_embedding) > match_threshold
  ORDER BY mc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Cross-project pattern matching function
CREATE OR REPLACE FUNCTION find_similar_patterns(
  reference_chunk_id UUID,
  match_count int DEFAULT 5,
  exclude_same_project boolean DEFAULT false
)
RETURNS TABLE (
  chunk_id UUID,
  project_id UUID,
  project_name VARCHAR,
  content TEXT,
  similarity float,
  insight_type VARCHAR
)
LANGUAGE plpgsql
AS $$
DECLARE
  ref_embedding vector(1536);
  ref_project_id UUID;
BEGIN
  -- Get reference chunk embedding and project
  SELECT embedding, project_id INTO ref_embedding, ref_project_id
  FROM meeting_chunks
  WHERE id = reference_chunk_id;
  
  RETURN QUERY
  SELECT 
    mc.id AS chunk_id,
    mc.project_id,
    p.name AS project_name,
    mc.content,
    1 - (mc.embedding <=> ref_embedding) AS similarity,
    mc.chunk_type AS insight_type
  FROM meeting_chunks mc
  JOIN projects p ON p.id = mc.project_id
  WHERE 
    mc.id != reference_chunk_id
    AND (NOT exclude_same_project OR mc.project_id != ref_project_id)
    AND mc.embedding IS NOT NULL
  ORDER BY mc.embedding <=> ref_embedding
  LIMIT match_count;
END;
$$;

-- Temporal pattern search function
CREATE OR REPLACE FUNCTION find_temporal_patterns(
  time_range_start TIMESTAMPTZ,
  time_range_end TIMESTAMPTZ,
  pattern_type VARCHAR DEFAULT NULL
)
RETURNS TABLE (
  pattern_date DATE,
  pattern_type VARCHAR,
  occurrence_count INT,
  projects_affected UUID[],
  common_themes TEXT[]
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH temporal_data AS (
    SELECT 
      DATE(m.date) as meeting_date,
      mc.chunk_type,
      mc.project_id,
      mc.content
    FROM meeting_chunks mc
    JOIN meetings m ON m.id = mc.meeting_id
    WHERE 
      m.date BETWEEN time_range_start AND time_range_end
      AND (pattern_type IS NULL OR mc.chunk_type = pattern_type)
  ),
  aggregated AS (
    SELECT 
      meeting_date,
      chunk_type,
      COUNT(*) as count,
      array_agg(DISTINCT project_id) as projects,
      array_agg(DISTINCT substring(content from 1 for 100)) as themes
    FROM temporal_data
    GROUP BY meeting_date, chunk_type
    HAVING COUNT(*) > 1
  )
  SELECT 
    meeting_date AS pattern_date,
    chunk_type AS pattern_type,
    count::INT AS occurrence_count,
    projects AS projects_affected,
    themes[1:5] AS common_themes -- Limit to first 5 themes
  FROM aggregated
  ORDER BY count DESC;
END;
$$;

-- Project health calculation function
CREATE OR REPLACE FUNCTION calculate_project_health_score(
  p_project_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  health_score INTEGER := 70; -- Base score
  recent_meetings INTEGER;
  open_actions INTEGER;
  overdue_actions INTEGER;
  recent_risks INTEGER;
  recent_decisions INTEGER;
  momentum_factor DECIMAL;
BEGIN
  -- Count recent meetings (last 30 days)
  SELECT COUNT(*) INTO recent_meetings
  FROM meetings
  WHERE project_id = p_project_id
    AND date > NOW() - INTERVAL '30 days';
  
  -- Adjust for meeting frequency
  IF recent_meetings >= 4 THEN
    health_score := health_score + 10;
  ELSIF recent_meetings >= 2 THEN
    health_score := health_score + 5;
  ELSIF recent_meetings = 0 THEN
    health_score := health_score - 20;
  END IF;
  
  -- Count open and overdue actions
  SELECT 
    COUNT(*) FILTER (WHERE status != 'done'),
    COUNT(*) FILTER (WHERE status != 'done' AND due_date < CURRENT_DATE)
  INTO open_actions, overdue_actions
  FROM action_items
  WHERE project_id = p_project_id;
  
  -- Penalize for overdue actions
  health_score := health_score - (overdue_actions * 5);
  
  -- Count recent risks and decisions
  SELECT 
    COUNT(*) FILTER (WHERE type = 'risk' AND status != 'resolved'),
    COUNT(*) FILTER (WHERE type = 'decision')
  INTO recent_risks, recent_decisions
  FROM project_insights
  WHERE project_id = p_project_id
    AND extracted_at > NOW() - INTERVAL '30 days';
  
  -- Adjust for risks and decisions
  health_score := health_score - (recent_risks * 3);
  health_score := health_score + (recent_decisions * 2);
  
  -- Calculate momentum factor
  WITH meeting_velocity AS (
    SELECT 
      COUNT(*) FILTER (WHERE date > NOW() - INTERVAL '7 days') as last_week,
      COUNT(*) FILTER (WHERE date BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days') as prev_week
    FROM meetings
    WHERE project_id = p_project_id
  )
  SELECT 
    CASE 
      WHEN prev_week = 0 THEN 1
      ELSE last_week::DECIMAL / prev_week
    END INTO momentum_factor
  FROM meeting_velocity;
  
  -- Apply momentum adjustment
  IF momentum_factor > 1.5 THEN
    health_score := health_score + 10;
  ELSIF momentum_factor < 0.5 THEN
    health_score := health_score - 10;
  END IF;
  
  -- Ensure score is within bounds
  RETURN GREATEST(0, LEAST(100, health_score));
END;
$$;

-- Insight aggregation function
CREATE OR REPLACE FUNCTION aggregate_project_insights(
  p_project_id UUID,
  time_window INTERVAL DEFAULT '30 days'
)
RETURNS TABLE (
  insight_type VARCHAR,
  total_count BIGINT,
  resolved_count BIGINT,
  avg_confidence DECIMAL,
  high_impact_count BIGINT,
  common_themes TEXT[]
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pi.type AS insight_type,
    COUNT(*) AS total_count,
    COUNT(*) FILTER (WHERE pi.status = 'resolved') AS resolved_count,
    AVG(pi.confidence)::DECIMAL(3,2) AS avg_confidence,
    COUNT(*) FILTER (WHERE pi.impact IN ('high', 'critical')) AS high_impact_count,
    array_agg(DISTINCT substring(pi.title from 1 for 50) ORDER BY pi.confidence DESC)[1:5] AS common_themes
  FROM project_insights pi
  WHERE 
    pi.project_id = p_project_id
    AND pi.extracted_at > NOW() - time_window
  GROUP BY pi.type
  ORDER BY total_count DESC;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION search_meeting_chunks TO authenticated;
GRANT EXECUTE ON FUNCTION find_similar_patterns TO authenticated;
GRANT EXECUTE ON FUNCTION find_temporal_patterns TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_project_health_score TO authenticated;
GRANT EXECUTE ON FUNCTION aggregate_project_insights TO authenticated;