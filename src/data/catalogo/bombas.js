import { reactive } from 'vue'

const PINTURA = [
  { n: 2, t: 'Cabezal: acero inoxidable (S6) o PVC (PV) según modelo.' },
  { n: 2, t: 'Reductor: color violeta PANTONE 2627C.' },
]

function fila(golpes, s6, pv) {
  return {
    golpes,
    S6: s6 ? { caudalMin: s6[0], caudalMax: s6[1], presionMax: s6[2] } : null,
    PV: pv ? { caudalMin: pv[0], caudalMax: pv[1], presionMax: pv[2] } : null,
  }
}

const FAMILIAS_BASE = [
  {
    id: 'FA',
    nombre: 'Serie FA',
    tipoBomba: 'Bomba dosificadora eléctrica a émbolo buzo STD',
    norma: null,
    svgKey: 'bomba-embolo',
    cabezales: { S6: 'AISI 316', PV: 'PVC' },
    descripcion: [
      'La bomba está equipada con un cabezal de inyección a émbolo buzo. El volumen desplazado por embolada puede regularse mediante un tornillo que ajusta la carrera de desplazamiento. Esta operación puede realizarse de forma segura con la bomba en funcionamiento, permitiendo al operador ajustarlo en cualquier momento según sea necesario.',
      'Las válvulas de succión e impulsión de esta serie cuentan con doble cierre, asegurando un sellado óptimo y mayor confiabilidad. Asimismo, el cabezal incorpora una purga integrada que mejora la operabilidad del sistema y facilita las tareas de mantenimiento.',
    ],
    caracteristicasFijas: [
      'Apta para alta presión',
      'Válvulas doble bolilla en AISI 316',
      'Bajo costo de mantenimiento',
      'Diseñada para operar en la intemperie',
      'Alta compatibilidad química',
      'Cuerpo de aluminio',
      'Cabezal construido en AISI 316 o PVC',
      'Pistón de cerámica',
      'Caudal ajustable por carrera o variador de frecuencia',
    ],
    pintura: PINTURA,
    motorEstandar: 'Motor trifásico 0,37 kW, 50 Hz, 230/400 V (UNEL-MEC STD, 4 polos, IP55, Cl. F, IEC 34-1)',
    modelos: [
      { id: 'FA 6', desempeno: [fila(25, [0.05, 0.7, 200], [0.05, 0.7, 10]), fila(36, [0.08, 1, 200], [0.08, 1, 10]), fila(70, [0.16, 2, 200], [0.16, 2, 10]), fila(115, [0.26, 3.3, 200], [0.26, 3.3, 10])] },
      { id: 'FA 12', desempeno: [fila(36, [0.32, 4, 100], [0.32, 4, 10]), fila(70, [0.63, 7.9, 100], [0.63, 7.9, 10]), fila(115, [1.04, 13, 100], [1.04, 13, 10])] },
      { id: 'FA 15', desempeno: [fila(36, [0.57, 6.4, 100], [0.57, 6.4, 10]), fila(70, [1.11, 12.4, 100], [1.11, 12.4, 10]), fila(115, [1.83, 24, 100], [1.83, 24, 10])] },
      { id: 'FA 20', desempeno: [fila(36, [0.82, 9.2, 90], [0.82, 9.2, 10]), fila(70, [1.61, 18, 90], [1.61, 18, 10]), fila(115, [2.61, 29, 90], [2.61, 29, 10])] },
      { id: 'FA 25', desempeno: [fila(36, [1.47, 14.76, 50], [1.47, 14.76, 10]), fila(70, [2.88, 28, 50], [2.88, 28, 10]), fila(115, [4.71, 47, 50], [4.71, 47, 10])] },
      { id: 'FA 30', desempeno: [fila(36, [2.29, 25, 30], [2.29, 25, 10]), fila(70, [4.5, 50, 30], [4.5, 50, 10]), fila(115, [7.38, 82, 30], [7.38, 82, 10])] },
      { id: 'FA 40', desempeno: [fila(36, [3.33, 37, 20], [3.33, 37, 10]), fila(70, [6.48, 72, 20], [6.48, 72, 10]), fila(115, [10.62, 118, 20], [10.62, 118, 10])] },
      { id: 'FA 6 AP', altaPresion: true, desempeno: [fila(36, [0.06, 1, 400], null), fila(70, [0.12, 2, 400], null), fila(115, [0.19, 3.33, 400], null)] },
      { id: 'FA 12 AP', altaPresion: true, desempeno: [fila(36, [0.3, 4, 200], null), fila(70, [0.59, 7.9, 200], null), fila(115, [0.97, 13, 200], null)] },
    ],
  },
  {
    id: 'BE2AP',
    nombre: 'Serie BE2 AP',
    tipoBomba: 'Bomba dosificadora eléctrica a émbolo buzo API 675',
    norma: 'API 675',
    svgKey: 'bomba-embolo',
    cabezales: { S6: 'AISI 316' },
    descripcion: [
      'La bomba está equipada con un cabezal de inyección a émbolo buzo y está diseñada conforme a la Norma API 675, lo que garantiza altos estándares de precisión y rendimiento. Diseñada para trabajos de muy alta presión, es ideal para procesos críticos que requieren dosificación precisa y constante, incluso en condiciones operativas extremas.',
      'El sistema de válvulas de retención de doble cierre asegura un error de dosificación inferior al 1 %. Gracias a su diseño robusto, la bomba permite un funcionamiento continuo de 24 horas al día, los 365 días del año, con mínimo mantenimiento, en cumplimiento con los requisitos de la norma API 675. El volumen desplazado por embolada se regula mediante un tornillo que ajusta la carrera, operación que puede realizarse con la bomba en funcionamiento.',
    ],
    caracteristicasFijas: ['Conforme API 675', 'Error de dosificación inferior al 1 %', 'Mecanismo de retorno mecánico', 'Servicio continuo 24/365'],
    pintura: PINTURA,
    motorEstandar: 'Motor trifásico 0,37 kW, 50 Hz, 230/400 V (IP55, Cl. F)',
    modelos: [
      { id: 'BE2 12 AP', altaPresion: true, desempeno: [fila(50, [0.5, 4.5, 250], null), fila(100, [0.8, 13, 250], null)] },
    ],
  },
  {
    id: 'SVM',
    nombre: 'Serie SVM',
    tipoBomba: 'Bomba dosificadora eléctrica a diafragma STD',
    norma: null,
    svgKey: 'bomba-diafragma',
    cabezales: { PV: 'PVC', S6: 'AISI 316' },
    descripcion: [
      'La bomba está equipada con un cabezal de inyección a diafragma directo. El volumen desplazado por embolada puede regularse mediante un tornillo que ajusta la carrera de desplazamiento. Esta operación puede realizarse de forma segura con la bomba en funcionamiento, permitiendo al operador ajustarlo en cualquier momento según sea necesario.',
    ],
    caracteristicasFijas: ['Cabezal a diafragma directo', 'Apta para químicos agresivos (biocidas)', 'Bajo costo de mantenimiento'],
    pintura: [
      { n: 2, t: 'Cabezal: acero inoxidable o plástico según modelo.' },
      { n: 2, t: 'Reductor: color violeta PANTONE 2627C.' },
    ],
    motorEstandar: 'Motor trifásico 0,37 kW, 50 Hz, 230/400 V (IP55, Cl. F)',
    modelos: [
      { id: 'SVM 9', desempeno: [fila(25, [0.63, 7, 12], [0.63, 7, 12])] },
      { id: 'SVM 12', desempeno: [fila(115, [1, 24, 80], null)] },
    ],
  },
  {
    id: 'BE5H',
    nombre: 'Serie BE5H',
    tipoBomba: 'Bomba dosificadora eléctrica a diafragma hidráulico API 675',
    norma: 'API 675',
    svgKey: 'bomba-diafragma',
    cabezales: { S6: 'AISI 316L' },
    descripcion: [
      'La bomba dosificadora eléctrica a diafragma hidráulico serie BE5H está diseñada para aplicaciones industriales que requieren altos caudales y condiciones operativas exigentes. Su diafragma accionado hidráulicamente ofrece una dosificación precisa incluso en aplicaciones de alto caudal, con una vida útil de hasta 30.000 horas.',
      'Incluye válvula de alivio interna configurada según la presión del proceso y sistema de doble diafragma con indicador de ruptura, que permite continuar operando ante la falla de uno de los diafragmas.',
    ],
    caracteristicasFijas: ['Conforme API 675', 'Doble diafragma con indicador de ruptura', 'Válvula de alivio interna', 'Diafragmas PTFE, asientos y bolillas AISI 316L'],
    pintura: PINTURA,
    motorEstandar: 'Motor trifásico hasta 4 kW',
    modelos: [
      { id: 'BE5H 100', desempeno: [fila(82, [185, 1850, 13], null)] },
    ],
  },
]

