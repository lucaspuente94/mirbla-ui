<script setup>
import { reactive, shallowRef, ref, computed } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import { CLIENTES_DATA } from '@/data/cotizaciones.js'

const clientes = reactive(CLIENTES_DATA.map(c => ({ ...c })))
const search   = ref('')
const showForm = shallowRef(false)
const saving   = shallowRef(false)
const saved    = shallowRef(false)
const confirmDeleteId = shallowRef(null)

const form = reactive({ id: '', empresa: '', contacto: '', email: '', telefono: '', ciudad: '' })

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  if (!q) return clientes
  return clientes.filter(c =>
    c.empresa.toLowerCase().includes(q) ||
    c.contacto.toLowerCase().includes(q) ||
    c.ciudad.toLowerCase().includes(q)
  )
})

function openNew() {
  Object.assign(form, { id: 'cl-' + Date.now(), empresa: '', contacto: '', email: '', telefono: '', ciudad: '' })
  showForm.value = true
}

async function guardar() {
  if (!form.empresa.trim()) return
  saving.value = true
  await new Promise(r => setTimeout(r, 700))
  clientes.push({ ...form })
  saving.value = false
  saved.value  = true
  showForm.value = false
  setTimeout(() => { saved.value = false }, 3000)
}

function confirmDelete(id) { confirmDeleteId.value = id }
function deleteCliente(id) {
  const idx = clientes.findIndex(c => c.id === id)
  if (idx !== -1) clientes.splice(idx, 1)
  confirmDeleteId.value = null
}

