<script setup>
import { reactive, shallowRef, ref, computed } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import { CATALOGO } from '@/data/cotizaciones.js'
import { CATALOGO_SVG, SVG_PLACEHOLDER } from '@/data/catalogoImagenes.js'

const items     = reactive(CATALOGO.map(i => ({ ...i })))
const search    = ref('')
const filterTipo = ref('Todos')
const selected  = shallowRef(null) // ítem en detalle

const TIPOS_ITEM = ['Sistema de preparación', 'Sistema automático', 'Bomba dosificadora', 'Sistema dosificación', 'Agitador', 'Módulo de control', 'Otro']

const tiposPresentes = computed(() => {
  const set = new Set(items.map(i => i.tipo))
  return ['Todos', ...TIPOS_ITEM.filter(t => set.has(t))]
})

const filtered = computed(() => {
  let list = items
  if (filterTipo.value !== 'Todos') list = list.filter(i => i.tipo === filterTipo.value)
  const q = search.value.toLowerCase()
  if (q) list = list.filter(i => i.nombre.toLowerCase().includes(q) || i.descripcion.toLowerCase().includes(q))
  return list
})

function getSvg(svgKey) {
  return svgKey ? (CATALOGO_SVG[svgKey] || SVG_PLACEHOLDER) : SVG_PLACEHOLDER
}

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

      <!-- Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Catálogo de productos</h1>
          <p class="page-subtitle">{{ items.length }} sistemas y equipos disponibles para cotización</p>
        </div>
        <div class="search-wrap">
          <svg class="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.5"/>
            <path d="M14.5 14.5L18 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <input v-model="search" type="search" class="search-input" placeholder="Buscar producto o sistema..." aria-label="Buscar en catálogo"/>
        </div>
      </header>

      <!-- Type filters -->
      <div class="filter-row" role="group" aria-label="Filtrar por tipo">
        <button
          v-for="tipo in tiposPresentes"
          :key="tipo"
          class="filter-chip"
          :class="{ 'filter-chip--active': filterTipo === tipo }"
          @click="filterTipo = tipo"
        >{{ tipo }}</button>
      </div>

      <!-- Items grid -->
      <div v-if="filtered.length" class="items-grid">
        <article
          v-for="item in filtered"
          :key="item.id"
          class="item-card"
          :class="{ 'item-card--selected': selected?.id === item.id }"
          @click="selected = selected?.id === item.id ? null : item"
          role="button"
          :aria-pressed="selected?.id === item.id"
          tabindex="0"
          @keydown.enter="selected = selected?.id === item.id ? null : item"
          @keydown.space.prevent="selected = selected?.id === item.id ? null : item"
        >
          <!-- SVG diagram area -->
          <div class="item-diagram" v-html="getSvg(item.svgKey)" aria-hidden="true"></div>

          <!-- Card content -->
          <div class="item-body">
            <div class="item-meta">
              <span class="tipo-badge" :style="{ '--badge-color': tipoColor(item.tipo) }">{{ item.tipo }}</span>
            </div>
            <h2 class="item-nombre">{{ item.nombre }}</h2>
            <p class="item-desc">{{ item.descripcion }}</p>
          </div>

          <!-- Card footer -->
          <div class="item-footer">
            <button class="btn-detalle" :class="{ 'btn-detalle--open': selected?.id === item.id }" @click.stop="selected = selected?.id === item.id ? null : item">
              {{ selected?.id === item.id ? 'Cerrar detalle' : 'Ver diagrama' }}
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="chevron" :class="{ 'chevron--up': selected?.id === item.id }">
                <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button class="btn-agregar" @click.stop>
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              Agregar
            </button>
          </div>
        </article>
      </div>

      <!-- Empty -->
      <div v-else class="empty-state">
        <svg viewBox="0 0 48 48" fill="none">
          <rect x="8" y="8" width="32" height="32" rx="4" stroke="var(--color-neutral-300)" stroke-width="1.5"/>
          <path d="M16 24h16M24 16v16" stroke="var(--color-neutral-300)" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <p class="empty-title">Sin productos para este filtro</p>
      </div>

      <!-- Detail panel (full-width below grid) -->
      <Transition name="expand">
        <div v-if="selected" class="detail-panel" :key="selected.id">
          <div class="detail-layout">
            <div class="detail-diagram" v-html="getSvg(selected.svgKey)" aria-hidden="true"></div>
            <div class="detail-content">
              <span class="tipo-badge" :style="{ '--badge-color': tipoColor(selected.tipo) }">{{ selected.tipo }}</span>
              <h2 class="detail-nombre">{{ selected.nombre }}</h2>
              <p class="detail-desc">{{ selected.descripcion }}</p>
              <div class="detail-note">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.5" stroke="var(--color-primary)" stroke-width="1.3"/>
                  <path d="M8 7v5M8 5.5v.5" stroke="var(--color-primary)" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                El diagrama muestra el esquema técnico estándar del sistema. Las configuraciones finales se especifican en cada cotización según las condiciones de operación del cliente.
              </div>
              <div class="detail-actions">
                <button class="btn-cancel" @click="selected = null">Cerrar</button>
                <button class="btn-primary">
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  </svg>
                  Agregar a cotización
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow-y: auto; padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-5); }

.page-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
.page-title { font-size: var(--font-size-2xl); font-weight: 800; color: var(--color-text-primary); letter-spacing: -0.02em; }
.page-subtitle { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }

.search-wrap { position: relative; }
.search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: var(--color-text-disabled); pointer-events: none; }
.search-input {
  padding: 9px 12px 9px 34px; border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md); font-size: var(--font-size-sm); color: var(--color-text-primary);
  background: var(--color-surface); width: 280px; outline: none; font-family: inherit;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.search-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }

