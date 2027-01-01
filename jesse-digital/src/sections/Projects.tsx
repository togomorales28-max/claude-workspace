import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Fit } from '../components/Fit'
import { Lines } from '../components/Lines'
import { Picture } from '../components/Picture'
import { projects, type Project, type ProjectId } from '../config/projects'
import { MaryMopDemo } from '../demos/MaryMopDemo'
import { RojoDemo } from '../demos/RojoDemo'
import { TurnexDemo } from '../demos/TurnexDemo'
import { VictoriaDemo } from '../demos/VictoriaDemo'
import { CINEMATIC, gsap, MOTION_OK, ScrollTrigger, scrollToTarget, useGSAP, useMedia } from '../lib/motion'
import { ProjectDialog } from './ProjectDialog'

/** En la versión de un solo archivo no hay servidor: la dirección vive en el #. */
const SINGLE = import.meta.env.MODE === 'html'
const pathOf = (id: ProjectId) => (SINGLE ? `#proyectos/${id}` : `/proyectos/${id}`)
const fromPath = () => projects.find((p) => (SINGLE ? location.hash : location.pathname) === pathOf(p.id)) ?? null

/** Composición propia de cada proyecto; `.capa-img` y `.capa-ui` se mueven a distinta velocidad. */
const VISUAL: Record<ProjectId, ReactNode> = {
  'victorias-salon': (
    <>
      <div className="capa-img absolute inset-y-0 -inset-x-[9%]"><Picture name="victoria" alt="" sizes="(min-width:1024px) 60vw, 100vw" className="size-full object-cover object-[50%_60%]" /></div>
      <div className="capa-ui absolute bottom-[-4%] right-[6%] w-[66%] lg:w-[58%]"><Fit w={1000} h={820}><VictoriaDemo /></Fit></div>
    </>
  ),
  'rojo-iron-works': (
    <>
      <div className="capa-img absolute inset-y-0 -inset-x-[9%]"><Picture name="rojo" alt="" sizes="(min-width:1024px) 75vw, 130vw" className="size-full object-cover object-[46%_45%]" /></div>
      <div className="capa-ui absolute bottom-[7%] right-[6%] w-[40%] lg:bottom-[-16%] lg:right-[6%] lg:w-[25%]"><Fit w={390} h={850}><RojoDemo taller /></Fit></div>
    </>
  ),
  turnex: (
    <>
      <div className="capa-img absolute -inset-x-[9%] inset-y-0"><Picture name="turnex" alt="" sizes="(min-width:1024px) 60vw, 130vw" className="size-full object-cover object-[50%_45%] lg:object-[50%_40%]" /></div>
      <div className="capa-ui absolute left-[8%] top-[12%] w-[40%] overflow-clip rounded-[7%/3.5%] lg:left-[9%] lg:w-[34%]"><Fit w={390} h={780}><TurnexDemo /></Fit></div>
      <div className="capa-ui-2 absolute bottom-[-6%] right-[8%] w-[40%] overflow-clip rounded-[7%/3.5%] lg:right-[9%] lg:w-[34%]"><Fit w={390} h={780}><TurnexDemo initial /></Fit></div>
    </>
  ),
  'mary-mop': (
    <>
      <div className="capa-img absolute -inset-x-[9%] inset-y-0"><Picture name="mop" alt="" sizes="(min-width:1024px) 75vw, 130vw" className="size-full object-cover object-[38%_60%]" /></div>
      <div className="capa-ui absolute right-[6%] top-[9%] w-[50%] lg:w-[38%]"><Fit w={820} h={900}><MaryMopDemo /></Fit></div>
    </>
  ),
}

interface CardProps { p: Project; open: (e: MouseEvent, p: Project) => void }

function Visual({ p, open, className }: CardProps & { className: string }) {
  return (
    <div data-origen className={`group/v relative cursor-pointer overflow-clip ${className}`} style={{ background: p.bg }} onClick={(e) => open(e, p)}>
      <div inert className="absolute inset-0 transition-transform duration-[1200ms] ease-firme group-hover/v:scale-[1.025]">{VISUAL[p.id]}</div>
    </div>
  )
}

function Info({ p, open, big }: CardProps & { big?: boolean }) {
  return (
    <>
      <h3 className={`${big ? 'text-[clamp(3rem,7vw,8.5rem)]' : 'text-[clamp(3rem,5.4vw,6.5rem)]'} -ml-[0.04em] leading-[0.88] tracking-[-0.055em]`}>{p.name}</h3>
      <div>
        <p className="text-gris">{p.status}. {p.category}</p>
        <p className="mt-3 max-w-[36ch] text-cuerpo">{p.summary}</p>
        <a href={pathOf(p.id)} onClick={(e) => open(e, p)} className="mt-4 inline-flex min-h-11 items-center font-medium"><span className="trazo">Abrir demo<span className="sr-only"> de {p.name}</span></span></a>
      </div>
    </>
  )
}

const NOTE = 'Conceptos y demos diseñados por nosotros. No son sitios publicados: son la forma más honesta de enseñarte cómo trabajamos.'

