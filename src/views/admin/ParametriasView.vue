<script setup>
import { reactive, shallowRef, ref, computed } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import { CATALOGO } from '@/data/cotizaciones.js'
import { CATALOGO_SVG, SVG_PLACEHOLDER } from '@/data/catalogoImagenes.js'

// ── Tabs ────────────────────────────────────────────────────
const activeTab = shallowRef('general')
const tabs = [
  { id: 'general',  label: 'General' },
  { id: 'diseno',   label: 'Diseño de cotización' },
  { id: 'items',    label: 'Catálogo de ítems' },
]

// ── Save feedback (shared) ───────────────────────────────────
const saved   = shallowRef(false)
const saving  = shallowRef(false)
async function guardar() {
  saving.value = true
  await new Promise(r => setTimeout(r, 800))
  saving.value = false
  saved.value  = true
  setTimeout(() => { saved.value = false }, 3000)
}

// ── Tab: General ─────────────────────────────────────────────
const form = reactive({
  formatoRef:      '{CLIENTE}{N}.{MES}{AÑO}',
  prActual:        '1433',
  ciudadEmision:   'Haedo',
  footerDireccion: 'Parque Industrial Morón · Valentín Gómez 151 · (B1706FMA) Haedo',
  footerTelefono:  '54 11 4629 0606/2669',
  footerEmail:     'info@mirbla.com.ar',
})
const refEjemplo = computed(() =>
  form.formatoRef
    .replace('{CLIENTE}', 'POSCO')
    .replace('{N}', '14')
    .replace('{MES}', '09')
    .replace('{AÑO}', '26')
)

// ── Tab: Diseño ──────────────────────────────────────────────
const COLOR_OPTIONS = [
  { label: 'Azul Mirbla',      value: '#046bd2' },
  { label: 'Azul Marino',      value: '#1e293b' },
  { label: 'Verde Industrial',  value: '#1A6835' },
  { label: 'Slate Grafito',     value: '#334155' },
  { label: 'Naranja Técnico',   value: '#C85A00' },
]
const FONT_OPTIONS = [
  { label: 'Sistema (actual)',  value: 'system' },
  { label: 'Inter',             value: 'inter' },
  { label: 'Source Sans',       value: 'source-sans' },
]
const diseno = reactive({
  colorPrimario:     '#046bd2',
  taglinePortada:    'Investigamos, desarrollamos, innovamos.',
  nombreEmpresa:     'Mirbla S.A.',
  urlEmpresa:        'mirbla-sa.com.ar',
  fuenteCuerpo:      'dm-sans',
  mostrarLogo:       true,
  mostrarNotas:      true,
  mostrarGarantia:   true,
})

// ── Tab: Catálogo de ítems ───────────────────────────────────
const TIPOS_ITEM = [
  'Sistema de preparación',
  'Sistema automático',
  'Bomba dosificadora',
  'Sistema dosificación',
  'Agitador',
  'Módulo de control',
  'Otro',
]

const catalogo  = reactive(CATALOGO.map(i => ({ ...i })))
const editingId = shallowRef(null)  // id del ítem en edición o '__new__'
const isNew     = shallowRef(false)
const editForm  = reactive({ id: '', nombre: '', tipo: '', descripcion: '', svgKey: '' })
const confirmDeleteId = shallowRef(null)

function getSvg(svgKey) {
  return svgKey ? (CATALOGO_SVG[svgKey] || SVG_PLACEHOLDER) : SVG_PLACEHOLDER
}

const SVG_KEY_OPTIONS = [
  { label: 'Sin imagen',                  value: '' },
  { label: 'Sistema DPC',                 value: 'dpc' },
  { label: 'Sistema SPP',                 value: 'spp' },
  { label: 'Bomba Émbolo',                value: 'bomba-embolo' },
  { label: 'Sistema SQS',                 value: 'sqs' },
  { label: 'Bomba Diafragma',             value: 'bomba-diafragma' },
  { label: 'Agitador Doble Cono',         value: 'agitador' },
]

