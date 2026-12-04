<script setup lang="ts">
import { computed } from 'vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { ESTADOS, SECTORES } from '@/domain/estados'
import type { EstadoCotizacion } from '@/types'

const props = defineProps<{ estado: EstadoCotizacion }>()
const sector = computed(() => ESTADOS[props.estado]?.sector ?? null)
</script>

<template>
  <span class="estado">
    <StatusBadge :estado="estado" />
    <span v-if="sector" class="sector" :class="`sector--${sector}`" :title="ESTADOS[estado].falta">
      <span class="punto" aria-hidden="true"></span>La tiene {{ SECTORES[sector] }}
    </span>
  </span>
</template>

<style scoped>
.estado { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.sector { display: inline-flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); white-space: nowrap; }
.punto { width: 7px; height: 7px; border-radius: var(--radius-full); background: var(--color-primary); }
.sector--comercial .punto { background: var(--color-accent); }
</style>
