<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import {
  apiGetCotizacionComercial,
  apiGuardarCondicionesComerciales,
  apiGuardarPrecios,
  apiMarcarListaParaGenerar,
  apiDevolverATecnico,
  apiGenerarPdfComercial,
} from '@/api/comercial'
import { apiGenerarPdfTecnico } from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import type { CotizacionDetalle, CondicionesComerciales, PrecioItem } from '@/types'

const router = useRouter()
const route = useRoute()
const id = Number(route.params.id)

const loading = ref(true)
const error = ref('')
const saving = ref(false)
const cot = ref<CotizacionDetalle | null>(null)
const pdfLoading = ref<'tecnico' | 'comercial' | null>(null)

// Condiciones comerciales
const condiciones = ref<CondicionesComerciales>({
  moneda: 'USD',
  ivaPct: 21,
  formaPago: '',
  plazoEntregaDias: 60,
  lugarEntrega: '',
  validezDias: 30,
  condicionesGenerales: '',
  leyendaOC: '',
  notaComercial: '',
})

// Precios por ítem
interface PrecioLocal {
  itemId: number
  precioUnitario: number | null
  incluirEnTotal: boolean
  _dirty: boolean
}
const precios = ref<PrecioLocal[]>([])

// Totales
const subtotal = computed(() =>
  precios.value.reduce((acc, p) => {
    if (!p.incluirEnTotal || p.precioUnitario === null) return acc
    const item = cot.value?.items.find((i) => i.id === p.itemId)
    return acc + (p.precioUnitario ?? 0) * (item?.cantidad ?? 1)
  }, 0)
)
const iva = computed(() => subtotal.value * (condiciones.value.ivaPct / 100))
const total = computed(() => subtotal.value + iva.value)

function fmt(n: number) {
  return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

// Devolver modal
const mostrarModalDevolver = ref(false)
const motivoDevolucion = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiGetCotizacionComercial(id)
    cot.value = data
    if (data.comercial) {
      Object.assign(condiciones.value, data.comercial)
    }
    precios.value = data.items.map((item) => ({
      itemId: item.id,
      precioUnitario: item.precioUnitario ?? null,
      incluirEnTotal: item.incluidoEnTotal ?? true,
      _dirty: false,
    }))
  } catch {
    error.value = 'No se pudo cargar la cotización.'
  } finally {
    loading.value = false
  }
}

// Auto-save con debounce
let saveTimer: ReturnType<typeof setTimeout> | null = null
function scheduleAutoSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(autoSave, 2000)
}

async function autoSave() {
  saving.value = true
  try {
    await apiGuardarCondicionesComerciales(id, condiciones.value)
    const dirtyPrecios = precios.value.filter((p) => p._dirty)
    if (dirtyPrecios.length) {
      await apiGuardarPrecios(id, dirtyPrecios.map(({ itemId, precioUnitario, incluirEnTotal }) => ({
        itemId, precioUnitario, incluirEnTotal
      })))
      dirtyPrecios.forEach((p) => { p._dirty = false })
    }
  } finally {
    saving.value = false
  }
}

watch(condiciones, scheduleAutoSave, { deep: true })

function onPrecioChange(p: PrecioLocal) {
  p._dirty = true
  scheduleAutoSave()
}

async function marcarLista() {
  try {
    await apiGuardarCondicionesComerciales(id, condiciones.value)
    await apiGuardarPrecios(id, precios.value.map(({ itemId, precioUnitario, incluirEnTotal }) => ({
      itemId, precioUnitario, incluirEnTotal
    })))
    await apiMarcarListaParaGenerar(id)
    const { data } = await apiGetCotizacionComercial(id)
    cot.value = data
  } catch (e: unknown) {
    const msg = (e as { response?: { data?: { mensaje?: string; itemsSinPrecio?: string[] } } })?.response?.data
    if (msg?.itemsSinPrecio) {
      alert(`Faltan precios en: ${msg.itemsSinPrecio.join(', ')}`)
    } else {
      alert('No se pudo marcar como lista.')
    }
  }
}

async function confirmarDevolucion() {
  if (!motivoDevolucion.value.trim()) return
  try {
    await apiDevolverATecnico(id, motivoDevolucion.value)
    mostrarModalDevolver.value = false
    motivoDevolucion.value = ''
    router.push('/cotizaciones')
  } catch {
    alert('No se pudo devolver.')
  }
}

