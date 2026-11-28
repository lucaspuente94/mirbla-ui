// Cotizaciones reales reproducidas con el catálogo en árbol. Son el contenido que
// carga el wizard al clonar / revisar, y lo que muestra el detalle de cotización.
// Se respeta lo que cada documento original tenía (p. ej. POSCO no lleva notas ni garantía).

import { NOTAS_BIBLIOTECA, COMERCIAL_DEFAULT } from './textos.js'
import { plantillaPorId } from './catalogo/plantillas.js'

function item(id, plantillaId, extra = {}) {
  const p = plantillaPorId(plantillaId)
  return {
    id,
    plantillaId,
    opciones: { ...p.defaults, ...(extra.opciones ?? {}) },
    bomba: extra.bomba ?? null,
    cantidad: extra.cantidad ?? 1,
    tag: extra.tag ?? '',
    relacion: extra.relacion ?? { tipo: 'principal' },
    detalle: extra.detalle ?? '',
    campos: { ...Object.fromEntries((p.campos ?? []).map((c) => [c.id, c.default])), ...(extra.campos ?? {}) },
    bloquesExcluidos: extra.bloquesExcluidos ?? [],
    detallesBloque: extra.detallesBloque ?? {},
    equiposIds: extra.equiposIds ?? [],
  }
}

const nota = (id) => {
  const n = NOTAS_BIBLIOTECA.find((x) => x.id === id)
  return { id, origen: 'biblioteca', texto: n.texto, flag: n.flag, tipo: n.tipo ?? 'aclaracion' }
}
const notaPropia = (id, texto, tipo = 'aclaracion') => ({ id, origen: 'propia', texto, tipo })
const cond = (parametroId, valor, observacion = '') => ({ id: `c-${parametroId}`, parametroId, valor, observacion })

const FA = (modeloId, golpes, cabezal = 'S6') => ({ familiaId: 'FA', modeloId, golpes, cabezal })

function equipo(nro, servicio, quimico, tag, psvSet, caudalMin, caudalMax, bomba) {
  return { id: `eq-${nro}`, nro, servicio, quimico, tag, psvSet, caudalMin, caudalMax, bomba }
}

const EQUIPOS_SACDE = [
  equipo(1, 'Manifold de ingreso', 'Antiincrustante', 'SK-1535', 12.5, 0.125, 2.917, FA('FA 6', 115)),
  equipo(4, 'Calentador neutralización', 'Antiincrustante', 'SK-1505', 6, 0.018, 0.9, FA('FA 6', 36)),
  equipo(5, 'Ingreso TK-1830 descargadero', 'Antiincrustante', 'SK-1506', 3.5, 0.42, 8.4, FA('FA 12', 115)),
  equipo(6, 'TK agua de lavado', 'Biocida', 'SK-1507', 3.5, 0.021, 2.025, { familiaId: 'SVM', modeloId: 'SVM 9', golpes: 25, cabezal: 'PV' }),
  equipo(7, 'Bombas de transferencia', 'Biocida', 'SK-1508', 3.5, 0.063, 5.625, { familiaId: 'SVM', modeloId: 'SVM 9', golpes: 25, cabezal: 'PV' }),
  equipo(14, 'Manifold de entrada', 'Desemulsificador', 'SK-1538', 12.5, 0.417, 7.778, FA('FA 12', 70)),
  equipo(17, 'Desemul. inversa, prev. skimmer', 'Desemulsificador', 'SK-1515', 3.5, 0.125, 9, FA('FA 12', 115)),
  equipo(25, 'Colector de tanques petróleo', 'Inh. de parafinas', 'SK-1522', 3.5, 0.208, 13.333, FA('FA 15', 115)),
  equipo(31, 'Líquidos compresor ppal.', 'Metanol', 'SK-1524', 107, 0.006, 5.104, { familiaId: 'BE2AP', modeloId: 'BE2 12 AP', golpes: 100, cabezal: 'S6' }),
  equipo(33, 'Gas - reciclo largo de comp. HH', 'Metanol', 'SK-1546', 107, 0.417, 3.646, { familiaId: 'BE2AP', modeloId: 'BE2 12 AP', golpes: 50, cabezal: 'S6' }),
  equipo(38, 'TK 1836 neutralización', 'Regulador pH', 'SK-1526', 3.5, 0.006, 0.3, FA('FA 6', 25)),
  equipo(45, 'Ingreso a UFLO 2107', 'Floculante', 'SK-1532', 3.5, 0.013, 0.625, FA('FA 6', 25)),
  equipo(49, 'Para tanques de petróleo (disc.)', 'MEG', 'SK-1533', 3.5, 0.96, 4.8, FA('FA 12', 70)),
]

