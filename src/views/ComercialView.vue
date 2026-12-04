<script setup lang="ts">
import { ref, shallowRef, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import {
  apiGetCotizacionComercial,
  apiGuardarCondicionesComerciales,
  apiGuardarPrecios,
  apiMarcarListaParaGenerar,
  apiDevolverATecnico,
  apiGenerarPdfComercial,
} from '@/api/comercial'
import { apiGetCotizacionGuardada, apiGenerarPdfTecnico } from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import { cabeceraGuardada, construirCotizacionGuardada } from '@/domain/documento.js'
import type { CondicionesOferta, CotizacionGuardada, EstadoCotizacion, ItemComercial, ItemGuardado } from '@/types'

const router = useRouter()
const id = Number(useRoute().params.id)

const RELACIONES: Record<string, string> = { alternativa_de: 'Alternativa', opcional: 'Opcional' }
const PROPUESTAS: Record<string, string> = { firme: 'Firme', budget: 'Budget' }

const cargando = ref(true)
const errorCarga = ref('')
const guardada = shallowRef<CotizacionGuardada | null>(null)
const estado = ref<EstadoCotizacion>('pendiente_precio')
const condiciones = ref<CondicionesOferta>({
  moneda: 'USD', ivaPct: 21, formaPago: '', plazoEntregaDias: null, lugarEntrega: '',
  validezDias: null, condicionesGenerales: '', leyendaOc: '', notaComercial: '',
})
const precios = ref<ItemComercial[]>([])

const guardado = ref<'quieto' | 'guardando' | 'guardado' | 'error'>('quieto')
const aviso = ref('')
const pdfEnCurso = ref<'tecnico' | 'comercial' | null>(null)

const itemsPorId = computed(() => new Map<number, ItemGuardado>((guardada.value?.items ?? []).map((it) => [it.id, it])))
const subtotal = computed(() =>
  precios.value.reduce((suma, p) => (p.incluidoEnTotal && p.precioUnitario != null ? suma + p.precioUnitario * p.cantidad : suma), 0),
)
const iva = computed(() => subtotal.value * ((condiciones.value.ivaPct || 0) / 100))
const sinPrecio = computed(() => precios.value.filter((p) => p.relacion === 'principal' && p.precioUnitario == null).length)

const puedeMarcarLista = computed(() => ['pendiente_precio', 'en_proceso_comercial', 'en_revision'].includes(estado.value))
const puedeGenerarComercial = computed(() => estado.value === 'lista_para_generar' || estado.value === 'generada')

function importe(n: number) {
  return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
}

function seccionesDe(itemId: number) {
  return (itemsPorId.value.get(itemId)?.bloques ?? []).filter((b) => b.incluido && b.titulo).map((b) => b.titulo as string)
}

async function cargarOferta() {
  const { data } = await apiGetCotizacionComercial(id)
  estado.value = data.estado
  const { items, ...resto } = data
  condiciones.value = {
    moneda: resto.moneda, ivaPct: resto.ivaPct, formaPago: resto.formaPago ?? '',
    plazoEntregaDias: resto.plazoEntregaDias, lugarEntrega: resto.lugarEntrega ?? '',
    validezDias: resto.validezDias, condicionesGenerales: resto.condicionesGenerales ?? '',
    leyendaOc: resto.leyendaOc ?? '', notaComercial: resto.notaComercial ?? '',
  }
  precios.value = items
}

async function cargar() {
  cargando.value = true
  errorCarga.value = ''
  try {
    const [{ data }] = await Promise.all([apiGetCotizacionGuardada(id), cargarOferta()])
    guardada.value = data
  } catch {
    errorCarga.value = 'No se pudo cargar la cotización.'
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

// ── Guardado ───────────────────────────────────────────────
let temporizador: ReturnType<typeof setTimeout> | null = null
let pendiente = false

function programarGuardado() {
  pendiente = true
  if (temporizador) clearTimeout(temporizador)
  temporizador = setTimeout(guardar, 1200)
}

async function guardar() {
  if (temporizador) clearTimeout(temporizador)
  if (!pendiente) return true
  pendiente = false
  guardado.value = 'guardando'
  try {
    await apiGuardarCondicionesComerciales(id, condiciones.value)
    await apiGuardarPrecios(id, precios.value.map(({ itemId, precioUnitario, incluidoEnTotal }) => ({
      itemId, precioUnitario: precioUnitario === ('' as unknown) ? null : precioUnitario, incluidoEnTotal,
    })))
    // Guardar la primera vez pasa la cotización de "pendiente de precio" a "en proceso".
    if (estado.value === 'pendiente_precio') estado.value = 'en_proceso_comercial'
    guardado.value = 'guardado'
    return true
  } catch {
    pendiente = true
    guardado.value = 'error'
    return false
  }
}
onBeforeUnmount(() => { if (pendiente) guardar() })

async function marcarLista() {
  aviso.value = ''
  pendiente = true
  if (!(await guardar())) return
  try {
    await apiMarcarListaParaGenerar(id)
    estado.value = 'lista_para_generar'
  } catch (e) {
    const respuesta = (e as { response?: { data?: { error?: string; itemsSinPrecio?: string[] } } }).response?.data
    aviso.value = respuesta?.itemsSinPrecio?.length
      ? `Falta el precio de: ${respuesta.itemsSinPrecio.join(', ')}.`
      : respuesta?.error ?? 'No se pudo marcar como lista.'
  }
}

async function descargarPdf(tipo: 'tecnico' | 'comercial') {
  aviso.value = ''
  pdfEnCurso.value = tipo
  try {
    if (!(await guardar())) throw new Error('sin guardar')
    const { data } = tipo === 'tecnico' ? await apiGenerarPdfTecnico(id) : await apiGenerarPdfComercial(id)
    window.open(data.url, '_blank')
    if (tipo === 'comercial') estado.value = 'generada'
  } catch {
    aviso.value = `No se pudo generar el PDF ${tipo === 'tecnico' ? 'técnico' : 'comercial'}.`
  } finally {
    pdfEnCurso.value = null
  }
}

// ── Devolver a técnico ─────────────────────────────────────
const devolviendo = ref(false)
const motivo = ref('')
const errorDevolucion = ref('')

async function confirmarDevolucion() {
  errorDevolucion.value = ''
  try {
    await apiDevolverATecnico(id, motivo.value.trim())
    router.push('/cotizaciones')
  } catch {
    errorDevolucion.value = 'No se pudo devolver la cotización.'
  }
}

// ── Documento ──────────────────────────────────────────────
const documentoAbierto = ref(false)
const escala = ref(0.75)
const pdfDocRef = ref<{ totalPaginas: number } | null>(null)
const cerrarDocRef = ref<HTMLButtonElement | null>(null)
let abiertoDesde: HTMLElement | null = null

const documento = computed(() =>
  guardada.value ? construirCotizacionGuardada(guardada.value, cabeceraGuardada(guardada.value)) : null,
)
const paginas = computed(() => pdfDocRef.value?.totalPaginas ?? 2)
const alturaEscalada = computed(() => `calc(${paginas.value} * 1123px * var(--s) + ${(paginas.value - 1) * 20}px)`)

async function abrirDocumento(e: MouseEvent) {
  abiertoDesde = e.currentTarget as HTMLElement
  documentoAbierto.value = true
  await nextTick()
  cerrarDocRef.value?.focus()
}
function cerrarDocumento() {
  documentoAbierto.value = false
  abiertoDesde?.focus()
}
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <div v-if="cargando" class="state-msg">Cargando…</div>
      <div v-else-if="errorCarga" class="state-msg state-msg--error" role="alert">
        <p>{{ errorCarga }}</p>
        <button class="btn btn--ghost" @click="cargar">Reintentar</button>
      </div>

      <template v-else-if="guardada">
        <header class="page-header">
          <div class="page-header-left">
            <button class="btn btn--ghost btn--sm" @click="router.push('/cotizaciones')">← Volver</button>
            <code class="ref">{{ guardada.referenciaInterna }}{{ guardada.revision > 1 ? ` rev${guardada.revision}` : '' }}</code>
            <StatusBadge :estado="estado" />
            <Transition name="fade">
              <span v-if="guardado !== 'quieto'" :key="guardado" class="guardado" :class="`guardado--${guardado}`" role="status">
                {{ guardado === 'guardando' ? 'Guardando…' : guardado === 'guardado' ? 'Guardado' : 'No se pudo guardar' }}
                <button v-if="guardado === 'error'" class="btn--link" @click="guardar">Reintentar</button>
              </span>
            </Transition>
          </div>
          <div class="header-actions">
            <button class="btn btn--ghost btn--warn" @click="devolviendo = true">Devolver a técnico</button>
            <button v-if="puedeGenerarComercial" class="btn btn--primary" :disabled="pdfEnCurso === 'comercial'" @click="descargarPdf('comercial')">
              {{ pdfEnCurso === 'comercial' ? 'Generando…' : 'PDF comercial' }}
            </button>
            <button v-if="puedeMarcarLista" class="btn btn--accent" @click="marcarLista">Marcar lista para generar</button>
          </div>
        </header>

        <Transition name="aviso">
          <p v-if="aviso" class="aviso" role="alert">{{ aviso }}</p>
        </Transition>

        <div class="cuerpo">
          <!-- Resumen de la oferta técnica -->
          <section class="col col--tecnica" aria-labelledby="t-tecnica">
            <div class="col-cab">
              <h2 id="t-tecnica" class="col-title">Oferta técnica</h2>
              <div class="col-acciones">
                <button class="btn btn--ghost btn--sm" @click="abrirDocumento">Ver documento</button>
                <button class="btn btn--primary btn--sm" :disabled="pdfEnCurso === 'tecnico'" @click="descargarPdf('tecnico')">
                  {{ pdfEnCurso === 'tecnico' ? 'Generando…' : 'Descargar PDF' }}
                </button>
              </div>
            </div>

            <dl class="datos">
              <div><dt>Cliente</dt><dd>{{ guardada.cliente?.razonSocial || '—' }}</dd></div>
              <div v-if="guardada.clienteFinal"><dt>Cliente final</dt><dd>{{ guardada.clienteFinal.razonSocial }}</dd></div>
              <div v-if="guardada.proyecto"><dt>Proyecto</dt><dd>{{ guardada.proyecto }}</dd></div>
              <div v-if="guardada.prNumero"><dt>N° P.R.</dt><dd>{{ guardada.prNumero }}</dd></div>
              <div><dt>Fecha</dt><dd>{{ formatFecha(guardada.fecha) }}</dd></div>
              <div v-if="guardada.tipoPropuesta"><dt>Propuesta</dt><dd>{{ PROPUESTAS[guardada.tipoPropuesta] ?? guardada.tipoPropuesta }}</dd></div>
              <div v-if="guardada.creadoPor"><dt>Armada por</dt><dd>{{ guardada.creadoPor.nombre }}</dd></div>
              <div><dt>Garantía</dt><dd>{{ guardada.garantiaIncluida ? 'Incluida' : 'No incluida' }}</dd></div>
            </dl>

            <div v-if="guardada.condiciones.length">
              <h3 class="sub">Condiciones de proceso</h3>
              <dl class="datos datos--chicos">
                <div v-for="c in guardada.condiciones" :key="c.parametroId"><dt>{{ c.parametro }}</dt><dd>{{ c.valorTexto }}</dd></div>
              </dl>
            </div>

            <div>
              <h3 class="sub">Ítems ({{ guardada.items.length }})</h3>
              <p v-if="!guardada.items.length" class="vacio">La cotización no tiene ítems.</p>
              <ul class="items">
                <li v-for="(it, i) in guardada.items" :key="it.id" class="item" :class="{ 'item--sub': it.relacion !== 'principal' }" :style="{ '--i': i }">
                  <div class="item-cab">
                    <span class="item-num">{{ it.numeroDisplay }}</span>
                    <span class="item-titulo">{{ it.titulo || 'Ítem sin título' }}</span>
                    <span v-if="RELACIONES[it.relacion]" class="rel">{{ RELACIONES[it.relacion] }}</span>
                    <span class="item-cant">× {{ it.cantidad }}</span>
                  </div>
                  <p v-if="it.codigoConfiguracionGenerado || it.tag" class="item-meta">
                    <code v-if="it.codigoConfiguracionGenerado">{{ it.codigoConfiguracionGenerado }}</code>
                    <span v-if="it.tag">TAG {{ it.tag }}</span>
                  </p>
                  <p v-if="it.detallePuntual" class="item-detalle">{{ it.detallePuntual }}</p>
                  <details v-if="seccionesDe(it.id).length" class="item-secciones">
                    <summary>{{ seccionesDe(it.id).length }} secciones en la oferta</summary>
                    <ul><li v-for="s in seccionesDe(it.id)" :key="s">{{ s }}</li></ul>
                  </details>
                </li>
              </ul>
            </div>

            <div v-if="guardada.notas.length">
              <h3 class="sub">Notas aclaratorias</h3>
              <ul class="notas"><li v-for="n in guardada.notas" :key="n.id">{{ n.texto }}</li></ul>
            </div>
          </section>

          <!-- Oferta comercial -->
          <section class="col col--comercial" aria-labelledby="t-comercial">
            <h2 id="t-comercial" class="col-title">Oferta comercial</h2>

            <div>
              <h3 class="sub">Precios por ítem</h3>
              <table class="precios">
                <thead>
                  <tr>
                    <th>N°</th><th>Descripción</th><th class="num">Cant.</th>
                    <th class="num">Precio unit. ({{ condiciones.moneda }})</th><th class="num">En el total</th><th class="num">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in precios" :key="p.itemId">
                    <td><code class="item-num-sm">{{ p.numeroDisplay }}</code></td>
                    <td>
                      {{ p.titulo || 'Ítem sin título' }}
                      <span v-if="RELACIONES[p.relacion]" class="rel">{{ RELACIONES[p.relacion] }}</span>
                    </td>
                    <td class="num">{{ p.cantidad }}</td>
                    <td class="num">
                      <input
                        v-model.number="p.precioUnitario" type="number" min="0" step="0.01" class="precio-input" placeholder="0,00"
                        :aria-label="`Precio unitario del ítem ${p.numeroDisplay}`" @input="programarGuardado"
                      />
                    </td>
                    <td class="num">
                      <input v-model="p.incluidoEnTotal" type="checkbox" :aria-label="`Sumar el ítem ${p.numeroDisplay} al total`" @change="programarGuardado" />
                    </td>
                    <td class="num subtotal">
                      <template v-if="p.precioUnitario != null && p.incluidoEnTotal">{{ importe(p.precioUnitario * p.cantidad) }}</template>
                      <span v-else class="na">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div class="totales">
                <p v-if="sinPrecio" class="falta">{{ sinPrecio === 1 ? 'Falta el precio de 1 ítem principal' : `Falta el precio de ${sinPrecio} ítems principales` }}</p>
                <div class="total-row"><span>Subtotal (sin IVA)</span><strong>{{ condiciones.moneda }} {{ importe(subtotal) }}</strong></div>
                <div class="total-row"><span>IVA {{ condiciones.ivaPct }}%</span><strong>{{ condiciones.moneda }} {{ importe(iva) }}</strong></div>
                <div class="total-row total-row--final"><span>Total</span><strong>{{ condiciones.moneda }} {{ importe(subtotal + iva) }}</strong></div>
              </div>
            </div>

            <div>
              <h3 class="sub">Condiciones</h3>
              <div class="form-grid" @input="programarGuardado" @change="programarGuardado">
                <label class="field">
                  <span class="field-label">Moneda</span>
                  <select v-model="condiciones.moneda" class="field-input">
                    <option value="USD">USD</option><option value="ARS">ARS</option><option value="EUR">EUR</option>
                  </select>
                </label>
                <label class="field">
                  <span class="field-label">IVA %</span>
                  <input v-model.number="condiciones.ivaPct" type="number" min="0" max="100" class="field-input" />
                </label>
                <label class="field field--full">
                  <span class="field-label">Forma de pago</span>
                  <input v-model="condiciones.formaPago" type="text" class="field-input" placeholder="Ej.: 50% de anticipo, 50% contra entrega" />
                </label>
                <label class="field">
                  <span class="field-label">Plazo de entrega (días)</span>
                  <input v-model.number="condiciones.plazoEntregaDias" type="number" min="0" class="field-input" />
                </label>
                <label class="field">
                  <span class="field-label">Validez de la oferta (días)</span>
                  <input v-model.number="condiciones.validezDias" type="number" min="1" class="field-input" />
                </label>
                <label class="field field--full">
                  <span class="field-label">Lugar de entrega</span>
                  <input v-model="condiciones.lugarEntrega" type="text" class="field-input" />
                </label>
                <label class="field field--full">
                  <span class="field-label">Condiciones generales</span>
                  <textarea v-model="condiciones.condicionesGenerales" class="field-input field-textarea" rows="3"></textarea>
                </label>
                <label class="field field--full">
                  <span class="field-label">Leyenda de orden de compra</span>
                  <input v-model="condiciones.leyendaOc" type="text" class="field-input" />
                </label>
                <label class="field field--full">
                  <span class="field-label">Nota comercial</span>
                  <textarea v-model="condiciones.notaComercial" class="field-input field-textarea" rows="2"></textarea>
                </label>
              </div>
            </div>
          </section>
        </div>
      </template>
    </main>
  </div>

  <Teleport to="body">
    <Transition name="hoja">
      <div v-if="documentoAbierto && documento" class="hoja-fondo" @click.self="cerrarDocumento" @keydown.esc="cerrarDocumento">
        <aside class="hoja" role="dialog" aria-modal="true" aria-label="Documento de la oferta técnica">
          <header class="hoja-cab">
            <strong>Oferta técnica · {{ paginas }} páginas</strong>
            <div class="zoom" role="group" aria-label="Zoom">
              <button v-for="z in [0.55, 0.75, 1]" :key="z" class="zoom-btn" :class="{ activo: escala === z }" @click="escala = z">{{ Math.round(z * 100) }}%</button>
            </div>
            <button ref="cerrarDocRef" class="btn btn--ghost btn--sm" @click="cerrarDocumento">Cerrar</button>
          </header>
          <div class="hoja-cuerpo">
            <div class="pdf-scale-outer" :style="{ height: alturaEscalada, '--s': escala }">
              <div class="pdf-scale-inner"><PdfDocument ref="pdfDocRef" :cotizacion="documento" /></div>
            </div>
          </div>
        </aside>
      </div>
    </Transition>

    <Transition name="modal">
      <div v-if="devolviendo" class="modal-fondo" @click.self="devolviendo = false" @keydown.esc="devolviendo = false">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="t-devolver">
          <h3 id="t-devolver" class="modal-title">Devolver a técnico</h3>
          <p class="modal-desc">El técnico verá este motivo al retomar la cotización.</p>
          <textarea v-model="motivo" class="field-input field-textarea" rows="4" placeholder="Qué hay que revisar…" aria-label="Motivo de la devolución"></textarea>
          <p v-if="errorDevolucion" class="falta" role="alert">{{ errorDevolucion }}</p>
          <div class="modal-actions">
            <button class="btn btn--ghost" @click="devolviendo = false">Cancelar</button>
            <button class="btn btn--accent" :disabled="!motivo.trim()" @click="confirmarDevolucion">Confirmar devolución</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.state-msg { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); }
.state-msg--error { color: var(--color-error); }

.page-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) var(--space-8); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); flex-shrink: 0; }
.page-header-left, .header-actions { display: flex; align-items: center; gap: var(--space-3); }
.ref { font-family: var(--font-mono); font-size: var(--font-size-base); font-weight: 700; color: var(--color-primary); }
.guardado { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.guardado--guardado { color: var(--color-success); }
.guardado--error { color: var(--color-error); }
.btn--warn { color: var(--color-error); border-color: var(--color-error); }
.btn--warn:hover:not(:disabled) { background: var(--color-error-light); color: var(--color-error); border-color: var(--color-error); }
.aviso { margin: 0; padding: var(--space-3) var(--space-8); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); font-weight: 600; flex-shrink: 0; }

