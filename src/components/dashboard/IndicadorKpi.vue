<script setup lang="ts">
defineProps<{ valor: string | number; etiqueta: string; pista?: string; tono?: 'neutro' | 'alerta' | 'bien' }>()
</script>

<template>
  <div class="kpi" :class="`kpi--${tono ?? 'neutro'}`">
    <span class="kpi-valor">{{ valor }}</span>
    <span class="kpi-etiqueta">{{ etiqueta }}</span>
    <span v-if="pista" class="kpi-pista">{{ pista }}</span>
  </div>
</template>

<style scoped>
.kpi { display: flex; flex-direction: column; gap: 2px; padding: var(--space-5) var(--space-6); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-top: 3px solid var(--color-primary); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); }
.kpi--alerta { border-top-color: var(--color-warning); }
.kpi--bien { border-top-color: var(--color-success); }
.kpi-valor { font-size: 32px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.1; font-variant-numeric: tabular-nums; }
.kpi-etiqueta { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-secondary); }
.kpi-pista { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
</style>
