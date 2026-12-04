<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiGetHistorial } from '@/api/cotizaciones'
import { ESTADO_LABELS } from '@/types'
import type { EventoHistorial } from '@/types'

const props = defineProps<{ cotizacionId: number }>()

const eventos = ref<EventoHistorial[]>([])
const estadoCarga = ref<'cargando' | 'listo' | 'error'>('cargando')

async function cargar() {
  estadoCarga.value = 'cargando'
  try {
    eventos.value = (await apiGetHistorial(props.cotizacionId)).data.reverse()
    estadoCarga.value = 'listo'
  } catch {
    estadoCarga.value = 'error'
  }
}
onMounted(cargar)
defineExpose({ cargar })

const fechaHora = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })

function titulo(e: EventoHistorial) {
  if (e.evento === 'creacion') return 'Armó la cotización'
  if (e.evento === 'modificacion') return 'La modificó'
  if (e.evento === 'toma') return 'La tomó para corregirla'
  if (e.evento === 'devolucion') {
    return e.detalle.destino === 'todos' ? 'La devolvió para cualquier técnico' : `La devolvió a ${e.detalle.destino ?? 'técnico'}`
  }
  if (e.estadoAnterior === 'en_revision' && e.estadoNuevo === 'pendiente_precio') return 'La reenvió a Comercial'
  if (e.estadoNuevo === 'pendiente_precio') return 'La envió a Comercial'
  if (e.estadoNuevo === 'en_proceso_comercial') return 'Empezó a cargar precios'
  if (e.estadoNuevo === 'lista_para_generar') return 'La marcó lista para generar'
  if (e.estadoNuevo === 'generada') return 'Generó la oferta'
  return e.estadoNuevo ? `Pasó a ${ESTADO_LABELS[e.estadoNuevo]}` : e.evento
}
</script>

<template>
  <p v-if="estadoCarga === 'cargando'" class="nota">Cargando historial…</p>
  <p v-else-if="estadoCarga === 'error'" class="nota" role="alert">
    No se pudo cargar el historial. <button class="btn--link" @click="cargar">Reintentar</button>
  </p>
  <ol v-else class="historial">
    <li v-for="(e, i) in eventos" :key="i" class="evento" :class="`evento--${e.evento}`" :style="{ '--i': i }">
      <span class="punto" aria-hidden="true"></span>
      <div>
        <p class="que"><strong>{{ e.usuario ?? 'Sistema' }}</strong> · {{ titulo(e) }}</p>
        <p v-if="e.detalle.motivo" class="extra">"{{ e.detalle.motivo }}"</p>
        <p v-if="e.detalle.items?.length" class="extra">Ítems a corregir: {{ e.detalle.items.join(', ') }}</p>
        <p v-if="e.detalle.comentario" class="extra">{{ e.detalle.comentario }}</p>
        <time class="cuando" :datetime="e.fecha">{{ fechaHora.format(new Date(e.fecha)) }}</time>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.nota { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.btn--link { color: var(--color-primary); font-weight: 600; text-decoration: underline; }
.historial { margin: 0; padding: 0; list-style: none; }
.evento { position: relative; display: flex; gap: var(--space-3); padding-bottom: var(--space-4); animation: entra 240ms var(--ease-enter) backwards; animation-delay: calc(min(var(--i), 8) * 30ms); }
.evento:last-child { padding-bottom: 0; }
.evento:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 14px; bottom: 0; width: 2px; background: var(--color-neutral-200); }
.punto { flex-shrink: 0; width: 12px; height: 12px; margin-top: 4px; border-radius: 50%; background: var(--color-primary); }
.evento--devolucion .punto { background: var(--color-warning); }
.evento--modificacion .punto, .evento--toma .punto { background: var(--color-accent); }
.que { margin: 0; font-size: var(--font-size-sm); }
.extra { margin: 2px 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: pre-line; }
.cuando { display: block; margin-top: 2px; font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-disabled); }
@keyframes entra { from { opacity: 0; transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) { .evento { animation: none; } }
</style>
