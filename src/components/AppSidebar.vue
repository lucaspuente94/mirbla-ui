<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiListarCotizaciones } from '@/api/cotizaciones'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const usuario = computed(() => authStore.usuario)
const rol = computed(() => authStore.rol)

const pendientesCount = ref(0)

onMounted(async () => {
  if (rol.value === 'COMERCIAL') {
    try {
      const { data } = await apiListarCotizaciones({ estado: 'pendiente_precio', size: 1 })
      pendientesCount.value = data.totalElements
    } catch { /* silencioso */ }
  }
})

interface NavItem {
  label: string
  icon: string
  to: string
  roles: string[]
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: 'home', to: '/dashboard', roles: ['TECNICO', 'COMERCIAL'] },
  { label: 'Cotizaciones', icon: 'doc', to: '/cotizaciones', roles: ['TECNICO', 'COMERCIAL'] },
  // Admin
  { label: 'Dashboard', icon: 'home', to: '/dashboard', roles: ['ADMIN'] },
  { label: 'Cotizaciones', icon: 'doc', to: '/cotizaciones', roles: ['ADMIN'] },
  { label: 'Catálogo', icon: 'grid', to: '/admin/catalogo', roles: ['ADMIN'] },
  { label: 'Nomenclador', icon: 'sliders', to: '/admin/nomenclador', roles: ['ADMIN'] },
  { label: 'Usuarios', icon: 'users', to: '/admin/usuarios', roles: ['ADMIN'] },
  { label: 'Clientes', icon: 'briefcase', to: '/admin/clientes', roles: ['ADMIN'] },
  { label: 'Parámetros', icon: 'sliders', to: '/admin/parametrias', roles: ['ADMIN'] },
  { label: 'Auditoría', icon: 'audit', to: '/admin/auditoria', roles: ['ADMIN'] },
  // Gestor
  { label: 'Catálogo', icon: 'grid', to: '/gestor/catalogo', roles: ['GESTOR'] },
  { label: 'Nomenclador', icon: 'sliders', to: '/gestor/nomenclador', roles: ['GESTOR'] },
]

const visibles = computed(() =>
  rol.value ? navItems.filter((i) => i.roles.includes(rol.value!)) : []
)

function isActive(to: string) {
  if (to === '/dashboard') return route.path === '/dashboard'
  return route.path.startsWith(to)
}

function iniciales(nombre: string) {
  return nombre
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

async function logout() {
  await authStore.logout()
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
        <li v-for="item in visibles" :key="item.to + item.label">
          <button
            class="nav-item"
            :class="{ 'nav-item--active': isActive(item.to) }"
            @click="router.push(item.to)"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <span class="nav-icon" aria-hidden="true">
              <svg v-if="item.icon === 'home'" viewBox="0 0 20 20" fill="none">
                <path d="M3 9.5L10 3l7 6.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                <path d="M7 18v-6h6v6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
              </svg>
              <svg v-if="item.icon === 'doc'" viewBox="0 0 20 20" fill="none">
                <path d="M5 3h7l4 4v10a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                <path d="M12 3v4h4M7 9h6M7 12h6M7 15h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <svg v-if="item.icon === 'grid'" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="3" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="11" y="3" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="3" y="11" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
                <rect x="11" y="11" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1.5"/>
              </svg>
              <svg v-if="item.icon === 'users'" viewBox="0 0 20 20" fill="none">
                <circle cx="8" cy="7" r="3" stroke="currentColor" stroke-width="1.5"/>
                <path d="M2 17c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M14 5a2 2 0 010 4M18 17c0-2.21-1.79-4-4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <svg v-if="item.icon === 'briefcase'" viewBox="0 0 20 20" fill="none">
                <rect x="2" y="7" width="16" height="11" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
                <path d="M7 7V5a1 1 0 011-1h4a1 1 0 011 1v2M2 12h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              <svg v-if="item.icon === 'sliders'" viewBox="0 0 20 20" fill="none">
                <line x1="4" y1="6" x2="16" y2="6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="4" y1="10" x2="16" y2="10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="4" y1="14" x2="16" y2="14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                <circle cx="8" cy="6" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="13" cy="10" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="7" cy="14" r="2" fill="white" stroke="currentColor" stroke-width="1.5"/>
              </svg>
              <svg v-if="item.icon === 'audit'" viewBox="0 0 20 20" fill="none">
                <rect x="3" y="2" width="14" height="16" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
                <path d="M7 7h6M7 10h6M7 13h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="nav-label">{{ item.label }}</span>
            <span
              v-if="rol === 'COMERCIAL' && item.to === '/cotizaciones' && pendientesCount > 0"
              class="nav-badge"
            >{{ pendientesCount }}</span>
          </button>
        </li>
      </ul>
    </nav>

    <div class="sidebar-footer">
      <div class="user-info" v-if="usuario">
        <div class="user-avatar" aria-hidden="true">{{ iniciales(usuario.nombre) }}</div>
        <div class="user-details">
          <span class="user-name">{{ usuario.nombre }}</span>
          <span class="user-role">{{ (usuario.roles ?? [])[0] ?? '' }}</span>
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
.sidebar { width: var(--sidebar-width); height: 100vh; background: var(--color-surface); border-right: 1px solid var(--color-neutral-200); display: flex; flex-direction: column; flex-shrink: 0; position: sticky; top: 0; }
.sidebar-header { padding: var(--space-4) var(--space-5); border-bottom: 1px solid rgba(255,255,255,0.08); min-height: 64px; display: flex; align-items: center; background: var(--color-navy); }
.sidebar-logo { height: 32px; width: auto; object-fit: contain; }
.sidebar-nav { flex: 1; padding: var(--space-4) var(--space-3); overflow-y: auto; }
.nav-list { display: flex; flex-direction: column; gap: 2px; }
.nav-item { display: flex; align-items: center; gap: var(--space-3); width: 100%; padding: var(--space-2) var(--space-3); border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); transition: background var(--transition-fast), color var(--transition-fast); text-align: left; }
.nav-item:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.nav-item--active { background: var(--color-primary-light); color: var(--color-primary); font-weight: 600; }
.nav-icon { width: 18px; height: 18px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.nav-icon svg { width: 100%; height: 100%; }
.nav-label { flex: 1; }
.nav-badge {
  min-width: 18px; height: 18px; padding: 0 5px;
  background: var(--color-accent); color: #fff;
  border-radius: var(--radius-full);
  font-size: 11px; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.sidebar-footer { padding: var(--space-4); border-top: 1px solid var(--color-neutral-100); display: flex; align-items: center; gap: var(--space-3); }
.user-info { display: flex; align-items: center; gap: var(--space-3); flex: 1; min-width: 0; }
.user-avatar { width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(135deg, var(--color-primary), var(--color-accent)); color: #fff; font-size: var(--font-size-xs); font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.user-details { display: flex; flex-direction: column; min-width: 0; }
.user-name { font-size: var(--font-size-sm); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-role { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.logout-btn { width: 32px; height: 32px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-text-secondary); flex-shrink: 0; transition: background var(--transition-fast), color var(--transition-fast); }
.logout-btn:hover { background: var(--color-neutral-100); color: var(--color-primary); }
.logout-btn svg { width: 18px; height: 18px; }
</style>
