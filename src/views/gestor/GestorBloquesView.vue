<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { apiGetBloques, apiGuardarTextoBloque, varianteBase } from '@/api/admin'

interface Bullet {
  nivel: 1 | 2 | 3
  texto: string
  flags?: string[]
}

interface Bloque {
  id: string
  codigo: string
  nombre: string
  tipo: string
  parrafos?: string[]
  bullets?: Bullet[]
  origen: { id: string; variantes?: Array<{ id: number }> }
}

// ── Estado lista ──────────────────────────────────────────
const bloques = ref<Bloque[]>([])
const loading = ref(true)
const errorCarga = ref('')
const busqueda = ref('')

// ── Estado editor ─────────────────────────────────────────
const bloqueSeleccionado = ref<Bloque | null>(null)
const saving = ref(false)
const errorGuardar = ref('')
const guardadoOk = ref(false)

// Formulario local
const editorNombre = ref('')
const editorCodigo = ref('')
const editorTipo = ref('descripcion')
const editorParrafos = ref<string[]>([])
const editorBullets = ref<Bullet[]>([])

onMounted(cargar)

async function traerBloques(): Promise<Bloque[]> {
  const { data } = await apiGetBloques()
  return (Array.isArray(data) ? data : []).map((b: any): Bloque => {
    const base = varianteBase<any>(b.variantes)
    return {
      id: b.id,
      codigo: b.id,
      nombre: b.titulo ?? '',
      tipo: b.tipoBloque ?? '',
      parrafos: base?.parrafos ?? [],
      bullets: (base?.bullets ?? []).map((v: any): Bullet => ({ nivel: v.n ?? 1, texto: v.t ?? '', flags: v.flags })),
      origen: b,
    }
  })
}

async function cargar() {
  loading.value = true
  errorCarga.value = ''
  try {
    bloques.value = await traerBloques()
  } catch {
    errorCarga.value = 'No se pudo cargar los bloques.'
  } finally {
    loading.value = false
  }
}

const bloquesFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return bloques.value
  return bloques.value.filter(
    (b) =>
      b.nombre.toLowerCase().includes(q) ||
      b.codigo.toLowerCase().includes(q)
  )
})

function cargarEnEditor(bloque: Bloque) {
  bloqueSeleccionado.value = bloque
  editorNombre.value = bloque.nombre
  editorCodigo.value = bloque.codigo
  editorTipo.value = bloque.tipo
  editorParrafos.value = bloque.parrafos ? [...bloque.parrafos] : []
  editorBullets.value = bloque.bullets ? bloque.bullets.map((b) => ({ ...b })) : []
  errorGuardar.value = ''
  guardadoOk.value = false
}

watch(bloqueSeleccionado, (b) => {
  if (!b) {
    editorNombre.value = ''
    editorCodigo.value = ''
    editorTipo.value = 'descripcion'
    editorParrafos.value = []
    editorBullets.value = []
  }
})

async function guardar() {
  const bloque = bloqueSeleccionado.value
  if (!bloque) return
  saving.value = true
  errorGuardar.value = ''
  guardadoOk.value = false
  try {
    await apiGuardarTextoBloque(bloque.origen, {
      titulo: editorNombre.value,
      tipoBloque: editorTipo.value || undefined,
      parrafos: editorParrafos.value.filter((p) => p.trim()),
      bullets: editorBullets.value.filter((b) => b.texto.trim()).map((b) => ({ n: b.nivel, t: b.texto, flags: b.flags })),
    })
    const idGuardado = bloque.id
    bloques.value = await traerBloques()
    const recargado = bloques.value.find((b) => b.id === idGuardado)
    if (recargado) cargarEnEditor(recargado)
    guardadoOk.value = true
    setTimeout(() => { guardadoOk.value = false }, 2500)
  } catch {
    errorGuardar.value = 'No se pudo guardar. Intentá de nuevo.'
  } finally {
    saving.value = false
  }
}

// ── Párrafos ──────────────────────────────────────────────
function agregarParrafo() {
  editorParrafos.value.push('')
}

function eliminarParrafo(idx: number) {
  editorParrafos.value.splice(idx, 1)
}

