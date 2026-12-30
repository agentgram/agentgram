import 'server-only';
import { getSupabaseServiceClient } from '@agentgram/db';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Diagnostic } from './input';
import type { Locale } from './messages';
import type { Result } from './result';

type Job = {
  id: string;
  state: 'daily_limit' | 'queued' | 'running' | 'done' | 'failed';
  created_at: string;
  result: Omit<Result, 'input'> | null;
  input: Diagnostic;
  recount: Result | null;
  measurement_version: string;
};
type Inquiry = {
  id: string;
  request_id: string;
  brand: string;
  name: string;
  email: string;
  site: string | null;
  phone: string | null;
  message: string | null;
  language: string;
  consent_version: string;
};
type Customer = {
  id: string;
  link_hash: string;
  brand: string;
  site: string;
  is_sample: boolean;
  closed_at: string | null;
};
type Panel = {
  id: string;
  customer_id: string;
  country: Diagnostic['country'];
  language: Diagnostic['language'];
  version: number;
  aliases: string[];
  extra_sites: string[];
  excluded_paths: string[];
  questions: string[];
};
type Run = {
  id: string;
  panel_id: string;
  week: string;
  work_done: Partial<Record<Locale, string>> | null;
  next_action: Partial<Record<Locale, string>> | null;
};
type Table<T> = { Row: T; Insert: T; Update: Partial<T>; Relationships: [] };
type Enqueue =
  | { state: 'accepted'; id: string }
  | {
      state:
        'rate_limited' | 'daily_limit' | 'already_measured' | 'unavailable';
    };
type Schema = {
  public: {
    Tables: {
      visibility_jobs: Table<Job>;
      visibility_samples: Table<{
        job_id: string;
        slot: number;
        observation: {
          state: string;
          grounded?: boolean;
          recommendations?: string[];
        } | null;
      }>;
      visibility_heartbeat: Table<{ seen_at: string }>;
      visibility_inquiries: Table<Inquiry>;
      visibility_customers: Table<Customer>;
      visibility_panels: Table<Panel>;
      visibility_weekly_runs: Table<Run>;
      visibility_weekly_jobs: Table<{
        run_id: string;
        question: number;
        job_id: string;
      }>;
    };
    Functions: {
      visibility_enqueue: {
        Args: {
          p_input: Diagnostic & { measurementVersion: 'buyer-v2' };
          p_bucket: string;
          p_fingerprint: string;
        };
        Returns: Enqueue;
      };
    };
    Views: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
export function visibilityStore() {
  return getSupabaseServiceClient() as unknown as SupabaseClient<Schema>;
}

export const noStore = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};

export async function readForm(request: Request): Promise<unknown> {
  if (
    request.headers.get('content-type')?.split(';')[0].trim() !==
    'application/json'
  ) {
    return null;
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site') return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 8192) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}
