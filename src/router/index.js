import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
    },
    {
      path: '/clientes',
      name: 'clientes',
      component: () => import('@/views/ClientesView.vue'),
    },
    {
      path: '/catalogo',
      name: 'catalogo',
      component: () => import('@/views/CatalogoView.vue'),
    },
    {
      path: '/cotizacion/nueva',
      name: 'wizard',
      component: () => import('@/views/wizard/WizardView.vue'),
    },
    {
      path: '/cotizacion/:id',
      name: 'cotizacion-detail',
      component: () => import('@/views/CotizacionDetailView.vue'),
    },
    {
      path: '/admin/parametrias',
      name: 'parametrias',
      component: () => import('@/views/admin/ParametriasView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/login',
    },
  ],
})

export default router
