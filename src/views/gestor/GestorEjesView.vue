<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiGetEjes, apiEliminarValorEje, apiCrearValorEje, apiPlaceholdersDesconocidos } from '@/api/admin'
import { mensajeDeError } from '@/api/errores'

interface ValorEje {
  id: string
  orden: number
  codigo: string
  etiqueta: string
  descripcion?: string
}

interface Eje {
  id: string
  nombre: string
  descripcion?: string
  default?: string
  valores?: ValorEje[]
}

// ── Estado ────────────────────────────────────────────────
const ejes = ref<Eje[]>([])
const loading = ref(true)
const errorCarga = ref('')
const ejeSeleccionado = ref<Eje | null>(null)

// Nuevo valor
const showNuevoValor = ref(false)
const nuevoValor = ref({ codigo: '', etiqueta: '', descripcion: '' })
const savingNuevo = ref(false)
const errorNuevo = ref('')

// Eliminar
const eliminandoId = ref<string | null>(null)
const errorEliminar = ref('')
const avisoNuevo = ref('')

onMounted(cargar)

async function cargar() {
  loading.value = true
  errorCarga.value = ''
  try {
    const { data } = await apiGetEjes()
    ejes.value = (Array.isArray(data) ? data : []).map((e: any): Eje => ({
      id: e.id,
      nombre: e.nombre,
      descripcion: e.descripcion ?? undefined,
      default: e.valorDefaultId ?? undefined,
      valores: (e.valores ?? []).map((v: any): ValorEje => ({
        id: v.id,
        orden: v.orden ?? 0,
        codigo: v.codigoCorto ?? v.id,
        etiqueta: v.etiqueta,
        descripcion: v.textoComercial ?? undefined,
      })),
    }))
  } catch {
    errorCarga.value = 'No se pudo cargar los ejes.'
  } finally {
    loading.value = false
  }
}

function seleccionarEje(eje: Eje) {
  ejeSeleccionado.value = eje
  showNuevoValor.value = false
  nuevoValor.value = { codigo: '', etiqueta: '', descripcion: '' }
  errorNuevo.value = ''
  errorEliminar.value = ''
  avisoNuevo.value = ''
}

async function eliminarValor(valor: ValorEje) {
  const eje = ejeSeleccionado.value
  if (!eje) return
  if (!window.confirm(`¿Eliminar el valor «${valor.etiqueta}»? Deja de ofrecerse en las cotizaciones nuevas.`)) return
  eliminandoId.value = valor.id
  errorEliminar.value = ''
  try {
    await apiEliminarValorEje(eje.id, valor.id)
    if (eje.valores) {
      eje.valores = eje.valores.filter((v) => v.id !== valor.id)
    }
  } catch (e) {
    errorEliminar.value = mensajeDeError(e, 'No se pudo eliminar el valor.')
  } finally {
    eliminandoId.value = null
  }
}