.cuerpo { flex: 1; min-height: 0; display: flex; overflow: hidden; }
.col { min-width: 0; overflow-y: auto; padding: var(--space-6); display: flex; flex-direction: column; gap: var(--space-6); }
.col--tecnica { flex: 5; border-right: 1px solid var(--color-neutral-200); background: var(--color-neutral-50); }
.col--comercial { flex: 6; background: var(--color-surface); }
.col-cab { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); border-bottom: 2px solid var(--color-accent); padding-bottom: var(--space-2); }
.col-acciones { display: flex; gap: var(--space-2); }
.col-title { font-size: var(--font-size-base); font-weight: 700; color: var(--color-primary); }
.col--comercial > .col-title { border-bottom: 2px solid var(--color-accent); padding-bottom: var(--space-3); }
.sub { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); margin-bottom: var(--space-3); }
.vacio { font-size: var(--font-size-sm); color: var(--color-text-secondary); }

.datos { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: var(--space-3) var(--space-5); margin: 0; }
.datos dt { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.datos dd { margin: 0; font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); overflow-wrap: anywhere; }
.datos--chicos dd { font-weight: 500; }

.items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-2); }
.item { padding: var(--space-3); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); animation: entrar 260ms var(--ease-enter) backwards; animation-delay: calc(var(--i) * 30ms); }
.item--sub { margin-left: var(--space-6); border-left: 3px dashed var(--color-neutral-300); }
.item-cab { display: flex; align-items: baseline; gap: var(--space-3); }
.item-num { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); padding: 2px 8px; border-radius: var(--radius-sm); flex-shrink: 0; }
.item-titulo { flex: 1; min-width: 0; font-size: var(--font-size-sm); font-weight: 700; }
.item-cant { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); flex-shrink: 0; }
.rel { display: inline-block; padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-warning-light); color: var(--color-warning); font-size: var(--font-size-xs); font-weight: 600; white-space: nowrap; }
.item-meta { display: flex; flex-wrap: wrap; gap: var(--space-3); margin: var(--space-2) 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-meta code { font-family: var(--font-mono); overflow-wrap: anywhere; }
.item-detalle { margin: var(--space-2) 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-secciones { margin-top: var(--space-2); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-secciones summary { cursor: pointer; font-weight: 600; }
.item-secciones ul { margin: var(--space-2) 0 0; padding-left: var(--space-5); display: flex; flex-direction: column; gap: 2px; }
.notas { margin: 0; padding-left: var(--space-5); display: flex; flex-direction: column; gap: 4px; font-size: var(--font-size-sm); color: var(--color-text-secondary); }

.precios { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.precios th { text-align: left; padding: 8px 10px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.precios td { padding: 8px 10px; border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.precios .num { text-align: right; }
.item-num-sm { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.precio-input { width: 120px; padding: 5px 8px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); font-size: var(--font-size-sm); font-family: var(--font-mono); text-align: right; transition: border-color 150ms ease, box-shadow 150ms ease; }
.precio-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.subtotal { font-family: var(--font-mono); font-weight: 700; color: var(--color-primary); }
.na { color: var(--color-text-disabled); }
.totales { margin-top: var(--space-4); padding-top: var(--space-3); border-top: 2px solid var(--color-neutral-200); display: flex; flex-direction: column; gap: var(--space-2); align-items: flex-end; }
.falta { margin: 0; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-error); }
.total-row { display: flex; gap: var(--space-8); font-size: var(--font-size-sm); }
.total-row span { color: var(--color-text-secondary); min-width: 160px; text-align: right; }
.total-row strong { font-family: var(--font-mono); min-width: 150px; text-align: right; }
.total-row--final { padding-top: var(--space-2); border-top: 1px solid var(--color-neutral-200); }
.total-row--final span { font-weight: 700; color: var(--color-text-primary); font-size: var(--font-size-base); }
.total-row--final strong { font-size: var(--font-size-lg); color: var(--color-primary); }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field--full { grid-column: 1 / -1; }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.field-textarea { resize: vertical; min-height: 60px; }

/* Documento */
.hoja-fondo { position: fixed; inset: 0; z-index: 1000; display: flex; justify-content: flex-end; background: rgba(22, 27, 38, 0.5); }
.hoja { width: min(920px, 100vw); height: 100%; display: flex; flex-direction: column; background: var(--color-neutral-200); box-shadow: var(--shadow-xl); }
.hoja-cab { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); font-size: var(--font-size-sm); }
.hoja-cab strong { flex: 1; }
.hoja-cuerpo { flex: 1; overflow: auto; padding: var(--space-6); }
.zoom { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); }
.zoom-btn { padding: 5px 10px; border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn.activo { background: var(--color-surface); color: var(--color-text-primary); box-shadow: var(--shadow-sm); }
.pdf-scale-outer { width: calc(794px * var(--s)); margin: 0 auto; position: relative; }
.pdf-scale-inner { position: absolute; top: 0; left: 0; transform: scale(var(--s)); transform-origin: top left; width: 794px; pointer-events: none; transition: transform 200ms var(--ease-move); }
.pdf-scale-inner :deep(.pdf-page) { box-shadow: 0 6px 28px rgba(22, 27, 38, 0.18); margin-bottom: 20px; }

/* Modal */
.modal-fondo { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; background: rgba(22, 27, 38, 0.5); }
.modal { width: min(480px, calc(100vw - 32px)); padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-4); background: var(--color-surface); border-radius: var(--radius-xl); box-shadow: var(--shadow-xl); }
.modal-title { font-size: var(--font-size-lg); font-weight: 700; }
.modal-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: calc(-1 * var(--space-2)); }
.modal-actions { display: flex; justify-content: flex-end; gap: var(--space-3); }

/* Movimiento */
@keyframes entrar { from { opacity: 0; transform: translateY(6px); } }
.fade-enter-active { transition: opacity 200ms var(--ease-enter); }
.fade-leave-active { transition: opacity 120ms ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from { opacity: 0; transform: translateY(-6px); }
.aviso-leave-to { opacity: 0; }
.hoja-enter-active { transition: opacity 300ms var(--ease-enter); }
.hoja-leave-active { transition: opacity 250ms ease; }
.hoja-enter-active .hoja { transition: transform 500ms var(--ease-drawer); }
.hoja-leave-active .hoja { transition: transform 250ms var(--ease-drawer); }
.hoja-enter-from, .hoja-leave-to { opacity: 0; }
.hoja-enter-from .hoja, .hoja-leave-to .hoja { transform: translateX(100%); }
.modal-enter-active { transition: opacity 200ms var(--ease-enter); }
.modal-leave-active { transition: opacity 140ms ease; }
.modal-enter-active .modal { transition: transform 200ms var(--ease-enter); }
.modal-leave-active .modal { transition: transform 140ms ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal, .modal-leave-to .modal { transform: scale(0.96); }

@media (max-width: 1100px) {
  .cuerpo { flex-direction: column; overflow-y: auto; }
  .col { overflow: visible; flex: none; }
  .col--tecnica { border-right: none; border-bottom: 1px solid var(--color-neutral-200); }
}
@media (prefers-reduced-motion: reduce) {
  .item { animation: none; }
  .hoja-enter-active .hoja, .hoja-leave-active .hoja, .modal-enter-active .modal, .modal-leave-active .modal, .pdf-scale-inner { transition: none; }
  .aviso-enter-from, .hoja-enter-from .hoja, .hoja-leave-to .hoja, .modal-enter-from .modal, .modal-leave-to .modal { transform: none; }
}
</style>
