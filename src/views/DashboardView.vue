<script setup>
import { shallowRef, computed } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { COTIZACIONES } from '@/data/cotizaciones.js'

const router = useRouter()

const search = shallowRef('')
const filterEstado = shallowRef('Todos')

const estados = ['Todos', 'Borrador', 'Generada', 'Enviada']

const filteredCotizaciones = computed(() => {
  return COTIZACIONES.filter((c) => {
    const matchesSearch =
      !search.value ||
      c.ref.toLowerCase().includes(search.value.toLowerCase()) ||
      c.cliente.toLowerCase().includes(search.value.toLowerCase()) ||
      c.proyecto.toLowerCase().includes(search.value.toLowerCase())
    const matchesEstado =
      filterEstado.value === 'Todos' || c.estado === filterEstado.value
    return matchesSearch && matchesEstado
  })
})

const kpis = computed(() => ({
  total: COTIZACIONES.length,
  pendientes: COTIZACIONES.filter((c) => c.estado === 'Borrador' || c.estado === 'Enviada').length,
  generadas: COTIZACIONES.filter((c) => c.estado === 'Generada').length,
}))

function verCotizacion(cotizacion) {
  router.push(`/cotizacion/${cotizacion.id}`)
}

function editarCotizacion(cotizacion) {
  router.push('/cotizacion/nueva')
}
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <!-- Page header -->
      <header class="page-header">
        <div class="page-header-left">
          <h1 class="page-title">Cotizaciones</h1>
          <p class="page-subtitle">Gestioná presupuestos y ofertas técnicas</p>
        </div>
        <button
          class="btn-primary"
          @click="router.push('/cotizacion/nueva')"
          aria-label="Nueva cotización"
        >
          <svg class="btn-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          Nueva cotización
        </button>
      </header>

      <!-- KPIs -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Este mes</span>
          <span class="kpi-value">{{ kpis.total }}</span>
          <span class="kpi-desc">cotizaciones</span>
          <div class="kpi-bar kpi-bar--primary" aria-hidden="true" />
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pendientes</span>
          <span class="kpi-value">{{ kpis.pendientes }}</span>
          <span class="kpi-desc">por cerrar</span>
          <div class="kpi-bar kpi-bar--warning" aria-hidden="true" />
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Generadas</span>
          <span class="kpi-value">{{ kpis.generadas }}</span>
          <span class="kpi-desc">listas</span>
          <div class="kpi-bar kpi-bar--success" aria-hidden="true" />
        </div>
      </div>

      <!-- Filters -->
      <div class="toolbar">
        <div class="search-wrapper">
          <svg class="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="1.5"/>
            <path d="M15 15l-3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <input
            v-model="search"
            type="search"
            class="search-input"
            placeholder="Buscar por cliente, ref., proyecto..."
            aria-label="Buscar cotizaciones"
          />
        </div>
        <div class="filter-tabs" role="tablist" aria-label="Filtrar por estado">
          <button
            v-for="estado in estados"
            :key="estado"
            class="filter-tab"
            :class="{ 'filter-tab--active': filterEstado === estado }"
            role="tab"
            :aria-selected="filterEstado === estado"
            @click="filterEstado = estado"
          >
            {{ estado }}
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrapper" role="region" aria-label="Lista de cotizaciones">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Ref. Interna</th>
              <th scope="col">Cliente</th>
              <th scope="col">Proyecto</th>
              <th scope="col">Fecha</th>
              <th scope="col">Estado</th>
              <th scope="col" class="col-actions">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="cot in filteredCotizaciones"
              :key="cot.id"
              class="table-row"
            >
              <td class="cell-ref">{{ cot.ref }}</td>
              <td class="cell-cliente">
                <span class="cliente-pill">{{ cot.cliente }}</span>
              </td>
              <td class="cell-proyecto">{{ cot.proyecto }}</td>
              <td class="cell-fecha">{{ cot.fecha }}</td>
              <td class="cell-estado">
                <StatusBadge :estado="cot.estado" />
              </td>
              <td class="cell-actions">
                <template v-if="cot.estado === 'Borrador'">
                  <button class="action-btn action-btn--edit" @click="editarCotizacion(cot)" aria-label="`Editar ${cot.ref}`">
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 12l8-8 2 2-8 8H2v-2z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 4l2 2" stroke="currentColor" stroke-width="1.3"/></svg>
                    Editar
                  </button>
                </template>
                <template v-else>
                  <button class="action-btn action-btn--view" @click="verCotizacion(cot)" :aria-label="`Ver ${cot.ref}`">
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/><path d="M1.5 8C3 4.5 5.5 3 8 3s5 1.5 6.5 5C13 11.5 10.5 13 8 13S3 11.5 1.5 8z" stroke="currentColor" stroke-width="1.3"/></svg>
                    Ver
                  </button>
                  <button class="action-btn action-btn--pdf" :aria-label="`PDF ${cot.ref}`">
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="1" width="10" height="13" rx="1" stroke="currentColor" stroke-width="1.3"/><path d="M5 6h6M5 9h6M5 12h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
                    PDF
                  </button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="filteredCotizaciones.length === 0" class="table-empty">
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <rect x="8" y="6" width="32" height="36" rx="3" stroke="currentColor" stroke-width="2"/>
            <path d="M14 16h20M14 22h16M14 28h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <p>No se encontraron cotizaciones</p>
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
  gap: var(--space-6);
}

