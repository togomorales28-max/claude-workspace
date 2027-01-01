import { useState } from 'react'
import { Picture } from '../components/Picture'

const ITEMS = [
  { id: 'mop', name: 'Trapeador de hilo', size: 'Mango de 1.20 m', cat: 'Pisos', bg: '#F98BA6' },
  { id: 'jug', name: 'Cloro', size: 'Galón', cat: 'Líquidos', bg: '#FFC51F' },
  { id: 'spray', name: 'Multiusos', size: '650 ml', cat: 'Líquidos', bg: '#FFFFFF' },
  { id: 'bucket', name: 'Cubeta', size: '12 litros', cat: 'Pisos', bg: '#7FD6CB' },
  { id: 'bottle', name: 'Limpiador de pino', size: '1 litro', cat: 'Líquidos', bg: '#FFC51F' },
  { id: 'sponge', name: 'Fibra con esponja', size: 'Pieza', cat: 'Cocina', bg: '#1E4FD8' },
  { id: 'soap', name: 'Jabón en barra', size: '400 g', cat: 'Cocina', bg: '#7FD6CB' },
] as const
const CATS = ['Todo', 'Pisos', 'Líquidos', 'Cocina']

export function MaryMopDemo() {
  const [cat, setCat] = useState('Todo')
  const [cart, setCart] = useState<Record<string, number>>({ mop: 1, spray: 2 })
  const total = Object.values(cart).reduce((a, b) => a + b, 0)
  const add = (id: string, n: number) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + n) }))
  const shown = ITEMS.filter((i) => cat === 'Todo' || i.cat === cat)
  return (
    <div className="@container relative min-h-full bg-[#FFF8E6] font-sans text-[#0d3b36]">
      <div className="bg-[#0B7D6F] px-5 pb-3 pt-5 @3xl:px-8">
        <p className="font-mop text-[17.5cqw] leading-[0.85] tracking-[-0.03em] text-[#FFF8E6] @3xl:text-[14cqw]">Mary’Mop</p>
        <div role="group" aria-label="Categoría" className="mt-5 flex gap-6 text-[17px] font-medium text-white">
          {CATS.map((c) => <button key={c} type="button" aria-pressed={c === cat} onClick={() => setCat(c)} className={`min-h-11 border-b-4 transition-colors ${c === cat ? 'border-[#FFC51F]' : 'border-transparent'}`}>{c}</button>)}
        </div>
      </div>
      <ul className="grid grid-cols-2 @3xl:grid-cols-4">
        {shown.map((p, i) => (
          <li key={p.id} className={`group/p relative flex flex-col ${cat === 'Todo' && i === 0 ? 'col-span-2 row-span-2' : ''}`} style={{ background: p.bg, color: p.bg === '#1E4FD8' ? '#fff' : undefined }}>
            <div className="flex min-h-[150px] flex-1 items-center justify-center p-3">
              <Picture name={`p-${p.id}`} alt={p.name} sizes="30vw" className={`w-auto transition-transform duration-500 ease-firme group-hover/p:-rotate-3 group-hover/p:scale-105 ${cat === 'Todo' && i === 0 ? 'max-h-[460px] w-[92%] object-contain' : 'h-[170px] object-contain @3xl:h-[200px]'}`} />
            </div>
            <div className="flex items-end justify-between gap-2 px-4 pb-4">
              <p className="text-[17px] font-medium leading-tight">{p.name}<span className="block text-[15px] font-normal">{p.size}</span></p>
              <span className="flex shrink-0 items-center rounded-full bg-[#0d3b36] text-white">
                {!!cart[p.id] && <><button type="button" aria-label={`Quitar ${p.name}`} onClick={() => add(p.id, -1)} className="size-11 text-xl">−</button><span className="w-4 text-center tabular-nums">{cart[p.id]}</span></>}
                <button type="button" aria-label={`Agregar ${p.name}`} onClick={() => add(p.id, 1)} className="size-11 text-xl">+</button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="sticky bottom-0 flex items-center justify-between bg-[#0d3b36] px-5 py-4 text-[18px] font-medium text-white @3xl:px-8" aria-live="polite"><span>Tu pedido</span><span>{total} {total === 1 ? 'pieza' : 'piezas'}</span></p>
    </div>
  )
}
