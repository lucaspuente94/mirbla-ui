import http from './http'
import type { NodoCatalogo, FamiliaBombaApi } from '@/types'

export function apiGetArbol() {
  return http.get<NodoCatalogo>('/catalogo/arbol')
}

export function apiGetEjes() {
  return http.get<Record<string, unknown>[]>('/catalogo/ejes')
}

export function apiGetBloques() {
  return http.get<Record<string, unknown>[]>('/catalogo/bloques')
}

export function apiGetPlantillas() {
  return http.get<Record<string, unknown>[]>('/catalogo/plantillas')
}

export function apiGetFamilias() {
  return http.get<FamiliaBombaApi[]>('/catalogo/familias')
}

export function apiGetNodos() {
  return http.get<import('@/types').NodoCatalogoApiDto[]>('/catalogo/nodos')
}

export function apiGetOpcionesSistema() {
  return http.get<import('@/types').OpcionSistemaApi[]>('/catalogo/opciones-sistema')
}

export function apiGetReglasNomenclador() {
  return http.get<import('@/types').ReglaNomenclador[]>('/catalogo/nomenclador/reglas')
}
