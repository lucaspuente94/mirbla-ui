<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import IndicadorKpi from '@/components/dashboard/IndicadorKpi.vue'
import ListaPendientes from '@/components/dashboard/ListaPendientes.vue'
import { useAuthStore } from '@/stores/auth'
import { apiGetDashboard } from '@/api/dashboard'
import { ESTADO_LABELS } from '@/types'
import type { Dashboard, EstadoCotizacion, FilaDashboard } from '@/types'

const router = useRouter()
const authStore = useAuthStore()

const tablero = ref<Dashboard | null>(null)
const estadoCarga = ref<'cargando' | 'listo' | 'error'>('cargando')

async function cargar() {
  estadoCarga.value = 'cargando'
  try {
    tablero.value = (await apiGetDashboard()).data
    estadoCarga.value = 'listo'
  } catch {
    estadoCarga.value = 'error'
  }
}
onMounted(cargar)

const tecnico = computed(() => tablero.value?.tecnico ?? null)
const comercial = computed(() => tablero.value?.comercial ?? null)
const general = computed(() => tablero.value?.general ?? null)

const EMBUDO: EstadoCotizacion[] = ['borrador_tecnico', 'en_revision', 'pendiente_precio', 'en_proceso_comercial', 'lista_para_generar', 'generada']
const embudo = computed(() => {
  const porEstado = general.value?.porEstado ?? {}
  const mayor = Math.max(1, ...EMBUDO.map((e) => porEstado[e] ?? 0))
  return EMBUDO.map((e) => ({ estado: e, cantidad: porEstado[e] ?? 0, proporcion: (porEstado[e] ?? 0) / mayor }))
})

const pctDevolucion = computed(() => {
  const t = tecnico.value
  return t && t.enviadasMes ? `${Math.round((t.devueltasMes / t.enviadasMes) * 100)}%` : '—'
})

function duracion(horas: number | null) {
  if (horas == null) return '—'
  if (horas < 1) return '< 1 h'
  return horas < 48 ? `${Math.round(horas)} h` : `${(horas / 24).toFixed(1).replace('.', ',')} días`
}

function monto(n: number) {
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(n)
}

const vence = (f: FilaDashboard) => (f.dias <= 0 ? 'vence hoy' : f.dias === 1 ? 'vence mañana' : `vence en ${f.dias} días`)
const abrirTecnica = (f: FilaDashboard) => router.push(`/cotizaciones/${f.id}`)
const abrirComercial = (f: FilaDashboard) => router.push(`/comercial/${f.id}`)
</script>

