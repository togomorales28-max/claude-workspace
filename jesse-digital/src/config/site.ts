/**
 * Configuración central del sitio.
 * Es el único archivo que necesitas tocar para cambiar los datos de contacto.
 */
export const site = {
  name: 'Jesse Digital',
  city: 'Nogales, Sonora, México',

  /**
   * Número de WhatsApp en formato internacional, solo dígitos:
   * 52 (México) + 10 dígitos. Sin "+", espacios ni guiones.
   * Mientras esté vacío, WhatsApp pedirá elegir el contacto manualmente
   * y el formulario mostrará un aviso.
   */
  whatsapp: '',

  /**
   * Dominio final, por ejemplo 'https://tudominio.com'.
   * Vacío = usa el dominio que Netlify asigna al publicar.
   */
  url: '',
} as const
