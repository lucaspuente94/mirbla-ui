<script setup lang="ts">
import { ref, shallowRef, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import EstadoSector from '@/components/cotizacion/EstadoSector.vue'
import RecorridoEstado from '@/components/cotizacion/RecorridoEstado.vue'
import ResumenTecnico from '@/components/cotizacion/ResumenTecnico.vue'
import DocumentoHoja from '@/components/cotizacion/DocumentoHoja.vue'
import HistorialCotizacion from '@/components/cotizacion/HistorialCotizacion.vue'
import { useAuthStore } from '@/stores/auth'
import {
  apiGetCotizacionGuardada,
  apiEnviarAComercial,
  apiReenviarAComercial,
  apiGenerarPdfTecnico,
  apiTomarCotizacion,
} from '@/api/cotizaciones'
import { tieneOfertaComercial } from '@/domain/estados'
import { resolveDownloadUrl } from '@/api/http'
import type { CotizacionGuardada } from '@/types'

const router = useRouter()
const authStore = useAuthStore()
const id = Number(useRoute().params.id)

const guardada = shallowRef<CotizacionGuardada | null>(null)
const cargando = ref(true)
const errorCarga = ref('')
const aviso = ref('')
const enCurso = ref<'pdf' | 'envio' | 'toma' | null>(null)
const historial = ref<InstanceType<typeof HistorialCotizacion> | null>(null)
const documentoAbierto = ref(false)

const puedeArmar = computed(() => authStore.esTecnico || authStore.esAdmin)
const puedeCotizar = computed(() => authStore.esComercial || authStore.esAdmin)
const estado = computed(() => guardada.value!.estado)
const sinTomar = computed(() => estado.value === 'en_revision' && !guardada.value!.asignadoA)
const aCorregir = computed(() => guardada.value!.items.filter((it) => it.correccionPedida != null))

async function cargar() {
  cargando.value = true
  errorCarga.value = ''
  try {
    guardada.value = (await apiGetCotizacionGuardada(id)).data
  } catch {
    errorCarga.value = 'No se pudo cargar la cotización.'
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

async function hacer(que: NonNullable<typeof enCurso.value>, falla: string, accion: () => Promise<void>) {
  enCurso.value = que
  aviso.value = ''
  try {
    await accion()
  } catch (e) {
    aviso.value = (e as { response?: { data?: { error?: string } } }).response?.data?.error ?? falla
  } finally {
    enCurso.value = null
  }
}

const descargarPdf = () =>
  hacer('pdf', 'No se pudo generar el PDF.', async () => {
    window.open(resolveDownloadUrl((await apiGenerarPdfTecnico(id)).data.url), '_blank')
  })

const enviar = () =>
  hacer('envio', 'No se pudo enviar a Comercial.', async () => {
    await (estado.value === 'en_revision' ? apiReenviarAComercial(id) : apiEnviarAComercial(id))
    await cargar()
    historial.value?.cargar()
  })

const tomar = () =>
  hacer('toma', 'No se pudo tomar la cotización.', async () => {
    guardada.value = (await apiTomarCotizacion(id)).data
    historial.value?.cargar()
  })
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <div v-if="cargando && !guardada" class="state-msg">Cargando…</div>
      <div v-else-if="errorCarga" class="state-msg state-msg--error" role="alert">
        <p>{{ errorCarga }}</p>
        <button class="btn btn--ghost" @click="cargar">Reintentar</button>
      </div>

      <template v-else-if="guardada">
        <header class="page-header">
          <div class="page-header-left">
            <button class="btn btn--ghost btn--sm" @click="router.push('/cotizaciones')">← Volver</button>
            <code class="ref">{{ guardada.referenciaInterna }}{{ guardada.revision > 1 ? ` rev${guardada.revision}` : '' }}</code>
            <EstadoSector :estado="estado" />
          </div>
          <div class="header-actions">
            <button v-if="puedeCotizar && tieneOfertaComercial(estado) && estado !== 'en_revision'" class="btn btn--primary" @click="router.push(`/comercial/${id}`)">
              Cotización comercial
            </button>
            <button v-if="puedeArmar && sinTomar" class="btn btn--primary" :disabled="enCurso === 'toma'" @click="tomar">
              {{ enCurso === 'toma' ? 'Tomando…' : 'Tomar para corregir' }}
            </button>
            <button v-if="guardada.esEditable" class="btn btn--primary" @click="router.push(`/cotizaciones/${id}/editar`)">
              {{ estado === 'en_revision' ? 'Corregir' : 'Seguir editando' }}
            </button>
            <button
              v-if="guardada.esEditable"
              class="btn btn--primary" :disabled="enCurso === 'envio' || !guardada.items.length"
              :title="guardada.items.length ? '' : 'Agregá al menos un ítem antes de enviarla'" @click="enviar"
            >{{ enCurso === 'envio' ? 'Enviando…' : estado === 'en_revision' ? 'Reenviar a Comercial' : 'Enviar a Comercial' }}</button>
          </div>
        </header>

        <RecorridoEstado :estado="estado" />

        <Transition name="aviso">
          <p v-if="aviso" class="aviso" role="alert">{{ aviso }}</p>
        </Transition>

        <div class="cuerpo">
          <div class="columna">
            <div v-if="guardada.motivoDevolucion" class="devolucion" role="note">
              <strong>Comercial la devolvió para corregir</strong>
              <span class="devolucion-para">
                {{ guardada.asignadoA ? `La tiene ${guardada.asignadoA.nombre}` : 'Para cualquier técnico · todavía nadie la tomó' }}
              </span>
              <p>{{ guardada.motivoDevolucion }}</p>
              <ul v-if="aCorregir.length" class="devolucion-items">
                <li v-for="it in aCorregir" :key="it.id">
                  <b>Ítem {{ it.numeroDisplay }}</b>{{ it.correccionPedida ? ` — ${it.correccionPedida}` : '' }}
                </li>
              </ul>
            </div>

            <section class="tarjeta" aria-labelledby="t-oferta">
              <div class="tarjeta-cab">
                <h2 id="t-oferta" class="tarjeta-titulo">Oferta técnica</h2>
                <div class="tarjeta-acciones">
                  <button class="btn btn--ghost btn--sm" @click="documentoAbierto = true">Ver documento</button>
                  <button class="btn btn--primary btn--sm" :disabled="enCurso === 'pdf'" @click="descargarPdf">
                    {{ enCurso === 'pdf' ? 'Generando…' : 'Descargar PDF' }}
                  </button>
                </div>
              </div>
              <ResumenTecnico :guardada="guardada" />
            </section>

            <section class="tarjeta" aria-labelledby="t-historial">
              <div class="tarjeta-cab"><h2 id="t-historial" class="tarjeta-titulo">Historial</h2></div>
              <HistorialCotizacion ref="historial" :cotizacion-id="id" />
            </section>
          </div>
        </div>

        <DocumentoHoja :guardada="guardada" :abierta="documentoAbierto" @cerrar="documentoAbierto = false" />
      </template>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.state-msg { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }

.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3) var(--space-4); padding: var(--space-4) var(--space-8); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); flex-shrink: 0; }
.page-header-left, .header-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
.ref { font-family: var(--font-mono); font-size: var(--font-size-lg); font-weight: 700; color: var(--color-primary); }
.btn--sm { padding: 6px 12px; font-size: var(--font-size-sm); }
.aviso { margin: 0; padding: var(--space-3) var(--space-8); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); font-weight: 600; flex-shrink: 0; }

