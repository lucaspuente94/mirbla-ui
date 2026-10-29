<script setup>
defineProps({
  size: { type: String, default: 'md' }, // sm | md | lg
  dark: { type: Boolean, default: false },
})
</script>

<template>
  <div class="logo" :class="[`logo--${size}`, { 'logo--dark': dark }]">
    <svg
      class="logo-icon"
      viewBox="0 0 32 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <!-- Flame shape -->
      <path
        d="M16 2C16 2 8 10 8 19C8 23.418 11.582 27 16 27C20.418 27 24 23.418 24 19C24 16 22 13 20 11C20 11 21 15 18 17C18 17 19 12 16 2Z"
        fill="url(#flame-gradient)"
      />
      <path
        d="M12 22C12 22 13 18 16 17C16 17 14 20 15 23C13.8 22.6 12.8 21.9 12 22Z"
        fill="#F1C40F"
        opacity="0.9"
      />
      <!-- Bottom band / base -->
      <rect x="6" y="30" width="20" height="4" rx="2" fill="url(#band-gradient)" />
      <defs>
        <linearGradient id="flame-gradient" x1="16" y1="2" x2="16" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#C0392B" />
          <stop offset="50%" stop-color="#E67E22" />
          <stop offset="100%" stop-color="#F1C40F" />
        </linearGradient>
        <linearGradient id="band-gradient" x1="6" y1="32" x2="26" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#C0392B" />
          <stop offset="50%" stop-color="#E67E22" />
          <stop offset="100%" stop-color="#F1C40F" />
        </linearGradient>
      </defs>
    </svg>
    <div class="logo-text">
      <span class="logo-name">Mirbla</span>
      <span class="logo-tagline">ingeniería en dosificación</span>
    </div>
  </div>
</template>

<style scoped>
.logo {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  user-select: none;
}

.logo-icon {
  flex-shrink: 0;
  transition: transform var(--transition-base);
}

.logo--sm .logo-icon { width: 22px; height: 28px; }
.logo--md .logo-icon { width: 28px; height: 35px; }
.logo--lg .logo-icon { width: 40px; height: 50px; }

.logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.logo-name {
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-navy);
}

.logo--dark .logo-name {
  color: #fff;
}

.logo--sm .logo-name  { font-size: var(--font-size-lg); }
.logo--md .logo-name  { font-size: var(--font-size-xl); }
.logo--lg .logo-name  { font-size: var(--font-size-3xl); }

.logo-tagline {
  font-size: var(--font-size-xs);
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: lowercase;
  color: var(--color-text-secondary);
}

.logo--dark .logo-tagline {
  color: rgba(255, 255, 255, 0.65);
}

.logo--sm .logo-tagline { display: none; }
</style>
