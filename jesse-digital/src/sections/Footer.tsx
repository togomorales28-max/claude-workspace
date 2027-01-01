import { site } from '../config/site'
import { scrollToTarget } from '../lib/motion'

const LINKS = ['Servicios', 'Proyectos', 'Nosotros', 'Contacto']

/** Permanece fijo al fondo; la última sección se levanta y lo descubre. */
export function Footer() {
  return (
    <footer
      onFocusCapture={(e) => { if (e.target.matches(':focus-visible')) window.scrollTo(0, document.body.scrollHeight) }}
      className="sticky bottom-0 z-0 flex min-h-[62svh] flex-col justify-between overflow-clip bg-carbon pt-10 text-papel lg:pt-14"
    >
      <div className="marco flex flex-col justify-between gap-8 sm:flex-row">
        <p className="text-cuerpo">Páginas web, microapps y campañas.<br />{site.city}.</p>
        <nav aria-label="Pie de página">
          <ul className="grid grid-cols-2 sm:flex sm:gap-x-7">
            {LINKS.map((l) => {
              const href = `#${l.toLowerCase()}`
              return <li key={l}><a href={href} onClick={(e) => { e.preventDefault(); scrollToTarget(href) }} className="inline-flex min-h-11 items-center"><span className="trazo">{l}</span></a></li>
            })}
          </ul>
        </nav>
      </div>
      <p aria-hidden="true" className="ml-[1.2vw] mt-16 whitespace-nowrap text-[18.9vw] font-medium leading-[0.8] tracking-[-0.05em] [word-spacing:-0.07em]">Jesse Digital</p>
      <div className="marco flex justify-between gap-6 pb-5 pt-[4.4vw] text-gris">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <button type="button" onClick={() => scrollToTarget(0)} className="-my-2.5 min-h-11 text-papel"><span className="trazo">Volver arriba</span></button>
      </div>
    </footer>
  )
}
