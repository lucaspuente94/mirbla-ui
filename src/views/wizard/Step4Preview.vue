<script setup>
import { shallowRef, ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useWizard } from '@/composables/useWizard.js'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import WizardFooter from '@/components/wizard/WizardFooter.vue'
import { generatePdf } from '@/composables/usePdfGenerator.js'
import { useBorradores } from '@/composables/useBorradores.js'
import { moneda } from '@/domain/unidades.js'
import { apiEnviarAComercial } from '@/api/cotizaciones.ts'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const { form, construirCotizacion, prevStep, resetWizard, totalPrincipales, itemsSinPrecio } = useWizard()
const { quitar } = useBorradores()
const authStore = useAuthStore()

const cotizacion = computed(() => construirCotizacion())
const pdfState = shallowRef('idle')    // 'idle' | 'loading' | 'done'
const envioState = shallowRef('idle')  // 'idle' | 'loading' | 'done' | 'error'
const pdfDocRef = ref(null)
const escala = shallowRef(0.72)

const totalPaginas = computed(() => pdfDocRef.value?.totalPaginas ?? 2)
const alturaEscalada = computed(() => `calc(${totalPaginas.value} * 1123px * var(--s) + ${(totalPaginas.value - 1) * 20}px)`)

const nombreArchivo = computed(() => {
  const refVal = (form.refInterna || 'oferta').replace(/\s+/g, '')
  const cli = (form.cliente || '').replace(/[^\w]+/g, '')
  return `${refVal}_${cli}_${form.fecha}.pdf`
})

// PDF local (html2canvas) — siempre disponible como alternativa
async function descargarPDF() {
  pdfState.value = 'loading'
  await nextTick()
  try {
    await generatePdf(pdfDocRef.value.$el, nombreArchivo.value)
    pdfState.value = 'done'
  } catch (e) {
    console.error('PDF generation error:', e)
    pdfState.value = 'idle'
  }
}

// Envío al backend + redirect al detalle
async function enviarAComercial() {
  if (!form.cotizacionId) return
  const idParaRedirigir = form.cotizacionId
  envioState.value = 'loading'
  try {
    await apiEnviarAComercial(idParaRedirigir)
    if (form.borradorId) quitar(form.borradorId)
    resetWizard()
    router.push(`/cotizaciones/${idParaRedirigir}`)
  } catch (e) {
    console.error('Error al enviar a comercial:', e)
    envioState.value = 'error'
  }
}

function volverAlInicio() {
  if (form.borradorId) quitar(form.borradorId)
  resetWizard()
  router.push('/')
}
</script>

<template>
  <div class="step-container">
    <div class="preview-bar">
      <div>
        <p class="step-eyebrow">Paso 4 · Documento final</p>
        <h2 class="preview-title">{{ cotizacion.meta.refInterna || 'Oferta' }} <span class="preview-sub">{{ totalPaginas }} páginas · {{ cotizacion.comercial.incluir ? 'técnica + comercial' : 'solo técnica' }}</span></h2>
      </div>
      <div v-if="!authStore.esTecnico" class="total-box" title="Suma de los ítems principales; no se imprime en el PDF">
        <span class="total-l">Total de la cotización</span>
        <span class="total-v">{{ moneda(totalPrincipales, form.comercial.moneda) }}</span>
        <span class="total-f">{{ itemsSinPrecio ? `${itemsSinPrecio} sin precio · ` : '' }}{{ form.comercial.incluir ? 'precios en la oferta comercial' : 'no se imprime, solo técnica' }}</span>
      </div>
      <div class="zoom" role="group" aria-label="Zoom">
        <button v-for="z in [0.55, 0.72, 0.9]" :key="z" class="zoom-btn" :class="{ activo: escala === z }" @click="escala = z">{{ Math.round(z * 100) }}%</button>
      </div>
    </div>

    <div class="pdf-live-preview" aria-label="Vista previa del documento">
      <div class="pdf-scale-outer" :style="{ height: alturaEscalada, '--s': escala }">
        <div class="pdf-scale-inner">
          <PdfDocument ref="pdfDocRef" :cotizacion="cotizacion" />
        </div>
      </div>
    </div>

    <WizardFooter :next="false" @prev="prevStep" :hint="nombreArchivo">
      <div class="footer-actions">
        <!-- Aviso si falta guardar el encabezado -->
        <p v-if="!form.cotizacionId" class="footer-aviso" role="alert">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.5L14 13.5H2L8 2.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 7v3M8 11.5v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          Volvé al paso 2 para guardar el encabezado antes de enviar.
        </p>

        <!-- Botón descargar PDF local (siempre disponible) -->
        <Transition name="fade" mode="out-in">
          <span v-if="pdfState === 'done'" key="pdf-ok" class="pdf-success">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--color-success)"/><path d="M7 12l3.5 3.5L17 9" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            PDF descargado
          </span>
          <button v-else-if="pdfState === 'loading'" key="pdf-loading" class="btn btn--ghost" disabled>
            <span class="spinner spinner--dark" aria-hidden="true" />Generando…
          </button>
          <button v-else key="pdf-idle" class="btn btn--ghost" @click="descargarPDF">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3" y="2" width="14" height="17" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            Descargar PDF
          </button>
        </Transition>

        <!-- Botón principal: Enviar a Comercial -->
        <template v-if="form.cotizacionId">
          <Transition name="fade" mode="out-in">
            <div v-if="envioState === 'done'" key="env-ok" class="pdf-done">
              <span class="pdf-success">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--color-success)"/><path d="M7 12l3.5 3.5L17 9" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Enviado
              </span>
              <button class="btn btn--ghost" @click="volverAlInicio">Volver al inicio</button>
            </div>
            <div v-else-if="envioState === 'error'" key="env-err" class="pdf-done">
              <span class="env-error">Error al enviar. Intentá de nuevo.</span>
              <button class="btn btn--accent" @click="enviarAComercial">Reintentar</button>
            </div>
            <button v-else-if="envioState === 'loading'" key="env-loading" class="btn btn--accent" disabled>
              <span class="spinner" aria-hidden="true" />Enviando…
            </button>
            <button v-else key="env-idle" class="btn btn--accent" @click="enviarAComercial">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M17 3L3 9l5 3 2 5 7-14z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
              Enviar a Comercial
            </button>
          </Transition>
        </template>
      </div>
    </WizardFooter>
  </div>
