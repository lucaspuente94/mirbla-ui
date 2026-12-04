<script setup lang="ts">
import { ref, computed, onMounted, shallowRef } from 'vue'
import { useCatalogoStore } from '@/stores/catalogo'
import type { OpcionSistemaApi } from '@/types'
import { apiPatchOpcionSistema, apiEliminarOpcionSistema, apiCrearOpcionSistema } from '@/api/admin'

const store = useCatalogoStore()

onMounted(async () => {
  if (!store.cargado) await store.cargar()
})

async function recargar() {
  store.invalidar()
  await store.cargar()
}

// ── Selección ──────────────────────────────────────────────
const posSelId = ref<string | null>(null)
const nodoSelId = ref<string | null>(null)

const posicionSel = computed(() =>
  posSelId.value ? store.opcionSistemaPorId?.(posSelId.value) ?? null : null
)
const nodoSel = computed(() =>
  nodoSelId.value ? store.opcionSistemaPorId?.(nodoSelId.value) ?? null : null
)

function selPos(id: string) {
  posSelId.value = id
  nodoSelId.value = null
  editForm.value = {}
  modoEdit.value = null
}

function selNodo(nodo: OpcionSistemaApi) {
  nodoSelId.value = nodo.id
  editForm.value = {
    etiqueta: nodo.etiqueta,
    textoPdf: nodo.textoPdf ?? '',
    valorNumerico: nodo.valorNumerico ?? '',
    activo: nodo.activo,
  }
  modoEdit.value = 'editar'
}

// ── Edición ────────────────────────────────────────────────
const modoEdit = ref<'editar' | 'nuevo' | null>(null)
const editForm = ref<Record<string, unknown>>({})
const saving = shallowRef(false)
const guardadoOk = shallowRef(false)
const errGuardado = shallowRef('')

// Formulario nuevo nodo
const nuevoForm = ref({ codigo: '', etiqueta: '', textoPdf: '', valorNumerico: '' })

function abrirNuevo(padre: OpcionSistemaApi) {
  nodoSelId.value = padre.id
  nuevoForm.value = { codigo: '', etiqueta: '', textoPdf: '', valorNumerico: '' }
  modoEdit.value = 'nuevo'
  errGuardado.value = ''
}

async function guardarEdicion() {
  if (!nodoSel.value) return
  saving.value = true; errGuardado.value = ''; guardadoOk.value = false
  try {
    const cambios: Record<string, unknown> = {
      etiqueta: editForm.value.etiqueta,
      textoPdf: editForm.value.textoPdf || null,
      activo: editForm.value.activo,
    }
    const vn = editForm.value.valorNumerico
    cambios.valorNumerico = vn !== '' && vn != null ? Number(vn) : null
    await apiPatchOpcionSistema(nodoSel.value.id, cambios)
    guardadoOk.value = true
    setTimeout(() => { guardadoOk.value = false }, 2000)
    await recargar()
  } catch { errGuardado.value = 'No se pudo guardar.' }
  finally { saving.value = false }
}

async function guardarNuevo(padre: OpcionSistemaApi) {
  if (!nuevoForm.value.codigo.trim() || !nuevoForm.value.etiqueta.trim()) return
  saving.value = true; errGuardado.value = ''
  try {
    const nivelHijo = (padre.nivel + 1) as 2 | 3
    const idHijo = padre.id + '.' + nuevoForm.value.codigo.trim().toUpperCase()
    const hermanosOrden = padre.hijos?.length ?? 0
    await apiCrearOpcionSistema({
      id: idHijo,
      padreId: padre.id,
      posicion: padre.posicion,
      nivel: nivelHijo,
      nombreClave: null,
      codigo: nuevoForm.value.codigo.trim().toUpperCase(),
      etiqueta: nuevoForm.value.etiqueta.trim(),
      textoPdf: nuevoForm.value.textoPdf || null,
      valorNumerico: nuevoForm.value.valorNumerico !== '' ? Number(nuevoForm.value.valorNumerico) : null,
      orden: hermanosOrden,
      activo: true,
    })
    modoEdit.value = null
    await recargar()
  } catch { errGuardado.value = 'No se pudo crear.' }
  finally { saving.value = false }
}

async function desactivar(nodo: OpcionSistemaApi) {
  saving.value = true; errGuardado.value = ''
  try {
    await apiEliminarOpcionSistema(nodo.id)
    nodoSelId.value = null; modoEdit.value = null
    await recargar()
  } catch { errGuardado.value = 'No se pudo desactivar.' }
  finally { saving.value = false }
}
</script>

