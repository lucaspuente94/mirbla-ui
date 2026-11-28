<script setup lang="ts">
import { ref } from 'vue'
import type { NodoCatalogo } from '@/types'

const props = defineProps<{
  nodo: NodoCatalogo
  seleccionado: string | null
}>()

const emit = defineEmits<{
  (e: 'seleccionar', nodo: NodoCatalogo): void
}>()

const expanded = ref(false)

function toggle() {
  if (props.nodo.hijos?.length) expanded.value = !expanded.value
  emit('seleccionar', props.nodo)
}
</script>

<template>
  <div class="tree-node">
    <button
      class="tree-label"
      :class="{ 'tree-label--active': seleccionado === nodo.id }"
      @click="toggle"
    >
      <span class="tree-toggle" v-if="nodo.hijos?.length">{{ expanded ? '▾' : '▸' }}</span>
      <span class="tree-leaf" v-else>·</span>
      <span :class="`tree-tipo tree-tipo--${nodo.tipo}`">{{ nodo.tipo.charAt(0).toUpperCase() }}</span>
      <span class="tree-nombre">{{ nodo.nombre }}</span>
    </button>
    <div v-if="expanded && nodo.hijos?.length" class="tree-children">
      <NodoCatalogoItem
        v-for="hijo in nodo.hijos"
        :key="hijo.id"
        :nodo="hijo"
        :seleccionado="seleccionado"
        @seleccionar="(n) => emit('seleccionar', n)"
      />
    </div>
  </div>
</template>

<style scoped>
.tree-node { }
.tree-label {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 8px; border-radius: var(--radius-sm);
  width: 100%; text-align: left; font-size: 13px;
  color: var(--color-text-primary); transition: background 0.1s;
}
.tree-label:hover { background: var(--color-neutral-100); }
.tree-label--active { background: var(--color-primary-light); font-weight: 700; }
.tree-toggle { width: 14px; color: var(--color-text-disabled); flex-shrink: 0; }
.tree-leaf { width: 14px; color: var(--color-text-disabled); flex-shrink: 0; }
.tree-tipo {
  width: 18px; height: 18px; border-radius: 3px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: 700; flex-shrink: 0;
}
.tree-tipo--tipo { background: #e9ecf2; color: var(--color-primary); }
.tree-tipo--familia { background: var(--color-accent-light); color: var(--color-accent); }
.tree-tipo--modelo { background: var(--color-info-light); color: var(--color-info); }
.tree-tipo--plantilla { background: var(--color-success-light); color: var(--color-success); }
.tree-nombre { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tree-children { padding-left: 18px; }
</style>
