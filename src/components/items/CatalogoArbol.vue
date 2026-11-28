<script setup>
import { ref, computed, watch } from 'vue'
import { useCatalogoStore } from '@/stores/catalogo'
import ArbolNodo from './ArbolNodo.vue'

const props = defineProps({
  seleccionadoId: { type: String, default: null },
})
const emit = defineEmits(['seleccionar'])

const catalogoStore = useCatalogoStore()

const busqueda = ref('')
const arbol = computed(() => catalogoStore.arbolParaNavegacion())
const abiertos = ref(new Set(['sistemas', 'bombas', ...catalogoStore.ancestrosDeNodo(props.seleccionadoId)]))

watch(
  () => props.seleccionadoId,
  (id) => {
    const s = new Set(abiertos.value)
    catalogoStore.ancestrosDeNodo(id).forEach((a) => s.add(a))
    abiertos.value = s
  },
)

const hits = computed(() => catalogoStore.buscarEnArbol(busqueda.value))

watch(hits, (h) => {
  if (!h) return
  const s = new Set(abiertos.value)
  h.forEach((id) => s.add(id))
  abiertos.value = s
})

function toggle(id) {
  const s = new Set(abiertos.value)
  s.has(id) ? s.delete(id) : s.add(id)
  abiertos.value = s
}

function limpiarBusqueda(e) {
  if (!busqueda.value) return
  e.stopPropagation()
  busqueda.value = ''
}

function elegir(nodo) {
  emit('seleccionar', { ...nodo.hoja, nodoId: nodo.id, nombre: nodo.nombre })
}
</script>

<template>
  <div class="arbol">
    <div v-if="catalogoStore.cargando" class="arbol-loading">Cargando catálogo…</div>
    <div v-else-if="catalogoStore.error" class="arbol-error">{{ catalogoStore.error }}</div>
    <template v-else>
      <div class="arbol-search">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M15 15l-3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <input v-model="busqueda" type="search" placeholder="Buscar tipo, familia o modelo…" aria-label="Buscar en el catálogo" @keydown.esc="limpiarBusqueda" />
      </div>

      <ul class="nivel-0" role="tree">
        <li v-for="tipo in arbol" :key="tipo.id" v-show="!hits || hits.has(tipo.id)" role="treeitem" :aria-expanded="abiertos.has(tipo.id)">
          <button class="nodo-tipo" @click="toggle(tipo.id)">
            <span class="chevron" :class="{ abierto: abiertos.has(tipo.id) }" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
            <span class="punto" :style="{ background: tipo.color }" aria-hidden="true"></span>
            <span class="nodo-nombre">{{ tipo.nombre }}</span>
            <span class="nodo-count">{{ tipo.hijos?.length ?? 0 }}</span>
          </button>
          <Transition name="desplegar">
            <ul v-if="abiertos.has(tipo.id)" class="nivel-1" role="group">
              <ArbolNodo v-for="h in tipo.hijos" :key="h.id" :nodo="h" :nivel="1" :abiertos="abiertos" :seleccionado-id="seleccionadoId" :hits="hits" @toggle="toggle" @elegir="elegir" />
            </ul>
          </Transition>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.arbol { display: flex; flex-direction: column; gap: var(--space-3); min-height: 0; }

.arbol-loading, .arbol-error {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  padding: var(--space-4);
  text-align: center;
}
.arbol-error { color: var(--color-error); }

.arbol-search {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 8px 12px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-md);
  background: var(--color-surface); color: var(--color-neutral-400);
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.arbol-search:focus-within { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.arbol-search svg { width: 16px; height: 16px; flex-shrink: 0; }
.arbol-search input { flex: 1; border: none; outline: none; background: transparent; font-size: var(--font-size-sm); color: var(--color-text-primary); }

.nivel-0 { display: flex; flex-direction: column; gap: 2px; }
.nivel-1 { display: flex; flex-direction: column; gap: 2px; padding-left: 12px; margin-top: 2px; border-left: 1px solid var(--color-neutral-200); margin-left: 11px; }

.nodo-tipo {
  width: 100%; display: flex; align-items: center; gap: 8px; text-align: left;
  padding: 7px 8px; border-radius: var(--radius-md); color: var(--color-text-primary);
  font-weight: 600; font-size: var(--font-size-sm);
  transition: background 150ms ease;
}
.nodo-tipo:hover { background: var(--color-neutral-100); }
.nodo-tipo:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 1px; }
.nodo-nombre { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nodo-count { margin-left: auto; font-family: var(--font-mono); font-size: 10px; color: var(--color-text-disabled); font-weight: 600; background: var(--color-neutral-100); padding: 1px 6px; border-radius: var(--radius-full); }
.punto { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.chevron { width: 14px; height: 14px; color: var(--color-neutral-400); flex-shrink: 0; transition: transform 200ms cubic-bezier(0.25, 1, 0.5, 1); }
.chevron.abierto { transform: rotate(90deg); }
.chevron svg { width: 14px; height: 14px; }

.desplegar-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); transform-origin: top; }
.desplegar-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; transform-origin: top; }
.desplegar-enter-from, .desplegar-leave-to { opacity: 0; transform: translateY(-4px) scaleY(0.98); }
</style>
