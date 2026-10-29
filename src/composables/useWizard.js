import { reactive, shallowRef, readonly } from 'vue'

// Shared wizard state — module-level singleton for this demo
const _step = shallowRef(1)
const TOTAL_STEPS = 5

const _form = reactive({
  // Step 1
  origen: null, // 'nueva' | 'basada' | 'revision'
  cotizacionBase: null,

  // Step 2
  cliente: '',
  contacto: '',
  refInterna: '',
  prNumero: '1433',
  nombreProyecto: '',
  ciudad: 'Haedo',
  fecha: new Date().toISOString().slice(0, 10),

  // Step 3
  items: [],

  // Step 4
  textoIntroKey: 'estandar-1',
  textoIntroCustom: '',
  condicionesMode: 'tabla',
  condicionesTexto: '',
  condicionesTabla: [
    { id: 1, parametro: 'Producto a dosificar', valor: 'Polímero aniónico' },
    { id: 2, parametro: 'Concentración', valor: '0.1 – 0.5 %' },
    { id: 3, parametro: 'Caudal de dosificación', valor: '0 – 120 L/h' },
    { id: 4, parametro: 'Presión de línea', valor: '6 bar' },
    { id: 5, parametro: 'Temperatura de operación', valor: '20 – 40 °C' },
  ],
  notasEnabled: false,
  notas: [],
  garantiaTexto: `Mirbla S.A. garantiza todos los equipos ofrecidos por un período de doce (12) meses desde la fecha de puesta en marcha, o dieciocho (18) meses desde la fecha de entrega, lo que ocurra primero, contra defectos de fabricación y materiales.`,
})

function goToStep(n) {
  if (n >= 1 && n <= TOTAL_STEPS) _step.value = n
}

function nextStep() {
  goToStep(_step.value + 1)
}

function prevStep() {
  goToStep(_step.value - 1)
}

function resetWizard() {
  _step.value = 1
  Object.assign(_form, {
    origen: null,
    cotizacionBase: null,
    cliente: '',
    contacto: '',
    refInterna: '',
    prNumero: '1433',
    nombreProyecto: '',
    ciudad: 'Haedo',
    fecha: new Date().toISOString().slice(0, 10),
    items: [],
    textoIntroKey: 'estandar-1',
    textoIntroCustom: '',
    condicionesMode: 'tabla',
    condicionesTexto: '',
    condicionesTabla: [
      { id: 1, parametro: 'Producto a dosificar', valor: 'Polímero aniónico' },
      { id: 2, parametro: 'Concentración', valor: '0.1 – 0.5 %' },
      { id: 3, parametro: 'Caudal de dosificación', valor: '0 – 120 L/h' },
      { id: 4, parametro: 'Presión de línea', valor: '6 bar' },
      { id: 5, parametro: 'Temperatura de operación', valor: '20 – 40 °C' },
    ],
    notasEnabled: false,
    notas: [],
    garantiaTexto: `Mirbla S.A. garantiza todos los equipos ofrecidos por un período de doce (12) meses desde la fecha de puesta en marcha, o dieciocho (18) meses desde la fecha de entrega, lo que ocurra primero, contra defectos de fabricación y materiales.`,
  })
}

export function useWizard() {
  return {
    step: readonly(_step),
    form: _form,
    totalSteps: TOTAL_STEPS,
    nextStep,
    prevStep,
    goToStep,
    resetWizard,
  }
}
