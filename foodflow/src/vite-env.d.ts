/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_PUBLIC_SITE_URL?: string;
  readonly VITE_FUNCTIONS_URL?: string;
  readonly VITE_SINGLE_RESTAURANT?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_MODE?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
