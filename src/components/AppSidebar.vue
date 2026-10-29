<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const navItems = [
  { label: 'Cotizaciones', icon: 'doc', to: '/' },
  { label: 'Clientes', icon: 'users', to: '/clientes' },
  { label: 'Catálogo', icon: 'grid', to: '/catalogo' },
]

const adminItems = [
  { label: 'Parametrías', icon: 'sliders', to: '/admin/parametrias' },
]

function isActive(to) {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}

function navigate(to) {
  router.push(to)
}

function logout() {
  router.push('/login')
}
</script>

<template>
  <aside class="sidebar" role="navigation" aria-label="Navegación principal">
    <div class="sidebar-header">
      <img src="/mirbla-logo.png" alt="Mirbla" class="sidebar-logo" />
    </div>

    <nav class="sidebar-nav">
      <ul class="nav-list">
        <li v-for="item in navItems" :key="item.to">
          <button
            class="nav-item"
            :class="{ 'nav-item--active': isActive(item.to) }"
            @click="navigate(item.to)"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <span class="nav-icon" aria-hidden="true">
              <!-- doc -->
              <svg v-if="item.icon === 'doc'" viewBox="0 0 20 20" fill="none">
                <path d="M5 3h7l4 4v10a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                <path d="M12 3v4h4M7 9h6M7 12h6M7 15h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <!-- users -->
              <svg v-if="item.icon === 'users'" viewBox="0 0 20 20" fill="none">
                <circle cx="8" cy="7" r="3" stroke="currentColor" stroke-width="1.5"/>
                <path d="M2 17c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M14 5a2 2 0 010 4M18 17c0-2.21-1.79-4-4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <!-- grid -->
              <svg v-if="item.icon === 'grid'" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="3" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="11" y="3" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="3" y="11" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="11" y="11" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
              </svg>
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </button>
        </li>
      </ul>

      <div class="nav-separator" aria-hidden="true" />

      <p class="nav-section-label">Administración</p>
      <ul class="nav-list">
        <li v-for="item in adminItems" :key="item.to">
          <button
            class="nav-item"
            :class="{ 'nav-item--active': isActive(item.to) }"
            @click="navigate(item.to)"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <span class="nav-icon" aria-hidden="true">
              <!-- settings -->
              <svg v-if="item.icon === 'settings'" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="2.5" stroke="currentColor" stroke-width="1.5"/>
                <path d="M10 3v1M10 16v1M3 10h1M16 10h1M4.929 4.929l.707.707M14.364 14.364l.707.707M4.929 15.071l.707-.707M14.364 5.636l.707-.707" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <!-- sliders -->
              <svg v-if="item.icon === 'sliders'" viewBox="0 0 20 20" fill="none">
                <line x1="4" y1="6" x2="16" y2="6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="4" y1="10" x2="16" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="4" y1="14" x2="16" y2="14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <circle cx="8" cy="6" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="13" cy="10" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="7" cy="14" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
              </svg>
            </span>
            <span class="nav-label">{{ item.label }}</span>
          </button>
        </li>
      </ul>
    </nav>

    <div class="sidebar-footer">
      <div class="user-info">
        <div class="user-avatar" aria-hidden="true">JR</div>
        <div class="user-details">
          <span class="user-name">Juan Rodríguez</span>
          <span class="user-role">Ingeniero</span>
        </div>
      </div>
      <button class="logout-btn" @click="logout" aria-label="Cerrar sesión">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M13 15l4-5-4-5M17 10H7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M10 17H5a1 1 0 01-1-1V4a1 1 0 011-1h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  height: 100vh;
  background: var(--color-surface);
  border-right: 1px solid var(--color-neutral-200);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  position: sticky;
  top: 0;
}

.sidebar-header {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid rgba(255,255,255,0.08);
  min-height: 64px;
  display: flex;
  align-items: center;
  background: #1e293b;
}

.sidebar-logo {
  height: 32px;
  width: auto;
  object-fit: contain;
  display: block;
}

.sidebar-nav {
  flex: 1;
  padding: var(--space-4) var(--space-3);
  overflow-y: auto;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
  transition: background var(--transition-fast), color var(--transition-fast);
  text-align: left;
}

.nav-item:hover {
  background: var(--color-neutral-100);
  color: var(--color-text-primary);
}

.nav-item--active {
  background: var(--color-primary-light);
  color: var(--color-primary);
  font-weight: 600;
}

.nav-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-icon svg {
  width: 100%;
  height: 100%;
}

.nav-label {
  flex: 1;
}

.nav-separator {
  height: 1px;
  background: var(--color-neutral-200);
  margin: var(--space-4) var(--space-3);
}

.nav-section-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-disabled);
  padding: 0 var(--space-3) var(--space-2);
}

.sidebar-footer {
  padding: var(--space-4);
  border-top: 1px solid var(--color-neutral-100);
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.user-info {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 1;
  min-width: 0;
}

.user-avatar {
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

.user-details {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user-name {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
}

.logout-btn {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
  flex-shrink: 0;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.logout-btn:hover {
  background: var(--color-neutral-100);
  color: var(--color-primary);
}

.logout-btn svg {
  width: 18px;
  height: 18px;
}
</style>
