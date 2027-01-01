/** Índice de imágenes optimizadas: src/assets/<nombre>-<ancho>.webp */
const files = import.meta.glob<string>('../assets/*.webp', { eager: true, query: '?url', import: 'default' })

const index = new Map<string, { w: number; url: string }[]>()
for (const [path, url] of Object.entries(files)) {
  const m = path.match(/([\w-]+)-(\d+)\.webp$/)
  if (!m) continue
  const list = index.get(m[1]) ?? []
  list.push({ w: Number(m[2]), url })
  index.set(m[1], list.sort((a, b) => a.w - b.w))
}

export function image(name: string) {
  const list = index.get(name)
  if (!list) throw new Error(`Imagen no encontrada: ${name}`)
  return { src: list[list.length - 1].url, srcSet: list.map((f) => `${f.url} ${f.w}w`).join(', ') }
}