function startEdit(item) {
  isNew.value     = false
  editingId.value = item.id
  Object.assign(editForm, item)
}
function startNew() {
  isNew.value     = true
  editingId.value = '__new__'
  Object.assign(editForm, { id: 'cat-' + Date.now(), nombre: '', tipo: TIPOS_ITEM[0], descripcion: '', svgKey: '' })
}
function saveEdit() {
  if (isNew.value) {
    catalogo.push({ ...editForm })
  } else {
    const idx = catalogo.findIndex(i => i.id === editingId.value)
    if (idx !== -1) Object.assign(catalogo[idx], editForm)
  }
  editingId.value = null
}
function cancelEdit() {
  editingId.value = null
}
function confirmDelete(id) {
  confirmDeleteId.value = id
}
function deleteItem(id) {
  const idx = catalogo.findIndex(i => i.id === id)
  if (idx !== -1) catalogo.splice(idx, 1)
  if (editingId.value === id) editingId.value = null
  confirmDeleteId.value = null
}

// Tipo badge color
function tipoColor(tipo) {
  const map = {
    'Sistema de preparación': '#1B6CA8',
    'Sistema automático':     '#1A7A4A',
    'Bomba dosificadora':     '#046bd2',
    'Sistema dosificación':   '#7B2D8B',
    'Agitador':               '#C85A00',
    'Módulo de control':      '#334155',
    'Otro':                   '#6B7385',
  }
  return map[tipo] || '#6B7385'
}
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <!-- Page header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Parametrías</h1>
          <p class="page-subtitle">Configuración global del sistema de cotización</p>
        </div>
      </header>

      <!-- Tab nav -->
      <nav class="tab-nav" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="tab-btn"
          :class="{ 'tab-btn--active': activeTab === tab.id }"
          role="tab"
          :aria-selected="activeTab === tab.id"
          @click="activeTab = tab.id"
        >{{ tab.label }}</button>
      </nav>

      <!-- ══════════════ TAB: GENERAL ══════════════ -->
      <div v-if="activeTab === 'general'" class="tab-content">
        <div class="form-container">

          <section class="section">
            <h2 class="section-title">Formato de Referencia Interna</h2>
            <div class="section-body">
              <div class="field">
                <label class="field-label" for="formato-ref">
                  Plantilla
                  <span class="field-hint">Variables: {CLIENTE}, {N}, {MES}, {AÑO}</span>
                </label>
                <input id="formato-ref" v-model="form.formatoRef" type="text" class="field-input field-input--mono" />
              </div>
              <div class="preview-row">
                <span class="preview-label">Ejemplo generado:</span>
                <code class="preview-value">{{ refEjemplo }}</code>
              </div>
            </div>
          </section>

          <section class="section">
            <h2 class="section-title">Correlativo de PR</h2>
            <div class="section-body">
              <div class="field field--inline">
                <label class="field-label" for="pr-actual">PR N° actual (próxima cotización)</label>
                <input id="pr-actual" v-model="form.prActual" type="number" min="1" class="field-input field-input--narrow" />
              </div>
            </div>
          </section>

          <section class="section">
            <h2 class="section-title">Ciudad de emisión</h2>
            <div class="section-body">
              <div class="field field--inline">
                <label class="field-label" for="ciudad">Ciudad por defecto</label>
                <input id="ciudad" v-model="form.ciudadEmision" type="text" class="field-input field-input--narrow" />
              </div>
            </div>
          </section>

          <section class="section">
            <h2 class="section-title">Datos del pie de página</h2>
            <div class="section-body">
              <div class="field">
                <label class="field-label" for="footer-dir">Dirección</label>
                <input id="footer-dir" v-model="form.footerDireccion" type="text" class="field-input" />
              </div>
              <div class="two-col">
                <div class="field">
                  <label class="field-label" for="footer-tel">Teléfono</label>
                  <input id="footer-tel" v-model="form.footerTelefono" type="tel" class="field-input" />
                </div>
                <div class="field">
                  <label class="field-label" for="footer-email">Email</label>
                  <input id="footer-email" v-model="form.footerEmail" type="email" class="field-input" />
                </div>
              </div>
              <div class="footer-preview">
                <p class="preview-label" style="margin-bottom:8px">Vista previa del pie:</p>
                <div class="footer-preview-content">
                  <span class="footer-brand">{{ diseno.nombreEmpresa }} — ingeniería en dosificación</span>
                  <span>{{ form.footerDireccion }}</span>
                  <span>{{ form.footerTelefono }} · {{ form.footerEmail }}</span>
                </div>
              </div>
            </div>
          </section>

          <div class="form-actions">
            <Transition name="fade">
              <div v-if="saved" class="save-success" role="status">
                <svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" fill="var(--color-success)"/><path d="M6 10l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Cambios guardados
              </div>
            </Transition>
            <button class="btn-save" @click="guardar" :disabled="saving">
              <span v-if="saving"><span class="spinner" />Guardando...</span>
              <span v-else>Guardar cambios</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ══════════════ TAB: DISEÑO ══════════════ -->
      <div v-else-if="activeTab === 'diseno'" class="tab-content">
        <div class="form-container">

          <!-- Color primario -->
          <section class="section">
            <h2 class="section-title">Color de marca</h2>
            <div class="section-body">
              <p class="field-desc">Define el color principal que se aplica en la barra superior, títulos de sección, bullets y el logo del documento PDF.</p>
              <div class="color-options">
                <button
                  v-for="opt in COLOR_OPTIONS"
                  :key="opt.value"
                  class="color-swatch"
                  :class="{ 'color-swatch--active': diseno.colorPrimario === opt.value }"
                  :style="{ '--swatch-color': opt.value }"
                  @click="diseno.colorPrimario = opt.value"
                  :title="opt.label"
                  :aria-pressed="diseno.colorPrimario === opt.value"
                >
                  <span class="swatch-dot"></span>
                  <span class="swatch-label">{{ opt.label }}</span>
                </button>
              </div>
              <!-- Live preview of the PDF top bar -->
              <div class="color-preview">
                <div class="cp-label">Vista previa en documento</div>
                <div class="cp-doc">
                  <div class="cp-topbar" :style="{ background: diseno.colorPrimario }"></div>
                  <div class="cp-header">
                    <div class="cp-logo-name" :style="{ color: '#1e293b' }">Mirbla</div>
                    <div class="cp-date">Haedo, 14 de Septiembre de 2026</div>
                  </div>
                  <div class="cp-hr" :style="{ background: `linear-gradient(90deg, ${diseno.colorPrimario} 0%, #E2E5EB 100%)` }"></div>
                  <div class="cp-body">
                    <div class="cp-section-title" :style="{ borderColor: diseno.colorPrimario, color: diseno.colorPrimario }">CONDICIONES DE OPERACIÓN</div>
                    <div class="cp-bullet" :style="{ color: diseno.colorPrimario }">• Caudal de solución diluida: 1.93 m³/h</div>
                    <div class="cp-item-title" :style="{ color: '#1e293b' }">ITEM 1a – SISTEMA DE PREPARACIÓN DPC</div>
                  </div>
                  <div class="cp-footer">
                    <span>Parque Industrial Morón · info@mirbla.com.ar</span>
                    <span class="cp-footer-brand" :style="{ color: diseno.colorPrimario }">Mirbla</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Portada -->
          <section class="section">
            <h2 class="section-title">Portada</h2>
            <div class="section-body">
              <div class="field">
                <label class="field-label" for="tagline">Tagline principal</label>
                <input id="tagline" v-model="diseno.taglinePortada" type="text" class="field-input" placeholder="Investigamos, desarrollamos, innovamos." />
                <span class="field-hint" style="margin-top:4px">Aparece en tipografía grande en la portada del PDF.</span>
              </div>
              <div class="two-col">
                <div class="field">
                  <label class="field-label" for="nombre-empresa">Nombre de la empresa</label>
                  <input id="nombre-empresa" v-model="diseno.nombreEmpresa" type="text" class="field-input" />
                </div>
                <div class="field">
                  <label class="field-label" for="url-empresa">URL</label>
                  <input id="url-empresa" v-model="diseno.urlEmpresa" type="text" class="field-input" />
                </div>
              </div>
            </div>
          </section>

          <!-- Tipografía -->
          <section class="section">
            <h2 class="section-title">Tipografía del documento</h2>
            <div class="section-body">
              <div class="field">
                <label class="field-label">Fuente del cuerpo</label>
                <div class="radio-group">
                  <label v-for="opt in FONT_OPTIONS" :key="opt.value" class="radio-option" :class="{ 'radio-option--active': diseno.fuenteCuerpo === opt.value }">
                    <input type="radio" :value="opt.value" v-model="diseno.fuenteCuerpo" class="radio-input" />
                    <span class="radio-label">{{ opt.label }}</span>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <!-- Secciones opcionales -->
          <section class="section">
            <h2 class="section-title">Secciones del documento</h2>
            <div class="section-body">
              <p class="field-desc">Definí qué secciones opcionales incluir por defecto al crear una nueva cotización.</p>
              <div class="toggle-list">
                <label class="toggle-row">
                  <div class="toggle-info">
                    <span class="toggle-name">Notas aclaratorias</span>
                    <span class="toggle-desc">Lista numerada de condiciones y aclaraciones al pie del documento</span>
                  </div>
                  <button
                    class="toggle-btn"
                    :class="{ 'toggle-btn--on': diseno.mostrarNotas }"
                    @click="diseno.mostrarNotas = !diseno.mostrarNotas"
                    role="switch"
                    :aria-checked="diseno.mostrarNotas"
                  >
                    <span class="toggle-knob"></span>
                  </button>
                </label>
                <label class="toggle-row">
                  <div class="toggle-info">
                    <span class="toggle-name">Garantía técnica</span>
                    <span class="toggle-desc">Párrafo de garantía estándar al final del documento</span>
                  </div>
                  <button
                    class="toggle-btn"
                    :class="{ 'toggle-btn--on': diseno.mostrarGarantia }"
                    @click="diseno.mostrarGarantia = !diseno.mostrarGarantia"
                    role="switch"
                    :aria-checked="diseno.mostrarGarantia"
                  >
                    <span class="toggle-knob"></span>
                  </button>
                </label>
                <label class="toggle-row">
                  <div class="toggle-info">
                    <span class="toggle-name">Logo en encabezado de cada página</span>
                    <span class="toggle-desc">Muestra el logo de Mirbla en el header de todas las páginas del cuerpo</span>
                  </div>
                  <button
                    class="toggle-btn"
                    :class="{ 'toggle-btn--on': diseno.mostrarLogo }"
                    @click="diseno.mostrarLogo = !diseno.mostrarLogo"
                    role="switch"
                    :aria-checked="diseno.mostrarLogo"
                  >
                    <span class="toggle-knob"></span>
                  </button>
                </label>
              </div>
            </div>
          </section>

          <div class="form-actions">
            <Transition name="fade">
              <div v-if="saved" class="save-success" role="status">
                <svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" fill="var(--color-success)"/><path d="M6 10l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Cambios guardados
              </div>
            </Transition>
            <button class="btn-save" @click="guardar" :disabled="saving">
              <span v-if="saving"><span class="spinner" />Guardando...</span>
              <span v-else>Guardar cambios</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ══════════════ TAB: ITEMS ══════════════ -->
      <div v-else-if="activeTab === 'items'" class="tab-content tab-content--wide">

        <div class="items-header">
          <div>
            <h2 class="items-title">Catálogo de ítems</h2>
            <p class="items-subtitle">{{ catalogo.length }} productos disponibles para agregar a cotizaciones</p>
          </div>
          <button class="btn-new-item" @click="startNew" :disabled="editingId === '__new__'">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Nuevo ítem
          </button>
        </div>

        <!-- New item form (above table) -->
        <Transition name="slide-down">
          <div v-if="editingId === '__new__'" class="edit-panel edit-panel--new">
            <div class="edit-panel-title">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="edit-icon">
                <path d="M10 4v12M4 10h12" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round"/>
              </svg>
              Nuevo ítem
            </div>
            <div class="edit-layout">
              <div class="edit-grid">
                <div class="field edit-grid--full">
                  <label class="field-label">Nombre del producto / sistema</label>
                  <input v-model="editForm.nombre" type="text" class="field-input" placeholder="ej: Sistema DPC - Tanque Inox 2000L" autofocus />
                </div>
                <div class="field">
                  <label class="field-label">Tipo / categoría</label>
                  <select v-model="editForm.tipo" class="field-input field-select">
                    <option v-for="t in TIPOS_ITEM" :key="t" :value="t">{{ t }}</option>
                  </select>
                </div>
                <div class="field">
                  <label class="field-label">Diagrama técnico</label>
                  <select v-model="editForm.svgKey" class="field-input field-select">
                    <option v-for="opt in SVG_KEY_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                  </select>
                </div>
                <div class="field edit-grid--full">
                  <label class="field-label">Descripción técnica</label>
                  <textarea v-model="editForm.descripcion" class="field-input field-textarea" rows="3" placeholder="Descripción detallada del equipo, componentes y características principales..."></textarea>
                </div>
              </div>
              <div class="edit-thumb-preview" v-html="getSvg(editForm.svgKey)" aria-hidden="true"></div>
            </div>
            <div class="edit-actions">
              <button class="btn-cancel" @click="cancelEdit">Cancelar</button>
              <button class="btn-save-item" @click="saveEdit" :disabled="!editForm.nombre.trim()">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.15"/>
                  <path d="M6 10l3 3 5-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Guardar ítem
              </button>
            </div>
          </div>
        </Transition>

        <!-- Items table -->
        <div class="items-table-wrap">
          <table class="items-table">
            <thead>
              <tr>
                <th class="col-thumb"></th>
                <th class="col-name">Nombre</th>
                <th class="col-tipo">Tipo</th>
                <th class="col-desc">Descripción</th>
                <th class="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="item in catalogo" :key="item.id">
                <!-- Normal row -->
                <tr
                  class="item-row"
                  :class="{
                    'item-row--editing': editingId === item.id,
                    'item-row--dimmed': editingId && editingId !== item.id && editingId !== '__new__'
                  }"
                >
                  <td class="col-thumb">
                    <div class="row-thumb" v-html="getSvg(item.svgKey)" aria-hidden="true"></div>
                  </td>
                  <td class="col-name">
                    <span class="item-name">{{ item.nombre }}</span>
                  </td>
                  <td class="col-tipo">
                    <span class="tipo-badge" :style="{ '--badge-color': tipoColor(item.tipo) }">
                      {{ item.tipo }}
                    </span>
                  </td>
                  <td class="col-desc">
                    <span class="item-desc">{{ item.descripcion }}</span>
                  </td>
                  <td class="col-actions">
                    <div class="row-actions">
                      <button
                        class="btn-edit-row"
                        @click="editingId === item.id ? cancelEdit() : startEdit(item)"
                        :class="{ 'btn-edit-row--active': editingId === item.id }"
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M11.5 2.5a1.414 1.414 0 012 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
                        </svg>
                        {{ editingId === item.id ? 'Cancelar' : 'Editar' }}
                      </button>
                      <button
                        class="btn-delete-row"
                        @click="confirmDeleteId === item.id ? deleteItem(item.id) : confirmDelete(item.id)"
                        :class="{ 'btn-delete-row--confirm': confirmDeleteId === item.id }"
                      >
                        <svg v-if="confirmDeleteId !== item.id" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 4h10M6 4V3h4v1M5 4l.5 9h5l.5-9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        {{ confirmDeleteId === item.id ? '¿Confirmar?' : '' }}
                      </button>
                    </div>
                  </td>
                </tr>

                <!-- Inline edit form row -->
                <Transition name="expand">
                  <tr v-if="editingId === item.id" :key="item.id + '-edit'" class="edit-row">
                    <td colspan="5" class="edit-cell">
                      <div class="edit-panel">
                        <div class="edit-panel-title">
                          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="edit-icon">
                            <path d="M14.5 3.5a1.768 1.768 0 012.5 2.5L7 16H4v-3L14.5 3.5z" stroke="var(--color-primary)" stroke-width="1.5" stroke-linejoin="round"/>
                          </svg>
                          Editando: {{ item.nombre }}
                        </div>
                        <div class="edit-layout">
                          <div class="edit-grid">
                            <div class="field edit-grid--full">
                              <label class="field-label">Nombre</label>
                              <input v-model="editForm.nombre" type="text" class="field-input" />
                            </div>
                            <div class="field">
                              <label class="field-label">Tipo</label>
                              <select v-model="editForm.tipo" class="field-input field-select">
                                <option v-for="t in TIPOS_ITEM" :key="t" :value="t">{{ t }}</option>
                              </select>
                            </div>
                            <div class="field">
                              <label class="field-label">Diagrama técnico</label>
                              <select v-model="editForm.svgKey" class="field-input field-select">
                                <option v-for="opt in SVG_KEY_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                              </select>
                            </div>
                            <div class="field edit-grid--full">
                              <label class="field-label">Descripción técnica</label>
                              <textarea v-model="editForm.descripcion" class="field-input field-textarea" rows="3"></textarea>
                            </div>
                          </div>
                          <div class="edit-thumb-preview" v-html="getSvg(editForm.svgKey)" aria-hidden="true"></div>
                        </div>
                        <div class="edit-actions">
                          <button class="btn-cancel" @click="cancelEdit">Cancelar</button>
                          <button class="btn-save-item" @click="saveEdit" :disabled="!editForm.nombre.trim()">
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                              <circle cx="10" cy="10" r="9" fill="currentColor" opacity="0.15"/>
                              <path d="M6 10l3 3 5-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            Guardar cambios
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                </Transition>
              </template>

              <!-- Empty state -->
              <tr v-if="catalogo.length === 0">
                <td colspan="5" class="empty-cell">
                  <div class="empty-state">
                    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                      <rect x="10" y="8" width="28" height="34" rx="3" stroke="var(--color-neutral-300)" stroke-width="1.5"/>
                      <path d="M18 18h12M18 24h8" stroke="var(--color-neutral-300)" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                    <p class="empty-title">No hay ítems en el catálogo</p>
                    <p class="empty-desc">Creá el primer ítem con el botón "Nuevo ítem".</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}
