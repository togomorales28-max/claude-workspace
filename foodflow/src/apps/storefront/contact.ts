/** Enlace wa.me con mensaje prellenado. Acepta 10 dígitos (México) o con lada internacional. */
export function whatsappLink(number: string, text: string): string {
  const digits = number.replace(/\D/g, '');
  const full = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}
