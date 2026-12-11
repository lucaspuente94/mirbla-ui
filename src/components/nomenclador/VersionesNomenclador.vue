<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import { apiPublicaciones, apiRestaurarPublicacion } from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import type { PublicacionNomenclador } from '@/types'

const { guardar, estado } = useNomencladorAdmin()

const versiones = ref<PublicacionNomenclador[]>([])
const armada = shallowRef<number | null>(null)
const restaurada = shallowRef<number | null>(null)

const errorCarga = shallowRef('')

// Publicar desde la barra agrega una versión mientras esta lista está a la vista.
watch(() => estado.value?.ultima.id, async () => {
  errorCarga.value = ''
  restaurada.value = null
  try {
    versiones.value = (await apiPublicaciones()).data
  } catch {
    errorCarga.value = 'No se pudieron cargar las versiones.'
  }
}, { immediate: true })

const fecha = (iso: string) => new Date(iso).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })

async function restaurar(id: number) {
  if (armada.value !== id) {
    armada.value = id
    setTimeout(() => armada.value === id && (armada.value = null), 3000)
    return
  }
  armada.value = null
  if (await guardar(() => apiRestaurarPublicacion(id))) restaurada.value = id
}
</script>

<template>
  <section class="versiones">
    <header>
      <h2>Versiones publicadas</h2>
      <p>Volver a una versión la carga en el borrador: revisala y publicá para que la vean los cotizadores.</p>
    </header>
    <p v-if="errorCarga" class="error" role="alert">{{ errorCarga }}</p>
    <ul>
      <li v-for="(v, i) in versiones" :key="v.id">
        <span class="cuando">{{ fecha(v.fecha) }}</span>
        <span class="quien">{{ v.usuario }}</span>
        <span class="nota">{{ v.nota ?? '—' }}</span>
        <span v-if="i === 0" class="vigente">Vigente</span>
        <span v-if="restaurada === v.id" class="ok" role="status">Cargada en el borrador</span>
        <button v-else class="btn btn--ghost" :class="{ armada: armada === v.id }" @click="restaurar(v.id)">
          {{ armada === v.id ? '¿Reemplazar el borrador?' : i === 0 ? 'Descartar borrador' : 'Volver a esta versión' }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.versiones { padding: var(--space-6) var(--space-6) 0; }
h2 { font-size: 20px; }
header p { margin-top: 4px; color: var(--color-text-secondary); font-size: var(--font-size-sm); }
ul { margin-top: var(--space-4); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); max-height: 260px; overflow-y: auto; }
li { display: flex; align-items: center; gap: var(--space-3); padding: 8px 12px; font-size: var(--font-size-sm); }
li + li { border-top: 1px solid var(--color-neutral-200); }
.cuando { width: 150px; flex-shrink: 0; white-space: nowrap; font-family: var(--font-mono); font-size: var(--font-size-xs); }
.quien { width: 200px; overflow: hidden; text-overflow: ellipsis; color: var(--color-text-secondary); }
.nota { flex: 1; min-width: 0; }
.vigente { padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-success-light); color: var(--color-success); font-size: var(--font-size-xs); font-weight: 600; }
.ok { color: var(--color-success); font-weight: 600; }
.error { margin-top: var(--space-3); color: var(--color-error); font-size: var(--font-size-sm); }
.btn { padding: 4px 10px; font-size: var(--font-size-xs); }
.btn.armada { border-color: var(--color-error); color: var(--color-error); background: var(--color-error-light); }
</style>
