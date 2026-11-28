<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiListarClientes, apiCrearCliente, apiActualizarCliente, apiEliminarCliente } from '@/api/admin'
import type { Cliente } from '@/types'

const clientes = ref<Cliente[]>([])
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const nuevoNombre = ref('')
const showCrear = ref(false)
const editId = ref<number | null>(null)
const editNombre = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiListarClientes()
    clientes.value = data
  } catch {
    error.value = 'No se pudo cargar la lista.'
  } finally {
    loading.value = false
  }
}

async function crear() {
  if (!nuevoNombre.value.trim()) return
  saving.value = true
  try {
    await apiCrearCliente({ nombre: nuevoNombre.value.trim() })
    nuevoNombre.value = ''
    showCrear.value = false
    await cargar()
  } catch {
    alert('No se pudo crear el cliente.')
  } finally {
    saving.value = false
  }
}

async function guardarEdicion(id: number) {
  try {
    await apiActualizarCliente(id, { nombre: editNombre.value })
    editId.value = null
    await cargar()
  } catch {
    alert('No se pudo actualizar el cliente.')
  }
}

async function eliminar(id: number) {
  if (!confirm('¿Eliminar este cliente?')) return
  try {
    await apiEliminarCliente(id)
    await cargar()
  } catch {
    alert('No se pudo eliminar (puede tener cotizaciones asociadas).')
  }
}
</script>

<template>
  <div class="admin-section">
    <div class="section-header">
      <h1 class="section-title">Clientes</h1>
      <button class="btn btn--accent" @click="showCrear = !showCrear">+ Nuevo cliente</button>
    </div>

    <div v-if="showCrear" class="form-card">
      <div class="form-row">
        <label class="field">
          <span class="field-label">Nombre del cliente</span>
          <input v-model="nuevoNombre" type="text" class="field-input" placeholder="Empresa S.A." @keyup.enter="crear" />
        </label>
      </div>
      <div class="form-actions">
        <button class="btn btn--ghost" @click="showCrear = false; nuevoNombre = ''">Cancelar</button>
        <button class="btn btn--accent" :disabled="saving || !nuevoNombre.trim()" @click="crear">
          {{ saving ? 'Creando...' : 'Crear' }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
    <table v-else class="data-table">
      <thead>
        <tr><th>#</th><th>Nombre</th><th>Clientes finales</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="c in clientes" :key="c.id">
          <td class="td-id">{{ c.id }}</td>
          <td>
            <div v-if="editId === c.id" class="inline-edit">
              <input v-model="editNombre" type="text" class="field-input field-input--sm" @keyup.enter="guardarEdicion(c.id)" />
              <button class="btn btn--primary btn--sm" @click="guardarEdicion(c.id)">OK</button>
              <button class="btn btn--ghost btn--sm" @click="editId = null">✕</button>
            </div>
            <span v-else>{{ c.nombre }}</span>
          </td>
          <td class="td-cf">
            <span v-if="c.clientesFinales?.length" class="cf-list">
              {{ c.clientesFinales.map((cf) => cf.nombre).join(', ') }}
            </span>
            <span v-else class="td-na">—</span>
          </td>
          <td class="td-actions">
            <button class="btn-sm-link" @click="() => { editId = c.id; editNombre = c.nombre }">Editar</button>
            <button class="btn-sm-link btn-sm-link--warn" @click="eliminar(c.id)">Eliminar</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-6); }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.form-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); margin-bottom: var(--space-6); box-shadow: var(--shadow-sm); }
.form-row { display: flex; gap: var(--space-4); }
.field { display: flex; flex-direction: column; gap: var(--space-1); flex: 1; }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.form-actions { display: flex; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-4); }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.data-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.data-table th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.data-table td { padding: 12px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.td-id { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-disabled); width: 48px; }
.td-cf { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.cf-list { }
.td-na { color: var(--color-text-disabled); }
.td-actions { display: flex; gap: var(--space-3); }
.btn-sm-link { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); text-decoration: underline; }
.btn-sm-link--warn { color: var(--color-error); }
.inline-edit { display: flex; gap: var(--space-2); align-items: center; }
.field-input--sm { padding: 4px 8px; font-size: var(--font-size-sm); }
.btn--sm { padding: 4px 10px; font-size: var(--font-size-xs); }
</style>
