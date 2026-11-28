<script setup>
defineProps({
  prev: { type: Boolean, default: true },
  next: { type: Boolean, default: true },
  nextLabel: { type: String, default: 'Siguiente' },
  nextDisabled: { type: Boolean, default: false },
  hint: { type: String, default: '' },
})
const emit = defineEmits(['prev', 'next'])
</script>

<template>
  <footer class="step-footer">
    <div class="footer-left">
      <button v-if="prev" class="btn btn--ghost" @click="emit('prev')">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        Anterior
      </button>
    </div>
    <p v-if="hint" class="footer-hint">{{ hint }}</p>
    <div class="footer-right">
      <slot />
      <button v-if="next" class="btn btn--primary" :disabled="nextDisabled" @click="emit('next')">
        <span v-if="nextDisabled" class="spinner" aria-hidden="true" />
        {{ nextLabel }}
        <svg v-if="!nextDisabled" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </footer>
</template>

<style scoped>
.step-footer {
  position: sticky; bottom: 0; z-index: 20;
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-4);
  padding: var(--space-3) var(--space-8);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-top: 1px solid var(--color-neutral-200);
}
.footer-left, .footer-right { display: flex; align-items: center; gap: var(--space-3); min-width: 120px; }
.footer-right { justify-content: flex-end; }
.footer-hint { font-size: var(--font-size-xs); color: var(--color-text-disabled); text-align: center; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.spinner { display: inline-block; width: 13px; height: 13px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
