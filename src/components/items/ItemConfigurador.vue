<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { usePaginacion } from '@/composables/usePaginacion.js'
import CatalogoArbol from './CatalogoArbol.vue'
import FlowBlock from '@/components/pdf/FlowBlock.vue'
import EditorBloque from '@/components/pdf/EditorBloque.vue'
import { useCatalogoStore } from '@/stores/catalogo'
import { useAuthStore } from '@/stores/auth'
import { apiResolverItem, apiSugerirBomba } from '@/api/resolucion'
import { adaptarItemResuelto } from '@/domain/adaptarItemResuelto'
import { construirFlujoItem } from '@/domain/flujo.js'
import { formatearTextoBloque } from '@/domain/documento.js'
import { RELACIONES } from '@/domain/numeracion.js'
import { presion, caudal, moneda as fmtMoneda } from '@/domain/unidades.js'
import { alternar, depurar, estaElegido, idsElegidos, reglaQueExcluye } from '@/domain/nomenclador'
import { apiSubirImagenItem } from '@/api/imagenes'

const props = defineProps({
  item: { type: Object, default: null },
  equipos: { type: Array, default: () => [] },
  proceso: { type: Object, default: null },
  unidades: { type: Object, default: () => ({ presion: 'bar', caudal: 'lh' }) },
  etiqueta: { type: String, default: 'ITEM —' },
  precio: { type: Number, default: null },
  moneda: { type: String, default: 'USD' },
  totalOtros: { type: Number, default: 0 },
})
const emit = defineEmits(['guardar', 'cerrar'])

const catalogoStore = useCatalogoStore()
const authStore = useAuthStore()

const borrador = ref(props.item ? JSON.parse(JSON.stringify(props.item)) : null)
if (borrador.value && !borrador.value.textosEditados) borrador.value.textosEditados = {}

const editandoLocal = ref(null) // { block, rect }

function textoActualLocal(block) {
  if (block.textoEditado != null) return block.textoEditado
  if (block.editMeta?.tipo === 'bloque_local') {
    return formatearTextoBloque(block.parrafos ?? [], block.bullets ?? [])
  }
  return block.texto ?? ''
}

function textoOriginalLocal(block) {
  return formatearTextoBloque(block.parrafos ?? [], block.bullets ?? [])
}

function abrirEditorLocal(block, rect) {
  editandoLocal.value = { block, rect }
}

function cerrarEditorLocal() {
  editandoLocal.value = null
}

function onGuardarLocal(textoNuevo) {
  if (!editandoLocal.value || !borrador.value) return
  const bloqueId = editandoLocal.value.block.editMeta?.bloqueId
  if (!bloqueId) return
  if (!borrador.value.textosEditados) borrador.value.textosEditados = {}
  borrador.value.textosEditados[bloqueId] = textoNuevo
  cerrarEditorLocal()
}

function onRestaurarLocal() {
  if (!editandoLocal.value || !borrador.value) return
  const bloqueId = editandoLocal.value.block.editMeta?.bloqueId
  if (!bloqueId) return
  if (borrador.value.textosEditados) delete borrador.value.textosEditados[bloqueId]
  cerrarEditorLocal()
}

const precio = ref(props.precio)
const esOpcional = computed(() => ['alternativa', 'opcional'].includes(borrador.value?.relacion?.tipo))
const aporte = computed(() => (!esOpcional.value && precio.value != null && borrador.value ? precio.value * (borrador.value.cantidad || 1) : 0))
const totalConEste = computed(() => props.totalOtros + aporte.value)
const nodoSeleccionado = ref(catalogoStore.nodoIdDeItem(props.item))
const esEdicion = Boolean(props.item)

const plantilla = computed(() => (borrador.value ? catalogoStore.plantillaPorId(borrador.value.plantillaId) : null))
const tipo = computed(() => {
  if (!plantilla.value) return null
  const tipoId = (plantilla.value).tipoId
  if (!tipoId) return null
  const arbol = catalogoStore.arbolParaNavegacion()
  return arbol.find((t) => t.id === tipoId) ?? null
})

const familia = computed(() => (borrador.value?.bomba ? catalogoStore.familiaPorId(borrador.value.bomba.familiaId) : null))
const modelo = computed(() => (borrador.value?.bomba ? catalogoStore.modeloPorId(borrador.value.bomba.familiaId, borrador.value.bomba.modeloId) : null))
const golpes = computed(() => (borrador.value?.bomba ? catalogoStore.opcionesGolpes(borrador.value.bomba.familiaId, borrador.value.bomba.modeloId) : []))
const cabezales = computed(() => (borrador.value?.bomba ? catalogoStore.opcionesCabezal(borrador.value.bomba.familiaId, borrador.value.bomba.modeloId, borrador.value.bomba.golpes) : []))
const datosBomba = computed(() => (borrador.value?.bomba ? catalogoStore.desempenoBomba(borrador.value.bomba) : null))

const resueltoDelServidor = ref(null)
const resolviendoItem = ref(false)
const resuelto = computed(() => adaptarItemResuelto(resueltoDelServidor.value, borrador.value))

async function resolverItemAsync() {
  if (!borrador.value) {
    resueltoDelServidor.value = null
    return
  }
  resolviendoItem.value = true
  try {
    const payload = {
      plantillaId: borrador.value.plantillaId,
      opciones: borrador.value.opciones ?? {},
      bomba: borrador.value.bomba ?? null,
      unidades: props.unidades,
      camposAdicionales: borrador.value.campos ?? {},
    }
    const { data } = await apiResolverItem(payload, props.etiqueta)
    resueltoDelServidor.value = data
  } catch {
    resueltoDelServidor.value = null
  } finally {
    resolviendoItem.value = false
  }
}

