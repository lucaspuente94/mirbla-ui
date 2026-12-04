<script setup lang="ts">
import type { FilaDashboard } from '@/types'

defineProps<{ titulo: string; filas: FilaDashboard[]; vacio: string; accion: string; alerta?: boolean; dias?: (f: FilaDashboard) => string }>()
defineEmits<{ abrir: [fila: FilaDashboard] }>()

const antiguedad = (f: FilaDashboard) => (f.dias <= 0 ? 'hoy' : f.dias === 1 ? 'hace 1 día' : `hace ${f.dias} días`)
</script>

<template>
  <section class="bloque">
    <h2 class="bloque-titulo" :class="{ alerta: alerta && filas.length }">{{ titulo }} <span class="cuenta">{{ filas.length }}</span></h2>
    <p v-if="!filas.length" class="vacio">{{ vacio }}</p>
    <ul v-else class="lista">
      <li v-for="(f, i) in filas" :key="f.id" class="fila" :style="{ '--i': i }" @click="$emit('abrir', f)">
        <code class="ref">{{ f.referencia ?? '—' }}</code>
        <span class="quien">
          <strong>{{ f.cliente || 'Sin cliente' }}</strong>
          <small>{{ f.nota || f.proyecto || 'Sin proyecto' }}</small>
        </span>
        <span class="dias" :class="{ viejo: !dias && f.dias >= 3 }">{{ dias ? dias(f) : antiguedad(f) }}</span>
        <button class="btn btn--ghost btn--sm" @click.stop="$emit('abrir', f)">{{ accion }}</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.bloque { display: flex; flex-direction: column; gap: var(--space-3); min-width: 0; }
.bloque-titulo { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-md); font-weight: 600; }
.bloque-titulo.alerta { color: var(--color-warning); }
.cuenta { padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-neutral-100); font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.vacio { padding: var(--space-6); border: 1px dashed var(--color-neutral-200); border-radius: var(--radius-lg); text-align: center; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.lista { margin: 0; padding: 0; list-style: none; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.fila { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto auto; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--color-neutral-100); cursor: pointer; transition: background 200ms ease; animation: fila-entra 240ms var(--ease-enter) backwards; animation-delay: calc(min(var(--i), 8) * 30ms); }
.fila:last-child { border-bottom: 0; }
.fila:hover { background: var(--color-surface-2); }
.ref { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-accent); }
.quien { display: flex; flex-direction: column; min-width: 0; }
.quien strong, .quien small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.quien strong { font-size: var(--font-size-sm); }
.quien small { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.dias { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap; }
.dias.viejo { color: var(--color-warning); font-weight: 700; }
.btn--sm { padding: 6px 11px; font-size: var(--font-size-xs); }
@keyframes fila-entra { from { opacity: 0; transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) { .fila { animation: none; transition: none; } }
</style>
