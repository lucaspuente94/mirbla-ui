<script setup>
import { shallowRef } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { COTIZACIONES, COTIZACION_ITEMS_PRESET } from '@/data/cotizaciones.js'

const { form, nextStep } = useWizard()

const error = shallowRef('')

const opciones = [
  {
    key: 'nueva',
    titulo: 'Nueva cotización desde cero',
    desc: 'Creá una cotización nueva completando todos los campos.',
    icon: 'doc-new',
  },
  {
    key: 'basada',
    titulo: 'Usar cotización anterior como base',
    desc: 'Duplicá una cotización existente y modificá lo que necesitás.',
    icon: 'copy',
  },
  {
    key: 'revision',
    titulo: 'Nueva revisión de una cotización',
    desc: 'Creá una rev2, rev3… de una cotización ya enviada.',
    icon: 'refresh',
  },
]

function select(key) {
  form.origen = key
  if (key !== 'basada') form.cotizacionBase = null
  error.value = ''
}

function handleNext() {
  if (!form.origen) {
    error.value = 'Seleccioná una opción para continuar.'
    return
  }
  if ((form.origen === 'basada' || form.origen === 'revision') && !form.cotizacionBase) {
    error.value = 'Seleccioná una cotización de base.'
    return
  }

  // Pre-llenar form con datos de la cotización base (POC hardcodeado)
  if (form.cotizacionBase) {
    const preset = COTIZACION_ITEMS_PRESET[form.cotizacionBase]
    if (preset) {
      form.cliente       = preset.cliente
      form.contacto      = preset.contacto
      form.nombreProyecto = preset.proyecto
      form.ciudad        = preset.ciudad
      // Clonar ítems para que sean editables sin mutar el preset
      form.items = preset.items.map(item => ({ ...item, id: Date.now() + Math.random() }))
    }
  }

  nextStep()
}
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <h2 class="step-heading">¿Cómo querés empezar?</h2>
      <p class="step-desc">Elegí el punto de partida para tu cotización</p>

      <div class="options-grid">
        <button
          v-for="opcion in opciones"
          :key="opcion.key"
          class="option-card"
          :class="{ 'option-card--selected': form.origen === opcion.key }"
          @click="select(opcion.key)"
          :aria-pressed="form.origen === opcion.key"
        >
          <div class="option-icon" aria-hidden="true">
            <!-- doc-new -->
            <svg v-if="opcion.icon === 'doc-new'" viewBox="0 0 40 40" fill="none">
              <rect x="6" y="4" width="22" height="28" rx="2" stroke="currentColor" stroke-width="2"/>
              <path d="M6 10h22M14 4v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <circle cx="30" cy="30" r="8" fill="var(--color-primary)" />
              <path d="M26 30h8M30 26v8" stroke="white" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <!-- copy -->
            <svg v-if="opcion.icon === 'copy'" viewBox="0 0 40 40" fill="none">
              <rect x="4" y="8" width="22" height="28" rx="2" stroke="currentColor" stroke-width="2"/>
              <rect x="12" y="4" width="22" height="28" rx="2" fill="var(--color-surface)" stroke="currentColor" stroke-width="2"/>
              <path d="M18 14h10M18 19h10M18 24h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <!-- refresh -->
            <svg v-if="opcion.icon === 'refresh'" viewBox="0 0 40 40" fill="none">
              <path d="M34 20a14 14 0 01-24 9.9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M6 20A14 14 0 0130 10.1" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M30 6l4 4-4 4" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M10 34l-4-4 4-4" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="option-info">
            <span class="option-titulo">{{ opcion.titulo }}</span>
            <span class="option-desc">{{ opcion.desc }}</span>
          </div>
          <div class="option-check" aria-hidden="true">
            <svg v-if="form.origen === opcion.key" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="9" fill="var(--color-primary)"/>
              <path d="M6 10l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <svg v-else viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="9" stroke="var(--color-neutral-300)" stroke-width="2"/>
            </svg>
          </div>
        </button>
      </div>

      <!-- Mini list for "basada" / "revision" -->
      <Transition name="slide">
        <div v-if="form.origen === 'basada' || form.origen === 'revision'" class="cot-base-list">
          <h3 class="cot-base-title">Elegí la cotización de base:</h3>
          <div class="cot-base-items">
            <button
              v-for="cot in COTIZACIONES"
              :key="cot.id"
              class="cot-base-item"
              :class="{ 'cot-base-item--selected': form.cotizacionBase === cot.id }"
              @click="form.cotizacionBase = cot.id"
              :aria-pressed="form.cotizacionBase === cot.id"
            >
              <span class="cot-ref">{{ cot.ref }}</span>
              <span class="cot-cliente-proj">{{ cot.cliente }} — {{ cot.proyecto }}</span>
            </button>
          </div>
        </div>
      </Transition>

      <p v-if="error" class="step-error" role="alert">{{ error }}</p>
    </div>

    <footer class="step-footer">
      <div class="step-footer-right">
        <button class="btn-next" @click="handleNext">
          Siguiente
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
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
  margin-bottom: var(--space-8);
}

.options-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.option-card {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  padding: var(--space-5) var(--space-6);
  background: var(--color-surface);
  border: 2px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  text-align: left;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast), transform var(--transition-fast);
  cursor: pointer;
  box-shadow: var(--shadow-sm);
}

.option-card:hover {
  border-color: var(--color-primary-light);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.option-card--selected {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
  box-shadow: 0 0 0 1px var(--color-primary), var(--shadow-md);
}

.option-icon {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  color: var(--color-neutral-400);
}

.option-card--selected .option-icon {
  color: var(--color-primary);
}

.option-icon svg {
  width: 100%;
  height: 100%;
}

.option-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.option-titulo {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text-primary);
}

.option-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.option-check {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}

.option-check svg {
  width: 100%;
  height: 100%;
}

/* Cotización base sub-list */
.cot-base-list {
  margin-top: var(--space-5);
  background: var(--color-neutral-50);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}

.cot-base-title {
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: var(--space-3);
}

.cot-base-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.cot-base-item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: 10px 14px;
  background: var(--color-surface);
  border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-md);
  text-align: left;
  transition: border-color var(--transition-fast);
}

.cot-base-item:hover {
  border-color: var(--color-primary);
}

.cot-base-item--selected {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
}

.cot-ref {
  font-family: 'SFMono-Regular', monospace;
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--color-primary);
  min-width: 160px;
}

.cot-cliente-proj {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* Error */
.step-error {
  margin-top: var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--color-error);
  font-weight: 500;
}

/* Slide animation for sub-list */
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
  justify-content: flex-end;
}

.step-footer-right {
  display: flex;
  gap: var(--space-3);
}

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

.btn-next svg {
  width: 16px;
  height: 16px;
}
</style>
