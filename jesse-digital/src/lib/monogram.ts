/**
 * El isotipo es una sola barra doblada: arranca en el gancho de la J,
 * sube por el asta y cierra la D. La misma trazada alimenta el SVG y el 3D.
 */
export const MONOGRAM_PATH =
  'M10 84 A25 25 0 0 0 60 84 V22 A12 12 0 0 1 72 10 H78 A49.5 49.5 0 0 1 78 109 H35'
export const MONOGRAM_VIEWBOX = '0 0 138 120'

/** Puntos [x, y] de la trazada, a paso casi constante (y hacia arriba). */
export function monogramPoints(step = 1.2): [number, number][] {
  const pts: [number, number][] = []
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step))
    for (let i = 0; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n])
  }
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    const n = Math.max(1, Math.round((Math.abs(a1 - a0) * r) / step))
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
  }
  const { PI } = Math
  arc(35, 84, 25, PI, 0)
  line(60, 84, 60, 22)
  arc(72, 22, 12, PI, PI * 1.5)
  line(72, 10, 78, 10)
  arc(78, 59.5, 49.5, -PI / 2, PI / 2)
  line(78, 109, 35, 109)
  pts.push([35, 109])
  return pts.map(([x, y]) => [x - 68, 59.5 - y])
}
