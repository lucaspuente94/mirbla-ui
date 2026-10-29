<script setup>
import { shallowRef, computed, watch } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { TEXTOS_INTRO } from '@/data/cotizaciones.js'

const { form, nextStep, prevStep } = useWizard()

const textoOpciones = [
  { value: 'estandar-1', label: 'Texto estándar 1 — General' },
  { value: 'estandar-2', label: 'Texto estándar 2 — Sistemas' },
  { value: 'personalizado', label: 'Personalizado' },
]

const textoVisible = computed(() => {
  const key = form.textoIntroKey
  if (key === 'personalizado') return form.textoIntroCustom
  const raw = TEXTOS_INTRO[key] || ''
  return raw.replace('{cliente}', form.cliente || 'el cliente')
})

watch(
  () => form.textoIntroKey,
  (key) => {
    if (key !== 'personalizado') {
      form.textoIntroCustom = TEXTOS_INTRO[key]?.replace('{cliente}', form.cliente || 'el cliente') || ''
    }
  },
  { immediate: true }
)

function updateTexto(val) {
  form.textoIntroKey = 'personalizado'
  form.textoIntroCustom = val
}

// Notas
const newNota = shallowRef('')

function addNota() {
  if (!newNota.value.trim()) return
  form.notas.push({ id: Date.now(), texto: newNota.value.trim() })
  newNota.value = ''
}

function removeNota(id) {
  const idx = form.notas.findIndex((n) => n.id === id)
  if (idx !== -1) form.notas.splice(idx, 1)
}

// Condiciones tabla
function addCondicion() {
  form.condicionesTabla.push({ id: Date.now(), parametro: '', valor: '' })
}

function removeCondicion(id) {
  const idx = form.condicionesTabla.findIndex((c) => c.id === id)
  if (idx !== -1) form.condicionesTabla.splice(idx, 1)
}
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <h2 class="step-heading">Personalización del documento</h2>
      <p class="step-desc">Ajustá los textos y condiciones del documento final</p>

      <!-- Sección: Intro -->
      <section class="section" aria-labelledby="intro-heading">
        <h3 class="section-title" id="intro-heading">Párrafo de introducción</h3>
        <div class="section-body">
          <div class="field">
            <label class="field-label" for="texto-intro">Plantilla</label>
            <select id="texto-intro" v-model="form.textoIntroKey" class="field-input">
              <option v-for="op in textoOpciones" :key="op.value" :value="op.value">{{ op.label }}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="texto-area">Texto (editable)</label>
            <textarea
              id="texto-area"
              class="field-textarea"
              :value="textoVisible"
              @input="updateTexto($event.target.value)"
              rows="4"
            />
          </div>
        </div>
      </section>

      <!-- Sección: Condiciones -->
      <section class="section" aria-labelledby="cond-heading">
        <h3 class="section-title" id="cond-heading">Condiciones de operación</h3>
        <div class="section-body">
          <div class="toggle-row" role="group" aria-label="Formato de condiciones">
            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': form.condicionesMode === 'lista' }"
              @click="form.condicionesMode = 'lista'"
              :aria-pressed="form.condicionesMode === 'lista'"
            >Lista</button>
            <button
              class="toggle-btn"
              :class="{ 'toggle-btn--active': form.condicionesMode === 'tabla' }"
              @click="form.condicionesMode = 'tabla'"
              :aria-pressed="form.condicionesMode === 'tabla'"
            >Tabla</button>
          </div>

          <div v-if="form.condicionesMode === 'lista'" class="field">
            <label class="field-label sr-only" for="cond-lista">Condiciones en formato lista</label>
            <textarea
              id="cond-lista"
              v-model="form.condicionesTexto"
              class="field-textarea"
              rows="5"
              placeholder="Listá las condiciones de operación, una por línea..."
            />
          </div>

          <div v-else class="cond-tabla">
            <table class="mini-table">
              <thead>
                <tr>
                  <th scope="col">Parámetro</th>
                  <th scope="col">Valor</th>
                  <th scope="col" class="col-del" />
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in form.condicionesTabla" :key="row.id">
                  <td>
                    <input v-model="row.parametro" type="text" class="table-input" placeholder="Parámetro" :aria-label="`Parámetro fila`" />
                  </td>
                  <td>
                    <input v-model="row.valor" type="text" class="table-input" placeholder="Valor" :aria-label="`Valor fila`" />
                  </td>
                  <td class="col-del">
                    <button class="del-row-btn" @click="removeCondicion(row.id)" aria-label="Eliminar fila">
                      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                      </svg>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
            <button class="add-row-btn" @click="addCondicion">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              Agregar fila
            </button>
          </div>
        </div>
      </section>

      <!-- Sección: Notas -->
      <section class="section" aria-labelledby="notas-heading">
        <div class="section-header-row">
          <h3 class="section-title" id="notas-heading">Notas aclaratorias</h3>
          <label class="toggle-switch" :aria-label="`${form.notasEnabled ? 'Desactivar' : 'Activar'} notas aclaratorias`">
            <input type="checkbox" v-model="form.notasEnabled" role="switch" :aria-checked="form.notasEnabled" />
            <span class="toggle-track">
              <span class="toggle-thumb" />
            </span>
          </label>
        </div>

        <Transition name="slide">
          <div v-if="form.notasEnabled" class="section-body">
            <ul class="notas-list">
              <li v-for="nota in form.notas" :key="nota.id" class="nota-item">
                <span class="nota-text">{{ nota.texto }}</span>
                <button class="del-nota-btn" @click="removeNota(nota.id)" :aria-label="`Eliminar nota: ${nota.texto}`">
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  </svg>
                </button>
              </li>
            </ul>
            <div class="nota-add-row">
              <input
                v-model="newNota"
                type="text"
                class="field-input"
                placeholder="Escribí una nota aclaratoria..."
                @keydown.enter.prevent="addNota"
              />
              <button class="btn-add-nota" @click="addNota">Agregar</button>
            </div>
          </div>
        </Transition>
      </section>

      <!-- Sección: Garantía -->
      <section class="section" aria-labelledby="garantia-heading">
        <h3 class="section-title" id="garantia-heading">Garantía técnica</h3>
        <div class="section-body">
          <textarea v-model="form.garantiaTexto" class="field-textarea" rows="3" />
        </div>
      </section>
    </div>

    <footer class="step-footer">
      <button class="btn-prev" @click="prevStep">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Anterior
      </button>
      <button class="btn-next" @click="nextStep">
        Siguiente
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </footer>
  </div>
