import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { publico: true },
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { roles: ['TECNICO', 'COMERCIAL', 'ADMIN'] },
  },
  // ── TECNICO + COMERCIAL ──────────────────────────────────
  {
    path: '/cotizaciones',
    name: 'cotizaciones',
    component: () => import('@/views/CotizacionListaView.vue'),
    meta: { roles: ['TECNICO', 'COMERCIAL', 'ADMIN'] },
  },
  {
    path: '/cotizaciones/nueva',
    name: 'cotizacion-nueva',
    component: () => import('@/views/CotizacionNuevaView.vue'),
    meta: { roles: ['TECNICO', 'ADMIN'] },
  },
  {
    path: '/cotizaciones/:id',
    name: 'cotizacion-detalle',
    component: () => import('@/views/CotizacionDetalleView.vue'),
    meta: { roles: ['TECNICO', 'COMERCIAL', 'ADMIN'] },
  },
  // ── COMERCIAL ────────────────────────────────────────────
  {
    path: '/comercial/:id',
    name: 'comercial',
    component: () => import('@/views/ComercialView.vue'),
    meta: { roles: ['COMERCIAL', 'ADMIN'] },
  },
  // ── ADMIN ────────────────────────────────────────────────
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/admin/AdminView.vue'),
    meta: { roles: ['ADMIN'] },
    children: [
      {
        path: '',
        redirect: '/admin/catalogo',
      },
      {
        path: 'catalogo',
        name: 'admin-catalogo',
        component: () => import('@/views/gestor/GestorCatalogoView.vue'),
      },
      {
        path: 'usuarios',
        name: 'admin-usuarios',
        component: () => import('@/views/admin/AdminUsuariosView.vue'),
      },
      {
        path: 'clientes',
        name: 'admin-clientes',
        component: () => import('@/views/admin/AdminClientesView.vue'),
      },
      {
        path: 'parametrias',
        name: 'admin-parametrias',
        component: () => import('@/views/admin/AdminParametriasView.vue'),
      },
      {
        path: 'auditoria',
        name: 'admin-auditoria',
        component: () => import('@/views/admin/AdminAuditoriaView.vue'),
      },
      {
        path: 'bloques',
        name: 'admin-bloques',
        component: () => import('@/views/gestor/GestorBloquesView.vue'),
      },
      {
        path: 'ejes',
        name: 'admin-ejes',
        component: () => import('@/views/gestor/GestorEjesView.vue'),
      },
      {
        path: 'nomenclador',
        name: 'admin-nomenclador',
        component: () => import('@/views/gestor/GestorNomencladorView.vue'),
      },
    ],
  },
  // ── GESTOR ───────────────────────────────────────────────
  {
    path: '/gestor',
    component: () => import('@/views/gestor/GestorView.vue'),
    meta: { roles: ['GESTOR'] },
    children: [
      { path: '', redirect: '/gestor/catalogo' },
      {
        path: 'catalogo',
        name: 'gestor-catalogo',
        component: () => import('@/views/gestor/GestorCatalogoView.vue'),
      },
      {
        path: 'bloques',
        name: 'gestor-bloques',
        component: () => import('@/views/gestor/GestorBloquesView.vue'),
      },
      {
        path: 'ejes',
        name: 'gestor-ejes',
        component: () => import('@/views/gestor/GestorEjesView.vue'),
      },
      {
        path: 'nomenclador',
        name: 'gestor-nomenclador',
        component: () => import('@/views/gestor/GestorNomencladorView.vue'),
      },
    ],
  },
  // ── Catch-all ────────────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// ── Guard global ─────────────────────────────────────────
router.beforeEach((to) => {
  if (to.meta.publico) return true

  const raw = localStorage.getItem('mirbla-auth')
  if (!raw) return { name: 'login' }

  try {
    const { accessToken, usuario } = JSON.parse(raw)
    if (!accessToken || !usuario) return { name: 'login' }

    const routeRoles = to.meta.roles as string[] | undefined
    const userRoles: string[] = Array.isArray(usuario.roles) ? usuario.roles : (usuario.rol ? [usuario.rol] : [])
    if (routeRoles && !routeRoles.some((r) => userRoles.includes(r))) {
      return userRoles.includes('GESTOR') ? { path: '/gestor/catalogo' } : { name: 'dashboard' }
    }
    return true
  } catch {
    return { name: 'login' }
  }
})

export default router
