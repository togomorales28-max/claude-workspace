import { useEffect, useMemo, useState } from 'react'
import { Picture } from '../components/Picture'

const HOURS = ['10:00', '11:30', '13:00', '16:00', '17:30', '19:00']
const FULL = new Set(['11:30'])
const wd = new Intl.DateTimeFormat('es-MX', { weekday: 'short' })
const long = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

function nextDays(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i + 1)
    return d
  })
}

/**
 * Microapp de reservas funcional (390×800). `step` deja que el scroll la recorra
 * (0 vacía, 1 día, 2 hora, 3 confirmada) hasta que alguien la toca.
 */
export function ViveroBooking({ step }: { step?: number }) {
  const days = useMemo(() => nextDays(5), [])
  const [touched, setTouched] = useState(false)
  const [day, setDay] = useState(0)
  const [hour, setHour] = useState<string | null>(null)
  const [people, setPeople] = useState(2)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (touched || step === undefined) return
    setDay(step >= 1 ? 2 : 0)
    setHour(step >= 2 ? '16:00' : null)
    setDone(step >= 3)
  }, [step, touched])

  const act = (fn: () => void) => () => { setTouched(true); fn() }

  return (
    <div className="relative flex h-[800px] w-[390px] flex-col overflow-clip bg-[#F6E2CF] text-[#2b2118]" onPointerDown={() => setTouched(true)}>
      <div className="relative h-[228px] shrink-0 overflow-clip">
        <Picture name="vivero-a" alt="" sizes="400px" className="size-full object-cover object-[62%_40%]" />
      </div>
      <div className="flex flex-1 flex-col px-6 pb-7 pt-5">
        <p className="font-vivero text-[31px] leading-[1.02] tracking-[-0.02em] text-[#1f4a31]">Taller: arma tu maceta</p>
        <fieldset className="mt-5">
          <legend className="text-[15px] font-medium">Elige un día</legend>
          <div className="mt-2 flex justify-between">
            {days.map((d, i) => (
              <button key={i} type="button" aria-pressed={i === day} onClick={act(() => { setDay(i); setHour(null) })} className={`flex h-[68px] w-[60px] flex-col items-center justify-center rounded-2xl transition-colors duration-300 ${i === day ? 'bg-[#1f4a31] text-white' : 'bg-[#ffffff80]'}`}>
                <span className="text-[13px]">{wd.format(d).replace('.', '')}</span>
                <span className="text-[23px] font-medium leading-tight"> {d.getDate()}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-5">
          <legend className="text-[15px] font-medium">Horario</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {HOURS.map((h) => (
              <button key={h} type="button" disabled={FULL.has(h)} aria-pressed={h === hour} onClick={act(() => setHour(h))} className={`h-[54px] rounded-xl text-[17px] font-medium transition-colors duration-300 disabled:text-[#8a7a68] disabled:line-through ${h === hour ? 'bg-[#1f4a31] text-white' : FULL.has(h) ? '' : 'bg-[#ffffff80]'}`}>{h}</button>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 flex items-center justify-between text-[15px] font-medium">
          <span>Personas</span>
          <span className="flex items-center gap-1 text-[19px]">
            <button type="button" aria-label="Quitar una persona" onClick={act(() => setPeople((p) => Math.max(1, p - 1)))} className="size-[54px] rounded-full bg-[#ffffff80]">−</button>
            <span className="w-9 text-center" aria-live="polite">{people}</span>
            <button type="button" aria-label="Agregar una persona" onClick={act(() => setPeople((p) => Math.min(6, p + 1)))} className="size-[54px] rounded-full bg-[#ffffff80]">+</button>
          </span>
        </div>
        <button type="button" disabled={!hour} onClick={act(() => setDone(true))} className="mt-auto h-[56px] rounded-full bg-[#1f4a31] text-[18px] font-medium text-white transition-colors duration-300 disabled:bg-[#d9bfa5] disabled:text-[#6b5846]">{hour ? `Apartar a las ${hour}` : 'Elige un horario'}</button>
      </div>

      <div inert={!done} className={`absolute inset-0 flex flex-col justify-between bg-[#1f4a31] px-7 pb-8 pt-16 text-[#F6E2CF] transition-[clip-path] duration-[900ms] ease-corte ${done ? '[clip-path:circle(140%_at_50%_92%)]' : '[clip-path:circle(0%_at_50%_92%)]'}`}>
        <div>
          <svg viewBox="0 0 64 64" className="w-[74px]" fill="none" stroke="currentColor" strokeWidth="5"><path d="M10 34 L26 50 L56 14" pathLength={1} strokeDasharray={1} strokeDashoffset={done ? 0 : 1} className="transition-[stroke-dashoffset] delay-500 duration-700" /></svg>
          <p className="mt-8 font-vivero text-[56px] leading-[0.95] tracking-[-0.03em]">Lugar apartado.</p>
          <p className="mt-6 text-[19px] leading-snug">{long.format(days[day]).replace(/^./, (c) => c.toUpperCase())}, {hour ?? '16:00'} h.<br />{people} {people === 1 ? 'persona' : 'personas'}.</p>
        </div>
        <button type="button" onClick={act(() => { setDone(false); setHour(null) })} className="h-[56px] rounded-full bg-[#F6E2CF] text-[18px] font-medium text-[#1f4a31]">Hacer otra reserva</button>
      </div>
    </div>
  )
}
