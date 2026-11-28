<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiListarParametrias, apiActualizarParametria } from '@/api/admin'
import type { Parametria } from '@/types'

const parametrias = ref<Parametria[]>([])
const loading = ref(true)
const error = ref('')
const editId = ref<number | null>(null)
const editValor = ref('')
const saving = ref(false)

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiListarParametrias()
    parametrias.value = data
  } catch {
    error.value = 'No se pudo cargar los parámetros.'
  } finally {
    loading.value = false
  }
}

async function guardar(id: number) {
  saving.value = true
  try {
    await apiActualizarParametria(id, editValor.value)
    editId.value = null
    await cargar()
  } catch {
    alert('No se pudo actualizar el parámetro.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="admin-section">
    <div class="section-header">
      <h1 class="section-title">Parámetros del sistema</h1>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
    <table v-else class="data-table">
      <thead>
        <tr><th>Clave</th><th>Valor</th><th>Descripción</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="p in parametrias" :key="p.id">
          <td><code class="clave-code">{{ p.clave }}</code></td>
          <td>
            <div v-if="editId === p.id" class="inline-edit">
              <input v-model="editValor" type="text" class="field-input field-input--sm" @keyup.enter="guardar(p.id)" />
              <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardar(p.id)">OK</button>
              <button class="btn btn--ghost btn--sm" @click="editId = null">✕</button>
            </div>
            <span v-else class="valor-text">{{ p.valor }}</span>
          </td>
          <td class="td-desc">{{ p.descripcion ?? '—' }}</td>
          <td>
            <button v-if="editId !== p.id" class="btn-sm-link" @click="() => { editId = p.id; editValor = p.valor }">Editar</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); }
.section-header { margin-bottom: var(--space-6); }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.data-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.data-table th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.data-table td { padding: 12px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.clave-code { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.valor-text { font-family: var(--font-mono); font-size: var(--font-size-sm); }
.td-desc { color: var(--color-text-secondary); font-size: var(--font-size-xs); max-width: 320px; }
.btn-sm-link { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); text-decoration: underline; }
.inline-edit { display: flex; gap: var(--space-2); align-items: center; }
.field-input--sm { padding: 4px 8px; font-size: var(--font-size-sm); font-family: var(--font-mono); }
.btn--sm { padding: 4px 10px; font-size: var(--font-size-xs); }
</style>
