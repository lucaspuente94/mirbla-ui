<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiListarClientes, apiCrearCliente, apiActualizarCliente, apiEliminarCliente } from '@/api/admin'
import type { Cliente } from '@/types'

// ── Clientes ────────────────────────────────────────────────
const clientes = ref<Cliente[]>([])
const loadingC = ref(true)
const errorC = ref('')
const savingC = ref(false)
const nuevoC = ref('')
const showCrearC = ref(false)
const editIdC = ref<number | null>(null)
const editNombreC = ref('')

async function cargarClientes() {
  loadingC.value = true; errorC.value = ''
  try { clientes.value = (await apiListarClientes()).data }
  catch { errorC.value = 'No se pudo cargar la lista.' }
  finally { loadingC.value = false }
}

async function crearCliente() {
  if (!nuevoC.value.trim()) return
  savingC.value = true
  try { await apiCrearCliente({ razonSocial: nuevoC.value.trim() }); nuevoC.value = ''; showCrearC.value = false; await cargarClientes() }
  catch { alert('No se pudo crear el cliente.') }
  finally { savingC.value = false }
}

async function guardarCliente(id: number) {
  try { await apiActualizarCliente(id, { razonSocial: editNombreC.value }); editIdC.value = null; await cargarClientes() }
  catch { alert('No se pudo actualizar el cliente.') }
}

async function eliminarCliente(id: number) {
  if (!confirm('¿Eliminar este cliente?')) return
  try { await apiEliminarCliente(id); await cargarClientes() }
  catch { alert('No se pudo eliminar (puede tener cotizaciones asociadas).') }
}

onMounted(cargarClientes)
</script>

<template>
  <div class="admin-section">

    <!-- ── Clientes ── -->
    <div class="bloque">
      <div class="bloque-cab">
        <div>
          <h1 class="bloque-titulo">Clientes</h1>
          <p class="bloque-desc">Empresas que emiten la orden de compra a Mirbla.</p>
        </div>
        <button class="btn btn--primary btn--sm" @click="showCrearC = !showCrearC">+ Nuevo cliente</button>
      </div>

      <div v-if="showCrearC" class="form-card">
        <label class="field">
          <span class="field-label">Razón social</span>
          <input v-model="nuevoC" type="text" class="field-input" placeholder="Empresa S.A." @keyup.enter="crearCliente" />
        </label>
        <div class="form-actions">
          <button class="btn btn--ghost" @click="showCrearC = false; nuevoC = ''">Cancelar</button>
          <button class="btn btn--primary" :disabled="savingC || !nuevoC.trim()" @click="crearCliente">
            {{ savingC ? 'Creando…' : 'Crear' }}
          </button>
        </div>
      </div>

      <div v-if="loadingC" class="state-msg">Cargando…</div>
      <div v-else-if="errorC" class="state-msg state-msg--error">{{ errorC }}</div>
      <table v-else-if="clientes.length" class="data-table">
        <thead><tr><th>#</th><th>Razón social</th><th></th></tr></thead>
        <tbody>
          <tr v-for="c in clientes" :key="c.id">
            <td class="td-id">{{ c.id }}</td>
            <td>
              <div v-if="editIdC === c.id" class="inline-edit">
                <input v-model="editNombreC" type="text" class="field-input field-input--sm" @keyup.enter="guardarCliente(c.id)" />
                <button class="btn btn--primary btn--sm" @click="guardarCliente(c.id)">OK</button>
                <button class="btn btn--ghost btn--sm" @click="editIdC = null">✕</button>
              </div>
              <span v-else>{{ c.razonSocial }}</span>
            </td>
            <td class="td-actions">
              <button class="btn-link" @click="() => { editIdC = c.id; editNombreC = c.razonSocial }">Editar</button>
              <button class="btn-link btn-link--warn" @click="eliminarCliente(c.id)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="state-msg">Todavía no hay clientes. Creá el primero.</p>
    </div>

  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-10); }
.bloque { display: flex; flex-direction: column; gap: var(--space-4); }
.bloque-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
.bloque-titulo { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.bloque-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }
.form-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: var(--space-4); max-width: 480px; }
.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.form-actions { display: flex; justify-content: flex-end; gap: var(--space-3); }
.state-msg { padding: var(--space-6); color: var(--color-text-secondary); font-size: var(--font-size-sm); }
.state-msg--error { color: var(--color-error); }
.data-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.data-table th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.data-table td { padding: 12px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.data-table tr:last-child td { border-bottom: none; }
.td-id { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-disabled); width: 48px; }
.td-actions { display: flex; gap: var(--space-3); width: 120px; }
.btn-link { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); text-decoration: underline; }
.btn-link--warn { color: var(--color-error); }
.inline-edit { display: flex; gap: var(--space-2); align-items: center; }
.field-input--sm { padding: 4px 8px; font-size: var(--font-size-sm); }
.btn--sm { padding: 6px 12px; font-size: var(--font-size-xs); }
</style>
