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