const ids = (...nros) => nros.map((n) => `eq-${n}`)

export const PRESETS = {
  1: {
    tipoPropuesta: 'firme',
    cliente: 'POSCO Argentina S.A.',
    contacto: 'Fidel Ángel León',
    refInterna: 'POSCO14.0926',
    prNumero: '1432',
    nombreProyecto: '',
    fecha: '2026-09-14',
    unidades: { presion: 'bar', caudal: 'm3h' },
    condiciones: [
      cond('caudalSolucion', 1930),
      cond('concentracion', '0,025 % P/P'),
      cond('caudalPolvo', 0.48, 'suministro manual a tolva mediante bolsas de 25 kg'),
    ],
    items: [
      item('p1-dpc-inox', 'DPC', { opciones: { materialTanque: 'INOX' } }),
      item('p1-dpc-pp', 'DPC', { opciones: { materialTanque: 'PP' }, relacion: { tipo: 'alternativa' }, bloquesExcluidos: ['dpcComposicion', 'dpcFuncionamiento'], detalle: 'Ídem ítem 1a, con la diferencia de que el tanque será construido en polipropileno.' }),
      item('p1-spp', 'SPP'),
    ],
    notas: [],
    garantiaIncluida: false,
    comercial: { ...COMERCIAL_DEFAULT, incluir: true, precios: { 'p1-dpc-inox': 35980, 'p1-dpc-pp': 28980, 'p1-spp': 18860 } },
  },

  2: {
    tipoPropuesta: 'firme',
    cliente: 'SACDE S.A.',
    clienteFinal: 'PAMPA Energía',
    contacto: 'Walter González',
    refInterna: 'SACDE26.0925',
    revision: 'rev2',
    prNumero: '1344',
    nombreProyecto: '50 skids de dosificación química',
    fecha: '2025-11-19',
    condiciones: [],
    listaEquipos: EQUIPOS_SACDE,
    items: [
      item('p2-bp', 'SQ', { opciones: { cantidadBombas: '1', materialLinea: 'AISI316', clasePresion: '1000', area: 'EXD', tanque: 'TQ1000', tablero: 'ONOFF', caudalimetro: 'MICROMOTION' }, bomba: FA('FA 6', 115), equiposIds: ids(1, 4, 5, 14, 17, 25, 38, 45, 49), detallesBloque: { skid: 'Revestido según SISTEMA 1 del documento 1046-RDA-P-ET-105.' } }),
      item('p2-ap', 'SQ', { opciones: { cantidadBombas: '1', materialLinea: 'AISI316', clasePresion: '6000', area: 'EXD', tanque: 'TQ1000', tablero: 'ONOFF', caudalimetro: 'MICROMOTION' }, bomba: { familiaId: 'BE2AP', modeloId: 'BE2 12 AP', golpes: 100, cabezal: 'S6' }, equiposIds: ids(31, 33) }),
      item('p2-bio', 'SQ', { opciones: { cantidadBombas: '1', materialLinea: 'PP', clasePresion: '1000', area: 'EXD', tanque: 'TQ1000', tablero: 'ONOFF', caudalimetro: 'MICROMOTION' }, bomba: { familiaId: 'SVM', modeloId: 'SVM 9', golpes: 25, cabezal: 'PV' }, equiposIds: ids(6, 7) }),
      item('p2-aisl', 'AISLACION'),
      item('p2-startup', 'STARTUP', { campos: { dias: 10 } }),
      item('p2-kits', 'KITS', { campos: { anios: 2 }, equiposIds: EQUIPOS_SACDE.map((e) => e.id) }),
      item('p2-ded', 'DEDUCCION_CAUDALIMETRO'),
    ],
    notas: [
      notaPropia('p2-n1', 'Se toman como valores reales de caudal y presión a dosificar los especificados en el archivo "Resumen de consumo de químicos", ya que en distintos archivos se encuentran valores distintos.'),
      notaPropia('p2-n2', 'Para los skids con autonomía de 1.000 L se seleccionará un BIN 1000; para los de 2 o 3 m³ se seleccionará un skid de 2.500 L estándar Mirbla, que ocupa menos lugar.'),
      nota('n-motores'),
      nota('n-dilucion'),
      nota('n-boquilla'),
    ],
    garantiaIncluida: false,
    comercial: { ...COMERCIAL_DEFAULT, precios: {} },
  },

  3: {
    tipoPropuesta: 'firme',
    cliente: 'Trafigura Argentina',
    contacto: 'Sr. Marcelo Caro',
    refInterna: 'Trafigura17.0125',
    prNumero: '',
    nombreProyecto: 'Reemplazo bombas ISMR 5.7 DC 600 P',
    fecha: '2025-01-17',
    condiciones: [
      cond('quimico', 'Nafta'),
      cond('densidad', 766),
      cond('caudalMin', 0),
      cond('caudalMax', 800),
      cond('presionSuccion', 9),
      cond('presionDescarga', 11),
      cond('presionAire', 7),
      cond('energia', '220/380 V, 50 Hz'),
      cond('area', 'Área explosiva (Exd)'),
    ],
    items: [
      item('p3-sqd', 'SQ', { opciones: { cantidadBombas: '2', materialLinea: 'AISI316', clasePresion: '1000', area: 'EXD', tanque: 'TQ1000', tablero: 'VDF', caudalimetro: 'NINGUNO' }, bomba: { familiaId: 'BE5H', modeloId: 'BE5H 100', golpes: 82, cabezal: 'S6' }, bloquesExcluidos: ['deposito', 'batea'], detalle: 'El sistema toma succión directa de la línea de proceso; no incluye depósito ni batea.' }),
    ],
    notas: [nota('n-paro'), nota('n-diseno'), nota('n-databook'), nota('n-pruebas'), nota('n-hormigon'), nota('n-canieria')],
    garantiaIncluida: true,
    comercial: { ...COMERCIAL_DEFAULT, incluir: false, precios: {} },
  },

  4: {
    tipoPropuesta: 'firme',
    cliente: 'WOOD',
    clienteFinal: 'YPF S.A.',
    contacto: 'Omar Ramos',
    refInterna: 'WOODYPF20.0525',
    prNumero: '',
    nombreProyecto: 'YPF Refinerías – paquetes de químicos',
    fecha: '2025-05-21',
    condiciones: [],
    items: [
      item('p4-l2061', 'SQ', { tag: 'L 2061 – Antifoulant injection package', opciones: { cantidadBombas: '2', materialLinea: 'AISI316', clasePresion: '1000', area: 'STD', tanque: 'TQ2000', tablero: 'ONOFF', caudalimetro: 'NINGUNO' }, bomba: { familiaId: 'SVM', modeloId: 'SVM 12', golpes: 115, cabezal: 'S6' } }),
      item('p4-l2061b', 'SQ', { tag: 'L 2061 – Antifoulant injection package', opciones: { cantidadBombas: '2', materialLinea: 'AISI316', clasePresion: '1000', area: 'STD', tanque: 'TQ1000', tablero: 'ONOFF', caudalimetro: 'NINGUNO' }, bomba: { familiaId: 'SVM', modeloId: 'SVM 12', golpes: 115, cabezal: 'S6' }, relacion: { tipo: 'alternativa' } }),
    ],
    notas: [nota('n-api675'), nota('n-memoria'), nota('n-ensayos-motor'), nota('n-hormigon'), nota('n-canieria'), nota('n-repuestos')],
    garantiaIncluida: true,
    comercial: { ...COMERCIAL_DEFAULT, incluir: false, precios: {} },
  },

  5: {
    tipoPropuesta: 'budget',
    cliente: 'YPF Ductos',
    contacto: 'Sr. Lautaro Tenuto',
    refInterna: 'YPFDuctos19.0325',
    prNumero: '1298',
    nombreProyecto: 'Agitador BIN1000 para DRA',
    fecha: '2025-03-19',
    condiciones: [cond('quimico', 'DRA'), cond('viscosidad', 'entre 800 y 1.000 cP')],
    items: [
      item('p5-ag', 'AGITADOR'),
      item('p5-vdf', 'TABLERO_VDF_EXD', { relacion: { tipo: 'opcional' } }),
      item('p5-onoff', 'TABLERO_ONOFF_EXD', { relacion: { tipo: 'opcional' } }),
    ],
    notas: [],
    garantiaIncluida: false,
    comercial: { ...COMERCIAL_DEFAULT, incluir: false, precios: {} },
  },
}

export function presetComoForm(id) {
  const p = PRESETS[id]
  if (!p) return null
  return {
    tipoPropuesta: 'firme',
    clienteFinal: '',
    revision: '',
    ciudad: 'Haedo',
    condiciones: [],
    listaEquipos: [],
    notasEnabled: true,
    garantiaIncluida: true,
    garantiaManual: true,
    unidades: { presion: 'bar', caudal: 'lh' },
    ...JSON.parse(JSON.stringify(p)),
  }
}
