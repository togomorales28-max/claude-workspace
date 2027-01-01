import { Picture } from '../components/Picture'

/** Anuncio principal, 560×700. */
export function AdMain() {
  return (
    <div className="relative h-[700px] w-[560px] overflow-clip bg-[#1f4a31] text-[#F6E2CF]">
      <p className="absolute left-8 top-8 z-10 font-vivero text-[92px] leading-[0.86] tracking-[-0.04em]">Se te<br />olvidó<br />regarla.</p>
      <div className="absolute bottom-[104px] left-0 right-0 top-[290px] overflow-clip"><Picture name="vivero-a" alt="" sizes="500px" className="size-full object-cover object-[42%_80%]" /></div>
      <div className="absolute inset-x-8 bottom-0 flex h-[104px] items-center justify-between text-[24px] font-medium"><span>Y está perfecta.</span><span className="rounded-full bg-[#F6E2CF] px-6 py-3 text-[20px] text-[#1f4a31]">Ver cactus</span></div>
    </div>
  )
}

/** Historia vertical, 360×640. */
export function AdStory() {
  return (
    <div className="relative h-[640px] w-[360px] overflow-clip bg-[#E8A07E] text-[#2b2118]">
      <Picture name="vivero-b" alt="" sizes="360px" className="absolute inset-0 size-full object-cover object-[45%_50%]" />
      <p className="absolute left-6 top-7 font-vivero text-[46px] leading-[0.95] tracking-[-0.03em]">Sábado<br />de macetas</p>
      <span className="absolute bottom-7 left-6 right-6 rounded-full bg-[#2b2118] py-4 text-center text-[20px] font-medium text-white">Apartar mi lugar</span>
    </div>
  )
}

const WEEKS = [14, 17, 16, 24, 31, 38]

/** Resultados ilustrativos, 520×300. */
export function AdChart() {
  const pts = WEEKS.map((v, i) => [30 + i * 88, 196 - v * 3.7])
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  return (
    <figure className="flex h-[330px] w-[520px] flex-col bg-carbon px-7 pt-6 text-papel">
      <figcaption className="flex items-baseline justify-between text-[21px] font-medium"><span>Mensajes por semana</span><span className="text-[17px] font-normal text-gris">Datos de ejemplo</span></figcaption>
      <svg viewBox="0 0 500 240" className="mt-2 w-full" role="img" aria-label="Gráfica ilustrativa: los mensajes por semana crecen de 14 a 38 en seis semanas.">
        <path d="M30 196H470" stroke="#3a3a3a" />
        <path d={d} className="a-linea" fill="none" stroke="#244bff" strokeWidth="6" strokeLinejoin="round" pathLength={1} strokeDasharray={1} />
        {pts.map(([x, y], i) => (
          <g key={i} className="a-punto">
            {(i === 0 || i === 5) && <><circle cx={x} cy={y} r="8" fill="#f5f5f3" /><text x={x} y={y - 20} textAnchor="middle" fontSize="24" fontWeight="500" fill="#f5f5f3">{WEEKS[i]}</text></>}
            <text x={x} y="226" textAnchor="middle" fontSize="17" fill="#a1a1a1">S{i + 1}</text>
          </g>
        ))}
      </svg>
    </figure>
  )
}
