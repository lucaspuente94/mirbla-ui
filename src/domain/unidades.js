const FACTOR_PRESION = { bar: 1, psi: 14.5038, kgcm2: 1.01972 }
const LABEL_PRESION = { bar: 'bar', psi: 'PSI', kgcm2: 'kg/cm²' }
const FACTOR_CAUDAL = { lh: 1, ld: 24, m3h: 0.001 }
const LABEL_CAUDAL = { lh: 'l/h', ld: 'l/d', m3h: 'm³/h' }

export const UNIDADES_PRESION = Object.keys(FACTOR_PRESION).map((id) => ({ id, label: LABEL_PRESION[id] }))
export const UNIDADES_CAUDAL = Object.keys(FACTOR_CAUDAL).map((id) => ({ id, label: LABEL_CAUDAL[id] }))

const nf = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const nf3 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 3 })
const nfEntero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

export function numero(n, enteros = false) {
  return (enteros ? nfEntero : nf).format(n)
}

export function presion(bar, unidad = 'bar') {
  const v = bar * (FACTOR_PRESION[unidad] ?? 1)
  return `${numero(v, unidad === 'psi')} ${LABEL_PRESION[unidad] ?? 'bar'}`
}

export function psiATexto(psi) {
  return `${numero(psi, true)} PSI`
}

export function caudal(lh, unidad = 'lh') {
  const v = lh * (FACTOR_CAUDAL[unidad] ?? 1)
  return `${(unidad === 'm3h' ? nf3 : nf).format(v)} ${LABEL_CAUDAL[unidad] ?? 'l/h'}`
}

export function kgcm2ABar(kg) {
  return kg / FACTOR_PRESION.kgcm2
}

export function moneda(valor, codigo = 'USD') {
  return `${codigo} ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(valor)}`
}

/** Convierte YYYY-MM-DD o DD/MM/AAAA a DD/MM/AAAA. */
export function formatFecha(fecha) {
  if (!fecha) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    const [aaaa, mm, dd] = fecha.split('-')
    return `${dd}/${mm}/${aaaa}`
  }
  return fecha
}

// Valor de un parámetro de proceso formateado en la unidad de la cotización.
export function valorParametro(param, valor, unidades = { presion: 'bar', caudal: 'lh' }) {
  if (valor === '' || valor == null) return '—'
  if (param.tipo !== 'numero') return String(valor)
  const n = Number(valor)
  if (param.magnitud === 'caudal') return caudal(n, unidades.caudal)
  if (param.magnitud === 'presion') return presion(n, unidades.presion)
  return `${numero(n)} ${param.unidad ?? ''}`.trim()
}
