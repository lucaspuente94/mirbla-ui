<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import EstadoSector from '@/components/cotizacion/EstadoSector.vue'
import { useAuthStore } from '@/stores/auth'
import { apiListarCotizaciones, apiDuplicarCotizacion } from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import { ESTADOS, tieneOfertaComercial } from '@/domain/estados'
import { ESTADO_LABELS } from '@/types'
import type { CotizacionResumen, EstadoCotizacion } from '@/types'

const router = useRouter()
const authStore = useAuthStore()

const cargando = ref(true)
const error = ref('')
const aviso = ref('')
const cotizaciones = ref<CotizacionResumen[]>([])
const total = ref(0)
const filtroEstado = ref<EstadoCotizacion | ''>('')
const busqueda = ref('')
const pagina = ref(0)
const paginas = ref(1)
const duplicando = ref<number | null>(null)

const puedeArmar = computed(() => authStore.esTecnico || authStore.esAdmin)
const puedeCotizar = computed(() => authStore.esComercial || authStore.esAdmin)

const FILTROS: Array<{ valor: EstadoCotizacion | ''; nombre: string }> = [
  { valor: '', nombre: 'Todas' },
  ...(Object.keys(ESTADOS) as EstadoCotizacion[])
    .filter((e) => e !== 'en_revision')
    .sort((a, b) => ESTADOS[a].paso - ESTADOS[b].paso)
    .map((valor) => ({ valor, nombre: ESTADO_LABELS[valor] })),
]

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const params: Record<string, unknown> = { page: pagina.value, size: 20 }
    if (filtroEstado.value) params.estado = filtroEstado.value
    if (busqueda.value.trim()) params.q = busqueda.value.trim()
    const { data } = await apiListarCotizaciones(params)
    cotizaciones.value = data.content
    paginas.value = data.totalPages
    total.value = data.totalElements
  } catch {
    error.value = 'No se pudo cargar la lista.'
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

function irAPagina(n: number) {
  pagina.value = n
  cargar()
}

let espera: ReturnType<typeof setTimeout> | null = null
function buscar() {
  if (espera) clearTimeout(espera)
  espera = setTimeout(() => irAPagina(0), 400)
}
watch(filtroEstado, () => irAPagina(0))

/** Comercial entra directo a poner precio cuando la cotización ya le llegó. */
const abreComercial = (c: CotizacionResumen) => puedeCotizar.value && tieneOfertaComercial(c.estado) && c.estado !== 'en_revision'
const esperaAlUsuario = (c: CotizacionResumen) => {
  const sector = ESTADOS[c.estado].sector
  return (sector === 'comercial' && authStore.esComercial) || (sector === 'tecnico' && authStore.esTecnico && (c.esEditable || sinTomar(c)))
}

const sinTomar = (c: CotizacionResumen) => c.estado === 'en_revision' && !c.asignadoA

function hace(iso: string) {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  return dias < 30 ? `hace ${dias} días` : formatFecha(iso.slice(0, 10))
}

async function duplicar(c: CotizacionResumen) {
  duplicando.value = c.id
  aviso.value = ''
  try {
    const { data } = await apiDuplicarCotizacion(c.id)
    router.push(`/cotizaciones/${data.id}`)
  } catch {
    aviso.value = `No se pudo duplicar ${c.referenciaInterna}.`
  } finally {
    duplicando.value = null
  }
}
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <header class="page-header">
        <div>
          <h1 class="page-title">Cotizaciones</h1>
          <p class="page-sub">{{ cargando ? 'Cargando…' : total === 1 ? '1 cotización' : `${total} cotizaciones` }}</p>
        </div>
        <div class="page-header-right">
          <input
            v-model="busqueda" type="search" class="field-input busqueda" placeholder="Buscar por referencia, cliente o proyecto"
            aria-label="Buscar cotizaciones" @input="buscar"
          />
          <button v-if="puedeArmar" class="btn btn--accent" @click="router.push('/cotizaciones/nueva')">+ Nueva cotización</button>
        </div>
      </header>

      <div class="filtros" role="group" aria-label="Filtrar por estado">
        <button
          v-for="f in FILTROS" :key="f.valor" class="filtro" :class="{ activo: filtroEstado === f.valor }"
          :aria-pressed="filtroEstado === f.valor" @click="filtroEstado = f.valor"
        >{{ f.nombre }}</button>
      </div>

      <div class="contenido">
        <Transition name="aviso">
          <p v-if="aviso" class="aviso" role="alert">{{ aviso }}</p>
        </Transition>

        <div v-if="cargando && !cotizaciones.length" class="esqueleto" aria-hidden="true">
          <div v-for="i in 6" :key="i" class="esqueleto-fila" />
        </div>
        <div v-else-if="error" class="estado-vacio" role="alert">
          <p>{{ error }}</p>
          <button class="btn btn--ghost" @click="cargar">Reintentar</button>
        </div>
        <div v-else-if="!cotizaciones.length" class="estado-vacio">
          <p>{{ busqueda || filtroEstado ? 'Ninguna cotización coincide con el filtro.' : 'Todavía no hay cotizaciones.' }}</p>
          <button v-if="busqueda || filtroEstado" class="btn btn--ghost" @click="busqueda = ''; filtroEstado = ''; irAPagina(0)">Quitar filtros</button>
          <button v-else-if="puedeArmar" class="btn btn--primary" @click="router.push('/cotizaciones/nueva')">Empezar una</button>
        </div>

        <table v-else class="tabla" :class="{ recargando: cargando }">
          <thead>
            <tr>
              <th>Referencia</th><th>Cliente y proyecto</th><th>Estado</th><th class="num">Ítems</th><th>Armó</th><th>Actualizada</th>
              <th><span class="solo-lector">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(c, i) in cotizaciones" :key="c.id" class="fila" :class="{ 'fila--tuya': esperaAlUsuario(c) }" :style="{ '--i': i }"
              tabindex="0" @click="router.push(`/cotizaciones/${c.id}`)" @keydown.enter.self="router.push(`/cotizaciones/${c.id}`)"
            >
              <td>
                <code class="ref">{{ c.referenciaInterna }}</code>
                <span v-if="c.revision > 1" class="rev">rev {{ c.revision }}</span>
              </td>
              <td>
                <span class="cliente">{{ c.cliente?.razonSocial || 'Sin cliente' }}</span>
                <span class="proyecto">{{ c.proyecto || 'Sin proyecto' }}</span>
              </td>
              <td>
                <EstadoSector :estado="c.estado" />
                <span v-if="c.motivoDevolucion" class="motivo" :title="c.motivoDevolucion">
                  {{ c.asignadoA ? `Para ${c.asignadoA.nombre}` : 'Sin tomar' }}: {{ c.motivoDevolucion }}
                </span>
              </td>
              <td class="num mono">{{ c.itemsCount }}</td>
              <td>{{ c.creadoPor?.nombre ?? '—' }}</td>
              <td :title="formatFecha(c.actualizadoAt.slice(0, 10))">{{ hace(c.actualizadoAt) }}</td>
              <td class="acciones" @click.stop>
                <button v-if="abreComercial(c)" class="btn btn--sm" :class="esperaAlUsuario(c) ? 'btn--accent' : 'btn--primary'" @click="router.push(`/comercial/${c.id}`)">
                  Cotización comercial
                </button>
                <button class="btn btn--ghost btn--sm" @click="router.push(`/cotizaciones/${c.id}`)">Ver detalle</button>
                <button
                  v-if="puedeArmar" class="btn-icono" :disabled="duplicando === c.id" :title="`Duplicar ${c.referenciaInterna}`"
                  :aria-label="`Duplicar ${c.referenciaInterna}`" @click="duplicar(c)"
                >
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M13 7V5a1 1 0 00-1-1H4a1 1 0 00-1 1v9a1 1 0 001 1h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <nav v-if="paginas > 1" class="paginado" aria-label="Páginas">
          <button class="btn btn--ghost btn--sm" :disabled="pagina === 0" @click="irAPagina(pagina - 1)">‹ Anterior</button>
          <span>Página {{ pagina + 1 }} de {{ paginas }}</span>
          <button class="btn btn--ghost btn--sm" :disabled="pagina >= paginas - 1" @click="irAPagina(pagina + 1)">Siguiente ›</button>
        </nav>
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.page-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-5) var(--space-8) var(--space-3); background: var(--color-surface); flex-shrink: 0; }
.page-header-right { display: flex; gap: var(--space-3); align-items: center; }
.page-title { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.page-sub { margin: 2px 0 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.busqueda { width: 320px; font-size: var(--font-size-sm); padding: 8px 12px; }

.filtros { display: flex; gap: 6px; padding: 0 var(--space-8) var(--space-4); overflow-x: auto; background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); flex-shrink: 0; }
.filtro { padding: 6px 14px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-full); font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); white-space: nowrap; transition: background 200ms ease, color 200ms ease, border-color 200ms ease, transform 120ms var(--ease-enter); }
.filtro:hover { border-color: var(--color-neutral-400); color: var(--color-text-primary); }
.filtro:active { transform: scale(0.97); }
.filtro.activo { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }

.contenido { flex: 1; overflow-y: auto; padding: var(--space-6) var(--space-8); }
.aviso { margin: 0 0 var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); font-weight: 600; }
.estado-vacio { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); }
.esqueleto { display: flex; flex-direction: column; gap: 8px; }
.esqueleto-fila { height: 58px; border-radius: var(--radius-md); background: var(--color-neutral-100); animation: latir 1.2s ease-in-out infinite; }

.tabla { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); transition: opacity 200ms ease; }
.tabla.recargando { opacity: 0.55; }
.tabla th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.tabla td { padding: 12px 16px; font-size: var(--font-size-sm); color: var(--color-text-primary); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; transition: background 200ms ease; }
.tabla .num { text-align: right; }
.mono { font-family: var(--font-mono); }
.fila { cursor: pointer; animation: entrar 240ms var(--ease-enter) backwards; animation-delay: calc(min(var(--i), 10) * 25ms); }
.fila:hover td, .fila:focus-visible td { background: var(--color-neutral-50); }
.fila:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
.fila--tuya td:first-child { box-shadow: inset 3px 0 0 var(--color-accent); }
.ref { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 700; color: var(--color-primary); }
.rev { margin-left: 6px; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.cliente { display: block; font-weight: 600; }
.proyecto { display: block; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.motivo { display: block; max-width: 260px; margin-top: 4px; font-size: var(--font-size-xs); color: var(--color-warning); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.acciones { white-space: nowrap; text-align: right; }
.acciones > * { margin-left: 6px; vertical-align: middle; }
.btn--sm { padding: 6px 12px; font-size: var(--font-size-sm); }
.btn-icono { display: inline-grid; place-items: center; width: 32px; height: 32px; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); color: var(--color-text-secondary); transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter); }
.btn-icono:hover:not(:disabled) { background: var(--color-neutral-100); color: var(--color-text-primary); }
.btn-icono:active:not(:disabled) { transform: scale(0.95); }
.btn-icono:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-icono svg { width: 16px; height: 16px; }
.paginado { display: flex; align-items: center; justify-content: center; gap: var(--space-4); margin-top: var(--space-5); font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.solo-lector { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

@keyframes entrar { from { opacity: 0; transform: translateY(6px); } }
@keyframes latir { 50% { opacity: 0.5; } }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from { opacity: 0; transform: translateY(-6px); }
.aviso-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .fila, .esqueleto-fila { animation: none; }
  .filtro, .btn-icono, .tabla { transition: none; }
  .aviso-enter-from { transform: none; }
}
</style>