.cuerpo { flex: 1; overflow-y: auto; padding: var(--space-6) var(--space-8); background: var(--color-neutral-50); }
.columna { max-width: 980px; margin: 0 auto; display: flex; flex-direction: column; gap: var(--space-4); }
.devolucion { padding: var(--space-4); border: 1px solid var(--color-warning); border-left-width: 4px; border-radius: var(--radius-md); background: var(--color-warning-light); font-size: var(--font-size-sm); animation: entrar 260ms var(--ease-enter) backwards; }
.devolucion strong { color: var(--color-warning); }
.devolucion p { margin: 4px 0 0; white-space: pre-line; }
.devolucion-para { margin-left: 8px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); }
.devolucion-items { margin: 8px 0 0; padding-left: 18px; }
.devolucion-items b { font-family: var(--font-mono); }
.tarjeta { padding: var(--space-6); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); animation: entrar 260ms var(--ease-enter) backwards; }
.tarjeta-cab { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); margin-bottom: var(--space-5); padding-bottom: var(--space-3); border-bottom: 2px solid var(--color-accent); }
.tarjeta-titulo { font-size: var(--font-size-base); font-weight: 700; color: var(--color-primary); }
.tarjeta-acciones { display: flex; gap: var(--space-2); }

@keyframes entrar { from { opacity: 0; transform: translateY(6px); } }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from { opacity: 0; transform: translateY(-6px); }
.aviso-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .tarjeta, .devolucion { animation: none; }
  .aviso-enter-from { transform: none; }
}
</style>