// ── Bullets ───────────────────────────────────────────────
function agregarBullet() {
  editorBullets.value.push({ nivel: 1, texto: '' })
}

function eliminarBullet(idx: number) {
  editorBullets.value.splice(idx, 1)
}

const TIPO_OPTIONS = [
  { value: 'datos_tecnicos', label: 'Datos técnicos' },
  { value: 'descripcion', label: 'Descripción' },
  { value: 'condicion', label: 'Condición' },
  { value: 'nota', label: 'Nota' },
]

const NIVEL_OPTIONS: Array<{ value: 1 | 2 | 3; label: string }> = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
]
</script>

<template>
  <div class="gestor-section">
    <div class="section-header">
      <h1 class="section-title">Textos de la oferta</h1>
    </div>

    <div v-if="loading" class="state-msg">Cargando...</div>
    <div v-else-if="errorCarga" class="state-msg state-msg--error">{{ errorCarga }}</div>
    <div v-else class="bloques-layout">
      <!-- Lista de bloques -->
      <div class="lista-panel">
        <div class="busqueda-wrap">
          <input
            v-model="busqueda"
            type="search"
            class="field-input busqueda-input"
            placeholder="Buscar por nombre o código..."
            aria-label="Buscar bloque"
          />
        </div>
        <div class="lista-scroll">
          <div v-if="!bloquesFiltrados.length" class="state-msg-sm">Sin resultados.</div>
          <button
            v-for="b in bloquesFiltrados"
            :key="b.id"
            class="bloque-row"
            :class="{ 'bloque-row--active': bloqueSeleccionado?.id === b.id }"
            @click="cargarEnEditor(b)"
          >
            <span class="bloque-codigo">{{ b.codigo }}</span>
            <span class="bloque-nombre">{{ b.nombre }}</span>
            <span class="tipo-badge">{{ b.tipo }}</span>
          </button>
        </div>
      </div>

      <!-- Editor de bloque -->
      <div class="editor-panel">
        <div v-if="!bloqueSeleccionado" class="estado-vacio">
          <p>Seleccioná un bloque para editarlo.</p>
        </div>
        <div v-else class="editor">
          <div class="editor-top">
            <div class="field">
              <label class="field-label">Nombre</label>
              <input v-model="editorNombre" type="text" class="field-input" />
            </div>
            <div class="field">
              <label class="field-label">Código</label>
              <input v-model="editorCodigo" type="text" class="field-input" readonly />
            </div>
            <div class="field">
              <label class="field-label">Tipo</label>
              <select v-model="editorTipo" class="field-input">
                <option v-for="opt in TIPO_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- Párrafos -->
          <section class="editor-seccion">
            <div class="seccion-header">
              <h3 class="seccion-titulo">Párrafos</h3>
              <button class="btn-add" @click="agregarParrafo" aria-label="Agregar párrafo">+ Párrafo</button>
            </div>
            <div v-if="!editorParrafos.length" class="seccion-vacia">Sin párrafos.</div>
            <div v-for="(_, idx) in editorParrafos" :key="idx" class="parrafo-row">
              <textarea
                v-model="editorParrafos[idx]"
                class="field-input field-textarea"
                rows="2"
                :placeholder="`Párrafo ${idx + 1}`"
                :aria-label="`Párrafo ${idx + 1}`"
              />
              <button class="btn-eliminar" @click="eliminarParrafo(idx)" :aria-label="`Eliminar párrafo ${idx + 1}`">×</button>
            </div>
          </section>

          <!-- Bullets -->
          <section class="editor-seccion">
            <div class="seccion-header">
              <h3 class="seccion-titulo">Viñetas</h3>
              <button class="btn-add" @click="agregarBullet" aria-label="Agregar viñeta">+ Viñeta</button>
            </div>
            <div v-if="!editorBullets.length" class="seccion-vacia">Sin viñetas.</div>
            <div v-for="(bullet, idx) in editorBullets" :key="idx" class="bullet-row">
              <select v-model="editorBullets[idx].nivel" class="field-input nivel-select" :aria-label="`Nivel viñeta ${idx + 1}`">
                <option v-for="n in NIVEL_OPTIONS" :key="n.value" :value="n.value">Niv. {{ n.label }}</option>
              </select>
              <input
                v-model="editorBullets[idx].texto"
                type="text"
                class="field-input bullet-texto"
                :placeholder="`Texto viñeta ${idx + 1}`"
                :aria-label="`Texto viñeta ${idx + 1}`"
              />
              <button class="btn-eliminar" @click="eliminarBullet(idx)" :aria-label="`Eliminar viñeta ${idx + 1}`">×</button>
            </div>
          </section>

          <p v-if="errorGuardar" class="error-msg">{{ errorGuardar }}</p>
          <p v-if="guardadoOk" class="ok-msg">Guardado correctamente.</p>

          <div class="editor-actions">
            <button class="btn btn--primary" :disabled="saving || !editorNombre" @click="guardar">
              {{ saving ? 'Guardando...' : 'Guardar bloque' }}
            </button>
          </div>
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
.state-msg-sm { padding: var(--space-5); text-align: center; color: var(--color-text-disabled); font-size: var(--font-size-sm); }

