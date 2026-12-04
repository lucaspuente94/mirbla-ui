<script setup lang="ts">
import { reactive } from 'vue'
import type { CodigoPayload } from '@/api/admin'

const props = defineProps<{ etiqueta: string; crear: (payload: CodigoPayload) => Promise<boolean> }>()

const nuevo = reactive({ codigo: '', corta: '', comercial: '' })

async function agregar() {
  if (!nuevo.codigo.trim() || !nuevo.corta.trim()) return
  const ok = await props.crear({
    codigo: nuevo.codigo.trim(),
    descripcionCorta: nuevo.corta.trim(),
    descripcionComercial: nuevo.comercial.trim() || null,
    valorNumerico: null,
    activo: true,
  })
  if (ok) Object.assign(nuevo, { codigo: '', corta: '', comercial: '' })
}
</script>

<template>
  <form class="alta" @submit.prevent="agregar">
    <input v-model="nuevo.codigo" class="field-input field-input--mono a-cod" maxlength="50" placeholder="Código" :aria-label="`Código del nuevo ${etiqueta}`" />
    <input v-model="nuevo.corta" class="field-input a-corta" maxlength="1000" placeholder="Descripción corta" />
    <input v-model="nuevo.comercial" class="field-input a-com" placeholder="Descripción comercial (se puede completar después)" />
    <button class="btn btn--primary" :disabled="!nuevo.codigo.trim() || !nuevo.corta.trim()">Agregar {{ etiqueta }}</button>
  </form>
</template>

<style scoped>
.alta { display: flex; gap: 8px; padding: 10px 8px; background: var(--color-surface-2); border-top: 1px solid var(--color-neutral-200); }
.a-cod { width: 110px; text-transform: uppercase; }
.a-corta { flex: 1; min-width: 0; }
.a-com { flex: 2; min-width: 0; }
</style>
