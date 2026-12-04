/**
 * Convierte el ItemResueltoDto del backend al formato que espera construirFlujoItem() de flujo.js.
 *
 * Backend (ItemResueltoDto):
 *   { etiqueta, titulo, codigoConfiguracion, intro, bloques: [BloqueResueltoDto] }
 *
 * BloqueResueltoDto:
 *   { bloqueId, titulo, incluido, parrafos[], bullets[Map{n,t,...}], flagAConfirmar, flagNotaImportante, flagDesvio, detallePuntual }
 *
 * Bullets del backend: Map<String,Object> con claves n (nivel), t (texto), y flags opcionales.
 *
 * Salida esperada por construirFlujoItem():
 *   { etiqueta, titulo, codigo, intro, cantidad, tag, detalle, svgKey, bloques: [{id, titulo, incluido, parrafos[], bullets[{n,t,flags?}], tabla?, flags?, detalle?}], equipos? }
 */

export function adaptarItemResuelto(backendDto, item, svgKey = null) {
  if (!backendDto) return null

  const bloques = (backendDto.bloques ?? []).map((b) => {
    const flags = []
    if (b.flagAConfirmar) flags.push('confirmar')
    if (b.flagNotaImportante) flags.push('importante')
    if (b.flagDesvio) flags.push('desvio')

    const bullets = (b.bullets ?? []).map((bullet) => ({
      n: bullet.n ?? 1,
      t: String(bullet.t ?? ''),
      flags: bullet.flags ?? [],
    }))

    return {
      id: b.bloqueId,
      titulo: b.titulo,
      incluido: b.incluido,
      activado: b.activadoPorCondicion ?? true,
      parrafos: b.parrafos ?? [],
      bullets,
      tabla: null,
      flags,
      detalle: b.detallePuntual ?? '',
    }
  })

  return {
    id: item?.id ?? null,
    etiqueta: backendDto.etiqueta ?? item?.etiqueta ?? '',
    titulo: backendDto.titulo ?? '',
    codigo: backendDto.codigoConfiguracion ?? '',
    intro: backendDto.intro ?? '',
    cantidad: item?.cantidad ?? 1,
    tag: item?.tag ?? '',
    detalle: item?.detalle ?? '',
    svgKey: svgKey ?? null,
    bloques,
    equipos: item?.equipos ?? [],
  }
}
