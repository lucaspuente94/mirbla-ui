<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { apiListarCotizaciones } from '@/api/cotizaciones'
import { apiListarComercial } from '@/api/comercial'
import type { CotizacionResumen, EstadoCotizacion } from '@/types'

const router = useRouter()
const authStore = useAuthStore()

const usuario = computed(() => authStore.usuario)
const esTecnico = computed(() => authStore.esTecnico)
const esComercial = computed(() => authStore.esComercial)
const esAdmin = computed(() => authStore.esAdmin)

// ── Datos ──────────────────────────────────────────────────
const loading = ref(true)
const cotizaciones = ref<CotizacionResumen[]>([])

onMounted(async () => {
  try {
    if (esTecnico.value) {
      const { data } = await apiListarCotizaciones({ size: 20 })
      cotizaciones.value = data.content
    } else if (esComercial.value) {
      const { data } = await apiListarComercial({ size: 20 })
      cotizaciones.value = data.content
    }
  } catch {
    // Error silencioso en dashboard
  } finally {
    loading.value = false
  }
})

// ── Derivados TECNICO ──────────────────────────────────────
const recientes = computed(() =>
  cotizaciones.value.slice(0, 5)
)
const enRevision = computed(() =>
  cotizaciones.value.filter((c) => c.estado === 'en_revision')
)

