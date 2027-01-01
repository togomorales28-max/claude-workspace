import { useRef } from 'react'
import { projects, type Project } from '../config/projects'
import { gsap, lockScroll, MOTION_OK, useGSAP } from '../lib/motion'

interface Props {
  project: Project
  /** Rectángulo desde el que se abre, para que el proyecto crezca desde su sitio. */
  origin: DOMRect | null
  onClose: () => void
  onOpen: (id: Project['id']) => void
}

export function ProjectDialog({ project, origin, onClose, onOpen }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const next = projects[(projects.indexOf(project) + 1) % projects.length]
  const { Demo } = project

  const { contextSafe } = useGSAP(() => {
    const el = ref.current!
    el.showModal()
    lockScroll(true)
    if (window.matchMedia(MOTION_OK).matches) {
      const o = origin
      const from = o
        ? `inset(${Math.max(0, o.top)}px ${Math.max(0, innerWidth - o.right)}px ${Math.max(0, innerHeight - o.bottom)}px ${Math.max(0, o.left)}px)`
        : `inset(${innerHeight}px 0px 0px 0px)`
      gsap.fromTo(el, { clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.85, ease: 'expo.inOut', clearProps: 'clipPath' })
      gsap.from('.d-in', { yPercent: 40, autoAlpha: 0, duration: 0.7, stagger: 0.06, delay: 0.5 })
      gsap.from('.d-demo', { y: 90, duration: 1, delay: 0.3, ease: 'power4.out' })
    }
    return () => { lockScroll(false); el.close() }
  }, { scope: ref })

  const close = contextSafe(() => {
    if (!window.matchMedia(MOTION_OK).matches) return onClose()
    gsap.to(ref.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.55, ease: 'expo.inOut', onComplete: onClose })
  })

  return (
    <dialog
      ref={ref}
      aria-labelledby="proyecto-titulo"
      data-lenis-prevent
      onCancel={(e) => { e.preventDefault(); close() }}
      className="sin-barra m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain lg:overflow-hidden"
      style={{ background: project.bg, color: project.ink }}
    >
      <div className="lg:grid lg:h-full lg:grid-cols-[34fr_66fr]">
        <div className="marco flex flex-col pb-10 pt-4 lg:h-full lg:overflow-y-auto lg:pb-8 lg:pt-6">
          <button type="button" autoFocus onClick={close} className="sticky top-3 z-10 -ml-1 min-h-11 self-start px-1 font-medium"><span className="trazo">Cerrar</span></button>
          <div className="mt-12 lg:mt-auto">
            <p className="d-in">{project.status}. {project.category}</p>
            <h2 id="proyecto-titulo" className="d-in -ml-[0.04em] mt-3 text-[clamp(3rem,5.6vw,6.5rem)] leading-[0.9] tracking-[-0.055em]">{project.name}</h2>
            <p className="d-in mt-6 max-w-[44ch] text-cuerpo">{project.detail}</p>
            <p className="d-in mt-5 max-w-[44ch] text-cuerpo font-medium">Pruébalo: {project.tryIt.charAt(0).toLowerCase() + project.tryIt.slice(1)}</p>
          </div>
          <button type="button" onClick={() => onOpen(next.id)} className="d-in mt-8 hidden min-h-11 self-start text-left font-medium lg:block"><span className="trazo">Siguiente: {next.name}</span></button>
        </div>
        {project.phone ? (
          <div className="d-demo flex items-center justify-center bg-carbon py-12 lg:h-full lg:py-6">
            <div className="h-[780px] w-[min(390px,92vw)] overflow-clip rounded-[34px] lg:max-h-full lg:overflow-y-auto"><Demo /></div>
          </div>
        ) : (
          <div className="d-demo lg:h-full lg:overflow-y-auto lg:overscroll-contain"><Demo /></div>
        )}
        <div className="marco py-10 lg:hidden">
          <button type="button" onClick={() => onOpen(next.id)} className="min-h-11 text-medio font-medium"><span className="trazo">Siguiente: {next.name}</span></button>
        </div>
      </div>
    </dialog>
  )
}
