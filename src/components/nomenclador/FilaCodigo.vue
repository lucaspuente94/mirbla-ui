<script setup lang="ts">
import { computed, reactive, shallowRef, useTemplateRef, watch } from 'vue'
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
  eliminar: () => Promise<boolean>
  reglas?: { texto: string; nota: string | null }[]
}>()
const emit = defineEmits<{ mover: [delta: -1 | 1]; foco: []; arrastre: []; soltar: [] }>()

const borrador = reactive({ codigo: '', corta: '', comercial: '', valor: '' })
const guardado = shallowRef(false)
const destino = shallowRef(false)
const borradoArmado = shallowRef(false)
const filaEl = useTemplateRef<HTMLTableRowElement>('filaEl')

const CAMPOS = ['codigo', 'corta', 'comercial', 'valor'] as const

function textos(f: Fila) {
  return {
    codigo: f.codigo,
    corta: f.descripcionCorta,
    comercial: f.descripcionComercial ?? '',
    valor: f.valorNumerico == null ? '' : String(f.valorNumerico),
  }
}

/** Lo último que se mandó a guardar: si la celda sigue igual, se acepta lo que devuelve el servidor. */
let enviado: Record<(typeof CAMPOS)[number], string> | null = null

watch(
  () => props.fila,
  (f, anterior) => {
    // Cada guardado recarga la planilla: una celda que se está escribiendo no se pisa con lo que vuelve del servidor.
    const deServidor = textos(f)
    const previo = anterior ? textos(anterior) : null
    for (const campo of CAMPOS) {
      const sinTocar = !previo || borrador[campo] === previo[campo] || borrador[campo] === enviado?.[campo]
      if (sinTocar) borrador[campo] = deServidor[campo]
    }
  },
  { immediate: true },
)

const modificada = computed(
  () =>
    borrador.codigo.trim().toUpperCase() !== props.fila.codigo ||
    borrador.corta !== props.fila.descripcionCorta ||
    borrador.comercial !== (props.fila.descripcionComercial ?? '') ||
    borrador.valor !== (props.fila.valorNumerico == null ? '' : String(props.fila.valorNumerico)),
)
const pendiente = computed(() => tienePendientes(borrador.comercial))

async function persistir(activo = props.fila.activo) {
  if (!borrador.corta.trim() || !borrador.codigo.trim()) return
  enviado = { ...borrador }
  const ok = await props.guardar({
    codigo: borrador.codigo.trim().toUpperCase(),
    descripcionCorta: borrador.corta,
    descripcionComercial: borrador.comercial || null,
    valorNumerico: borrador.valor === '' ? null : Number(borrador.valor),
    activo,
  })
  if (!ok) {
    // Lo que no se guardó sigue siendo del usuario: la próxima recarga no debe pisarlo.
    enviado = null
    return
  }
  guardado.value = true
  setTimeout(() => (guardado.value = false), 1600)
}

function alSalir() {
  if (modificada.value) persistir()
}

function empezarArrastre(e: DragEvent) {
  if (filaEl.value) e.dataTransfer?.setDragImage(filaEl.value, 12, 12)
  e.dataTransfer!.effectAllowed = 'move'
  emit('arrastre')
}

function soltar() {
  destino.value = false
  emit('soltar')
}

/** Borrar pide un segundo clic; si no llega en unos segundos se desarma. */
function pedirBorrado() {
  if (borradoArmado.value) return props.eliminar()
  borradoArmado.value = true
  setTimeout(() => (borradoArmado.value = false), 3000)
}
</script>

<template>
  <tr
    ref="filaEl"
    class="fila"
    :class="{ 'fila--inactiva': !fila.activo, 'fila--sel': seleccionada, 'fila--destino': destino }"
    @focusin="emit('foco')"
    @dragover.prevent="destino = true"
    @dragleave="destino = false"
    @drop.prevent="soltar"
  >
    <td class="c-cod">
      <div class="cod-linea">
        <span v-if="!primera || !ultima" class="asa" draggable="true" title="Arrastrar para ordenar" aria-hidden="true" @dragstart="empezarArrastre">⠿</span>
        <input v-model="borrador.codigo" class="cod" maxlength="50" aria-label="Código" @blur="alSalir" />
      </div>
      <span v-if="pendiente" class="marca" title="El texto tiene partes XXX para completar">a completar</span>
      <span v-for="r in reglas" :key="r.texto" class="marca marca--regla" :title="r.nota ?? undefined">{{ r.texto }}</span>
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
        <button class="ico ico--borrar" :class="{ armado: borradoArmado }" :title="borradoArmado ? 'Clic de nuevo para borrar' : 'Borrar'" @click="pedirBorrado">
          {{ borradoArmado ? '¿Borrar?' : '×' }}
        </button>
      </div>
    </td>
  </tr>
</template>

<style scoped>
.fila td { padding: 6px 8px; border-bottom: 1px solid var(--color-neutral-200); vertical-align: top; transition: background 200ms ease; }
.fila--sel td { background: var(--color-primary-light); }
.fila--inactiva { opacity: 0.55; }
.fila--destino td { box-shadow: inset 0 2px 0 var(--color-primary); }
.c-cod { width: 120px; }
.cod-linea { display: flex; align-items: center; gap: 2px; }
.asa { cursor: grab; color: var(--color-text-disabled); font-size: 14px; line-height: 1; padding: 4px 2px; user-select: none; }
.asa:active { cursor: grabbing; }
.cod {
  width: 100%; min-width: 0; padding: 5px 6px; border: 1px solid transparent; border-radius: var(--radius-sm); background: transparent;
  font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; text-transform: uppercase; color: var(--color-text-primary);
  outline: none; transition: border-color 150ms ease, background 150ms ease;
}
.cod:hover { border-color: var(--color-neutral-300); }
.cod:focus { border-color: var(--color-primary); background: var(--color-surface); }
.marca.marca--regla { background: var(--color-info-light); color: var(--color-info); text-transform: none; font-weight: 500; letter-spacing: 0; white-space: normal; }
.ico--borrar { color: var(--color-text-disabled); }
.ico--borrar:hover { color: var(--color-error); }
.ico--borrar.armado { width: auto; padding: 0 6px; background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-xs); font-weight: 600; }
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
.tick, .sin-guardar { font-size: var(--font-size-xs); margin-right: auto; white-space: nowrap; }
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
