import type { ClienteDatos, CondicionIva, ContactoDatos } from '@/types'

export const CONDICIONES_IVA: Array<{ valor: CondicionIva; nombre: string }> = [
  { valor: 'responsable_inscripto', nombre: 'Responsable inscripto' },
  { valor: 'monotributo', nombre: 'Monotributo' },
  { valor: 'exento', nombre: 'Exento' },
  { valor: 'consumidor_final', nombre: 'Consumidor final' },
  { valor: 'exterior', nombre: 'Cliente del exterior' },
]

export const PROVINCIAS = [
  'Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa',
  'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan',
  'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
]

export function nombreCondicionIva(valor?: CondicionIva | null) {
  return CONDICIONES_IVA.find((c) => c.valor === valor)?.nombre ?? ''
}

export function clienteVacio(razonSocial = ''): ClienteDatos {
  return {
    razonSocial, cuit: '', condicionIva: null, email: '', telefono: '', sitioWeb: '',
    direccion: '', ciudad: '', provincia: '', pais: 'Argentina', observaciones: '',
  }
}

export function contactoVacio(): ContactoDatos {
  return { nombre: '', cargo: '', email: '', telefono: '' }
}

/** Lleva lo tipeado a 30-12345678-9 a medida que se escribe. */
export function formatearCuit(texto: string) {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 10) return `${d.slice(0, 2)}-${d.slice(2)}`
  return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}`
}

const PESOS_CUIT = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

/** Dígito verificador de AFIP (módulo 11). */
export function cuitValido(texto: string) {
  const d = texto.replace(/\D/g, '')
  if (d.length !== 11) return false
  const suma = PESOS_CUIT.reduce((acc, peso, i) => acc + peso * Number(d[i]), 0)
  const resto = 11 - (suma % 11)
  const verificador = resto === 11 ? 0 : resto === 10 ? 9 : resto
  return verificador === Number(d[10])
}

export function emailValido(texto: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto)
}
