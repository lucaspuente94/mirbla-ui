<script setup>
import { shallowRef, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import WizardResumen from '@/components/wizard/WizardResumen.vue'
import { useWizard } from '@/composables/useWizard.js'
import { useSesion } from '@/composables/useSesion.js'
import { useBorradores } from '@/composables/useBorradores.js'
import Step1Origen from './Step1Origen.vue'
import Step2Encabezado from './Step2Encabezado.vue'
import Step3Items from './Step3Items.vue'
import Step4Preview from './Step4Preview.vue'

const router = useRouter()
const { step, totalSteps, form, resetWizard, retomar } = useWizard()
const { usuario } = useSesion()
const { guardar } = useBorradores()

const STEPS = ['Origen', 'Encabezado y proceso', 'Ítems', 'Documento']

const hayContenido = computed(() => Boolean(form.cliente || form.items.length))
const titulo = computed(() => {
  if (form.retomada) return `${form.retomada.estado === 'en_revision' ? 'Corrigiendo' : 'Editando'} · ${form.refInterna}`
  return form.borradorId ? `Borrador · ${form.refInterna || 'sin referencia'}` : 'Nueva cotización'
})

const idAEditar = Number(useRoute().params.id) || null
const errorRetomar = shallowRef('')

onMounted(async () => {
  if (!idAEditar) {
    // Quedó abierta una cotización guardada: "nueva" arranca de cero.
    if (form.retomada) resetWizard()
    return
  }
  try {
    await retomar(idAEditar)
  } catch {
    errorRetomar.value = 'No se pudo abrir la cotización.'
  }
})
const guardadoHora = shallowRef('')
let timerGuardado = 0

function guardarBorrador() {
  const b = guardar(form, usuario.value)
  form.borradorId = b.id
  guardadoHora.value = b.hora
  clearTimeout(timerGuardado)
  timerGuardado = setTimeout(() => { guardadoHora.value = '' }, 3000)
}

// Salir sin perder lo cargado: si hay algo, queda como borrador del usuario.
function backToDashboard() {
  // Una cotización retomada ya vive en el servidor: no se guarda como borrador local.
  if (hayContenido.value && !idAEditar) guardar(form, usuario.value)
  resetWizard()
  router.push(idAEditar ? `/cotizaciones/${idAEditar}` : '/')
}
</script>

<template>
  <div class="wizard-layout">
    <header class="wizard-topbar">
      <button class="back-btn" @click="backToDashboard" aria-label="Volver al inicio">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <img src="/mirbla-logo.png" alt="Mirbla" class="topbar-logo" />
      <span class="topbar-sep" aria-hidden="true"></span>
      <span class="wizard-title">{{ titulo }}</span>

      <div v-if="step > 1 && !form.retomada" class="topbar-guardar">
        <Transition name="fade" mode="out-in">
          <span v-if="guardadoHora" key="ok" class="guardado-ok">Guardado {{ guardadoHora }}</span>
          <button v-else key="btn" class="btn-guardar" :disabled="!hayContenido" @click="guardarBorrador">Guardar borrador</button>
        </Transition>
      </div>

      <div class="topbar-progress" aria-label="Progreso">
        <span class="progress-label"><strong>{{ STEPS[step - 1] }}</strong> · paso {{ step }} de {{ totalSteps }}</span>
        <span class="progress-track" aria-hidden="true"><span class="progress-fill" :style="{ transform: `scaleX(${step / totalSteps})` }"></span></span>
      </div>
    </header>

    <p v-if="errorRetomar" class="pedido pedido--error" role="alert">{{ errorRetomar }}</p>
    <div v-else-if="form.retomada?.motivo" class="pedido" role="note">
      <strong>Comercial pidió corregir:</strong> {{ form.retomada.motivo }}
      <ul v-if="form.retomada.items.length">
        <li v-for="it in form.retomada.items" :key="it.numero"><b>Ítem {{ it.numero }}</b>{{ it.nota ? ` — ${it.nota}` : '' }}</li>
      </ul>
    </div>

    <div class="wizard-main">
      <WizardResumen />
      <div class="wizard-body">
        <Transition name="step" mode="out-in">
          <Step1Origen v-if="step === 1" key="step1" />
          <Step2Encabezado v-else-if="step === 2" key="step2" />
          <Step3Items v-else-if="step === 3" key="step3" />
          <Step4Preview v-else-if="step === 4" key="step4" />
        </Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wizard-layout { min-height: 100vh; background: var(--color-background); display: flex; flex-direction: column; }
.wizard-topbar { display: flex; align-items: center; gap: var(--space-4); height: var(--header-height); padding: 0 var(--space-6); background: var(--color-navy); color: #fff; position: sticky; top: 0; z-index: 100; }
.topbar-logo { height: 26px; width: auto; object-fit: contain; }
.topbar-sep { width: 1px; height: 22px; background: rgba(255,255,255,0.15); }
.back-btn { width: 34px; height: 34px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,0.6); transition: background 150ms ease, color 150ms ease; flex-shrink: 0; }
.back-btn:hover { background: rgba(255,255,255,0.08); color: #fff; }
.back-btn svg { width: 20px; height: 20px; }
.wizard-title { font-family: var(--font-display); font-size: var(--font-size-md); font-weight: 600; color: rgba(255,255,255,0.85); letter-spacing: -0.01em; }

.topbar-guardar { margin-left: auto; display: flex; align-items: center; min-width: 140px; justify-content: flex-end; }
.btn-guardar { padding: 7px 12px; border-radius: var(--radius-md); font-size: var(--font-size-xs); font-weight: 600; color: rgba(255,255,255,0.85); border: 1px solid rgba(255,255,255,0.25); transition: background 150ms ease, color 150ms ease, transform 120ms var(--ease-enter); }
.btn-guardar:hover:not(:disabled) { background: rgba(255,255,255,0.1); color: #fff; }
.btn-guardar:active:not(:disabled) { transform: scale(0.97); }
.btn-guardar:disabled { opacity: 0.4; cursor: not-allowed; }
.guardado-ok { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-success-light); }
.fade-enter-active { transition: opacity 180ms var(--ease-enter); }
.fade-leave-active { transition: opacity 100ms ease-out; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.topbar-progress { margin-left: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 6px; min-width: 220px; }
.progress-label { font-size: var(--font-size-xs); color: rgba(255,255,255,0.55); font-family: var(--font-mono); letter-spacing: 0.02em; }
.progress-label strong { color: #fff; font-weight: 600; }
.progress-track { width: 220px; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.12); overflow: hidden; display: block; }
.progress-fill { display: block; height: 100%; width: 100%; background: var(--color-accent); transform-origin: left; transition: transform 400ms var(--ease-move); }

.pedido { margin: 0; padding: var(--space-3) var(--space-6); background: var(--color-warning-light); border-bottom: 1px solid var(--color-warning); font-size: var(--font-size-sm); animation: pedido-entra 260ms var(--ease-enter); }
.pedido strong { color: var(--color-warning); }
.pedido ul { margin: 4px 0 0; padding-left: 18px; font-size: var(--font-size-xs); }
.pedido b { font-family: var(--font-mono); }
.pedido--error { background: var(--color-error-light); border-color: var(--color-error); color: var(--color-error); font-weight: 600; }
@keyframes pedido-entra { from { opacity: 0; transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .pedido { animation: none; } }

.wizard-main { flex: 1; display: flex; align-items: stretch; }
.wizard-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.step-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.step-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; }
.step-enter-from { opacity: 0; transform: translateY(8px); }
.step-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 1100px) {
  .wizard-main { flex-direction: column; }
  .topbar-progress { display: none; }
}
</style>