.main-content {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-8);
  display: flex;
  flex-direction: column;
}

/* Page header */
.page-header { margin-bottom: var(--space-5); }
.page-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}
.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: 2px;
}

/* ── Tabs ── */
.tab-nav {
  display: flex;
  gap: 0;
  border-bottom: 2px solid var(--color-neutral-200);
  margin-bottom: var(--space-6);
}
.tab-btn {
  padding: 10px 20px;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-secondary);
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: color var(--transition-fast), border-color var(--transition-fast);
  cursor: pointer;
  background: none;
  border-top: none;
  border-left: none;
  border-right: none;
}
.tab-btn:hover { color: var(--color-text-primary); }
.tab-btn--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
}

.tab-content { flex: 1; }
.tab-content--wide { max-width: 900px; }

/* ── Form (General + Diseño) ── */
.form-container {
  max-width: 660px;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.section {
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.section-title {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-neutral-100);
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text-primary);
}
.section-body {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field--inline { flex-direction: row; align-items: center; justify-content: space-between; gap: var(--space-4); }
.field-label {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}
.field-hint {
  font-size: var(--font-size-xs);
  font-weight: 400;
  color: var(--color-text-disabled);
  text-transform: none;
  letter-spacing: 0;
}
.field-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: 4px;
}
.field-input {
  padding: 9px 12px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  -webkit-appearance: none;
  font-family: inherit;
}
.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}
.field-input--mono { font-family: 'SFMono-Regular', monospace; font-size: var(--font-size-sm); letter-spacing: 0.02em; }
.field-input--narrow { max-width: 160px; }
.field-select { cursor: pointer; }
.field-textarea { resize: vertical; min-height: 72px; line-height: 1.55; }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }

