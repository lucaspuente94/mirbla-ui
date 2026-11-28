import http from './http'
import type {
  CotizacionDetalle,
  CondicionesComerciales,
  PdfResponse,
  Paginated,
  CotizacionResumen,
} from '@/types'

export function apiGetCotizacionComercial(id: number) {
  return http.get<CotizacionDetalle>(`/comercial/cotizaciones/${id}`)
}

export function apiGuardarCondicionesComerciales(
  id: number,
  payload: CondicionesComerciales
) {
  return http.put(`/comercial/cotizaciones/${id}`, payload)
}

export function apiGuardarPrecios(
  id: number,
  precios: Array<{ itemId: number; precioUnitario: number | null; incluirEnTotal: boolean }>
) {
  return http.put(`/comercial/cotizaciones/${id}/precios`, { precios })
}

export function apiMarcarListaParaGenerar(id: number) {
  return http.post(`/comercial/cotizaciones/${id}/lista`)
}

export function apiDevolverATecnico(id: number, motivo: string) {
  return http.post(`/comercial/cotizaciones/${id}/devolver`, { motivo })
}

export function apiGenerarPdfComercial(id: number) {
  return http.post<PdfResponse>(`/pdf/cotizaciones/${id}/comercial`)
}

export function apiListarComercial(params?: { estado?: string; page?: number; size?: number }) {
  return http.get<Paginated<CotizacionResumen>>('/comercial/cotizaciones', { params })
}
