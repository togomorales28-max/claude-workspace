import { scrollToTarget } from './motion'
import type { ServiceType } from './whatsapp'

const EVENT = 'jd:cotizar'

/** Lleva al formulario con el servicio ya elegido. */
export function requestQuote(type: ServiceType) {
  window.dispatchEvent(new CustomEvent<ServiceType>(EVENT, { detail: type }))
  scrollToTarget('#contacto')
}

export function onQuote(fn: (type: ServiceType) => void) {
  const h = (e: Event) => fn((e as CustomEvent<ServiceType>).detail)
  window.addEventListener(EVENT, h)
  return () => window.removeEventListener(EVENT, h)
}
