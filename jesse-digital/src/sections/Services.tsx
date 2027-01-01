import { useRef, useState } from 'react'
import { Fit } from '../components/Fit'
import { Lines } from '../components/Lines'
import { AdChart, AdMain, AdStory } from '../demos/ViveroAds'
import { ViveroBooking } from '../demos/ViveroBooking'
import { buildSite, ViveroSite } from '../demos/ViveroSite'
import { CINEMATIC, gsap, MOTION_OK, ScrollTrigger, useGSAP, useMedia } from '../lib/motion'
import { requestQuote } from '../lib/quote'
import type { ServiceType } from '../lib/whatsapp'

const SERVICES: { n: string; name: string; claim: string; text: string; cta: string; type: ServiceType }[] = [
  {
    n: '01', name: 'Páginas web', type: 'Página web', cta: 'Cotizar mi página',
    claim: 'Una primera impresión que convierte visitas en oportunidades.',
    text: 'La diseñamos desde cero para tu negocio, se lee bien en cualquier celular y lleva a tus clientes directo a tu WhatsApp, tu local o tu catálogo.',
  },
  {
    n: '02', name: 'Microapps', type: 'Microapp', cta: 'Cotizar mi microapp',
    claim: 'Menos tareas manuales. Más tiempo para tu negocio.',
    text: 'Reservas, pedidos, cotizadores o catálogos que tus clientes abren desde un enlace, sin instalar nada. Prueba la del teléfono: funciona.',
  },
  {
    n: '03', name: 'Campañas publicitarias', type: 'Campaña publicitaria', cta: 'Cotizar mi campaña',
    claim: 'Tu negocio frente a las personas correctas.',
    text: 'Creamos los anuncios, elegimos a quién mostrarlos y los ajustamos según lo que responde la gente. Tú ves en qué se usa tu presupuesto.',
  },
]

const PANEL = ['#191919', '#244bff', '#dcd8cf']

function Copy({ s }: { s: (typeof SERVICES)[number] }) {
  return (
    <>
      <p className="text-cuerpo tabular-nums text-gris-tinta">{s.n}</p>
      <Lines as="h3" className="-ml-[0.05em] mt-3 text-[clamp(3rem,5.7vw,7rem)] leading-[0.9] tracking-[-0.055em]">{s.name}</Lines>
      <p className="mt-6 max-w-[20ch] text-medio font-medium text-balance">{s.claim}</p>
      <p className="mt-5 max-w-[38ch] text-cuerpo text-gris-tinta">{s.text}</p>
      <a href="#contacto" onClick={(e) => { e.preventDefault(); requestQuote(s.type) }} className="mt-6 inline-flex min-h-11 items-center font-medium"><span className="trazo">{s.cta}</span></a>
    </>
  )
}

/* ---------- Escritorio: una sola forma que se transforma ---------- */

interface Rect { w: number; h: number; x: number; y: number; r: number }

/** Las tres siluetas del escenario, centradas en (x, y) y en px del propio escenario. */
function shapes(W: number, H: number): Rect[] {
  const bw = Math.min(W * 0.88, H * 0.78 * (960 / 660))
  const ph = Math.min(H * 0.82, W * 0.95)
  const ah = Math.min(H * 0.68, W * 0.78)
  return [
    { w: bw, h: bw * (660 / 960), x: W / 2, y: H / 2, r: 10 },
    { w: ph * (390 / 800), h: ph, x: W / 2, y: H / 2, r: ph * 0.05 },
    { w: ah * 0.8, h: ah, x: W * 0.4, y: H * 0.43, r: 0 },
  ]
}
const clip = (s: Rect, W: number, H: number) =>
  `inset(${s.y - s.h / 2}px ${W - s.x - s.w / 2}px ${H - s.y - s.h / 2}px ${s.x - s.w / 2}px round ${s.r}px)`