<template>
  <div class="nom-layout">

    <!-- Panel izquierdo: posiciones P1–P16 -->
    <aside class="nom-side">
      <div class="nom-side-head">
        <h2 class="nom-side-title">Nomenclador</h2>
        <p class="nom-side-sub">16 posiciones · códigos · sub-códigos</p>
      </div>

      <div v-if="store.cargando" class="side-msg">Cargando…</div>

      <ul v-else class="pos-list">
        <li v-for="pos in store.opcionesSistema" :key="pos.id">
          <button
            class="pos-btn"
            :class="{ activo: posSelId === pos.id }"
            @click="selPos(pos.id)"
          >
            <span class="pos-num">P{{ pos.posicion }}</span>
            <span class="pos-etiqueta">{{ pos.etiqueta }}</span>
            <span class="pos-clave">{{ pos.nombreClave }}</span>
            <span class="pos-count">{{ pos.hijos?.length ?? 0 }}</span>
          </button>
        </li>
      </ul>
    </aside>

    <!-- Panel central: tabla de códigos de la posición seleccionada -->
    <section class="nom-tabla" v-if="posicionSel">
      <div class="nom-tabla-head">
        <div>
          <h3 class="nom-tabla-title">P{{ posicionSel.posicion }} · {{ posicionSel.etiqueta }}</h3>
          <p class="nom-tabla-sub">nombreClave: <code>{{ posicionSel.nombreClave }}</code></p>
        </div>
      </div>

      <table class="tabla">
        <thead>
          <tr>
            <th>Código</th>
            <th>Etiqueta</th>
            <th>Sub-opciones</th>
            <th>Valor num.</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="n2 in posicionSel.hijos" :key="n2.id">
            <!-- Fila nivel 2 -->
            <tr class="fila-n2" :class="{ seleccionada: nodoSelId === n2.id, inactivo: !n2.activo }">
              <td><code class="cod">{{ n2.codigo }}</code></td>
              <td class="td-etiqueta">{{ n2.etiqueta }}</td>
              <td class="td-sub">
                <span v-if="n2.hijos?.length" class="sub-chips">
                  <span v-for="n3 in n2.hijos" :key="n3.id" class="sub-chip" :class="{ inactivo: !n3.activo }" @click="selNodo(n3)">{{ n3.codigo }}</span>
                </span>
                <button v-if="n2.nivel < 3" class="btn-agregar-sub" @click="abrirNuevo(n2)" title="Agregar sub-código">+</button>
              </td>
              <td class="td-num">{{ n2.valorNumerico ?? '—' }}</td>
              <td><span class="tag-estado" :class="n2.activo ? 'activo' : 'inactivo'">{{ n2.activo ? 'activo' : 'inactivo' }}</span></td>
              <td class="td-actions">
                <button class="btn-edit" @click="selNodo(n2)" title="Editar">
                  <svg viewBox="0 0 16 16" fill="none"><path d="M11 2l3 3-9 9H2v-3L11 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                </button>
              </td>
            </tr>
            <!-- Filas nivel 3 expandidas -->
            <tr v-for="n3 in n2.hijos" :key="n3.id" class="fila-n3" :class="{ seleccionada: nodoSelId === n3.id, inactivo: !n3.activo }">
              <td class="td-indent"><code class="cod cod--sub">{{ n3.codigo }}</code></td>
              <td class="td-etiqueta">{{ n3.etiqueta }}</td>
              <td></td>
              <td class="td-num">{{ n3.valorNumerico ?? '—' }}</td>
              <td><span class="tag-estado" :class="n3.activo ? 'activo' : 'inactivo'">{{ n3.activo ? 'activo' : 'inactivo' }}</span></td>
              <td class="td-actions">
                <button class="btn-edit" @click="selNodo(n3)" title="Editar">
                  <svg viewBox="0 0 16 16" fill="none"><path d="M11 2l3 3-9 9H2v-3L11 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                </button>
              </td>
            </tr>
          </template>
        </tbody>
      </table>

      <!-- Agregar código nivel 2 -->
      <button class="btn-agregar-raiz" @click="abrirNuevo(posicionSel)">
        <svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        Agregar código
      </button>
    </section>

    <section v-else-if="!posSelId" class="nom-vacio">
      <p>Seleccioná una posición para ver sus opciones.</p>
    </section>

    <!-- Panel derecho: editor del nodo seleccionado -->
    <aside class="nom-edit" v-if="modoEdit">

      <!-- Editar nodo existente -->
      <template v-if="modoEdit === 'editar' && nodoSel">
        <div class="edit-head">
          <h3 class="edit-title">Editar</h3>
          <code class="edit-id">{{ nodoSel.id }}</code>
        </div>

        <div class="field">
          <label class="field-label">Etiqueta <span class="field-hint">(se muestra como chip)</span></label>
          <input v-model="editForm.etiqueta" type="text" class="field-input" />
        </div>

        <div class="field">
          <label class="field-label">Texto PDF <span class="field-hint">(bloque en la oferta)</span></label>
          <textarea :value="(editForm.textoPdf as string) ?? ''" @input="editForm.textoPdf = ($event.target as HTMLTextAreaElement).value" class="field-input" rows="4" placeholder="Texto comercial que aparece en la sección del ítem…"></textarea>
        </div>

        <div class="field">
          <label class="field-label">Valor numérico <span class="field-hint">(P1=nBombas, P8=litros)</span></label>
          <input :value="(editForm.valorNumerico as string | number | null) ?? ''" @input="editForm.valorNumerico = ($event.target as HTMLInputElement).value" type="number" class="field-input" placeholder="opcional" />
        </div>

        <label class="field-switch">
          <input type="checkbox" v-model="editForm.activo" />
          <span>Activo</span>
        </label>

        <div class="edit-actions">
          <button class="btn btn--primary" :disabled="saving" @click="guardarEdicion">Guardar</button>
          <button class="btn btn--ghost btn--danger btn--sm" :disabled="saving" @click="desactivar(nodoSel)">Desactivar</button>
          <button class="btn btn--ghost" @click="modoEdit = null; nodoSelId = null">Cancelar</button>
        </div>
        <span v-if="guardadoOk" class="ok-msg">✓ Guardado</span>
        <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
      </template>

      <!-- Nuevo hijo -->
      <template v-if="modoEdit === 'nuevo' && nodoSel">
        <div class="edit-head">
          <h3 class="edit-title">Nuevo código</h3>
          <code class="edit-id">hijo de {{ nodoSel.id }}</code>
        </div>

        <div class="field">
          <label class="field-label">Código <span class="field-hint">(ej.: TS6, TQ1000)</span></label>
          <input v-model="nuevoForm.codigo" type="text" class="field-input field-input--mono" placeholder="CODIGO" style="text-transform:uppercase" />
        </div>

        <div class="field">
          <label class="field-label">Etiqueta</label>
          <input v-model="nuevoForm.etiqueta" type="text" class="field-input" placeholder="Nombre que ve el vendedor" />
        </div>

        <div class="field">
          <label class="field-label">Texto PDF</label>
          <textarea v-model="nuevoForm.textoPdf" class="field-input" rows="3" placeholder="Opcional…"></textarea>
        </div>

        <div class="field">
          <label class="field-label">Valor numérico</label>
          <input v-model="nuevoForm.valorNumerico" type="number" class="field-input" placeholder="opcional" />
        </div>

        <div class="edit-actions">
          <button class="btn btn--primary" :disabled="saving || !nuevoForm.codigo.trim() || !nuevoForm.etiqueta.trim()" @click="guardarNuevo(nodoSel)">Crear</button>
          <button class="btn btn--ghost" @click="modoEdit = null">Cancelar</button>
        </div>
        <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
      </template>
    </aside>

  </div>
