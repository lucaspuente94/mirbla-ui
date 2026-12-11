const ETIQUETAS_PERMITIDAS = new Set(['b', 'strong', 'em', 'i', 'br', 'div', 'p'])

/**
 * Deja solo el énfasis y los saltos de línea de un texto del catálogo, sin atributos.
 * Esos textos los carga cualquier gestor y se muestran con v-html en la sesión de otros usuarios.
 */
export function soloEnfasis(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>?/gi, (etiqueta, nombre: string) => {
      const n = nombre.toLowerCase()
      if (!ETIQUETAS_PERMITIDAS.has(n) || !etiqueta.endsWith('>')) return ''
      return etiqueta.startsWith('</') ? `</${n}>` : `<${n}>`
    })
    .replace(/<(?![a-z/])/gi, '&lt;')
}
