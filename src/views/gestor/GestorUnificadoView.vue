<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useCatalogoStore } from '@/stores/catalogo'
import type { OpcionSistemaApi, FamiliaBombaApi } from '@/types'
import {
  apiActualizarTipo,
  apiActualizarPlantilla,
  apiAgregarEjeAPlantilla, apiQuitarEjeAPlantilla,
  apiAgregarBloqueAPlantilla, apiQuitarBloqueAPlantilla,
  apiAgregarFamiliaAPlantilla, apiQuitarFamiliaAPlantilla,
  apiActualizarBloque, apiActualizarVariante,
  apiActualizarPosicion,
  apiPatchOpcionSistema, apiCrearOpcionSistema, apiEliminarOpcionSistema,
} from '@/api/admin'

// ── Interfaces locales ─────────────────────────────────────────────────────

interface TipoLocal {
  slug: string; tipoId: number; nombre: string; descripcion: string
  color: string; tipoHijoId: number | null; plantillas: PlantillaLocal[]
}
interface PlantillaLocal {
  id: string; tipoId: string; nombre: string; descripcion: string
  formulaTitulo: string; formulaIntro: string; formulaCodigoConfig: string
  requiereBomba: boolean; svgKey: string; camposAdicionales: string; soportaEquipos: boolean
  ejes: string[]; bloques: string[]; familiasPermitidas: string[]
}
interface BloqueLocal {
  id: string; titulo: string; tipoBloque: string
  variantes: Array<{ id: number; condicion: Record<string, unknown>; parrafos: string[]; bullets: Array<{n:number;t:string}> }>
}

type SelTipo = 'tipo' | 'plantilla' | 'posicion' | 'bloque'
interface Sel { tipo: SelTipo; id: string; datos: any; tipoObj?: TipoLocal }

// ── Store ──────────────────────────────────────────────────────────────────

const store = useCatalogoStore()

onMounted(async () => {
  await store.cargar()
  tipos.value.forEach((t) => tiposAbiertos.value.add(t.slug))
})

// ── Datos derivados ────────────────────────────────────────────────────────

const COLORES = ['#7B2D8B', '#2458A6', '#1B6CA8', '#C85A00', '#334155', '#1A7A4A', '#6B7385']

const tipos = computed<TipoLocal[]>(() => {
  const raw = (store.arbol as any)?.tipos ?? []
  return raw.map((t: any, i: number): TipoLocal => ({
    slug: String(t.id),
    tipoId: t.tipoId ?? 0,
    nombre: t.nombre ?? '',
    descripcion: t.descripcion ?? '',
    color: t.color ?? COLORES[i % COLORES.length],
    tipoHijoId: t.tipoHijoId ?? null,
    plantillas: (t.plantillas ?? []).map((p: any): PlantillaLocal => ({
      id: p.id,
      tipoId: String(t.id),
      nombre: p.nombre ?? '',
      descripcion: p.descripcion ?? '',
      formulaTitulo: p.formulaTitulo ?? '',
      formulaIntro: p.formulaIntro ?? '',
      formulaCodigoConfig: p.formulaCodigoConfig ?? '',
      requiereBomba: !!p.requiereBomba,
      svgKey: p.svgKey ?? '',
      camposAdicionales: p.camposAdicionales ?? '',
      soportaEquipos: !!p.soportaEquipos,
      ejes: p.ejes ?? [],
      bloques: p.bloques ?? [],
      familiasPermitidas: p.familiasPermitidas ?? [],
    })),
  }))
})

const posicionesConClave = computed(() =>
  store.opcionesSistema.filter((p) => p.nombreClave)
)

const bloques = computed<BloqueLocal[]>(() =>
  (store.bloques as any[]).map((b: any): BloqueLocal => ({
    id: b.id,
    titulo: b.titulo ?? b.id,
    tipoBloque: b.tipoBloque ?? '',
    variantes: b.variantes ?? [],
  }))
)

// ── UI state ───────────────────────────────────────────────────────────────

const sel = ref<Sel | null>(null)
const tiposAbiertos = ref<Set<string>>(new Set())
const sec = reactive({ tipos: true, nomenclador: false, bloques: false })
const saving = ref(false)
const error = ref<string | null>(null)

function isActive(tipo: SelTipo, id: string) { return sel.value?.tipo === tipo && sel.value?.id === id }

function toggleTipoAbierto(slug: string) {
  if (tiposAbiertos.value.has(slug)) tiposAbiertos.value.delete(slug)
  else tiposAbiertos.value.add(slug)
}

async function recargar() {
  store.invalidar()
  await store.cargar()
}

// ── TIPO ───────────────────────────────────────────────────────────────────

const tipoForm = reactive({ nombre: '', descripcion: '', tipoHijoId: null as number | null })

function seleccionarTipo(t: TipoLocal) {
  sel.value = { tipo: 'tipo', id: t.slug, datos: { ...t } }
  tipoForm.nombre = t.nombre
  tipoForm.descripcion = t.descripcion
  tipoForm.tipoHijoId = t.tipoHijoId
  error.value = null
}

