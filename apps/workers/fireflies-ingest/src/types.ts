export interface Env {
  // KV Namespace for state management
  KV_NAMESPACE: KVNamespace;
  
  // Environment variables
  FIREFLIES_API_KEY: string;
  FIREFLIES_WEBHOOK_SECRET: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_KEY: string;
  VECTORIZE_WORKER_URL: string;
  WORKER_AUTH_TOKEN: string;
}

export interface FirefliesTranscript {
  id: string;
  title: string;
  date: string;
  duration: number; // seconds
  participants: Array<{
    name: string;
    email: string;
  }>;
  transcript: {
    text: string;
    sentences: Array<{
      text: string;
      speaker: string;
      startTime: number;
      endTime: number;
    }>;
  };
  summary: string;
  action_items: string[];
  questions: string[];
  metrics: {
    talkTime: Record<string, number>;
    sentiment: Record<string, number>;
  };
}

export interface Meeting {
  external_id: string;
  title: string;
  date: string;
  duration_minutes: number;
  participants: string[];
  transcript_text: string;
  transcript_sentences: any[];
  summary: string;
  action_items: string[];
  questions: string[];
  metrics: any;
  source: string;
  created_at: string;
  project_id?: string;
}