watch(
  () => borrador.value && JSON.stringify({
    plantillaId: borrador.value.plantillaId,
    opciones: borrador.value.opciones,
    bomba: borrador.value.bomba,
    campos: borrador.value.campos,
  }),
  () => { resolverItemAsync() },
  { immediate: true },
)

watch(() => props.unidades, () => { resolverItemAsync() }, { deep: true })
watch(() => props.etiqueta, () => { resolverItemAsync() })

const flujo = computed(() => (resuelto.value ? construirFlujoItem(resuelto.value, { unidades: props.unidades }) : []))

/** Sección del documento que sale de una opción; null si lo elegido no imprime texto. */
function seccionDe(ejeId) {
  const posicion = posicionDe(ejeId)
  const id = posicion ? `nom_${posicion.id}` : `eje_${ejeId}`
  return resuelto.value?.bloques.some((b) => b.id === id) ? id : null
}

const ALTO_UTIL = 955
const { paginas, contenedorMedicion } = usePaginacion(flujo, { altoUtil: ALTO_UTIL })
const hojasEl = ref(null)
const escalaAuto = ref(0.55)
const zoomManual = ref(null)
const escala = computed(() => zoomManual.value ?? escalaAuto.value)
const zoomPct = computed(() => Math.round(escala.value * 100))
let ro = null

function setZoom(pct) {
  zoomManual.value = Math.min(1.5, Math.max(0.3, Number(pct) / 100))
}
function zoomPaso(delta) {
  setZoom(zoomPct.value + delta)
}
function ajustarAncho() {
  zoomManual.value = null
}
const altoHojas = computed(() => `calc(${paginas.value.length} * 1123px * ${escala.value} + ${Math.max(paginas.value.length - 1, 0) * 16}px)`)

const ejesPlantilla = computed(() => {
  if (!plantilla.value) return []
  return (plantilla.value).ejes ?? []
})

const sugerencia = ref(null)

async function aplicarSugerencia() {
  if (!props.proceso || !(plantilla.value)?.requiereBomba) return
  try {
    const familiasPermitidas = (plantilla.value)?.familiasPermitidas ?? []
    const { data, status } = await apiSugerirBomba({
      caudalMin: props.proceso.caudalMin,
      caudalMax: props.proceso.caudalMax,
      presionBar: props.proceso.presionBar,
      familiasPermitidas,
    })
    if (status === 204 || !data) {
      sugerencia.value = { ok: false }
      return
    }
    const s = data
    sugerencia.value = { ...s, ok: true, alcanzaMinimo: s.alcanzaCaudalMinimo }
    borrador.value.bomba = { familiaId: s.familiaId, modeloId: s.modeloId, golpes: s.golpes, cabezal: s.cabezal }
    nodoSeleccionado.value = catalogoStore.nodoIdDeItem(borrador.value)
  } catch {
    sugerencia.value = { ok: false }
  }
}

function cambiarBomba(bombaHoja) {
  const m = catalogoStore.modeloPorId(bombaHoja.familiaId, bombaHoja.modeloId)
  if (!m) return
  const actual = borrador.value.bomba
  const filas = m.tablaDesempeno
  const filaActual = filas.find((f) => f.golpesPorMinuto === actual?.golpes)
  const fila = filaActual ?? filas[0]
  if (!fila) return
  const cabDisponibles = catalogoStore.opcionesCabezal(bombaHoja.familiaId, bombaHoja.modeloId, fila.golpesPorMinuto)
  const cab = actual && cabDisponibles.includes(actual.cabezal) ? actual.cabezal : cabDisponibles[0] ?? 'S6'
  borrador.value.bomba = { familiaId: bombaHoja.familiaId, modeloId: bombaHoja.modeloId, golpes: fila.golpesPorMinuto, cabezal: cab }
}

function seleccionarHoja(hoja) {
  nodoSeleccionado.value = hoja.nodoId
  sugerencia.value = null
  if (borrador.value && borrador.value.plantillaId === hoja.plantillaId && hoja.bomba) {
    cambiarBomba(hoja.bomba)
    return
  }
  const previo = borrador.value
  borrador.value = catalogoStore.nuevoItemDesdeHoja(hoja)
  if (previo) Object.assign(borrador.value, { id: previo.id, backendId: previo.backendId, cantidad: previo.cantidad, tag: previo.tag, relacion: { ...previo.relacion }, detalle: previo.detalle })
}

const procesoTexto = computed(() => (props.proceso ? `${caudal(props.proceso.caudalMin, props.unidades.caudal)} – ${caudal(props.proceso.caudalMax, props.unidades.caudal)} · ${presion(props.proceso.presionBar, props.unidades.presion)}` : ''))

function getEje(ejeId) {
  return catalogoStore.ejePorId(ejeId)
}

function getValoresEje(ejeId) {
  const eje = getEje(ejeId)
  const valores = (eje)?.valores ?? []
  const opciones = borrador.value?.opciones ?? {}
  return valores.filter((v) => {
    const cond = v.condicion
    if (!cond || Object.keys(cond).length === 0) return true
    return Object.entries(cond).every(([condEjeId, condValorId]) => opciones[condEjeId] === condValorId)
  })
}

function getNombreEje(ejeId) {
  const posicion = catalogoStore.opcionSistemaPorNombreClave?.(ejeId)
  if (posicion) return posicion.etiqueta
  return (getEje(ejeId))?.nombre ?? ejeId
}

