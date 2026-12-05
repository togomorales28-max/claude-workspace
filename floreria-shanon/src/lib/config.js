const env = import.meta.env;
const clean = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '');

const supabaseUrl = clean(env.VITE_SUPABASE_URL);
const supabaseAnonKey = clean(env.VITE_SUPABASE_ANON_KEY);
const forcedMode = clean(env.VITE_DATA_MODE);

export const config = {
  appName: clean(env.VITE_APP_NAME) || 'Florería Shanon',
  singleRestaurant: clean(env.VITE_SINGLE_RESTAURANT) || 'floreria-shanon',
  // En la web se usa el dominio donde esté publicada (Netlify, Cloudflare, etc.).
  // En el APK (origen https://localhost) se usa la dirección configurada.
  publicSiteUrl: (
    (typeof window !== 'undefined' && !window.Capacitor?.isNativePlatform?.() && /^https?:/.test(window.location.origin) && !/localhost$/.test(window.location.hostname)
      ? window.location.origin + (import.meta.env.BASE_URL || '/')
      : '') ||
    clean(env.VITE_PUBLIC_SITE_URL) ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/$/, ''),
  supabaseUrl,
  supabaseAnonKey,
  /** 'supabase' cuando hay credenciales; 'local' (localStorage) en cualquier otro caso. */
  dataMode: forcedMode === 'local' || !supabaseUrl || !supabaseAnonKey ? 'local' : 'supabase',
  /** Build del APK: la raíz abre el panel. */
  panelOnly: clean(env.VITE_APP_TARGET) === 'panel',
};

export function storeUrl(slug) {
  return slug === config.singleRestaurant ? `${config.publicSiteUrl}/` : `${config.publicSiteUrl}/r/${slug}`;
}
