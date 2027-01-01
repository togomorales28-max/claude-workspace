import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { Lines } from '../components/Lines'
import { Magnetic } from '../components/Magnetic'
import { onQuote } from '../lib/quote'
import { buildMessage, SERVICE_TYPES, whatsappNumber, whatsappUrl, type Brief, type ServiceType } from '../lib/whatsapp'

type Errors = Partial<Record<keyof Brief, string>>

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string
  label: string
  error?: string
  area?: boolean
  onText: (v: string) => void
}

function Field({ id, label, error, area, onText, ...rest }: FieldProps) {
  const cls = `block w-full border-0 border-b bg-transparent py-2.5 text-[clamp(1.25rem,1.9vw,1.75rem)] font-medium tracking-[-0.02em] text-white outline-none transition-[border-color,box-shadow] duration-300 focus:border-white focus:shadow-[0_1px_0_#fff] ${error ? 'border-white' : 'border-white/55'}`
  const shared = { id, name: id, className: cls, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined }
  return (
    <div>
      <label htmlFor={id} className="block">{label}</label>
      {area
        ? <textarea {...shared} rows={3} value={rest.value as string} required={rest.required} onChange={(e) => onText(e.target.value)} className={`${cls} resize-y`} />
        : <input {...shared} {...rest} onChange={(e) => onText(e.target.value)} />}
      {error && <p id={`${id}-error`} className="mt-2 font-medium">{error}</p>}
    </div>
  )
}

export function Contact() {
  const form = useRef<HTMLFormElement>(null)
  const [brief, setBrief] = useState<Brief>({ types: [], name: '', business: '', description: '', budget: '' })
  const [errors, setErrors] = useState<Errors>({})

  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => {
    setBrief((b) => ({ ...b, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const toggle = (t: ServiceType) => set('types', brief.types.includes(t) ? brief.types.filter((x) => x !== t) : SERVICE_TYPES.filter((x) => x === t || brief.types.includes(x)))

  useEffect(() => onQuote((t) => {
    setBrief((b) => ({ ...b, types: [t] }))
    setErrors((e) => ({ ...e, types: undefined }))
  }), [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found: Errors = {}
    if (!brief.types.length) found.types = 'Elige al menos una opción.'
    if (!brief.name.trim()) found.name = 'Escribe tu nombre para saber con quién hablamos.'
    if (!brief.business.trim()) found.business = 'Escribe el nombre de tu negocio.'
    if (!brief.description.trim()) found.description = 'Cuéntanos tu idea, aunque sea en una línea.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      form.current!.querySelector<HTMLElement>(first === 'types' ? '[name=types]' : `#${first}`)?.focus()
      return
    }
    window.open(whatsappUrl(buildMessage(brief)), '_blank', 'noopener')
  }

  return (
    <section id="contacto" aria-labelledby="contacto-titulo" className="relative z-10 -mt-px bg-azul text-white">
      <div className="marco pb-20 pt-28 lg:pb-32 lg:pt-36">
        <h2 id="contacto-titulo" className="-ml-[0.04em] text-monumental">
          <Lines as="span" className="block">¿Qué vamos a</Lines>
          <Lines as="span" className="block lg:ml-[17vw]" delay={0.1}>crear juntos?</Lines>
        </h2>

        <form ref={form} noValidate onSubmit={submit} className="mt-16 grid gap-14 lg:mt-28 lg:grid-cols-[58fr_42fr] lg:gap-[7vw]">
          <div>
            <fieldset aria-describedby={errors.types ? 'types-error' : undefined}>
              <legend>¿Qué necesitas? Puedes elegir más de una.</legend>
              <div className="mt-4 flex flex-col items-start">
                {SERVICE_TYPES.map((t) => {
                  const on = brief.types.includes(t)
                  return (
                    <label key={t} className="group/o relative flex cursor-pointer items-center py-[0.09em] text-[clamp(2.1rem,4.5vw,5rem)] font-medium leading-[1.06] tracking-[-0.05em] has-focus-visible:outline-2 has-focus-visible:outline-offset-4">
                      <input type="checkbox" name="types" checked={on} onChange={() => toggle(t)} className="peer sr-only" />
                      <span aria-hidden="true" className={`h-[0.62em] shrink-0 rounded-full border-white transition-[width,margin,background-color,border-width] duration-500 ease-firme ${on ? 'mr-[0.24em] w-[1.15em] border-0 bg-white' : 'mr-[0.24em] w-[0.62em] border-2 group-hover/o:w-[0.85em]'}`} />
                      {t}
                    </label>
                  )
                })}
              </div>
              {errors.types && <p id="types-error" className="mt-3 font-medium">{errors.types}</p>}
            </fieldset>

            <div className="mt-14 grid gap-9">
              <div className="grid gap-9 sm:grid-cols-2">
                <Field id="name" label="Tu nombre" autoComplete="name" required value={brief.name} error={errors.name} onText={(v) => set('name', v)} />
                <Field id="business" label="Tu negocio" autoComplete="organization" required value={brief.business} error={errors.business} onText={(v) => set('business', v)} />
              </div>
              <Field id="description" label="¿Qué tienes en mente?" area required value={brief.description} error={errors.description} onText={(v) => set('description', v)} />
              <Field id="budget" label="Presupuesto aproximado (opcional)" autoComplete="off" value={brief.budget} onText={(v) => set('budget', v)} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <p>Así nos llega tu mensaje</p>
            <div className="mt-4 bg-white p-6 text-carbon lg:p-8">
              <p className="min-h-[9.5em] whitespace-pre-wrap text-cuerpo [overflow-wrap:anywhere]">{buildMessage(brief)}</p>
            </div>
            <div className="mt-7">
              <Magnetic strength={0.14}>
                <button type="submit" className="min-h-14 rounded-full bg-carbon px-8 text-lg font-medium text-white transition-[background-color,color,scale] duration-300 hover:bg-white hover:text-carbon active:scale-[0.97]">Enviar por WhatsApp</button>
              </Magnetic>
            </div>
            <p className="mt-5 max-w-[38ch]">
              {whatsappNumber
                ? 'Se abre WhatsApp con el mensaje listo. Tú decides cuándo enviarlo.'
                : 'Número de WhatsApp pendiente de configurar: por ahora, WhatsApp te pedirá elegir el contacto.'}
            </p>
          </div>
        </form>
      </div>
    </section>
  )
}
