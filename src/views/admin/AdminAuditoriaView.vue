<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiGetAuditoria } from '@/api/admin'
import type { AuditoriaEntry } from '@/types'

const entries = ref<AuditoriaEntry[]>([])
const loading = ref(true)
const error = ref('')
const page = ref(0)
const totalPages = ref(1)
const filtroDesde = ref('')
const filtroHasta = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const params: Record<string, unknown> = { page: page.value, size: 50 }
    if (filtroDesde.value) params.desde = filtroDesde.value
    if (filtroHasta.value) params.hasta = filtroHasta.value
    const { data } = await apiGetAuditoria(params)
    entries.value = data.content
    totalPages.value = data.totalPages
  } catch {
    error.value = 'No se pudo cargar la auditoría.'
  } finally {
    loading.value = false
  }
}

function formatTs(ts: string) {
  return new Date(ts).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}
</script>

<template>
  <div class="admin-section">
    <div class="section-header">
      <h1 class="section-title">Auditoría</h1>
      <div class="filters">
        <label class="filter-field">
          <span class="field-label">Desde</span>
          <input v-model="filtroDesde" type="date" class="field-input field-input--sm" />
        </label>
        <label class="filter-field">
          <span class="field-label">Hasta</span>
          <input v-model="filtroHasta" type="date" class="field-input field-input--sm" />
        </label>
        <button class="btn btn--ghost btn--sm" @click="page = 0; cargar()">Filtrar</button>
      </div>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
    <table v-else class="data-table">
      <thead>
        <tr><th>Fecha / Hora</th><th>Usuario</th><th>Acción</th><th>Ref. Cotización</th></tr>
      </thead>
      <tbody>
        <tr v-for="e in entries" :key="e.id">
          <td><code class="ts-code">{{ formatTs(e.timestamp) }}</code></td>
          <td>{{ e.usuario }}</td>
          <td><span class="accion-text">{{ e.accion }}</span></td>
          <td>
            <code v-if="e.cotizacionRef" class="ref-code">{{ e.cotizacionRef }}</code>
            <span v-else class="td-na">—</span>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="entries.length === 0 && !loading" class="state-msg">Sin registros.</div>

    <div v-if="totalPages > 1" class="pagination">
      <button class="btn btn--ghost btn--sm" :disabled="page === 0" @click="page--; cargar()">‹ Anterior</button>
      <span class="pagination-info">Página {{ page + 1 }} de {{ totalPages }}</span>
      <button class="btn btn--ghost btn--sm" :disabled="page >= totalPages - 1" @click="page++; cargar()">Siguiente ›</button>
    </div>
  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); }
.section-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: var(--space-6); gap: var(--space-4); flex-wrap: wrap; }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.filters { display: flex; gap: var(--space-3); align-items: flex-end; }
.filter-field { display: flex; flex-direction: column; gap: var(--space-1); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.field-input--sm { padding: 5px 8px; font-size: var(--font-size-sm); }
.btn--sm { padding: 5px 12px; font-size: var(--font-size-sm); }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.data-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.data-table th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.data-table td { padding: 10px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.ts-code { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.accion-text { font-size: var(--font-size-xs); }
.ref-code { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.td-na { color: var(--color-text-disabled); }
.pagination { display: flex; align-items: center; justify-content: center; gap: var(--space-4); padding: var(--space-5) 0; }
.pagination-info { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
</style>
