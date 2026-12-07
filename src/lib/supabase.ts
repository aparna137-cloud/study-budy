import { createClient, SupabaseClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  envUrl &&
    envAnonKey &&
    !envUrl.includes('your-project-id') &&
    !envAnonKey.includes('your-anon-public-key')
);

let client: SupabaseClient | null = null;

if (isSupabaseConfigured && envUrl && envAnonKey) {
  client = createClient(envUrl, envAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}

export const supabase = client;
