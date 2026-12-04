<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import { tienePendientes } from '@/composables/useNomencladorAdmin'
import type { CodigoPayload } from '@/api/admin'

interface Fila {
  codigo: string
  descripcionCorta: string
  descripcionComercial: string | null
  valorNumerico: number | null
  activo: boolean
}

const props = defineProps<{
  fila: Fila
  primera: boolean
  ultima: boolean
  seleccionada: boolean
  guardar: (payload: CodigoPayload) => Promise<boolean>
}>()
const emit = defineEmits<{ mover: [delta: -1 | 1]; foco: [] }>()

const borrador = reactive({ corta: '', comercial: '', valor: '' })
const guardado = shallowRef(false)

watch(
  () => props.fila,
  (f) => {
    borrador.corta = f.descripcionCorta
    borrador.comercial = f.descripcionComercial ?? ''
    borrador.valor = f.valorNumerico == null ? '' : String(f.valorNumerico)
  },
  { immediate: true },
)

const modificada = computed(
  () =>
    borrador.corta !== props.fila.descripcionCorta ||
    borrador.comercial !== (props.fila.descripcionComercial ?? '') ||
    borrador.valor !== (props.fila.valorNumerico == null ? '' : String(props.fila.valorNumerico)),
)
const pendiente = computed(() => tienePendientes(borrador.comercial))

async function persistir(activo = props.fila.activo) {
  if (!borrador.corta.trim()) return
  const ok = await props.guardar({
    descripcionCorta: borrador.corta,
    descripcionComercial: borrador.comercial || null,
    valorNumerico: borrador.valor === '' ? null : Number(borrador.valor),
    activo,
  })
  if (!ok) return
  guardado.value = true
  setTimeout(() => (guardado.value = false), 1600)
}

function alSalir() {
  if (modificada.value) persistir()
}
</script>

<template>
  <tr class="fila" :class="{ 'fila--inactiva': !fila.activo, 'fila--sel': seleccionada }" @focusin="emit('foco')">
    <td class="c-cod">
      <code>{{ fila.codigo }}</code>
      <span v-if="pendiente" class="marca" title="El texto tiene partes XXX para completar">a completar</span>
    </td>
    <td class="c-corta">
      <textarea v-model="borrador.corta" rows="2" aria-label="Descripción corta" @blur="alSalir"></textarea>
    </td>
    <td class="c-com">
      <textarea v-model="borrador.comercial" rows="2" aria-label="Descripción comercial" @blur="alSalir"></textarea>
    </td>
    <td class="c-val">
      <input v-model="borrador.valor" type="number" aria-label="Valor numérico" @blur="alSalir" />
    </td>
    <td class="c-acc">
      <slot />
      <div class="acciones">
        <Transition name="tick">
          <span v-if="guardado" class="tick" role="status">Guardado</span>
          <span v-else-if="modificada" class="sin-guardar">Sin guardar</span>
        </Transition>
        <button class="ico" :disabled="primera" title="Subir" @click="emit('mover', -1)">↑</button>
        <button class="ico" :disabled="ultima" title="Bajar" @click="emit('mover', 1)">↓</button>
        <label class="switch" :title="fila.activo ? 'Activo: se ofrece al cotizar' : 'Inactivo: no se ofrece'">
          <input type="checkbox" :checked="fila.activo" @change="persistir(!fila.activo)" />
          <span class="track"><span class="thumb"></span></span>
        </label>
      </div>
    </td>
  </tr>
</template>

<style scoped>
.fila td { padding: 6px 8px; border-bottom: 1px solid var(--color-neutral-200); vertical-align: top; transition: background 200ms ease; }
.fila--sel td { background: var(--color-primary-light); }
.fila--inactiva { opacity: 0.55; }
.c-cod { width: 96px; white-space: nowrap; }
.c-cod code { font-weight: 600; font-size: var(--font-size-sm); }
.marca {
  display: block; margin-top: 4px; width: fit-content; padding: 1px 6px; border-radius: var(--radius-sm);
  font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;
  background: var(--color-warning-light); color: var(--color-warning);
}
.c-corta { width: 26%; }
.c-val { width: 78px; }
.c-acc { width: 190px; }
textarea, input[type='number'] {
  width: 100%; padding: 5px 7px; border: 1px solid transparent; border-radius: var(--radius-sm);
  background: transparent; font: inherit; font-size: var(--font-size-sm); line-height: 1.45; color: var(--color-text-primary);
  resize: vertical; outline: none; transition: border-color 150ms ease, background 150ms ease;
}
textarea { field-sizing: content; min-height: 2.9em; max-height: 14em; }
input[type='number'] { font-family: var(--font-mono); text-align: right; }
textarea:hover, input[type='number']:hover { border-color: var(--color-neutral-300); }
textarea:focus, input[type='number']:focus { border-color: var(--color-primary); background: var(--color-surface); }
.acciones { display: flex; align-items: center; justify-content: flex-end; gap: 6px; min-height: 26px; }
.ico {
  width: 24px; height: 24px; border-radius: var(--radius-sm); color: var(--color-text-secondary);
  transition: background 150ms ease, transform 120ms var(--ease-enter);
}
.ico:hover:not(:disabled) { background: var(--color-neutral-200); }
.ico:active:not(:disabled) { transform: scale(0.94); }
.ico:disabled { opacity: 0.25; cursor: default; }
.tick, .sin-guardar { font-size: var(--font-size-xs); margin-right: auto; }
.tick { color: var(--color-success); font-weight: 600; }
.sin-guardar { color: var(--color-warning); }
.tick-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.tick-leave-active { transition: opacity 120ms ease; }
.tick-enter-from { opacity: 0; transform: translateY(3px); }
.tick-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .tick-enter-active, .tick-leave-active, .ico, .fila td { transition: none; }
}
</style>