function esArbolNuevo(ejeId) {
  return !!(catalogoStore.opcionSistemaPorNombreClave?.(ejeId))
}

function posicionDe(ejeId) {
  return catalogoStore.opcionSistemaPorNombreClave(ejeId)
}

function codigosElegidosConSub(ejeId) {
  return (posicionDe(ejeId)?.hijos ?? []).filter((n2) => n2.hijos?.length && estaElegido(borrador.value.opciones, ejeId, n2.id))
}

function exclusion(nodo) {
  return reglaQueExcluye(catalogoStore.nomenclador, nodo, borrador.value.opciones)
}

function alternarOpcion(ejeId, nodo) {
  borrador.value.opciones = depurar(catalogoStore.nomenclador, alternar(catalogoStore.nomenclador, borrador.value.opciones, ejeId, nodo))
}

function setGolpes(g) {
  borrador.value.bomba.golpes = g
  const cabs = catalogoStore.opcionesCabezal(borrador.value.bomba.familiaId, borrador.value.bomba.modeloId, g)
  if (!cabs.includes(borrador.value.bomba.cabezal)) borrador.value.bomba.cabezal = cabs[0]
}

const obligatoriasPendientes = computed(() => {
  if (!borrador.value) return []
  return ejesPlantilla.value
    .map((ejeId) => ({ ejeId, posicion: posicionDe(ejeId) }))
    .filter(({ ejeId, posicion }) => posicion?.obligatorio && !exclusion(posicion) && !borrador.value.opciones[ejeId])
    .map(({ posicion }) => posicion.etiqueta)
})

const hayObligatoriasSinSeleccion = computed(() => obligatoriasPendientes.value.length > 0)

function guardar() {
  if (!borrador.value) return
  emit('guardar', JSON.parse(JSON.stringify(borrador.value)), precio.value)
}

const rootEl = ref(null)
let focoPrevio = null
const FOCABLES = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

