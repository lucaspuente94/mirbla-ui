<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import {
  apiGetCotizacion,
  apiEnviarAComercial,
  apiReenviarAComercial,
  apiGenerarPdfTecnico,
  apiDuplicarCotizacion,
  apiNuevaRevision,
} from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import type { CotizacionDetalle } from '@/types'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const id = Number(route.params.id)
const cot = ref<CotizacionDetalle | null>(null)
const loading = ref(true)
const error = ref('')
const sending = ref(false)
const pdfLoading = ref(false)
const duplicando = ref(false)
const creandoRevision = ref(false)

const esTecnico = computed(() => authStore.esTecnico)
const esComercial = computed(() => authStore.esComercial)
const esAdmin = computed(() => authStore.esAdmin)

onMounted(async () => {
  try {
    const { data } = await apiGetCotizacion(id)
    cot.value = data
  } catch {
    error.value = 'No se pudo cargar la cotización.'
  } finally {
    loading.value = false
  }
})

async function enviarAComercial() {
  if (!cot.value) return
  sending.value = true
  try {
    await apiEnviarAComercial(id)
    const { data } = await apiGetCotizacion(id)
    cot.value = data
  } catch (e: unknown) {
    alert('No se pudo enviar a comercial.')
  } finally {
    sending.value = false
  }
}

async function reenviar() {
  if (!cot.value) return
  sending.value = true
  try {
    await apiReenviarAComercial(id)
    const { data } = await apiGetCotizacion(id)
    cot.value = data
  } catch {
    alert('No se pudo reenviar.')
  } finally {
    sending.value = false
  }
}

async function descargarPdfTecnico() {
  pdfLoading.value = true
  try {
    const { data } = await apiGenerarPdfTecnico(id)
    window.open(data.url, '_blank')
  } catch {
    alert('No se pudo generar el PDF.')
  } finally {
    pdfLoading.value = false
  }
}

function irAComercial() {
  router.push(`/comercial/${id}`)
}

async function duplicar() {
  duplicando.value = true
  try {
    const { data } = await apiDuplicarCotizacion(id)
    router.push(`/cotizaciones/${data.id}`)
  } catch {
    alert('No se pudo duplicar la cotización.')
  } finally {
    duplicando.value = false
  }
}