</template>

<style scoped>
.preview-bar { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--space-4); padding: var(--space-6) var(--space-8) var(--space-4); }
.total-box { display: flex; flex-direction: column; align-items: flex-end; margin-left: auto; padding-right: var(--space-4); border-right: 1px solid var(--color-neutral-300); }
.total-l { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); }
.total-v { font-family: var(--font-mono); font-size: var(--font-size-2xl); font-weight: 600; color: var(--color-text-primary); font-variant-numeric: tabular-nums; line-height: 1.15; }
.total-f { font-size: 10.5px; color: var(--color-text-secondary); }
.preview-title { font-size: var(--font-size-2xl); font-weight: 600; letter-spacing: -0.02em; display: flex; align-items: baseline; gap: var(--space-3); flex-wrap: wrap; }
.preview-sub { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); letter-spacing: 0.02em; }

.zoom { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); }
.zoom-btn { padding: 5px 10px; border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn.activo { background: var(--color-surface); color: var(--color-text-primary); box-shadow: var(--shadow-sm); }

.pdf-live-preview { flex: 1; margin: 0 var(--space-8) var(--space-6); background: var(--color-neutral-200); background-image: radial-gradient(var(--color-neutral-300) 0.8px, transparent 0.8px); background-size: 14px 14px; border-radius: var(--radius-lg); padding: var(--space-6); border: 1px solid var(--color-neutral-300); }
.pdf-scale-outer { width: calc(794px * var(--s)); margin: 0 auto; position: relative; transition: height 200ms ease, width 200ms ease; }
.pdf-scale-inner { position: absolute; top: 0; left: 0; transform: scale(var(--s)); transform-origin: top left; width: 794px; pointer-events: none; transition: transform 200ms var(--ease-move); }
.pdf-scale-inner :deep(.pdf-page) { box-shadow: 0 6px 28px rgba(22, 27, 38, 0.18); margin-bottom: 20px; }

.footer-actions { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; justify-content: flex-end; }
.footer-aviso { display: inline-flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); color: var(--color-warning); font-weight: 500; }
.footer-aviso svg { width: 14px; height: 14px; flex-shrink: 0; }
.env-error { font-size: var(--font-size-sm); color: var(--color-error); font-weight: 600; }
.pdf-done { display: flex; align-items: center; gap: var(--space-3); }
.pdf-success { display: inline-flex; align-items: center; gap: 8px; color: var(--color-success); font-weight: 600; font-size: var(--font-size-sm); }
.pdf-success svg { width: 20px; height: 20px; }
.spinner { display: inline-block; width: 15px; height: 15px; border: 2px solid rgba(255, 255, 255, 0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
.spinner--dark { border-color: rgba(0,0,0,0.15); border-top-color: var(--color-text-primary); }
@keyframes spin { to { transform: rotate(360deg); } }
.fade-enter-active, .fade-leave-active { transition: opacity 180ms ease, transform 180ms var(--ease-enter); }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: scale(0.97); }
</style>
