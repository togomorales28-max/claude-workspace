import { useEffect } from 'react'
import { Navbar } from './components/Navbar'
import { ScrollTrigger, startSmoothScroll } from './lib/motion'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { Projects } from './sections/Projects'
import { Services } from './sections/Services'
import { Statement } from './sections/Statement'

export default function App() {
  useEffect(() => {
    const stop = startSmoothScroll()
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return stop
  }, [])

  return (
    <>
      <a href="#contenido" className="fixed left-4 top-3 z-50 -translate-y-20 bg-carbon px-4 py-3 text-papel focus:translate-y-0">Saltar al contenido</a>
      <Navbar />
      <main id="contenido" tabIndex={-1} className="relative z-10">
        <div className="relative">
          <Hero />
          <Statement />
        </div>
        <Services />
        <Projects />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