function initials(empresa) {
  return empresa.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

const AVATAR_COLORS = ['#046bd2', '#1A6835', '#7B2D8B', '#C85A00', '#334155', '#1e293b', '#045cb4']
function avatarColor(id) {
  const idx = parseInt(id.replace(/\D/g, '')) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx] || AVATAR_COLORS[0]
}
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">

      <!-- Header -->
      <header class="page-header">
        <div>
          <h1 class="page-title">Clientes</h1>
          <p class="page-subtitle">{{ clientes.length }} empresas registradas</p>
        </div>
        <div class="header-actions">
          <div class="search-wrap">
            <svg class="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.5"/>
              <path d="M14.5 14.5L18 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <input v-model="search" type="search" class="search-input" placeholder="Buscar empresa, contacto..." aria-label="Buscar clientes"/>
          </div>
          <button class="btn-primary" @click="openNew">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Alta de cliente
          </button>
        </div>
      </header>

      <!-- Feedback -->
      <Transition name="fade">
        <div v-if="saved" class="toast-success" role="status">
          <svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" fill="var(--color-success)"/><path d="M6 10l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Cliente agregado correctamente
        </div>
      </Transition>

      <!-- New client form -->
      <Transition name="slide-down">
        <div v-if="showForm" class="form-panel">
          <div class="form-panel-title">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="form-icon">
              <path d="M10 4v12M4 10h12" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Nuevo cliente
          </div>
          <div class="form-grid">
            <div class="field form-grid--full">
              <label class="field-label">Empresa <span class="required">*</span></label>
              <input v-model="form.empresa" type="text" class="field-input" placeholder="Razón social" autofocus />
            </div>
            <div class="field">
              <label class="field-label">Contacto</label>
              <input v-model="form.contacto" type="text" class="field-input" placeholder="Nombre y apellido" />
            </div>
            <div class="field">
              <label class="field-label">Ciudad</label>
              <input v-model="form.ciudad" type="text" class="field-input" placeholder="Ciudad, Provincia" />
            </div>
            <div class="field">
              <label class="field-label">Email</label>
              <input v-model="form.email" type="email" class="field-input" placeholder="contacto@empresa.com" />
            </div>
            <div class="field">
              <label class="field-label">Teléfono</label>
              <input v-model="form.telefono" type="tel" class="field-input" placeholder="011 XXXX-XXXX" />
            </div>
          </div>
          <div class="form-actions">
            <button class="btn-cancel" @click="showForm = false">Cancelar</button>
            <button class="btn-primary" @click="guardar" :disabled="saving || !form.empresa.trim()">
              <span v-if="saving"><span class="spinner"/>Guardando...</span>
              <span v-else>Guardar cliente</span>
            </button>
          </div>
        </div>
      </Transition>

      <!-- Client grid -->
      <div v-if="filtered.length" class="clients-grid">
        <div
          v-for="cliente in filtered"
          :key="cliente.id"
          class="client-card"
        >
          <div class="card-header">
            <div class="avatar" :style="{ background: avatarColor(cliente.id) }">{{ initials(cliente.empresa) }}</div>
            <div class="card-name">
              <span class="empresa-name">{{ cliente.empresa }}</span>
              <span class="ciudad-tag">{{ cliente.ciudad }}</span>
            </div>
            <button
              class="btn-delete-card"
              :class="{ 'btn-delete-card--confirm': confirmDeleteId === cliente.id }"
              @click="confirmDeleteId === cliente.id ? deleteCliente(cliente.id) : confirmDelete(cliente.id)"
              :title="confirmDeleteId === cliente.id ? 'Clic para confirmar' : 'Eliminar'"
            >
              <svg v-if="confirmDeleteId !== cliente.id" viewBox="0 0 16 16" fill="none">
                <path d="M3 4h10M6 4V3h4v1M5 4l.5 9h5l.5-9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span v-else class="confirm-text">¿Eliminar?</span>
            </button>
          </div>
          <div class="card-body">
            <div v-if="cliente.contacto" class="contact-row">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="contact-icon">
                <circle cx="8" cy="6" r="2.5" stroke="currentColor" stroke-width="1.3"/>
                <path d="M3 13c0-2.761 2.239-4 5-4s5 1.239 5 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <span>{{ cliente.contacto }}</span>
            </div>
            <div v-if="cliente.email" class="contact-row">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="contact-icon">
                <rect x="2" y="4" width="12" height="9" rx="1" stroke="currentColor" stroke-width="1.3"/>
                <path d="M2 6l6 4 6-4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <a :href="'mailto:' + cliente.email" class="contact-link">{{ cliente.email }}</a>
            </div>
            <div v-if="cliente.telefono" class="contact-row">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" class="contact-icon">
                <path d="M4 2h2l1 3-1.5 1.5a8 8 0 003 3L10 8l3 1v2a1 1 0 01-1 1A11 11 0 013 3a1 1 0 011-1z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
              </svg>
              <span>{{ cliente.telefono }}</span>
            </div>
          </div>
          <div class="card-footer">
            <button class="btn-cot">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 3h5l3 3v7a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
                <path d="M9 3v3h3" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
              </svg>
              Ver cotizaciones
            </button>
            <button class="btn-new-cot">Nueva cotización</button>
          </div>
        </div>
      </div>

      <!-- Empty search result -->
      <div v-else-if="search" class="empty-state">
        <svg viewBox="0 0 48 48" fill="none">
          <circle cx="20" cy="20" r="14" stroke="var(--color-neutral-300)" stroke-width="1.5"/>
          <path d="M30 30l10 10" stroke="var(--color-neutral-300)" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M16 20h8M20 16v8" stroke="var(--color-neutral-300)" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <p class="empty-title">Sin resultados para "{{ search }}"</p>
        <p class="empty-desc">Intentá con otro nombre de empresa o contacto.</p>
      </div>

    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow-y: auto; padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-6); }

.page-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
.page-title { font-size: var(--font-size-2xl); font-weight: 800; color: var(--color-text-primary); letter-spacing: -0.02em; }
.page-subtitle { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }

.header-actions { display: flex; align-items: center; gap: var(--space-3); }
.search-wrap { position: relative; }
.search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: var(--color-text-disabled); pointer-events: none; }
.search-input {
  padding: 9px 12px 9px 34px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background: var(--color-surface);
  width: 240px;
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.search-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }

