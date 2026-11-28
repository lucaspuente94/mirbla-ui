// Parámetros de proceso (condiciones de operación). El usuario elige el parámetro
// y carga el valor; nunca escribe el nombre. Los numéricos se guardan en unidad
// canónica (l/h, bar) y se imprimen en la unidad elegida para la cotización.

export const PARAMETROS_PROCESO = [
  { id: 'quimico', nombre: 'Químico a dosificar', tipo: 'texto', placeholder: 'Ej.: Antiincrustante, nafta, DRA' },
  { id: 'concentracion', nombre: 'Concentración', tipo: 'texto', placeholder: 'Ej.: 0,025 % P/P' },
  { id: 'densidad', nombre: 'Densidad', tipo: 'numero', unidad: 'kg/m³' },
  { id: 'viscosidad', nombre: 'Viscosidad', tipo: 'texto', placeholder: 'Ej.: 800 a 1.000 cP' },
  { id: 'caudalMin', nombre: 'Caudal mínimo', tipo: 'numero', magnitud: 'caudal' },
  { id: 'caudalMax', nombre: 'Caudal máximo', tipo: 'numero', magnitud: 'caudal' },
  { id: 'caudalSolucion', nombre: 'Caudal de solución diluida', tipo: 'numero', magnitud: 'caudal' },
  { id: 'caudalPolvo', nombre: 'Caudal de polvo', tipo: 'numero', unidad: 'kg/h' },
  { id: 'presionSuccion', nombre: 'Presión de succión', tipo: 'numero', magnitud: 'presion' },
  { id: 'presionDescarga', nombre: 'Presión de descarga', tipo: 'numero', magnitud: 'presion' },
  { id: 'presionAire', nombre: 'Presión de aire disponible', tipo: 'numero', magnitud: 'presion' },
  { id: 'temperatura', nombre: 'Temperatura de operación', tipo: 'numero', unidad: '°C' },
  { id: 'energia', nombre: 'Energía eléctrica disponible', tipo: 'texto', placeholder: 'Ej.: 220/380 V, 50 Hz' },
  { id: 'area', nombre: 'Clasificación de área', tipo: 'opcion', opciones: ['Área explosiva (Exd)', 'Área no clasificada'] },
]

export function parametroPorId(id) {
  return PARAMETROS_PROCESO.find((p) => p.id === id) ?? null
}

export function unidadCanonica(param) {
  if (param.magnitud === 'caudal') return 'l/h'
  if (param.magnitud === 'presion') return 'bar'
  return param.unidad ?? ''
}

// Extrae los datos que sirven para sugerir una bomba.
export function procesoParaBomba(condiciones) {
  const val = (id) => {
    const c = condiciones.find((x) => x.parametroId === id)
    return c && c.valor !== '' && c.valor != null ? Number(c.valor) : null
  }
  const caudalMax = val('caudalMax') ?? val('caudalSolucion')
  const presionBar = val('presionDescarga')
  if (caudalMax == null && presionBar == null) return null
  return { caudalMin: val('caudalMin') ?? 0, caudalMax: caudalMax ?? 0, presionBar: presionBar ?? 0 }
}
