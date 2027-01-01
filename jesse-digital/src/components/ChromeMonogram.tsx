import { useEffect, useRef, useState, type RefObject } from 'react'
import { gsap } from '../lib/motion'
import type { ChromeHandle } from '../lib/chromeScene'
import { Picture } from './Picture'

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

/** Equipos modestos, ahorro de datos o movimiento reducido: se queda el render fijo. */
function canRun3D() {
  const nav = navigator as Nav
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || nav.connection?.saveData) return false
  const touch = matchMedia('(pointer: coarse)').matches
  if ((nav.deviceMemory ?? 8) < (touch ? 6 : 4) || (nav.hardwareConcurrency ?? 8) < (touch ? 6 : 4)) return false
  return !!document.createElement('canvas').getContext('webgl2')
}

interface Props {
  className?: string
  /** Progreso de scroll del hero (0..1); con 1 la escena deja de renderizar. */
  progress: RefObject<number>
}

export function ChromeMonogram({ className, progress }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!canRun3D()) return
    let handle: ChromeHandle | null = null
    let cancelled = false
    let px = 0
    let py = 0
    const el = canvas.current!
    const start = performance.now()
    let slow = 0
    let frames = 0

    const tick = (_t: number, dt: number) => {
      if (!handle || progress.current >= 1 || document.hidden || document.documentElement.classList.contains('is-locked')) return
      handle.render((performance.now() - start) / 1000, px, py, progress.current)
      // Si el equipo no sostiene el ritmo, volvemos a la imagen fija.
      if (++frames > 20 && frames < 120 && dt > 60) slow++
      if (slow > 45 && !import.meta.env.DEV) stop()
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      px = (e.clientX / innerWidth) * 2 - 1
      py = (e.clientY / innerHeight) * 2 - 1
    }
    const ro = new ResizeObserver(() => handle?.resize())

    function stop() {
      gsap.ticker.remove(tick)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      handle?.dispose()
      handle = null
      setLive(false)
    }

    const load = async () => {
      const { createChrome } = await import('../lib/chromeScene')
      if (cancelled) return
      try {
        handle = createChrome(el, matchMedia('(pointer: coarse)').matches ? 1.5 : 2)
      } catch {
        return
      }
      handle.resize()
      handle.render(0, 0, 0, progress.current)
      ro.observe(el)
      window.addEventListener('pointermove', onMove, { passive: true })
      gsap.ticker.add(tick)
      setLive(true)
    }
    // Primero el contenido; el 3D entra cuando el navegador queda libre.
    const id = window.setTimeout(load, 900)
    return () => {
      cancelled = true
      clearTimeout(id)
      stop()
    }
  }, [progress])

  return (
    <div className={className} aria-hidden="true">
      <Picture name="monograma" eager fetchPriority="high" sizes="(min-width: 1024px) 60vw, 100vw" alt="" className={`absolute inset-0 size-full object-contain transition-opacity duration-700 ${live ? 'opacity-0' : ''}`} />
      <canvas ref={canvas} className={`absolute inset-0 size-full transition-opacity duration-500 ${live ? '' : 'opacity-0'}`} />
    </div>
  )
}