<template>
  <div class="layout">
    <AppSidebar />

    <main class="main-content" id="main">
      <header class="page-header">
        <div>
          <p class="eyebrow">Inicio</p>
          <h1 class="page-title">Hola, {{ authStore.usuario?.nombre?.split(' ')[0] }}</h1>
          <p class="page-sub">Lo que espera tu acción y cómo viene el trabajo.</p>
        </div>
        <button v-if="authStore.esTecnico || authStore.esAdmin" class="btn btn--primary btn--lg" @click="router.push('/cotizaciones/nueva')">
          Nueva cotización
        </button>
      </header>

      <div v-if="estadoCarga === 'cargando'" class="skeleton-list" aria-busy="true">
        <div v-for="i in 3" :key="i" class="skeleton-row" />
      </div>
      <div v-else-if="estadoCarga === 'error'" class="vacio" role="alert">
        <p>No se pudieron cargar los indicadores.</p>
        <button class="btn btn--ghost" @click="cargar">Reintentar</button>
      </div>

      <template v-else>
        <!-- ── Gerencia ── -->
        <template v-if="general">
          <section class="seccion" aria-labelledby="s-general">
            <h2 id="s-general" class="seccion-titulo">Panorama general <small>últimos 90 días</small></h2>
            <div class="kpis">
              <IndicadorKpi :valor="duracion(general.horasTotal)" etiqueta="Ciclo completo" pista="De creada a oferta generada" />
              <IndicadorKpi :valor="duracion(general.horasTecnico)" etiqueta="Armado técnico" pista="De creada a enviada a Comercial" />
              <IndicadorKpi :valor="duracion(general.horasComercial)" etiqueta="Tiempo en Comercial" pista="De recibida a generada" />
            </div>

            <div class="paneles">
              <div class="panel">
                <h3 class="panel-titulo">Dónde están las cotizaciones</h3>
                <ul class="embudo">
                  <li v-for="(e, i) in embudo" :key="e.estado" :style="{ '--i': i }">
                    <span class="embudo-l">{{ ESTADO_LABELS[e.estado] }}</span>
                    <span class="embudo-pista"><span class="embudo-barra" :class="`embudo-barra--${e.estado}`" :style="{ transform: `scaleX(${e.proporcion})` }"></span></span>
                    <span class="embudo-n">{{ e.cantidad }}</span>
                  </li>
                </ul>
              </div>

              <div class="panel">
                <h3 class="panel-titulo">Devoluciones por técnico</h3>
                <p v-if="!general.devoluciones.length" class="panel-vacio">Todavía no hay envíos a Comercial.</p>
                <table v-else class="tabla">
                  <thead><tr><th>Técnico</th><th class="num">Enviadas</th><th class="num">Devueltas</th><th class="num">%</th></tr></thead>
                  <tbody>
                    <tr v-for="d in general.devoluciones" :key="d.tecnico">
                      <td>{{ d.tecnico }}</td><td class="num">{{ d.enviadas }}</td><td class="num">{{ d.devueltas }}</td>
                      <td class="num">{{ d.enviadas ? Math.round((d.devueltas / d.enviadas) * 100) : 0 }}%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="panel">
                <h3 class="panel-titulo">Productos más cotizados</h3>
                <p v-if="!general.productos.length" class="panel-vacio">Sin ítems en el período.</p>
                <ol v-else class="ranking"><li v-for="x in general.productos" :key="x.nombre"><span>{{ x.nombre }}</span><b>{{ x.cantidad }}</b></li></ol>
              </div>

              <div class="panel">
                <h3 class="panel-titulo">Clientes con más cotizaciones</h3>
                <p v-if="!general.clientes.length" class="panel-vacio">Sin cotizaciones en el período.</p>
                <ol v-else class="ranking"><li v-for="x in general.clientes" :key="x.nombre"><span>{{ x.nombre }}</span><b>{{ x.cantidad }}</b></li></ol>
              </div>

              <div class="panel panel--ancho">
                <h3 class="panel-titulo">Últimos motivos de devolución</h3>
                <p v-if="!general.motivos.length" class="panel-vacio">No hubo devoluciones.</p>
                <ul v-else class="motivos">
                  <li v-for="(m, i) in general.motivos" :key="i" @click="router.push(`/cotizaciones/${m.cotizacionId}`)">
                    <code>{{ m.referencia ?? '—' }}</code><span>{{ m.motivo }}</span><time>{{ m.fecha }}</time>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        </template>

        <!-- ── Técnico ── -->
        <section v-if="tecnico" class="seccion" aria-labelledby="s-tecnico">
          <h2 id="s-tecnico" class="seccion-titulo">Tu trabajo técnico <small>este mes</small></h2>
          <div class="kpis">
            <IndicadorKpi :valor="tecnico.paraCorregir.length" etiqueta="Para corregir" pista="Devueltas a vos o sin tomar" :tono="tecnico.paraCorregir.length ? 'alerta' : 'bien'" />
            <IndicadorKpi :valor="tecnico.enviadasMes" etiqueta="Enviadas a Comercial" />
            <IndicadorKpi :valor="pctDevolucion" etiqueta="Te devolvieron" :pista="`${tecnico.devueltasMes} de ${tecnico.enviadasMes} enviadas`" />
            <IndicadorKpi :valor="duracion(tecnico.horasArmado)" etiqueta="Tiempo de armado" pista="Promedio, últimos 90 días" />
          </div>
          <div class="columnas">
            <ListaPendientes titulo="Para corregir" :filas="tecnico.paraCorregir" vacio="No tenés devoluciones pendientes." accion="Abrir" alerta @abrir="abrirTecnica" />
            <ListaPendientes titulo="Borradores sin enviar" :filas="tecnico.borradores" vacio="No tenés borradores abiertos." accion="Seguir" @abrir="abrirTecnica" />
          </div>
        </section>

        <!-- ── Comercial ── -->
        <section v-if="comercial" class="seccion" aria-labelledby="s-comercial">
          <h2 id="s-comercial" class="seccion-titulo">Comercial <small>este mes</small></h2>
          <div class="kpis">
            <IndicadorKpi :valor="comercial.pendientes.length" etiqueta="Esperan precio" :tono="comercial.pendientes.length ? 'alerta' : 'bien'" />
            <IndicadorKpi :valor="comercial.enProceso" etiqueta="En proceso" />
            <IndicadorKpi :valor="comercial.listas" etiqueta="Listas para generar" />
            <IndicadorKpi :valor="duracion(comercial.horasCiclo)" etiqueta="De recibida a generada" pista="Promedio, últimos 90 días" />
            <IndicadorKpi
              v-for="m in comercial.montoMes" :key="m.moneda" :valor="`${m.moneda} ${monto(m.total)}`" etiqueta="Cotizado en el mes"
              :pista="`${m.ofertas} ${m.ofertas === 1 ? 'oferta generada' : 'ofertas generadas'}, sin IVA`" tono="bien"
            />
          </div>
          <div class="columnas">
            <ListaPendientes titulo="Esperan precio" :filas="comercial.pendientes" vacio="No hay cotizaciones esperando precio." accion="Cotizar" alerta @abrir="abrirComercial" />
            <ListaPendientes titulo="Ofertas por vencer" :filas="comercial.porVencer" vacio="Ninguna oferta vence en los próximos 7 días." accion="Ver" :dias="vence" @abrir="abrirComercial" />
          </div>
        </section>

        <section v-if="authStore.esAdmin" class="seccion" aria-labelledby="s-admin">
          <h2 id="s-admin" class="seccion-titulo">Administración</h2>
        <div class="admin-links">
          <button class="admin-card" @click="router.push('/admin/catalogo')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="3" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="13" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="13" y="13" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.5"/></svg>
            </span>
            <span class="admin-card-label">Catálogo</span>
            <span class="admin-card-desc">Tipos, familias, modelos, bloques</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/usuarios')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M3 20c0-4 2.686-6 6-6s6 2 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M17 7a3 3 0 010 6M21 20c0-3-1.79-5-4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </span>
            <span class="admin-card-label">Usuarios</span>
            <span class="admin-card-desc">Crear, habilitar, cambiar rol</span>
          </button>
          <button class="admin-card" @click="router.push('/admin/clientes')">
            <span class="admin-card-icon">
              <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="8" width="20" height="13" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 8V6a1 1 0 011-1h6a1 1 0 011 1v2M2 14h20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </span>
            <span class="admin-card-label">Clientes</span>
            <span class="admin-card-desc">Clientes y clientes finales</span>
          </button>
        </div>
        </section>
      </template>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow-y: auto; padding: var(--space-8) var(--space-10) var(--space-12); display: flex; flex-direction: column; gap: var(--space-8); }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); }
