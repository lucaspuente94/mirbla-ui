import http from './http'
import type { CondicionesOferta, CorreccionItem, OfertaComercial, PdfResponse, PrecioItem, PrecioSugerido } from '@/types'

export function apiGetCotizacionComercial(id: number) {
  return http.get<OfertaComercial>(`/comercial/cotizaciones/${id}`)
}

/** Último precio ofertado para la misma configuración de cada ítem. */
export function apiGetPreciosSugeridos(id: number) {
  return http.get<PrecioSugerido[]>(`/comercial/cotizaciones/${id}/sugerencias`)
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

export function apiDevolverATecnico(
  id: number,
  devolucion: { motivo: string; destino: 'autor' | 'todos'; items: CorreccionItem[] },
) {
  return http.post(`/comercial/cotizaciones/${id}/devolver`, devolucion)
}

export function apiGenerarPdfComercial(id: number) {
  return http.post<PdfResponse>(`/pdf/cotizaciones/${id}/comercial`)
}
