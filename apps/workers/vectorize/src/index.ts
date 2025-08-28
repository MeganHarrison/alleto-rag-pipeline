import { Env, Meeting, Project, Chunk, ProjectContext } from './types';
import { createSupabaseClient } from '../../shared/supabase-client';
import { ProjectAssigner } from './project-assigner';
import { ChunkProcessor } from './chunk-processor';
import { InsightExtractor } from './insight-extractor';

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    
    if (url.pathname === '/process' && request.method === 'POST') {
      const { meetingId } = await request.json();
      
      if (!meetingId) {
        return new Response('Meeting ID required', { status: 400 });
      }
      
      // Process asynchronously
      ctx.waitUntil(this.processMeeting(env, meetingId));
      
      return new Response('Processing initiated', { status: 202 });
    }
    
    if (url.pathname === '/reprocess-all' && request.method === 'POST') {
      ctx.waitUntil(this.reprocessAllMeetings(env));
      return new Response('Reprocessing all meetings', { status: 202 });
    }
    
    return new Response('Vectorize Worker', { status: 200 });
  },

  async processMeeting(env: Env, meetingId: string): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    try {
      // Step 1: Load project context FIRST
      const projectContext = await this.loadProjectContext(env);
      console.log(`Loaded context for ${projectContext.projects.length} projects`);
      
      // Step 2: Fetch meeting data
      const { data: meeting, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', meetingId)
        .single();
      
      if (error || !meeting) {
        console.error('Meeting not found:', meetingId);
        return;
      }
      
      // Step 3: Intelligent project assignment
      const projectAssigner = new ProjectAssigner(projectContext);
      const projectAssignment = await projectAssigner.assignProject(meeting);
      
      console.log(`Assigned to project ${projectAssignment.projectId} with confidence ${projectAssignment.confidence}`);
      
      // Update meeting with project assignment
      await supabase
        .from('meetings')
        .update({ 
          project_id: projectAssignment.projectId,
          assignment_confidence: projectAssignment.confidence,
          assignment_signals: projectAssignment.signals
        })
        .eq('id', meetingId);
      
      // Step 4: Smart chunking with context awareness
      const chunkProcessor = new ChunkProcessor(env);
      const chunks = await chunkProcessor.processTranscript(
        meeting,
        projectAssignment,
        projectContext
      );
      
      console.log(`Created ${chunks.length} chunks`);
      
      // Step 5: Generate embeddings and insights for each chunk
      for (const chunk of chunks) {
        // Generate multi-dimensional embeddings
        const embeddings = await this.generateEmbeddings(env, chunk);
        
        // Extract insights
        const insightExtractor = new InsightExtractor(projectContext);
        const insights = await insightExtractor.extractInsights(chunk, projectAssignment);
        
        // Store chunk with embeddings and insights
        await supabase
          .from('meeting_chunks')
          .insert({
            meeting_id: meetingId,
            project_id: projectAssignment.projectId,
            content: chunk.text,
            chunk_type: chunk.type,
            chunk_index: chunk.index,
            start_timestamp: chunk.startTime,
            end_timestamp: chunk.endTime,
            speaker_info: chunk.speakers,
            embedding: embeddings.semantic,
            temporal_embedding: embeddings.temporal,
            relational_embedding: embeddings.relational,
            metadata: {
              ...chunk.metadata,
              insights: insights,
              project_context: projectAssignment.context
            }
          });
      }
      
      // Step 6: Generate meeting-level insights
      await this.generateMeetingInsights(env, meetingId, projectAssignment, chunks);
      
      // Step 7: Update project health metrics
      await this.updateProjectHealth(env, projectAssignment.projectId);
      
      console.log(`Successfully processed meeting ${meetingId}`);
      
    } catch (error) {
      console.error('Error processing meeting:', error);
      
      // Mark meeting as failed
      await supabase
        .from('meetings')
        .update({ 
          processing_status: 'failed',
          processing_error: error.message
        })
        .eq('id', meetingId);
    }
  },

  async loadProjectContext(env: Env): Promise<ProjectContext> {
    const supabase = createSupabaseClient(env);
    
    // Load all active projects
    const { data: projects } = await supabase
      .from('projects')
      .select('*')
      .in('status', ['planning', 'active', 'blocked']);
    
    // Load team members
    const { data: teams } = await supabase
      .from('teams')
      .select('*, team_members(*)');
    
    // Load recent decisions and patterns
    const { data: recentInsights } = await supabase
      .from('project_insights')
      .select('*')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false });
    
    // Load company goals and initiatives
    const { data: companyContext } = await supabase
      .from('company_context')
      .select('*')
      .single();
    
    return {
      projects: projects || [],
      teams: teams || [],
      recentInsights: recentInsights || [],
      companyGoals: companyContext?.goals || [],
      strategicInitiatives: companyContext?.initiatives || [],
      historicalPatterns: await this.loadHistoricalPatterns(env)
    };
  },

  async loadHistoricalPatterns(env: Env): Promise<any> {
    // Load successful project patterns, failure indicators, etc.
    const patterns = await env.KV_NAMESPACE.get('historical_patterns', 'json');
    return patterns || {
      successPatterns: [],
      failureIndicators: [],
      teamDynamics: [],
      riskMitigations: []
    };
  },

  async generateEmbeddings(env: Env, chunk: Chunk): Promise<any> {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-3-large',
        input: chunk.text,
        dimensions: 1536
      }),
    });
    
    const data = await response.json();
    const semanticEmbedding = data.data[0].embedding;
    
    // Generate specialized embeddings
    const temporalEmbedding = await this.generateTemporalEmbedding(chunk);
    const relationalEmbedding = await this.generateRelationalEmbedding(chunk);
    
    return {
      semantic: semanticEmbedding,
      temporal: temporalEmbedding,
      relational: relationalEmbedding
    };
  },

  async generateTemporalEmbedding(chunk: Chunk): Promise<number[]> {
    // Create embedding that captures temporal aspects
    // This could include: time of day, day of week, project phase, urgency indicators
    const embedding = new Array(256).fill(0);
    
    // Encode temporal features
    const date = new Date(chunk.metadata.date);
    embedding[0] = date.getHours() / 24; // Time of day
    embedding[1] = date.getDay() / 7; // Day of week
    embedding[2] = date.getDate() / 31; // Day of month
    
    // Urgency indicators
    const urgencyKeywords = ['urgent', 'asap', 'immediately', 'critical', 'deadline'];
    const urgencyScore = urgencyKeywords.filter(k => 
      chunk.text.toLowerCase().includes(k)
    ).length / urgencyKeywords.length;
    embedding[3] = urgencyScore;
    
    return embedding;
  },

  async generateRelationalEmbedding(chunk: Chunk): Promise<number[]> {
    // Create embedding that captures relationships and dependencies
    const embedding = new Array(256).fill(0);
    
    // Encode relational features
    // This is simplified - in production, use more sophisticated encoding
    const hasDecision = chunk.text.toLowerCase().includes('decision') ? 1 : 0;
    const hasRisk = chunk.text.toLowerCase().includes('risk') ? 1 : 0;
    const hasOpportunity = chunk.text.toLowerCase().includes('opportunity') ? 1 : 0;
    
    embedding[0] = hasDecision;
    embedding[1] = hasRisk;
    embedding[2] = hasOpportunity;
    
    return embedding;
  },

  async generateMeetingInsights(
    env: Env,
    meetingId: string,
    projectAssignment: any,
    chunks: Chunk[]
  ): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    // Aggregate insights from chunks
    const insights = {
      decisions: chunks.filter(c => c.metadata.insights?.type === 'decision'),
      risks: chunks.filter(c => c.metadata.insights?.type === 'risk'),
      opportunities: chunks.filter(c => c.metadata.insights?.type === 'opportunity'),
      actionItems: chunks.filter(c => c.metadata.insights?.type === 'action'),
    };
    
    // Store aggregated insights
    await supabase
      .from('meeting_insights')
      .insert({
        meeting_id: meetingId,
        project_id: projectAssignment.projectId,
        summary: this.generateInsightSummary(insights),
        decisions: insights.decisions.map(d => d.metadata.insights),
        risks: insights.risks.map(r => r.metadata.insights),
        opportunities: insights.opportunities.map(o => o.metadata.insights),
        action_items: insights.actionItems.map(a => a.metadata.insights),
        sentiment_score: this.calculateSentiment(chunks),
        engagement_score: this.calculateEngagement(chunks),
        created_at: new Date().toISOString()
      });
  },

  generateInsightSummary(insights: any): string {
    return `Meeting yielded ${insights.decisions.length} decisions, ` +
           `identified ${insights.risks.length} risks, ` +
           `${insights.opportunities.length} opportunities, and ` +
           `${insights.actionItems.length} action items.`;
  },

  calculateSentiment(chunks: Chunk[]): number {
    // Simplified sentiment calculation
    const positiveWords = ['good', 'great', 'excellent', 'progress', 'success'];
    const negativeWords = ['problem', 'issue', 'concern', 'risk', 'delay'];
    
    let score = 0;
    chunks.forEach(chunk => {
      const text = chunk.text.toLowerCase();
      positiveWords.forEach(word => {
        if (text.includes(word)) score += 1;
      });
      negativeWords.forEach(word => {
        if (text.includes(word)) score -= 1;
      });
    });
    
    return Math.max(-10, Math.min(10, score));
  },

  calculateEngagement(chunks: Chunk[]): number {
    // Calculate based on participation distribution
    const speakers = new Set(chunks.map(c => c.speakers).flat());
    const totalChunks = chunks.length;
    const speakerDistribution = speakers.size / Math.max(totalChunks / 10, 1);
    
    return Math.min(1, speakerDistribution);
  },

  async updateProjectHealth(env: Env, projectId: string): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    // Recalculate project health based on all meetings
    const { data: meetings } = await supabase
      .from('meeting_insights')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (!meetings || meetings.length === 0) return;
    
    // Calculate health metrics
    const healthScore = this.calculateProjectHealth(meetings);
    const momentum = this.calculateMomentum(meetings);
    const riskLevel = this.calculateRiskLevel(meetings);
    
    // Update project health
    await supabase
      .from('project_health')
      .upsert({
        project_id: projectId,
        health_score: healthScore,
        momentum: momentum,
        risk_level: riskLevel,
        last_updated: new Date().toISOString()
      });
  },

  calculateProjectHealth(meetings: any[]): number {
    // Weighted calculation based on recent meetings
    let score = 70; // Base score
    
    meetings.forEach((meeting, index) => {
      const weight = 1 / (index + 1); // More recent meetings have higher weight
      
      // Positive indicators
      if (meeting.decisions.length > 0) score += 5 * weight;
      if (meeting.sentiment_score > 0) score += meeting.sentiment_score * weight;
      
      // Negative indicators
      if (meeting.risks.length > meeting.opportunities.length) score -= 5 * weight;
      if (meeting.sentiment_score < 0) score += meeting.sentiment_score * weight;
    });
    
    return Math.max(0, Math.min(100, score));
  },

  calculateMomentum(meetings: any[]): string {
    if (meetings.length < 3) return 'steady';
    
    const recentAvg = meetings.slice(0, 3).reduce((acc, m) => 
      acc + m.decisions.length, 0) / 3;
    const olderAvg = meetings.slice(3, 6).reduce((acc, m) => 
      acc + m.decisions.length, 0) / Math.min(3, meetings.length - 3);
    
    if (recentAvg > olderAvg * 1.2) return 'accelerating';
    if (recentAvg < olderAvg * 0.8) return 'slowing';
    return 'steady';
  },

  calculateRiskLevel(meetings: any[]): string {
    const totalRisks = meetings.reduce((acc, m) => acc + m.risks.length, 0);
    const avgRisks = totalRisks / meetings.length;
    
    if (avgRisks > 3) return 'high';
    if (avgRisks > 1) return 'medium';
    return 'low';
  },

  async reprocessAllMeetings(env: Env): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    const { data: meetings } = await supabase
      .from('meetings')
      .select('id')
      .order('created_at', { ascending: false });
    
    if (!meetings) return;
    
    for (const meeting of meetings) {
      await this.processMeeting(env, meeting.id);
      // Add delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
};
