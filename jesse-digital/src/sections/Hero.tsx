import { useRef } from 'react'
import { ChromeMonogram } from '../components/ChromeMonogram'
import { Magnetic } from '../components/Magnetic'
import { gsap, MOTION_OK, scrollToTarget, useGSAP } from '../lib/motion'

const Word = ({ children }: { children: string }) => (
  <span className="mascara"><span className="palabra">{children}</span></span>
)

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const progress = useRef(0)

  useGSAP(() => {
    gsap.matchMedia().add({ ok: MOTION_OK, wide: '(min-width: 1024px)' }, (ctx) => {
      const { ok, wide } = ctx.conditions as { ok: boolean; wide: boolean }
      if (!ok) return

      // Entrada: marca, título y pieza. Menos de dos segundos en total.
      const trazo = document.querySelector('.marca path')
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      if (window.scrollY < 40) {
        tl.fromTo(trazo, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 0)
          .from('.palabra', { yPercent: 125, duration: 1.15, stagger: 0.085 }, 0.1)
          .from('.pieza', { autoAlpha: 0, y: 60, scale: 0.94, duration: 1.5 }, 0.3)
          .from('.hero-in', { autoAlpha: 0, y: 18, duration: 0.8, stagger: 0.08 }, 0.75)
      }

      // Salida: cada plano se va a su ritmo mientras la siguiente sección cubre el hero.
      const out = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root.current!.parentElement,
          start: 'top top',
          end: () => `+=${window.innerHeight}`,
          scrub: true,
          onUpdate: (s) => { progress.current = s.progress },
        },
      })
      out
        .to('.linea-1', { xPercent: wide ? -9 : 0, yPercent: wide ? -30 : -18, scale: wide ? 0.86 : 0.94 }, 0)
        .to('.linea-2', { xPercent: wide ? 7 : 0, yPercent: wide ? -70 : -30, scale: wide ? 0.86 : 0.94 }, 0)
        .to('.plano-pieza', { yPercent: -22, scale: 1.12 }, 0)
        .to('.plano-texto', { y: -160, autoAlpha: 0, duration: 0.45 }, 0)
    })
  }, { scope: root })

  return (
    <section ref={root} id="inicio" aria-labelledby="titulo" className="sticky top-0 h-svh min-h-[560px] overflow-clip bg-papel">
      <div className="marco relative flex h-full flex-col justify-end pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:justify-between lg:pb-[2.9vw] lg:pt-20">
        {/* En celular ocupa el espacio libre sobre el título; en escritorio flota entre las dos líneas. */}
        <div className="plano-pieza pointer-events-none relative z-10 -mr-4 ml-[9%] -mb-[2svh] mt-14 min-h-0 flex-1 lg:absolute lg:left-[27vw] lg:right-0 lg:top-[8svh] lg:m-0 lg:h-full">
          <ChromeMonogram className="pieza absolute inset-0" progress={progress} />
        </div>

        <h1 id="titulo" className="text-[min(21.5vw,11.3svh)] font-medium leading-[0.86] tracking-[-0.06em] lg:contents lg:text-[length:inherit]">
          <span className="linea-1 block origin-left whitespace-nowrap lg:text-[min(12.5vw,21.5svh)] lg:leading-[0.86] lg:tracking-[-0.05em] lg:[word-spacing:-0.07em]">
            <Word>Hacemos</Word> <br className="lg:hidden" /><Word>que</Word> <Word>tu</Word>{' '}
          </span>
          <span className="linea-2 block whitespace-nowrap lg:relative lg:z-20 lg:order-last lg:origin-right lg:text-right lg:text-[min(12.5vw,21.5svh)] lg:leading-[0.86] lg:tracking-[-0.05em] lg:[word-spacing:-0.07em]">
            <Word>negocio</Word> <br className="lg:hidden" /><Word>destaque.</Word>
          </span>
        </h1>

        <div className="plano-texto relative z-20 mt-5 lg:mt-0 lg:max-w-[25rem]">
          <p className="hero-in text-cuerpo max-lg:leading-snug">Diseñamos páginas web, microapps y campañas publicitarias que conectan tu negocio con nuevos clientes.</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mt-7">
            <div className="hero-in">
              <Magnetic>
                <button type="button" onClick={() => scrollToTarget('#contacto')} className="min-h-12 rounded-full bg-azul px-6 font-medium text-white transition-[background-color,scale] duration-300 hover:bg-carbon active:scale-[0.97]">Hablemos de tu proyecto</button>
              </Magnetic>
            </div>
            <div className="hero-in">
              <a href="#proyectos" onClick={(e) => { e.preventDefault(); scrollToTarget('#proyectos') }} className="inline-flex min-h-11 items-center font-medium"><span className="trazo">Explorar trabajos</span></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