.preview-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--color-neutral-100);
  border-radius: var(--radius-md);
}
.preview-label { font-size: var(--font-size-sm); color: var(--color-text-secondary); font-weight: 500; }
.preview-value { font-family: 'SFMono-Regular', monospace; font-size: var(--font-size-md); font-weight: 700; color: var(--color-primary); letter-spacing: 0.03em; }

.footer-preview { background: var(--color-neutral-50); border: 1px dashed var(--color-neutral-300); border-radius: var(--radius-md); padding: var(--space-4); }
.footer-preview-content { display: flex; flex-direction: column; gap: 3px; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.footer-brand { font-weight: 700; color: var(--color-navy); }

/* Form actions */
.form-actions { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-4); }
.save-success { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-success); }
.save-success svg { width: 20px; height: 20px; }
.btn-save {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 10px 24px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
}
.btn-save:hover:not(:disabled) { background: var(--color-primary-hover); transform: translateY(-1px); }
.btn-save:disabled { opacity: 0.7; cursor: not-allowed; }

/* ── Diseño tab: colors ── */
.color-options { display: flex; gap: var(--space-3); flex-wrap: wrap; }
.color-swatch {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 8px 10px;
  border: 2px solid var(--color-neutral-200);
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  background: var(--color-surface);
}
.color-swatch:hover { border-color: var(--color-neutral-400); }
.color-swatch--active { border-color: var(--swatch-color); box-shadow: 0 0 0 3px color-mix(in srgb, var(--swatch-color) 20%, transparent); }
.swatch-dot { width: 16px; height: 16px; border-radius: 50%; background: var(--swatch-color); flex-shrink: 0; }
.swatch-label { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-primary); }

