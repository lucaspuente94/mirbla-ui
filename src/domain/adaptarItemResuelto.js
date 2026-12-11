// Combina el ítem que resuelve el servidor con lo que el usuario ajustó sobre sus secciones
// (cuáles sacó y qué aclaración les puso), en la forma que consume construirFlujoItem().

import { parsearTextoBloque } from './documento.js'

export function adaptarItemResuelto(resuelto, item) {
  if (!resuelto) return null
  const excluidos = item?.bloquesExcluidos ?? []
  const detalles = item?.detallesBloque ?? {}
  const textosEditados = item?.textosEditados ?? {}

  const bloques = (resuelto.bloques ?? [])
    // El servidor solo imprime las secciones activadas; el resto del catálogo no llega al documento.
    .filter((b) => b.activadoPorCondicion ?? true)
    .map((b) => {
      const textoEditado = textosEditados[b.bloqueId] ?? null
      let parrafos = b.parrafos ?? []
      let bullets = (b.bullets ?? []).map((bullet) => ({ n: bullet.n ?? 1, t: String(bullet.t ?? ''), flags: bullet.flags ?? [] }))
      if (textoEditado) {
        const parsed = parsearTextoBloque(textoEditado)
        parrafos = parsed.parrafos
        bullets = parsed.bullets
      }
      return {
        id: b.bloqueId,
        titulo: b.titulo,
        incluido: !excluidos.includes(b.bloqueId),
        activado: true,
        parrafos,
        bullets,
        tabla: null,
        flags: [b.flagAConfirmar && 'confirmar', b.flagNotaImportante && 'importante', b.flagDesvio && 'desvio'].filter(Boolean),
        detalle: detalles[b.bloqueId] ?? '',
        textoEditado,
        esEditado: !!textoEditado,
      }
    })

  return {
    id: item?.id ?? null,
    etiqueta: resuelto.etiqueta ?? '',
    titulo: resuelto.titulo ?? '',
    codigo: resuelto.codigoConfiguracion ?? '',
    intro: resuelto.intro ?? '',
    cantidad: item?.cantidad ?? 1,
    tag: item?.tag ?? '',
    detalle: item?.detalle ?? '',
    svgKey: null,
    imagenUrl: item?.imagenUrl ?? null,
    bloques,
    avisos: resuelto.avisos ?? [],
    equipos: [],
  }
}
