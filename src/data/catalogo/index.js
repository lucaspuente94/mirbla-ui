import { EJES, valorEje } from './ejes.js'
import { FAMILIAS_BOMBA, familiaBomba, modeloBomba, desempenoBomba, codigoBomba, opcionesGolpes, opcionesCabezal, todasLasBombas } from './bombas.js'
import { BLOQUES, bloquePorId } from './bloques.js'
import { PLANTILLAS, TIPOS_ITEM, plantillaPorId, tipoPorId } from './plantillas.js'

// Árbol de navegación del catálogo: tipo → plantilla | familia → modelo
function rangoModelo(m) {
  const valores = m.desempeno.flatMap((d) => [d.S6, d.PV].filter(Boolean))
  const min = Math.min(...valores.map((v) => v.caudalMin))
  const max = Math.max(...valores.map((v) => v.caudalMax))
  const pres = Math.max(...valores.map((v) => v.presionMax))
  return `${min} – ${max} l/h · hasta ${pres} bar`
}

export function primeraSeleccion(f, m) {
  const d = m.desempeno[0]
  const cabezal = d.S6 ? 'S6' : 'PV'
  return { familiaId: f.id, modeloId: m.id, golpes: d.golpes, cabezal }
}

function nodosModelos(f, prefijo, plantillaId) {
  return f.modelos.map((m) => ({
    id: `${prefijo}mod:${f.id}:${m.id}`,
    nombre: m.id,
    descripcion: rangoModelo(m),
    hoja: { plantillaId, bomba: primeraSeleccion(f, m) },
  }))
}

function nodosFamilias(familiasIds, prefijo, plantillaId) {
  return FAMILIAS_BOMBA.filter((f) => familiasIds.includes(f.id)).map((f) => ({
    id: `${prefijo}fam:${f.id}`,
    nombre: f.nombre,
    descripcion: f.tipoBomba,
    svgKey: f.svgKey,
    hijos: nodosModelos(f, prefijo, plantillaId),
  }))
}

// El modelo de bomba se elige acá, en el árbol. En las opciones del ítem solo
// quedan golpes y cabezal.
export function arbolCatalogo() {
  return TIPOS_ITEM.map((tipo) => {
    if (tipo.id === 'bombas') {
      const p = plantillaPorId('BOMBA')
      return { ...tipo, hijos: nodosFamilias(p.familiasPermitidas, '', 'BOMBA') }
    }
    return {
      ...tipo,
      hijos: PLANTILLAS.filter((p) => p.tipoId === tipo.id).map((p) =>
        p.requiereBomba
          ? { id: `pl:${p.id}`, nombre: p.nombre, descripcion: p.descripcion, svgKey: p.svgKey, hijos: nodosFamilias(p.familiasPermitidas, `pl:${p.id}:`, p.id) }
          : { id: `pl:${p.id}`, nombre: p.nombre, descripcion: p.descripcion, svgKey: p.svgKey, hoja: { plantillaId: p.id } },
      ),
    }
  })
}

export function nodoIdDeItem(item) {
  if (!item) return null
  const p = plantillaPorId(item.plantillaId)
  if (!p) return null
  if (!p.requiereBomba || !item.bomba) return `pl:${p.id}`
  const prefijo = p.id === 'BOMBA' ? '' : `pl:${p.id}:`
  return `${prefijo}mod:${item.bomba.familiaId}:${item.bomba.modeloId}`
}

export function ancestrosDeNodo(nodoId) {
  if (!nodoId) return []
  let ruta = null
  const visitar = (nodo, acc) => {
    if (ruta) return
    if (nodo.id === nodoId) { ruta = acc; return }
    nodo.hijos?.forEach((h) => visitar(h, acc.concat(nodo.id)))
  }
  arbolCatalogo().forEach((t) => visitar(t, []))
  return ruta ?? []
}

// Un nodo que coincide muestra sus ancestros y todo su subárbol: si se busca una
// familia o una plantilla, los modelos (las hojas que se eligen) tienen que quedar visibles.
export function buscarEnArbol(texto) {
  const q = texto.trim().toLowerCase()
  if (!q) return null
  const hits = new Set()
  const agregarSubarbol = (nodo) => {
    hits.add(nodo.id)
    nodo.hijos?.forEach(agregarSubarbol)
  }
  const visitar = (nodo, ruta) => {
    const match = [nodo.nombre, nodo.descripcion].filter(Boolean).some((s) => s.toLowerCase().includes(q))
    if (match) {
      ruta.forEach((id) => hits.add(id))
      agregarSubarbol(nodo)
      return
    }
    nodo.hijos?.forEach((h) => visitar(h, ruta.concat(nodo.id)))
  }
  arbolCatalogo().forEach((t) => visitar(t, []))
  return hits
}

export {
  EJES, valorEje,
  FAMILIAS_BOMBA, familiaBomba, modeloBomba, desempenoBomba, codigoBomba, opcionesGolpes, opcionesCabezal, todasLasBombas,
  BLOQUES, bloquePorId,
  PLANTILLAS, TIPOS_ITEM, plantillaPorId, tipoPorId,
}
