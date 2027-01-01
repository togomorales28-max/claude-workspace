import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { site } from './src/config/site'

// En Netlify, process.env.URL ya contiene el dominio principal del sitio.
// Si `site.url` tiene valor, ese dominio manda.
const origin = (site.url || process.env.URL || '').replace(/\/$/, '')

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'jd-origin',
      transformIndexHtml: (html) => html.replaceAll('%ORIGIN%', origin),
    },
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 620 },
})
