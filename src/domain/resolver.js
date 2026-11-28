import { plantillaPorId, bloquePorId, valorEje, familiaBomba, desempenoBomba, codigoBomba, todasLasBombas } from '@/data/catalogo/index.js'
import { presion, caudal, psiATexto } from './unidades.js'

export function nuevoItem(hoja) {
  const plantilla = plantillaPorId(hoja.plantillaId)
  const campos = Object.fromEntries((plantilla.campos ?? []).map((c) => [c.id, c.default]))
  return {
    id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    plantillaId: plantilla.id,
    opciones: { ...plantilla.defaults },
    bomba: hoja.bomba ?? (plantilla.requiereBomba ? { familiaId: 'FA', modeloId: 'FA 6', golpes: 115, cabezal: 'S6' } : null),
    cantidad: 1,
    tag: '',
    relacion: { tipo: 'principal' },
    detalle: '',
    campos,
    bloquesExcluidos: [],
    detallesBloque: {},
    equiposIds: [],
  }
}

function matchea(cuando, opciones) {
  if (!cuando) return true
  return Object.entries(cuando).every(([eje, v]) => (Array.isArray(v) ? v.includes(opciones[eje]) : opciones[eje] === v))
}

function elegirVariante(bloque, opciones) {
  return bloque.variantes?.find((v) => matchea(v.cuando, opciones)) ?? null
}

function reemplazar(texto, ctx) {
  return texto.replace(/\{([\w.]+)\}/g, (_, k) => {
    const v = k.split('.').reduce((acc, p) => (acc == null ? acc : acc[p]), ctx)
    return v == null ? `{${k}}` : String(v)
  })
}

function contextoBomba(item, equipos, unidades) {
  const familia = item.bomba ? familiaBomba(item.bomba.familiaId) : null
  const filas = equipos.filter((e) => item.equiposIds?.includes(e.id) && e.bomba)
  let datos = null
  if (filas.length) {
    const ds = filas.map((f) => desempenoBomba(f.bomba)).filter(Boolean)
    if (ds.length) {
      datos = {
        caudalMin: Math.min(...ds.map((d) => d.caudalMin)),
        caudalMax: Math.max(...ds.map((d) => d.caudalMax)),
        presionMax: Math.min(...ds.map((d) => d.presionMax)),
        golpes: [...new Set(filas.map((f) => f.bomba.golpes))].sort((a, b) => a - b).join(' / '),
        cabezal: [...new Set(filas.map((f) => f.bomba.cabezal))].join(' / '),
      }
    }
  }
  if (!datos && item.bomba) {
    const d = desempenoBomba(item.bomba)
    if (d) datos = { ...d, golpes: item.bomba.golpes, cabezal: item.bomba.cabezal }
  }
  return {
    familia,
    datos,
    textos: datos
      ? {
          caudalMin: caudal(datos.caudalMin, unidades.caudal),
          caudalMax: caudal(datos.caudalMax, unidades.caudal),
          presionMax: presion(datos.presionMax, unidades.presion),
          golpes: `${datos.golpes} gpm`,
          materialCabezal: String(datos.cabezal).split(' / ').map((c) => familia?.cabezales?.[c] ?? c).join(' / '),
        }
      : { caudalMin: '—', caudalMax: '—', presionMax: '—', golpes: '—', materialCabezal: '—' },
  }
}

function contextoItem(item, plantilla, equipos, unidades) {
  const ejes = Object.fromEntries(Object.entries(item.opciones).map(([eje, v]) => [eje, valorEje(eje, v) ?? { id: v }]))
  const bombaCtx = contextoBomba(item, equipos, unidades)
  const nBombas = Number(item.opciones.cantidadBombas ?? 1)
  const litros = ejes.tanque?.litros ?? 1000
  const clasePsi = ejes.clasePresion?.psi
  return {
    ...ejes,
    ...plantilla.datos,
    ...item.campos,
    ...bombaCtx.textos,
    familia: bombaCtx.familia,
    bomba: codigoBomba(item.bomba),
    codigo: '',
    motorEstandar: bombaCtx.familia?.motorEstandar ?? 'Motor trifásico estándar IP55',
    cantidadBombas: nBombas,
    sistemaCodigo: ejes.cantidadBombas?.codigo ?? 'SQS',
    cantidadBombasDescripcion: nBombas === 2 ? 'dual' : 'simple',
    cantidadBombasTexto: nBombas === 2 ? 'una bomba activa y una en stand-by' : 'una bomba activa',
    cantidadValvulasSuccion: nBombas === 2 ? 5 : 4,
    cantidadValvulasImpulsion: nBombas === 2 ? 2 : 1,
    valvulasBombaTexto: nBombas === 2 ? 'Dos más instaladas antes de cada bomba para aislarlas en caso de reparación' : 'Una última antes de la bomba para aislarla en caso de reparación',
    litrosTanque: litros,
    litrosBatea: Math.round(litros * 1.2),
    presionSuccion: presion(plantilla.datos.presionSuccionBar ?? 10, unidades.presion),
    presionImpulsion: clasePsi ? psiATexto(clasePsi) : '—',
  }
}

