import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function sanitizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return 'https://placeholder.supabase.co';
  }
  let url = rawUrl.trim();
  const match = url.match(/https?:\/\/[^\s\)\"\'\]]+/);
  if (match) {
    url = match[0];
  }
  url = url.replace(/^[\[\("']+|[\]\)"']+$/g, '');
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // fallback
  }
  return 'https://placeholder.supabase.co';
}

const supabaseUrl = sanitizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';

export const supabaseBrowserClient = (() => {
  try {
    return createClient(supabaseUrl, supabaseAnonKey);
  } catch (_e) {
    return createClient('https://placeholder.supabase.co', 'placeholder');
  }
})();

export const createServerClient = (): SupabaseClient => {
  try {
    return createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  } catch (_e) {
    return createClient('https://placeholder.supabase.co', 'placeholder', { auth: { persistSession: false } });
  }
};
