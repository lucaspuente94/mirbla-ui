import { reactive, shallowRef, readonly, computed, watchEffect, ref } from 'vue'
import { nuevoItem } from '@/domain/resolver.js'
import { numerarItems } from '@/domain/numeracion.js'
import { construirCotizacionDesdeForm, resolverTextoIntro, resolverEquipos } from '@/domain/cotizacion.js'
import { procesoParaBomba } from '@/data/catalogo/parametros.js'
import { COMERCIAL_DEFAULT } from '@/data/textos.js'
import { apiResolverItem } from '@/api/resolucion'
import { adaptarItemResuelto } from '@/domain/adaptarItemResuelto.js'
import {
  apiCrearCotizacion,
  apiActualizarEncabezado,
  apiDuplicarCotizacion,
  apiAgregarItem,
  apiActualizarItem,
  apiEliminarItem,
} from '@/api/cotizaciones.ts'

const TOTAL_STEPS = 4
const _step = shallowRef(1)
const _maxStep = shallowRef(1)

function formInicial() {
  return {
    origen: 'nueva',
    cotizacionBase: null,
    borradorId: null,

    // IDs del backend
    cotizacionId: null,
    basadaEnId: null,
    revisionDeId: null,
    guardandoEnBackend: false,

    tipoPropuesta: 'firme',
    cliente: '',
    clienteId: null,
    clienteFinalId: null,
    clienteFinal: '',
    contacto: '',
    refInterna: '',
    prNumero: '1433',
    revision: '',
    nombreProyecto: '',
    ciudad: 'Haedo',
    fecha: new Date().toISOString().slice(0, 10),
    unidades: { presion: 'bar', caudal: 'lh' },

    condiciones: [],
    items: [],
    listaEquipos: [],

    notasEnabled: true,
    notas: [],
    notasSeleccionadas: [],
    garantiaIncluida: true,
    garantiaManual: false,

    comercial: { ...COMERCIAL_DEFAULT, precios: {} },
  }
}

const _form = reactive(formInicial())

const etiquetas = computed(() => numerarItems(_form.items))
const equiposResueltos = computed(() => resolverEquipos(_form))

const itemsResueltosRef = ref([])

watchEffect(async () => {
  const items = _form.items.slice()
  const unidades = { ..._form.unidades }
  const etiquetasSnap = etiquetas.value

  if (!items.length) {
    itemsResueltosRef.value = []
    return
  }

  try {
    const resultados = await Promise.all(
      items.map(async (item) => {
        try {
          const payload = {
            plantillaId: item.plantillaId,
            opciones: item.opciones ?? {},
            bomba: item.bomba ?? null,
            unidades,
            camposAdicionales: item.campos ?? {},
          }
          const etiqueta = etiquetasSnap.get(item.id)?.texto ?? ''
          const { data } = await apiResolverItem(payload, etiqueta)
          return adaptarItemResuelto(data, item)
        } catch {
          return null
        }
      }),
    )
    itemsResueltosRef.value = resultados.filter(Boolean)
  } catch {
    itemsResueltosRef.value = []
  }
})

const itemsResueltos = computed(() => itemsResueltosRef.value)
const textoIntro = computed(() => resolverTextoIntro(_form))
const proceso = computed(() => procesoParaBomba(_form.condiciones))

const esOpcional = (item) => ['alternativa', 'opcional'].includes(item.relacion?.tipo)
const totalPrincipales = computed(() =>
  _form.items.reduce((acc, it) => {
    const p = _form.comercial.precios[it.id]
    return esOpcional(it) || p == null ? acc : acc + p * (it.cantidad || 1)
  }, 0),
)
const itemsSinPrecio = computed(() => _form.items.filter((it) => _form.comercial.precios[it.id] == null).length)

function construirCotizacion() {
  return construirCotizacionDesdeForm(_form)
}

// ── Helpers de mapeo al backend ────────────────────────────

function buildEncabezadoPayload(form) {
  return {
    clienteId: form.clienteId ?? null,
    clienteFinalId: form.clienteFinalId ?? null,
    proyecto: form.nombreProyecto || undefined,
    prNumero: form.prNumero || undefined,
    fecha: form.fecha,
    ciudad: form.ciudad || undefined,
    tipoPropuesta: form.tipoPropuesta,
    alcance: form.comercial?.incluir ? 'tecnica_comercial' : 'solo_tecnica',
    garantiaIncluida: form.garantiaIncluida ?? true,
    unidadPresion: form.unidades?.presion,
    unidadCaudal: form.unidades?.caudal,
  }
}

function buildItemPayload(itemData) {
  return {
    plantillaId: itemData.plantillaId ?? itemData.tipo,
    titulo: itemData.titulo,
    cantidad: itemData.cantidad ?? 1,
    tag: itemData.tag ?? null,
    detalle: itemData.detalleItem ?? null,
    opciones: itemData.opciones ?? {},
    bloquesExcluidos: itemData.bloquesExcluidos ?? [],
    detallesBloque: itemData.detallesBloque ?? {},
    bomba: itemData.bomba ?? null,
    tipoRelacion: itemData.relacion?.tipo ?? 'principal',
  }
}