export function resolverItem(item, { equipos = [], unidades = { presion: 'bar', caudal: 'lh' }, etiqueta = '' } = {}) {
  const plantilla = plantillaPorId(item.plantillaId)
  if (!plantilla) return null
  const ctx = contextoItem(item, plantilla, equipos, unidades)
  ctx.codigo = reemplazar(plantilla.codigo, ctx).replace(/\s+/g, ' ').trim()

  const bloques = plantilla.bloques
    .map((id) => bloquePorId(id))
    .filter(Boolean)
    .map((bloque) => resolverBloque(bloque, item, ctx))
    .filter(Boolean)

  const filasEquipos = equipos.filter((e) => item.equiposIds?.includes(e.id))

  return {
    id: item.id,
    etiqueta,
    titulo: reemplazar(plantilla.titulo, ctx).replace(/\s+/g, ' ').trim(),
    codigo: ctx.codigo,
    intro: plantilla.intro ? reemplazar(plantilla.intro, ctx) : '',
    cantidad: item.cantidad,
    tag: item.tag,
    detalle: item.detalle,
    svgKey: ctx.familia?.svgKey ?? plantilla.svgKey ?? null,
    bloques,
    equipos: filasEquipos,
    datosBomba: ctx.familia ? { familia: ctx.familia.nombre, codigo: ctx.bomba, ...ctx } : null,
    tipoId: plantilla.tipoId,
  }
}

function resolverBloque(bloque, item, ctx) {
  const excluido = item.bloquesExcluidos?.includes(bloque.id)
  const detalle = item.detallesBloque?.[bloque.id] ?? ''
  const base = { id: bloque.id, titulo: bloque.titulo, incluido: !excluido, detalle, flags: [], parrafos: [], bullets: [], tabla: null }

  if (bloque.especial === 'familia') {
    const f = ctx.familia
    if (!f) return null
    return {
      ...base,
      titulo: `${f.tipoBomba.toUpperCase()} – ${f.nombre.toUpperCase()}${ctx.bomba ? ` · MODELO ${ctx.bomba}` : ''}`,
      parrafos: [...f.descripcion],
      bullets: [{ n: 1, t: 'Esquema de pintura estándar MIRBLA:' }, ...f.pintura],
    }
  }

  const variante = elegirVariante(bloque, item.opciones)
  if (!variante || variante.omitir) return null
  return {
    ...base,
    titulo: variante.titulo ? reemplazar(variante.titulo, ctx) : bloque.titulo,
    flags: variante.flags ?? [],
    parrafos: (variante.parrafos ?? []).map((p) => reemplazar(p, ctx)),
    bullets: (variante.bullets ?? []).map((b) => ({ n: b.n, t: reemplazar(b.t, ctx), flags: b.flags ?? [] })),
    tabla: variante.tabla ? variante.tabla.map((fila) => fila.map((c) => reemplazar(c, ctx))) : null,
  }
}

// Sugerencia de bomba: cubre el caudal máximo requerido y su presión máxima
// supera la presión de descarga o de seteo de la PSV (en bar).
export function sugerirBomba({ caudalMin = 0, caudalMax = 0, presionBar = 0 }, familiasPermitidas = null) {
  const req = Number(caudalMax) || 0
  const pres = Number(presionBar) || 0
  const candidatas = todasLasBombas()
    .filter((b) => !familiasPermitidas || familiasPermitidas.includes(b.familiaId))
    .filter((b) => b.caudalMax >= req && b.presionMax > pres)
    .sort((a, b) => a.caudalMax - b.caudalMax || (a.familiaId === 'FA' ? -1 : 1))
  const mejor = candidatas[0]
  if (!mejor) return null
  return {
    familiaId: mejor.familiaId,
    modeloId: mejor.modeloId,
    golpes: mejor.golpes,
    cabezal: mejor.cabezal,
    alcanzaMinimo: mejor.caudalMin <= (Number(caudalMin) || 0),
  }
}

export function badgesItem(item) {
  const plantilla = plantillaPorId(item.plantillaId)
  if (!plantilla) return []
  const out = []
  if (item.bomba) out.push({ tipo: 'bomba', texto: codigoBomba(item.bomba) })
  for (const eje of plantilla.ejes) {
    const v = valorEje(eje, item.opciones[eje])
    if (!v) continue
    if (eje === 'cantidadBombas') out.push({ tipo: 'eje', texto: v.codigo })
    else if (eje === 'clasePresion') out.push({ tipo: 'eje', texto: `${psiATexto(v.psi)}` })
    else if (eje === 'area') out.push({ tipo: 'eje', texto: v.id === 'EXD' ? 'Exd' : 'IP55' })
    else if (eje === 'tanque') out.push({ tipo: 'eje', texto: v.id })
    else if (eje === 'materialLinea') out.push({ tipo: 'eje', texto: v.id === 'PP' ? 'PP/PVC' : 'AISI 316' })
  }
  if (item.cantidad > 1) out.push({ tipo: 'cantidad', texto: `×${item.cantidad}` })
  if (item.equiposIds?.length) out.push({ tipo: 'equipos', texto: `${item.equiposIds.length} equipos` })
  return out
}
