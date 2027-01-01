import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { site } from './src/config/site'

/** Mete el JS y el CSS dentro del HTML para obtener un solo archivo autónomo. */
const singleFile = (): Plugin => ({
  name: 'jd-un-archivo',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'))
    if (!html || html.type !== 'asset') return
    let js = ''
    let css = ''
    for (const [key, f] of Object.entries(bundle)) {
      if (f === html) continue
      if (f.type === 'chunk') js += f.code
      else if (f.fileName.endsWith('.css')) css += f.source
      delete bundle[key]
    }
    const icon = `data:image/svg+xml;base64,${readFileSync('public/favicon.svg').toString('base64')}`
    const origin = site.url.replace(/\/$/, '')
    html.fileName = 'jesse-digital.html'
    html.source = String(html.source)
      .replace(/\s*<script type="module"[^>]*><\/script>/, '')
      .replace(/\s*<link rel="(stylesheet|preload|modulepreload|manifest|apple-touch-icon)"[^>]*>/g, '')
      .replace(/\s*<link rel="icon"[^>]*png[^>]*>/, '')
      .replace('href="/favicon.svg"', () => `href="${icon}"`)
      .replace(origin ? /$^/ : /\s*<(link rel="canonical"|meta property="og:(url|image)")[^>]*>/g, '')
      .replaceAll('%ORIGIN%', origin)
      .replace('</head>', () => `<style>${css}</style>\n</head>`)
      .replace('</body>', () => `<script type="module">${js.replace(/__VITE_PRELOAD__\w*/g, 'void 0').replaceAll('</script', '<\\/script')}</script>\n</body>`)
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), singleFile()],
  build: {
    target: 'es2022',
    outDir: 'dist-html',
    copyPublicDir: false,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
