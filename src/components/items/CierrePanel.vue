<script setup>
import { ref, computed, onMounted, shallowRef } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { NOTAS_BIBLIOTECA, GARANTIA_ESTANDAR } from '@/data/textos.js'
import { apiListarNotasBiblioteca } from '@/api/admin.ts'

const { form } = useWizard()

const nuevaNota = ref('')
const nuevaEsDesvio = ref(false)
const bibliotecaAbierta = ref(false)
const filtroBiblioteca = ref('todas')

// Notas de biblioteca: intentar cargar del backend, fallback a datos locales
const notasBibliotecaBackend = ref([])
const cargandoNotas = shallowRef(false)

onMounted(async () => {
  try {
    cargandoNotas.value = true
    const { data } = await apiListarNotasBiblioteca()
    if (Array.isArray(data) && data.length > 0) {
      notasBibliotecaBackend.value = data.map((n) => ({
        id: `bk-${n.id}`,
        texto: n.texto,
        tipo: n.tipo === 'desvio' ? 'desvio' : 'aclaracion',
      }))
    }
  } catch {
    // fallback silencioso a datos locales
  } finally {
    cargandoNotas.value = false
  }
})

const fuenteNotas = computed(() =>
  notasBibliotecaBackend.value.length > 0 ? notasBibliotecaBackend.value : NOTAS_BIBLIOTECA,
)

const notasDisponibles = computed(() =>
  fuenteNotas.value.filter((n) => !form.notas.some((x) => x.id === n.id)).filter((n) => filtroBiblioteca.value === 'todas' || (n.tipo ?? 'aclaracion') === filtroBiblioteca.value),
)
const cantDesvios = computed(() => form.notas.filter((n) => n.tipo === 'desvio').length)

function agregarDeBiblioteca(n) {
  form.notas.push({ id: n.id, origen: 'biblioteca', texto: n.texto, flag: n.flag, tipo: n.tipo ?? 'aclaracion' })
}

function agregarPropia() {
  if (!nuevaNota.value.trim()) return
  form.notas.push({ id: `n-${Date.now()}`, origen: 'propia', texto: nuevaNota.value.trim(), tipo: nuevaEsDesvio.value ? 'desvio' : 'aclaracion' })
  nuevaNota.value = ''
  nuevaEsDesvio.value = false
}

function quitarNota(id) {
  const i = form.notas.findIndex((n) => n.id === id)
  if (i !== -1) form.notas.splice(i, 1)
}

function moverNota(id, d) {
  const i = form.notas.findIndex((n) => n.id === id)
  const j = i + d
  if (i === -1 || j < 0 || j >= form.notas.length) return
  const [n] = form.notas.splice(i, 1)
  form.notas.splice(j, 0, n)
}

function toggleTipo(n) {
  n.tipo = n.tipo === 'desvio' ? 'aclaracion' : 'desvio'
}
</script>