async function nuevaRevision() {
  creandoRevision.value = true
  try {
    const { data } = await apiNuevaRevision(id)
    router.push(`/cotizaciones/${data.id}`)
  } catch {
    alert('No se pudo crear una nueva revisión.')
  } finally {
    creandoRevision.value = false
  }
}
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <div v-if="loading" class="state-msg">Cargando...</div>
      <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>
      <template v-else-if="cot">
        <!-- Header -->
        <header class="page-header">
          <div class="page-header-left">
            <button class="btn-back" @click="router.push('/cotizaciones')">
              <svg viewBox="0 0 20 20" fill="none"><path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              Volver
            </button>
            <div class="header-meta">
              <code class="page-title-code">{{ cot.referenciaInterna }}</code>
              <StatusBadge :estado="cot.estado" />
            </div>
          </div>
          <div class="header-actions">
            <button
              v-if="pdfLoading"
              class="btn btn--ghost" disabled
            >Generando PDF...</button>
            <button
              v-else
              class="btn btn--ghost"
              @click="descargarPdfTecnico"
            >
              Descargar PDF Técnico
            </button>
            <button
              v-if="esTecnico || esAdmin"
              class="btn btn--ghost"
              :disabled="duplicando"
              @click="duplicar"
            >{{ duplicando ? 'Duplicando...' : 'Duplicar' }}</button>
            <button
              v-if="(esTecnico || esAdmin) && ['generada', 'lista_para_generar'].includes(cot.estado)"
              class="btn btn--ghost"
              :disabled="creandoRevision"
              @click="nuevaRevision"
            >{{ creandoRevision ? 'Creando...' : 'Nueva revisión' }}</button>
            <button
              v-if="(esComercial || esAdmin) && ['pendiente_precio','en_proceso_comercial','en_revision','lista_para_generar','generada'].includes(cot.estado)"
              class="btn btn--primary"
              @click="irAComercial"
            >Vista Comercial</button>
            <button
              v-if="(esTecnico || esAdmin) && cot.estado === 'borrador_tecnico'"
              class="btn btn--accent"
              :disabled="sending"
              @click="enviarAComercial"
            >{{ sending ? 'Enviando...' : 'Enviar a Comercial' }}</button>
            <button
              v-if="(esTecnico || esAdmin) && cot.estado === 'en_revision'"
              class="btn btn--accent"
              :disabled="sending"
              @click="reenviar"
            >{{ sending ? 'Reenviando...' : 'Reenviar a Comercial' }}</button>
          </div>
        </header>

        <!-- Motivo de devolución -->
        <div v-if="cot.motivoDevolucion" class="devolucion-banner">
          <strong>Devuelto por Comercial:</strong> {{ cot.motivoDevolucion }}
        </div>

        <div class="detail-body">
          <!-- Panel izquierdo: datos de la cotización -->
          <aside class="side-panel">
            <section class="info-section">
              <h2 class="section-title">Encabezado</h2>
              <dl class="info-list">
                <div class="info-row"><dt>Cliente</dt><dd>{{ cot.cliente }}</dd></div>
                <div class="info-row" v-if="cot.clienteFinal"><dt>Cliente final</dt><dd>{{ cot.clienteFinal }}</dd></div>
                <div class="info-row" v-if="cot.nombreProyecto"><dt>Proyecto</dt><dd>{{ cot.nombreProyecto }}</dd></div>
                <div class="info-row" v-if="cot.prNumero"><dt>N° P.R.</dt><dd>{{ cot.prNumero }}</dd></div>
                <div class="info-row" v-if="cot.revision"><dt>Revisión</dt><dd>{{ cot.revision }}</dd></div>
                <div class="info-row"><dt>Fecha</dt><dd>{{ formatFecha(cot.fecha) }}</dd></div>
                <div class="info-row" v-if="cot.ciudad"><dt>Ciudad</dt><dd>{{ cot.ciudad }}</dd></div>
                <div class="info-row" v-if="cot.contacto"><dt>Atte.</dt><dd>{{ cot.contacto }}</dd></div>
                <div class="info-row"><dt>Propuesta</dt><dd>{{ cot.tipoPropuesta === 'firme' ? 'Firme' : 'Budget' }}</dd></div>
                <div class="info-row" v-if="cot.creadoPor"><dt>Creado por</dt><dd>{{ cot.creadoPor }}</dd></div>
              </dl>
            </section>
            <div class="divider" />
            <section class="info-section" v-if="cot.condiciones?.length">
              <h2 class="section-title">Condiciones de operación</h2>
              <dl class="info-list">
                <div class="info-row" v-for="cond in cot.condiciones" :key="cond.parametroId">
                  <dt>{{ cond.parametroId }}</dt>
                  <dd>{{ cond.valor }}</dd>
                </div>
              </dl>
            </section>
          </aside>

          <!-- Panel derecho: ítems -->
          <div class="items-panel">
            <div v-if="!cot.items?.length" class="state-msg">Sin ítems.</div>
            <div v-for="item in cot.items" :key="item.id" class="item-card">
              <div class="item-header">
                <span class="item-num">{{ item.numeroDisplay }}</span>
                <span class="item-titulo">{{ item.titulo }}</span>
                <span class="item-cant">× {{ item.cantidad }}</span>
              </div>
              <div v-if="item.descripcionBreve" class="item-desc">{{ item.descripcionBreve }}</div>
              <div v-if="item.tag" class="item-tag"><strong>TAG:</strong> {{ item.tag }}</div>
              <div v-if="item.detalle" class="item-detalle">{{ item.detalle }}</div>
            </div>
            <div v-if="cot.notas?.length" class="notas-section">
              <h3 class="section-title">Notas aclaratorias</h3>
              <ul class="notas-list">
                <li v-for="nota in cot.notas" :key="nota.id">{{ nota.texto }}</li>
              </ul>
            </div>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.state-msg { text-align: center; padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-neutral-200);
  flex-shrink: 0;
}
.page-header-left { display: flex; align-items: center; gap: var(--space-4); }
.header-meta { display: flex; align-items: center; gap: var(--space-3); }
.header-actions { display: flex; gap: var(--space-2); align-items: center; }
.btn-back {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 7px 14px; background: var(--color-neutral-100); color: var(--color-text-secondary);
  font-size: var(--font-size-sm); font-weight: 600; border-radius: var(--radius-md);
  border: 1.5px solid var(--color-neutral-200);
}
.btn-back:hover { background: var(--color-neutral-200); }
.btn-back svg { width: 16px; height: 16px; }
.page-title-code { font-family: var(--font-mono); font-size: var(--font-size-lg); font-weight: 700; color: var(--color-primary); }
.devolucion-banner {
  margin: var(--space-4) var(--space-8) 0;
  padding: var(--space-3) var(--space-4);
  background: var(--color-warning-light); color: var(--color-warning);
  border: 1px solid #F3D79B; border-radius: var(--radius-md);
  font-size: var(--font-size-sm); flex-shrink: 0;
}
.detail-body { flex: 1; min-height: 0; display: flex; gap: var(--space-6); padding: var(--space-6) var(--space-8); overflow: hidden; }
.side-panel {
  width: 260px; flex-shrink: 0;
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); padding: var(--space-5); overflow-y: auto;
  box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: var(--space-4);
}
.items-panel { flex: 1; min-width: 0; overflow-y: auto; display: flex; flex-direction: column; gap: var(--space-3); }
.info-section { display: flex; flex-direction: column; gap: var(--space-3); }
.section-title { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); }
.info-list { display: flex; flex-direction: column; gap: 8px; }
.info-row { display: flex; flex-direction: column; gap: 1px; }
.info-row dt { font-size: var(--font-size-xs); color: var(--color-text-disabled); font-weight: 500; }
.info-row dd { font-size: var(--font-size-sm); color: var(--color-text-primary); font-weight: 600; }
.divider { height: 1px; background: var(--color-neutral-100); }
.item-card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); padding: var(--space-4); box-shadow: var(--shadow-sm); }
.item-header { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-2); }
.item-num { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); padding: 2px 8px; border-radius: var(--radius-sm); }
.item-titulo { font-size: var(--font-size-sm); font-weight: 700; color: var(--color-text-primary); flex: 1; text-transform: uppercase; }
.item-cant { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.item-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.item-tag { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: var(--space-1); }
.item-detalle { font-size: var(--font-size-xs); font-style: italic; color: var(--color-text-disabled); margin-top: var(--space-1); }
.notas-section { margin-top: var(--space-4); }
.notas-list { margin-top: var(--space-2); padding-left: var(--space-5); display: flex; flex-direction: column; gap: var(--space-2); }
.notas-list li { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
</style>