// ── Derivados COMERCIAL ────────────────────────────────────
const pendientesPrecio = computed(() =>
  cotizaciones.value.filter((c) => c.estado === 'pendiente_precio')
)
const enProceso = computed(() =>
  cotizaciones.value.filter((c) => c.estado === 'en_proceso_comercial')
)
const listasParaGenerar = computed(() =>
  cotizaciones.value.filter((c) => c.estado === 'lista_para_generar')
)
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <!-- ── ADMIN dashboard ─────────────────────────────── -->
      <template v-if="esAdmin">
        <header class="page-header">
          <div>
            <p class="eyebrow">Administración del sistema</p>
            <h1 class="page-title">Panel de administración</h1>
            <p class="page-sub">Gestión de catálogo, usuarios, clientes y parámetros.</p>
          </div>
        </header>
        <div class="admin-links">
          <button class="admin-card" @click="router.push('/admin/catalogo')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="3" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="13" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="13" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/></svg>
            </span>
            <span class="admin-card-label">Catálogo</span>
            <span class="admin-card-desc">Tipos, familias, modelos, bloques</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/usuarios')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M3 20c0-4 2.686-6 6-6s6 2 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M17 7a3 3 0 010 6M21 20c0-3-1.79-5-4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </span>
            <span class="admin-card-label">Usuarios</span>
            <span class="admin-card-desc">Crear, habilitar, cambiar rol</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/clientes')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="8" width="20" height="13" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 8V6a1 1 0 011-1h6a1 1 0 011 1v2M2 14h20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </span>
            <span class="admin-card-label">Clientes</span>
            <span class="admin-card-desc">Clientes y clientes finales</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/parametrias')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><line x1="4" y1="7" x2="20" y2="7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="4" y1="17" x2="20" y2="17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="9" cy="7" r="2.5" fill="white" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="12" r="2.5" fill="white" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="17" r="2.5" fill="white" stroke="currentColor" stroke-width="1.5"/></svg>
            </span>
            <span class="admin-card-label">Parámetros</span>
            <span class="admin-card-desc">Textos, configuración global</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/auditoria')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </span>
            <span class="admin-card-label">Auditoría</span>
            <span class="admin-card-desc">Historial de acciones</span>
          </button>
        </div>
      </template>

      <!-- ── TECNICO dashboard ───────────────────────────── -->
      <template v-else-if="esTecnico">
        <header class="page-header">
          <div>
            <p class="eyebrow">Ingeniería · Ofertas</p>
            <h1 class="page-title">Hola, {{ usuario?.nombre?.split(' ')[0] }}</h1>
            <p class="page-sub">Tus cotizaciones recientes y las que esperan reenvío.</p>
          </div>
          <button class="btn btn--primary btn--lg" @click="router.push('/cotizaciones/nueva')">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            Nueva cotización
          </button>
        </header>

        <div v-if="loading" class="skeleton-list">
          <div v-for="i in 3" :key="i" class="skeleton-row" />
        </div>

        <template v-else>
          <!-- En revisión -->
          <section v-if="enRevision.length" class="dash-section">
            <h2 class="section-title section-title--warn">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2L14.9 14H1.1L8 2z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 7v3M8 11.5v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              Devueltas para corrección ({{ enRevision.length }})
            </h2>
            <ul class="cot-list">
              <li v-for="c in enRevision" :key="c.id" class="cot-row" @click="router.push(`/cotizaciones/${c.id}`)">
                <span class="cot-ref">{{ c.referenciaInterna }}</span>
                <span class="cot-cliente">{{ c.cliente }}</span>
                <span class="cot-proyecto">{{ c.proyecto }}</span>
                <StatusBadge :estado="c.estado" />
                <button class="btn btn--ghost btn--sm" @click.stop="router.push(`/cotizaciones/${c.id}`)">Corregir</button>
              </li>
            </ul>
          </section>

          <!-- Recientes -->
          <section class="dash-section">
            <div class="section-head">
              <h2 class="section-title">Cotizaciones recientes</h2>
              <button class="btn btn--link" @click="router.push('/cotizaciones')">Ver todas</button>
            </div>
            <ul v-if="recientes.length" class="cot-list">
              <li v-for="c in recientes" :key="c.id" class="cot-row" @click="router.push(`/cotizaciones/${c.id}`)">
                <span class="cot-ref">{{ c.referenciaInterna }}</span>
                <span class="cot-cliente">{{ c.cliente }}</span>
                <span class="cot-proyecto">{{ c.proyecto }}</span>
                <StatusBadge :estado="c.estado" />
                <button class="btn btn--ghost btn--sm" @click.stop="router.push(`/cotizaciones/${c.id}`)">Ver</button>
              </li>
            </ul>
            <div v-else class="lista-empty">
              <p>Todavía no tenés cotizaciones.</p>
              <button class="btn btn--primary" @click="router.push('/cotizaciones/nueva')">Empezar una</button>
            </div>
          </section>
        </template>
      </template>

      <!-- ── COMERCIAL dashboard ─────────────────────────── -->
      <template v-else-if="esComercial">
        <header class="page-header">
          <div>
            <p class="eyebrow">Comercial · Ofertas</p>
            <h1 class="page-title">Hola, {{ usuario?.nombre?.split(' ')[0] }}</h1>
            <p class="page-sub">Cotizaciones que esperan precio, en proceso y listas para generar.</p>
          </div>
        </header>

        <div v-if="loading" class="skeleton-list">
          <div v-for="i in 3" :key="i" class="skeleton-row" />
        </div>

        <template v-else>
          <div class="stats-row">
            <div class="stat-card stat-card--amarillo">
              <span class="stat-n">{{ pendientesPrecio.length }}</span>
              <span class="stat-l">Pendientes de precio</span>
            </div>
            <div class="stat-card stat-card--azul">
              <span class="stat-n">{{ enProceso.length }}</span>
              <span class="stat-l">En proceso</span>
            </div>
            <div class="stat-card stat-card--verde">
              <span class="stat-n">{{ listasParaGenerar.length }}</span>
              <span class="stat-l">Listas para generar</span>
            </div>
          </div>

          <section v-if="pendientesPrecio.length" class="dash-section">
            <h2 class="section-title">Pendientes de precio</h2>
            <ul class="cot-list">
              <li v-for="c in pendientesPrecio" :key="c.id" class="cot-row" @click="router.push(`/comercial/${c.id}`)">
                <span class="cot-ref">{{ c.referenciaInterna }}</span>
                <span class="cot-cliente">{{ c.cliente }}</span>
                <span class="cot-proyecto">{{ c.proyecto }}</span>
                <StatusBadge :estado="c.estado" />
                <button class="btn btn--accent btn--sm" @click.stop="router.push(`/comercial/${c.id}`)">Poner precio</button>
              </li>
            </ul>
          </section>

          <section v-if="listasParaGenerar.length" class="dash-section">
            <h2 class="section-title">Listas para generar PDF</h2>
            <ul class="cot-list">
              <li v-for="c in listasParaGenerar" :key="c.id" class="cot-row" @click="router.push(`/comercial/${c.id}`)">
                <span class="cot-ref">{{ c.referenciaInterna }}</span>
                <span class="cot-cliente">{{ c.cliente }}</span>
                <span class="cot-proyecto">{{ c.proyecto }}</span>
                <StatusBadge :estado="c.estado" />
                <button class="btn btn--primary btn--sm" @click.stop="router.push(`/comercial/${c.id}`)">Generar PDF</button>
              </li>
            </ul>
          </section>

          <div v-if="!pendientesPrecio.length && !enProceso.length && !listasParaGenerar.length" class="lista-empty">
            <p>No hay cotizaciones activas por el momento.</p>
          </div>
        </template>
      </template>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow-y: auto; padding: var(--space-8) var(--space-10) var(--space-12); display: flex; flex-direction: column; gap: var(--space-6); }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); }