function Gallery({ open }: { open: CardProps['open'] }) {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const t = track.current!
    const dist = () => t.scrollWidth - document.documentElement.clientWidth
    const size = () => { root.current!.style.height = `${dist() + innerHeight}px` }
    size()
    ScrollTrigger.addEventListener('refreshInit', size)
    const slide = gsap.to(t, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
    gsap.utils.toArray<HTMLElement>('.proyecto').forEach((el) => {
      const q = gsap.utils.selector(el)
      const st = { trigger: q('[data-origen]')[0], containerAnimation: slide, start: 'left right', end: 'right left', scrub: true }
      gsap.fromTo(q('.capa-img'), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: st })
      gsap.fromTo(q('.capa-ui'), { x: 90 }, { x: -90, ease: 'none', scrollTrigger: st })
      if (q('.capa-ui-2').length) gsap.fromTo(q('.capa-ui-2'), { x: 190 }, { x: -130, ease: 'none', scrollTrigger: st })
    })
    return () => ScrollTrigger.removeEventListener('refreshInit', size)
  }, { scope: root })

  // Con teclado: el proyecto enfocado se trae a la vista.
  const onFocus = (e: React.FocusEvent) => {
    if (!e.target.matches(':focus-visible')) return
    const item = (e.target as HTMLElement).closest<HTMLElement>('.proyecto')
    if (item) scrollToTarget(root.current!.offsetTop + root.current!.parentElement!.offsetTop + item.offsetLeft - innerWidth * 0.06, true)
  }

  const [vic, rojo, turnex, mop] = projects
  return (
    <div ref={root} className="relative">
      <div className="sticky top-0 h-svh overflow-clip">
        <div ref={track} onFocus={onFocus} className="flex h-full w-max will-change-transform">
          <div className="marco flex h-full w-[87vw] flex-col justify-between py-[11svh]">
            <h2 className="-ml-[0.04em] text-[min(13.4vw,27svh)] leading-[0.86] tracking-[-0.06em]">Proyectos seleccionados.</h2>
            <p className="ml-[26vw] max-w-[36ch] text-cuerpo text-gris">{NOTE}</p>
          </div>

          <article className="proyecto mr-[7vw] flex h-full">
            <Visual p={vic} open={open} className="h-full w-[54vw]" />
            <div className="flex w-[30vw] flex-col justify-between py-[11svh] pl-[2.4vw]"><Info p={vic} open={open} /></div>
          </article>

          <article className="proyecto mr-[7vw] flex h-full w-[74vw] flex-col justify-between py-[9svh]">
            <Visual p={rojo} open={open} className="h-[54svh] w-full" />
            <div className="grid grid-cols-[1fr_27vw] items-end gap-[3vw]"><Info p={rojo} open={open} big /></div>
          </article>

          <article className="proyecto mr-[7vw] flex h-full">
            <div className="flex w-[29vw] flex-col justify-between py-[11svh] pr-[2.4vw]"><Info p={turnex} open={open} /></div>
            <Visual p={turnex} open={open} className="h-full w-[50vw]" />
          </article>

          <article className="proyecto flex h-full w-[74vw] flex-col-reverse justify-between">
            <Visual p={mop} open={open} className="h-[60svh] w-full" />
            <div className="grid grid-cols-[1fr_27vw] items-end gap-[3vw] pr-[2.3vw] pt-[8svh]"><Info p={mop} open={open} big /></div>
          </article>
        </div>
      </div>
    </div>
  )
}

function Stack({ open }: { open: CardProps['open'] }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>('.proyecto').forEach((el) => {
        const q = gsap.utils.selector(el)
        gsap.fromTo(q('.capa-ui, .capa-ui-2'), { y: (i) => 70 + i * 70 }, { y: (i) => -20 - i * 20, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
        gsap.from(q('[data-origen]'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 78%', once: true } })
      })
    })
  }, { scope: root })
  return (
    <div ref={root} className="pb-24 pt-24">
      <div className="marco">
        <Lines as="h2" className="-ml-[0.04em] text-[clamp(3.1rem,15.4vw,9rem)] leading-[0.88] tracking-[-0.06em]">Proyectos seleccionados.</Lines>
        <p className="mt-7 max-w-[36ch] text-cuerpo text-gris">{NOTE}</p>
      </div>
      {projects.map((p) => (
        <article key={p.id} className="proyecto mt-20">
          <Visual p={p} open={open} className="aspect-[4/5] w-full sm:aspect-[3/2]" />
          <div className="marco mt-6 grid gap-4"><Info p={p} open={open} /></div>
        </article>
      ))}
    </div>
  )
}

export function Projects() {
  const cinematic = useMedia(CINEMATIC)
  const [current, setCurrent] = useState<Project | null>(fromPath)
  const origin = useRef<DOMRect | null>(null)

  useEffect(() => {
    const sync = () => { origin.current = null; setCurrent(fromPath()) }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const open: CardProps['open'] = (e, p) => {
    if (e.metaKey || e.ctrlKey) return
    e.preventDefault()
    origin.current = e.currentTarget.closest('.proyecto')!.querySelector('[data-origen]')!.getBoundingClientRect()
    history.pushState({ demo: true }, '', pathOf(p.id))
    setCurrent(p)
  }
  const go = (id: ProjectId) => {
    origin.current = null
    history.replaceState(history.state, '', pathOf(id))
    setCurrent(projects.find((p) => p.id === id)!)
  }
  const close = () => {
    setCurrent(null)
    if (history.state?.demo) history.back()
    else history.replaceState(null, '', SINGLE ? location.pathname : '/')
  }

  return (
    <section id="proyectos" aria-label="Proyectos" className="relative z-10 bg-carbon text-papel">
      {cinematic ? <Gallery open={open} /> : <Stack open={open} />}
      {current && <ProjectDialog key={current.id} project={current} origin={origin.current} onClose={close} onOpen={go} />}
    </section>
  )
}
