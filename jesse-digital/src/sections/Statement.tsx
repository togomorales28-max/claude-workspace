import { useRef } from 'react'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

const A = 'Tu negocio tiene algo que lo hace diferente.'.split(' ')
const B = 'Nosotros hacemos que'.split(' ')

export function Statement() {
  const root = useRef<HTMLElement>(null)
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo('.luz', { opacity: 0.16 }, {
        opacity: 1,
        ease: 'none',
        stagger: 0.5,
        scrollTrigger: { trigger: '.frase', start: 'top 72%', end: 'bottom 58%', scrub: 0.4 },
      })
    })
  }, { scope: root })

  const words = (list: string[]) => list.map((w, i) => <span key={i}><span className="luz inline-block">{w}</span> </span>)
  return (
    <section ref={root} aria-label="Lo que hacemos" className="relative z-10 bg-carbon text-papel">
      <div className="marco flex min-h-[115svh] lg:min-h-[135svh] items-center py-[22svh]">
        <p className="frase w-full text-[clamp(3.1rem,14.6vw,5.5rem)] lg:text-[clamp(5rem,9.1vw,11.5rem)] font-medium leading-[0.95] tracking-[-0.055em]">
          <span className="block lg:max-w-[11ch]">{words(A)}</span>
          <span className="mt-[0.7em] block lg:ml-[33vw]">
            {words(B)}
            <span className="luz inline-block whitespace-nowrap text-azul">se vea.</span>
          </span>
        </p>
      </div>
    </section>
  )
}