function onKey(e) {
  if (e.key === 'Escape') { if (editandoLocal.value) return; emit('cerrar'); return }
  if (e.key !== 'Tab' || !rootEl.value) return
  const focables = [...rootEl.value.querySelectorAll(FOCABLES)].filter((el) => el.offsetParent !== null)
  if (!focables.length) return
  const primero = focables[0]
  const ultimo = focables[focables.length - 1]
  const activo = document.activeElement
  if (e.shiftKey && (activo === primero || activo === rootEl.value)) { e.preventDefault(); ultimo.focus() }
  else if (!e.shiftKey && activo === ultimo) { e.preventDefault(); primero.focus() }
}
onMounted(() => {
  focoPrevio = document.activeElement
  rootEl.value?.focus({ preventScroll: true })
  document.addEventListener('keydown', onKey)
  if (hojasEl.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(([e]) => { escalaAuto.value = Math.min(0.9, Math.max(0.35, e.contentRect.width / 794)) })
    ro.observe(hojasEl.value)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  ro?.disconnect()
  focoPrevio?.focus?.({ preventScroll: true })
})

watch(() => borrador.value?.cantidad, (v) => { if (v != null && v < 1) borrador.value.cantidad = 1 })

// ── Imagen adjunta ────────────────────────────────────────────────────────────
const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

const dragging = ref(false)
const subiendoImagen = ref(false)
const errorImagen = ref('')

async function subirImagen(archivo) {
  if (!archivo) return
  if (!TIPOS_IMAGEN.includes(archivo.type)) {
    errorImagen.value = 'El archivo debe ser una imagen (JPG, PNG o WebP).'
    return
  }
  if (archivo.size > 5 * 1024 * 1024) {
    errorImagen.value = 'La imagen no puede superar 5 MB.'
    return
  }
  errorImagen.value = ''
  subiendoImagen.value = true
  try {
    const { clave, previewUrl } = await apiSubirImagenItem(archivo)
    borrador.value.imagenClave = clave
    borrador.value.imagenUrl = previewUrl
  } catch {
    errorImagen.value = 'No se pudo subir la imagen. Intentá de nuevo.'
  } finally {
    subiendoImagen.value = false
  }
}

function onDrop(e) {
  dragging.value = false
  const archivo = e.dataTransfer?.files?.[0]
  if (archivo) subirImagen(archivo)
}

function onArchivo(e) {
  const archivo = e.target?.files?.[0]
  if (archivo) subirImagen(archivo)
  e.target.value = ''
}

function quitarImagen() {
  if (borrador.value) {
    borrador.value.imagenClave = null
    borrador.value.imagenUrl = null
  }
  errorImagen.value = ''
}
</script>

<template>
  <div ref="rootEl" class="drawer" role="dialog" aria-modal="true" tabindex="-1" :aria-label="esEdicion ? 'Editar ítem' : 'Agregar ítem'">
    <header class="drawer-head">
      <div class="drawer-title">
        <span class="drawer-etiqueta">{{ etiqueta }}</span>
        <h2>{{ esEdicion ? 'Editar ítem' : 'Agregar ítem' }}</h2>
        <p v-if="tipo" class="drawer-sub"><span class="punto" :style="{ background: tipo.color }"></span>{{ tipo.nombre }} · {{ plantilla.nombre }}</p>
        <p v-else class="drawer-sub">Elegí un modelo en el catálogo. El texto sale del catálogo; vos solo elegís opciones.</p>
      </div>
      <div class="drawer-actions">
        <div v-if="!authStore.esTecnico" class="drawer-total" :title="esOpcional ? 'Las alternativas y opcionales no suman al total' : ''">
          <span class="drawer-total-l">Total de la cotización</span>
          <span class="drawer-total-v">{{ fmtMoneda(totalConEste, moneda) }}</span>
          <span v-if="borrador" class="drawer-total-f">{{ esOpcional ? 'este ítem no suma' : precio == null ? 'este ítem sin precio' : `incluye este ítem ${fmtMoneda(aporte, moneda)}` }}</span>
        </div>
        <div v-if="hayObligatoriasSinSeleccion" class="obligatorias-aviso">
          <svg viewBox="0 0 16 16" fill="none" class="obligatorias-icono"><circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M8 5v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="11.5" r=".75" fill="currentColor"/></svg>
          <span>Falta elegir: <b>{{ obligatoriasPendientes.join(', ') }}</b></span>
        </div>
        <button class="btn-ghost" @click="emit('cerrar')">Cancelar</button>
        <button class="btn-primary" :disabled="!borrador || hayObligatoriasSinSeleccion" @click="guardar">{{ esEdicion ? 'Guardar cambios' : 'Agregar a la cotización' }}</button>
      </div>
    </header>

    <div class="cols">
      <!-- Columna 1: árbol -->
      <section class="col col-arbol" aria-label="Catálogo">
        <h3 class="col-title">1 · Catálogo <span v-if="esEdicion" class="col-title-sub">el modelo se cambia acá</span></h3>
        <CatalogoArbol :seleccionado-id="nodoSeleccionado" @seleccionar="seleccionarHoja" />
      </section>

      <!-- Columna 2: opciones -->
      <section class="col col-opciones" aria-label="Opciones">
        <h3 class="col-title">2 · Opciones</h3>

        <div v-if="!borrador" class="col-vacio">
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 12h14l4 4h14v20H8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 26h16M16 31h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <p>Seleccioná un modelo del catálogo para ver sus opciones.</p>
        </div>

        <template v-else>
          <TransitionGroup name="aviso" tag="ul" class="avisos" aria-live="polite">
            <li v-for="aviso in resuelto?.avisos ?? []" :key="aviso" class="aviso">{{ aviso }}</li>
          </TransitionGroup>

          <!-- Bomba -->
          <fieldset v-if="plantilla?.requiereBomba" class="grupo">
            <legend>Bomba</legend>
            <div class="modelo-fijo">
              <span class="modelo-fam">{{ familia?.nombre }}</span>
              <span class="modelo-id">{{ borrador.bomba?.modeloId }}</span>
              <span class="modelo-nota">para cambiar el modelo elegí otro en el catálogo</span>
            </div>
            <div v-if="proceso" class="sugerir">
              <button class="sugerir-btn" @click="aplicarSugerencia">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2l1.5 3.5L13 6l-3 2.5.8 3.8L8 10.5 5.2 12.3 6 8.5 3 6l3.5-.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                Sugerir por datos de proceso
              </button>
              <span class="sugerir-txt">{{ procesoTexto }}</span>
              <Transition name="dato">
                <span v-if="sugerencia?.ok" class="sugerir-ok">Sugerida {{ sugerencia.modeloId }} {{ sugerencia.cabezal }} {{ sugerencia.golpes }}{{ sugerencia.alcanzaMinimo ? '' : ' · no alcanza el mínimo, revisar dilución' }}</span>
                <span v-else-if="sugerencia && !sugerencia.ok" class="sugerir-no">Ninguna bomba del catálogo cubre estos datos</span>
              </Transition>
            </div>
            <div class="fila-2">
              <label class="campo">
                <span>Golpes/min</span>
                <div class="chips chips--compacto">
                  <button v-for="g in golpes" :key="g" class="chip" :class="{ activo: borrador.bomba?.golpes === g }" @click="setGolpes(g)" :aria-pressed="borrador.bomba?.golpes === g">{{ g }}</button>
                </div>
              </label>
              <label class="campo">
                <span>Cabezal</span>
                <div class="chips chips--compacto">
                  <button v-for="c in cabezales" :key="c" class="chip" :class="{ activo: borrador.bomba?.cabezal === c }" @click="borrador.bomba.cabezal = c" :aria-pressed="borrador.bomba?.cabezal === c">{{ c }} · {{ familia?.cabezales?.[c] ?? c }}</button>
                </div>
              </label>
            </div>
            <Transition name="dato" mode="out-in">
              <dl v-if="datosBomba" :key="`${borrador.bomba?.modeloId}${borrador.bomba?.golpes}${borrador.bomba?.cabezal}`" class="datos">
                <div><dt>Caudal mín.</dt><dd>{{ caudal(datosBomba.caudalMinLh, unidades.caudal) }}</dd></div>
                <div><dt>Caudal máx.</dt><dd>{{ caudal(datosBomba.caudalMaxLh, unidades.caudal) }}</dd></div>
                <div><dt>Presión máx.</dt><dd>{{ presion(datosBomba.presionMaxBar, unidades.presion) }}</dd></div>
              </dl>
            </Transition>
          </fieldset>

          <fieldset v-for="ejeId in ejesPlantilla" :key="ejeId" class="grupo" :class="{ 'grupo--no-aplica': esArbolNuevo(ejeId) && exclusion(posicionDe(ejeId)) }">
            <legend>
              {{ getNombreEje(ejeId) }}
              <span v-if="posicionDe(ejeId)?.seleccion === 'multiple'" class="legend-hint">podés elegir varios</span>
              <span v-if="posicionDe(ejeId)?.obligatorio && !exclusion(posicionDe(ejeId)) && !borrador?.opciones[ejeId]" class="legend-obligatorio" title="Obligatorio">*</span>
            </legend>
            <template v-if="esArbolNuevo(ejeId)">
              <p v-if="exclusion(posicionDe(ejeId))" class="no-aplica">No aplica · {{ exclusion(posicionDe(ejeId)).nota }}</p>
              <template v-else>
                <div class="chips">
                  <button
                    v-for="n2 in posicionDe(ejeId).hijos"
                    :key="n2.id"
                    class="chip chip--codigo"
                    :class="{ activo: estaElegido(borrador.opciones, ejeId, n2.id) }"
                    :aria-pressed="estaElegido(borrador.opciones, ejeId, n2.id)"
                    :disabled="!!exclusion(n2)"
                    :title="exclusion(n2)?.nota ?? n2.etiqueta"
                    @click="alternarOpcion(ejeId, n2)"
                  ><b>{{ n2.codigo }}</b><span>{{ n2.etiqueta }}</span></button>
                </div>
                <div v-for="n2 in codigosElegidosConSub(ejeId)" :key="n2.id" class="chips chips--sub">
                  <button
                    v-for="n3 in n2.hijos"
                    :key="n3.id"
                    class="chip chip--sub chip--codigo"
                    :class="{ activo: idsElegidos(borrador.opciones[ejeId]).includes(n3.id) }"
                    :aria-pressed="idsElegidos(borrador.opciones[ejeId]).includes(n3.id)"
                    :disabled="!!exclusion(n3)"
                    :title="exclusion(n3)?.nota ?? n3.etiqueta"
                    @click="alternarOpcion(ejeId, n3)"
                  ><b>{{ n3.codigo }}</b><span>{{ n3.etiqueta }}</span></button>
                </div>
              </template>
            </template>
            <div v-else class="chips">
              <button
                v-for="v in getValoresEje(ejeId)"
                :key="v.id"
                class="chip"
                :class="{ activo: borrador.opciones[ejeId] === v.id }"
                :aria-pressed="borrador.opciones[ejeId] === v.id"
                @click="borrador.opciones[ejeId] === v.id ? (delete borrador.opciones[ejeId]) : (borrador.opciones[ejeId] = v.id)"
              >{{ v.etiqueta ?? v.label ?? v.id }}</button>
            </div>
            <textarea v-if="seccionDe(ejeId)" v-model="borrador.detallesBloque[seccionDe(ejeId)]" class="detalle detalle--eje" rows="1" maxlength="300" placeholder="Aclaración para esta sección (opcional)…"></textarea>
          </fieldset>

          <!-- Campos propios -->
          <fieldset v-if="plantilla?.campos?.length" class="grupo">
            <legend>Datos</legend>
            <div class="fila-3">
              <label v-for="c in plantilla.campos" :key="c.id" class="campo">
                <span>{{ c.label }}</span>
                <input v-model.number="borrador.campos[c.id]" :type="c.tipo" min="1" />
              </label>
            </div>
          </fieldset>

          <!-- Imagen adjunta -->
          <fieldset class="grupo grupo--imagen">
            <legend>Imagen adjunta <span class="legend-hint">opcional · sale al final del ítem en el PDF</span></legend>
            <div
              class="imagen-drop"
              :class="{ 'imagen-drop--over': dragging, 'imagen-drop--cargando': subiendoImagen }"
              @dragover.prevent="dragging = true"
              @dragleave.prevent="dragging = false"
              @drop.prevent="onDrop"
            >
              <template v-if="borrador.imagenUrl">
                <img :src="borrador.imagenUrl" class="imagen-preview" alt="Vista previa" />
                <div class="imagen-acciones">
                  <button type="button" class="btn-ghost imagen-btn-quitar" @click="quitarImagen">Quitar imagen</button>
                </div>
              </template>
              <template v-else>
                <div class="imagen-zona">
                  <svg class="imagen-icono" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                    <rect x="6" y="10" width="36" height="28" rx="3" stroke="currentColor" stroke-width="1.6"/>
                    <circle cx="17" cy="20" r="3" stroke="currentColor" stroke-width="1.5"/>
                    <path d="M6 32l9-9 7 7 5-5 9 9" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
                  </svg>
                  <span v-if="subiendoImagen" class="imagen-estado">Subiendo…</span>
                  <span v-else class="imagen-estado">
                    Arrastrá una imagen o
                    <label class="imagen-link">
                      <input type="file" accept="image/*" class="imagen-input" @change="onArchivo" />
                      seleccioná un archivo
                    </label>
                  </span>
                  <span class="imagen-hint">JPG, PNG o WebP · máx. 5 MB</span>
                  <span v-if="errorImagen" class="imagen-error">{{ errorImagen }}</span>
                </div>
              </template>
            </div>
          </fieldset>

          <!-- Posición y cantidad -->
          <fieldset class="grupo">
            <legend>Posición en la oferta</legend>
            <div class="chips">
              <button v-for="r in RELACIONES" :key="r.id" class="chip" :class="[{ activo: borrador.relacion.tipo === r.id }, `chip--${r.id}`]" @click="borrador.relacion.tipo = r.id" :aria-pressed="borrador.relacion.tipo === r.id" :title="r.descripcion">{{ r.label }}</button>
            </div>
            <p class="ayuda ayuda--rel" :class="`ayuda--${borrador.relacion.tipo}`">{{ RELACIONES.find((r) => r.id === borrador.relacion.tipo)?.descripcion }}</p>
            <div class="fila-3">
              <label class="campo"><span>Cantidad</span><input v-model.number="borrador.cantidad" type="number" min="1" /></label>
              <label v-if="!authStore.esTecnico" class="campo"><span>Precio unitario ({{ moneda }})</span><input :value="precio ?? ''" @input="precio = $event.target.value === '' ? null : Number($event.target.value)" type="number" min="0" step="10" placeholder="a cotizar" class="in-precio" /></label>
              <label class="campo"><span>Referencia del cliente</span><input v-model="borrador.tag" type="text" placeholder="Ej.: L 2061" /></label>
            </div>
            <label class="campo campo--full">
              <span>Detalle puntual</span>
              <textarea v-model="borrador.detalle" rows="2" maxlength="300" class="detalle" placeholder="Solo lo que el catálogo no cubre. Máx. 300 caracteres."></textarea>
            </label>
          </fieldset>

        </template>
      </section>

      <!-- Columna 3: preview -->
      <section class="col col-preview" aria-label="Vista previa">
        <div class="preview-head">
          <h3 class="col-title">3 · Así sale en el PDF <span v-if="paginas.length" class="col-title-sub">{{ paginas.length === 1 ? '1 hoja' : `${paginas.length} hojas` }} · solo este ítem</span></h3>
          <div v-if="flujo.length" class="zoom" role="group" aria-label="Zoom de la vista previa">
            <button class="zoom-btn" @click="zoomPaso(-10)" :disabled="zoomPct <= 30" aria-label="Alejar"><svg viewBox="0 0 16 16" fill="none"><path d="M4 8h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
            <input class="zoom-range" type="range" min="30" max="150" step="5" :value="zoomPct" @input="setZoom($event.target.value)" aria-label="Zoom" />
            <button class="zoom-btn" @click="zoomPaso(10)" :disabled="zoomPct >= 150" aria-label="Acercar"><svg viewBox="0 0 16 16" fill="none"><path d="M8 4v8M4 8h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
            <span class="zoom-pct">{{ zoomPct }}%</span>
            <button class="zoom-ajustar" :class="{ activo: zoomManual === null }" @click="ajustarAncho">Ajustar</button>
          </div>
        </div>
        <div v-if="resolviendoItem && !flujo.length" class="col-vacio col-vacio--paper"><p>Resolviendo…</p></div>
        <div v-else-if="!flujo.length" class="col-vacio col-vacio--paper"><p>El texto resuelto aparece acá a medida que elegís opciones.</p></div>
        <div v-else ref="hojasEl" class="hojas" :class="{ 'hojas--manual': zoomManual !== null }">
          <div class="hojas-inner" :style="{ height: altoHojas, width: zoomManual !== null ? `${794 * escala}px` : '100%' }">
            <div class="hojas-escala" :style="{ transform: `scale(${escala})` }">
              <div v-for="(pagina, idx) in paginas" :key="idx" class="hoja">
                <div class="hoja-body">
                  <FlowBlock v-for="(b, i) in pagina" :key="i" :block="b" :editable="true" @editar="abrirEditorLocal" />
                  <img v-if="idx === paginas.length - 1 && borrador?.imagenUrl" :src="borrador.imagenUrl" class="hoja-adjunto-img" alt="" />
                </div>
                <div class="hoja-pie">Hoja {{ idx + 1 }} de {{ paginas.length }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="medicion" ref="contenedorMedicion" aria-hidden="true">
          <FlowBlock v-for="(b, i) in flujo" :key="i" :block="b" />
        </div>
      </section>
    </div>
  </div>

  <EditorBloque
    v-if="editandoLocal"
    :texto="textoActualLocal(editandoLocal.block)"
    :textoOriginal="textoOriginalLocal(editandoLocal.block)"
    :esEditado="!!editandoLocal.block.esEditado"
    :saving="false"
    :rect="editandoLocal.rect"
    @guardar="onGuardarLocal"
    @restaurar="onRestaurarLocal"
    @descartar="cerrarEditorLocal"
  />
</template>

<style scoped>
.drawer { display: flex; flex-direction: column; height: 100%; background: var(--color-background); }

.drawer-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-6);
  padding: var(--space-5) var(--space-8); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200);
}
.drawer-etiqueta { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-primary); font-weight: 700; letter-spacing: 0.04em; }
.drawer-title h2 { font-size: var(--font-size-xl); font-weight: 700; letter-spacing: -0.02em; margin: 2px 0; }
.drawer-sub { font-size: var(--font-size-sm); color: var(--color-text-secondary); display: flex; align-items: center; gap: 6px; }
.punto { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.drawer-actions { display: flex; gap: var(--space-3); flex-shrink: 0; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.obligatorias-aviso { display: flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); color: var(--color-error, #d93025); background: color-mix(in srgb, var(--color-error, #d93025) 8%, transparent); border: 1px solid color-mix(in srgb, var(--color-error, #d93025) 25%, transparent); border-radius: var(--radius-md); padding: 6px 10px; flex: 1 1 100%; }
.obligatorias-icono { width: 14px; height: 14px; flex-shrink: 0; color: var(--color-error, #d93025); }
.drawer-total { display: flex; flex-direction: column; align-items: flex-end; padding-right: var(--space-4); margin-right: var(--space-1); border-right: 1px solid var(--color-neutral-200); }
.drawer-total-l { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); }
.drawer-total-v { font-family: var(--font-mono); font-size: var(--font-size-xl); font-weight: 600; color: var(--color-text-primary); font-variant-numeric: tabular-nums; line-height: 1.2; }
.drawer-total-f { font-size: 10.5px; color: var(--color-text-secondary); }
.in-precio { font-family: var(--font-mono); text-align: right; font-variant-numeric: tabular-nums; }

.btn-ghost { padding: 10px 16px; border-radius: var(--radius-md); font-weight: 600; font-size: var(--font-size-sm); color: var(--color-text-secondary); border: 1.5px solid var(--color-neutral-300); background: var(--color-surface); transition: background 150ms ease, border-color 150ms ease; }
.btn-ghost:hover { background: var(--color-neutral-100); }
.btn-primary { padding: 10px 20px; border-radius: var(--radius-md); font-weight: 700; font-size: var(--font-size-sm); color: #fff; background: var(--color-primary); transition: background 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.btn-primary:active:not(:disabled) { transform: scale(0.97); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

.cols { flex: 1; min-height: 0; display: grid; grid-template-columns: 300px minmax(380px, 1fr) minmax(420px, 1.1fr); gap: 1px; background: var(--color-neutral-200); }
.col { background: var(--color-surface); padding: var(--space-5); overflow-y: auto; min-height: 0; display: flex; flex-direction: column; gap: var(--space-4); }
.col-preview { background: var(--color-neutral-200); background-image: radial-gradient(var(--color-neutral-300) 0.8px, transparent 0.8px); background-size: 14px 14px; }
.col-title { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); }
.col-preview .col-title { color: var(--color-neutral-600); }
.col-title-sub { font-weight: 500; text-transform: none; letter-spacing: 0; color: var(--color-text-disabled); margin-left: 8px; }

.col-vacio { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-3); color: var(--color-text-disabled); text-align: center; font-size: var(--font-size-sm); padding: var(--space-8); }
.col-vacio svg { width: 48px; height: 48px; }
.col-vacio--paper { min-height: 200px; }

.grupo { border: none; display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4); background: var(--color-neutral-50); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); }
.grupo legend { font-size: var(--font-size-sm); font-weight: 700; color: var(--color-text-primary); padding: 0 6px; margin-left: -6px; }
.legend-sub { font-weight: 400; color: var(--color-text-disabled); font-size: var(--font-size-xs); margin-left: 6px; }
.ayuda { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: -6px; }
.sugerir { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 10px; background: var(--color-surface); border: 1px dashed var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-xs); }
.sugerir-btn { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: var(--color-warning); padding: 4px 8px; border-radius: var(--radius-md); transition: background 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); }
.sugerir-btn svg { width: 13px; height: 13px; }
.sugerir-btn:hover { background: var(--color-warning-light); }
.sugerir-btn:active { transform: scale(0.97); }
.sugerir-txt { color: var(--color-text-secondary); font-variant-numeric: tabular-nums; }
.sugerir-ok { color: var(--color-success); font-weight: 600; }
.sugerir-no { color: var(--color-error); font-weight: 600; }