/* Filter chips */
.filter-row { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.filter-chip {
  padding: 6px 14px; border-radius: var(--radius-full);
  font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary);
  border: 1.5px solid var(--color-neutral-200); background: var(--color-surface);
  cursor: pointer; transition: all var(--transition-fast);
}
.filter-chip:hover { border-color: var(--color-neutral-400); color: var(--color-text-primary); }
.filter-chip--active { border-color: var(--color-primary); background: var(--color-primary-light); color: var(--color-primary); font-weight: 600; }

/* Items grid */
.items-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--space-5); }

.item-card {
  background: var(--color-surface);
  border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: box-shadow var(--transition-fast), border-color var(--transition-fast), transform var(--transition-fast);
  display: flex; flex-direction: column;
  outline: none;
}
.item-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); border-color: var(--color-neutral-300); }
.item-card:focus-visible { box-shadow: 0 0 0 3px var(--color-primary-light); border-color: var(--color-primary); }
.item-card--selected { border-color: var(--color-primary); box-shadow: 0 0 0 2px var(--color-primary-light), var(--shadow-md); }

.item-diagram {
  background: var(--color-neutral-50);
  border-bottom: 1px solid var(--color-neutral-100);
  overflow: hidden;
  height: 160px;
  display: flex; align-items: center; justify-content: center;
}
.item-diagram :deep(svg) { width: 100%; height: 100%; display: block; }

.item-body { padding: var(--space-4); flex: 1; display: flex; flex-direction: column; gap: var(--space-2); }
.item-meta { display: flex; align-items: center; gap: var(--space-2); }
.tipo-badge {
  display: inline-block; padding: 3px 10px; border-radius: var(--radius-full);
  font-size: var(--font-size-xs); font-weight: 600;
  background: color-mix(in srgb, var(--badge-color) 12%, transparent);
  color: var(--badge-color);
  border: 1px solid color-mix(in srgb, var(--badge-color) 25%, transparent);
}
.item-nombre { font-size: var(--font-size-base); font-weight: 700; color: var(--color-text-primary); line-height: 1.3; }
.item-desc {
  font-size: var(--font-size-sm); color: var(--color-text-secondary); line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.item-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-neutral-100);
  background: var(--color-neutral-50);
}
.btn-detalle {
  display: flex; align-items: center; gap: 5px;
  font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary);
  padding: 5px 10px; border: 1.5px solid var(--color-neutral-200); border-radius: var(--radius-sm);
  transition: all var(--transition-fast); cursor: pointer; background: var(--color-surface);
}
.btn-detalle:hover { color: var(--color-primary); border-color: var(--color-primary); background: var(--color-primary-light); }
.btn-detalle--open { color: var(--color-primary); border-color: var(--color-primary); background: var(--color-primary-light); }
.chevron { width: 13px; height: 13px; transition: transform var(--transition-fast); }
.chevron--up { transform: rotate(180deg); }

.btn-agregar {
  display: flex; align-items: center; gap: 5px;
  font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary);
  padding: 5px 10px; border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
}
.btn-agregar:hover { background: var(--color-primary-light); }
.btn-agregar svg { width: 13px; height: 13px; }

/* Detail panel */
.detail-panel {
  background: var(--color-surface);
  border: 1.5px solid var(--color-primary);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.detail-layout { display: grid; grid-template-columns: 400px 1fr; }
.detail-diagram {
  background: var(--color-neutral-50);
  border-right: 1px solid var(--color-neutral-200);
  display: flex; align-items: center; justify-content: center;
  padding: var(--space-6);
  min-height: 280px;
}
.detail-diagram :deep(svg) { width: 100%; height: auto; max-height: 240px; }
.detail-content { padding: var(--space-6); display: flex; flex-direction: column; gap: var(--space-4); }
.detail-nombre { font-size: var(--font-size-xl); font-weight: 800; color: var(--color-text-primary); letter-spacing: -0.01em; line-height: 1.3; }
.detail-desc { font-size: var(--font-size-base); color: var(--color-text-secondary); line-height: 1.65; }
.detail-note {
  display: flex; align-items: flex-start; gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  background: var(--color-primary-light);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm); color: var(--color-text-secondary); line-height: 1.55;
}
.detail-note svg { width: 16px; height: 16px; flex-shrink: 0; margin-top: 1px; }
.detail-actions { display: flex; align-items: center; gap: var(--space-3); margin-top: auto; }

.btn-primary {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 10px 18px; background: var(--color-primary); color: #fff;
  font-size: var(--font-size-sm); font-weight: 600; border-radius: var(--radius-md);
  transition: background var(--transition-fast);
}
.btn-primary:hover { background: var(--color-primary-hover); }
.btn-primary svg { width: 15px; height: 15px; }
.btn-cancel {
  padding: 9px 16px; font-size: var(--font-size-sm); font-weight: 600;
  color: var(--color-text-secondary); border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md); background: var(--color-surface);
  transition: background var(--transition-fast);
}
.btn-cancel:hover { background: var(--color-neutral-100); }

/* Empty */
.empty-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); }
.empty-state svg { width: 48px; height: 48px; }
.empty-title { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }

/* Transitions */
.expand-enter-active { transition: all 0.28s cubic-bezier(0.22,1,0.36,1); }
.expand-leave-active { transition: all 0.18s ease-in; }
.expand-enter-from, .expand-leave-to { opacity: 0; transform: translateY(8px); }
</style>