async function agregarValor() {
  const eje = ejeSeleccionado.value
  if (!eje || !nuevoValor.value.codigo.trim() || !nuevoValor.value.etiqueta.trim()) return
  const codigo = nuevoValor.value.codigo.trim().toUpperCase().replace(/\s+/g, '_')
  // El código forma parte de la dirección con la que después se edita o elimina el valor.
  if (!/^[A-Z0-9_.-]+$/.test(codigo)) {
    errorNuevo.value = 'El código solo puede tener letras, números, punto, guion y guion bajo.'
    return
  }
  if (eje.valores?.some((v) => v.codigo.toUpperCase() === codigo)) {
    errorNuevo.value = `Ya hay un valor con el código ${codigo}.`
    return
  }
  savingNuevo.value = true
  errorNuevo.value = ''
  avisoNuevo.value = ''
  try {
    const id = `${eje.id}:${codigo}`
    const etiqueta = nuevoValor.value.etiqueta.trim()
    const descripcion = nuevoValor.value.descripcion.trim()
    await apiCrearValorEje(eje.id, {
      id,
      etiqueta,
      codigoCorto: codigo,
      textoComercial: descripcion || null,
      textoDraft: false,
      subCodigo: null,
      condicion: null,
      orden: Math.max(-1, ...(eje.valores ?? []).map((v) => v.orden)) + 1,
    })
    if (!eje.valores) eje.valores = []
    await cargar()
    ejeSeleccionado.value = ejes.value.find((e) => e.id === eje.id) ?? null
    nuevoValor.value = { codigo: '', etiqueta: '', descripcion: '' }
    showNuevoValor.value = false
    if (descripcion.includes('{')) {
      const { data } = await apiPlaceholdersDesconocidos([descripcion])
      if (data.length) avisoNuevo.value = `Se agregó, pero ${data.join(', ')} no coincide con ningún dato del catálogo y va a salir impreso tal cual en la oferta.`
    }
  } catch (e) {
    errorNuevo.value = mensajeDeError(e, 'No se pudo agregar el valor.')
  } finally {
    savingNuevo.value = false
  }
}
</script>

<template>
  <div class="gestor-section">
    <div class="section-header">
      <h1 class="section-title">Todas las opciones</h1>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="errorCarga" class="state-msg state-msg--error">{{ errorCarga }}</div>
    <div v-else class="ejes-layout">
      <!-- Tabla de ejes -->
      <div class="ejes-panel">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Default</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="eje in ejes"
              :key="eje.id"
              class="eje-row"
              :class="{ 'eje-row--active': ejeSeleccionado?.id === eje.id }"
              @click="seleccionarEje(eje)"
              role="button"
              tabindex="0"
              :aria-selected="ejeSeleccionado?.id === eje.id"
              @keydown.enter="seleccionarEje(eje)"
              @keydown.space.prevent="seleccionarEje(eje)"
            >
              <td><code class="mono">{{ eje.id }}</code></td>
              <td class="td-nombre">{{ eje.nombre }}</td>
              <td><span class="text-muted">{{ eje.descripcion ?? '—' }}</span></td>
              <td><code class="mono mono--sm">{{ eje.default ?? '—' }}</code></td>
            </tr>
          </tbody>
        </table>
        <div v-if="!ejes.length" class="state-msg">Sin ejes configurados.</div>
      </div>

      <!-- Panel de valores -->
      <div class="valores-panel">
        <div v-if="!ejeSeleccionado" class="estado-vacio">
          <p>Seleccioná un eje para ver sus valores.</p>
        </div>
        <div v-else class="valores-editor">
          <div class="valores-header">
            <h2 class="valores-titulo">{{ ejeSeleccionado.nombre }}</h2>
            <button class="btn btn--accent" @click="showNuevoValor = !showNuevoValor">
              + Agregar valor
            </button>
          </div>

          <!-- Formulario nuevo valor -->
          <div v-if="showNuevoValor" class="nuevo-valor-form">
            <div class="form-row-3">
              <div class="field">
                <label class="field-label">Código</label>
                <input v-model="nuevoValor.codigo" type="text" class="field-input" placeholder="ej: FA-125" maxlength="20" />
              </div>
              <div class="field">
                <label class="field-label">Etiqueta</label>
                <input v-model="nuevoValor.etiqueta" type="text" class="field-input" placeholder="ej: FA 125" maxlength="200" />
              </div>
              <div class="field">
                <label class="field-label">Texto para la oferta</label>
                <input v-model="nuevoValor.descripcion" type="text" class="field-input" placeholder="Opcional" />
              </div>
            </div>
            <p v-if="errorNuevo" class="error-msg">{{ errorNuevo }}</p>
            <div class="form-actions">
              <button class="btn btn--ghost" @click="showNuevoValor = false">Cancelar</button>
              <button
                class="btn btn--primary"
                :disabled="savingNuevo || !nuevoValor.codigo.trim() || !nuevoValor.etiqueta.trim()"
                @click="agregarValor"
              >
                {{ savingNuevo ? 'Agregando...' : 'Agregar' }}
              </button>
            </div>
          </div>

          <p v-if="errorEliminar" class="error-msg" role="alert">{{ errorEliminar }}</p>
          <p v-if="avisoNuevo" class="error-msg" role="status">{{ avisoNuevo }}</p>

          <!-- Tabla de valores -->
          <div v-if="ejeSeleccionado.valores?.length">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Etiqueta</th>
                  <th>Texto para la oferta</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="v in ejeSeleccionado.valores" :key="v.id">
                  <td><code class="mono">{{ v.codigo }}</code></td>
                  <td>{{ v.etiqueta }}</td>
                  <td class="text-muted">{{ v.descripcion ?? '—' }}</td>
                  <td class="td-actions">
                    <button
                      class="btn-eliminar-row"
                      :disabled="eliminandoId === v.id"
                      @click="eliminarValor(v)"
                      :aria-label="`Eliminar valor ${v.etiqueta}`"
                    >
                      {{ eliminandoId === v.id ? '...' : '×' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="state-msg-sm">Este eje no tiene valores cargados.</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gestor-section { padding: var(--space-8); height: 100%; display: flex; flex-direction: column; }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-4); }
