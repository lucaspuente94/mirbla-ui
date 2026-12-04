import type { EstadoCotizacion } from '@/types'

export type Sector = 'tecnico' | 'comercial'

export const SECTORES: Record<Sector, string> = { tecnico: 'Técnico', comercial: 'Comercial' }

/** Quién tiene la cotización en cada estado y qué falta para que avance. `paso` es su lugar en el recorrido. */
export const ESTADOS: Record<EstadoCotizacion, { sector: Sector | null; paso: number; falta: string }> = {
  borrador_tecnico: { sector: 'tecnico', paso: 0, falta: 'Técnico la está armando. Falta enviarla a Comercial.' },
  en_revision: { sector: 'tecnico', paso: 0, falta: 'Comercial la devolvió. Falta corregirla y reenviarla.' },
  pendiente_precio: { sector: 'comercial', paso: 1, falta: 'Espera que Comercial cargue los precios.' },
  en_proceso_comercial: { sector: 'comercial', paso: 1, falta: 'Comercial está cargando precios y condiciones.' },
  lista_para_generar: { sector: 'comercial', paso: 2, falta: 'Tiene precios. Falta generar el PDF comercial.' },
  generada: { sector: null, paso: 3, falta: 'La oferta comercial ya se generó.' },
}

export const RECORRIDO = ['Armado técnico', 'Precios de Comercial', 'Lista para generar', 'Generada']

const EN_COMERCIAL: EstadoCotizacion[] = ['pendiente_precio', 'en_proceso_comercial', 'en_revision', 'lista_para_generar', 'generada']

/** La oferta comercial existe desde que Técnico la envía; antes no hay nada que abrir. */
export function tieneOfertaComercial(estado: EstadoCotizacion) {
  return EN_COMERCIAL.includes(estado)
}
