<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import WizardStepper from '@/components/WizardStepper.vue'
import { useWizard } from '@/composables/useWizard.js'
import Step1Origen from './Step1Origen.vue'
import Step2Encabezado from './Step2Encabezado.vue'
import Step3Items from './Step3Items.vue'
import Step4Personalizacion from './Step4Personalizacion.vue'
import Step5Preview from './Step5Preview.vue'

const router = useRouter()
const { step, resetWizard } = useWizard()

const STEPS = ['Origen', 'Encabezado', 'Ítems', 'Personalización', 'Preview']

function backToDashboard() {
  resetWizard()
  router.push('/')
}
</script>

<template>
  <div class="wizard-layout">
    <!-- Top bar -->
    <header class="wizard-topbar">
      <button class="back-btn" @click="backToDashboard" aria-label="Volver al inicio">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <img src="/mirbla-logo.png" alt="Mirbla" class="topbar-logo" />
      <span class="wizard-title">Nueva Cotización</span>
    </header>

    <!-- Stepper -->
    <WizardStepper :steps="STEPS" :currentStep="step" />

    <!-- Step content -->
    <div class="wizard-body">
      <Transition name="step" mode="out-in">
        <Step1Origen v-if="step === 1" key="step1" />
        <Step2Encabezado v-else-if="step === 2" key="step2" />
        <Step3Items v-else-if="step === 3" key="step3" />
        <Step4Personalizacion v-else-if="step === 4" key="step4" />
        <Step5Preview v-else-if="step === 5" key="step5" />
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.wizard-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--color-background);
}

.wizard-topbar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: var(--header-height);
  padding: 0 var(--space-8);
  background: #1e293b;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  position: sticky;
  top: 0;
  z-index: 100;
}

.topbar-logo {
  height: 28px;
  width: auto;
  object-fit: contain;
  display: block;
}

.back-btn {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255,255,255,0.6);
  transition: background var(--transition-fast), color var(--transition-fast);
  flex-shrink: 0;
}

.back-btn:hover {
  background: rgba(255,255,255,0.08);
  color: #fff;
}

.back-btn svg {
  width: 20px;
  height: 20px;
}

.wizard-title {
  font-size: var(--font-size-md);
  font-weight: 600;
  color: rgba(255,255,255,0.5);
  margin-left: auto;
}

.wizard-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* Step transitions */
.step-enter-active,
.step-leave-active {
  transition: opacity var(--transition-base), transform var(--transition-base);
}

.step-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.step-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
</style>
