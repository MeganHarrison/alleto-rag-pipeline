import { Env, ChatRequest, ChatResponse, ConversationContext } from './types';
import { createSupabaseClient } from '../../shared/supabase-client';
import { StrategicAdvisor } from './strategic-advisor';
import { generateEmbedding } from './embeddings';

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    
    if (url.pathname === '/chat' && request.method === 'POST') {
      try {
        const chatRequest: ChatRequest = await request.json();
        const response = await this.handleChat(env, chatRequest);
        
        return new Response(JSON.stringify(response), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        });
      } catch (error) {
        console.error('Chat error:', error);
        return new Response(
          JSON.stringify({ error: 'Internal server error' }),
          {
            status: 500,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
            },
          }
        );
      }
    }
    
    if (url.pathname === '/stream' && request.method === 'POST') {
      // Handle streaming responses for real-time chat
      return this.handleStreamingChat(request, env, corsHeaders);
    }
    
    return new Response('AI Chat Worker', { 
      status: 200,
      headers: corsHeaders 
    });
  },

  async handleChat(env: Env, request: ChatRequest): Promise<ChatResponse> {
    const supabase = createSupabaseClient(env);
    
    // Load conversation context
    const context = await this.loadConversationContext(
      env,
      request.conversationId,
      request.projectId
    );
    
    // Generate embedding for the user's query
    const queryEmbedding = await generateEmbedding(env, request.message);
    
    // Retrieve relevant context from vector store
    const { data: relevantChunks } = await supabase
      .rpc('search_meeting_chunks', {
        query_embedding: queryEmbedding,
        match_count: 10,
        match_threshold: 0.7,
        project_filter: request.projectId || null
      });
    
    // Build context from retrieved chunks
    const retrievalContext = this.buildRetrievalContext(relevantChunks);
    
    // Initialize strategic advisor
    const advisor = new StrategicAdvisor(env, context);
    
    // Classify intent and generate appropriate response
    const intent = await advisor.classifyIntent(request.message);
    
    let response: string;
    let metadata: any = {};
    
    switch (intent.type) {
      case 'PROJECT_STATUS':
        response = await advisor.generateProjectStatus(
          intent.projectId || request.projectId,
          retrievalContext
        );
        metadata.type = 'status_report';
        break;
        
      case 'STRATEGIC_ADVICE':
        response = await advisor.generateStrategicAdvice(
          request.message,
          retrievalContext,
          context
        );
        metadata.type = 'strategic_advice';
        break;
        
      case 'RISK_ANALYSIS':
        response = await advisor.analyzeRisks(
          intent.projectId || request.projectId,
          retrievalContext
        );
        metadata.type = 'risk_analysis';
        break;
        
      case 'ACTION_ITEMS':
        response = await advisor.summarizeActionItems(
          intent.projectId || request.projectId,
          retrievalContext
        );
        metadata.type = 'action_summary';
        break;
        
      case 'CROSS_PROJECT':
        response = await advisor.analyzeCrossProjectPatterns(
          retrievalContext,
          context
        );
        metadata.type = 'cross_project_analysis';
        break;
        
      default:
        response = await advisor.generateGeneralResponse(
          request.message,
          retrievalContext,
          context
        );
        metadata.type = 'general';
    }
    
    // Store conversation history
    await this.storeConversationTurn(
      env,
      request.conversationId,
      request.message,
      response,
      metadata
    );
    
    // Extract any new insights from the conversation
    if (metadata.insights) {
      await this.storeExtractedInsights(env, metadata.insights);
    }
    
    return {
      message: response,
      conversationId: request.conversationId,
      metadata: {
        ...metadata,
        sources: relevantChunks?.map(chunk => ({
          meetingId: chunk.meeting_id,
          content: chunk.content.substring(0, 100) + '...',
          similarity: chunk.similarity
        })),
        intent: intent.type,
        confidence: intent.confidence
      }
    };
  },

  async loadConversationContext(
    env: Env,
    conversationId: string,
    projectId?: string
  ): Promise<ConversationContext> {
    const supabase = createSupabaseClient(env);
    
    // Load conversation history
    const { data: history } = await supabase
      .from('conversation_history')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(10);
    
    // Load project context if specified
    let projectContext = null;
    if (projectId) {
      const { data: project } = await supabase
        .from('projects')
        .select(`
          *,
          project_health(*),
          project_insights(*)
        `)
        .eq('id', projectId)
        .single();
      
      projectContext = project;
    }
    
    // Load user preferences and context
    const userContext = await this.loadUserContext(env, conversationId);
    
    // Load recent insights across all projects
    const { data: recentInsights } = await supabase
      .from('project_insights')
      .select('*')
      .order('extracted_at', { ascending: false })
      .limit(20);
    
    return {
      conversationId,
      history: history || [],
      projectContext,
      userContext,
      recentInsights: recentInsights || [],
      timestamp: new Date().toISOString()
    };
  },

  buildRetrievalContext(chunks: any[]): string {
    if (!chunks || chunks.length === 0) {
      return 'No relevant context found.';
    }
    
    // Group chunks by meeting and format
    const groupedByMeeting = chunks.reduce((acc, chunk) => {
      if (!acc[chunk.meeting_id]) {
        acc[chunk.meeting_id] = [];
      }
      acc[chunk.meeting_id].push(chunk);
      return acc;
    }, {});
    
    let context = 'Relevant context from meetings:\n\n';
    
    for (const [meetingId, meetingChunks] of Object.entries(groupedByMeeting)) {
      context += `Meeting: ${meetingId}\n`;
      context += '---\n';
      
      (meetingChunks as any[]).forEach(chunk => {
        context += `[${chunk.chunk_type || 'general'}] ${chunk.content}\n`;
        if (chunk.metadata?.insights) {
          context += `Insights: ${JSON.stringify(chunk.metadata.insights)}\n`;
        }
        context += '\n';
      });
      
      context += '\n';
    }
    
    return context;
  },

  async handleStreamingChat(
    request: Request,
    env: Env,
    corsHeaders: any
  ): Promise<Response> {
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();
    
    // Handle the streaming in the background
    const chatRequest: ChatRequest = await request.json();
    
    // Start processing asynchronously
    (async () => {
      try {
        // Send initial acknowledgment
        await writer.write(
          encoder.encode(`data: {"type": "start", "message": "Processing your request..."}\n\n`)
        );
        
        // Process the chat request
        const response = await this.handleChat(env, chatRequest);
        
        // Stream the response in chunks
        const chunks = response.message.split('. ');
        for (const chunk of chunks) {
          await writer.write(
            encoder.encode(`data: {"type": "chunk", "content": "${chunk}. "}\n\n`)
          );
          // Small delay for streaming effect
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // Send completion signal
        await writer.write(
          encoder.encode(`data: {"type": "done", "metadata": ${JSON.stringify(response.metadata)}}\n\n`)
        );
      } catch (error) {
        await writer.write(
          encoder.encode(`data: {"type": "error", "message": "${error.message}"}\n\n`)
        );
      } finally {
        await writer.close();
      }
    })();
    
    return new Response(readable, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  },

  async storeConversationTurn(
    env: Env,
    conversationId: string,
    userMessage: string,
    assistantMessage: string,
    metadata: any
  ): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    await supabase
      .from('conversation_history')
      .insert([
        {
          conversation_id: conversationId,
          role: 'user',
          content: userMessage,
          metadata: { timestamp: new Date().toISOString() }
        },
        {
          conversation_id: conversationId,
          role: 'assistant',
          content: assistantMessage,
          metadata: {
            ...metadata,
            timestamp: new Date().toISOString()
          }
        }
      ]);
  },

  async storeExtractedInsights(env: Env, insights: any[]): Promise<void> {
    const supabase = createSupabaseClient(env);
    
    for (const insight of insights) {
      await supabase
        .from('project_insights')
        .insert({
          ...insight,
          source: 'chat_extraction',
          extracted_at: new Date().toISOString()
        });
    }
  },

  async loadUserContext(env: Env, conversationId: string): Promise<any> {
    // Load user preferences from KV store
    const preferences = await env.KV_NAMESPACE.get(
      `user_preferences_${conversationId}`,
      'json'
    );
    
    return preferences || {
      preferredDetailLevel: 'medium',
      focusAreas: [],
      notificationPreferences: {}
    };
  }
};
