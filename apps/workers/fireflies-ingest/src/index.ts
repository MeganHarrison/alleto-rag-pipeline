import { Env, FirefliesTranscript, Meeting } from './types';
import { createSupabaseClient } from '../../shared/supabase-client';

export default {
  async scheduled(
    controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    await this.syncTranscripts(env);
  },

  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    
    // Webhook endpoint for real-time updates
    if (url.pathname === '/webhook' && request.method === 'POST') {
      return this.handleWebhook(request, env);
    }
    
    // Manual sync trigger
    if (url.pathname === '/sync' && request.method === 'POST') {
      ctx.waitUntil(this.syncTranscripts(env));
      return new Response('Sync initiated', { status: 202 });
    }
    
    return new Response('Fireflies Ingest Worker', { status: 200 });
  },

  async syncTranscripts(env: Env): Promise<void> {
    const supabase = createSupabaseClient(env);
    const lastSyncTime = await this.getLastSyncTime(env);
    
    try {
      // Fetch new transcripts from Fireflies
      const transcripts = await this.fetchFirefliesTranscripts(
        env.FIREFLIES_API_KEY,
        lastSyncTime
      );
      
      console.log(`Found ${transcripts.length} new transcripts`);
      
      for (const transcript of transcripts) {
        // Check for duplicates
        const { data: existing } = await supabase
          .from('meetings')
          .select('id')
          .eq('external_id', transcript.id)
          .single();
        
        if (existing) {
          console.log(`Skipping duplicate transcript: ${transcript.id}`);
          continue;
        }
        
        // Transform and insert meeting
        const meeting = this.transformToMeeting(transcript);
        
        const { data, error } = await supabase
          .from('meetings')
          .insert(meeting)
          .select()
          .single();
        
        if (error) {
          console.error('Error inserting meeting:', error);
          continue;
        }
        
        console.log(`Inserted meeting: ${data.id}`);
        
        // Trigger vectorization
        await this.triggerVectorization(env, data.id);
      }
      
      // Update last sync time
      await this.updateLastSyncTime(env, new Date().toISOString());
      
    } catch (error) {
      console.error('Sync error:', error);
      throw error;
    }
  },

  async fetchFirefliesTranscripts(
    apiKey: string,
    since?: string
  ): Promise<FirefliesTranscript[]> {
    const query = `
      query GetTranscripts($since: String) {
        transcripts(since: $since) {
          id
          title
          date
          duration
          participants {
            name
            email
          }
          transcript {
            text
            sentences {
              text
              speaker
              startTime
              endTime
            }
          }
          summary
          action_items
          questions
          metrics {
            talkTime
            sentiment
          }
        }
      }
    `;
    
    const response = await fetch('https://api.fireflies.ai/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query,
        variables: { since },
      }),
    });
    
    if (!response.ok) {
      throw new Error(`Fireflies API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.data.transcripts;
  },

  transformToMeeting(transcript: FirefliesTranscript): Meeting {
    return {
      external_id: transcript.id,
      title: transcript.title,
      date: transcript.date,
      duration_minutes: Math.round(transcript.duration / 60),
      participants: transcript.participants.map(p => p.name),
      transcript_text: transcript.transcript.text,
      transcript_sentences: transcript.transcript.sentences,
      summary: transcript.summary,
      action_items: transcript.action_items,
      questions: transcript.questions,
      metrics: transcript.metrics,
      source: 'fireflies',
      created_at: new Date().toISOString(),
    };
  },

  async triggerVectorization(env: Env, meetingId: string): Promise<void> {
    const response = await fetch(`${env.VECTORIZE_WORKER_URL}/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.WORKER_AUTH_TOKEN}`,
      },
      body: JSON.stringify({ meetingId }),
    });
    
    if (!response.ok) {
      console.error('Failed to trigger vectorization:', await response.text());
    }
  },

  async handleWebhook(request: Request, env: Env): Promise<Response> {
    // Verify webhook signature
    const signature = request.headers.get('X-Fireflies-Signature');
    if (!this.verifyWebhookSignature(await request.text(), signature, env.FIREFLIES_WEBHOOK_SECRET)) {
      return new Response('Unauthorized', { status: 401 });
    }
    
    const payload = await request.json();
    
    // Process webhook event
    if (payload.event === 'transcript.completed') {
      const transcript = payload.data;
      // Process single transcript
      // Similar to sync but for single item
    }
    
    return new Response('OK', { status: 200 });
  },

  verifyWebhookSignature(payload: string, signature: string | null, secret: string): boolean {
    if (!signature) return false;
    
    const encoder = new TextEncoder();
    const data = encoder.encode(payload);
    const key = encoder.encode(secret);
    
    // Implement HMAC verification
    // This is a placeholder - implement actual HMAC-SHA256
    return true;
  },

  async getLastSyncTime(env: Env): Promise<string | undefined> {
    const value = await env.KV_NAMESPACE.get('last_sync_time');
    return value || undefined;
  },

  async updateLastSyncTime(env: Env, time: string): Promise<void> {
    await env.KV_NAMESPACE.put('last_sync_time', time);
  },
};
