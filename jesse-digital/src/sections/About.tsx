import { useRef } from 'react'
import { Lines } from '../components/Lines'
import { Picture } from '../components/Picture'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

const TRADES = [
  ['salones de belleza', 'taquerías', 'refaccionarias', 'consultorios', 'florerías'],
  ['barberías', 'herrerías', 'veterinarias', 'papelerías', 'talleres mecánicos'],
]

const VALUES = [
  ['Te contesta quien diseña.', 'Sin intermediarios. La persona que te escucha es la misma que hace el trabajo.'],
  ['Hablamos claro.', 'Sin tecnicismos. Sabes qué estamos haciendo, cuánto falta y por qué.'],
  ['Empezamos por tu negocio.', 'Primero entendemos qué vendes y a quién. El diseño sale de ahí, no de una plantilla.'],
]

export function About() {
  const root = useRef<HTMLElement>(null)

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.utils.toArray<HTMLElement>('.cinta').forEach((el, i) => {
        gsap.fromTo(el, { xPercent: i ? -34 : 0 }, { xPercent: i ? 0 : -34, ease: 'none', scrollTrigger: { trigger: '.cintas', start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      })

      // Las lomas suben, el nombre se asoma detrás y la cámara entra a la casa azul.
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.lomas', start: 'top 80%', end: 'top top', scrub: true } })
        .from('.maqueta', { yPercent: 32 }, 0)
        .from('.nogales', { yPercent: 130 }, 0)
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.lomas', start: 'top top', end: 'bottom bottom', scrub: true } })
        .to('.nogales', { yPercent: -60, autoAlpha: 0, duration: 0.42 }, 0.08)
        .to('.pie-maqueta', { autoAlpha: 0, duration: 0.12 }, 0.08)
        .to('.maqueta-zoom', { scale: 46, duration: 0.8, ease: 'power3.in' }, 0.08)
        .to('.tinta', { autoAlpha: 1, duration: 0.14 }, 0.72)
        .set({}, {}, 1)
    })
  }, { scope: root })

  return (
    <section ref={root} id="nosotros" aria-labelledby="nosotros-titulo" className="relative z-10 bg-papel">
      <div className="cintas overflow-clip pt-28 lg:pt-44">
        <p className="sr-only">Creamos para {TRADES.flat().join(', ')} y más negocios.</p>
        {TRADES.map((row, i) => (
          <p key={i} aria-hidden="true" className={`cinta flex w-max gap-[0.55em] whitespace-nowrap text-[clamp(3.2rem,8vw,10rem)] font-medium leading-[1.1] tracking-[-0.055em] ${i ? 'text-[#868683]' : ''}`}>
            {[...row, ...row, ...row].map((t, j) => <span key={j}>{t}</span>)}
          </p>
        ))}
      </div>

      <div className="marco pb-[10svh] pt-28 lg:pt-48">
        <Lines as="h2" className="-ml-[0.04em] text-grande lg:max-w-[14ch]"><span id="nosotros-titulo">Somos un estudio digital familiar de Nogales, Sonora.</span></Lines>
        <div className="mt-14 lg:ml-[41vw] lg:mt-20">
          <Lines className="max-w-[24ch] text-medio font-medium">Trabajamos directamente contigo para entender tu negocio y crear soluciones que realmente te sirvan.</Lines>
          <dl className="mt-16 grid gap-9 lg:mt-24">
            {VALUES.map(([t, d]) => (
              <div key={t} className="grid gap-1 sm:grid-cols-[17rem_1fr] sm:gap-8">
                <dt className="text-cuerpo font-medium">{t}</dt>
                <dd className="max-w-[40ch] text-cuerpo text-gris-tinta">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="lomas relative motion-safe:h-[290svh]">
        <div className="sticky top-0 h-svh overflow-clip">
          <p aria-hidden="true" className="nogales absolute inset-x-0 top-[36svh] sm:top-[14svh] text-center text-[min(25.5vw,40svh)] font-medium leading-[0.9] tracking-[-0.055em] lg:top-[1svh]">Nogales</p>
          <div className="maqueta absolute inset-x-0 bottom-0 lg:bottom-[clamp(-12vw,calc(100svh_-_62vw),0px)]">
            <div className="maqueta-zoom relative left-1/2 -ml-[calc(60%*var(--k))] w-[calc(100%*var(--k))] origin-[61.4%_70%] [--k:2.35] sm:[--k:1.6] lg:-ml-[50%] lg:[--k:1]">
              <Picture
                name="nogales"
                alt="Maqueta blanca de las lomas de Nogales llenas de casas con tinacos; una sola casa es azul y tiene la luz encendida"
                sizes="(min-width: 1024px) 100vw, 235vw"
                className="block aspect-[2160/1125] w-full max-w-none"
              />
              {/* Mismo encuadre a 4.5× para que el acercamiento llegue nítido. */}
              <Picture name="casa" alt="" className="absolute left-[54.5%] top-[54%] h-[22%] w-[11%] max-w-none" />
            </div>
          </div>
          <p className="pie-maqueta absolute bottom-5 left-5 max-w-[22ch] bg-papel px-3 py-2 font-medium leading-snug lg:bottom-8 lg:left-[clamp(1.25rem,2.3vw,2.75rem)]">En algún lugar entre estas lomas está tu próximo sitio web.</p>
          <div className="tinta invisible absolute inset-0 bg-azul opacity-0" />
        </div>
      </div>
    </section>
  )
}
