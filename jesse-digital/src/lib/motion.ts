import { useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
gsap.defaults({ ease: 'power3.out', duration: 0.9 })
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, SplitText, useGSAP }

export const MOTION_OK = '(prefers-reduced-motion: no-preference)'
/** Escritorio con espacio y permiso para las composiciones sticky. */
export const CINEMATIC = `(min-width: 1024px) and (min-height: 560px) and ${MOTION_OK}`

export function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', notify)
      return () => mq.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

/* ---------- Lenis: una sola instancia sincronizada con GSAP ---------- */

let lenis: Lenis | null = null

export function startSmoothScroll() {
  if (!window.matchMedia(MOTION_OK).matches) return () => {}
  const instance = new Lenis({ lerp: 0.11, anchors: false })
  lenis = instance
  const raf = (time: number) => instance.raf(time * 1000)
  instance.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(raf)
    instance.destroy()
    lenis = null
  }
}

export function scrollToTarget(target: string | number, immediate = false) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : null
  if (typeof target === 'string' && !el) return
  const y = el ? el.getBoundingClientRect().top + window.scrollY : (target as number)
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.4, force: true })
  else window.scrollTo({ top: y })
  if (el) {
    el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  }
}

export const lockScroll = (locked: boolean) => {
  document.documentElement.classList.toggle('is-locked', locked)
  if (locked) lenis?.stop()
  else lenis?.start()
}
