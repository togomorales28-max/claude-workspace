import { useState } from 'react'
import { Picture } from '../components/Picture'

const STYLES = ['Recto', 'Voluta', 'Lanza'] as const
const FINISH = { Negro: '#171616', Óxido: '#8c3a1f', Verde: '#2c4435' } as const
type Style = (typeof STYLES)[number]
type Finish = keyof typeof FINISH

/** Voluta en espiral centrada en (x, y). */
function spiral(x: number, y: number, sx: number, sy: number) {
  const pts: string[] = []
  for (let i = 0; i <= 44; i++) {
    const t = i / 44
    const a = t * Math.PI * 3.1
    const r = 27 * (1 - t) ** 0.85 + 4
    pts.push(`${(x + sx * r * Math.cos(a)).toFixed(1)} ${(y + sy * r * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join('L')}`
}

function Gate({ style, color, arch }: { style: Style; color: string; arch: boolean }) {
  const top = (x: number) => (arch ? 74 - 44 * Math.sqrt(Math.max(0, 1 - ((x - 200) / 160) ** 2)) : 74)
  const bars = Array.from({ length: 15 }, (_, i) => 40 + i * (320 / 14)).filter((_, i) => i && i < 14 && i !== 7)
  return (
    <svg viewBox="0 0 400 480" role="img" aria-label={`Portón estilo ${style.toLowerCase()}${arch ? ' con arco' : ''}`} className="h-full w-full" fill="none" stroke={color} style={{ transition: 'stroke 0.5s' }}>
      <g strokeWidth="12">
        <path d={arch ? 'M40 470V74A160 44 0 0 1 360 74V470' : 'M40 470V74H360V470'} />
        <path d={`M193 470V${top(193)}M207 470V${top(207)}`} strokeWidth="9" />
        <path d="M40 446H360M40 318H360M40 158H360" strokeWidth="9" />
      </g>
      <g strokeWidth="5">
        {bars.map((x) => <path key={x} d={`M${x} 446V${style === 'Lanza' ? top(x) - 14 : top(x)}`} />)}
      </g>
      {style === 'Voluta' && (
        <g key="v" strokeWidth="7" strokeLinecap="round">
          {[82, 153, 247, 318].map((x, i) => [205, 271].map((y, j) => <path key={`${x}${y}`} d={spiral(x, y, i % 2 ? -1 : 1, j ? -1 : 1)} pathLength={1} strokeDasharray={1} className="animate-[forjar_1s_var(--ease-firme)_both]" />))}
        </g>
      )}
      {style === 'Lanza' && <g key="l" fill={color} stroke="none">{bars.map((x) => <path key={x} d={`M${x} ${top(x) - 42}l8 22-8 12-8-12z`} className="animate-[subir_0.6s_var(--ease-firme)_both]" />)}</g>}
      <rect x="186" y="296" width="28" height="44" rx="3" fill="#b3241f" stroke="none" />
    </svg>
  )
}

/** `taller` muestra solo el configurador (para la maqueta de la galería). */
export function RojoDemo({ taller = false }: { taller?: boolean }) {
  const [style, setStyle] = useState<Style>('Voluta')
  const [finish, setFinish] = useState<Finish>('Negro')
  const [arch, setArch] = useState(true)
  const opt = (on: boolean) => `min-h-11 border-b-[3px] px-1 text-[17px] transition-colors duration-300 ${on ? 'border-[#b3241f]' : 'border-transparent opacity-70 hover:opacity-100'}`
  return (
    <div className="@container min-h-full bg-[#EDE6DC] font-sans text-[#171616]">
      <div className={`flex items-center justify-between px-5 py-4 text-[15px] font-medium @3xl:px-9 ${taller ? 'bg-[#b3241f] text-[#EDE6DC]' : ''}`}>
        <span className="font-rojo text-[22px] uppercase leading-none">Rojo Iron Works</span>
        <span className="hidden gap-8 @3xl:flex"><span>Portones</span><span>Barandales</span><span>Protecciones</span></span>
      </div>
      {!taller && <div className="relative">
        <div className="relative aspect-[4/5] overflow-clip @3xl:aspect-[16/9]">
          <Picture name="rojo" alt="Portón de hierro forjado negro con volutas que proyecta su sombra sobre un muro claro" sizes="70vw" className="size-full object-cover object-[64%_50%] @3xl:object-[50%_45%]" />
        </div>
        <p className="absolute bottom-0 left-0 bg-[#b3241f] px-5 pb-4 pt-5 font-rojo text-[15cqw] uppercase leading-[0.9] text-[#EDE6DC] @3xl:px-9 @3xl:text-[9.6cqw]">Hierro<br />con oficio</p>
      </div>}
      <div className="grid items-center gap-8 px-5 py-12 @3xl:grid-cols-2 @3xl:px-9 @3xl:py-16">
        <div className="mx-auto h-[min(62vh,480px)] w-full max-w-[400px]"><Gate style={style} color={FINISH[finish]} arch={arch} /></div>
        <div>
          <p className="font-rojo text-[40px] uppercase leading-[0.95] @3xl:text-[56px]">Arma tu portón</p>
          <div role="group" aria-label="Estilo" className="mt-7 flex gap-6">{STYLES.map((s) => <button key={s} type="button" aria-pressed={s === style} onClick={() => setStyle(s)} className={opt(s === style)}>{s}</button>)}</div>
          <div role="group" aria-label="Acabado" className="mt-3 flex gap-6">
            {(Object.keys(FINISH) as Finish[]).map((f) => <button key={f} type="button" aria-pressed={f === finish} onClick={() => setFinish(f)} className={`${opt(f === finish)} flex items-center gap-2`}><span className="size-4" style={{ background: FINISH[f] }} />{f}</button>)}
          </div>
          <div role="group" aria-label="Remate" className="mt-3 flex gap-6">
            <button type="button" aria-pressed={arch} onClick={() => setArch(true)} className={opt(arch)}>Con arco</button>
            <button type="button" aria-pressed={!arch} onClick={() => setArch(false)} className={opt(!arch)}>Plano</button>
          </div>
          <p className="mt-8 border-t border-[#17161640] pt-5 text-[18px]" aria-live="polite">Portón {style.toLowerCase()}, acabado {finish.toLowerCase()}, remate {arch ? 'con arco' : 'plano'}. Así llegaría la solicitud de presupuesto al taller.</p>
        </div>
      </div>
    </div>
  )
}
