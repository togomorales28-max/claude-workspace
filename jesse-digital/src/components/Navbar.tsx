import { useEffect, useRef, useState } from 'react'
import { gsap, lockScroll, scrollToTarget, useGSAP } from '../lib/motion'
import { Monogram } from './Monogram'
import { site } from '../config/site'

const LINKS = [
  ['Servicios', '#servicios'],
  ['Proyectos', '#proyectos'],
  ['Nosotros', '#nosotros'],
  ['Contacto', '#contacto'],
] as const

export function Navbar() {
  const bar = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const [solid, setSolid] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setSolid(y > window.innerHeight * 0.5)
      if (Math.abs(y - last) < 6) return
      setHidden(y > last && y > 120)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const { contextSafe } = useGSAP({ scope: menu })

  const openMenu = contextSafe(() => {
    menu.current!.showModal()
    lockScroll(true)
    setOpen(true)
    gsap.fromTo(menu.current, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' })
    gsap.fromTo('.menu-item', { yPercent: 120 }, { yPercent: 0, duration: 0.8, stagger: 0.06, delay: 0.3, ease: 'power4.out' })
    gsap.fromTo('.menu-pie', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.7 })
  })

  const closeMenu = contextSafe((target?: string) => {
    lockScroll(false)
    setOpen(false)
    if (target) scrollToTarget(target, true)
    gsap.to(menu.current, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.55, ease: 'expo.inOut', onComplete: () => menu.current?.close() })
  })

  return (
    <>
      <header
        ref={bar}
        onFocusCapture={() => setHidden(false)}
        className={`fixed inset-x-0 top-0 z-40 transition-[translate,background-color] duration-500 ease-firme ${hidden ? '-translate-y-full' : ''} ${solid ? 'bg-papel' : ''}`}
      >
        <nav aria-label="Principal" className="marco flex h-16 items-center justify-between lg:h-20">
          <a href="#inicio" onClick={(e) => { e.preventDefault(); scrollToTarget(0) }} className="nav-in flex min-h-11 items-center gap-2.5 text-lg font-medium tracking-[-0.03em]">
            <Monogram className="marca h-6 w-auto" />
            {site.name}
          </a>
          <ul className="hidden gap-9 lg:flex">
            {LINKS.map(([label, href]) => (
              <li key={href} className="nav-in">
                <a href={href} onClick={(e) => { e.preventDefault(); scrollToTarget(href) }} className="trazo-oculto">{label}</a>
              </li>
            ))}
          </ul>
          <button type="button" onClick={openMenu} aria-expanded={open} aria-haspopup="dialog" className="nav-in -mr-3 min-h-11 px-3 font-medium lg:hidden">Menú</button>
        </nav>
      </header>

      <dialog
        ref={menu}
        aria-label="Menú"
        onCancel={(e) => { e.preventDefault(); closeMenu() }}
        className="m-0 h-dvh max-h-none w-full max-w-none flex-col justify-between bg-azul pb-[max(1.5rem,env(safe-area-inset-bottom))] text-papel open:flex"
      >
        <div className="marco flex h-16 shrink-0 items-center justify-between">
          <Monogram className="h-6 w-auto" />
          <button type="button" onClick={() => closeMenu()} className="-mr-3 min-h-11 px-3 font-medium">Cerrar</button>
        </div>
        <ul className="marco">
          {LINKS.map(([label, href]) => (
            <li key={href} className="overflow-clip">
              <a href={href} onClick={(e) => { e.preventDefault(); closeMenu(href) }} className="menu-item block py-[0.06em] text-[min(17vw,12svh)] font-medium leading-none tracking-[-0.055em]">{label}</a>
            </li>
          ))}
        </ul>
        <p className="menu-pie marco text-cuerpo">Estudio digital familiar.<br />{site.city}</p>
      </dialog>
    </>
  )
}
