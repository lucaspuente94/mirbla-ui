<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { apiListarUsuarios, apiCrearUsuario, apiCambiarEstadoUsuario, apiCambiarRoles, apiCambiarPasswordAdmin } from '@/api/admin'
import type { UsuarioAdmin, Rol } from '@/types'

const ROLES: Rol[] = ['ADMIN', 'TECNICO', 'COMERCIAL', 'GESTOR']
const ROL_LABEL: Record<Rol, string> = { ADMIN: 'Admin', TECNICO: 'Técnico', COMERCIAL: 'Comercial', GESTOR: 'Gestor' }

const usuarios = ref<UsuarioAdmin[]>([])
const loading = ref(true)
const error = ref('')
const saving = ref(false)

const busqueda = ref('')
const filtroRol = ref<Rol | ''>('')

const showCrear = ref(false)
const nuevo = ref({ nombre: '', email: '', roles: ['TECNICO'] as Rol[] })
const tempPasswordInfo = ref<{ nombre: string; password: string } | null>(null)

const editId = ref<number | null>(null)
const editRoles = ref<Rol[]>([])

const editPwdId = ref<number | null>(null)
const editPwd = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await apiListarUsuarios()
    usuarios.value = data
  } catch {
    error.value = 'No se pudo cargar la lista.'
  } finally {
    loading.value = false
  }
}

