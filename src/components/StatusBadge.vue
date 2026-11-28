<script setup lang="ts">
import { computed } from 'vue'
import type { EstadoCotizacion } from '@/types'
import { ESTADO_LABELS } from '@/types'

const props = defineProps<{ estado: EstadoCotizacion | string }>()

const label = computed(() => ESTADO_LABELS[props.estado as EstadoCotizacion] ?? props.estado)
const colorClass = computed(() => `badge--${props.estado.replace(/_/g, '-')}`)
</script>

<template>
  <span class="badge" :class="colorClass">{{ label }}</span>
</template>

<style scoped>
.badge {
  display: inline-flex; align-items: center;
  padding: 3px 10px; border-radius: var(--radius-full);
  font-size: var(--font-size-xs); font-weight: 600;
  white-space: nowrap; letter-spacing: 0.01em;
}
/* Estados */
.badge--borrador-tecnico { background: var(--color-neutral-100); color: var(--color-neutral-600); }
.badge--pendiente-precio { background: #FEF9C3; color: #A16207; }
.badge--en-proceso-comercial { background: var(--color-info-light); color: var(--color-info); }
.badge--en-revision { background: #FEF3C7; color: #D97706; }
.badge--lista-para-generar { background: var(--color-success-light); color: #15803D; }
.badge--generada { background: #DCFCE7; color: #166534; }
/* Legacy demo estados */
.badge--Borrador { background: var(--color-neutral-100); color: var(--color-neutral-600); }
.badge--Enviada { background: var(--color-info-light); color: var(--color-info); }
.badge--Generada { background: var(--color-success-light); color: var(--color-success); }
</style>