<template>
  <section class="cierre">
    <header class="cierre-head">
      <div>
        <h3>Cierre del documento</h3>
        <p>Notas aclaratorias, desvíos al pliego del cliente y garantía. Todo lo estándar se elige; lo específico se agrega como nota.</p>
      </div>
    </header>

    <div class="cierre-grid">
      <div class="col">
        <div class="col-head">
          <h4>Notas aclaratorias <span class="hint">{{ form.notas.length }} notas · {{ cantDesvios }} desvíos</span></h4>
          <label class="switch" aria-label="Incluir notas aclaratorias">
            <input type="checkbox" v-model="form.notasEnabled" />
            <span class="track"><span class="thumb"></span></span>
          </label>
        </div>

        <Transition name="slide">
          <div v-if="form.notasEnabled" class="col-body">
            <TransitionGroup v-if="form.notas.length" tag="ol" name="notas" class="notas">
              <li v-for="(n, i) in form.notas" :key="n.id" class="nota" :class="{ 'nota--propia': n.origen === 'propia', 'nota--imp': n.flag === 'importante', 'nota--desvio': n.tipo === 'desvio' }">
                <span class="nota-n">{{ i + 1 }})</span>
                <span class="nota-txt">{{ n.texto }}</span>
                <button class="nota-tipo" @click="toggleTipo(n)" :title="n.tipo === 'desvio' ? 'Marcar como aclaración' : 'Marcar como desvío al pliego'">{{ n.tipo === 'desvio' ? 'desvío' : 'aclaración' }}</button>
                <div class="nota-acts">
                  <button class="ib" @click="moverNota(n.id, -1)" :disabled="i === 0" aria-label="Subir"><svg viewBox="0 0 16 16" fill="none"><path d="M8 12V4M5 7l3-3 3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                  <button class="ib" @click="moverNota(n.id, 1)" :disabled="i === form.notas.length - 1" aria-label="Bajar"><svg viewBox="0 0 16 16" fill="none"><path d="M8 4v8M5 9l3 3 3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                  <button class="ib ib--danger" @click="quitarNota(n.id)" aria-label="Quitar nota"><svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
                </div>
              </li>
            </TransitionGroup>
            <p v-else class="vacio">Sin notas. Agregá de la biblioteca o escribí una específica de esta oferta.</p>

            <div class="nota-add">
              <button class="btn-sec" @click="bibliotecaAbierta = !bibliotecaAbierta" :aria-expanded="bibliotecaAbierta">Biblioteca <span class="count">{{ notasDisponibles.length }}</span></button>
              <div class="nota-input">
                <input v-model="nuevaNota" type="text" class="field-input" placeholder="Nota específica de esta oferta…" @keydown.enter.prevent="agregarPropia" />
                <label class="check"><input type="checkbox" v-model="nuevaEsDesvio" /> desvío</label>
                <button class="btn-sec btn-sec--primary" @click="agregarPropia" :disabled="!nuevaNota.trim()">Agregar</button>
              </div>
            </div>

            <Transition name="slide">
              <div v-if="bibliotecaAbierta" class="biblioteca">
                <div class="seg">
                  <button v-for="f in [['todas', 'Todas'], ['aclaracion', 'Aclaraciones'], ['desvio', 'Desvíos']]" :key="f[0]" class="seg-btn" :class="{ activo: filtroBiblioteca === f[0] }" @click="filtroBiblioteca = f[0]">{{ f[1] }}</button>
                </div>
                <ul>
                  <li v-for="n in notasDisponibles" :key="n.id">
                    <button class="bib-item" @click="agregarDeBiblioteca(n)">
                      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                      <span>{{ n.texto }}</span>
                      <em v-if="n.tipo === 'desvio'">desvío</em>
                    </button>
                  </li>
                  <li v-if="!notasDisponibles.length" class="vacio">No quedan notas estándar para este filtro.</li>
                </ul>
              </div>
            </Transition>
          </div>
        </Transition>
      </div>

      <div class="col col--garantia">
        <div class="col-head">
          <h4>Garantía técnica</h4>
          <label class="switch" aria-label="Incluir garantía técnica">
            <input type="checkbox" v-model="form.garantiaIncluida" @change="form.garantiaManual = true" />
            <span class="track"><span class="thumb"></span></span>
          </label>
        </div>
        <p class="garantia-txt" :class="{ apagado: !form.garantiaIncluida }">{{ GARANTIA_ESTANDAR }}</p>
        <p class="hint">Texto estándar de parametrías. En propuestas budget suele no incluirse.</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cierre { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-xl); box-shadow: var(--shadow-sm); overflow: hidden; }
.cierre-head { padding: var(--space-5) var(--space-6); border-bottom: 1px solid var(--color-neutral-100); }
.cierre-head h3 { font-size: var(--font-size-xl); font-weight: 700; letter-spacing: -0.02em; }
.cierre-head p { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }
.cierre-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr); }
.col { padding: var(--space-5) var(--space-6); display: flex; flex-direction: column; gap: var(--space-4); }
.col--garantia { border-left: 1px solid var(--color-neutral-100); background: var(--color-neutral-50); }
.col-head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); }
.col-head h4 { font-size: var(--font-size-md); font-weight: 700; display: flex; align-items: baseline; gap: var(--space-2); }
.col-body { display: flex; flex-direction: column; gap: var(--space-4); }
.hint { font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-disabled); }
.vacio { font-size: var(--font-size-sm); color: var(--color-text-disabled); }
.garantia-txt { font-size: var(--font-size-sm); color: var(--color-text-secondary); line-height: 1.6; font-style: italic; transition: opacity 200ms ease; }
.garantia-txt.apagado { opacity: 0.4; text-decoration: line-through; }

