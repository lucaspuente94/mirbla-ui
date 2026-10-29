<script setup>
import { shallowRef, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useWizard } from '@/composables/useWizard.js'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import { generatePdf } from '@/composables/usePdfGenerator.js'

const router = useRouter()
const { form, prevStep, resetWizard } = useWizard()

const today = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })

const pdfState = shallowRef('idle') // idle | loading | done
const pdfDocRef = ref(null)

async function generarPDF() {
  pdfState.value = 'loading'
  await nextTick()
  try {
    const el = pdfDocRef.value.$el
    await generatePdf(el, `POSCO14.092026-OfertaTecnica.pdf`)
    pdfState.value = 'done'
  } catch (e) {
    console.error('PDF generation error:', e)
    pdfState.value = 'idle'
  }
}

function volverAlInicio() {
  resetWizard()
  router.push('/')
}
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <div class="step-header">
        <div class="step-header-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="22" fill="var(--color-primary-light)"/>
            <path d="M14 24l7 7 13-14" stroke="var(--color-primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <h2 class="step-heading">Tu cotización está lista</h2>
        <p class="step-desc">Revisá el resumen y generá el PDF final</p>
      </div>

      <div class="preview-layout">
        <!-- Summary panel -->
        <aside class="summary-panel">
          <h3 class="summary-title">Resumen</h3>

          <dl class="summary-list">
            <div class="summary-row">
              <dt>Referencia</dt>
              <dd><code>{{ form.refInterna || '—' }}</code></dd>
            </div>
            <div class="summary-row">
              <dt>Cliente</dt>
              <dd>{{ form.cliente || '—' }}</dd>
            </div>
            <div class="summary-row">
              <dt>Proyecto</dt>
              <dd>{{ form.nombreProyecto || '—' }}</dd>
            </div>
            <div class="summary-row">
              <dt>PR N°</dt>
              <dd>{{ form.prNumero || '—' }}</dd>
            </div>
            <div class="summary-row">
              <dt>Ciudad</dt>
              <dd>{{ form.ciudad || '—' }}</dd>
            </div>
            <div class="summary-row">
              <dt>Fecha</dt>
              <dd>{{ today }}</dd>
            </div>
            <div class="summary-row">
              <dt>Ítems</dt>
              <dd>
                <span class="items-badge">{{ form.items.length }}</span>
                {{ form.items.length === 1 ? 'equipo' : 'equipos' }}
              </dd>
            </div>
          </dl>

          <!-- Item list mini -->
          <div v-if="form.items.length > 0" class="summary-items">
            <p class="summary-items-label">Equipos incluidos:</p>
            <ul>
              <li v-for="item in form.items" :key="item.id" class="summary-item-row">
                <span class="item-num">{{ item.numero }}</span>
                <span class="item-name">{{ item.titulo }}</span>
              </li>
            </ul>
          </div>

          <!-- Generate PDF button -->
          <div class="pdf-action">
            <Transition name="fade" mode="out-in">
              <!-- Success state -->
              <div v-if="pdfState === 'done'" key="done" class="pdf-success">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="var(--color-success)"/>
                  <path d="M7 12l3.5 3.5L17 9" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>PDF generado correctamente</span>
              </div>

              <!-- Loading state -->
              <button v-else-if="pdfState === 'loading'" key="loading" class="btn-pdf btn-pdf--loading" disabled>
                <span class="spinner" aria-hidden="true" />
                Generando PDF...
              </button>

              <!-- Idle -->
              <button v-else key="idle" class="btn-pdf" @click="generarPDF">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="3" y="2" width="14" height="17" rx="2" stroke="currentColor" stroke-width="1.5"/>
                  <path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M13 16l2 2 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Generar PDF
              </button>
            </Transition>

            <button v-if="pdfState === 'done'" class="btn-volver" @click="volverAlInicio">
              Volver al inicio
            </button>
          </div>
        </aside>

        <!-- Live PDF preview — same element captured by html2canvas -->
        <div class="pdf-live-preview" aria-label="Vista previa del documento">
          <div class="pdf-scale-outer">
            <div class="pdf-scale-inner">
              <PdfDocument ref="pdfDocRef" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <footer class="step-footer">
      <button class="btn-prev" @click="prevStep">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Anterior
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
  min-height: 0;
  padding: var(--space-8);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  overflow: hidden;
}

