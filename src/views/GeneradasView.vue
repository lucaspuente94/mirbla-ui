<script setup>
import { shallowRef, computed } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { COTIZACIONES } from '@/data/cotizaciones.js'
import { presetComoForm } from '@/data/presets.js'
import { iniciales } from '@/data/usuarios.js'
import { useSesion } from '@/composables/useSesion.js'

const router = useRouter()
const { usuario } = useSesion()

const generadas = COTIZACIONES.filter((c) => c.estado !== 'Borrador')
  .map((c) => {
    const f = presetComoForm(c.id)
    const [dd, mm, aaaa] = c.fecha.split('/')
    return {
      ...c,
      orden: `${aaaa}${mm}${dd}${c.hora.replace(':', '')}`,
      clienteFinal: f?.clienteFinal && f.clienteFinal !== c.cliente ? f.clienteFinal : '',
      items: f?.items?.length ?? 0,
      comercial: Boolean(f?.comercial?.incluir),
    }
  })
  .sort((a, b) => b.orden.localeCompare(a.orden))

const usuarios = [...new Set(generadas.map((c) => c.generadoPor))].sort()
const clientes = [...new Set(generadas.flatMap((c) => [c.cliente, c.clienteFinal].filter(Boolean)))].sort()

const quien = shallowRef('mias')
const usuarioFiltro = shallowRef('')
const clienteFiltro = shallowRef('')
const search = shallowRef('')

function setQuien(v) {
  quien.value = v
  if (v !== 'usuario') usuarioFiltro.value = ''
}

const filtradas = computed(() => {
  const q = search.value.trim().toLowerCase()
  return generadas.filter((c) => {
    if (quien.value === 'mias' && c.generadoPor !== usuario.value.nombre) return false
    if (quien.value === 'usuario' && usuarioFiltro.value && c.generadoPor !== usuarioFiltro.value) return false
    if (clienteFiltro.value && c.cliente !== clienteFiltro.value && c.clienteFinal !== clienteFiltro.value) return false
    if (q && ![c.ref, c.cliente, c.clienteFinal, c.proyecto, c.contacto].some((v) => v.toLowerCase().includes(q))) return false
    return true
  })
})

const hayFiltros = computed(() => quien.value !== 'todas' || clienteFiltro.value || search.value.trim())
const resumen = computed(() => {
  const n = filtradas.value.length
  const cl = new Set(filtradas.value.map((c) => c.cliente)).size
  const us = new Set(filtradas.value.map((c) => c.generadoPor)).size
  return `${n} ${n === 1 ? 'cotización' : 'cotizaciones'} · ${cl} ${cl === 1 ? 'cliente' : 'clientes'} · ${us} ${us === 1 ? 'usuario' : 'usuarios'}`
})
const miasCount = computed(() => generadas.filter((c) => c.generadoPor === usuario.value.nombre).length)

function limpiar() {
  quien.value = 'todas'
  usuarioFiltro.value = ''
  clienteFiltro.value = ''
  search.value = ''
}

