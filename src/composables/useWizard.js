import { reactive, shallowRef, readonly, computed, watchEffect } from 'vue'
import { numerarItems } from '@/domain/numeracion.js'
import { resolverCondiciones, resolverEquipos } from '@/domain/cotizacion.js'
import { cabeceraGuardada, construirCotizacionGuardada, itemDesdeGuardado, textosEditadosDe, relacionGuardada } from '@/domain/documento.js'
import { procesoParaBomba } from '@/data/catalogo/parametros.js'
import { COMERCIAL_DEFAULT } from '@/data/textos.js'
import { apiResolverItem } from '@/api/resolucion'
import { adaptarItemResuelto } from '@/domain/adaptarItemResuelto.js'
import {
  apiCrearCotizacion,
  apiActualizarEncabezado,
  apiNuevaRevision,
  apiGetCotizacionGuardada,
  apiAgregarItem,
  apiActualizarItem,
  apiEliminarItem,
  apiReordenarItems,
  apiActualizarNotas,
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
    // Cotización guardada que se abrió para seguir editándola: su estado y lo que pidió Comercial.
    retomada: null,

    tipoPropuesta: 'firme',
    cliente: '',
    clienteId: null,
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

// Lo que resuelve el servidor para cada ítem. La clave son los datos que cambian el texto,
// así mover un ítem o ajustar sus secciones no vuelve a pedirlo.
const resueltosPorClave = new Map()
const resueltosPorItem = shallowRef(new Map())
let pedidoActual = 0

function pedidoDeResolucion(item, unidades) {
  return {
    plantillaId: item.plantillaId,
    opciones: item.opciones ?? {},
    bomba: item.bomba ?? null,
    unidades,
    camposAdicionales: item.campos ?? {},
  }
}

watchEffect(async () => {
  const unidades = { ..._form.unidades }
  const pedidos = _form.items.map((item) => ({ id: item.id, clave: JSON.stringify(pedidoDeResolucion(item, unidades)) }))
  const pedido = ++pedidoActual
  const resueltos = await Promise.all(
    pedidos.map(async ({ clave }) => {
      if (!resueltosPorClave.has(clave)) {
        try {
          const { data } = await apiResolverItem(JSON.parse(clave))
          resueltosPorClave.set(clave, data)
        } catch {
          return null
        }
      }
      return resueltosPorClave.get(clave)
    }),
  )
  if (pedido !== pedidoActual) return
  resueltosPorItem.value = new Map(pedidos.map(({ id }, i) => [id, resueltos[i]]))
})

const itemsResueltos = computed(() =>
  _form.items
    .map((item) => {
      const resuelto = resueltosPorItem.value.get(item.id)
      return resuelto ? adaptarItemResuelto({ ...resuelto, etiqueta: etiquetas.value.get(item.id)?.texto ?? '' }, item) : null
    })
    .filter(Boolean),
)
const proceso = computed(() => procesoParaBomba(_form.condiciones))

const esOpcional = (item) => ['alternativa', 'opcional'].includes(item.relacion?.tipo)
const totalPrincipales = computed(() =>
  _form.items.reduce((acc, it) => {
    const p = _form.comercial.precios[it.id]
    return esOpcional(it) || p == null ? acc : acc + p * (it.cantidad || 1)
  }, 0),
)
const itemsSinPrecio = computed(() => _form.items.filter((it) => _form.comercial.precios[it.id] == null).length)

const itemsSinGuardar = computed(() => _form.items.filter((it) => !it.backendId || it.errorGuardado).length)

// ── Helpers de mapeo al backend ────────────────────────────

function buildEncabezadoPayload(form) {
  return {
    clienteId: form.clienteId ?? null,
    clienteFinalId: null,
    contacto: form.contacto ?? '',
    proyecto: form.nombreProyecto ?? '',
    prNumero: form.prNumero ?? '',
    fecha: form.fecha,
    ciudad: form.ciudad ?? '',
    tipoPropuesta: form.tipoPropuesta,
    alcance: alcanceDe(form),
    garantiaIncluida: form.garantiaIncluida ?? true,
    unidadPresion: form.unidades?.presion,
    unidadCaudal: form.unidades?.caudal,
    condiciones: resolverCondiciones(form).map((c) => ({
      parametroId: c.parametroId,
      valor: c.valorCargado,
      observacion: c.observacion,
      parametro: c.parametro,
      valorTexto: c.valor,
    })),
  }
}

function alcanceDe(form) {
  return form.comercial?.incluir ? 'tecnica_y_comercial' : 'solo_tecnica'
}

function buildItemPayload(item) {
  return {
    plantillaId: item.plantillaId,
    relacion: relacionGuardada(item.relacion?.tipo),
    cantidad: item.cantidad ?? 1,
    tag: item.tag || null,
    detallePuntual: item.detalle || null,
    opciones: item.opciones ?? {},
    bomba: item.bomba ?? null,
    campos: item.campos ?? {},
    bloquesExcluidos: item.bloquesExcluidos ?? [],
    detallesBloque: item.detallesBloque ?? {},
    textosEditados: item.textosEditados ?? {},
    imagenClave: item.imagenClave ?? null,
  }
}

function notasParaGuardar(form) {
  if (!form.notasEnabled) return []
  return form.notas.map((n, orden) => {
    const deBiblioteca = String(n.id).startsWith('bk-')
    return {
      tipo: n.tipo === 'desvio' ? 'desvio' : 'aclaracion',
      origen: n.origen === 'biblioteca' ? 'biblioteca' : 'especifica',
      notaBibliotecaId: deBiblioteca ? Number(String(n.id).slice(3)) : null,
      texto: n.texto,
      orden,
    }
  })
}

// ── Avanzar Step2 → Step3 con persistencia en backend ──────

async function guardarYAvanzarDesdeStep2() {
  _form.guardandoEnBackend = true
  try {
    if (!_form.cotizacionId) {
      const baseId = _form.basadaEnId ?? _form.revisionDeId
      const { data } = _form.revisionDeId
        ? await apiNuevaRevision(baseId)
        : await apiCrearCotizacion({
            origen: baseId ? 'basada_en' : 'nueva',
            cotizacionOrigenId: baseId ?? undefined,
            clienteId: _form.clienteId ?? null,
            proyecto: _form.nombreProyecto || undefined,
            tipoPropuesta: _form.tipoPropuesta,
            alcance: alcanceDe(_form),
          })
      _form.cotizacionId = data.id
      _form.refInterna = data.referenciaInterna ?? _form.refInterna
      if (baseId) {
        const { data: copiada } = await apiGetCotizacionGuardada(data.id)
        _form.items = copiada.items.map(itemDesdeGuardado)
      }
    }
    await apiActualizarEncabezado(_form.cotizacionId, buildEncabezadoPayload(_form))
    goToStep(3)
  } finally {
    _form.guardandoEnBackend = false
  }
}

// ── Ítems: cada cambio se guarda en el servidor ─────────────

function mensajeDeError(e) {
  return e?.response?.data?.error ?? 'No se pudo guardar en el servidor.'
}

async function guardarItem(id) {
  const item = _form.items.find((i) => i.id === id)
  if (!item || !_form.cotizacionId) return
  try {
    const payload = buildItemPayload(item)
    if (item.backendId) {
      await apiActualizarItem(_form.cotizacionId, item.backendId, payload)
    } else {
      const { data } = await apiAgregarItem(_form.cotizacionId, payload)
      item.backendId = Math.max(...data.items.map((i) => i.id))
      await guardarOrden()
    }
    item.errorGuardado = ''
  } catch (e) {
    item.errorGuardado = mensajeDeError(e)
  }
}

// El servidor agrega al final; el orden del formulario manda.
async function guardarOrden() {
  const ids = _form.items.map((i) => i.backendId)
  if (!_form.cotizacionId || ids.length < 2 || ids.some((id) => !id)) return
  await apiReordenarItems(_form.cotizacionId, ids)
}

async function agregarItemConSync(item) {
  _form.items.push(item)
  await guardarItem(item.id)
}

async function reemplazarItemConSync(item) {
  const idx = _form.items.findIndex((i) => i.id === item.id)
  if (idx === -1) return
  _form.items.splice(idx, 1, item)
  await guardarItem(item.id)
}

async function quitarItemConSync(id) {
  const idx = _form.items.findIndex((i) => i.id === id)
  if (idx === -1) return
  const [item] = _form.items.splice(idx, 1)
  delete _form.comercial.precios[id]
  if (_form.cotizacionId && item.backendId) {
    await apiEliminarItem(_form.cotizacionId, item.backendId).catch(() => {})
  }
}

async function moverItem(id, delta) {
  const idx = _form.items.findIndex((i) => i.id === id)
  const dest = idx + delta
  if (idx === -1 || dest < 0 || dest >= _form.items.length) return
  const [it] = _form.items.splice(idx, 1)
  _form.items.splice(dest, 0, it)
  await guardarOrden().catch(() => {})
}

async function duplicarItem(id) {
  const idx = _form.items.findIndex((i) => i.id === id)
  if (idx === -1) return
  const { backendId, errorGuardado, ...datos } = JSON.parse(JSON.stringify(_form.items[idx]))
  const copia = { ...datos, id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }
  _form.items.splice(idx + 1, 0, copia)
  await guardarItem(copia.id)
}

async function alternarBloque(id, bloqueId) {
  const item = _form.items.find((i) => i.id === id)
  if (!item) return
  const i = item.bloquesExcluidos.indexOf(bloqueId)
  i === -1 ? item.bloquesExcluidos.push(bloqueId) : item.bloquesExcluidos.splice(i, 1)
  await guardarItem(id)
}

// ── Documento: lo guardado en el servidor ───────────────────

/** Guarda el cierre (notas, garantía, orden) y arma el documento con lo que quedó en el servidor. */
async function cargarDocumento() {
  const id = _form.cotizacionId
  await Promise.all(_form.items.filter((it) => !it.backendId || it.errorGuardado).map((it) => guardarItem(it.id)))
  await apiActualizarEncabezado(id, buildEncabezadoPayload(_form))
  await apiActualizarNotas(id, notasParaGuardar(_form))
  await guardarOrden()
  const { data } = await apiGetCotizacionGuardada(id)
  for (const guardado of data.items) {
    const item = _form.items.find((it) => it.backendId === guardado.id)
    if (item) item.textosEditados = textosEditadosDe(guardado)
  }
  return construirCotizacionGuardada(data, _form)
}

function goToStep(n) {
  if (n < 1 || n > TOTAL_STEPS) return
  _step.value = n
  if (n > _maxStep.value) _maxStep.value = n
}

function resetWizard() {
  _step.value = 1
  _maxStep.value = 1
  resueltosPorClave.clear()
  Object.assign(_form, formInicial())
}

function notaDesdeGuardada(n) {
  const deBiblioteca = n.origen === 'biblioteca' && n.notaBibliotecaId
  return {
    id: deBiblioteca ? `bk-${n.notaBibliotecaId}` : `n-${n.id}`,
    origen: deBiblioteca ? 'biblioteca' : 'propia',
    texto: n.texto,
    tipo: n.tipo ?? 'aclaracion',
  }
}

/** Abre en el asistente una cotización guardada, en el paso de ítems, para seguir editándola. */
async function retomar(id) {
  resetWizard()
  const { data } = await apiGetCotizacionGuardada(id)
  Object.assign(_form, cabeceraGuardada(data), {
    cotizacionId: data.id,
    clienteId: data.cliente?.id ?? null,
    refInterna: data.referenciaInterna ?? '',
    revision: data.revision > 1 ? `rev${data.revision}` : '',
    condiciones: data.condiciones ?? [],
    garantiaIncluida: data.garantiaIncluida,
    garantiaManual: data.garantiaManual,
    items: data.items.map(itemDesdeGuardado),
    notas: data.notas.map(notaDesdeGuardada),
    comercial: { ..._form.comercial, incluir: data.alcance === 'tecnica_y_comercial' },
    retomada: {
      estado: data.estado,
      motivo: data.motivoDevolucion,
      items: data.items
        .filter((it) => it.correccionPedida != null)
        .map((it) => ({ numero: it.numeroDisplay, nota: it.correccionPedida })),
    },
  })
  goToStep(3)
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
    proceso,
    totalPrincipales,
    itemsSinPrecio,
    itemsSinGuardar,
    cargarDocumento,
    agregarItemConSync,
    reemplazarItemConSync,
    quitarItemConSync,
    moverItem,
    duplicarItem,
    alternarBloque,
    guardarItem,
    guardarYAvanzarDesdeStep2,
    nextStep: () => goToStep(_step.value + 1),
    prevStep: () => goToStep(_step.value - 1),
    goToStep,
    resetWizard,
    retomar,
    cargarEnForm,
  }
}
