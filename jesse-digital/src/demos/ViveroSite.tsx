import { Picture } from '../components/Picture'

/**
 * Sitio de ejemplo (negocio ficticio). Diseñado a 960×660.
 * Las clases `w-*` marcan las capas que el scroll va construyendo.
 */
export function ViveroSite() {
  return (
    <div className="flex h-[660px] w-[960px] flex-col bg-white text-[#2b2118]">
      <div className="flex h-11 shrink-0 items-center gap-4 border-b border-[#e6e2da] px-5 text-[13px] text-[#6d675c]">
        <span aria-hidden="true" className="text-lg leading-none">←</span>
        <span className="flex-1 rounded bg-[#f1eee8] px-3 py-1">Vivero Nopal (sitio de demostración)</span>
      </div>
      <div className="relative flex-1 overflow-clip">
        <div className="w-color absolute inset-0 bg-[#F6E2CF]" />
        <div className="w-pagina relative">
          <div className="relative flex h-[615px] flex-col px-10 pt-6">
            <div className="w-nav flex items-center justify-between text-[15px]">
              <span className="font-vivero text-[22px]">Vivero Nopal</span>
              <span className="flex gap-7"><span>Plantas</span><span>Talleres</span><span>Visítanos</span></span>
            </div>
            <p className="w-titulo relative z-10 mt-9 font-vivero text-[104px] leading-[0.9] tracking-[-0.035em] text-[#1f4a31]">
              <span className="block overflow-clip pb-3"><span className="w-linea block">Plantas que</span></span>
              <span className="-mt-3 block overflow-clip pb-4"><span className="w-linea block">aguantan todo.</span></span>
            </p>
            <div className="mt-4 flex items-start gap-8">
              <p className="w-copy w-[230px] text-[17px] leading-snug">Cactus y suculentas para patios con sol, calor y poca agua.</p>
              <span className="w-boton inline-block rounded-full bg-[#1f4a31] px-6 py-3 text-[16px] font-medium text-white">Apartar una planta</span>
            </div>
            <div className="w-foto absolute bottom-0 left-[330px] right-0 top-[392px] overflow-clip">
              <Picture name="vivero-a" alt="" sizes="50vw" className="w-img size-full object-cover object-[50%_60%]" />
            </div>
            <div className="w-foto absolute bottom-0 left-10 h-[112px] w-[250px] overflow-clip">
              <Picture name="vivero-b" alt="" sizes="25vw" className="w-img size-full object-cover object-[30%_52%]" />
            </div>
          </div>
        </div>
        {/* Plano del sitio antes de tener contenido */}
        <svg className="w-plano motion-reduce:hidden absolute inset-0 size-full" viewBox="0 0 960 615" fill="none" stroke="#244bff" strokeWidth="1.5">
          {['M40 24H210V52H40Z', 'M640 28H920V48H640Z', 'M40 88H640V172H40Z', 'M40 182H760V276H40Z', 'M40 300H270V362H40Z', 'M302 300H492V348H302Z', 'M330 392H960V615H330Z', 'M330 392L960 615M960 392L330 615', 'M40 503H290V615H40Z', 'M40 503L290 615M290 503L40 615'].map((d) => (
            <path key={d} d={d} pathLength={1} strokeDasharray={1} className="w-trazo" />
          ))}
        </svg>
        <svg className="w-cursor motion-reduce:hidden absolute left-[420px] top-[330px] w-7 drop-shadow" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-4 7z" fill="#0a0a0a" stroke="#fff" strokeWidth="1.5" /></svg>
      </div>
    </div>
  )
}

/** Línea de tiempo de construcción; `duration` es relativa al scroll que la controla. */
export function buildSite(gsap: typeof import('gsap').default, root: Element) {
  const q = gsap.utils.selector(root)
  return gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    .fromTo(q('.w-trazo'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.1, duration: 0.8 }, 0)
    .from(q('.w-linea'), { yPercent: 115, stagger: 0.25, duration: 0.9, ease: 'power3.out' }, 1.3)
    .from(q('.w-nav > *, .w-copy'), { autoAlpha: 0, y: 14, stagger: 0.12, duration: 0.5 }, 1.6)
    .from(q('.w-foto'), { clipPath: 'inset(100% 0% 0% 0%)', stagger: 0.25, duration: 1 }, 2)
    .from(q('.w-img'), { scale: 1.35, duration: 1.4, stagger: 0.25 }, 2)
    .to(q('.w-plano'), { autoAlpha: 0, duration: 0.5 }, 2.7)
    .from(q('.w-color'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1 }, 2.6)
    .from(q('.w-boton'), { scale: 0, duration: 0.5, ease: 'back.out(1.6)' }, 3.2)
    .from(q('.w-cursor'), { x: 420, y: 260, autoAlpha: 0, duration: 0.9 }, 3.3)
    .to(q('.w-boton'), { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1 }, 4.2)
}