.page-title { font-size: var(--font-size-3xl); font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; margin-top: var(--space-2); }
.page-sub { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: var(--space-2); }
.btn--lg { padding: 12px 20px; font-size: var(--font-size-base); }

.seccion { display: flex; flex-direction: column; gap: var(--space-4); animation: seccion-entra 280ms var(--ease-enter) backwards; }
.seccion + .seccion { animation-delay: 60ms; }
.seccion-titulo { display: flex; align-items: baseline; gap: var(--space-3); padding-bottom: var(--space-2); border-bottom: 2px solid var(--color-accent); font-size: var(--font-size-lg); font-weight: 600; }
.seccion-titulo small { font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: var(--space-4); }
.columnas { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: var(--space-6); }

.paneles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
.panel { padding: var(--space-5) var(--space-6); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); }
.panel--ancho { grid-column: 1 / -1; }
.panel-titulo { margin-bottom: var(--space-3); font-size: var(--font-size-sm); font-weight: 700; color: var(--color-text-secondary); }
.panel-vacio { font-size: var(--font-size-sm); color: var(--color-text-secondary); }

.embudo { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.embudo li { display: grid; grid-template-columns: 150px minmax(0, 1fr) 32px; align-items: center; gap: var(--space-3); font-size: var(--font-size-sm); }
.embudo-pista { height: 10px; border-radius: var(--radius-full); background: var(--color-neutral-100); overflow: hidden; }
.embudo-barra { display: block; height: 100%; border-radius: var(--radius-full); background: var(--color-primary); transform-origin: left; animation: barra-crece 300ms var(--ease-move) backwards; animation-delay: calc(var(--i) * 40ms); }
.embudo-barra--en_revision, .embudo-barra--pendiente_precio { background: var(--color-warning); }
.embudo-barra--generada { background: var(--color-success); }
.embudo-n { font-family: var(--font-mono); font-weight: 700; text-align: right; }

.tabla { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.tabla th { padding: 4px 0; text-align: left; font-size: var(--font-size-xs); color: var(--color-text-secondary); border-bottom: 1px solid var(--color-neutral-200); }
.tabla td { padding: 6px 0; border-bottom: 1px solid var(--color-neutral-100); }
.tabla .num { text-align: right; font-family: var(--font-mono); }
.ranking { margin: 0; padding: 0; list-style: none; counter-reset: puesto; }
.ranking li { display: flex; justify-content: space-between; gap: var(--space-3); padding: 6px 0; border-bottom: 1px solid var(--color-neutral-100); font-size: var(--font-size-sm); counter-increment: puesto; }
.ranking li::before { content: counter(puesto); width: 18px; font-family: var(--font-mono); color: var(--color-text-disabled); }
.ranking span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ranking b { font-family: var(--font-mono); }
.motivos { margin: 0; padding: 0; list-style: none; }
.motivos li { display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: var(--space-4); padding: 8px 0; border-bottom: 1px solid var(--color-neutral-100); font-size: var(--font-size-sm); cursor: pointer; transition: background 200ms ease; }
.motivos li:hover { background: var(--color-surface-2); }
.motivos code { font-family: var(--font-mono); font-weight: 600; color: var(--color-accent); }
.motivos time { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); }

.admin-links { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-4); }
.admin-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-2); text-align: left; cursor: pointer; transition: box-shadow 150ms ease, transform 150ms var(--ease-enter), border-color 150ms ease; }
.admin-card:hover { box-shadow: var(--shadow-md); border-color: var(--color-primary-border); transform: translateY(-2px); }
.admin-card-icon { width: 36px; height: 36px; background: var(--color-primary-light); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; }
.admin-card-icon svg { width: 20px; height: 20px; color: var(--color-primary); }
.admin-card-label { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.admin-card-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); }

.skeleton-list { display: flex; flex-direction: column; gap: var(--space-3); }
.skeleton-row { height: 88px; background: var(--color-neutral-100); border-radius: var(--radius-lg); animation: pulso 1.5s infinite ease-in-out; }
.vacio { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); }

@keyframes pulso { 50% { opacity: 0.5; } }
@keyframes seccion-entra { from { opacity: 0; transform: translateY(8px); } }
@keyframes barra-crece { from { transform: scaleX(0); } }
@media (max-width: 1100px) { .paneles { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) {
  .seccion, .embudo-barra, .skeleton-row { animation: none; }
  .motivos li { transition: none; }
}
</style>
