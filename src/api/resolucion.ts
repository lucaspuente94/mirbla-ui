import http from './http'

export function apiPreviewItem(payload: Record<string, unknown>) {
  return http.post<Record<string, unknown>>('/resolucion/item/preview', payload)
}

export function apiResolverItem(payload: Record<string, unknown>, etiqueta = '') {
  return http.post<Record<string, unknown>>('/resolucion/item', payload, { params: { etiqueta } })
}

export function apiSugerirBomba(payload: { caudalMin?: number; caudalMax?: number; presionBar?: number; familiasPermitidas?: string[] }) {
  return http.post<Record<string, unknown> | null>('/resolucion/sugerir', payload)
}
