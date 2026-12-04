<script setup lang="ts">
import { computed } from 'vue'
import { ESTADOS, RECORRIDO } from '@/domain/estados'
import type { EstadoCotizacion } from '@/types'

const props = defineProps<{ estado: EstadoCotizacion }>()
const actual = computed(() => ESTADOS[props.estado])
const terminado = computed(() => props.estado === 'generada')
</script>

<template>
  <div class="recorrido">
    <ol class="pasos" aria-label="Recorrido de la cotización">
      <li
        v-for="(nombre, i) in RECORRIDO" :key="nombre" class="paso"
        :class="{ hecho: i < actual.paso || terminado, actual: i === actual.paso && !terminado, devuelta: i === 0 && estado === 'en_revision' }"
        :aria-current="i === actual.paso ? 'step' : undefined"
      >
        <span class="marca" aria-hidden="true">{{ i < actual.paso || terminado ? '✓' : i + 1 }}</span>
        <span class="nombre">{{ i === 0 && estado === 'en_revision' ? 'Corrección técnica' : nombre }}</span>
      </li>
    </ol>
    <p class="falta">{{ actual.falta }}</p>
  </div>
</template>

<style scoped>
.recorrido { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-6); padding: var(--space-3) var(--space-8); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); }
.pasos { display: flex; align-items: center; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.paso { display: flex; align-items: center; gap: 8px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); }
.paso + .paso::before { content: ''; width: 28px; height: 2px; margin-right: 4px; border-radius: 1px; background: var(--color-neutral-200); transition: background 200ms ease; }
.paso.hecho + .paso::before { background: var(--color-success); }
.marca { display: grid; place-items: center; width: 22px; height: 22px; border-radius: var(--radius-full); border: 1.5px solid var(--color-neutral-300); font-family: var(--font-mono); font-size: 11px; transition: background 200ms ease, border-color 200ms ease, color 200ms ease; }
.paso.hecho { color: var(--color-text-secondary); }
.paso.hecho .marca { background: var(--color-success); border-color: var(--color-success); color: #fff; }
.paso.actual { color: var(--color-text-primary); }
.paso.actual .marca { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
.paso.devuelta .marca { background: var(--color-warning); border-color: var(--color-warning); }
.falta { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
@media (prefers-reduced-motion: reduce) { .marca, .paso + .paso::before { transition: none; } }
</style>
