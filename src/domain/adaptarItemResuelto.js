// Combina el ítem que resuelve el servidor con lo que el usuario ajustó sobre sus secciones
// (cuáles sacó y qué aclaración les puso), en la forma que consume construirFlujoItem().

export function adaptarItemResuelto(resuelto, item) {
  if (!resuelto) return null
  const excluidos = item?.bloquesExcluidos ?? []
  const detalles = item?.detallesBloque ?? {}

  const bloques = (resuelto.bloques ?? [])
    // El servidor solo imprime las secciones activadas; el resto del catálogo no llega al documento.
    .filter((b) => b.activadoPorCondicion ?? true)
    .map((b) => ({
      id: b.bloqueId,
      titulo: b.titulo,
      incluido: !excluidos.includes(b.bloqueId),
      activado: true,
      parrafos: b.parrafos ?? [],
      bullets: (b.bullets ?? []).map((bullet) => ({ n: bullet.n ?? 1, t: String(bullet.t ?? ''), flags: bullet.flags ?? [] })),
      tabla: null,
      flags: [b.flagAConfirmar && 'confirmar', b.flagNotaImportante && 'importante', b.flagDesvio && 'desvio'].filter(Boolean),
      detalle: detalles[b.bloqueId] ?? '',
    }))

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
    bloques,
    avisos: resuelto.avisos ?? [],
    equipos: [],
  }
}
