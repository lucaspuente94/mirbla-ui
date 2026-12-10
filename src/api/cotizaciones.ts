import http from './http'
import type {
  CotizacionResumen,
  BombaRef,
  CotizacionDetalle,
  CotizacionGuardada,
  EncabezadoCotizacion,
  EventoHistorial,
  Paginated,
  PdfResponse,
} from '@/types'

// ── Lista ──────────────────────────────────────────────────
export function apiListarCotizaciones(params?: { page?: number; size?: number; estado?: string; q?: string; [key: string]: unknown }) {
  return http.get<Paginated<CotizacionResumen>>('/cotizaciones', { params })
}

// ── Crear ──────────────────────────────────────────────────
export function apiCrearCotizacion(payload: Partial<EncabezadoCotizacion> & Record<string, unknown>) {
  return http.post<CotizacionDetalle>('/cotizaciones', payload)
}

// ── Detalle ────────────────────────────────────────────────
export function apiGetCotizacion(id: number) {
  return http.get<CotizacionDetalle>(`/cotizaciones/${id}`)
}

/** La cotización tal como quedó guardada: es lo que imprime el PDF. */
export function apiGetCotizacionGuardada(id: number) {
  return http.get<CotizacionGuardada>(`/cotizaciones/${id}`)
}

// ── Encabezado ─────────────────────────────────────────────
export function apiActualizarEncabezado(id: number, payload: Partial<EncabezadoCotizacion>) {
  return http.put<CotizacionDetalle>(`/cotizaciones/${id}/encabezado`, payload)
}

// ── Ítems ──────────────────────────────────────────────────
/** Lo que se guarda de un ítem; el servidor resuelve los textos y devuelve la cotización completa. */
export interface ItemPayload {
  plantillaId: string
  relacion: string
  cantidad: number
  tag: string | null
  detallePuntual: string | null
  opciones: Record<string, string>
  bomba: BombaRef | null
  campos: Record<string, unknown>
  bloquesExcluidos: string[]
  detallesBloque: Record<string, string>
  textosEditados: Record<string, string>
}

export function apiAgregarItem(id: number, payload: ItemPayload) {
  return http.post<CotizacionGuardada>(`/cotizaciones/${id}/items`, payload)
}

export function apiActualizarItem(id: number, itemId: number, payload: ItemPayload) {
  return http.put<CotizacionGuardada>(`/cotizaciones/${id}/items/${itemId}`, payload)
}

export function apiReordenarItems(id: number, itemIds: number[]) {
  return http.put<CotizacionGuardada>(`/cotizaciones/${id}/items/orden`, { itemIds })
}

export interface NotaPayload {
  tipo: 'aclaracion' | 'desvio'
  origen: 'biblioteca' | 'especifica'
  notaBibliotecaId: number | null
  texto: string
  orden: number
}

export function apiActualizarNotas(id: number, notas: NotaPayload[]) {
  return http.put<CotizacionGuardada>(`/cotizaciones/${id}/notas`, { notas })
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

/** Un técnico toma una cotización devuelta que quedó sin destinatario. */
export function apiTomarCotizacion(id: number) {
  return http.post<CotizacionGuardada>(`/cotizaciones/${id}/tomar`)
}

export function apiGetHistorial(id: number) {
  return http.get<EventoHistorial[]>(`/cotizaciones/${id}/historial`)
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

export function apiEditarBloque(cotId: number, bloqueResueltoId: number, textoEditado: string | null) {
  return http.patch(`/cotizaciones/${cotId}/bloques/${bloqueResueltoId}`, { textoEditado })
}

export function apiEditarTextosCotizacion(cotId: number, payload: { introEditada?: string | null; textoPuenteEditado?: string | null }) {
  return http.patch(`/cotizaciones/${cotId}/textos`, payload)
}