function abrir(c) {
  router.push(`/cotizacion/${c.id}`)
}
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <header class="page-header">
        <div>
          <p class="eyebrow">Historial · PDF emitidos</p>
          <h1 class="page-title">Cotizaciones generadas</h1>
          <p class="page-sub">Todo lo que ya salió como documento. Filtrá por quién lo generó o por cliente.</p>
        </div>
        <p class="resumen" aria-live="polite">{{ resumen }}</p>
      </header>

      <section class="filtros card" aria-label="Filtros">
        <div class="filtro">
          <span class="filtro-l">Generadas por</span>
          <div class="seg" role="group" aria-label="Quién generó">
            <button class="seg-btn" :class="{ activo: quien === 'mias' }" :aria-pressed="quien === 'mias'" @click="setQuien('mias')">
              Mías <span class="seg-n">{{ miasCount }}</span>
            </button>
            <button class="seg-btn" :class="{ activo: quien === 'todas' }" :aria-pressed="quien === 'todas'" @click="setQuien('todas')">
              Todas <span class="seg-n">{{ generadas.length }}</span>
            </button>
            <button class="seg-btn" :class="{ activo: quien === 'usuario' }" :aria-pressed="quien === 'usuario'" @click="setQuien('usuario')">Otro usuario</button>
          </div>
          <Transition name="slide">
            <select v-if="quien === 'usuario'" v-model="usuarioFiltro" class="field-input filtro-select" aria-label="Usuario">
              <option value="">Cualquier usuario</option>
              <option v-for="u in usuarios" :key="u" :value="u">{{ u }}</option>
            </select>
          </Transition>
        </div>

        <div class="filtro">
          <span class="filtro-l">Cliente</span>
          <select v-model="clienteFiltro" class="field-input filtro-select" aria-label="Cliente">
            <option value="">Todos los clientes</option>
            <option v-for="c in clientes" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>

        <div class="filtro filtro--buscar">
          <span class="filtro-l">Buscar</span>
          <div class="search-wrapper">
            <svg class="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="1.5"/><path d="M15 15l-3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            <input v-model="search" type="search" class="search-input field-input" placeholder="Referencia, proyecto o contacto" aria-label="Buscar cotizaciones generadas" />
          </div>
        </div>

        <Transition name="fade">
          <button v-if="hayFiltros" class="btn btn--link limpiar" @click="limpiar">Limpiar filtros</button>
        </Transition>
      </section>

      <section class="lista card" aria-label="Cotizaciones generadas">
        <div class="lista-head" aria-hidden="true">
          <span>Referencia</span><span>Cliente y proyecto</span><span>Generó</span><span>Fecha</span><span>Estado</span><span></span>
        </div>

        <TransitionGroup tag="ul" name="filas" class="filas">
          <li v-for="c in filtradas" :key="c.id" class="fila" @click="abrir(c)" tabindex="0" @keydown.enter="abrir(c)" role="button" :aria-label="`Abrir ${c.ref}`">
            <div class="f-ref">
              <span class="ref">{{ c.ref }}</span>
              <span class="alcance">{{ c.items }} {{ c.items === 1 ? 'ítem' : 'ítems' }}<template v-if="c.comercial"> · comercial</template></span>
            </div>
            <div class="f-cliente">
              <span class="cliente">{{ c.cliente }}<span v-if="c.clienteFinal" class="cliente-final"> · {{ c.clienteFinal }}</span></span>
              <span class="proyecto">{{ c.proyecto }}</span>
            </div>
            <div class="f-usuario">
              <span class="avatar" :class="{ 'avatar--yo': c.generadoPor === usuario.nombre }" aria-hidden="true">{{ iniciales(c.generadoPor) }}</span>
              <span class="usuario-nombre">{{ c.generadoPor }}<span v-if="c.generadoPor === usuario.nombre" class="yo"> (vos)</span></span>
            </div>
            <div class="f-fecha">
              <span class="fecha">{{ c.fecha }}</span>
              <span class="hora">{{ c.hora }} hs</span>
            </div>
            <div class="f-estado"><StatusBadge :estado="c.estado" /></div>
            <div class="f-acciones" @click.stop>
              <button class="btn btn--ghost btn--sm" @click="abrir(c)">Ver</button>
            </div>
          </li>
        </TransitionGroup>

        <div v-if="!filtradas.length" class="lista-empty">
          <p v-if="quien === 'mias' && !clienteFiltro && !search">Todavía no generaste ninguna cotización.</p>
          <p v-else>No hay cotizaciones generadas con estos filtros.</p>
          <button v-if="hayFiltros" class="btn btn--ghost btn--sm" @click="limpiar">Ver todas</button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow-y: auto; padding: var(--space-8) var(--space-10) var(--space-12); display: flex; flex-direction: column; gap: var(--space-5); max-width: 1280px; }

.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); }
.page-title { font-size: var(--font-size-3xl); font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; margin-top: var(--space-2); }
.page-sub { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: var(--space-2); max-width: 56ch; }
.resumen { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap; padding-bottom: 4px; }