</template>

<style scoped>
.nom-layout {
  display: grid;
  grid-template-columns: 220px 1fr 320px;
  height: 100vh;
  overflow: hidden;
  gap: 1px;
  background: var(--color-neutral-200);
}

/* ── Sidebar posiciones ── */
.nom-side {
  background: var(--color-surface);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.nom-side-head {
  padding: var(--space-5) var(--space-4) var(--space-3);
  border-bottom: 1px solid var(--color-neutral-200);
}
.nom-side-title { font-size: var(--font-size-md); font-weight: 700; }
.nom-side-sub { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 2px; }

.pos-list { flex: 1; overflow-y: auto; padding: var(--space-2) 0; list-style: none; }
.pos-btn {
  width: 100%; display: grid; grid-template-columns: 32px 1fr auto; align-items: center;
  gap: 6px; padding: 8px var(--space-4); text-align: left; font-size: var(--font-size-sm);
  transition: background 150ms ease;
}
.pos-btn:hover { background: var(--color-neutral-50); }
.pos-btn.activo { background: var(--color-primary-light); }
.pos-num { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.pos-etiqueta { font-weight: 500; color: var(--color-text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pos-clave { display: none; }
.pos-count { font-family: var(--font-mono); font-size: 11px; color: var(--color-text-disabled); background: var(--color-neutral-100); border-radius: 999px; padding: 1px 7px; }

/* ── Tabla de códigos ── */
.nom-tabla {
  background: var(--color-background);
  overflow-y: auto;
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.nom-tabla-head { display: flex; align-items: flex-start; justify-content: space-between; }
.nom-tabla-title { font-size: var(--font-size-lg); font-weight: 700; }
.nom-tabla-sub { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 2px; }

.tabla { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.tabla th { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); padding: 6px 10px; border-bottom: 2px solid var(--color-neutral-200); text-align: left; }
.tabla td { padding: 7px 10px; border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.fila-n2 { background: var(--color-surface); }
.fila-n2.seleccionada td { background: var(--color-primary-light); }
.fila-n3 { background: var(--color-neutral-50); }
.fila-n3.seleccionada td { background: var(--color-primary-light); }
.fila-n2.inactivo, .fila-n3.inactivo { opacity: 0.45; }

.cod { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 700; color: var(--color-accent); background: var(--color-neutral-100); padding: 2px 6px; border-radius: 4px; }
.cod--sub { margin-left: 20px; color: var(--color-text-secondary); }
.td-indent { padding-left: 24px; }
.td-etiqueta { max-width: 220px; }
.td-num { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.td-actions { width: 36px; text-align: right; }

.sub-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.sub-chip { font-family: var(--font-mono); font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--color-neutral-100); border: 1px solid var(--color-neutral-200); cursor: pointer; transition: background 150ms ease; }
.sub-chip:hover { background: var(--color-neutral-200); }
.sub-chip.inactivo { opacity: 0.4; }
.td-sub { display: flex; align-items: center; gap: 6px; }

.tag-estado { font-size: 10px; padding: 2px 7px; border-radius: 999px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
.tag-estado.activo { background: #d1fae5; color: #065f46; }
.tag-estado.inactivo { background: var(--color-neutral-100); color: var(--color-text-disabled); }

.btn-edit { width: 28px; height: 28px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); transition: background 150ms ease, color 150ms ease; }
.btn-edit svg { width: 13px; height: 13px; }
.btn-edit:hover { background: var(--color-neutral-100); color: var(--color-primary); }
.btn-agregar-sub { font-size: 16px; font-weight: 700; color: var(--color-text-disabled); line-height: 1; padding: 2px 6px; border-radius: 4px; transition: color 150ms ease, background 150ms ease; }
.btn-agregar-sub:hover { color: var(--color-primary); background: var(--color-primary-light); }

.btn-agregar-raiz {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 600;
  color: var(--color-primary); border: 1.5px dashed var(--color-primary); transition: background 150ms ease;
}
.btn-agregar-raiz svg { width: 14px; height: 14px; }
.btn-agregar-raiz:hover { background: var(--color-primary-light); }

.nom-vacio { background: var(--color-background); display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); font-size: var(--font-size-sm); }

/* ── Editor lateral ── */
.nom-edit {
  background: var(--color-surface);
  border-left: 1px solid var(--color-neutral-200);
  padding: var(--space-6);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.edit-head { display: flex; flex-direction: column; gap: 4px; }
.edit-title { font-size: var(--font-size-md); font-weight: 700; }
.edit-id { font-size: var(--font-size-xs); color: var(--color-text-secondary); }

.field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: var(--font-size-xs); font-weight: 700; color: var(--color-text-secondary); }
.field-hint { font-weight: 400; color: var(--color-text-disabled); margin-left: 4px; }
.field-input { padding: 8px 10px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-sm); font-family: inherit; outline: none; transition: border-color 150ms ease; resize: vertical; }
.field-input:focus { border-color: var(--color-primary); }
.field-input--mono { font-family: var(--font-mono); }

.field-switch { display: flex; align-items: center; gap: 8px; font-size: var(--font-size-sm); font-weight: 600; cursor: pointer; }

.edit-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.btn { padding: 8px 16px; border-radius: var(--radius-md); font-weight: 600; font-size: var(--font-size-sm); transition: background 150ms ease; }
.btn--primary { background: var(--color-primary); color: #fff; }
.btn--primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.btn--primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn--ghost { border: 1.5px solid var(--color-neutral-300); color: var(--color-text-secondary); background: var(--color-surface); }
.btn--ghost:hover { background: var(--color-neutral-100); }
.btn--danger { color: var(--color-error); border-color: var(--color-error); }
.btn--danger:hover { background: #fef2f2; }
.btn--sm { padding: 6px 12px; font-size: var(--font-size-xs); }

.ok-msg { font-size: var(--font-size-xs); color: var(--color-success); font-weight: 600; }
.err-msg { font-size: var(--font-size-xs); color: var(--color-error); font-weight: 600; }

.side-msg { padding: var(--space-4); font-size: var(--font-size-sm); color: var(--color-text-secondary); }
</style>