// ── Avanzar Step2 → Step3 con persistencia en backend ──────

async function guardarYAvanzarDesdeStep2() {
  _form.guardandoEnBackend = true
  try {
    if (_form.cotizacionId) {
      await apiActualizarEncabezado(_form.cotizacionId, buildEncabezadoPayload(_form))
    } else if (_form.basadaEnId || _form.revisionDeId) {
      const baseId = _form.basadaEnId ?? _form.revisionDeId
      const { data } = await apiDuplicarCotizacion(baseId)
      _form.cotizacionId = data.id
      await apiActualizarEncabezado(_form.cotizacionId, buildEncabezadoPayload(_form))
    } else {
      const origenMap = { basada: 'basada_en', revision: 'nueva_revision' }
      const { data } = await apiCrearCotizacion({
        origen: origenMap[_form.origen] ?? 'nueva',
        clienteId: _form.clienteId ?? null,
        proyecto: _form.nombreProyecto || undefined,
        tipoPropuesta: _form.tipoPropuesta,
        alcance: _form.comercial?.incluir ? 'tecnica_comercial' : 'solo_tecnica',
      })
      _form.cotizacionId = data.id
      await apiActualizarEncabezado(_form.cotizacionId, buildEncabezadoPayload(_form))
    }
    goToStep(3)
  } finally {
    _form.guardandoEnBackend = false
  }
}

// ── Ítems: agregar con sync al backend ──────────────────────

function agregarItem(hoja) {
  const item = nuevoItem(hoja)
  _form.items.push(item)
  return item
}

async function agregarItemConSync(item) {
  _form.items.push(item)
  if (_form.cotizacionId) {
    try {
      const { data } = await apiAgregarItem(_form.cotizacionId, buildItemPayload(item))
      item.backendId = data.id
    } catch (e) {
      console.error('Error guardando ítem en backend:', e)
    }
  }
}

async function reemplazarItemConSync(item) {
  const idx = _form.items.findIndex((i) => i.id === item.id)
  if (idx !== -1) _form.items.splice(idx, 1, item)
  if (_form.cotizacionId && item.backendId) {
    try {
      await apiActualizarItem(_form.cotizacionId, item.backendId, buildItemPayload(item))
    } catch (e) {
      console.error('Error actualizando ítem en backend:', e)
    }
  }
}

function quitarItem(id) {
  const idx = _form.items.findIndex((i) => i.id === id)
  if (idx !== -1) _form.items.splice(idx, 1)
  delete _form.comercial.precios[id]
}

async function quitarItemConSync(id) {
  const idx = _form.items.findIndex((i) => i.id === id)
  const item = idx !== -1 ? _form.items[idx] : null
  if (idx !== -1) _form.items.splice(idx, 1)
  delete _form.comercial.precios[id]
  if (_form.cotizacionId && item?.backendId) {
    await apiEliminarItem(_form.cotizacionId, item.backendId).catch(() => {})
  }
}

function moverItem(id, delta) {
  const idx = _form.items.findIndex((i) => i.id === id)
  const dest = idx + delta
  if (idx === -1 || dest < 0 || dest >= _form.items.length) return
  const [it] = _form.items.splice(idx, 1)
  _form.items.splice(dest, 0, it)
}

function duplicarItem(id) {
  const idx = _form.items.findIndex((i) => i.id === id)
  if (idx === -1) return
  const copia = JSON.parse(JSON.stringify(_form.items[idx]))
  copia.id = `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  _form.items.splice(idx + 1, 0, copia)
  return copia
}

function reemplazarItem(item) {
  const idx = _form.items.findIndex((i) => i.id === item.id)
  if (idx !== -1) _form.items.splice(idx, 1, item)
}

function goToStep(n) {
  if (n < 1 || n > TOTAL_STEPS) return
  _step.value = n
  if (n > _maxStep.value) _maxStep.value = n
}

function resetWizard() {
  _step.value = 1
  _maxStep.value = 1
  Object.assign(_form, formInicial())
}

function cargarEnForm(datos) {
  Object.assign(_form, JSON.parse(JSON.stringify(datos)))
}

export function useWizard() {
  return {
    step: readonly(_step),
    maxStep: readonly(_maxStep),
    form: _form,
    totalSteps: TOTAL_STEPS,
    etiquetas,
    itemsResueltos,
    equiposResueltos,
    textoIntro,
    proceso,
    totalPrincipales,
    itemsSinPrecio,
    construirCotizacion,
    buildEncabezadoPayload,
    agregarItem,
    agregarItemConSync,
    reemplazarItemConSync,
    quitarItem,
    quitarItemConSync,
    moverItem,
    duplicarItem,
    reemplazarItem,
    guardarYAvanzarDesdeStep2,
    nextStep: () => goToStep(_step.value + 1),
    prevStep: () => goToStep(_step.value - 1),
    goToStep,
    resetWizard,
    cargarEnForm,
  }
}
