<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import { apiHistorialNomenclador } from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import type { CambioNomenclador } from '@/types'

const cambios = ref<CambioNomenclador[]>([])
const pagina = shallowRef(0)
const totalPaginas = shallowRef(1)

const errorCarga = shallowRef('')
const { nomenclador, estado } = useNomencladorAdmin()

async function cargar(p: number) {
  errorCarga.value = ''
  try {
    const { data } = await apiHistorialNomenclador(p)
    cambios.value = data.content
    pagina.value = p
    totalPaginas.value = Math.max(data.totalPages, 1)
  } catch {
    errorCarga.value = 'No se pudo cargar el historial.'
  }
}
// Cada cambio, publicación o vuelta a una versión recarga la planilla y suma una línea acá.
watch([nomenclador, estado], () => cargar(0), { immediate: true })

const ACCION: Record<string, string> = {
  alta: 'Alta', edicion: 'Edición', baja: 'Baja', reorden: 'Reorden',
  publicacion: 'Publicación', restauracion: 'Vuelta a una versión',
}
const fecha = (iso: string) => new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })

/** Campos que cambiaron entre el antes y el después, en una línea legible. */
function resumen(c: CambioNomenclador): string {
  if (c.accion !== 'edicion' || !c.antes || !c.despues) return ''
  const antes = JSON.parse(c.antes) as Record<string, unknown>
  const despues = JSON.parse(c.despues) as Record<string, unknown>
  return Object.keys(despues)
    .filter((k) => JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
    .join(', ')
}
</script>

<template>
  <section class="historial">
    <header class="cab">
      <h2>Historial de cambios</h2>
      <p>Quién cambió qué en el nomenclador. Las cotizaciones ya emitidas conservan el texto que tenían.</p>
    </header>
    <p v-if="errorCarga" class="vacio" role="alert">{{ errorCarga }}</p>
    <table>
      <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Sobre</th><th>Campos</th></tr></thead>
      <tbody>
        <tr v-for="c in cambios" :key="c.id">
          <td class="mono">{{ fecha(c.fecha) }}</td>
          <td>{{ c.usuario }}</td>
          <td>{{ ACCION[c.accion] ?? c.accion }}</td>
          <td><span class="entidad">{{ c.entidad }}</span> <code>{{ c.entidadId }}</code></td>
          <td class="campos">{{ resumen(c) }}</td>
        </tr>
        <tr v-if="!cambios.length"><td colspan="5" class="vacio">Todavía no hay cambios registrados.</td></tr>
      </tbody>
    </table>
    <nav v-if="totalPaginas > 1" class="pag">
      <button class="btn btn--ghost" :disabled="pagina === 0" @click="cargar(pagina - 1)">Anteriores</button>
      <span class="mono">{{ pagina + 1 }} / {{ totalPaginas }}</span>
      <button class="btn btn--ghost" :disabled="pagina + 1 >= totalPaginas" @click="cargar(pagina + 1)">Siguientes</button>
    </nav>
  </section>
</template>

<style scoped>
.historial { padding: var(--space-6); max-width: 980px; }
.cab h2 { font-size: 18px; }
.cab p { margin-top: 4px; color: var(--color-text-secondary); }
table { width: 100%; margin-top: var(--space-5); border-collapse: collapse; background: var(--color-surface); }
th { text-align: left; font-size: var(--font-size-xs); text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-secondary); }
th, td { padding: 8px 10px; border-bottom: 1px solid var(--color-neutral-200); font-size: var(--font-size-sm); }
.mono { font-family: var(--font-mono); white-space: nowrap; }
.entidad { color: var(--color-text-secondary); }
.campos { color: var(--color-text-secondary); }
.vacio { text-align: center; color: var(--color-text-secondary); padding: var(--space-6); }
.pag { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-top: var(--space-4); }
</style>