/* Header */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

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

.btn-primary {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 10px 20px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
  white-space: nowrap;
}

.btn-primary:hover {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}

.btn-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

/* KPIs */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
}

.kpi-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--color-neutral-200);
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  gap: 2px;
}

.kpi-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: 500;
}

.kpi-value {
  font-size: 40px;
  font-weight: 800;
  color: var(--color-text-primary);
  line-height: 1;
  letter-spacing: -0.03em;
  margin: var(--space-2) 0 var(--space-1);
}

.kpi-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.kpi-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
}

.kpi-bar--primary { background: linear-gradient(90deg, var(--color-primary), var(--color-accent)); }
.kpi-bar--warning { background: var(--color-warning); }
.kpi-bar--success { background: var(--color-success); }

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.search-wrapper {
  position: relative;
  flex: 1;
  min-width: 220px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: var(--color-neutral-400);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 9px 12px 9px 38px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.search-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.filter-tabs {
  display: flex;
  gap: var(--space-1);
  background: var(--color-neutral-100);
  padding: 3px;
  border-radius: var(--radius-md);
}

.filter-tab {
  padding: 5px 14px;
  border-radius: calc(var(--radius-md) - 2px);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
  transition: background var(--transition-fast), color var(--transition-fast);
}

.filter-tab:hover {
  color: var(--color-text-primary);
}

.filter-tab--active {
  background: var(--color-surface);
  color: var(--color-text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

/* Table */
.table-wrapper {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-neutral-200);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
}

.table thead tr {
  background: var(--color-neutral-100);
}

.table th {
  padding: 12px 16px;
  text-align: left;
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-neutral-200);
}

.col-actions {
  text-align: right;
}

.table-row {
  transition: background var(--transition-fast);
  border-bottom: 1px solid var(--color-neutral-100);
}

.table-row:last-child {
  border-bottom: none;
}

.table-row:hover {
  background: var(--color-neutral-50);
}

.table td {
  padding: 14px 16px;
  vertical-align: middle;
}

.cell-ref {
  font-weight: 600;
  font-family: 'SFMono-Regular', 'Cascadia Mono', monospace;
  font-size: var(--font-size-xs);
  color: var(--color-text-primary);
  letter-spacing: 0.02em;
}

.cliente-pill {
  display: inline-block;
  padding: 2px 8px;
  background: var(--color-accent-light);
  color: var(--color-accent);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 700;
}

.cell-proyecto {
  color: var(--color-text-primary);
  max-width: 260px;
}

.cell-fecha {
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.cell-actions {
  text-align: right;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  font-weight: 600;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.action-btn svg {
  width: 13px;
  height: 13px;
}

.action-btn--view {
  color: var(--color-info);
  background: var(--color-info-light);
}

.action-btn--view:hover {
  background: #BFDBFE;
}

.action-btn--pdf {
  color: var(--color-text-secondary);
  background: var(--color-neutral-100);
  margin-left: 4px;
}

.action-btn--pdf:hover {
  background: var(--color-neutral-200);
}

.action-btn--edit {
  color: var(--color-accent);
  background: var(--color-accent-light);
}

.action-btn--edit:hover {
  background: var(--color-neutral-200);
}

.table-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-12);
  color: var(--color-text-disabled);
}

.table-empty svg {
  width: 48px;
  height: 48px;
}
</style>