const usuariosFiltrados = computed(() => {
  let lista = usuarios.value
  if (filtroRol.value) {
    lista = lista.filter((u) => u.roles?.includes(filtroRol.value as Rol))
  }
  const q = busqueda.value.trim().toLowerCase()
  if (q) lista = lista.filter((u) => u.nombre.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  return lista
})

function abrirCrear(rol?: Rol) {
  nuevo.value = { nombre: '', email: '', roles: rol ? [rol] : ['TECNICO'] }
  tempPasswordInfo.value = null
  showCrear.value = true
}

function toggleNuevoRol(rol: Rol) {
  const idx = nuevo.value.roles.indexOf(rol)
  if (idx >= 0) nuevo.value.roles.splice(idx, 1)
  else nuevo.value.roles.push(rol)
}

async function crear() {
  saving.value = true
  try {
    const { data } = await apiCrearUsuario(nuevo.value)
    tempPasswordInfo.value = { nombre: data.nombre, password: data.passwordGenerado }
    nuevo.value = { nombre: '', email: '', roles: ['TECNICO'] }
    showCrear.value = false
    await cargar()
  } catch (e: any) {
    error.value = e?.response?.data?.error ?? 'No se pudo crear el usuario.'
  } finally {
    saving.value = false
  }
}

async function cambiarRoles(id: number) {
  try {
    await apiCambiarRoles(id, editRoles.value)
    editId.value = null
    await cargar()
  } catch (e: any) {
    error.value = e?.response?.data?.error ?? 'No se pudo cambiar los roles.'
  }
}

async function cambiarPassword(id: number) {
  if (!editPwd.value.trim()) return
  if (editPwd.value.length < 8) {
    error.value = 'La contraseña tiene que tener al menos 8 caracteres.'
    return
  }
  error.value = ''
  try {
    await apiCambiarPasswordAdmin(id, editPwd.value)
    editPwdId.value = null
    editPwd.value = ''
  } catch {
    error.value = 'No se pudo cambiar la contraseña.'
  }
}

async function toggleActivo(u: UsuarioAdmin) {
  try {
    await apiCambiarEstadoUsuario(u.id, !u.activo)
    await cargar()
  } catch (e: any) {
    error.value = e?.response?.data?.error ?? 'No se pudo actualizar el usuario.'
  }
}

async function copiarPassword(password: string) {
  await navigator.clipboard.writeText(password).catch(() => undefined)
}
</script>

<template>
  <div class="admin-section">
    <div class="section-header">
      <h1 class="section-title">Usuarios</h1>
      <div class="header-actions">
        <button class="btn btn--ghost btn--sm" @click="abrirCrear('TECNICO')">+ Técnico</button>
        <button class="btn btn--ghost btn--sm" @click="abrirCrear('COMERCIAL')">+ Comercial</button>
        <button class="btn btn--ghost btn--sm" @click="abrirCrear('GESTOR')">+ Gestor</button>
        <button class="btn btn--accent" @click="abrirCrear()">+ Nuevo usuario</button>
      </div>
    </div>

    <div v-if="tempPasswordInfo" class="password-box" role="alert">
      <div class="password-box-header">
        <span class="password-box-title">Usuario <strong>{{ tempPasswordInfo.nombre }}</strong> creado</span>
        <button class="btn-cerrar-box" @click="tempPasswordInfo = null">×</button>
      </div>
      <p class="password-box-desc">Compartí el password temporal con el usuario. No se puede recuperar después de cerrar este aviso.</p>
      <div class="password-display">
        <code class="password-code">{{ tempPasswordInfo.password }}</code>
        <button class="btn btn--ghost btn--sm" @click="copiarPassword(tempPasswordInfo.password)">Copiar</button>
      </div>
    </div>

    <div v-if="showCrear" class="form-card">
      <h3 class="form-title">Nuevo usuario</h3>
      <div class="form-row">
        <label class="field">
          <span class="field-label">Nombre</span>
          <input v-model="nuevo.nombre" type="text" class="field-input" placeholder="Juan García" />
        </label>
        <label class="field">
          <span class="field-label">Email / Usuario</span>
          <input v-model="nuevo.email" type="text" class="field-input" placeholder="juan o juan@empresa.com" />
        </label>
        <div class="field">
          <span class="field-label">Roles</span>
          <div class="roles-check">
            <label v-for="r in ROLES" :key="r" class="role-check-item">
              <input type="checkbox" :value="r" :checked="nuevo.roles.includes(r)" @change="toggleNuevoRol(r)" />
              {{ ROL_LABEL[r] }}
            </label>
          </div>
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn--ghost" @click="showCrear = false">Cancelar</button>
        <button class="btn btn--accent" :disabled="saving || !nuevo.nombre || !nuevo.email || !nuevo.roles.length" @click="crear">
          {{ saving ? 'Creando...' : 'Crear usuario' }}
        </button>
      </div>
    </div>

    <div class="filtros-bar">
      <input v-model="busqueda" type="search" class="field-input busqueda-input" placeholder="Buscar por nombre o email..." />
      <select v-model="filtroRol" class="field-input filtro-rol">
        <option value="">Todos los roles</option>
        <option v-for="r in ROLES" :key="r" :value="r">{{ ROL_LABEL[r] }}</option>
      </select>
    </div>

    <div v-if="error" class="state-msg state-msg--error">{{ error }}</div>
    <div v-if="loading" class="state-msg">Cargando...</div>
    <table v-else class="data-table">
      <thead>
        <tr><th>Nombre</th><th>Email</th><th>Roles</th><th>Estado</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="u in usuariosFiltrados" :key="u.id">
          <td>{{ u.nombre }}</td>
          <td><code class="email-code">{{ u.email }}</code></td>
          <td>
            <div v-if="editId === u.id" class="inline-edit-roles">
              <label v-for="r in ROLES" :key="r" class="role-check-item">
                <input type="checkbox" :value="r" :checked="editRoles.includes(r)"
                  @change="editRoles.includes(r) ? editRoles.splice(editRoles.indexOf(r),1) : editRoles.push(r)" />
                {{ ROL_LABEL[r] }}
              </label>
              <button class="btn btn--primary btn--sm" @click="cambiarRoles(u.id)">OK</button>
              <button class="btn btn--ghost btn--sm" @click="editId = null">✕</button>
            </div>
            <div v-else class="roles-badges">
              <span v-for="r in (u.roles ?? [])" :key="r" class="rol-badge">{{ ROL_LABEL[r] }}</span>
            </div>
          </td>
          <td><span :class="['estado-dot', u.activo ? 'estado-dot--activo' : 'estado-dot--inactivo']">{{ u.activo ? 'Activo' : 'Inactivo' }}</span></td>
          <td class="td-actions">
            <button class="btn-sm-link" @click="() => { editId = u.id; editRoles = [...(u.roles ?? [])] }">Roles</button>
            <div v-if="editPwdId === u.id" class="inline-edit">
              <input v-model="editPwd" type="text" class="field-input field-input--sm" placeholder="nueva contraseña" />
              <button class="btn btn--primary btn--sm" @click="cambiarPassword(u.id)">OK</button>
              <button class="btn btn--ghost btn--sm" @click="editPwdId = null; editPwd = ''">✕</button>
            </div>
            <button v-else class="btn-sm-link" @click="() => { editPwdId = u.id; editPwd = '' }">Contraseña</button>
            <button class="btn-sm-link btn-sm-link--warn" @click="toggleActivo(u)">{{ u.activo ? 'Deshabilitar' : 'Habilitar' }}</button>
          </td>
        </tr>
        <tr v-if="!usuariosFiltrados.length && !loading">
          <td colspan="5" class="td-empty">Sin usuarios para los filtros aplicados.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.admin-section { padding: var(--space-8); }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-6); flex-wrap: wrap; gap: var(--space-3); }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.header-actions { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
.password-box { background: var(--color-success-light); border: 1px solid var(--color-success); border-radius: var(--radius-lg); padding: var(--space-4) var(--space-5); margin-bottom: var(--space-5); }
.password-box-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-2); }
.password-box-title { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-success); }
.btn-cerrar-box { font-size: 18px; color: var(--color-success); line-height: 1; }
.password-box-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-bottom: var(--space-3); }
.password-display { display: flex; align-items: center; gap: var(--space-3); background: var(--color-surface); border-radius: var(--radius-md); padding: var(--space-2) var(--space-3); border: 1px solid var(--color-neutral-200); }
.password-code { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 700; flex: 1; }
.form-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); margin-bottom: var(--space-5); box-shadow: var(--shadow-sm); }
.form-title { font-size: var(--font-size-base); font-weight: 700; margin-bottom: var(--space-4); }
.form-row { display: flex; gap: var(--space-4); flex-wrap: wrap; }
.field { display: flex; flex-direction: column; gap: var(--space-1); flex: 1; min-width: 180px; }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.form-actions { display: flex; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-4); }
.roles-check { display: flex; gap: var(--space-3); flex-wrap: wrap; padding: 6px 0; }
.role-check-item { display: flex; align-items: center; gap: 5px; font-size: var(--font-size-sm); cursor: pointer; }
.filtros-bar { display: flex; gap: var(--space-3); margin-bottom: var(--space-4); flex-wrap: wrap; }
.busqueda-input { flex: 1; min-width: 200px; }
.filtro-rol { width: 160px; }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); margin-bottom: var(--space-4); }
.data-table { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.data-table th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.data-table td { padding: 12px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.email-code { font-family: var(--font-mono); font-size: var(--font-size-xs); }
.roles-badges { display: flex; gap: 4px; flex-wrap: wrap; }
.rol-badge { display: inline-block; padding: 2px 10px; border-radius: var(--radius-full); font-size: var(--font-size-xs); font-weight: 600; background: var(--color-primary-light); color: var(--color-primary); }
.estado-dot { font-size: var(--font-size-xs); font-weight: 600; }
.estado-dot--activo { color: var(--color-success); }
.estado-dot--inactivo { color: var(--color-text-disabled); }
.td-actions { display: flex; gap: var(--space-3); align-items: center; flex-wrap: wrap; }
.td-empty { text-align: center; color: var(--color-text-disabled); padding: var(--space-8); font-size: var(--font-size-sm); }
.btn-sm-link { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); text-decoration: underline; }
.btn-sm-link--warn { color: var(--color-error); }
.inline-edit { display: flex; gap: var(--space-2); align-items: center; }
.inline-edit-roles { display: flex; gap: var(--space-2); align-items: center; flex-wrap: wrap; }
.field-input--sm { padding: 4px 8px; font-size: var(--font-size-sm); width: 160px; }
.btn--sm { padding: 4px 10px; font-size: var(--font-size-xs); }
</style>
