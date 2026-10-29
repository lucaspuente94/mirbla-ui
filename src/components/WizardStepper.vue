<script setup>
import { computed } from 'vue'

const props = defineProps({
  steps: { type: Array, required: true },
  currentStep: { type: Number, required: true }, // 1-based
})

function stepStatus(index) {
  const n = index + 1
  if (n < props.currentStep) return 'completed'
  if (n === props.currentStep) return 'active'
  return 'pending'
}
</script>

<template>
  <div class="stepper" role="list" aria-label="Pasos del proceso">
    <div
      v-for="(step, index) in steps"
      :key="index"
      class="step-wrapper"
      role="listitem"
    >
      <div
        class="step"
        :class="`step--${stepStatus(index)}`"
        :aria-current="stepStatus(index) === 'active' ? 'step' : undefined"
      >
        <div class="step-circle">
          <!-- Completed: checkmark -->
          <svg v-if="stepStatus(index) === 'completed'" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 8l3.5 3.5L13 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <!-- Active or pending: number -->
          <span v-else>{{ index + 1 }}</span>
        </div>
        <div class="step-info">
          <span class="step-number">Paso {{ index + 1 }}</span>
          <span class="step-label">{{ step }}</span>
        </div>
      </div>
      <!-- Connector line (not after last) -->
      <div v-if="index < steps.length - 1" class="step-connector" :class="{ 'step-connector--done': stepStatus(index) === 'completed' }" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  align-items: flex-start;
  gap: 0;
  padding: var(--space-6) var(--space-8);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-neutral-200);
}

.step-wrapper {
  display: flex;
  align-items: center;
  flex: 1;
}

.step {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  white-space: nowrap;
  flex-shrink: 0;
}

.step-circle {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: 700;
  flex-shrink: 0;
  transition: background var(--transition-base), border-color var(--transition-base), color var(--transition-base);
  border: 2px solid var(--color-neutral-300);
  color: var(--color-text-disabled);
  background: var(--color-surface);
}

.step-circle svg {
  width: 14px;
  height: 14px;
}

.step--active .step-circle {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #fff;
  box-shadow: 0 0 0 4px var(--color-primary-light);
}

.step--completed .step-circle {
  background: var(--color-success);
  border-color: var(--color-success);
  color: #fff;
}

.step-info {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.step-number {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
  font-weight: 500;
}

.step--active .step-number {
  color: var(--color-primary);
}

.step--completed .step-number {
  color: var(--color-success);
}

.step-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-disabled);
}

.step--active .step-label {
  color: var(--color-text-primary);
}

.step--completed .step-label {
  color: var(--color-text-secondary);
}

.step-connector {
  flex: 1;
  height: 2px;
  background: var(--color-neutral-300);
  margin: 0 var(--space-3);
  margin-top: -16px; /* align with circle center */
  transition: background var(--transition-base);
}

.step-connector--done {
  background: var(--color-success);
}
</style>
