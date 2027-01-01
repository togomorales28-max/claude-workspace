import { useLayoutEffect, useRef, type ReactNode } from 'react'

interface Props {
  /** Ancho y alto de diseño en px. El contenido se escala para llenar el ancho del contenedor. */
  w: number
  h?: number
  className?: string
  children: ReactNode
}

/** Lienzo de tamaño fijo que escala con su contenedor: las maquetas nunca se descuadran. */
export function Fit({ w, h, className = '', children }: Props) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const o = outer.current!
    const fit = () => {
      const k = o.clientWidth / w
      inner.current!.style.transform = `scale(${k})`
      if (!h) inner.current!.style.height = `${o.clientHeight / k}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(o)
    return () => ro.disconnect()
  }, [w, h])
  return (
    <div ref={outer} className={`relative overflow-clip ${className}`} style={h ? { aspectRatio: `${w} / ${h}` } : undefined}>
      <div ref={inner} className="absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width: w, height: h }}>{children}</div>
    </div>
  )
}
