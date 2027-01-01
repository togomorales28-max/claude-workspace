import { useState } from 'react'
import { Picture } from '../components/Picture'

const MENU = {
  Color: [['Balayage', 'Aclarado a mano alzada, con matiz incluido.', '3 h'], ['Tinte completo', 'De raíz a puntas, con prueba de tono.', '2 h'], ['Retoque de raíz', 'Para mantener tu color parejo.', '1 h 15']],
  Corte: [['Corte y secado', 'Con diagnóstico antes de tocar la tijera.', '50 min'], ['Fleco', 'Ajuste rápido entre cortes.', '15 min'], ['Corte infantil', 'Hasta los 11 años.', '30 min']],
  Peinado: [['Novia', 'Incluye prueba previa.', '2 h'], ['Ondas', 'Para evento o sesión de fotos.', '45 min'], ['Recogido', 'Alto, bajo o trenzado.', '1 h']],
} as const
type Tab = keyof typeof MENU

export function VictoriaDemo() {
  const [tab, setTab] = useState<Tab>('Color')
  const [pick, setPick] = useState<string | null>(null)
  return (
    <div className="@container min-h-full bg-[#F7EEE9] font-sans text-[#3d0f1b]">
      <div className="relative bg-[#E9BDB7]">
        <div className="flex items-center justify-between px-5 py-4 text-[15px] @3xl:px-9 @3xl:py-6">
          <span className="font-victoria text-[22px]">V</span>
          <span className="hidden gap-8 @3xl:flex"><span>Servicios</span><span>Salón</span><span>Ubicación</span></span>
          <span className="font-medium">Reservar</span>
        </div>
        <p className="-mb-[0.03em] px-4 font-victoria text-[21cqw] leading-[0.82] tracking-[-0.045em] text-[#6d1a2d] @3xl:px-7">Victoria’s</p>
        <div className="relative ml-[18%] aspect-[16/10] overflow-clip @3xl:ml-[38%] @3xl:aspect-[16/11]">
          <Picture name="victoria" alt="Frascos ámbar, peine y espejo redondo sobre fondo rosa" sizes="60vw" className="size-full object-cover object-[50%_68%]" />
        </div>
        <p className="px-5 py-6 font-victoria text-[30px] leading-[1.05] tracking-[-0.02em] @3xl:absolute @3xl:bottom-9 @3xl:left-4 @3xl:w-[30%] @3xl:text-[40px]">Sales con el pelo que traías en la cabeza.</p>
      </div>
      <div className="grid gap-8 px-5 py-12 @3xl:grid-cols-[30%_1fr] @3xl:px-9 @3xl:py-20">
        <div role="group" aria-label="Tipo de servicio" className="flex gap-6 @3xl:flex-col @3xl:gap-1">
          {(Object.keys(MENU) as Tab[]).map((t) => (
            <button key={t} type="button" aria-pressed={t === tab} onClick={() => { setTab(t); setPick(null) }} className={`min-h-11 text-left font-victoria text-[27px] leading-none transition-opacity duration-300 @3xl:text-[50px] ${t === tab ? '' : 'opacity-60 hover:opacity-100'}`}>{t}</button>
          ))}
        </div>
        <ul>
          {MENU[tab].map(([name, note, time]) => (
            <li key={name} className="border-t border-[#3d0f1b40] last:border-b">
              <button type="button" aria-pressed={pick === name} onClick={() => setPick(pick === name ? null : name)} className={`flex w-full items-baseline justify-between gap-4 px-1 py-5 text-left transition-[background-color,color,padding] duration-500 ease-firme ${pick === name ? 'bg-[#6d1a2d] px-5 text-[#F7EEE9]' : 'hover:px-4'}`}>
                <span><span className="block font-victoria text-[25px]">{name}</span><span className="mt-1 block text-[16px]">{note}</span></span>
                <span className="shrink-0 tabular-nums">{time}</span>
              </button>
            </li>
          ))}
          <li className="pt-5 text-[16px]" aria-live="polite">{pick ? `Elegiste ${pick.toLowerCase()}. El siguiente paso sería escoger el día.` : 'Toca un servicio para empezar tu cita.'}</li>
        </ul>
      </div>
    </div>
  )
}
