import { site } from '../config/site'

export const SERVICE_TYPES = ['Página web', 'Microapp', 'Campaña publicitaria', 'Otro proyecto'] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]

export interface Brief {
  types: ServiceType[]
  name: string
  business: string
  description: string
  budget: string
}

const list = new Intl.ListFormat('es-MX', { type: 'conjunction' })

export function buildMessage({ types, name, business, description, budget }: Brief) {
  const who = [name.trim() && `soy ${name.trim()}`, business.trim() && `de ${business.trim()}`].filter(Boolean).join(' ')
  return [
    `Hola, Jesse Digital${who ? `, ${who}` : ''}.`,
    types.length ? `Me interesa: ${list.format(types.map((t) => t.toLowerCase()))}.` : '',
    description.trim() && `Mi proyecto: ${description.trim()}`,
    budget.trim() && `Presupuesto aproximado: ${budget.trim()}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export const whatsappNumber = site.whatsapp.replace(/\D/g, '')

export function whatsappUrl(message: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
}