/* Color live preview */
.color-preview { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); overflow: hidden; }
.cp-label { padding: 8px 12px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.cp-doc { background: #fff; font-family: sans-serif; }
.cp-topbar { height: 4px; }
.cp-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px 8px; }
.cp-logo-name { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; }
.cp-date { font-size: 9px; color: #6B7385; }
.cp-hr { height: 1px; margin: 0 16px 10px; }
.cp-body { padding: 0 16px 12px; display: flex; flex-direction: column; gap: 6px; }
.cp-section-title { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; border-bottom-width: 1px; border-bottom-style: solid; padding-bottom: 2px; display: inline-block; }
.cp-bullet { font-size: 9.5px; color: #353D50; }
.cp-item-title { font-size: 9.5px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.01em; margin-top: 4px; }
.cp-footer { display: flex; justify-content: space-between; align-items: center; padding: 8px 16px; border-top: 1px solid #E2E5EB; background: #F7F8FA; font-size: 8px; color: #9AA1B0; }
.cp-footer-brand { font-size: 10px; font-weight: 800; }

/* Radio group (font) */
.radio-group { display: flex; gap: var(--space-3); flex-wrap: wrap; }
.radio-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border: 2px solid var(--color-neutral-200);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: border-color var(--transition-fast);
}
.radio-option--active { border-color: var(--color-primary); background: var(--color-primary-light); }
.radio-input { accent-color: var(--color-primary); }
.radio-label { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-primary); }

/* Toggle list */
.toggle-list { display: flex; flex-direction: column; gap: 0; }
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--color-neutral-100);
  cursor: default;
}
.toggle-row:last-child { border-bottom: none; }
.toggle-info { display: flex; flex-direction: column; gap: 2px; }
.toggle-name { font-size: var(--font-size-base); font-weight: 600; color: var(--color-text-primary); }
.toggle-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.toggle-btn {
  width: 44px;
  height: 24px;
  border-radius: 999px;
  background: var(--color-neutral-300);
  border: none;
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
  transition: background var(--transition-fast);
}
.toggle-btn--on { background: var(--color-primary); }
.toggle-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
  transition: transform var(--transition-fast);
}
.toggle-btn--on .toggle-knob { transform: translateX(20px); }

