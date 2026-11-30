import { defineConfig, loadEnv, type Plugin } from 'vite';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Edición de un solo restaurante (VITE_SINGLE_RESTAURANT): usa su nombre, sus
 * íconos (brands/<slug>/) y su color en el título, el favicon y el manifiesto.
 */
function singleRestaurantBrand(mode: string): Plugin {
  const envs = loadEnv(mode, process.cwd(), 'VITE_');
  const slug = envs.VITE_SINGLE_RESTAURANT;
  const dir = r(`./brands/${slug}`);
  const brand = slug && existsSync(`${dir}/brand.json`) ? JSON.parse(readFileSync(`${dir}/brand.json`, 'utf8')) : null;
  return {
    name: 'single-restaurant-brand',
    transformIndexHtml(html) {
      if (!brand) return html;
      return html
        .replace(/<title>.*<\/title>/, `<title>${brand.name}</title>`)
        .replace('href="/favicon.svg" type="image/svg+xml"', 'href="/icons/favicon.png" type="image/png"')
        .replace('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />', '<link rel="icon" type="image/png" href="/icons/favicon.png" />')
        .replace(/content="#faf8f5"/, `content="${brand.theme_color}"`)
        .replace(/content="FoodFlow"/g, `content="${brand.name}"`)
        .replace(/content="Menú, pedidos y pagos en línea para restaurantes."/g, `content="${brand.description}"`);
    },
    closeBundle() {
      if (!brand) return;
      const out = r(`./${envs.VITE_OUT_DIR || 'dist'}`);
      cpSync(dir, `${out}/icons`, { recursive: true, filter: (f) => !f.endsWith('.json') });
      const manifest = JSON.parse(readFileSync(`${out}/manifest.webmanifest`, 'utf8'));
      Object.assign(manifest, { name: brand.panel_name ?? `${brand.name} · Panel`, short_name: brand.panel_short_name ?? brand.short_name, description: brand.panel_description ?? brand.description, theme_color: brand.theme_color });
      writeFileSync(`${out}/manifest.webmanifest`, JSON.stringify(manifest, null, 2));
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), singleRestaurantBrand(mode)],
  resolve: {
    alias: {
      '@': r('./src'),
      // Lógica de dominio compartida con las Edge Functions (Deno).
      '@shared': r('./supabase/functions/_shared/domain'),
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  server: { port: 5173 },
}));
