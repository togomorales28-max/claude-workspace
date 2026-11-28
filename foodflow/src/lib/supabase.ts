import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

export class ConfigError extends Error {
  constructor(message = 'Supabase no está configurado. Revisa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.') {
    super(message);
    this.name = 'ConfigError';
  }
}

let client: SupabaseClient | null = null;

/** Cliente único del navegador. Usa la clave publicable; RLS protege los datos. */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) throw new ConfigError();
  client ??= createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