.section-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }

.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.state-msg-sm { padding: var(--space-5); color: var(--color-text-disabled); font-size: var(--font-size-sm); }

.ejes-layout { flex: 1; display: flex; gap: var(--space-5); overflow: hidden; min-height: 0; }

.ejes-panel {
  width: 460px; flex-shrink: 0; overflow-y: auto;
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); box-shadow: var(--shadow-sm);
}

.data-table { width: 100%; border-collapse: collapse; }
.data-table th {
  text-align: left; padding: 10px 14px;
  font-size: var(--font-size-xs); font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--color-text-disabled);
  background: var(--color-neutral-50);
  border-bottom: 1px solid var(--color-neutral-200);
  position: sticky; top: 0;
}
.data-table td { padding: 10px 14px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }

.eje-row { cursor: pointer; transition: background 0.1s; }
.eje-row:hover { background: var(--color-neutral-50); }
.eje-row--active { background: var(--color-primary-light); }
.eje-row:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }

.td-nombre { font-weight: 500; }

.mono { font-family: var(--font-mono); font-size: 12px; color: var(--color-primary); }
.mono--sm { font-size: 11px; color: var(--color-text-secondary); }
.text-muted { color: var(--color-text-disabled); }

.valores-panel {
  flex: 1; overflow-y: auto;
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); padding: var(--space-5); box-shadow: var(--shadow-sm);
}

.estado-vacio { display: flex; align-items: center; justify-content: center; height: 100%; color: var(--color-text-disabled); font-size: var(--font-size-sm); }

.valores-editor { display: flex; flex-direction: column; gap: var(--space-4); }
.valores-header { display: flex; align-items: center; justify-content: space-between; }
.valores-titulo { font-size: var(--font-size-lg); font-weight: 700; }

.nuevo-valor-form {
  background: var(--color-neutral-50); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-md); padding: var(--space-4);
  display: flex; flex-direction: column; gap: var(--space-3);
}
.form-row-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--space-3); }
.form-actions { display: flex; justify-content: flex-end; gap: var(--space-3); }

.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }

.td-actions { width: 40px; text-align: center; }
.btn-eliminar-row {
  width: 24px; height: 24px; border-radius: var(--radius-sm);
  font-size: 15px; line-height: 1; color: var(--color-text-disabled);
  transition: background 0.1s, color 0.1s;
}
.btn-eliminar-row:hover:not(:disabled) { background: var(--color-error-light); color: var(--color-error); }
.btn-eliminar-row:disabled { opacity: 0.5; }

.error-msg { font-size: var(--font-size-sm); color: var(--color-error); font-weight: 500; }
</style>