async function descargarPdf(tipo: 'tecnico' | 'comercial') {
  pdfLoading.value = tipo
  try {
    const { data } = tipo === 'tecnico'
      ? await apiGenerarPdfTecnico(id)
      : await apiGenerarPdfComercial(id)
    window.open(data.url, '_blank')
    if (tipo === 'comercial') {
      const { data: updated } = await apiGetCotizacionComercial(id)
      cot.value = updated
    }
  } catch {
    alert(`No se pudo generar el PDF ${tipo}.`)
  } finally {
    pdfLoading.value = null
  }
}

const puedeMarcarLista = computed(() =>
  cot.value?.estado === 'en_proceso_comercial' || cot.value?.estado === 'en_revision'
)
const puedeGenerarComercial = computed(() =>
  cot.value?.estado === 'lista_para_generar' || cot.value?.estado === 'generada'
)
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <div v-if="loading" class="state-msg">Cargando...</div>
      <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>

      <template v-else-if="cot">
        <!-- Header -->
        <header class="page-header">
          <div class="page-header-left">
            <button class="btn-back" @click="router.push('/cotizaciones')">
              <svg viewBox="0 0 20 20" fill="none"><path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Volver
            </button>
            <code class="page-title-code">{{ cot.referenciaInterna }}</code>
            <StatusBadge :estado="cot.estado" />
            <span v-if="saving" class="saving-label">Guardando...</span>
          </div>
          <div class="header-actions">
            <button class="btn btn--ghost" :disabled="pdfLoading === 'tecnico'" @click="descargarPdf('tecnico')">
              {{ pdfLoading === 'tecnico' ? '...' : 'PDF Técnico' }}
            </button>
            <button v-if="puedeGenerarComercial" class="btn btn--primary" :disabled="pdfLoading === 'comercial'" @click="descargarPdf('comercial')">
              {{ pdfLoading === 'comercial' ? '...' : 'PDF Comercial' }}
            </button>
            <button class="btn btn--ghost btn--warn" @click="mostrarModalDevolver = true">
              Devolver a Técnico
            </button>
            <button v-if="puedeMarcarLista" class="btn btn--accent" @click="marcarLista">
              Marcar lista para generar
            </button>
          </div>
        </header>

        <div class="comercial-body">
          <!-- COLUMNA IZQUIERDA: Técnica (read-only) -->
          <div class="col col--tecnica">
            <h2 class="col-title">Oferta Técnica</h2>

            <div class="info-block">
              <div class="info-row"><span class="info-label">Cliente</span><span>{{ cot.cliente }}</span></div>
              <div class="info-row" v-if="cot.clienteFinal"><span class="info-label">Cliente final</span><span>{{ cot.clienteFinal }}</span></div>
              <div class="info-row" v-if="cot.nombreProyecto"><span class="info-label">Proyecto</span><span>{{ cot.nombreProyecto }}</span></div>
              <div class="info-row" v-if="cot.prNumero"><span class="info-label">N° P.R.</span><span>{{ cot.prNumero }}</span></div>
              <div class="info-row"><span class="info-label">Fecha</span><span>{{ formatFecha(cot.fecha) }}</span></div>
            </div>

            <div class="item-list">
              <div v-for="item in cot.items" :key="item.id" class="item-row">
                <span class="item-num">{{ item.numeroDisplay }}</span>
                <div class="item-info">
                  <span class="item-titulo">{{ item.titulo }}</span>
                  <span v-if="item.descripcionBreve" class="item-desc">{{ item.descripcionBreve }}</span>
                </div>
                <span class="item-cant">× {{ item.cantidad }}</span>
              </div>
            </div>

            <div v-if="cot.notas?.length" class="notas-block">
              <h3 class="subsection-title">Notas aclaratorias</h3>
              <ul class="notas-list">
                <li v-for="nota in cot.notas" :key="nota.id">{{ nota.texto }}</li>
              </ul>
            </div>

            <button class="btn btn--ghost mt-auto" :disabled="pdfLoading === 'tecnico'" @click="descargarPdf('tecnico')">
              Descargar PDF Técnico
            </button>
          </div>

          <!-- COLUMNA DERECHA: Comercial (editable) -->
          <div class="col col--comercial">
            <h2 class="col-title">Oferta Comercial</h2>

            <!-- Condiciones -->
            <div class="form-grid">
              <label class="field">
                <span class="field-label">Moneda</span>
                <select v-model="condiciones.moneda" class="field-input">
                  <option value="USD">USD</option>
                  <option value="ARS">ARS</option>
                  <option value="EUR">EUR</option>
                </select>
              </label>
              <label class="field">
                <span class="field-label">IVA %</span>
                <input v-model.number="condiciones.ivaPct" type="number" min="0" max="100" class="field-input" />
              </label>
              <label class="field field--wide">
                <span class="field-label">Forma de pago</span>
                <input v-model="condiciones.formaPago" type="text" class="field-input" placeholder="Ej: 50% adelanto, 50% contra entrega" />
              </label>
              <label class="field">
                <span class="field-label">Plazo entrega (días)</span>
                <input v-model.number="condiciones.plazoEntregaDias" type="number" min="0" class="field-input" />
              </label>
              <label class="field">
                <span class="field-label">Validez oferta (días)</span>
                <input v-model.number="condiciones.validezDias" type="number" min="1" class="field-input" />
              </label>
              <label class="field field--wide">
                <span class="field-label">Lugar de entrega</span>
                <input v-model="condiciones.lugarEntrega" type="text" class="field-input" />
              </label>
              <label class="field field--full">
                <span class="field-label">Condiciones generales</span>
                <textarea v-model="condiciones.condicionesGenerales" class="field-input field-textarea" rows="3"></textarea>
              </label>
              <label class="field field--full">
                <span class="field-label">Leyenda de orden de compra</span>
                <input v-model="condiciones.leyendaOC" type="text" class="field-input" />
              </label>
              <label class="field field--full">
                <span class="field-label">Nota comercial</span>
                <textarea v-model="condiciones.notaComercial" class="field-input field-textarea" rows="2"></textarea>
              </label>
            </div>

            <!-- Tabla de precios -->
            <div class="precios-section">
              <h3 class="subsection-title">Precios por ítem</h3>
              <table class="precios-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>Descripción</th>
                    <th>Cant.</th>
                    <th>Precio unit. ({{ condiciones.moneda }})</th>
                    <th>Incluir</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in precios" :key="p.itemId">
                    <td>
                      <code class="item-num-sm">{{ cot.items.find((i) => i.id === p.itemId)?.numeroDisplay }}</code>
                    </td>
                    <td class="td-desc">{{ cot.items.find((i) => i.id === p.itemId)?.titulo }}</td>
                    <td class="td-num">{{ cot.items.find((i) => i.id === p.itemId)?.cantidad }}</td>
                    <td>
                      <input
                        v-model.number="p.precioUnitario"
                        type="number"
                        min="0"
                        class="precio-input"
                        placeholder="0.00"
                        @input="onPrecioChange(p)"
                      />
                    </td>
                    <td class="td-num">
                      <input type="checkbox" v-model="p.incluirEnTotal" @change="onPrecioChange(p)" />
                    </td>
                    <td class="td-num td-subtotal">
                      <span v-if="p.precioUnitario !== null && p.incluirEnTotal">
                        {{ fmt((p.precioUnitario ?? 0) * (cot.items.find((i) => i.id === p.itemId)?.cantidad ?? 1)) }}
                      </span>
                      <span v-else class="td-na">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <!-- Totales -->
              <div class="totales">
                <div class="total-row"><span>Subtotal (sin IVA)</span><strong>{{ condiciones.moneda }} {{ fmt(subtotal) }}</strong></div>
                <div class="total-row"><span>IVA {{ condiciones.ivaPct }}%</span><strong>{{ condiciones.moneda }} {{ fmt(iva) }}</strong></div>
                <div class="total-row total-row--final"><span>TOTAL</span><strong>{{ condiciones.moneda }} {{ fmt(total) }}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </main>
  </div>

  <!-- Modal devolver -->
  <Teleport to="body">
    <div v-if="mostrarModalDevolver" class="modal-overlay" @click.self="mostrarModalDevolver = false">
      <div class="modal">
        <h3 class="modal-title">Devolver a Técnico</h3>
        <p class="modal-desc">El técnico verá este motivo al retomar la cotización.</p>
        <textarea
          v-model="motivoDevolucion"
          class="field-input field-textarea"
          rows="4"
          placeholder="Describe el motivo de la devolución..."
        ></textarea>
        <div class="modal-actions">
          <button class="btn btn--ghost" @click="mostrarModalDevolver = false">Cancelar</button>
          <button class="btn btn--accent" :disabled="!motivoDevolucion.trim()" @click="confirmarDevolucion">
            Confirmar devolución
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-4) var(--space-8);
  background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200);
  flex-shrink: 0; gap: var(--space-4);
}
.page-header-left { display: flex; align-items: center; gap: var(--space-3); }
.header-actions { display: flex; gap: var(--space-2); }
.btn-back {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 7px 14px; background: var(--color-neutral-100);
  color: var(--color-text-secondary); font-size: var(--font-size-sm); font-weight: 600;
  border-radius: var(--radius-md); border: 1.5px solid var(--color-neutral-200);
}
.btn-back svg { width: 16px; height: 16px; }
.page-title-code { font-family: var(--font-mono); font-size: var(--font-size-base); font-weight: 700; color: var(--color-primary); }
.saving-label { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.btn--warn { color: var(--color-error); border-color: var(--color-error); }
.btn--warn:hover { background: var(--color-error-light); }
.comercial-body {
  flex: 1; min-height: 0; display: flex; gap: 0; overflow: hidden;
}
.col {
  flex: 1; min-width: 0; overflow-y: auto; padding: var(--space-6);
  display: flex; flex-direction: column; gap: var(--space-5);
}
.col--tecnica { border-right: 1px solid var(--color-neutral-200); background: var(--color-neutral-50); }
.col--comercial { background: var(--color-surface); }
.col-title { font-size: var(--font-size-base); font-weight: 700; color: var(--color-primary); margin-bottom: var(--space-2); border-bottom: 2px solid var(--color-accent); padding-bottom: var(--space-2); }
.subsection-title { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); margin-bottom: var(--space-3); }
.info-block { display: flex; flex-direction: column; gap: 8px; }
.info-row { display: flex; gap: var(--space-2); font-size: var(--font-size-sm); }
.info-label { color: var(--color-text-disabled); min-width: 90px; flex-shrink: 0; }
.item-list { display: flex; flex-direction: column; gap: var(--space-2); }
.item-row { display: flex; align-items: flex-start; gap: var(--space-3); padding: var(--space-3); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); }
.item-num { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); padding: 2px 8px; border-radius: var(--radius-sm); flex-shrink: 0; }
.item-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.item-titulo { font-size: var(--font-size-sm); font-weight: 700; text-transform: uppercase; }
.item-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-cant { font-size: var(--font-size-xs); color: var(--color-text-disabled); flex-shrink: 0; }
.notas-block { }
.notas-list { margin-top: var(--space-2); padding-left: var(--space-5); display: flex; flex-direction: column; gap: 4px; }
.notas-list li { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.mt-auto { margin-top: auto; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field--wide { grid-column: span 2; }
.field--full { grid-column: 1 / -1; }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.field-textarea { resize: vertical; min-height: 60px; }
.precios-section { }
.precios-table { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.precios-table th { text-align: left; padding: 8px 10px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.precios-table td { padding: 8px 10px; border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.td-num { text-align: center; }
.td-desc { max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.td-subtotal { font-weight: 700; color: var(--color-primary); }
.td-na { color: var(--color-text-disabled); }
.item-num-sm { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.precio-input { width: 110px; padding: 5px 8px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); font-size: var(--font-size-sm); font-family: var(--font-mono); text-align: right; }
.precio-input:focus { outline: none; border-color: var(--color-primary); }
.totales { margin-top: var(--space-4); border-top: 2px solid var(--color-neutral-200); padding-top: var(--space-3); display: flex; flex-direction: column; gap: var(--space-2); align-items: flex-end; }
.total-row { display: flex; gap: var(--space-8); font-size: var(--font-size-sm); }
.total-row span { color: var(--color-text-secondary); min-width: 160px; text-align: right; }
.total-row strong { font-family: var(--font-mono); min-width: 140px; text-align: right; }
.total-row--final { padding-top: var(--space-2); border-top: 1px solid var(--color-neutral-200); }
.total-row--final span { font-weight: 700; color: var(--color-text-primary); font-size: var(--font-size-base); }
.total-row--final strong { font-size: var(--font-size-lg); color: var(--color-primary); }
/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(22,27,38,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal { background: var(--color-surface); border-radius: var(--radius-xl); padding: var(--space-8); width: 480px; display: flex; flex-direction: column; gap: var(--space-4); box-shadow: var(--shadow-xl); }
.modal-title { font-size: var(--font-size-lg); font-weight: 700; color: var(--color-text-primary); }
.modal-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: calc(-1 * var(--space-2)); }
.modal-actions { display: flex; justify-content: flex-end; gap: var(--space-3); }
</style>
