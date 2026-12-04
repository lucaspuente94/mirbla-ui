import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { apiGetArbol, apiGetEjes, apiGetBloques, apiGetPlantillas, apiGetFamilias, apiGetNodos, apiGetOpcionesSistema, apiGetReglasNomenclador } from '@/api/catalogo'
import type { NodoCatalogo, FamiliaBombaApi, ModeloBombaApi, TablaDesempenoApi, NodoNavegacion, BombaRef, NodoCatalogoApiDto, OpcionSistemaApi, ReglaNomenclador } from '@/types'
import type { Nomenclador } from '@/domain/nomenclador'

const TIPO_COLORES = [
  '#7B2D8B',
  '#2458A6',
  '#1B6CA8',
  '#C85A00',
  '#334155',
  '#1A7A4A',
  '#6B7385',
]

type EjeApi = Record<string, unknown>
type BloqueApi = Record<string, unknown>
type PlantillaApi = Record<string, unknown>

export const useCatalogoStore = defineStore('catalogo', () => {
  const arbol = ref<NodoCatalogo | null>(null)
  const ejes = ref<EjeApi[]>([])
  const bloques = ref<BloqueApi[]>([])
  const plantillas = ref<PlantillaApi[]>([])
  const familias = ref<FamiliaBombaApi[]>([])
  const nodos = ref<NodoCatalogoApiDto[]>([])
  const opcionesSistema = ref<OpcionSistemaApi[]>([])
  /** Mapa plano id → nodo para lookup O(1). */
  const opcionesSistemaPlano = ref<Map<string, OpcionSistemaApi>>(new Map())
  const reglasNomenclador = ref<ReglaNomenclador[]>([])
  const nomenclador = computed<Nomenclador>(() => ({
    posiciones: opcionesSistema.value,
    porId: opcionesSistemaPlano.value,
    reglas: reglasNomenclador.value,
  }))
  const cargado = shallowRef(false)
  const cargando = shallowRef(false)
  const error = shallowRef<string | null>(null)

  async function cargar() {
    if (cargado.value) return
    cargando.value = true
    error.value = null
    try {
      const [resArbol, resEjes, resBloques, resPlantillas, resFamilias, resNodos, resOpciones, resReglas] = await Promise.all([
        apiGetArbol(),
        apiGetEjes(),
        apiGetBloques(),
        apiGetPlantillas(),
        apiGetFamilias(),
        apiGetNodos(),
        apiGetOpcionesSistema(),
        apiGetReglasNomenclador().catch(() => ({ data: [] as ReglaNomenclador[] })),
      ])
      arbol.value = resArbol.data
      ejes.value = resEjes.data
      bloques.value = resBloques.data
      // Los datos que el producto pide al cotizar (días, años…) vienen dentro de camposAdicionales.
      plantillas.value = resPlantillas.data.map((p) => ({ ...p, campos: (p as { camposAdicionales?: { campos?: unknown[] } }).camposAdicionales?.campos ?? [] }))
      familias.value = resFamilias.data
      nodos.value = resNodos.data
      opcionesSistema.value = resOpciones.data
      opcionesSistemaPlano.value = flattenOpcionesSistema(resOpciones.data)
      reglasNomenclador.value = resReglas.data
      cargado.value = true
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error al cargar catálogo'
    } finally {
      cargando.value = false
    }
  }

  function invalidar() {
    cargado.value = false
  }

  function flattenOpcionesSistema(roots: OpcionSistemaApi[]): Map<string, OpcionSistemaApi> {
    const map = new Map<string, OpcionSistemaApi>()
    function walk(node: OpcionSistemaApi) {
      map.set(node.id, node)
      node.hijos?.forEach(walk)
    }
    roots.forEach(walk)
    return map
  }

  function opcionSistemaPorNombreClave(nombreClave: string): OpcionSistemaApi | null {
    return opcionesSistema.value.find((p) => p.nombreClave === nombreClave) ?? null
  }

  function opcionSistemaPorId(id: string): OpcionSistemaApi | null {
    return opcionesSistemaPlano.value.get(id) ?? null
  }

  function plantillaPorId(id: string): PlantillaApi | null {
    return plantillas.value.find((p) => (p as { id: string }).id === id) ?? null
  }

  function ejePorId(id: string): EjeApi | null {
    return ejes.value.find((e) => (e as { id: string }).id === id) ?? null
  }

  function bloquePorId(id: string): BloqueApi | null {
    return bloques.value.find((b) => (b as { id: string }).id === id) ?? null
  }

  function familiaPorId(id: string): FamiliaBombaApi | null {
    return familias.value.find((f) => f.id === id) ?? null
  }

  function nodoCatalogoPorId(id: string): NodoCatalogoApiDto | null {
    for (const n of nodos.value) {
      if (n.id === id) return n
      const h = n.hijos?.find((c) => c.id === id)
      if (h) return h
    }
    return null
  }

  function modeloPorId(familiaId: string, modeloId: string): ModeloBombaApi | null {
    return familiaPorId(familiaId)?.modelos.find((m) => m.id === modeloId) ?? null
  }

  function opcionesGolpes(familiaId: string, modeloId: string): number[] {
    const modelo = modeloPorId(familiaId, modeloId)
    if (!modelo) return []
    return [...new Set(modelo.tablaDesempeno.map((t) => t.golpesPorMinuto))]
  }

  function opcionesCabezal(familiaId: string, modeloId: string, golpes: number): string[] {
    const modelo = modeloPorId(familiaId, modeloId)
    if (!modelo) return []
    const filas = modelo.tablaDesempeno.filter((t) => t.golpesPorMinuto === golpes)
    return [...new Set(filas.map((t) => t.cabezalCodigo))]
  }

  function desempenoBomba(bomba: BombaRef): TablaDesempenoApi | null {
    if (!bomba?.familiaId || !bomba.modeloId) return null
    const modelo = modeloPorId(bomba.familiaId, bomba.modeloId)
    if (!modelo) return null
    return modelo.tablaDesempeno.find(
      (t) => t.golpesPorMinuto === Number(bomba.golpes) && t.cabezalCodigo === bomba.cabezal,
    ) ?? null
  }

  function nuevoItemDesdeHoja(hoja: { plantillaId: string; bomba?: BombaRef }): Record<string, unknown> {
    const plantilla = plantillaPorId(hoja.plantillaId) as (Record<string, unknown> & { campos?: { id: string; default: unknown }[]; defaults?: Record<string, string> }) | null
    const campos = Object.fromEntries((plantilla?.campos ?? []).map((c) => [c.id, c.default]))
    let bomba = hoja.bomba ?? null
    if (!bomba && (plantilla as { requiereBomba?: boolean } | null)?.requiereBomba) {
      const primeraFamilia = familias.value[0]
      const primerModelo = primeraFamilia?.modelos[0]
      const primeraFila = primerModelo?.tablaDesempeno[0]
      if (primeraFamilia && primerModelo && primeraFila) {
        bomba = {
          familiaId: primeraFamilia.id,
          modeloId: primerModelo.id,
          golpes: primeraFila.golpesPorMinuto,
          cabezal: primeraFila.cabezalCodigo,
        }
      }
    }
    return {
      id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      plantillaId: (plantilla as { id?: string } | null)?.id ?? hoja.plantillaId,
      opciones: { ...(plantilla?.defaults ?? {}) },
      bomba,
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

  function nodoIdDeItem(item: Record<string, unknown> | null): string | null {
    if (!item) return null
    const plantilla = plantillaPorId(item.plantillaId as string) as ({ requiereBomba?: boolean; id?: string } | null)
    if (!plantilla) return null
    const bomba = item.bomba as BombaRef | null | undefined
    if (!plantilla.requiereBomba || !bomba) return `pl:${plantilla.id}`
    const prefijo = plantilla.id === 'BOMBA' ? '' : `pl:${plantilla.id}:`
    return `${prefijo}mod:${bomba.familiaId}:${bomba.modeloId}`
  }

  function ancestrosDeNodo(nodoId: string | null): string[] {
    if (!nodoId) return []
    const raiz = arbolParaNavegacion()
    let ruta: string[] | null = null
    const visitar = (nodo: NodoNavegacion, acc: string[]) => {
      if (ruta) return
      if (nodo.id === nodoId) { ruta = acc; return }
      nodo.hijos?.forEach((h) => visitar(h, acc.concat(nodo.id)))
    }
    raiz.forEach((t) => visitar(t, []))
    return ruta ?? []
  }

  function buscarEnArbol(texto: string): Set<string> | null {
    const q = texto.trim().toLowerCase()
    if (!q) return null
    const hits = new Set<string>()
    const agregarSubarbol = (nodo: NodoNavegacion) => {
      hits.add(nodo.id)
      nodo.hijos?.forEach(agregarSubarbol)
    }
    const visitar = (nodo: NodoNavegacion, ruta: string[]) => {
      const match = [nodo.nombre, nodo.descripcion].filter(Boolean).some((s) => s!.toLowerCase().includes(q))
      if (match) {
        ruta.forEach((id) => hits.add(id))
        agregarSubarbol(nodo)
        return
      }
      nodo.hijos?.forEach((h) => visitar(h, ruta.concat(nodo.id)))
    }
    arbolParaNavegacion().forEach((t) => visitar(t, []))
    return hits
  }

  function arbolParaNavegacion(): NodoNavegacion[] {
    type PlantillaFull = {
      id: string
      tipoId: string
      nombre: string
      descripcion?: string
      svgKey?: string
      requiereBomba?: boolean
      familiasPermitidas?: string[]
    }

    function rangoModelo(modelo: ModeloBombaApi): string {
      const filas = modelo.tablaDesempeno
      if (!filas.length) return ''
      const min = Math.min(...filas.map((f) => Number(f.caudalMinLh)))
      const max = Math.max(...filas.map((f) => Number(f.caudalMaxLh)))
      const pres = Math.max(...filas.map((f) => Number(f.presionMaxBar)))
      return `${min} – ${max} l/h · hasta ${pres} bar`
    }

    function primeraSeleccion(familiaId: string, modelo: ModeloBombaApi): BombaRef {
      const fila = modelo.tablaDesempeno[0]
      return { familiaId, modeloId: modelo.id, golpes: fila.golpesPorMinuto, cabezal: fila.cabezalCodigo }
    }

    function nodosModelos(familia: FamiliaBombaApi, prefijo: string, plantillaId: string): NodoNavegacion[] {
      return familia.modelos.map((m) => ({
        id: `${prefijo}mod:${familia.id}:${m.id}`,
        nombre: m.id,
        descripcion: rangoModelo(m),
        hoja: { plantillaId, bomba: primeraSeleccion(familia.id, m) },
      }))
    }

    function nodosFamilias(familiasIds: string[], prefijo: string, plantillaId: string): NodoNavegacion[] {
      return familias.value
        .filter((f) => familiasIds.includes(f.id))
        .map((f) => ({
          id: `${prefijo}fam:${f.id}`,
          nombre: f.nombre,
          svgKey: f.svgKey,
          hijos: nodosModelos(f, prefijo, plantillaId),
        }))
    }

    type TipoApi = { id: string; nombre: string; color?: string }

    const tiposRaw = (arbol.value as unknown as { tipos?: TipoApi[] } | null)?.tipos

    if (tiposRaw && tiposRaw.length > 0) {
      return tiposRaw.map((tipo, idx) => {
        const color = tipo.color ?? TIPO_COLORES[idx % TIPO_COLORES.length]
        const plantillasDelTipo = plantillas.value.filter(
          (p) => (p as PlantillaFull).tipoId === tipo.id,
        ) as PlantillaFull[]

        const hijos: NodoNavegacion[] = tipo.id === 'bombas'
          ? (() => {
              const plantillaBomba = plantillas.value.find((p) => (p as PlantillaFull).id === 'BOMBA') as PlantillaFull | undefined
              return plantillaBomba
                ? nodosFamilias(plantillaBomba.familiasPermitidas ?? [], '', 'BOMBA')
                : []
            })()
          : plantillasDelTipo.map((p) =>
              p.requiereBomba
                ? {
                    id: `pl:${p.id}`,
                    nombre: p.nombre,
                    descripcion: p.descripcion,
                    svgKey: p.svgKey,
                    hijos: nodosFamilias(p.familiasPermitidas ?? [], `pl:${p.id}:`, p.id),
                  }
                : {
                    id: `pl:${p.id}`,
                    nombre: p.nombre,
                    descripcion: p.descripcion,
                    svgKey: p.svgKey,
                    hoja: { plantillaId: p.id },
                  },
            )

        return { id: tipo.id, nombre: tipo.nombre, color, hijos }
      })
    }

    const tiposInferidos = [...new Set(plantillas.value.map((p) => (p as PlantillaFull).tipoId))].filter(Boolean)
    return tiposInferidos.map((tipoId, idx) => {
      const color = TIPO_COLORES[idx % TIPO_COLORES.length]
      const plantillasDelTipo = plantillas.value.filter(
        (p) => (p as PlantillaFull).tipoId === tipoId,
      ) as PlantillaFull[]

      const nombre = tipoId === 'sistemas' ? 'Sistemas de dosificación'
        : tipoId === 'bombas' ? 'Bombas dosificadoras'
        : tipoId === 'polimero' ? 'Sistemas de polímero'
        : tipoId === 'agitadores' ? 'Agitadores'
        : tipoId === 'tableros' ? 'Tableros de comando'
        : tipoId === 'servicios' ? 'Servicios'
        : tipoId === 'adicionales' ? 'Adicionales y deducciones'
        : tipoId

      const hijos: NodoNavegacion[] = tipoId === 'bombas'
        ? (() => {
            const plantillaBomba = plantillas.value.find((p) => (p as PlantillaFull).id === 'BOMBA') as PlantillaFull | undefined
            return plantillaBomba
              ? nodosFamilias(plantillaBomba.familiasPermitidas ?? [], '', 'BOMBA')
              : []
          })()
        : plantillasDelTipo.map((p) =>
            p.requiereBomba
              ? {
                  id: `pl:${p.id}`,
                  nombre: p.nombre,
                  descripcion: p.descripcion,
                  svgKey: p.svgKey,
                  hijos: nodosFamilias(p.familiasPermitidas ?? [], `pl:${p.id}:`, p.id),
                }
              : {
                  id: `pl:${p.id}`,
                  nombre: p.nombre,
                  descripcion: p.descripcion,
                  svgKey: p.svgKey,
                  hoja: { plantillaId: p.id },
                },
          )

      return { id: tipoId, nombre, color, hijos }
    })
  }

  return {
    arbol,
    ejes,
    bloques,
    plantillas,
    familias,
    nodos,
    opcionesSistema,
    nomenclador,
    cargado,
    cargando,
    error,
    cargar,
    invalidar,
    plantillaPorId,
    ejePorId,
    bloquePorId,
    familiaPorId,
    nodoCatalogoPorId,
    modeloPorId,
    opcionesGolpes,
    opcionesCabezal,
    desempenoBomba,
    nuevoItemDesdeHoja,
    nodoIdDeItem,
    ancestrosDeNodo,
    buscarEnArbol,
    arbolParaNavegacion,
    opcionSistemaPorNombreClave,
    opcionSistemaPorId,
  }
})