/* ── Items tab ── */
.items-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: var(--space-5);
}
.items-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.items-subtitle { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }
.btn-new-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 10px 18px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
}
.btn-new-item:hover:not(:disabled) { background: var(--color-primary-hover); transform: translateY(-1px); }
.btn-new-item:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-new-item svg { width: 16px; height: 16px; }

/* Edit panel (new item + inline edit) */
.edit-panel {
  background: linear-gradient(135deg, #F0F5FA 0%, #F5F8FF 100%);
  border: 1.5px solid var(--color-primary-border);
  border-radius: var(--radius-md);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
.edit-panel--new { margin-bottom: var(--space-4); }
.edit-cell { padding: 0; background: var(--color-neutral-50); }
.edit-cell .edit-panel { border-radius: 0; margin: 0; border-left: none; border-right: none; border-bottom: none; border-top: 1.5px solid var(--color-primary-border); background: #F0F5FA; }
.edit-panel-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-primary);
}
.edit-icon { width: 16px; height: 16px; flex-shrink: 0; }

.edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
.edit-grid--full { grid-column: 1 / -1; }

.edit-actions { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3); }
.btn-cancel {
  padding: 8px 16px;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-secondary);
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.btn-cancel:hover { background: var(--color-neutral-100); border-color: var(--color-neutral-400); }
.btn-save-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 8px 18px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast);
}
.btn-save-item:hover:not(:disabled) { background: var(--color-primary-hover); }
.btn-save-item:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-save-item svg { width: 16px; height: 16px; }

