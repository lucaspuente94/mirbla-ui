import { ref, shallowRef } from 'vue'
import { apiGetNomenclador } from '@/api/admin'
import { useCatalogoStore } from '@/stores/catalogo'
import type { NomencladorAdmin } from '@/types'

const nomenclador = ref<NomencladorAdmin | null>(null)
const cargando = shallowRef(false)
const error = shallowRef('')

function mensajeDe(e: unknown): string {
  const respuesta = (e as { response?: { data?: { error?: string } } })?.response?.data
  return respuesta?.error ?? 'No se pudo guardar el cambio.'
}

export function useNomencladorAdmin() {
  const catalogoStore = useCatalogoStore()

  async function cargar() {
    cargando.value = true
    try {
      nomenclador.value = (await apiGetNomenclador()).data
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
      nomenclador.value = (await apiGetNomenclador()).data
      return true
    } catch (e) {
      error.value = mensajeDe(e)
      return false
    }
  }

  return { nomenclador, cargando, error, cargar, guardar }
}

export const tienePendientes = (texto: string | null) => /XXX|\bxx\b/i.test(texto ?? '')
