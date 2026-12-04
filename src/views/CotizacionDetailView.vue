<script setup>
import { ref, shallowRef, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import { generatePdf } from '@/composables/usePdfGenerator.js'
import { COTIZACIONES } from '@/data/cotizaciones.js'
import { presetComoForm } from '@/data/presets.js'
import { construirCotizacionDesdeForm } from '@/domain/cotizacion.js'
import { formatFecha } from '@/domain/unidades.js'

const router = useRouter()
const route = useRoute()

const id = Number(route.params.id)
const cot = computed(() => COTIZACIONES.find(c => c.id === id))
const cotizacion = computed(() => {
  const form = presetComoForm(id)
  return form ? construirCotizacionDesdeForm(form) : null
})

const pdfDocRef = ref(null)
const pdfState = shallowRef('idle') // idle | loading | done
const totalPaginas = computed(() => pdfDocRef.value?.totalPaginas ?? 1)

async function descargarPDF() {
  pdfState.value = 'loading'
  await nextTick()
  try {
    const el = pdfDocRef.value.$el
    await generatePdf(el, `${cot.value.ref}-OfertaTecnica.pdf`)
    pdfState.value = 'done'
  } catch (e) {
    console.error('PDF generation error:', e)
    pdfState.value = 'idle'
  }
}
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <!-- Page header -->
      <header class="page-header">
        <div class="page-header-left">
          <button class="btn-back" @click="router.push('/')">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Volver
          </button>
          <div class="header-meta">
            <h1 class="page-title">{{ cot.ref }}</h1>
            <StatusBadge :estado="cot.estado" />
          </div>
        </div>
      </header>

      <div v-if="cot" class="detail-layout">

        <!-- Left panel: summary -->
        <aside class="summary-panel">

          <section class="info-section">
            <h2 class="section-title">Cotización</h2>
            <dl class="info-list">
              <div class="info-row">
                <dt>Ref. Interna</dt>
                <dd><code>{{ cot.ref }}</code></dd>
              </div>
              <div class="info-row">
                <dt>Estado</dt>
                <dd><StatusBadge :estado="cot.estado" /></dd>
              </div>
              <div class="info-row">
                <dt>Fecha</dt>
                <dd>{{ formatFecha(cot.fecha) }}</dd>
              </div>
            </dl>
          </section>

          <div class="divider" />

          <section class="info-section">
            <h2 class="section-title">Cliente</h2>
            <dl class="info-list">
              <div class="info-row">
                <dt>Empresa</dt>
                <dd>{{ cot.cliente }}</dd>
              </div>
              <div class="info-row">
                <dt>Contacto</dt>
                <dd>{{ cot.contacto }}</dd>
              </div>
              <div class="info-row">
                <dt>Proyecto</dt>
                <dd>{{ cot.proyecto }}</dd>
              </div>
            </dl>
          </section>

          <div class="divider" />

          <section class="info-section">
            <h2 class="section-title">Generación</h2>
            <div class="generation-card">
              <div class="gen-avatar">{{ cot.generadoPor.split(' ').map(w => w[0]).join('') }}</div>
              <div class="gen-info">
                <span class="gen-name">{{ cot.generadoPor }}</span>
                <span class="gen-time">{{ formatFecha(cot.fecha) }} · {{ cot.hora }} hs</span>
              </div>
            </div>
          </section>

          <div class="divider" />

          <!-- PDF action -->
          <div class="pdf-action">
            <Transition name="fade" mode="out-in">
              <div v-if="pdfState === 'done'" key="done" class="pdf-success">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="var(--color-success)"/>
                  <path d="M7 12l3.5 3.5L17 9" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>PDF descargado</span>
              </div>
              <button v-else-if="pdfState === 'loading'" key="loading" class="btn-pdf btn-pdf--loading" disabled>
                <span class="spinner" aria-hidden="true" />
                Generando PDF...
              </button>
              <button v-else key="idle" class="btn-pdf" @click="descargarPDF">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="3" y="2" width="14" height="17" rx="2" stroke="currentColor" stroke-width="1.5"/>
                  <path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M10 14v4m0 0l-2-2m2 2l2-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Descargar PDF
              </button>
            </Transition>
          </div>

        </aside>

        <!-- Right: scaled PDF preview -->
        <div class="pdf-live-preview" aria-label="Vista previa del documento">
          <div class="pdf-scale-outer" :style="{ height: `calc(${totalPaginas} * 1123px * var(--s) + ${totalPaginas - 1} * 12px)` }">
            <div class="pdf-scale-inner">
              <PdfDocument v-if="cotizacion" ref="pdfDocRef" :cotizacion="cotizacion" />
            </div>
          </div>
        </div>

      </div>

      <div v-else class="not-found">
        <p>Cotización no encontrada.</p>
        <button class="btn-back" @click="router.push('/')">Volver al inicio</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.main-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Header */
.page-header {
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-neutral-200);
  flex-shrink: 0;
}

.page-header-left {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.btn-back {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 7px 14px;
  background: var(--color-neutral-100);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-neutral-200);
  transition: background var(--transition-fast), border-color var(--transition-fast);
  flex-shrink: 0;
}

.btn-back:hover {
  background: var(--color-neutral-200);
  border-color: var(--color-neutral-300);
}

.btn-back svg {
  width: 16px;
  height: 16px;
}

.header-meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.page-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  letter-spacing: 0.01em;
}

/* Detail layout */
.detail-layout {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-8);
  overflow: hidden;
}

/* Summary panel */
.summary-panel {
  width: 272px;
  flex-shrink: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  box-shadow: var(--shadow-sm);
  overflow-y: auto;
}

.section-title {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-disabled);
  margin-bottom: var(--space-3);
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info-row dt {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
  font-weight: 500;
}

.info-row dd {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  font-weight: 600;
}

.info-row code {
  font-family: var(--font-mono);
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: 700;
}

.divider {
  height: 1px;
  background: var(--color-neutral-100);
}

/* Generation card */
.generation-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 10px 12px;
  background: var(--color-neutral-50);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-md);
}

.gen-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  color: #fff;
  font-size: var(--font-size-xs);
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.gen-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.gen-name {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gen-time {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
}

/* PDF button */
.pdf-action {
  margin-top: auto;
}

.btn-pdf {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: 13px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 700;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
  box-shadow: 0 4px 14px rgba(4, 107, 210, 0.3);
}

.btn-pdf:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}

.btn-pdf--loading {
  opacity: 0.75;
  cursor: not-allowed;
}

.btn-pdf svg {
  width: 18px;
  height: 18px;
}

.pdf-success {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 13px;
  background: var(--color-success-light);
  border: 1.5px solid var(--color-success);
  border-radius: var(--radius-md);
  color: var(--color-success);
  font-weight: 700;
  font-size: var(--font-size-sm);
}

.pdf-success svg {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}

.spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.97);
}

/* Live PDF preview */
.pdf-live-preview {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  background: #d0d7e2;
  border-radius: var(--radius-lg);
  padding: 20px;
}

.pdf-scale-outer {
  --s: 0.72;
  width: calc(794px * var(--s));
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

/* Not found */
.not-found {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  color: var(--color-text-secondary);
}
</style>