/* Table */
.items-table-wrap {
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.items-table { width: 100%; border-collapse: collapse; }
.items-table thead tr { background: var(--color-neutral-50); border-bottom: 2px solid var(--color-neutral-200); }
.items-table th {
  padding: 10px 16px;
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
  text-align: left;
}
.col-thumb  { width: 72px; padding: 8px 6px 8px 12px !important; }
.col-name   { width: 24%; }
.col-tipo   { width: 18%; }
.col-desc   { width: 34%; }
.col-actions { width: 16%; }

.row-thumb {
  width: 64px;
  height: 42px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--color-neutral-50);
  border: 1px solid var(--color-neutral-200);
}
.row-thumb :deep(svg) { width: 100%; height: 100%; display: block; }

/* Edit layout with preview side by side */
.edit-layout { display: grid; grid-template-columns: 1fr 200px; gap: var(--space-4); align-items: start; }
.edit-thumb-preview {
  width: 200px;
  height: 130px;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-neutral-50);
  border: 1px solid var(--color-neutral-200);
  flex-shrink: 0;
}
.edit-thumb-preview :deep(svg) { width: 100%; height: 100%; display: block; }

.item-row td {
  padding: 12px 16px;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-neutral-100);
  vertical-align: top;
  transition: background var(--transition-fast), opacity var(--transition-fast);
}
.item-row:hover td { background: var(--color-neutral-50); }
.item-row--editing td { background: #F0F5FA; }
.item-row--dimmed td { opacity: 0.4; }

.item-name { font-weight: 600; font-size: var(--font-size-sm); line-height: 1.4; }
.item-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tipo-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  background: color-mix(in srgb, var(--badge-color) 12%, transparent);
  color: var(--badge-color);
  border: 1px solid color-mix(in srgb, var(--badge-color) 25%, transparent);
}