.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips--compacto .chip { padding: 5px 10px; }
.chip {
  padding: 7px 12px; border-radius: var(--radius-full); font-size: var(--font-size-sm); font-weight: 500;
  color: var(--color-text-secondary); background: var(--color-surface); border: 1.5px solid var(--color-neutral-300);
  transition: background 150ms ease, color 150ms ease, border-color 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1);
}
.chip:hover { border-color: var(--color-neutral-400); }
.chip:active { transform: scale(0.97); }
.chip.activo { background: var(--color-primary); color: #fff; border-color: var(--color-primary); font-weight: 600; }
.chip--alternativa.activo { background: var(--color-alternativa); border-color: var(--color-alternativa); }
.chip--opcional.activo { background: var(--color-opcional); border-color: var(--color-opcional); }
.ayuda--rel { margin-top: 0; font-weight: 500; }
.ayuda--alternativa { color: var(--color-alternativa); }
.ayuda--opcional { color: var(--color-opcional); }

.fila-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-3); }
.campo { display: flex; flex-direction: column; gap: 6px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); }
.campo--full { grid-column: 1 / -1; }
.campo--2 { grid-column: span 2; }
.campo input, .campo select, .detalle, .bloque-detalle {
  padding: 8px 10px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-sm); color: var(--color-text-primary); background: var(--color-surface); outline: none; font-weight: 400;
  transition: border-color 150ms ease, box-shadow 150ms ease; font-family: inherit;
}
.campo input:focus, .campo select:focus, .detalle:focus, .bloque-detalle:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.detalle, .bloque-detalle { resize: vertical; line-height: 1.5; }
.detalle--eje { margin-top: 8px; font-size: var(--font-size-xs); }

