import { useState } from 'react'
import { Picture } from '../components/Picture'

const SERVICES = [['Corte', 30], ['Corte y barba', 50], ['Solo barba', 25]] as const
const BARBERS = ['Beto', 'Iván', 'Chuy']
const SLOTS: Record<string, string[]> = { Beto: ['12:00', '12:30', '14:00', '16:30'], Iván: ['11:30', '13:00', '15:00', '18:00'], Chuy: ['13:30', '14:30', '17:00', '19:00'] }

/** Microapp de turnos. Se diseñó para teléfono: 390 de ancho. */
export function TurnexDemo({ initial = false }: { initial?: boolean }) {
  const [service, setService] = useState(1)
  const [barber, setBarber] = useState('Iván')
  const [slot, setSlot] = useState<string | null>('13:00')
  const [done, setDone] = useState(initial)
  const on = 'bg-[#E8FF3A] text-[#101113]'
  const off = 'bg-[#24262a] hover:bg-[#303338]'
  return (
    <div className="relative h-full min-h-[780px] overflow-clip bg-[#17181A] font-turnex text-[#F3F3EE]">
      <div className="flex h-full min-h-[780px] flex-col px-5 pb-6 pt-7">
        <p className="text-[42px] font-bold leading-none tracking-[-0.06em]">turnex</p>
        <div role="group" aria-label="Servicio" className="mt-7">
          {SERVICES.map(([n, m], i) => (
            <button key={n} type="button" aria-pressed={i === service} onClick={() => setService(i)} className={`mb-1.5 flex h-[58px] w-full items-center justify-between rounded-[6px] px-4 text-[18px] font-medium transition-colors duration-200 ${i === service ? on : off}`}><span>{n}</span><span className="text-[15px] font-normal">{m} min</span></button>
          ))}
        </div>
        <div role="group" aria-label="Barbero" className="mt-5 grid grid-cols-3 gap-1.5">
          {BARBERS.map((b) => (
            <button key={b} type="button" aria-pressed={b === barber} onClick={() => { setBarber(b); setSlot(null) }} className={`flex h-[104px] flex-col justify-between rounded-[6px] p-3 text-left transition-colors duration-200 ${b === barber ? on : off}`}><span className="text-[38px] font-bold leading-none tracking-[-0.05em]">{b[0]}</span><span className="text-[16px]">{b}</span></button>
          ))}
        </div>
        <div role="group" aria-label={`Horarios de ${barber}`} className="mt-5 grid grid-cols-2 gap-1.5">
          {SLOTS[barber].map((s) => (
            <button key={s} type="button" aria-pressed={s === slot} onClick={() => setSlot(s)} className={`h-[58px] rounded-[6px] text-[21px] font-medium tabular-nums transition-colors duration-200 ${s === slot ? on : off}`}>{s}</button>
          ))}
        </div>
        <button type="button" disabled={!slot} onClick={() => setDone(true)} className="mt-auto h-[62px] rounded-[6px] bg-[#F3F3EE] text-[18px] font-bold text-[#101113] transition-opacity disabled:opacity-40">{slot ? 'Tomar turno' : 'Elige una hora'}</button>
      </div>
      <div inert={!done} className={`absolute inset-0 flex flex-col bg-[#E8FF3A] text-[#101113] transition-transform duration-700 ease-corte ${done ? '' : 'translate-y-full'}`}>
        <div className="relative h-[36%] shrink-0 overflow-clip"><Picture name="turnex" alt="" sizes="400px" className="size-full object-cover object-[50%_38%]" /></div>
        <div className="flex flex-1 flex-col px-5 pb-6 pt-5">
          <p className="text-[18px]">Tu turno con {barber}</p>
          <p className="mt-1 text-[122px] font-bold leading-[0.84] tracking-[-0.09em] tabular-nums">{slot ?? '13:00'}</p>
          <p className="mt-5 text-[18px]">{SERVICES[service][0]}, {SERVICES[service][1]} minutos.<br />Te avisamos cuando falten 20.</p>
          <button type="button" onClick={() => setDone(false)} className="mt-auto h-[62px] rounded-[6px] bg-[#101113] text-[18px] font-bold text-[#F3F3EE]">Cambiar turno</button>
        </div>
      </div>
    </div>
  )
}