.notas { display: flex; flex-direction: column; gap: 6px; position: relative; }
.nota { display: grid; grid-template-columns: auto 1fr auto auto; gap: 10px; align-items: start; padding: 10px 12px; border-radius: var(--radius-md); background: var(--color-neutral-50); border: 1px solid var(--color-neutral-200); font-size: var(--font-size-sm); line-height: 1.5; }
.nota--propia { border-style: dashed; background: var(--color-surface); }
.nota--imp { border-color: var(--color-warning); background: var(--color-warning-light); }
.nota--desvio { border-left: 3px solid var(--color-warning); }
.nota-n { font-weight: 700; color: var(--color-text-secondary); }
.nota-txt { color: var(--color-text-primary); }
.nota-tipo { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--color-text-disabled); padding: 3px 8px; border-radius: var(--radius-full); border: 1px solid var(--color-neutral-200); background: var(--color-surface); white-space: nowrap; transition: color 150ms ease, border-color 150ms ease; }
.nota--desvio .nota-tipo { color: var(--color-warning); border-color: var(--color-warning); }
.nota-acts { display: flex; gap: 2px; }
.ib { width: 26px; height: 26px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); transition: background 150ms ease, color 150ms ease; }
.ib svg { width: 13px; height: 13px; }
.ib:hover:not(:disabled) { background: var(--color-neutral-100); color: var(--color-text-primary); }
.ib--danger:hover:not(:disabled) { background: #FEE2E2; color: var(--color-error); }
.ib:disabled { opacity: 0.3; cursor: not-allowed; }
.notas-move, .notas-enter-active { transition: transform 250ms cubic-bezier(0.25, 1, 0.5, 1), opacity 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.notas-leave-active { transition: opacity 120ms ease-out; position: absolute; left: 0; right: 0; }
.notas-enter-from { opacity: 0; transform: translateY(6px); }
.notas-leave-to { opacity: 0; }

.nota-add { display: flex; gap: var(--space-3); align-items: center; flex-wrap: wrap; }
.nota-input { flex: 1; display: flex; gap: var(--space-2); min-width: 280px; align-items: center; }
.field-input { flex: 1; padding: 9px 12px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-sm); outline: none; transition: border-color 150ms ease, box-shadow 150ms ease; }
.field-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.check { display: inline-flex; align-items: center; gap: 4px; font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap; cursor: pointer; }
.btn-sec { padding: 9px 14px; border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-secondary); border: 1.5px solid var(--color-neutral-300); background: var(--color-surface); transition: background 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; }
.btn-sec:hover:not(:disabled) { background: var(--color-neutral-100); }
.btn-sec:active:not(:disabled) { transform: scale(0.97); }
.btn-sec:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sec--primary { background: var(--color-primary); color: #fff; border-color: var(--color-primary); }
.btn-sec--primary:hover:not(:disabled) { background: var(--color-primary-hover); }
.count { background: var(--color-neutral-100); color: var(--color-text-secondary); font-size: var(--font-size-xs); padding: 1px 7px; border-radius: var(--radius-full); }

.biblioteca { display: flex; flex-direction: column; gap: var(--space-2); border-top: 1px dashed var(--color-neutral-200); padding-top: var(--space-3); }
.biblioteca ul { display: flex; flex-direction: column; gap: 4px; }
.seg { display: inline-flex; gap: 2px; background: var(--color-neutral-100); padding: 3px; border-radius: var(--radius-md); align-self: flex-start; }
.seg-btn { padding: 5px 12px; border-radius: calc(var(--radius-md) - 2px); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease; }
.seg-btn.activo { background: var(--color-surface); color: var(--color-text-primary); font-weight: 600; box-shadow: var(--shadow-sm); }
.bib-item { width: 100%; display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 8px 10px; border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-secondary); line-height: 1.5; transition: background 150ms ease, color 150ms ease; }
.bib-item svg { width: 14px; height: 14px; flex-shrink: 0; color: var(--color-primary); margin-top: 2px; }
.bib-item em { margin-left: auto; font-style: normal; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--color-warning); white-space: nowrap; }
.bib-item:hover { background: var(--color-primary-light); color: var(--color-text-primary); }

.switch { position: relative; display: inline-flex; cursor: pointer; flex-shrink: 0; }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.track { width: 36px; height: 20px; border-radius: var(--radius-full); background: var(--color-neutral-300); position: relative; transition: background 200ms ease; }
.thumb { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: var(--shadow-sm); transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.switch input:checked + .track { background: var(--color-primary); }
.switch input:checked + .track .thumb { transform: translateX(16px); }
.switch input:focus-visible + .track { outline: 2px solid var(--color-primary); outline-offset: 2px; }

.slide-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); transform-origin: top; }
.slide-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; transform-origin: top; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 1000px) { .cierre-grid { grid-template-columns: 1fr; } .col--garantia { border-left: none; border-top: 1px solid var(--color-neutral-100); } }
</style>