.datos { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-2); }
.datos div { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 8px 10px; }
.datos dt { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); font-weight: 700; }
.datos dd { font-size: var(--font-size-md); font-weight: 700; color: var(--color-primary); font-variant-numeric: tabular-nums; }

.bloques { display: flex; flex-direction: column; gap: 4px; }
.bloque { display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: 10px; padding: 6px 8px; border-radius: var(--radius-md); background: var(--color-surface); border: 1px solid var(--color-neutral-200); font-size: var(--font-size-sm); }
.bloque.excluido .bloque-nombre { color: var(--color-text-disabled); text-decoration: line-through; }
.bloque.omitido { opacity: 0.55; }
.bloque-tag { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); font-weight: 700; }
.bloque-detalle-btn { font-size: var(--font-size-xs); color: var(--color-text-secondary); text-decoration: underline; transition: color 150ms ease; }
.bloque-detalle-btn.activo { color: var(--color-primary); font-weight: 700; }
.bloque-detalle { grid-column: 1 / -1; }

.switch { position: relative; display: inline-flex; cursor: pointer; }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.track { width: 32px; height: 18px; border-radius: var(--radius-full); background: var(--color-neutral-300); position: relative; transition: background 200ms ease; }
.thumb { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; box-shadow: var(--shadow-sm); transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.switch input:checked + .track { background: var(--color-success); }
.switch input:checked + .track .thumb { transform: translateX(14px); }
.switch input:disabled + .track { opacity: 0.5; cursor: not-allowed; }
.switch input:focus-visible + .track { outline: 2px solid var(--color-primary); outline-offset: 2px; }

.preview-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
.zoom { display: inline-flex; align-items: center; gap: 6px; background: var(--color-surface); border: 1px solid var(--color-neutral-300); border-radius: var(--radius-md); padding: 3px 6px; }
.zoom-btn { width: 24px; height: 24px; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn svg { width: 12px; height: 12px; }
.zoom-btn:hover:not(:disabled) { background: var(--color-neutral-100); color: var(--color-text-primary); }
.zoom-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.zoom-range { width: 110px; accent-color: var(--color-primary); cursor: pointer; }
.zoom-pct { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-primary); min-width: 36px; text-align: right; font-variant-numeric: tabular-nums; }
.zoom-ajustar { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); padding: 3px 8px; border-radius: 4px; border-left: 1px solid var(--color-neutral-200); margin-left: 2px; transition: color 150ms ease, background 150ms ease; }
.zoom-ajustar:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.zoom-ajustar.activo { color: var(--color-accent); }
.hojas { width: 100%; }
.hojas--manual { overflow-x: auto; padding-bottom: 6px; }
.hojas-inner { position: relative; width: 100%; transition: height 200ms ease; }
.hojas-escala { position: absolute; top: 0; left: 0; transform-origin: top left; width: 794px; display: flex; flex-direction: column; gap: 16px; }
.hoja { width: 794px; height: 1123px; background: #fff; box-shadow: 0 4px 24px rgba(22, 27, 38, 0.18); display: flex; flex-direction: column; font-family: var(--font-family); color: #232B3B; }
.hoja-body { flex: 1; overflow: hidden; padding: 84px 52px 0; display: flex; flex-direction: column; align-items: stretch; }
.hoja-pie { padding: 0 52px 28px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.08em; text-transform: uppercase; color: #9AA1B0; text-align: right; }
.medicion { position: absolute; left: -9999px; top: 0; width: 690px; visibility: hidden; pointer-events: none; }
.modelo-fijo { display: grid; grid-template-columns: auto auto; column-gap: 10px; row-gap: 2px; align-items: baseline; padding: 10px 12px; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); }
.modelo-fam { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); }
.modelo-id { font-family: var(--font-mono); font-size: var(--font-size-md); font-weight: 600; color: var(--color-accent); }
.modelo-nota { grid-column: 1 / -1; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.fila-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }

.dato-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.dato-leave-active { transition: opacity 100ms ease-out; }
.dato-enter-from { opacity: 0; transform: translateY(4px); }
.dato-leave-to { opacity: 0; }
.drawer:focus { outline: none; }

.chips--sub { margin-top: -2px; padding-left: 10px; border-left: 2px solid var(--color-neutral-300); }
.chip--sub { font-size: var(--font-size-xs); padding: 5px 10px; color: var(--color-text-secondary); }
.chip--codigo { display: inline-flex; align-items: baseline; gap: 6px; max-width: 100%; }
.chip--codigo span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 32ch; font-weight: 400; opacity: 0.85; }
.chip:disabled { opacity: 0.4; cursor: not-allowed; }
.chip:disabled:active { transform: none; }
.legend-hint { margin-left: 8px; font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-secondary); }
.legend-obligatorio { margin-left: 4px; font-size: 14px; font-weight: 700; color: var(--color-error, #d93025); line-height: 1; }
.grupo--no-aplica legend { color: var(--color-text-secondary); }
.avisos { display: flex; flex-direction: column; gap: 6px; list-style: none; padding: 0; margin: 0; }
.avisos:empty { display: none; }
.aviso { font-size: var(--font-size-xs); line-height: 1.4; color: var(--color-warning); background: var(--color-warning-light); padding: 6px 10px; border-radius: var(--radius-md); }
.aviso-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease-out; }
.aviso-enter-from { opacity: 0; transform: translateY(-4px); }
.aviso-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active, .aviso-leave-active { transition: opacity 120ms linear; }
  .aviso-enter-from { transform: none; }
}
.no-aplica { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }

/* ── Imagen adjunta ────────────────────────────────────────────────────────── */
.grupo--imagen { border-style: dashed; }
.imagen-drop {
  border: 1.5px dashed var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color 120ms ease, background 120ms ease;
  min-height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.imagen-drop--over { border-color: var(--color-primary); background: color-mix(in srgb, var(--color-primary) 6%, transparent); }
.imagen-drop--cargando { opacity: 0.6; pointer-events: none; }
.imagen-zona { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 10px; text-align: center; }
.imagen-icono { width: 32px; height: 32px; color: var(--color-text-secondary); margin-bottom: 2px; }
.imagen-estado { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.imagen-link { color: var(--color-primary); cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.imagen-input { position: absolute; opacity: 0; width: 0; height: 0; pointer-events: none; }
.imagen-hint { font-size: var(--font-size-xs); color: var(--color-text-tertiary); }
.imagen-error { font-size: var(--font-size-xs); color: var(--color-danger); }
.imagen-preview { max-width: 100%; max-height: 180px; object-fit: contain; display: block; }
.imagen-acciones { display: flex; justify-content: flex-end; padding: 6px 8px; width: 100%; }
.imagen-btn-quitar { font-size: var(--font-size-xs); padding: 2px 8px; }

/* ── Imagen inline en la última hoja del preview ─────────────────────────── */
.hoja-adjunto-img { max-width: 100%; max-height: 240px; object-fit: contain; display: block; margin: 20px auto 0; }
</style>