.filtros { display: flex; align-items: flex-end; gap: var(--space-5); flex-wrap: wrap; padding: var(--space-4) var(--space-5); }
.filtro { display: flex; flex-direction: column; gap: 6px; }
.filtro--buscar { flex: 1; min-width: 240px; }
.filtro-l { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-text-disabled); }
.filtro-select { font-size: var(--font-size-sm); min-width: 200px; }
.seg { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); align-self: flex-start; }
.seg-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 4px; font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease; }
.seg-btn.activo { background: var(--color-surface); color: var(--color-text-primary); font-weight: 600; box-shadow: var(--shadow-sm); }
.seg-btn:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 1px; }
.seg-n { font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-disabled); }
.seg-btn.activo .seg-n { color: var(--color-accent); }
.search-wrapper { position: relative; }
.search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: var(--color-neutral-400); pointer-events: none; }
.search-input { width: 100%; padding-left: 38px; font-size: var(--font-size-sm); }
.limpiar { align-self: flex-end; padding-bottom: 9px; }

.lista { overflow: hidden; }
.lista-head, .fila { display: grid; grid-template-columns: 170px minmax(0, 1.5fr) 190px 120px 100px 70px; gap: var(--space-5); align-items: center; padding: 0 var(--space-6); }
.lista-head { height: 38px; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-text-disabled); border-bottom: 1px solid var(--color-neutral-200); background: var(--color-surface-2); }
.filas { position: relative; }
.fila { min-height: 64px; padding-top: var(--space-3); padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-neutral-100); cursor: pointer; transition: background 150ms ease; }
.fila:last-child { border-bottom: none; }
@media (hover: hover) and (pointer: fine) { .fila:hover { background: var(--color-surface-2); } }
.fila:focus-visible { outline: 2px solid var(--color-accent); outline-offset: -2px; }

.f-ref { display: flex; flex-direction: column; gap: 3px; }
.ref { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-accent); }
.alcance { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.f-cliente { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cliente { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.cliente-final { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); }
.proyecto { font-size: var(--font-size-sm); color: var(--color-text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.f-usuario { display: flex; align-items: center; gap: 8px; min-width: 0; }
.avatar { width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; background: var(--color-neutral-200); color: var(--color-neutral-700); flex-shrink: 0; }
.avatar--yo { background: var(--color-primary); color: #fff; }
.usuario-nombre { font-size: var(--font-size-sm); color: var(--color-text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yo { color: var(--color-text-disabled); }
.f-fecha { display: flex; flex-direction: column; gap: 2px; }
.fecha { font-family: var(--font-mono); font-size: var(--font-size-sm); color: var(--color-text-primary); }
.hora { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.f-acciones { display: flex; justify-content: flex-end; opacity: 0.7; transition: opacity 150ms ease; }
.fila:hover .f-acciones, .fila:focus-within .f-acciones { opacity: 1; }
.btn--sm { padding: 7px 11px; font-size: var(--font-size-xs); }

.lista-empty { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); font-size: var(--font-size-sm); }

.filas-move, .filas-enter-active { transition: transform 250ms var(--ease-move), opacity 200ms var(--ease-enter); }
.filas-leave-active { transition: opacity 120ms ease-out; position: absolute; left: 0; right: 0; }
.filas-enter-from { opacity: 0; transform: translateY(6px); }
.filas-leave-to { opacity: 0; }
.slide-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.slide-leave-active { transition: opacity 120ms ease-out; }
.slide-enter-from { opacity: 0; transform: translateX(-6px); }
.slide-leave-to { opacity: 0; }
.fade-enter-active { transition: opacity 180ms var(--ease-enter); }
.fade-leave-active { transition: opacity 100ms ease-out; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (max-width: 1100px) {
  .lista-head { display: none; }
  .fila { grid-template-columns: 1fr 1fr; }
  .f-acciones { justify-content: flex-start; grid-column: 1 / -1; }
}
</style>