async function guardarTipo() {
  const datos = sel.value?.datos as TipoLocal
  if (!datos?.tipoId) return
  saving.value = true; error.value = null
  try {
    await apiActualizarTipo(datos.tipoId, {
      nombre: tipoForm.nombre,
      descripcion: tipoForm.descripcion || null,
      tipoHijoId: tipoForm.tipoHijoId ?? null,
    })
    await recargar()
    const fresco = tipos.value.find((t) => t.tipoId === datos.tipoId)
    if (fresco) seleccionarTipo(fresco)
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error al guardar' }
  finally { saving.value = false }
}

// ── PLANTILLA ──────────────────────────────────────────────────────────────

const plantillaForm = reactive({
  nombre: '', descripcion: '',
  formulaTitulo: '', formulaIntro: '', formulaCodigoConfig: '',
})

function plantillaFresca(id: string): PlantillaLocal | null {
  for (const t of tipos.value) {
    const p = t.plantillas.find((p) => p.id === id)
    if (p) return p
  }
  return null
}

function seleccionarPlantilla(tipo: TipoLocal, p: PlantillaLocal) {
  sel.value = { tipo: 'plantilla', id: p.id, datos: { ...p }, tipoObj: tipo }
  plantillaForm.nombre = p.nombre
  plantillaForm.descripcion = p.descripcion
  plantillaForm.formulaTitulo = p.formulaTitulo
  plantillaForm.formulaIntro = p.formulaIntro
  plantillaForm.formulaCodigoConfig = p.formulaCodigoConfig
  error.value = null
}

async function guardarPlantilla() {
  const p = sel.value?.datos as PlantillaLocal
  const tipoItemId = sel.value?.tipoObj?.tipoId
  if (!tipoItemId) return
  saving.value = true; error.value = null
  try {
    await apiActualizarPlantilla(p.id, {
      id: p.id,
      tipoItemId,
      nombre: plantillaForm.nombre,
      descripcion: plantillaForm.descripcion || null,
      requiereBomba: p.requiereBomba,
      svgKey: p.svgKey || null,
      formulaTitulo: plantillaForm.formulaTitulo || null,
      formulaCodigoConfig: plantillaForm.formulaCodigoConfig || null,
      formulaIntro: plantillaForm.formulaIntro || null,
      camposAdicionales: p.camposAdicionales || null,
      soportaEquipos: p.soportaEquipos,
    })
    await recargar()
    const fresca = plantillaFresca(p.id)
    if (fresca && sel.value) {
      sel.value = { ...sel.value, datos: fresca }
      plantillaForm.nombre = fresca.nombre
      plantillaForm.descripcion = fresca.descripcion
      plantillaForm.formulaTitulo = fresca.formulaTitulo
      plantillaForm.formulaIntro = fresca.formulaIntro
      plantillaForm.formulaCodigoConfig = fresca.formulaCodigoConfig
    }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error al guardar' }
  finally { saving.value = false }
}

function tieneEje(p: PlantillaLocal, nc: string) { return p.ejes.includes(nc) }
function tieneBloque(p: PlantillaLocal, id: string) { return p.bloques.includes(id) }
function tieneFamilia(p: PlantillaLocal, id: string) { return p.familiasPermitidas.includes(id) }

async function toggleEje(nc: string) {
  const p = sel.value?.datos as PlantillaLocal
  saving.value = true; error.value = null
  try {
    if (tieneEje(p, nc)) await apiQuitarEjeAPlantilla(p.id, nc)
    else await apiAgregarEjeAPlantilla(p.id, nc)
    await recargar()
    const f = plantillaFresca(p.id)
    if (f && sel.value) sel.value = { ...sel.value, datos: f }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

async function toggleBloque(id: string) {
  const p = sel.value?.datos as PlantillaLocal
  saving.value = true; error.value = null
  try {
    if (tieneBloque(p, id)) await apiQuitarBloqueAPlantilla(p.id, id)
    else await apiAgregarBloqueAPlantilla(p.id, id)
    await recargar()
    const f = plantillaFresca(p.id)
    if (f && sel.value) sel.value = { ...sel.value, datos: f }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

async function toggleFamilia(id: string) {
  const p = sel.value?.datos as PlantillaLocal
  saving.value = true; error.value = null
  try {
    if (tieneFamilia(p, id)) await apiQuitarFamiliaAPlantilla(p.id, id)
    else await apiAgregarFamiliaAPlantilla(p.id, id)
    await recargar()
    const f = plantillaFresca(p.id)
    if (f && sel.value) sel.value = { ...sel.value, datos: f }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

// ── POSICION ───────────────────────────────────────────────────────────────

const posEditId = ref<string | null>(null)
const posEditForm = reactive({ etiqueta: '', textoPdf: '', valorNumerico: null as number | null })
const posNuevoForm = reactive({ codigo: '', etiqueta: '', textoPdf: '', valorNumerico: null as number | null, abierto: false })

function seleccionarPosicion(pos: OpcionSistemaApi) {
  sel.value = { tipo: 'posicion', id: pos.id, datos: pos }
  posEditId.value = null
  posNuevoForm.abierto = false
  error.value = null
}

function abrirEditNodo(nodo: OpcionSistemaApi) {
  posEditId.value = nodo.id
  posEditForm.etiqueta = nodo.etiqueta
  posEditForm.textoPdf = nodo.textoPdf ?? ''
  posEditForm.valorNumerico = nodo.valorNumerico
}

async function guardarNodo() {
  saving.value = true; error.value = null
  try {
    await apiPatchOpcionSistema(posEditId.value!, {
      etiqueta: posEditForm.etiqueta,
      textoPdf: posEditForm.textoPdf || null,
      valorNumerico: posEditForm.valorNumerico,
    })
    posEditId.value = null
    await recargar()
    const posId = (sel.value?.datos as OpcionSistemaApi).id
    const fresca = store.opcionesSistema.find((p) => p.id === posId)
    if (fresca && sel.value) sel.value = { ...sel.value, datos: fresca }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

async function desactivarNodo(nodoId: string) {
  saving.value = true; error.value = null
  try {
    await apiEliminarOpcionSistema(nodoId)
    await recargar()
    const posId = (sel.value?.datos as OpcionSistemaApi).id
    const fresca = store.opcionesSistema.find((p) => p.id === posId)
    if (fresca && sel.value) sel.value = { ...sel.value, datos: fresca }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

async function crearNodo() {
  const pos = sel.value?.datos as OpcionSistemaApi
  saving.value = true; error.value = null
  try {
    await apiCrearOpcionSistema({
      id: `${pos.id}.${posNuevoForm.codigo}`,
      padreId: pos.id,
      posicion: pos.posicion,
      nivel: 2,
      codigo: posNuevoForm.codigo,
      etiqueta: posNuevoForm.etiqueta,
      textoPdf: posNuevoForm.textoPdf || null,
      valorNumerico: posNuevoForm.valorNumerico,
      orden: pos.hijos.length + 1,
      activo: true,
    })
    Object.assign(posNuevoForm, { codigo: '', etiqueta: '', textoPdf: '', valorNumerico: null, abierto: false })
    await recargar()
    const fresca = store.opcionesSistema.find((p) => p.id === pos.id)
    if (fresca && sel.value) sel.value = { ...sel.value, datos: fresca }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}


// ── BLOQUE ─────────────────────────────────────────────────────────────────

const bloqueForm = reactive({ titulo: '' })
const varianteEditId = ref<number | null>(null)
const varianteParrafos = ref<string[]>([])

function seleccionarBloque(b: BloqueLocal) {
  sel.value = { tipo: 'bloque', id: b.id, datos: { ...b } }
  bloqueForm.titulo = b.titulo
  varianteEditId.value = null
  error.value = null
}

async function guardarBloque() {
  const b = sel.value?.datos as BloqueLocal
  saving.value = true; error.value = null
  try {
    await apiActualizarBloque(b.id, { titulo: bloqueForm.titulo })
    await recargar()
    const fresco = bloques.value.find((bl) => bl.id === b.id)
    if (fresco && sel.value) { sel.value = { ...sel.value, datos: fresco }; bloqueForm.titulo = fresco.titulo }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

function abrirEditVariante(v: BloqueLocal['variantes'][0]) {
  varianteEditId.value = v.id
  varianteParrafos.value = [...v.parrafos]
}

async function guardarVariante() {
  const b = sel.value?.datos as BloqueLocal
  saving.value = true; error.value = null
  try {
    await apiActualizarVariante(b.id, varianteEditId.value!, {
      parrafos: varianteParrafos.value.filter((p) => p.trim()),
    })
    varianteEditId.value = null
    await recargar()
    const fresco = bloques.value.find((bl) => bl.id === b.id)
    if (fresco && sel.value) { sel.value = { ...sel.value, datos: fresco }; bloqueForm.titulo = fresco.titulo }
  } catch (e: any) { error.value = e?.response?.data?.message ?? 'Error' }
  finally { saving.value = false }
}

// ── Helpers ────────────────────────────────────────────────────────────────

function nombreTipoHijo(tipoHijoId: number | null): string {
  if (!tipoHijoId) return '— sin hijos (hoja) —'
  return tipos.value.find((t) => t.tipoId === tipoHijoId)?.nombre ?? String(tipoHijoId)
}

function condicionTexto(cond: Record<string, unknown>): string {
  const entries = Object.entries(cond)
  return entries.length ? entries.map(([k, v]) => `${k}=${v}`).join(', ') : 'siempre'
}
</script>

<template>
  <div class="unif">
    <!-- ── Topbar ── -->
    <header class="unif-topbar">
      <h1 class="unif-title">Catálogo</h1>
      <span v-if="store.cargando" class="cargando-badge">Cargando…</span>
    </header>

    <div class="unif-layout">
      <!-- ── Sidebar ── -->
      <aside class="unif-nav">

        <!-- Tipos de ítem -->
        <div class="nav-sec">
          <button class="nav-sec-hdr" @click="sec.tipos = !sec.tipos">
            <svg class="sec-chevron" :class="{ 'sec-chevron--open': sec.tipos }" viewBox="0 0 12 12" fill="none">
              <path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span class="sec-icon">🗂</span> Tipos de ítem
          </button>
          <div v-show="sec.tipos" class="nav-sec-body">
            <template v-for="tipo in tipos" :key="tipo.slug">
              <div class="nav-tipo-row">
                <button
                  class="nav-tipo"
                  :class="{ 'nav-item--active': isActive('tipo', tipo.slug) }"
                  @click="seleccionarTipo(tipo)"
                >
                  <span class="tipo-dot" :style="{ background: tipo.color }"></span>
                  <span class="nav-label">{{ tipo.nombre }}</span>
                </button>
                <button class="expand-btn" @click="toggleTipoAbierto(tipo.slug)">
                  <svg :style="{ transform: tiposAbiertos.has(tipo.slug) ? 'rotate(90deg)' : 'none' }" viewBox="0 0 10 10" fill="none">
                    <path d="M4 2l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  </svg>
                </button>
              </div>
              <div v-if="tiposAbiertos.has(tipo.slug)" class="nav-plantillas">
                <button
                  v-for="p in tipo.plantillas"
                  :key="p.id"
                  class="nav-plantilla"
                  :class="{ 'nav-item--active': isActive('plantilla', p.id) }"
                  @click="seleccionarPlantilla(tipo, p)"
                >
                  <span class="tree-indent">└</span>{{ p.nombre }}
                </button>
              </div>
            </template>
          </div>
        </div>

        <!-- Nomenclador -->
        <div class="nav-sec">
          <button class="nav-sec-hdr" @click="sec.nomenclador = !sec.nomenclador">
            <svg class="sec-chevron" :class="{ 'sec-chevron--open': sec.nomenclador }" viewBox="0 0 12 12" fill="none">
              <path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span class="sec-icon">📐</span> Nomenclador
          </button>
          <div v-show="sec.nomenclador" class="nav-sec-body">
            <button
              v-for="pos in store.opcionesSistema"
              :key="pos.id"
              class="nav-pos"
              :class="{ 'nav-item--active': isActive('posicion', pos.id) }"
              @click="seleccionarPosicion(pos)"
            >
              <span class="pos-badge">P{{ pos.posicion }}</span>
              <span class="nav-label">{{ pos.etiqueta }}</span>
            </button>
          </div>
        </div>

        <!-- Bloques -->
        <div class="nav-sec">
          <button class="nav-sec-hdr" @click="sec.bloques = !sec.bloques">
            <svg class="sec-chevron" :class="{ 'sec-chevron--open': sec.bloques }" viewBox="0 0 12 12" fill="none">
              <path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span class="sec-icon">📦</span> Bloques
          </button>
          <div v-show="sec.bloques" class="nav-sec-body">
            <button
              v-for="b in bloques"
              :key="b.id"
              class="nav-bloque"
              :class="{ 'nav-item--active': isActive('bloque', b.id) }"
              @click="seleccionarBloque(b)"
            >
              {{ b.titulo }}
            </button>
          </div>
        </div>

      </aside>

      <!-- ── Panel de detalle ── -->
      <main class="unif-panel">

        <div v-if="error" class="error-banner">{{ error }}</div>

        <!-- Empty state -->
        <div v-if="!sel" class="panel-empty">
          <svg viewBox="0 0 48 48" fill="none" class="empty-icon">
            <rect x="8" y="8" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
            <rect x="26" y="8" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
            <rect x="8" y="26" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
            <rect x="26" y="26" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          <p>Seleccioná un elemento del catálogo para ver y editar sus detalles</p>
        </div>

        <!-- ════ TIPO ════ -->
        <template v-else-if="sel.tipo === 'tipo'">
          <div class="panel-hdr">
            <span class="tipo-dot tipo-dot--lg" :style="{ background: sel.datos.color }"></span>
            <div>
              <div class="panel-hdr-badge">Tipo de ítem</div>
              <h2 class="panel-hdr-title">{{ sel.datos.nombre }}</h2>
            </div>
          </div>
          <div class="panel-body">
            <div class="field-group">
              <label class="field-label">Nombre</label>
              <input class="field-input" v-model="tipoForm.nombre" />
            </div>
            <div class="field-group">
              <label class="field-label">Descripción</label>
              <input class="field-input" v-model="tipoForm.descripcion" placeholder="Opcional" />
            </div>
            <div class="field-group">
              <label class="field-label">Tipo hijo (herencia de nodos)</label>
              <select class="field-input" :value="tipoForm.tipoHijoId ?? ''" @change="tipoForm.tipoHijoId = ($event.target as HTMLSelectElement).value ? Number(($event.target as HTMLSelectElement).value) : null">
                <option value="">— sin hijos (hoja) —</option>
                <option v-for="t in tipos" :key="t.tipoId" :value="t.tipoId">{{ t.nombre }}</option>
              </select>
              <p class="field-hint">Cuando se crea un nodo hijo bajo este tipo, se le asigna el tipo seleccionado</p>
            </div>
            <div class="actions">
              <button class="btn btn--primary" :disabled="saving" @click="guardarTipo">
                {{ saving ? 'Guardando…' : 'Guardar cambios' }}
              </button>
            </div>
            <div v-if="sel.datos.plantillas?.length" class="subsec">
              <h3 class="subsec-title">Plantillas</h3>
              <div class="toggle-grid">
                <button v-for="p in sel.datos.plantillas" :key="p.id" class="plantilla-chip" @click="seleccionarPlantilla(sel.datos, p)">
                  {{ p.nombre }}
                </button>
              </div>
            </div>
          </div>
        </template>

        <!-- ════ PLANTILLA ════ -->
        <template v-else-if="sel.tipo === 'plantilla'">
          <div class="panel-hdr">
            <span v-if="sel.tipoObj" class="tipo-dot tipo-dot--lg" :style="{ background: sel.tipoObj.color }"></span>
            <div>
              <div class="panel-hdr-badge">Plantilla · {{ sel.tipoObj?.nombre }}</div>
              <h2 class="panel-hdr-title">{{ sel.datos.nombre }}</h2>
            </div>
          </div>
          <div class="panel-body">

            <!-- Textos y fórmulas -->
            <div class="subsec">
              <h3 class="subsec-title">Nombre y textos</h3>
              <div class="field-group">
                <label class="field-label">Nombre de la plantilla</label>
                <input class="field-input" v-model="plantillaForm.nombre" />
              </div>
              <div class="field-group">
                <label class="field-label">Descripción interna</label>
                <input class="field-input" v-model="plantillaForm.descripcion" placeholder="Opcional" />
              </div>
              <div class="field-group">
                <label class="field-label">Fórmula de título del ítem en el PDF</label>
                <input class="field-input field-input--mono" v-model="plantillaForm.formulaTitulo" placeholder="Ej: Sistema {tipoSistema} FA{modelo}" />
                <p class="field-hint">Variables entre {llaves} son reemplazadas por los valores elegidos</p>
              </div>
              <div class="field-group">
                <label class="field-label">Fórmula de código de configuración</label>
                <input class="field-input field-input--mono" v-model="plantillaForm.formulaCodigoConfig" placeholder="Ej: {tipoSistema}-{cantBombas}" />
              </div>
              <div class="field-group">
                <label class="field-label">Texto de introducción del ítem</label>
                <textarea class="field-input field-textarea" v-model="plantillaForm.formulaIntro" rows="4" placeholder="Párrafo de introducción. Se puede incluir {variables}."></textarea>
              </div>
              <div class="actions">
                <button class="btn btn--primary" :disabled="saving" @click="guardarPlantilla">
                  {{ saving ? 'Guardando…' : 'Guardar textos' }}
                </button>
              </div>
            </div>

            <div class="divider"></div>

            <!-- Ejes del nomenclador -->
            <div class="subsec">
              <h3 class="subsec-title">Ejes del nomenclador</h3>
              <p class="subsec-hint">Posiciones P1–P16 que el configurador mostrará para esta plantilla</p>
              <div class="toggle-grid">
                <button
                  v-for="pos in posicionesConClave"
                  :key="pos.id"
                  class="toggle-chip"
                  :class="{ 'toggle-chip--on': tieneEje(sel.datos, pos.nombreClave!) }"
                  :disabled="saving"
                  @click="toggleEje(pos.nombreClave!)"
                >
                  <span class="pos-badge pos-badge--sm">P{{ pos.posicion }}</span>
                  {{ pos.etiqueta }}
                </button>
              </div>
            </div>

            <!-- Bloques -->
            <div class="subsec">
              <h3 class="subsec-title">Bloques de texto</h3>
              <p class="subsec-hint">Bloques que se incluyen por defecto en el PDF de este ítem</p>
              <div class="toggle-grid">
                <button
                  v-for="b in bloques"
                  :key="b.id"
                  class="toggle-chip"
                  :class="{ 'toggle-chip--on': tieneBloque(sel.datos, b.id) }"
                  :disabled="saving"
                  @click="toggleBloque(b.id)"
                >
                  {{ b.titulo }}
                </button>
              </div>
            </div>

            <!-- Familias de bombas -->
            <div class="subsec">
              <h3 class="subsec-title">Familias de bombas permitidas</h3>
              <div class="toggle-grid">
                <button
                  v-for="f in (store.familias as FamiliaBombaApi[])"
                  :key="f.id"
                  class="toggle-chip"
                  :class="{ 'toggle-chip--on': tieneFamilia(sel.datos, f.id) }"
                  :disabled="saving"
                  @click="toggleFamilia(f.id)"
                >
                  {{ f.nombre || f.id }}
                </button>
              </div>
            </div>

            <div v-if="saving" class="saving-msg">Guardando…</div>
          </div>
        </template>

        <!-- ════ POSICION ════ -->
        <template v-else-if="sel.tipo === 'posicion'">
          <div class="panel-hdr">
            <span class="pos-badge pos-badge--hdr">P{{ (sel.datos as OpcionSistemaApi).posicion }}</span>
            <div>
              <div class="panel-hdr-badge">Posición del nomenclador</div>
              <h2 class="panel-hdr-title">{{ sel.datos.etiqueta }}</h2>
            </div>
          </div>
          <div class="panel-body">
            <div v-if="sel.datos.nombreClave" class="meta-pill">
              nombre_clave: <code>{{ sel.datos.nombreClave }}</code>
            </div>


            <div class="subsec">
              <h3 class="subsec-title">Códigos</h3>
              <div class="codes-table-wrap">
                <table class="codes-table">
                  <thead>
                    <tr>
                      <th>Código</th><th>Etiqueta</th><th>Texto PDF</th><th>Valor</th><th>Activo</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <template v-for="nodo in sel.datos.hijos" :key="nodo.id">
                      <tr v-if="posEditId !== nodo.id" :class="{ 'row--inactivo': !nodo.activo }">
                        <td><code>{{ nodo.codigo }}</code></td>
                        <td>{{ nodo.etiqueta }}</td>
                        <td class="col-pdf">{{ nodo.textoPdf ?? '—' }}</td>
                        <td>{{ nodo.valorNumerico ?? '—' }}</td>
                        <td><span class="badge" :class="nodo.activo ? 'badge--ok' : 'badge--off'">{{ nodo.activo ? 'Sí' : 'No' }}</span></td>
                        <td class="col-actions">
                          <button class="icon-btn" @click="abrirEditNodo(nodo)">✏</button>
                          <button v-if="nodo.activo" class="icon-btn icon-btn--danger" :disabled="saving" @click="desactivarNodo(nodo.id)">✕</button>
                        </td>
                      </tr>
                      <tr v-else class="row--edit">
                        <td><code>{{ nodo.codigo }}</code></td>
                        <td><input class="inline-input" v-model="posEditForm.etiqueta" /></td>
                        <td><input class="inline-input" v-model="posEditForm.textoPdf" /></td>
                        <td><input class="inline-input inline-input--num" type="number" :value="posEditForm.valorNumerico ?? ''" @input="posEditForm.valorNumerico = ($event.target as HTMLInputElement).value !== '' ? Number(($event.target as HTMLInputElement).value) : null" /></td>
                        <td></td>
                        <td class="col-actions">
                          <button class="icon-btn icon-btn--save" :disabled="saving" @click="guardarNodo">✓</button>
                          <button class="icon-btn" @click="posEditId = null">✕</button>
                        </td>
                      </tr>
                      <tr v-for="sub in nodo.hijos" :key="sub.id" class="row--sub">
                        <td class="sub-indent"><code>{{ sub.codigo }}</code></td>
                        <td>{{ sub.etiqueta }}</td>
                        <td class="col-pdf">{{ sub.textoPdf ?? '—' }}</td>
                        <td>{{ sub.valorNumerico ?? '—' }}</td>
                        <td><span class="badge" :class="sub.activo ? 'badge--ok' : 'badge--off'">{{ sub.activo ? 'Sí' : 'No' }}</span></td>
                        <td></td>
                      </tr>
                    </template>
                  </tbody>
                </table>
              </div>
              <div class="nuevo-nodo">
                <button v-if="!posNuevoForm.abierto" class="btn btn--outline btn--sm" @click="posNuevoForm.abierto = true">+ Agregar código</button>
                <div v-else class="nuevo-nodo-form">
                  <input class="inline-input" v-model="posNuevoForm.codigo" placeholder="Código" style="width:90px" />
                  <input class="inline-input" v-model="posNuevoForm.etiqueta" placeholder="Etiqueta" style="flex:1" />
                  <input class="inline-input" v-model="posNuevoForm.textoPdf" placeholder="Texto PDF" style="flex:1" />
                  <input class="inline-input inline-input--num" type="number" :value="posNuevoForm.valorNumerico ?? ''" @input="posNuevoForm.valorNumerico = ($event.target as HTMLInputElement).value !== '' ? Number(($event.target as HTMLInputElement).value) : null" placeholder="Nº" style="width:60px" />
                  <button class="btn btn--primary btn--sm" :disabled="saving || !posNuevoForm.codigo || !posNuevoForm.etiqueta" @click="crearNodo">{{ saving ? '…' : 'Crear' }}</button>
                  <button class="btn btn--ghost btn--sm" @click="posNuevoForm.abierto = false">Cancelar</button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- ════ BLOQUE ════ -->
        <template v-else-if="sel.tipo === 'bloque'">
          <div class="panel-hdr">
            <div>
              <div class="panel-hdr-badge">Bloque · {{ sel.datos.tipoBloque }}</div>
              <h2 class="panel-hdr-title">{{ sel.datos.titulo }}</h2>
            </div>
          </div>
          <div class="panel-body">

            <!-- Título editable -->
            <div class="subsec">
              <h3 class="subsec-title">Nombre del bloque</h3>
              <div class="field-row">
                <input class="field-input" v-model="bloqueForm.titulo" style="max-width:320px" />
                <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarBloque">
                  {{ saving ? '…' : 'Guardar' }}
                </button>
              </div>
            </div>

            <div class="divider"></div>

            <!-- Variantes / párrafos -->
            <div class="subsec">
              <h3 class="subsec-title">Variantes y párrafos ({{ sel.datos.variantes?.length ?? 0 }})</h3>
              <div v-if="!sel.datos.variantes?.length" class="empty-hint">Este bloque no tiene variantes todavía.</div>
              <div v-for="v in sel.datos.variantes" :key="v.id" class="variante-card">
                <div class="variante-hdr">
                  <span class="variante-cond">{{ condicionTexto(v.condicion) }}</span>
                  <div class="variante-actions">
                    <template v-if="varianteEditId !== v.id">
                      <button class="btn btn--outline btn--sm" @click="abrirEditVariante(v)">✏ Editar párrafos</button>
                    </template>
                    <template v-else>
                      <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarVariante">{{ saving ? '…' : '✓ Guardar' }}</button>
                      <button class="btn btn--ghost btn--sm" @click="varianteEditId = null">Cancelar</button>
                    </template>
                  </div>
                </div>

                <!-- Vista de párrafos -->
                <div v-if="varianteEditId !== v.id" class="parrafos-list">
                  <p v-for="(par, i) in v.parrafos" :key="i" class="parrafo-preview">{{ par }}</p>
                  <p v-if="!v.parrafos?.length" class="empty-hint">Sin párrafos</p>
                </div>

                <!-- Edición de párrafos -->
                <div v-else class="parrafos-edit">
                  <div v-for="(par, i) in varianteParrafos" :key="i" class="parrafo-edit-row">
                    <div class="parrafo-num">{{ i + 1 }}</div>
                    <textarea
                      class="parrafo-textarea"
                      :value="varianteParrafos[i]"
                      @input="varianteParrafos[i] = ($event.target as HTMLTextAreaElement).value"
                      rows="3"
                      placeholder="Texto del párrafo…"
                    ></textarea>
                    <button class="icon-btn icon-btn--danger" title="Quitar párrafo" @click="varianteParrafos.splice(i, 1)">✕</button>
                  </div>
                  <button class="btn btn--outline btn--sm" @click="varianteParrafos.push('')">+ Agregar párrafo</button>
                </div>
              </div>
            </div>

          </div>
        </template>

      </main>
    </div>
  </div>
</template>

<style scoped>
/* ── Layout ── */
.unif { display: flex; flex-direction: column; height: 100%; background: var(--color-bg); }
.unif-topbar { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-4) var(--space-6); border-bottom: 1px solid var(--color-neutral-200); background: var(--color-surface); flex-shrink: 0; }
.unif-title { font-size: var(--font-size-lg); font-weight: 700; color: var(--color-text-primary); }
.cargando-badge { font-size: var(--font-size-xs); color: var(--color-text-secondary); padding: 2px 8px; background: var(--color-neutral-100); border-radius: var(--radius-full); }
.unif-layout { display: flex; flex: 1; overflow: hidden; }

/* ── Sidebar ── */
.unif-nav { width: 280px; flex-shrink: 0; border-right: 1px solid var(--color-neutral-200); background: var(--color-surface); overflow-y: auto; }
.nav-sec { border-bottom: 1px solid var(--color-neutral-100); }
.nav-sec-hdr { display: flex; align-items: center; gap: var(--space-2); width: 100%; padding: var(--space-3) var(--space-4); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-secondary); text-align: left; cursor: pointer; }
.nav-sec-hdr:hover { background: var(--color-neutral-50); color: var(--color-text-primary); }
.sec-chevron { width: 12px; height: 12px; transition: transform 0.15s; flex-shrink: 0; }
.sec-chevron--open { transform: rotate(0deg); }
.sec-icon { font-size: 14px; }
.nav-sec-body { padding: var(--space-1) 0; }
.nav-tipo-row { display: flex; align-items: center; }
.nav-tipo { display: flex; align-items: center; gap: var(--space-2); flex: 1; padding: var(--space-2) var(--space-4); font-size: var(--font-size-sm); color: var(--color-text-secondary); text-align: left; cursor: pointer; }
.nav-tipo:hover, .nav-plantilla:hover, .nav-pos:hover, .nav-bloque:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.expand-btn { width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); flex-shrink: 0; cursor: pointer; }
.expand-btn svg { width: 10px; height: 10px; transition: transform 0.15s; }
.expand-btn:hover { color: var(--color-text-primary); }
.nav-plantillas { padding: var(--space-1) 0; }
.nav-plantilla { display: flex; align-items: center; gap: var(--space-2); width: 100%; padding: 5px var(--space-4) 5px 36px; font-size: var(--font-size-xs); color: var(--color-text-secondary); text-align: left; cursor: pointer; }
.tree-indent { color: var(--color-text-disabled); margin-right: 2px; }
.nav-pos, .nav-bloque { display: flex; align-items: center; gap: var(--space-2); width: 100%; padding: var(--space-2) var(--space-4); font-size: var(--font-size-sm); color: var(--color-text-secondary); text-align: left; cursor: pointer; }
.nav-item--active { background: var(--color-primary-light) !important; color: var(--color-primary) !important; font-weight: 600; }

/* ── Shared ── */
.tipo-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.tipo-dot--lg { width: 16px; height: 16px; }
.nav-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pos-badge { display: inline-flex; align-items: center; justify-content: center; padding: 1px 5px; background: var(--color-neutral-100); border-radius: var(--radius-sm); font-size: 10px; font-weight: 700; color: var(--color-primary); flex-shrink: 0; }
.pos-badge--sm { padding: 1px 4px; font-size: 9px; }
.pos-badge--hdr { font-size: 14px; padding: 4px 10px; background: var(--color-primary-light); color: var(--color-primary); border-radius: var(--radius-md); }

/* ── Panel ── */
.unif-panel { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.error-banner { background: #fef2f2; border-bottom: 1px solid #fca5a5; color: #dc2626; padding: var(--space-3) var(--space-6); font-size: var(--font-size-sm); }
.panel-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-3); color: var(--color-text-disabled); }
.empty-icon { width: 48px; height: 48px; opacity: 0.3; }
.panel-hdr { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-5) var(--space-6); border-bottom: 1px solid var(--color-neutral-100); background: var(--color-surface); flex-shrink: 0; }
.panel-hdr-badge { font-size: var(--font-size-xs); color: var(--color-text-secondary); font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em; }
.panel-hdr-title { font-size: var(--font-size-lg); font-weight: 700; color: var(--color-text-primary); margin-top: 2px; }
.panel-body { padding: var(--space-6); display: flex; flex-direction: column; gap: var(--space-5); }
.divider { border-top: 1px solid var(--color-neutral-100); }

/* ── Fields ── */
.field-group { display: flex; flex-direction: column; gap: var(--space-1); }
.field-row { display: flex; align-items: center; gap: var(--space-3); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: 0.04em; }
.field-input { padding: var(--space-2) var(--space-3); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); font-size: var(--font-size-sm); color: var(--color-text-primary); background: var(--color-surface); width: 100%; max-width: 540px; }
.field-input:focus { outline: 2px solid var(--color-primary); border-color: transparent; }
.field-input--mono { font-family: monospace; font-size: 13px; }
.field-textarea { resize: vertical; font-family: inherit; }
.field-hint { font-size: var(--font-size-xs); color: var(--color-text-disabled); margin-top: 4px; }

/* ── Subsections ── */
.subsec { display: flex; flex-direction: column; gap: var(--space-3); }
.subsec-title { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); }
.subsec-hint { font-size: var(--font-size-xs); color: var(--color-text-disabled); }

/* ── Toggle chips ── */
.toggle-grid { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.toggle-chip { display: flex; align-items: center; gap: 5px; padding: 5px var(--space-3); border-radius: var(--radius-full); border: 1.5px solid var(--color-neutral-200); font-size: var(--font-size-xs); color: var(--color-text-secondary); cursor: pointer; transition: all 0.12s; background: white; }
.toggle-chip:hover:not(:disabled) { border-color: var(--color-primary); color: var(--color-primary); }
.toggle-chip--on { background: var(--color-primary-light); border-color: var(--color-primary); color: var(--color-primary); font-weight: 600; }
.toggle-chip:disabled { opacity: 0.5; cursor: default; }

/* ── Buttons ── */
.actions { display: flex; gap: var(--space-3); align-items: center; }
.saving-msg { font-size: var(--font-size-xs); color: var(--color-text-secondary); font-style: italic; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 500; cursor: pointer; transition: all 0.12s; }
.btn:disabled { opacity: 0.5; cursor: default; }
.btn--primary { background: var(--color-primary); color: white; }
.btn--primary:hover:not(:disabled) { filter: brightness(1.08); }
.btn--outline { border: 1.5px solid var(--color-neutral-200); color: var(--color-text-secondary); background: white; }
.btn--outline:hover:not(:disabled) { border-color: var(--color-primary); color: var(--color-primary); }
.btn--ghost { color: var(--color-text-secondary); }
.btn--ghost:hover:not(:disabled) { background: var(--color-neutral-100); }
.btn--sm { padding: 4px var(--space-3); font-size: var(--font-size-xs); }
.plantilla-chip { padding: 5px var(--space-3); border-radius: var(--radius-full); border: 1.5px solid var(--color-neutral-200); font-size: var(--font-size-xs); color: var(--color-text-secondary); cursor: pointer; }
.plantilla-chip:hover { border-color: var(--color-primary); color: var(--color-primary); }
.meta-pill { display: inline-flex; align-items: center; gap: var(--space-2); padding: 4px 10px; background: var(--color-neutral-100); border-radius: var(--radius-full); font-size: var(--font-size-xs); color: var(--color-text-secondary); align-self: flex-start; }
.meta-pill code { font-family: monospace; font-size: 11px; color: var(--color-primary); }

/* ── Codes table ── */
.codes-table-wrap { overflow-x: auto; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); }
.codes-table { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.codes-table th { text-align: left; padding: var(--space-2) var(--space-3); font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); border-bottom: 1px solid var(--color-neutral-200); background: var(--color-neutral-50); text-transform: uppercase; letter-spacing: 0.04em; }
.codes-table td { padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--color-neutral-100); }
.codes-table tr:last-child td { border-bottom: none; }
.codes-table tr:hover td { background: var(--color-neutral-50); }
.row--inactivo td { opacity: 0.45; }
.row--edit td { background: var(--color-primary-light); }
.row--sub td { background: var(--color-neutral-50); font-size: var(--font-size-xs); }
.sub-indent { padding-left: 24px !important; }
.col-pdf { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-secondary); font-size: var(--font-size-xs); }
.col-actions { white-space: nowrap; }
.icon-btn { width: 26px; height: 26px; border-radius: var(--radius-sm); font-size: 13px; display: inline-flex; align-items: center; justify-content: center; color: var(--color-text-secondary); cursor: pointer; }
.icon-btn:hover:not(:disabled) { background: var(--color-neutral-100); color: var(--color-primary); }
.icon-btn--danger:hover:not(:disabled) { background: #fef2f2; color: #dc2626; }
.icon-btn--save:hover:not(:disabled) { background: #f0fdf4; color: #16a34a; }
.inline-input { padding: 3px 6px; border: 1px solid var(--color-primary); border-radius: var(--radius-sm); font-size: var(--font-size-xs); min-width: 60px; }
.inline-input--num { width: 70px; }
.nuevo-nodo { margin-top: var(--space-3); }
.nuevo-nodo-form { display: flex; gap: var(--space-2); align-items: center; flex-wrap: wrap; }
.badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: var(--radius-full); font-size: 11px; font-weight: 600; }
.badge--ok { background: #f0fdf4; color: #16a34a; }
.badge--off { background: #f9fafb; color: #9ca3af; }

/* ── Variantes / párrafos ── */
.variante-card { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); overflow: hidden; }
.variante-hdr { display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-4); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-100); }
.variante-cond { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); font-family: monospace; }
.variante-actions { display: flex; gap: var(--space-2); }
.parrafos-list { padding: var(--space-3) var(--space-4); display: flex; flex-direction: column; gap: var(--space-2); }
.parrafo-preview { font-size: var(--font-size-sm); color: var(--color-text-primary); line-height: 1.5; }
.parrafos-edit { padding: var(--space-3) var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); }
.parrafo-edit-row { display: flex; gap: var(--space-2); align-items: flex-start; }
.parrafo-num { width: 20px; height: 20px; border-radius: 50%; background: var(--color-neutral-100); font-size: 11px; font-weight: 700; color: var(--color-text-secondary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 4px; }
.parrafo-textarea { flex: 1; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); font-size: var(--font-size-sm); font-family: inherit; resize: vertical; line-height: 1.5; }
.parrafo-textarea:focus { outline: 2px solid var(--color-primary); border-color: transparent; }
.empty-hint { font-size: var(--font-size-sm); color: var(--color-text-disabled); font-style: italic; padding: var(--space-2) 0; }

/* ── Obligatorio posición ─────────────────────────────────────────────────── */
.switch { position: relative; display: inline-flex; cursor: pointer; }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.track { width: 36px; height: 20px; border-radius: var(--radius-full); background: var(--color-neutral-300); position: relative; transition: background 200ms ease; }
.thumb { position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #fff; box-shadow: var(--shadow-sm); transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.switch input:checked + .track { background: var(--color-warning); }
.switch input:checked + .track .thumb { transform: translateX(16px); }
.switch input:disabled + .track { opacity: 0.5; cursor: not-allowed; }
</style>
