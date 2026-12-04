<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import { cabeceraGuardada, construirCotizacionGuardada } from '@/domain/documento.js'
import type { CotizacionGuardada } from '@/types'

const props = defineProps<{ guardada: CotizacionGuardada; abierta: boolean }>()
const emit = defineEmits<{ cerrar: [] }>()

const escala = ref(0.75)
const pdfDoc = ref<{ totalPaginas: number } | null>(null)
const botonCerrar = ref<HTMLButtonElement | null>(null)

const documento = computed(() => construirCotizacionGuardada(props.guardada, cabeceraGuardada(props.guardada)))
const paginas = computed(() => pdfDoc.value?.totalPaginas ?? 2)
const alturaEscalada = computed(() => `calc(${paginas.value} * 1123px * var(--s) + ${(paginas.value - 1) * 20}px)`)

// Quien la abre recupera el foco al cerrarla.
let abiertaDesde: HTMLElement | null = null
watch(() => props.abierta, async (abierta) => {
  if (!abierta) return abiertaDesde?.focus()
  abiertaDesde = document.activeElement as HTMLElement | null
  await nextTick()
  botonCerrar.value?.focus()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="hoja">
  <div v-if="abierta" class="hoja-fondo" @click.self="emit('cerrar')" @keydown.esc="emit('cerrar')">
    <aside class="hoja" role="dialog" aria-modal="true" aria-label="Documento de la oferta técnica">
      <header class="hoja-cab">
        <strong>Oferta técnica · {{ paginas }} páginas</strong>
        <div class="zoom" role="group" aria-label="Zoom">
          <button v-for="z in [0.55, 0.75, 1]" :key="z" class="zoom-btn" :class="{ activo: escala === z }" @click="escala = z">{{ Math.round(z * 100) }}%</button>
        </div>
        <button ref="botonCerrar" class="btn btn--ghost" @click="emit('cerrar')">Cerrar</button>
      </header>
      <div class="hoja-cuerpo">
        <div class="escala-fuera" :style="{ height: alturaEscalada, '--s': escala }">
          <div class="escala-dentro"><PdfDocument ref="pdfDoc" :cotizacion="documento" /></div>
        </div>
      </div>
    </aside>
  </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.hoja-fondo { position: fixed; inset: 0; z-index: 1000; display: flex; justify-content: flex-end; background: rgba(22, 27, 38, 0.5); }
.hoja { width: min(920px, 100vw); height: 100%; display: flex; flex-direction: column; background: var(--color-neutral-200); box-shadow: var(--shadow-xl); }
.hoja-cab { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); font-size: var(--font-size-sm); }
.hoja-cab strong { flex: 1; }
.hoja-cuerpo { flex: 1; overflow: auto; padding: var(--space-6); }
.zoom { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); }
.zoom-btn { padding: 5px 10px; border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn.activo { background: var(--color-surface); color: var(--color-text-primary); box-shadow: var(--shadow-sm); }
.escala-fuera { width: calc(794px * var(--s)); margin: 0 auto; position: relative; }
.escala-dentro { position: absolute; top: 0; left: 0; transform: scale(var(--s)); transform-origin: top left; width: 794px; pointer-events: none; transition: transform 200ms var(--ease-move); }
.escala-dentro :deep(.pdf-page) { box-shadow: 0 6px 28px rgba(22, 27, 38, 0.18); margin-bottom: 20px; }

.hoja-enter-active { transition: opacity 300ms var(--ease-enter); }
.hoja-leave-active { transition: opacity 250ms ease; }
.hoja-enter-active .hoja { transition: transform 500ms var(--ease-drawer); }
.hoja-leave-active .hoja { transition: transform 250ms var(--ease-drawer); }
.hoja-enter-from, .hoja-leave-to { opacity: 0; }
.hoja-enter-from .hoja, .hoja-leave-to .hoja { transform: translateX(100%); }
@media (prefers-reduced-motion: reduce) {
  .escala-dentro, .hoja-enter-active .hoja, .hoja-leave-active .hoja { transition: none; }
  .hoja-enter-from .hoja, .hoja-leave-to .hoja { transform: none; }
}
</style>
