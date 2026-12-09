import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const RUNTIME_SUPABASE_CONFIG_KEY = 'duo_supabase_runtime_config_v1';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export function isValidSupabaseConfig(url?: string | null, anonKey?: string | null): boolean {
  if (!url || !anonKey) return false;
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();
  if (
    !trimmedUrl ||
    !trimmedKey ||
    trimmedUrl.includes('your-project-id') ||
    trimmedKey.includes('your-anon-public-key')
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmedUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function hasEnvSupabaseConfig(): boolean {
  return isValidSupabaseConfig(envUrl, envAnonKey);
}

/**
 * Checks URL query parameters (?sbUrl=...&sbKey=...) once on load so a friend can
 * join the exact same shared Supabase backend via a single invite link.
 */
export function absorbSupabaseConfigFromUrl(): SupabaseRuntimeConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const sbUrl = params.get('sbUrl')?.trim();
    const sbKey = params.get('sbKey')?.trim();
    if (!sbUrl || !sbKey || !isValidSupabaseConfig(sbUrl, sbKey)) {
      return null;
    }
    const config: SupabaseRuntimeConfig = { url: sbUrl.replace(/\/+$/, ''), anonKey: sbKey };
    localStorage.setItem(RUNTIME_SUPABASE_CONFIG_KEY, JSON.stringify(config));

    params.delete('sbUrl');
    params.delete('sbKey');
    const cleanQuery = params.toString();
    const nextUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);
    return config;
  } catch {
    return null;
  }
}

export function loadRuntimeSupabaseConfig(): SupabaseRuntimeConfig | null {
  if (hasEnvSupabaseConfig() && envUrl && envAnonKey) {
    return { url: envUrl.replace(/\/+$/, ''), anonKey: envAnonKey };
  }

  const absorbed = absorbSupabaseConfigFromUrl();
  if (absorbed) return absorbed;

  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RUNTIME_SUPABASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>;
    if (!isValidSupabaseConfig(parsed.url, parsed.anonKey)) return null;
    return {
      url: parsed.url!.trim().replace(/\/+$/, ''),
      anonKey: parsed.anonKey!.trim(),
    };
  } catch {
    return null;
  }
}

let cachedKey = '';
let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = loadRuntimeSupabaseConfig();
  if (!cfg) {
    cachedKey = '';
    cachedClient = null;
    return null;
  }

  const nextCacheKey = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === nextCacheKey) {
    return cachedClient;
  }

  cachedKey = nextCacheKey;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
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
  return cachedClient;
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): SupabaseClient {
  const normalizedUrl = url.trim().replace(/\/+$/, '');
  const normalizedKey = anonKey.trim();
  if (!isValidSupabaseConfig(normalizedUrl, normalizedKey)) {
    throw new Error('Please enter a valid Supabase Project URL and Anon Public Key.');
  }
  localStorage.setItem(
    RUNTIME_SUPABASE_CONFIG_KEY,
    JSON.stringify({ url: normalizedUrl, anonKey: normalizedKey })
  );
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Failed to initialize Supabase client.');
  }
  return client;
}

export function clearRuntimeSupabaseConfig(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(RUNTIME_SUPABASE_CONFIG_KEY);
  }
  cachedKey = '';
  cachedClient = null;
}

export const isSupabaseConfigured = Boolean(loadRuntimeSupabaseConfig());
export const supabase = getSupabaseClient();
