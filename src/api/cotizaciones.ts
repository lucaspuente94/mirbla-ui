import http from './http'
import type {
  CotizacionResumen,
  CotizacionDetalle,
  EncabezadoCotizacion,
  ItemCotizacion,
  Paginated,
  PdfResponse,
} from '@/types'

// ── Lista ──────────────────────────────────────────────────
export function apiListarCotizaciones(params?: { page?: number; size?: number; estado?: string; q?: string; [key: string]: unknown }) {
  return http.get<Paginated<CotizacionResumen>>('/cotizaciones', { params })
}

// ── Crear ──────────────────────────────────────────────────
export function apiCrearCotizacion(payload: EncabezadoCotizacion & Record<string, unknown>) {
  return http.post<CotizacionDetalle>('/cotizaciones', payload)
}

// ── Detalle ────────────────────────────────────────────────
export function apiGetCotizacion(id: number) {
  return http.get<CotizacionDetalle>(`/cotizaciones/${id}`)
}

// ── Encabezado ─────────────────────────────────────────────
export function apiActualizarEncabezado(id: number, payload: Partial<EncabezadoCotizacion>) {
  return http.put<CotizacionDetalle>(`/cotizaciones/${id}/encabezado`, payload)
}

// ── Ítems ──────────────────────────────────────────────────
export function apiAgregarItem(id: number, payload: Omit<ItemCotizacion, 'id' | 'numeroDisplay'>) {
  return http.post<ItemCotizacion>(`/cotizaciones/${id}/items`, payload)
}

export function apiActualizarItem(
  id: number,
  itemId: number,
  payload: Partial<ItemCotizacion>
) {
  return http.put<ItemCotizacion>(`/cotizaciones/${id}/items/${itemId}`, payload)
}

export function apiEliminarItem(id: number, itemId: number) {
  return http.delete(`/cotizaciones/${id}/items/${itemId}`)
}

// ── Flujo de estados ───────────────────────────────────────
export function apiEnviarAComercial(id: number) {
  return http.post(`/cotizaciones/${id}/enviar-comercial`)
}

export function apiReenviarAComercial(id: number) {
  return http.post(`/cotizaciones/${id}/reenviar`)
}

// ── Duplicar / revisión ────────────────────────────────────
export function apiDuplicarCotizacion(id: number) {
  return http.post<CotizacionDetalle>(`/cotizaciones/${id}/duplicar`)
}

export function apiNuevaRevision(id: number) {
  return http.post<CotizacionDetalle>(`/cotizaciones/${id}/nueva-revision`)
}

// ── PDF ────────────────────────────────────────────────────
export function apiGenerarPdfTecnico(id: number) {
  return http.post<PdfResponse>(`/pdf/cotizaciones/${id}/tecnico`)
}
