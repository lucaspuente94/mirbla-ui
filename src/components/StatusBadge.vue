<script setup>
defineProps({
  estado: { type: String, required: true },
})
</script>

<template>
  <span class="badge" :class="`badge--${estado.toLowerCase()}`">
    {{ estado }}
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
}

.badge--borrador {
  background: var(--color-neutral-200);
  color: var(--color-neutral-700);
}

.badge--generada {
  background: var(--color-success-light);
  color: var(--color-success);
}

.badge--enviada {
  background: var(--color-info-light);
  color: var(--color-info);
}
</style>
