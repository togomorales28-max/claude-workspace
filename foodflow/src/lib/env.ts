/**
 * Configuración pública del navegador. Aquí NUNCA debe haber secretos:
 * todo `VITE_*` se incrusta en el JavaScript que descarga cualquier visitante.
 */
const read = (v: string | undefined) => (v ?? '').trim();

export const env = {
  supabaseUrl: read(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: read(import.meta.env.VITE_SUPABASE_ANON_KEY),
  /** Opcional: otra URL base para las Edge Functions (desarrollo). Por defecto, <SUPABASE_URL>/functions/v1. */
  functionsUrl: read(import.meta.env.VITE_FUNCTIONS_URL).replace(/\/$/, ''),
  publicSiteUrl: read(import.meta.env.VITE_PUBLIC_SITE_URL).replace(/\/$/, '') || (typeof window !== 'undefined' ? window.location.origin : ''),
} as const;

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);

/** Lista legible de lo que falta configurar (para la pantalla de diagnóstico). */
export function missingConfig(): string[] {
  const missing: string[] = [];
  if (!env.supabaseUrl) missing.push('VITE_SUPABASE_URL');
  if (!env.supabaseAnonKey) missing.push('VITE_SUPABASE_ANON_KEY');
  return missing;
}

export function restaurantUrl(slug: string): string {
  return `${env.publicSiteUrl}/r/${slug}`;
}
