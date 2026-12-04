<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { apiListarCotizaciones, apiDuplicarCotizacion } from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import type { CotizacionResumen, EstadoCotizacion } from '@/types'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(true)
const error = ref('')
const cotizaciones = ref<CotizacionResumen[]>([])
const filtroEstado = ref<EstadoCotizacion | ''>('')
const busqueda = ref('')
const page = ref(0)
const totalPages = ref(1)
const duplicando = ref<number | null>(null)

const esTecnico = computed(() => authStore.esTecnico)
const esComercial = computed(() => authStore.esComercial)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const params: Record<string, unknown> = { page: page.value, size: 20 }
    if (filtroEstado.value) params.estado = filtroEstado.value
    if (busqueda.value.trim()) params.q = busqueda.value.trim()
    const { data } = await apiListarCotizaciones(params)
    cotizaciones.value = data.content
    totalPages.value = data.totalPages
  } catch {
    error.value = 'No se pudo cargar la lista.'
  } finally {
    loading.value = false
  }
}

let busquedaTimer: ReturnType<typeof setTimeout> | null = null
function debouncedBuscar() {
  if (busquedaTimer) clearTimeout(busquedaTimer)
  busquedaTimer = setTimeout(() => { page.value = 0; cargar() }, 400)
}

onMounted(cargar)
watch(filtroEstado, () => { page.value = 0; cargar() })

function irADetalle(id: number) {
  router.push(`/cotizaciones/${id}`)
}

function irAComercial(id: number) {
  router.push(`/comercial/${id}`)
}

async function duplicar(id: number) {
  duplicando.value = id
  try {
    const { data } = await apiDuplicarCotizacion(id)
    router.push(`/cotizaciones/${data.id}`)
  } catch {
    alert('No se pudo duplicar la cotización.')
  } finally {
    duplicando.value = null
  }
}

const ESTADOS: Array<{ value: EstadoCotizacion | ''; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'borrador_tecnico', label: 'Borrador técnico' },
  { value: 'pendiente_precio', label: 'Pendiente precio' },
  { value: 'en_proceso_comercial', label: 'En proceso comercial' },
  { value: 'en_revision', label: 'En revisión' },
  { value: 'lista_para_generar', label: 'Lista para generar' },
  { value: 'generada', label: 'Generada' },
]
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <header class="page-header">
        <div class="page-header-left">
          <h1 class="page-title">Cotizaciones</h1>
        </div>
        <div class="page-header-right">
          <input
            v-model="busqueda"
            type="search"
            class="field-input busqueda-input"
            placeholder="Buscar por ref., cliente o proyecto..."
            @input="debouncedBuscar"
          />
          <select v-model="filtroEstado" class="field-input filter-select">
            <option v-for="e in ESTADOS" :key="e.value" :value="e.value">{{ e.label }}</option>
          </select>
          <button v-if="esTecnico" class="btn btn--accent" @click="router.push('/cotizaciones/nueva')">
            + Nueva cotización
          </button>
        </div>
      </header>

      <div class="table-container">
        <div v-if="loading" class="state-msg">Cargando...</div>
        <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
        <table v-else-if="cotizaciones.length" class="cot-table">
          <thead>
            <tr>
              <th>Ref. Interna</th>
              <th>Cliente</th>
              <th>Proyecto</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in cotizaciones" :key="c.id" class="table-row" @click="irADetalle(c.id)">
              <td><code class="ref-code">{{ c.referenciaInterna }}</code></td>
              <td>{{ c.cliente }}</td>
              <td>{{ c.nombreProyecto ?? '—' }}</td>
              <td><StatusBadge :estado="c.estado" /></td>
              <td>{{ formatFecha(c.fecha) }}</td>
              <td class="actions-cell" @click.stop>
                <button class="btn-action" @click="irADetalle(c.id)" title="Ver detalle">
                  <svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M2 10C4 5.5 7.5 3 10 3s6 2.5 8 7c-2 4.5-5.5 7-8 7s-6-2.5-8-7z" stroke="currentColor" stroke-width="1.5"/></svg>
                </button>
                <button
                  v-if="esTecnico"
                  class="btn-action"
                  :disabled="duplicando === c.id"
                  @click="duplicar(c.id)"
                  title="Duplicar cotización"
                >
                  <svg viewBox="0 0 20 20" fill="none"><rect x="7" y="7" width="9" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M13 7V5a1 1 0 00-1-1H4a1 1 0 00-1 1v9a1 1 0 001 1h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                </button>
                <button
                  v-if="esComercial && ['pendiente_precio','en_proceso_comercial','en_revision','lista_para_generar','generada'].includes(c.estado)"
                  class="btn-action btn-action--accent"
                  @click="irAComercial(c.id)"
                  title="Vista comercial"
                >
                  <svg viewBox="0 0 20 20" fill="none"><rect x="3" y="4" width="14" height="12" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 8h6M7 11h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="state-msg">No hay cotizaciones.</div>

        <div v-if="totalPages > 1" class="pagination">
          <button class="btn btn--ghost" :disabled="page === 0" @click="page--; cargar()">‹ Anterior</button>
          <span class="pagination-info">Página {{ page + 1 }} de {{ totalPages }}</span>
          <button class="btn btn--ghost" :disabled="page >= totalPages - 1" @click="page++; cargar()">Siguiente ›</button>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-neutral-200);
  flex-shrink: 0;
}
.page-header-right { display: flex; gap: var(--space-3); align-items: center; }
.page-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.filter-select { font-size: var(--font-size-sm); padding: 7px 10px; min-width: 180px; }
.busqueda-input { font-size: var(--font-size-sm); padding: 7px 10px; min-width: 240px; }
.table-container { flex: 1; overflow-y: auto; padding: var(--space-6) var(--space-8); }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.cot-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.cot-table th {
  text-align: left; padding: 10px 16px;
  font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.06em; color: var(--color-text-disabled);
  background: var(--color-neutral-50);
  border-bottom: 1px solid var(--color-neutral-200);
}
.cot-table td { padding: 12px 16px; font-size: var(--font-size-sm); color: var(--color-text-primary); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.table-row { cursor: pointer; transition: background 0.1s; }
.table-row:hover td { background: var(--color-neutral-50); }
.ref-code { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.actions-cell { display: flex; gap: var(--space-1); align-items: center; }
.btn-action {
  width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-md); border: 1px solid var(--color-neutral-200);
  background: transparent; color: var(--color-text-secondary);
  transition: background 0.1s, color 0.1s;
}
.btn-action:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.btn-action--accent:hover { background: var(--color-accent-light); color: var(--color-accent); border-color: var(--color-accent); }
.btn-action svg { width: 15px; height: 15px; }
.pagination { display: flex; align-items: center; justify-content: center; gap: var(--space-4); padding: var(--space-5) 0; }
.pagination-info { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
</style>
