import http from './http'
import type { CondicionesOferta, OfertaComercial, PdfResponse, PrecioItem } from '@/types'

export function apiGetCotizacionComercial(id: number) {
  return http.get<OfertaComercial>(`/comercial/cotizaciones/${id}`)
}

export function apiGuardarCondicionesComerciales(id: number, condiciones: CondicionesOferta) {
  return http.put(`/comercial/cotizaciones/${id}`, condiciones)
}

export function apiGuardarPrecios(id: number, precios: PrecioItem[]) {
  return http.put(`/comercial/cotizaciones/${id}/precios`, precios)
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