export function familiaBomba(id) {
  return FAMILIAS_BOMBA.find((f) => f.id === id) ?? null
}

export function modeloBomba(familiaId, modeloId) {
  return familiaBomba(familiaId)?.modelos.find((m) => m.id === modeloId) ?? null
}

export function desempenoBomba(sel) {
  if (!sel?.familiaId || !sel.modeloId) return null
  const fila = modeloBomba(sel.familiaId, sel.modeloId)?.desempeno.find((d) => d.golpes === Number(sel.golpes))
  return fila?.[sel.cabezal] ?? null
}

export function codigoBomba(sel) {
  if (!sel?.modeloId) return ''
  return [sel.modeloId, sel.cabezal, sel.golpes].filter(Boolean).join(' ')
}

export function opcionesGolpes(familiaId, modeloId) {
  return modeloBomba(familiaId, modeloId)?.desempeno.map((d) => d.golpes) ?? []
}

export function opcionesCabezal(familiaId, modeloId, golpes) {
  const fila = modeloBomba(familiaId, modeloId)?.desempeno.find((d) => d.golpes === Number(golpes))
  if (!fila) return []
  return ['S6', 'PV'].filter((c) => fila[c])
}

export function todasLasBombas() {
  const out = []
  for (const f of FAMILIAS_BOMBA) {
    for (const m of f.modelos) {
      for (const d of m.desempeno) {
        for (const cab of ['S6', 'PV']) {
          if (!d[cab]) continue
          out.push({ familiaId: f.id, modeloId: m.id, golpes: d.golpes, cabezal: cab, ...d[cab] })
        }
      }
    }
  }
  return out
}

export const FAMILIAS_BOMBA = reactive(JSON.parse(JSON.stringify(FAMILIAS_BASE)))
