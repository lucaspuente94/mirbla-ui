<script setup>
import { reactive, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const form = reactive({ email: '', password: '' })
const loading = shallowRef(false)
const error = shallowRef('')

async function handleLogin() {
  if (!form.email || !form.password) {
    error.value = 'Completá los dos campos para continuar.'
    return
  }
  error.value = ''
  loading.value = true
  // Simular latencia de red
  await new Promise((r) => setTimeout(r, 800))
  loading.value = false
  router.push('/')
}
</script>

<template>
  <div class="login-page">
    <!-- Decorative background -->
    <div class="login-bg" aria-hidden="true">
      <div class="bg-shape bg-shape--1" />
      <div class="bg-shape bg-shape--2" />
      <div class="bg-shape bg-shape--3" />
    </div>

    <div class="login-container">
      <!-- Logo section -->
      <div class="login-brand">
        <div class="login-logo-wrap">
          <img src="/mirbla-logo.png" alt="Mirbla" class="login-logo" />
        </div>
        <p class="login-subtitle">Sistema de Cotización Industrial</p>
      </div>

      <!-- Card -->
      <div class="login-card" role="main">
        <h1 class="card-title">Ingresar al sistema</h1>
        <p class="card-desc">Accedé con tus credenciales corporativas</p>

        <form class="login-form" @submit.prevent="handleLogin" novalidate>
          <div class="field">
            <label class="field-label" for="email">Correo electrónico</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="field-input"
              placeholder="usuario@mirbla.com.ar"
              autocomplete="email"
              :disabled="loading"
            />
          </div>

          <div class="field">
            <label class="field-label" for="password">Contraseña</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              class="field-input"
              placeholder="••••••••"
              autocomplete="current-password"
              :disabled="loading"
            />
          </div>

          <p v-if="error" class="form-error" role="alert">{{ error }}</p>

          <button type="submit" class="btn-login" :disabled="loading">
            <span v-if="!loading">Ingresar</span>
            <span v-else class="btn-loading">
              <span class="spinner" aria-hidden="true" />
              Verificando...
            </span>
          </button>
        </form>

        <p class="login-hint">Demo: ingresá cualquier email y contraseña</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-background);
  position: relative;
  overflow: hidden;
}

/* Decorative shapes */
.login-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.bg-shape {
  position: absolute;
  border-radius: 50%;
  opacity: 0.06;
}

.bg-shape--1 {
  width: 600px;
  height: 600px;
  background: var(--color-primary);
  top: -200px;
  right: -200px;
}

.bg-shape--2 {
  width: 400px;
  height: 400px;
  background: var(--color-accent);
  bottom: -150px;
  left: -100px;
}

.bg-shape--3 {
  width: 200px;
  height: 200px;
  background: var(--color-gold);
  top: 50%;
  left: 20%;
}

/* Layout */
.login-container {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-8);
  width: 100%;
  max-width: 400px;
  padding: var(--space-6);
}

.login-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
}

.login-logo-wrap {
  background: #1e293b;
  border-radius: var(--radius-lg);
  padding: 16px 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
}

.login-logo {
  height: 36px;
  width: auto;
  display: block;
}

.login-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  font-weight: 500;
  letter-spacing: 0.02em;
}

/* Card */
.login-card {
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  padding: var(--space-8);
  width: 100%;
  border: 1px solid var(--color-neutral-200);
}

.card-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: var(--space-1);
}

.card-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-6);
}

/* Form */
.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.field-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
}

.field-input {
  padding: 10px 14px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background: var(--color-surface);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
  outline: none;
}

.field-input::placeholder {
  color: var(--color-neutral-400);
}

.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.field-input:disabled {
  background: var(--color-neutral-100);
  color: var(--color-text-disabled);
}

.form-error {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  font-weight: 500;
}

.btn-login {
  width: 100%;
  padding: 12px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-md);
  font-weight: 600;
  border-radius: var(--radius-md);
  margin-top: var(--space-2);
  transition: background var(--transition-fast), transform var(--transition-fast), opacity var(--transition-fast);
}

.btn-login:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}

.btn-login:active:not(:disabled) {
  transform: translateY(0);
}

.btn-login:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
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

.login-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
  text-align: center;
  margin-top: var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-neutral-100);
}
</style>