.page-title { font-size: var(--font-size-3xl); font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; margin-top: var(--space-2); }
.page-sub { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: var(--space-2); max-width: 60ch; }
.btn--lg { padding: 12px 20px; font-size: var(--font-size-base); }
.btn--sm { padding: 7px 11px; font-size: var(--font-size-xs); }
.btn--accent { background: var(--color-accent); color: #fff; }
.btn--accent:hover:not(:disabled) { background: var(--color-accent-hover); }

/* Admin grid */
.admin-links { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-4); }
.admin-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-2); text-align: left; cursor: pointer; transition: box-shadow 150ms ease, transform 150ms var(--ease-enter), border-color 150ms ease; }
.admin-card:hover { box-shadow: var(--shadow-md); border-color: var(--color-primary-border); transform: translateY(-2px); }
.admin-card-icon { width: 36px; height: 36px; background: var(--color-primary-light); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.admin-card-icon svg { width: 20px; height: 20px; color: var(--color-primary); }
.admin-card-label { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.admin-card-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); }

/* Sections */
.dash-section { display: flex; flex-direction: column; gap: var(--space-3); }
.section-head { display: flex; align-items: center; justify-content: space-between; }
.section-title { font-size: var(--font-size-lg); font-weight: 600; }
.section-title--warn { color: var(--color-warning); display: flex; align-items: center; gap: var(--space-2); }
.section-title--warn svg { width: 16px; height: 16px; }

/* Cot list */
.cot-list { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.cot-row { display: grid; grid-template-columns: 160px minmax(0,1fr) minmax(0,1.2fr) 150px auto; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--color-neutral-100); cursor: pointer; transition: background 150ms ease; }
.cot-row:last-child { border-bottom: none; }
.cot-row:hover { background: var(--color-surface-2); }
.cot-ref { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-accent); }
.cot-cliente { font-size: var(--font-size-sm); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cot-proyecto { font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Stats */
.stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); }
.stat-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5) var(--space-6); display: flex; flex-direction: column; gap: var(--space-1); border-top: 3px solid transparent; }
.stat-card--amarillo { border-top-color: #FBBF24; }
.stat-card--azul { border-top-color: var(--color-info); }
.stat-card--verde { border-top-color: var(--color-success); }
.stat-n { font-size: 36px; font-weight: 600; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; color: var(--color-text-primary); }
.stat-l { font-size: var(--font-size-sm); color: var(--color-text-secondary); font-weight: 500; }

/* Skeleton */
.skeleton-list { display: flex; flex-direction: column; gap: var(--space-3); }
.skeleton-row { height: 60px; background: var(--color-neutral-100); border-radius: var(--radius-lg); animation: pulse 1.5s infinite ease-in-out; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

.lista-empty { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-12); display: flex; flex-direction: column; align-items: center; gap: var(--space-3); font-size: var(--font-size-sm); color: var(--color-text-secondary); }
</style>