function Cinematic() {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [active, setActive] = useState(0)

  useGSAP(() => {
    const el = stage.current!
    const place = () => {
      const S = shapes(el.clientWidth, el.clientHeight)
      el.querySelectorAll<HTMLElement>('.escena').forEach((n, i) => {
        gsap.set(n, { width: S[i].w, left: S[i].x - S[i].w / 2, top: S[i].y - S[i].h / 2 })
      })
    }
    place()
    ScrollTrigger.addEventListener('refreshInit', place)
    const shape = (i: number) => () => clip(shapes(el.clientWidth, el.clientHeight)[i], el.clientWidth, el.clientHeight)

    // Unidades = svh de scroll. Arranca 60 antes de fijarse; cada bloque mide 160.
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root.current, start: 'top 60%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
        onUpdate: (s) => {
          const u = s.progress * 440
          setStep(u < 222 ? 0 : u < 244 ? 1 : u < 266 ? 2 : 3)
          setActive(u < 175 ? 0 : u < 335 ? 1 : 2)
        },
      },
    })
    const site = buildSite(gsap, el)
    tl.add(site.duration(100), 8)
      .fromTo('.forma', { clipPath: shape(0) }, { clipPath: shape(1), duration: 46, ease: 'power2.inOut' }, 150)
      .to('.panel', { backgroundColor: PANEL[1], duration: 30 }, 158)
      .fromTo('.escena-1', { yPercent: 125 }, { yPercent: 0, duration: 40, ease: 'power2.inOut' }, 152)
      .to('.escena-0', { yPercent: -14, duration: 40 }, 150)
      .set('.escena-0', { autoAlpha: 0 }, 196)
      .fromTo('.forma', { clipPath: shape(1) }, { clipPath: shape(2), duration: 46, ease: 'power2.inOut', immediateRender: false }, 312)
      .to('.panel', { backgroundColor: PANEL[2], duration: 30 }, 320)
      .fromTo('.escena-2', { yPercent: 170 }, { yPercent: 0, duration: 42, ease: 'power2.inOut' }, 312)
      .set('.escena-1', { autoAlpha: 0 }, 358)
      .from('.a-historia', { xPercent: 130, duration: 34, ease: 'power2.out' }, 346)
      .from('.a-grafica', { yPercent: 130, duration: 34, ease: 'power2.out' }, 356)
      .fromTo('.a-linea', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 34 }, 384)
      .from('.a-punto', { opacity: 0, stagger: 4, duration: 6 }, 384)
      .set({}, {}, 440)
    return () => ScrollTrigger.removeEventListener('refreshInit', place)
  }, { scope: root })

  return (
    <div ref={root} className="relative grid grid-cols-[43fr_57fr]">
      <div>
        {SERVICES.map((s) => (
          <div key={s.n} className="h-[160svh]">
            <article className="marco sticky top-0 flex h-svh flex-col justify-center"><Copy s={s} /></article>
          </div>
        ))}
      </div>
      <div>
        <div className="panel sticky top-0 h-svh overflow-clip" style={{ backgroundColor: PANEL[0] }}>
          <div ref={stage} className="absolute inset-0">
            <div className="a-historia absolute right-[7%] top-[9%] w-[24%]" inert><Fit w={360} h={640}><AdStory /></Fit></div>
            <div className="forma absolute inset-0 bg-[#F6E2CF]">
              <div className="escena escena-0 absolute" inert><Fit w={960} h={660}><ViveroSite /></Fit></div>
              <div className="escena escena-1 absolute" inert={active !== 1}><Fit w={390} h={800}><ViveroBooking step={step} /></Fit></div>
              <div className="escena escena-2 absolute" inert><Fit w={560} h={700}><AdMain /></Fit></div>
            </div>
            <div className="a-grafica absolute bottom-[7%] right-[7%] w-[46%]"><Fit w={520} h={330}><AdChart /></Fit></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Celular y movimiento reducido: tres escenas en su propio panel ---------- */

function Stacked() {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const web = root.current!.querySelector('.m-web')!
      ScrollTrigger.create({ trigger: web, start: 'top 80%', end: 'top 8%', scrub: 0.5, animation: buildSite(gsap, web) })
      gsap.timeline({ scrollTrigger: { trigger: '.m-ads', start: 'top 75%', end: 'top 5%', scrub: 0.5 } })
        .from('.a-principal', { clipPath: 'inset(100% 0% 0% 0%)' }, 0)
        .from('.a-historia', { xPercent: 120 }, 0.25)
        .from('.a-grafica', { yPercent: 60, autoAlpha: 0 }, 0.45)
        .fromTo('.a-linea', { strokeDashoffset: 1 }, { strokeDashoffset: 0 }, 0.9)
        .from('.a-punto', { opacity: 0, stagger: 0.1, duration: 0.2 }, 0.9)
      gsap.from('.m-tel', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: '.m-app', start: 'top bottom', end: 'top 15%', scrub: 0.3 } })
    })
  }, { scope: root })

  return (
    <div ref={root}>
      {SERVICES.map((s, i) => (
        <article key={s.n} className="lg:grid lg:grid-cols-2">
          <div className="marco pb-10 pt-20 lg:self-center"><Copy s={s} /></div>
          <div className="overflow-clip" style={{ backgroundColor: PANEL[i] }}>
            {i === 0 && <div className="m-web -mr-[28%] py-14 pl-5 sm:mr-0 sm:px-10" inert><Fit w={960} h={660}><ViveroSite /></Fit></div>}
            {i === 1 && <div className="m-app flex justify-center py-14"><div className="m-tel w-[min(78vw,350px)] overflow-clip rounded-[36px] border-[7px] border-carbon bg-carbon"><Fit w={390} h={800}><ViveroBooking /></Fit></div></div>}
            {i === 2 && (
              <div className="m-ads relative mx-auto aspect-[10/13] w-full max-w-[640px] overflow-clip">
                <div className="a-principal absolute left-5 top-12 w-[62%]" inert><Fit w={560} h={700}><AdMain /></Fit></div>
                <div className="a-historia absolute right-5 top-20 w-[33%]" inert><Fit w={360} h={640}><AdStory /></Fit></div>
                <div className="a-grafica absolute bottom-8 left-5 w-[72%]"><Fit w={520} h={330}><AdChart /></Fit></div>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}

export function Services() {
  const cinematic = useMedia(CINEMATIC)
  return (
    <section id="servicios" aria-label="Servicios" className="relative z-10 bg-papel">
      <h2 className="sr-only">Servicios</h2>
      {cinematic ? <Cinematic /> : <Stacked />}
    </section>
  )
}