.step-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
}

.step-header-icon svg {
  width: 56px;
  height: 56px;
}

.step-heading {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.step-desc {
  font-size: var(--font-size-base);
  color: var(--color-text-secondary);
}

/* Layout */
.preview-layout {
  display: flex;
  gap: var(--space-6);
  align-items: flex-start;
  min-height: 0;
  flex: 1;
}

/* Summary panel */
.summary-panel {
  width: 280px;
  flex-shrink: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  box-shadow: var(--shadow-sm);
}

.summary-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text-primary);
}

.summary-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-3);
  font-size: var(--font-size-sm);
}

.summary-row dt {
  color: var(--color-text-secondary);
  font-weight: 500;
  white-space: nowrap;
}

.summary-row dd {
  color: var(--color-text-primary);
  font-weight: 600;
  text-align: right;
}

.summary-row code {
  font-family: 'SFMono-Regular', monospace;
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: 700;
}

.items-badge {
  display: inline-block;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-xs);
  font-weight: 800;
  text-align: center;
  line-height: 22px;
  margin-right: 4px;
}

.summary-items {
  border-top: 1px solid var(--color-neutral-100);
  padding-top: var(--space-4);
}

.summary-items-label {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-disabled);
  margin-bottom: var(--space-3);
}

.summary-item-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
  padding: 4px 0;
  color: var(--color-text-secondary);
}

.item-num {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* PDF action */
.pdf-action {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.btn-pdf {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: 14px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-md);
  font-weight: 700;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast);
  box-shadow: 0 4px 16px rgba(192, 57, 43, 0.3);
}

.btn-pdf:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(192, 57, 43, 0.4);
}

.btn-pdf--loading {
  opacity: 0.8;
  cursor: not-allowed;
}

.btn-pdf svg {
  width: 20px;
  height: 20px;
}

.pdf-success {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 14px;
  background: var(--color-success-light);
  border: 1.5px solid var(--color-success);
  border-radius: var(--radius-md);
  color: var(--color-success);
  font-weight: 700;
  font-size: var(--font-size-sm);
}

.pdf-success svg {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.btn-volver {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  text-decoration: underline;
  text-align: center;
  transition: color var(--transition-fast);
}

.btn-volver:hover {
  color: var(--color-primary);
}

.spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.97);
}

/* Live PDF preview — scrollable container */
.pdf-live-preview {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  background: #d0d7e2;
  border-radius: var(--radius-lg);
  padding: 20px;
}

/*
 * Scale wrapper — makes the 794px-wide PdfDocument fit visually.
 * The outer element reserves the correct layout space (scaled dimensions)
 * while the inner element renders at full size and is scaled via transform.
 * html2canvas ignores CSS transforms and uses its explicit width/height options,
 * so PDF capture quality is unaffected.
 */
.pdf-scale-outer {
  --s: 0.72;
  width: calc(794px * var(--s));     /* ~572px — visual width */
  height: calc(4492px * var(--s));   /* 4 pages × 1123px × scale */
  margin: 0 auto;
  position: relative;
}

.pdf-scale-inner {
  position: absolute;
  top: 0;
  left: 0;
  transform: scale(var(--s));
  transform-origin: top left;
  width: 794px;
  pointer-events: none;
}

.pdf-scale-inner :deep(.pdf-page) {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.18);
}

/* Footer */
.step-footer {
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-top: 1px solid var(--color-neutral-200);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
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

.btn-prev svg { width: 16px; height: 16px; }
</style>
