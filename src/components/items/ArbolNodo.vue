<script setup>
defineProps({
  nodo: { type: Object, required: true },
  nivel: { type: Number, default: 1 },
  abiertos: { type: Set, required: true },
  seleccionadoId: { type: String, default: null },
  hits: { type: Set, default: null },
})
const emit = defineEmits(['toggle', 'elegir'])

const visible = (hits, n) => !hits || hits.has(n.id)
</script>

<template>
  <li v-show="visible(hits, nodo)" role="treeitem" :aria-expanded="nodo.hijos ? abiertos.has(nodo.id) : undefined">
    <template v-if="nodo.hijos">
      <button class="nodo nodo-rama" :class="`nodo-n${nivel}`" @click="emit('toggle', nodo.id)">
        <span class="chevron" :class="{ abierto: abiertos.has(nodo.id) }" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span class="nodo-texto">
          <span class="nodo-nombre">{{ nodo.nombre }}</span>
          <span v-if="nodo.descripcion" class="nodo-desc">{{ nodo.descripcion }}</span>
        </span>
        <span class="nodo-count">{{ nodo.hijos.length }}</span>
      </button>
      <Transition name="desplegar">
        <ul v-if="abiertos.has(nodo.id)" class="nivel" :class="`nivel-${nivel + 1}`" role="group">
          <ArbolNodo v-for="h in nodo.hijos" :key="h.id" :nodo="h" :nivel="nivel + 1" :abiertos="abiertos" :seleccionado-id="seleccionadoId" :hits="hits" @toggle="emit('toggle', $event)" @elegir="emit('elegir', $event)" />
        </ul>
      </Transition>
    </template>
    <button v-else class="nodo nodo-hoja" :class="{ activo: seleccionadoId === nodo.id }" @click="emit('elegir', nodo)" :aria-pressed="seleccionadoId === nodo.id">
      <span class="nodo-texto">
        <span class="nodo-nombre">{{ nodo.nombre }}</span>
        <span v-if="nodo.descripcion" class="nodo-desc">{{ nodo.descripcion }}</span>
      </span>
    </button>
  </li>
</template>

<style scoped>
.nivel { display: flex; flex-direction: column; gap: 2px; padding-left: 12px; margin-top: 2px; margin-left: 11px; border-left: 1px solid var(--color-neutral-200); }
.nivel-3 { border-left-style: dashed; }
.nivel-4 { border-left-style: dotted; }

.nodo {
  width: 100%; display: flex; align-items: center; gap: 8px; text-align: left;
  padding: 7px 8px; border-radius: var(--radius-md); color: var(--color-text-primary);
  transition: background 150ms ease, color 150ms ease;
}
.nodo:hover { background: var(--color-neutral-100); }
.nodo:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 1px; }
.nodo-rama { font-weight: 600; font-size: var(--font-size-sm); }
.nodo-n2 { font-weight: 500; }
.nodo-hoja { font-size: var(--font-size-sm); padding-left: 10px; font-family: var(--font-mono); }
.nodo-hoja .nodo-desc { font-family: var(--font-family); }
.nodo-hoja.activo { background: var(--color-primary); color: #fff; }
.nodo-hoja.activo .nodo-desc { color: rgba(255,255,255,0.75); }

.nodo-texto { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.nodo-nombre { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nodo-desc { font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nodo-count { margin-left: auto; font-family: var(--font-mono); font-size: 10px; color: var(--color-text-disabled); font-weight: 600; background: var(--color-neutral-100); padding: 1px 6px; border-radius: var(--radius-full); }

.chevron { width: 14px; height: 14px; color: var(--color-neutral-400); flex-shrink: 0; transition: transform 200ms cubic-bezier(0.25, 1, 0.5, 1); }
.chevron.abierto { transform: rotate(90deg); }
.chevron svg { width: 14px; height: 14px; }

.desplegar-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); transform-origin: top; }
.desplegar-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; transform-origin: top; }
.desplegar-enter-from, .desplegar-leave-to { opacity: 0; transform: translateY(-4px) scaleY(0.98); }
</style>
