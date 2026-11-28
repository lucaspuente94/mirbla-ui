<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiGetCatalogoAdmin } from '@/api/admin'
import NodoCatalogoItem from '@/components/admin/NodoCatalogoItem.vue'
import type { NodoCatalogo } from '@/types'

const arbol = ref<NodoCatalogo[]>([])
const loading = ref(true)
const error = ref('')
const nodoSeleccionado = ref<NodoCatalogo | null>(null)

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiGetCatalogoAdmin()
    const raw = data as unknown as { tipos?: { id: number; nombre: string; descripcion?: string; plantillas?: { id: string; nombre: string; descripcion?: string }[] }[] }
    const tipos = Array.isArray(data) ? data as NodoCatalogo[] : (raw?.tipos ?? []).map((t) => ({
      id: String(t.id),
      tipo: 'tipo' as const,
      nombre: t.nombre,
      datos: { descripcion: t.descripcion },
      hijos: (t.plantillas ?? []).map((p) => ({
        id: p.id,
        tipo: 'plantilla' as const,
        nombre: p.nombre,
        datos: { descripcion: p.descripcion },
      })),
    }))
    arbol.value = tipos
  } catch {
    error.value = 'No se pudo cargar el catálogo.'
  } finally {
    loading.value = false
  }
}

function seleccionar(nodo: NodoCatalogo) {
  nodoSeleccionado.value = nodo
}

const tipoLabel: Record<string, string> = {
  tipo: 'Tipo', familia: 'Familia', modelo: 'Modelo', plantilla: 'Plantilla',
}
</script>

<template>
  <div class="admin-section">
    <div class="section-header">
      <h1 class="section-title">Catálogo de ítems</h1>
      <span class="section-note">Consulta del árbol. La edición de bajo nivel se realiza vía API o migraciones Flyway.</span>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
    <div v-else class="catalogo-layout">
      <!-- Árbol -->
      <div class="arbol-panel">
        <div v-if="!arbol.length" class="state-msg">Sin datos.</div>
        <NodoCatalogoItem
          v-for="nodo in arbol"
          :key="nodo.id"
          :nodo="nodo"
          :seleccionado="nodoSeleccionado?.id ?? null"
          @seleccionar="seleccionar"
        />
      </div>

      <!-- Detalle del nodo seleccionado -->
      <div class="detalle-panel">
        <div v-if="!nodoSeleccionado" class="state-msg">Seleccioná un nodo para ver sus datos.</div>
        <div v-else>
          <h3 class="detalle-titulo">{{ nodoSeleccionado.nombre }}</h3>
          <div class="detalle-tipo">{{ tipoLabel[nodoSeleccionado.tipo] ?? nodoSeleccionado.tipo }}</div>
          <div class="detalle-id"><code>{{ nodoSeleccionado.id }}</code></div>
          <div v-if="nodoSeleccionado.datos" class="detalle-datos">
            <pre>{{ JSON.stringify(nodoSeleccionado.datos, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); height: 100%; display: flex; flex-direction: column; }
.section-header { margin-bottom: var(--space-6); }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.section-note { font-size: var(--font-size-xs); color: var(--color-text-disabled); display: block; margin-top: var(--space-1); }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.catalogo-layout { flex: 1; display: flex; gap: var(--space-6); overflow: hidden; min-height: 0; }
.arbol-panel { width: 320px; flex-shrink: 0; overflow-y: auto; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-4); box-shadow: var(--shadow-sm); }
.detalle-panel { flex: 1; overflow-y: auto; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); box-shadow: var(--shadow-sm); }
.detalle-titulo { font-size: var(--font-size-lg); font-weight: 700; margin-bottom: var(--space-2); }
.detalle-tipo { font-size: var(--font-size-xs); font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); margin-bottom: var(--space-1); }
.detalle-id code { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-primary); }
.detalle-datos { margin-top: var(--space-4); }
.detalle-datos pre { font-family: var(--font-mono); font-size: 11px; background: var(--color-neutral-50); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: var(--space-4); overflow-x: auto; white-space: pre-wrap; }
</style>