</template>

<style scoped>
.step-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.step-content {
  flex: 1;
  max-width: 760px;
  margin: 0 auto;
  padding: var(--space-10) var(--space-8);
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.step-heading {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
  margin-bottom: var(--space-2);
}

.step-desc {
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
}

/* Sections */
.section {
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.section-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text-primary);
}

.section-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-neutral-100);
}

.section-header-row .section-title {
  padding: 0;
  border: none;
}

.section-title {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-neutral-100);
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text-primary);
}

.section-body {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.field-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
}

.field-input {
  padding: 10px 14px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  -webkit-appearance: none;
}

.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.field-textarea {
  padding: 10px 14px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  resize: vertical;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  line-height: 1.6;
  font-family: inherit;
}

.field-textarea:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

/* Toggle row (lista/tabla) */
.toggle-row {
  display: flex;
  gap: var(--space-1);
  background: var(--color-neutral-100);
  padding: 3px;
  border-radius: var(--radius-md);
  align-self: flex-start;
}

.toggle-btn {
  padding: 5px 16px;
  border-radius: calc(var(--radius-md) - 2px);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
  transition: all var(--transition-fast);
}

.toggle-btn--active {
  background: var(--color-surface);
  color: var(--color-text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

/* Conditions table */
.mini-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.mini-table th {
  background: var(--color-neutral-100);
  padding: 8px 12px;
  text-align: left;
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-secondary);
  border-bottom: 1px solid var(--color-neutral-200);
}

.mini-table td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--color-neutral-100);
}

.mini-table tr:last-child td {
  border-bottom: none;
}

.table-input {
  width: 100%;
  padding: 6px 10px;
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
}

.table-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px var(--color-primary-light);
}

.col-del {
  width: 36px;
}

.del-row-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  color: var(--color-text-disabled);
  transition: background var(--transition-fast), color var(--transition-fast);
}

.del-row-btn:hover {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.del-row-btn svg { width: 12px; height: 12px; }

.add-row-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 6px 12px;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-primary);
  border: 1.5px dashed var(--color-primary-light);
  border-radius: var(--radius-md);
  margin-top: var(--space-3);
  transition: background var(--transition-fast);
}

.add-row-btn:hover {
  background: var(--color-primary-light);
}

.add-row-btn svg { width: 14px; height: 14px; }

/* Toggle switch */
.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.toggle-switch input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-track {
  width: 40px;
  height: 22px;
  background: var(--color-neutral-300);
  border-radius: var(--radius-full);
  position: relative;
  transition: background var(--transition-base);
}

.toggle-switch input:checked + .toggle-track {
  background: var(--color-primary);
}

.toggle-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
  transition: transform var(--transition-base);
}

.toggle-switch input:checked + .toggle-track .toggle-thumb {
  transform: translateX(18px);
}

/* Notas */
.notas-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.nota-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 8px 12px;
  background: var(--color-neutral-50);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-md);
}

.nota-text {
  flex: 1;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.del-nota-btn {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  color: var(--color-text-disabled);
  transition: all var(--transition-fast);
  flex-shrink: 0;
}

.del-nota-btn:hover {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.del-nota-btn svg { width: 12px; height: 12px; }

.nota-add-row {
  display: flex;
  gap: var(--space-3);
}

.nota-add-row .field-input {
  flex: 1;
}

.btn-add-nota {
  padding: 10px 18px;
  background: var(--color-neutral-100);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-neutral-300);
  transition: background var(--transition-fast);
  white-space: nowrap;
}

.btn-add-nota:hover {
  background: var(--color-neutral-200);
}

/* Slide transition */
.slide-enter-active,
.slide-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* Footer */
.step-footer {
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-top: 1px solid var(--color-neutral-200);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.btn-prev {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 11px 20px;
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-neutral-300);
  transition: background var(--transition-fast), border-color var(--transition-fast);
}

.btn-prev:hover {
  background: var(--color-neutral-100);
  border-color: var(--color-neutral-400);
}

.btn-prev svg,
.btn-next svg { width: 16px; height: 16px; }

.btn-next {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 11px 24px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
}

.btn-next:hover {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}
</style>
