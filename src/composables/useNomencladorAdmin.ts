import { computed, ref, shallowRef } from 'vue'
import { apiArbolBorrador, apiEstadoPublicacion, apiGetNomenclador } from '@/api/admin'
import { useCatalogoStore } from '@/stores/catalogo'
import type { Nomenclador } from '@/domain/nomenclador'
import type { EstadoPublicacion, NomencladorAdmin, OpcionSistemaApi } from '@/types'

const nomenclador = ref<NomencladorAdmin | null>(null)
const arbol = ref<OpcionSistemaApi[]>([])
const estado = ref<EstadoPublicacion | null>(null)
const cargando = shallowRef(false)
const error = shallowRef('')

/** El borrador con la forma que usa el configurador, para simular una selección sin publicarlo. */
const borrador = computed<Nomenclador>(() => {
  const porId = new Map<string, OpcionSistemaApi>()
  const indexar = (nodo: OpcionSistemaApi) => {
    porId.set(nodo.id, nodo)
    nodo.hijos?.forEach(indexar)
  }
  arbol.value.forEach(indexar)
  return { posiciones: arbol.value, porId, reglas: nomenclador.value?.reglas ?? [] }
})

function mensajeDe(e: unknown): string {
  const respuesta = (e as { response?: { data?: { error?: string } } })?.response?.data
  return respuesta?.error ?? 'No se pudo guardar el cambio.'
}

async function recargar() {
  const [planilla, opciones, publicacion] = await Promise.all([
    apiGetNomenclador(),
    apiArbolBorrador(),
    apiEstadoPublicacion(),
  ])
  nomenclador.value = planilla.data
  arbol.value = opciones.data
  estado.value = publicacion.data
}

export function useNomencladorAdmin() {
  const catalogoStore = useCatalogoStore()

  async function cargar() {
    cargando.value = true
    try {
      await recargar()
    } catch (e) {
      error.value = mensajeDe(e)
    } finally {
      cargando.value = false
    }
  }

  /** Ejecuta un cambio, recarga la planilla y deja el configurador sin caché vieja. */
  async function guardar(cambio: () => Promise<unknown>): Promise<boolean> {
    error.value = ''
    try {
      await cambio()
      catalogoStore.invalidar()
      await recargar()
      return true
    } catch (e) {
      error.value = mensajeDe(e)
      return false
    }
  }

  return { nomenclador, borrador, estado, cargando, error, cargar, guardar }
}

export const tienePendientes = (texto: string | null) => /XXX|\bxx\b/i.test(texto ?? '')

/** Corta un texto en tramos para poder resaltar los "XXX" sin usar v-html. */
export const tramosDe = (texto: string | null) => (texto ?? '').split(/(XXX|\bxx\b)/i)