.row-actions { display: flex; align-items: center; gap: var(--space-2); }
.btn-edit-row {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-secondary);
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition: all var(--transition-fast);
  cursor: pointer;
}
.btn-edit-row svg { width: 13px; height: 13px; }
.btn-edit-row:hover { color: var(--color-primary); border-color: var(--color-primary); background: var(--color-primary-light); }
.btn-edit-row--active { color: var(--color-text-secondary); border-color: var(--color-neutral-300); background: var(--color-neutral-100); }

.btn-delete-row {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-neutral-400);
  border: 1.5px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  transition: all var(--transition-fast);
  cursor: pointer;
  min-width: 32px;
  justify-content: center;
}
.btn-delete-row svg { width: 13px; height: 13px; }
.btn-delete-row:hover { color: var(--color-error); border-color: var(--color-error); background: var(--color-primary-light); }
.btn-delete-row--confirm { color: var(--color-error); border-color: var(--color-error); background: var(--color-primary-light); font-size: 10px; animation: pulse 0.6s ease; }

@keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }

/* Empty */
.empty-cell { padding: var(--space-12) !important; text-align: center; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); }
.empty-state svg { width: 48px; height: 48px; }
.empty-title { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.empty-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); }

/* Shared */
.spinner {
  display: inline-block;
  width: 14px; height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  vertical-align: middle;
  margin-right: 4px;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Transitions */
.fade-enter-active, .fade-leave-active { transition: opacity var(--transition-base); }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.slide-down-enter-active { transition: all 0.25s cubic-bezier(0.22,1,0.36,1); }
.slide-down-leave-active { transition: all 0.18s ease-in; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-8px); }

.expand-enter-active { transition: all 0.22s cubic-bezier(0.22,1,0.36,1); }
.expand-leave-active { transition: all 0.16s ease-in; }
.expand-enter-from, .expand-leave-to { opacity: 0; }
</style>
