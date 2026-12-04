// Convierte una cotización resuelta en una lista plana de bloques de flujo.
// El PDF pagina esta lista midiendo alturas; el preview del configurador la
// renderiza en columna. Un bloque con keepWithNext no queda último en una página.

import { presion, numero, moneda } from './unidades.js'
import { COMERCIAL_TEXTOS } from '@/data/textos.js'

const FILAS_POR_TABLA = 12

export function construirFlujoItem(item, { unidades = { presion: 'bar', caudal: 'lh' }, incluirTitulo = true } = {}) {
  const out = []
  if (incluirTitulo) out.push({ t: 'itemTitulo', etiqueta: item.etiqueta, titulo: item.titulo, codigo: item.codigo, keepWithNext: true })
  if (item.tag) out.push({ t: 'kv', k: 'TAG', v: item.tag })
  if (item.intro) out.push({ t: 'parrafo', texto: item.intro })

  if (item.equipos?.length) {
    out.push(...tablaEquipos(item.equipos, unidades, true))
  }

  for (const b of item.bloques) {
    if (!b.incluido || !b.activado) continue
    out.push({ t: 'bloqueTitulo', titulo: b.titulo, flags: b.flags, keepWithNext: true })
    b.parrafos.forEach((p) => out.push({ t: 'parrafo', texto: p, flags: b.flags }))
    if (b.tabla) out.push({ t: 'tablaKV', filas: b.tabla })
    b.bullets.forEach((bu) => out.push({ t: 'bullet', n: bu.n, texto: bu.t, flags: bu.flags }))
    if (b.detalle) out.push({ t: 'parrafo', texto: b.detalle, estilo: 'detalle' })
  }

  if (item.svgKey) out.push({ t: 'imagen', svgKey: item.svgKey, caption: `Esquema representativo – ${item.codigo}. Imagen a modo representativo, no condicional.` })
  if (item.cantidad > 1) out.push({ t: 'kv', k: 'Cantidad', v: `${item.cantidad} unidades` })
  if (item.detalle) out.push({ t: 'parrafo', texto: item.detalle, estilo: 'detalle' })
  return out
}

function tablaEquipos(filas, unidades, conBomba) {
  const columnas = conBomba
    ? ['Nº', 'Servicio', 'Químico', 'SKID', 'PSV set', 'Caudal req.', 'Bomba', 'Caudal bomba', 'P. máx.']
    : ['Nº', 'Servicio', 'Químico', 'SKID', 'PSV set', 'Caudal req. mín', 'Caudal req. máx']
  const celdas = filas.map((f) => {
    const base = [f.nro, f.servicio, f.quimico, f.tag || '—', `${numero(f.psvSet)} kg/cm²`]
    if (!conBomba) return [...base, `${numero(f.caudalMin)} l/h`, `${numero(f.caudalMax)} l/h`]
    const b = f.bombaDatos
    return [
      ...base,
      `${numero(f.caudalMin)} – ${numero(f.caudalMax)}`,
      f.bomba ? `${f.bomba.modeloId} ${f.bomba.cabezal} ${f.bomba.golpes}` : '—',
      b ? `${numero(b.caudalMin)} – ${numero(b.caudalMax)}` : '—',
      b ? presion(b.presionMax, unidades.presion) : '—',
    ]
  })
  const out = []
  for (let i = 0; i < celdas.length; i += FILAS_POR_TABLA) {
    out.push({ t: 'tabla', columnas, filas: celdas.slice(i, i + FILAS_POR_TABLA), continuacion: i > 0 })
  }
  return out
}

export function construirFlujoTecnico(cot) {
  const out = []
  out.push({ t: 'destinatario', meta: cot.meta })
  out.push({ t: 'intro', saludo: 'De nuestra consideración:', texto: cot.intro })

  const hayLista = cot.condiciones.lista.length > 0
  const hayEquipos = cot.condiciones.equipos.length > 0
  if (hayLista || hayEquipos) {
    out.push({ t: 'seccion', titulo: 'CONDICIONES DE OPERACIÓN', keepWithNext: true })
    cot.condiciones.lista.forEach((c) => out.push({ t: 'cond', parametro: c.parametro, valor: c.valor, observacion: c.observacion }))
    if (hayEquipos) out.push(...tablaEquipos(cot.condiciones.equipos, cot.unidades, false))
  }

  if (cot.textoPuente) out.push({ t: 'parrafo', texto: cot.textoPuente, estilo: 'puente' })

  cot.items.forEach((item) => out.push(...construirFlujoItem(item, { unidades: cot.unidades })))

  if (cot.notas.length) {
    out.push({ t: 'seccion', titulo: cot.hayDesvios ? 'NOTAS ACLARATORIAS Y DESVÍOS' : 'NOTAS ACLARATORIAS', keepWithNext: true })
    cot.notas.forEach((n, i) => out.push({ t: 'nota', i: i + 1, texto: n.texto, flag: n.flag, desvio: n.tipo === 'desvio' }))
  }
  if (cot.garantia) out.push({ t: 'garantia', texto: cot.garantia })
  return out
}

export function construirFlujoComercial(cot) {
  const c = cot.comercial
  if (!c?.incluir) return []
  const out = []
  out.push({ t: 'destinatario', meta: { ...cot.meta, tipoDocumento: 'OFERTA COMERCIAL' } })
  out.push({ t: 'seccion', titulo: COMERCIAL_TEXTOS.tituloCondicion + (cot.tipoPropuesta === 'budget' ? COMERCIAL_TEXTOS.sufijoBudget : ''), keepWithNext: true })
  out.push({ t: 'parrafo', texto: COMERCIAL_TEXTOS.precios.replace('{moneda}', c.moneda === 'USD' ? 'dólares' : c.moneda) })
  c.lineas.forEach((l) => out.push({ t: 'precio', etiqueta: l.etiqueta, titulo: l.titulo, precio: l.precio != null ? moneda(l.precio, c.moneda) : 'A cotizar', cantidad: l.cantidad }))
  out.push({ t: 'parrafo', texto: COMERCIAL_TEXTOS.iva.replace('{ivaPct}', numero(c.ivaPct)) })
  out.push({ t: 'kv', k: 'Forma de pago', v: c.formaPago })
  out.push({ t: 'kv', k: 'Plazo de entrega', v: c.plazoEntrega })
  out.push({ t: 'kv', k: 'Lugar de entrega', v: c.lugarEntrega })
  out.push({ t: 'kv', k: 'Validez de la oferta', v: `${c.validezDias} días a partir de la presente. Vencido dicho plazo rogamos consultar.` })
  out.push({ t: 'kv', k: 'Orden de compra', v: COMERCIAL_TEXTOS.ordenCompra })
  out.push({ t: 'parrafo', texto: COMERCIAL_TEXTOS.notaPago, estilo: 'importante' })
  out.push({ t: 'parrafo', texto: COMERCIAL_TEXTOS.cambio })
  out.push({ t: 'firma', despedida: COMERCIAL_TEXTOS.despedida, firma: COMERCIAL_TEXTOS.firma })
  return out
}