.btn-primary {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 10px 18px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
}
.btn-primary:hover:not(:disabled) { background: var(--color-primary-hover); transform: translateY(-1px); }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-primary svg { width: 16px; height: 16px; }

.toast-success {
  display: flex; align-items: center; gap: var(--space-2);
  font-size: var(--font-size-sm); font-weight: 600; color: var(--color-success);
  background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4); width: fit-content;
}
.toast-success svg { width: 20px; height: 20px; flex-shrink: 0; }

/* Form panel */
.form-panel {
  background: linear-gradient(135deg, #FDFAF9 0%, #FFF8F7 100%);
  border: 1.5px solid #BFDBFE;
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  display: flex; flex-direction: column; gap: var(--space-4);
  max-width: 780px;
}
.form-panel-title { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-sm); font-weight: 700; color: var(--color-primary); }
.form-icon { width: 16px; height: 16px; flex-shrink: 0; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
.form-grid--full { grid-column: 1 / -1; }
.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field-label { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-secondary); }
.required { color: var(--color-primary); }
.field-input {
  padding: 9px 12px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  font-family: inherit;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
.field-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.form-actions { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3); }
.btn-cancel {
  padding: 9px 16px; font-size: var(--font-size-sm); font-weight: 600;
  color: var(--color-text-secondary); border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md); background: var(--color-surface);
  transition: background var(--transition-fast);
}
.btn-cancel:hover { background: var(--color-neutral-100); }

/* Client grid */
.clients-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: var(--space-4);
}
.client-card {
  background: var(--color-surface);
  border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  transition: box-shadow var(--transition-fast), transform var(--transition-fast);
  display: flex; flex-direction: column;
}
.client-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }

.card-header {
  display: flex; align-items: center; gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-neutral-100);
}
.avatar {
  width: 42px; height: 42px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: var(--font-size-sm); font-weight: 800; color: #fff;
  flex-shrink: 0; letter-spacing: 0.03em;
}
.card-name { flex: 1; min-width: 0; }
.empresa-name { display: block; font-size: var(--font-size-base); font-weight: 700; color: var(--color-text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ciudad-tag { display: inline-block; font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 2px; }

.btn-delete-card {
  width: 32px; height: 32px; border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  color: var(--color-neutral-300); flex-shrink: 0;
  transition: color var(--transition-fast), background var(--transition-fast);
}
.btn-delete-card:hover { color: var(--color-error); background: #FEF2F2; }
.btn-delete-card--confirm { color: var(--color-error); background: #FEF2F2; animation: pulse 0.5s ease; }
.btn-delete-card svg { width: 15px; height: 15px; }
.confirm-text { font-size: 10px; font-weight: 700; white-space: nowrap; }

.card-body { padding: var(--space-4); flex: 1; display: flex; flex-direction: column; gap: var(--space-2); }
.contact-row { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.contact-icon { width: 14px; height: 14px; flex-shrink: 0; color: var(--color-text-disabled); }
.contact-link { color: var(--color-primary); text-decoration: none; }
.contact-link:hover { text-decoration: underline; }

.card-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-neutral-100);
  background: var(--color-neutral-50);
}
.btn-cot {
  display: flex; align-items: center; gap: 5px;
  font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary);
  padding: 6px 10px; border: 1.5px solid var(--color-neutral-200); border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}
.btn-cot:hover { color: var(--color-primary); border-color: var(--color-primary); background: var(--color-primary-light); }
.btn-cot svg { width: 13px; height: 13px; }
.btn-new-cot {
  font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary);
  padding: 6px 10px; border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
}
.btn-new-cot:hover { background: var(--color-primary-light); }

/* Empty state */
.empty-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); }
.empty-state svg { width: 48px; height: 48px; }
.empty-title { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.empty-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); }

/* Animations */
.spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; vertical-align: middle; margin-right: 4px; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }
.fade-enter-active, .fade-leave-active { transition: opacity var(--transition-base); }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.slide-down-enter-active { transition: all 0.25s cubic-bezier(0.22,1,0.36,1); }
.slide-down-leave-active { transition: all 0.18s ease-in; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
