import { reactive } from 'vue'

const EJES_BASE = {
  cantidadBombas: {
    id: 'cantidadBombas',
    nombre: 'Bombas',
    valores: [
      { id: '1', label: '1 activa', codigo: 'SQS', descripcion: 'Sistema simple' },
      { id: '2', label: '1 activa + 1 stand-by', codigo: 'SQD', descripcion: 'Sistema dual' },
    ],
  },
  materialLinea: {
    id: 'materialLinea',
    nombre: 'Material de líneas',
    valores: [
      { id: 'AISI316', label: 'AISI 316 tubing', codigo: 'S6', texto: 'acero inoxidable AISI 316' },
      { id: 'PP', label: 'Polipropileno / PVC', codigo: 'PV', texto: 'material sintético (polipropileno)' },
    ],
  },
  clasePresion: {
    id: 'clasePresion',
    nombre: 'Presión de impulsión',
    valores: [
      { id: '1000', label: 'Baja < 1.000 PSI', titulo: 'BAJA PRESIÓN < 1.000 PSI', psi: 1000, codigo: 'BP' },
      { id: '3100', label: 'Media < 3.100 PSI', titulo: 'MEDIA PRESIÓN < 3.100 PSI', psi: 3100, codigo: 'MP' },
      { id: '6000', label: 'Alta < 6.000 PSI', titulo: 'ALTA PRESIÓN < 6.000 PSI', psi: 6000, codigo: 'AP' },
    ],
  },
  area: {
    id: 'area',
    nombre: 'Área clasificada',
    valores: [
      { id: 'EXD', label: 'Exd (ATEX / IECEx)', codigo: 'EX' },
      { id: 'STD', label: 'Estándar IP55', codigo: 'ST' },
    ],
  },
  tanque: {
    id: 'tanque',
    nombre: 'Depósito químico',
    valores: [
      { id: 'TQ1000', label: 'TQ1000 PEAD 1.000 L', litros: 1000, codigo: 'TQ1000' },
      { id: 'TQ2000', label: 'TQ2000 AISI 316 2.000 L', litros: 2000, codigo: 'TQ2000S6' },
      { id: 'BIN1000', label: 'BIN1000 cúbico 1.000 L', litros: 1000, codigo: 'BIN1000' },
    ],
  },
  tablero: {
    id: 'tablero',
    nombre: 'Tablero de potencia',
    valores: [
      { id: 'ONOFF', label: 'Marcha-parada ON-OFF', codigo: 'M1' },
      { id: 'VDF', label: 'Variador de frecuencia', codigo: 'M3' },
    ],
  },
  caudalimetro: {
    id: 'caudalimetro',
    nombre: 'Caudalímetro',
    valores: [
      { id: 'MICROMOTION', label: 'Micromotion Elite CMF', codigo: 'CM' },
      { id: 'RUEDAS', label: 'Ruedas ovaladas LC', codigo: 'LC' },
      { id: 'NINGUNO', label: 'Sin caudalímetro', codigo: '' },
    ],
  },
  materialTanque: {
    id: 'materialTanque',
    nombre: 'Material del tanque',
    valores: [
      { id: 'INOX', label: 'Acero inoxidable AISI 304', corto: 'INOXIDABLE', texto: 'acero inoxidable AISI 304' },
      { id: 'PP', label: 'Polipropileno', corto: 'POLIPROPILENO', texto: 'polipropileno' },
    ],
  },
}

export function valorEje(ejeId, valorId) {
  return EJES[ejeId]?.valores.find((v) => v.id === valorId) ?? null
}

export const EJES = reactive(JSON.parse(JSON.stringify(EJES_BASE)))