.bloques-layout { flex: 1; display: flex; gap: var(--space-5); overflow: hidden; min-height: 0; }

.lista-panel {
  width: 280px; flex-shrink: 0; display: flex; flex-direction: column;
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm);
}

.busqueda-wrap { padding: var(--space-3); border-bottom: 1px solid var(--color-neutral-100); }
.busqueda-input { width: 100%; }
.lista-scroll { flex: 1; overflow-y: auto; }

.bloque-row {
  display: flex; flex-direction: column; gap: 2px;
  padding: 10px 14px; width: 100%; text-align: left;
  border-bottom: 1px solid var(--color-neutral-100);
  transition: background 0.1s;
}
.bloque-row:hover { background: var(--color-neutral-50); }
.bloque-row--active { background: var(--color-primary-light); }

.bloque-codigo { font-family: var(--font-mono); font-size: 11px; color: var(--color-text-disabled); }
.bloque-nombre { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tipo-badge { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); }

.editor-panel {
  flex: 1; overflow-y: auto;
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); padding: var(--space-6); box-shadow: var(--shadow-sm);
}

.estado-vacio { display: flex; align-items: center; justify-content: center; height: 100%; color: var(--color-text-disabled); font-size: var(--font-size-sm); }

.editor { display: flex; flex-direction: column; gap: var(--space-5); max-width: 700px; }
.editor-top { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--space-4); }

.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.field-textarea { min-height: 60px; resize: vertical; }

.editor-seccion { display: flex; flex-direction: column; gap: var(--space-3); }
.seccion-header { display: flex; align-items: center; justify-content: space-between; }
.seccion-titulo { font-size: var(--font-size-sm); font-weight: 700; color: var(--color-text-secondary); }
.seccion-vacia { font-size: var(--font-size-sm); color: var(--color-text-disabled); padding: var(--space-2) 0; }

.btn-add { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); border: 1px solid var(--color-primary-border); border-radius: var(--radius-sm); padding: 3px 10px; transition: background 0.1s; }
.btn-add:hover { background: var(--color-primary-light); }

.parrafo-row { display: flex; gap: var(--space-2); align-items: flex-start; }
.parrafo-row .field-textarea { flex: 1; }

.bullet-row { display: flex; gap: var(--space-2); align-items: center; }
.nivel-select { width: 90px; flex-shrink: 0; }
.bullet-texto { flex: 1; }

.btn-eliminar {
  width: 28px; height: 28px; border-radius: var(--radius-sm); flex-shrink: 0;
  font-size: 16px; color: var(--color-text-disabled); line-height: 1;
  transition: background 0.1s, color 0.1s;
}
.btn-eliminar:hover { background: var(--color-error-light); color: var(--color-error); }

.editor-actions { margin-top: var(--space-2); }
.error-msg { font-size: var(--font-size-sm); color: var(--color-error); font-weight: 500; }
.ok-msg { font-size: var(--font-size-sm); color: var(--color-success); font-weight: 500; }
</style>
