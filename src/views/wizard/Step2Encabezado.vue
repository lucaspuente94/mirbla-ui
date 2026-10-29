<script setup>
import { computed, watch } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { CLIENTES } from '@/data/cotizaciones.js'

const { form, nextStep, prevStep } = useWizard()

// Auto-build ref interna when cliente or date change
watch(
  () => [form.cliente, form.fecha],
  ([cliente, fecha]) => {
    if (!cliente) return
    const d = new Date(fecha)
    const mes = String(d.getMonth() + 1).padStart(2, '0')
    const anio = String(d.getFullYear()).slice(-2)
    const n = Math.floor(Math.random() * 20) + 10
    form.refInterna = `${cliente.replace(/\s/g, '')}${n}.${mes}${anio}`
  },
  { immediate: true }
)

const today = new Date().toISOString().slice(0, 10)
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <h2 class="step-heading">Datos del encabezado</h2>
      <p class="step-desc">Esta información aparece en el encabezado de la cotización</p>

      <div class="form-grid">
        <!-- Cliente -->
        <div class="field">
          <label class="field-label" for="cliente">Cliente <span class="required">*</span></label>
          <select id="cliente" v-model="form.cliente" class="field-input">
            <option value="" disabled>Seleccioná un cliente</option>
            <option v-for="c in CLIENTES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>

        <!-- Contacto -->
        <div class="field">
          <label class="field-label" for="contacto">Contacto</label>
          <input id="contacto" v-model="form.contacto" type="text" class="field-input" placeholder="Ing. García" />
        </div>

        <!-- Ref interna -->
        <div class="field">
          <label class="field-label" for="ref">
            Ref. Interna
            <span class="field-hint">Se genera automáticamente</span>
          </label>
          <input id="ref" v-model="form.refInterna" type="text" class="field-input field-input--mono" placeholder="Ej: POSCO14.0926" />
        </div>

        <!-- PR -->
        <div class="field">
          <label class="field-label" for="pr">PR N°</label>
          <input id="pr" v-model="form.prNumero" type="text" class="field-input" placeholder="1433" />
        </div>

        <!-- Proyecto -->
        <div class="field field--full">
          <label class="field-label" for="proyecto">Nombre del proyecto <span class="required">*</span></label>
          <input id="proyecto" v-model="form.nombreProyecto" type="text" class="field-input" placeholder="Ej: Reemplazo Sistema Polímero" />
        </div>

        <!-- Ciudad -->
        <div class="field">
          <label class="field-label" for="ciudad">Ciudad de emisión</label>
          <input id="ciudad" v-model="form.ciudad" type="text" class="field-input" />
        </div>

        <!-- Fecha -->
        <div class="field">
          <label class="field-label" for="fecha">Fecha</label>
          <input id="fecha" v-model="form.fecha" type="date" class="field-input" :max="today" />
        </div>
      </div>

      <!-- Preview inline -->
      <div v-if="form.refInterna" class="ref-preview">
        <span class="ref-preview-label">Vista previa de referencia:</span>
        <code class="ref-preview-value">{{ form.refInterna }}</code>
      </div>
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

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-5);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.field--full {
  grid-column: 1 / -1;
}

.field-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.required {
  color: var(--color-primary);
}

.field-hint {
  font-size: var(--font-size-xs);
  font-weight: 400;
  color: var(--color-text-disabled);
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

.field-input::placeholder {
  color: var(--color-neutral-400);
}

.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.field-input--mono {
  font-family: 'SFMono-Regular', monospace;
  font-size: var(--font-size-sm);
  letter-spacing: 0.02em;
}

.ref-preview {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  padding: var(--space-4) var(--space-5);
  background: var(--color-neutral-100);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-neutral-200);
}

.ref-preview-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: 500;
}

.ref-preview-value {
  font-family: 'SFMono-Regular', monospace;
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-primary);
  letter-spacing: 0.03em;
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
.btn-next svg {
  width: 16px;
  height: 16px;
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
</style>
