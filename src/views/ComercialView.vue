<script setup lang="ts">
import { ref, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import EstadoSector from '@/components/cotizacion/EstadoSector.vue'
import ResumenTecnico from '@/components/cotizacion/ResumenTecnico.vue'
import DocumentoHoja from '@/components/cotizacion/DocumentoHoja.vue'
import {
  apiGetCotizacionComercial,
  apiGuardarCondicionesComerciales,
  apiGuardarPrecios,
  apiMarcarListaParaGenerar,
  apiDevolverATecnico,
  apiGetPreciosSugeridos,
  apiGenerarPdfComercial,
} from '@/api/comercial'
import { apiGetCotizacionGuardada, apiGenerarPdfTecnico } from '@/api/cotizaciones'
import { formatFecha } from '@/domain/unidades.js'
import { resolveDownloadUrl } from '@/api/http'
import type { CondicionesOferta, CotizacionGuardada, EstadoCotizacion, ItemComercial, PrecioSugerido } from '@/types'

const router = useRouter()
const id = Number(useRoute().params.id)

const RELACIONES: Record<string, string> = { alternativa_de: 'Alternativa', opcional: 'Opcional' }

const cargando = ref(true)
const errorCarga = ref('')
const guardada = shallowRef<CotizacionGuardada | null>(null)
const estado = ref<EstadoCotizacion>('pendiente_precio')
const condiciones = ref<CondicionesOferta>({
  moneda: 'USD', ivaPct: 21, formaPago: '', plazoEntregaDias: null, lugarEntrega: '',
  validezDias: null, condicionesGenerales: '', leyendaOc: '', notaComercial: '', bonificacionGeneralPct: null,
})
const precios = ref<ItemComercial[]>([])

const guardado = ref<'quieto' | 'guardando' | 'guardado' | 'error'>('quieto')
const aviso = ref('')
const pdfEnCurso = ref<'tecnico' | 'comercial' | 'ambos' | null>(null)

const subtotalBruto = computed(() =>
  precios.value.reduce((suma, p) => {
    if (!p.incluidoEnTotal || p.precioUnitario == null) return suma
    const bonif = p.bonificacionPct ?? 0
    return suma + p.precioUnitario * p.cantidad * (1 - bonif / 100)
  }, 0),
)
const bonifGeneral = computed(() => condiciones.value.bonificacionGeneralPct ?? 0)
const subtotal = computed(() => subtotalBruto.value * (1 - bonifGeneral.value / 100))
const iva = computed(() => subtotal.value * ((condiciones.value.ivaPct || 0) / 100))
const sinPrecio = computed(() => precios.value.filter((p) => p.relacion === 'principal' && p.precioUnitario == null).length)

function precioNetoItem(p: ItemComercial): number | null {
  if (p.precioUnitario == null) return null
  const bonif = p.bonificacionPct ?? 0
  return p.precioUnitario * (1 - bonif / 100)
}

const puedeMarcarLista = computed(() => ['pendiente_precio', 'en_proceso_comercial', 'en_revision'].includes(estado.value))
const puedeGenerarComercial = computed(() => estado.value === 'lista_para_generar' || estado.value === 'generada')

function importe(n: number) {
  return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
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
    bonificacionGeneralPct: (resto as any).bonificacionGeneralPct ?? null,
  }
  precios.value = items
}

// Referencia del último precio ofertado; nunca se completa sola.
const sugeridos = ref<Record<number, PrecioSugerido>>({})

async function cargarSugeridos() {
  try {
    sugeridos.value = Object.fromEntries((await apiGetPreciosSugeridos(id)).data.map((s) => [s.itemId, s]))
  } catch {
    sugeridos.value = {}
  }
}

function usarSugerido(p: ItemComercial) {
  p.precioUnitario = sugeridos.value[p.itemId].precio
  programarGuardado()
}

async function cargar() {
  cargando.value = true
  errorCarga.value = ''
  try {
    const [{ data }] = await Promise.all([apiGetCotizacionGuardada(id), cargarOferta()])
    guardada.value = data
    cargarSugeridos()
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
  if (estado.value === 'generada') return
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
    await apiGuardarPrecios(id, precios.value.map(({ itemId, precioUnitario, incluidoEnTotal, bonificacionPct }) => ({
      itemId,
      precioUnitario: precioUnitario === ('' as unknown) ? null : precioUnitario,
      incluidoEnTotal,
      bonificacionPct: bonificacionPct === ('' as unknown) ? null : (bonificacionPct || null),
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
    window.open(resolveDownloadUrl(data.url), '_blank')
    if (tipo === 'comercial') estado.value = 'generada'
  } catch {
    aviso.value = `No se pudo generar el PDF ${tipo === 'tecnico' ? 'técnico' : 'comercial'}.`
  } finally {
    pdfEnCurso.value = null
  }
}

async function descargarAmbos() {
  aviso.value = ''
  pdfEnCurso.value = 'ambos'
  try {
    if (!(await guardar())) throw new Error('sin guardar')
    const [resTec, resCom] = await Promise.all([apiGenerarPdfTecnico(id), apiGenerarPdfComercial(id)])
    window.open(resolveDownloadUrl(resTec.data.url), '_blank')
    setTimeout(() => window.open(resolveDownloadUrl(resCom.data.url), '_blank'), 350)
    estado.value = 'generada'
  } catch {
    aviso.value = 'No se pudieron generar los PDFs.'
  } finally {
    pdfEnCurso.value = null
  }
}

// ── Devolver a técnico ─────────────────────────────────────
const devolviendo = ref(false)
const motivo = ref('')
const destino = ref<'autor' | 'todos'>('autor')
const aCorregir = ref<Record<number, { marcado: boolean; nota: string }>>({})
const errorDevolucion = ref('')

function abrirDevolucion() {
  aCorregir.value = Object.fromEntries(precios.value.map((p) => [p.itemId, { marcado: false, nota: '' }]))
  devolviendo.value = true
}

async function confirmarDevolucion() {
  errorDevolucion.value = ''
  try {
    await apiDevolverATecnico(id, {
      motivo: motivo.value.trim(),
      destino: destino.value,
      items: precios.value
        .filter((p) => aCorregir.value[p.itemId]?.marcado)
        .map((p) => ({ itemId: p.itemId, nota: aCorregir.value[p.itemId].nota.trim() })),
    })
    router.push('/cotizaciones')
  } catch (e) {
    errorDevolucion.value =
      (e as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'No se pudo devolver la cotización.'
  }
}

// Una oferta generada queda como se emitió: no se le cambian precios ni se devuelve.
const emitida = computed(() => estado.value === 'generada')

const documentoAbierto = ref(false)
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
            <EstadoSector :estado="estado" />
            <Transition name="fade">
              <span v-if="guardado !== 'quieto'" :key="guardado" class="guardado" :class="`guardado--${guardado}`" role="status">
                {{ guardado === 'guardando' ? 'Guardando…' : guardado === 'guardado' ? 'Guardado' : 'No se pudo guardar' }}
                <button v-if="guardado === 'error'" class="btn--link" @click="guardar">Reintentar</button>
              </span>
            </Transition>
          </div>
          <div class="header-actions">
            <button v-if="!emitida" class="btn btn--ghost btn--warn" @click="abrirDevolucion">Devolver a técnico</button>
            <template v-if="puedeGenerarComercial">
              <button class="btn btn--ghost btn--sm" :disabled="!!pdfEnCurso" @click="descargarPdf('tecnico')">
                {{ pdfEnCurso === 'tecnico' ? 'Generando…' : 'PDF técnico' }}
              </button>
              <button class="btn btn--ghost btn--sm" :disabled="!!pdfEnCurso" @click="descargarPdf('comercial')">
                {{ pdfEnCurso === 'comercial' ? 'Generando…' : 'PDF comercial' }}
              </button>
              <button class="btn btn--primary" :disabled="!!pdfEnCurso" @click="descargarAmbos">
                {{ pdfEnCurso === 'ambos' ? 'Generando…' : 'Descargar ambos' }}
              </button>
            </template>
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
                <button class="btn btn--ghost btn--sm" @click="documentoAbierto = true">Ver documento</button>
                <button class="btn btn--primary btn--sm" :disabled="pdfEnCurso === 'tecnico'" @click="descargarPdf('tecnico')">
                  {{ pdfEnCurso === 'tecnico' ? 'Generando…' : 'Descargar PDF' }}
                </button>
              </div>
            </div>

            <ResumenTecnico :guardada="guardada" />
          </section>

          <!-- Oferta comercial -->
          <section class="col col--comercial" :class="{ emitida }" :inert="emitida" aria-labelledby="t-comercial">
            <p v-if="emitida" class="emitida-nota" role="note">
              Oferta generada: queda como se emitió. Para cambiarla, creá una nueva revisión.
            </p>
            <h2 id="t-comercial" class="col-title">Oferta comercial</h2>

            <div>
              <h3 class="sub">Precios por ítem</h3>
              <table class="precios">
                <thead>
                  <tr>
                    <th>N°</th><th>Descripción</th><th class="num">Cant.</th>
                    <th class="num">Precio unit. ({{ condiciones.moneda }})</th>
                    <th class="num">Bonif. %</th>
                    <th class="num">En el total</th><th class="num">Subtotal</th>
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
                      <Transition name="sugerido">
                        <p v-if="sugeridos[p.itemId] && p.precioUnitario == null" class="sugerido">
                          <span :title="`${sugeridos[p.itemId].referencia ?? ''} · ${sugeridos[p.itemId].cliente ?? 'sin cliente'}`">
                            Último: {{ sugeridos[p.itemId].moneda }} {{ importe(sugeridos[p.itemId].precio) }}
                            · {{ sugeridos[p.itemId].cliente ?? 'sin cliente' }} · {{ formatFecha(sugeridos[p.itemId].fecha) }}
                          </span>
                          <button type="button" class="sugerido-usar" @click="usarSugerido(p)">Usar</button>
                        </p>
                      </Transition>
                    </td>
                    <td class="num">
                      <div class="bonif-item-wrap">
                        <input
                          v-model.number="p.bonificacionPct" type="number" min="0" max="100" step="0.5"
                          class="bonif-item-input" placeholder="—"
                          :aria-label="`Bonificación del ítem ${p.numeroDisplay}`" @input="programarGuardado"
                        />
                        <span v-if="p.bonificacionPct" class="bonif-pct-sign">%</span>
                      </div>
                      <p v-if="p.bonificacionPct && p.precioUnitario != null" class="precio-neto">
                        c/bonif.: {{ importe(precioNetoItem(p)!) }}
                      </p>
                    </td>
                    <td class="num">
                      <input v-model="p.incluidoEnTotal" type="checkbox" :aria-label="`Sumar el ítem ${p.numeroDisplay} al total`" @change="programarGuardado" />
                    </td>
                    <td class="num subtotal">
                      <template v-if="p.precioUnitario != null && p.incluidoEnTotal">
                        {{ importe((precioNetoItem(p) ?? p.precioUnitario) * p.cantidad) }}
                      </template>
                      <span v-else class="na">—</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <div class="totales">
                <p v-if="sinPrecio" class="falta">{{ sinPrecio === 1 ? 'Falta el precio de 1 ítem principal' : `Falta el precio de ${sinPrecio} ítems principales` }}</p>
                <div class="total-row">
                  <span>Subtotal (sin IVA)</span>
                  <strong>{{ condiciones.moneda }} {{ importe(subtotalBruto) }}</strong>
                </div>
                <div class="total-row bonif-general-row">
                  <span>Bonif. general</span>
                  <div class="bonif-gen-ctrl">
                    <input
                      v-model.number="condiciones.bonificacionGeneralPct" type="number" min="0" max="100" step="0.5"
                      class="bonif-gen-input" placeholder="0"
                      aria-label="Bonificación general %" @input="programarGuardado"
                    />
                    <span class="bonif-pct-sign">%</span>
                    <span v-if="bonifGeneral > 0" class="bonif-monto">−{{ condiciones.moneda }} {{ importe(subtotalBruto - subtotal) }}</span>
                  </div>
                </div>
                <div v-if="bonifGeneral > 0" class="total-row total-row--subdest">
                  <span>Subtotal c/bonif.</span>
                  <strong>{{ condiciones.moneda }} {{ importe(subtotal) }}</strong>
                </div>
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

  <DocumentoHoja v-if="guardada" :guardada="guardada" :abierta="documentoAbierto" @cerrar="documentoAbierto = false" />

  <Teleport to="body">
    <Transition name="modal">
      <div v-if="devolviendo" class="modal-fondo" @click.self="devolviendo = false" @keydown.esc="devolviendo = false">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="t-devolver">
          <h3 id="t-devolver" class="modal-title">Devolver a técnico</h3>
          <p class="modal-desc">Quien la corrija va a ver el motivo y los ítems que marques.</p>

          <fieldset class="destino">
            <legend class="campo-l">¿A quién se la derivás?</legend>
            <label class="destino-op" :class="{ activo: destino === 'autor' }">
              <input v-model="destino" type="radio" value="autor" />
              <span><strong>{{ guardada?.creadoPor?.nombre ?? 'Quien la armó' }}</strong><small>La armó; le vuelve a esa persona.</small></span>
            </label>
            <label class="destino-op" :class="{ activo: destino === 'todos' }">
              <input v-model="destino" type="radio" value="todos" />
              <span><strong>Cualquier técnico</strong><small>Queda disponible y la toma el primero que pueda.</small></span>
            </label>
          </fieldset>

          <label class="campo-l" for="motivo-dev">Motivo</label>
          <textarea id="motivo-dev" v-model="motivo" class="field-input field-textarea" rows="3" placeholder="Qué hay que revisar…"></textarea>

          <div v-if="precios.length">
            <p class="campo-l">Ítems a corregir <span class="opcional">opcional</span></p>
            <ul class="corregir">
              <li v-for="p in precios" :key="p.itemId" :class="{ marcado: aCorregir[p.itemId]?.marcado }">
                <label class="corregir-item">
                  <input v-model="aCorregir[p.itemId].marcado" type="checkbox" />
                  <span><b>Ítem {{ p.numeroDisplay }}</b> {{ p.titulo }}</span>
                </label>
                <input
                  v-if="aCorregir[p.itemId]?.marcado" v-model="aCorregir[p.itemId].nota" type="text" class="field-input corregir-nota"
                  placeholder="Qué hay que cambiar en este ítem" :aria-label="`Qué corregir en el ítem ${p.numeroDisplay}`"
                />
              </li>
            </ul>
          </div>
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

.rel { display: inline-block; margin-left: 6px; padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-warning-light); color: var(--color-warning); font-size: var(--font-size-xs); font-weight: 600; white-space: nowrap; }

.precios { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.precios th { text-align: left; padding: 8px 10px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.precios td { padding: 8px 10px; border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; }
.precios .num { text-align: right; }
.item-num-sm { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); }
.precio-input { width: 120px; padding: 5px 8px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); font-size: var(--font-size-sm); font-family: var(--font-mono); text-align: right; transition: border-color 150ms ease, box-shadow 150ms ease; }
.sugerido { display: flex; justify-content: flex-end; align-items: baseline; gap: 6px; margin: 4px 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.sugerido span { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sugerido-usar { padding: 1px 8px; border: 1px solid var(--color-primary); border-radius: var(--radius-full); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter); }
.sugerido-usar:hover { background: var(--color-primary); color: #fff; }
.sugerido-usar:active { transform: scale(0.96); }
.sugerido-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.sugerido-leave-active { transition: opacity 120ms ease-out; }
.sugerido-enter-from { opacity: 0; transform: translateY(-3px); }
.sugerido-leave-to { opacity: 0; }
.precio-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.subtotal { font-family: var(--font-mono); font-weight: 700; color: var(--color-primary); }
.na { color: var(--color-text-disabled); }
.bonif-item-wrap { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
.bonif-item-input { width: 60px; padding: 5px 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); font-size: var(--font-size-sm); font-family: var(--font-mono); text-align: right; transition: border-color 150ms ease; }
.bonif-item-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.bonif-pct-sign { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.precio-neto { margin: 2px 0 0; font-size: var(--font-size-xs); color: var(--color-success); font-family: var(--font-mono); text-align: right; }
.totales { margin-top: var(--space-4); padding-top: var(--space-3); border-top: 2px solid var(--color-neutral-200); display: flex; flex-direction: column; gap: var(--space-2); align-items: flex-end; }
.falta { margin: 0; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-error); }
.total-row { display: flex; gap: var(--space-8); font-size: var(--font-size-sm); }
.total-row span { color: var(--color-text-secondary); min-width: 160px; text-align: right; }
.total-row strong { font-family: var(--font-mono); min-width: 150px; text-align: right; }
.total-row--final { padding-top: var(--space-2); border-top: 1px solid var(--color-neutral-200); }
.total-row--final span { font-weight: 700; color: var(--color-text-primary); font-size: var(--font-size-base); }
.total-row--final strong { font-size: var(--font-size-lg); color: var(--color-primary); }
.bonif-general-row span { color: var(--color-text-secondary); }
.bonif-gen-ctrl { display: flex; align-items: center; gap: 4px; }
.bonif-gen-input { width: 56px; padding: 4px 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); font-size: var(--font-size-sm); font-family: var(--font-mono); text-align: right; transition: border-color 150ms ease; }
.bonif-gen-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.bonif-monto { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-error); font-weight: 600; min-width: 110px; text-align: right; }
.total-row--subdest span { font-size: var(--font-size-sm); color: var(--color-text-secondary); font-style: italic; }
.total-row--subdest strong { font-family: var(--font-mono); font-size: var(--font-size-sm); color: var(--color-text-primary); min-width: 150px; text-align: right; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
.field { display: flex; flex-direction: column; gap: var(--space-1); }
.field--full { grid-column: 1 / -1; }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-disabled); text-transform: uppercase; letter-spacing: 0.06em; }
.field-textarea { resize: vertical; min-height: 60px; }

/* Modal */
.modal-fondo { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; background: rgba(22, 27, 38, 0.5); }
.modal { width: min(560px, calc(100vw - 32px)); padding: var(--space-8); display: flex; flex-direction: column; gap: var(--space-4); background: var(--color-surface); border-radius: var(--radius-xl); box-shadow: var(--shadow-xl); }
.emitida-nota { margin: 0 0 var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: var(--color-neutral-100); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-secondary); }
.col--comercial.emitida :is(input, select, textarea) { background: var(--color-neutral-50); color: var(--color-text-secondary); }
.modal { max-height: calc(100vh - 48px); overflow-y: auto; }
.modal-title { font-size: var(--font-size-lg); font-weight: 700; }
.campo-l { margin: 0 0 6px; padding: 0; font-size: var(--font-size-xs); font-weight: 700; color: var(--color-text-secondary); }
.opcional { font-weight: 500; }
.destino { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); margin: 0; padding: 0; border: 0; }
.destino legend { grid-column: 1 / -1; }
.destino-op { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); cursor: pointer; transition: border-color 200ms ease, background 200ms ease, transform 120ms var(--ease-enter); }
.destino-op:active { transform: scale(0.98); }
.destino-op.activo { border-color: var(--color-primary); background: var(--color-neutral-50); }
.destino-op input { margin-top: 3px; }
.destino-op strong { display: block; font-size: var(--font-size-sm); }
.destino-op small { display: block; font-size: var(--font-size-xs); color: var(--color-text-secondary); line-height: 1.35; }
.corregir { margin: 0; padding: 0; list-style: none; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); max-height: 220px; overflow-y: auto; }
.corregir li { padding: 8px 12px; border-bottom: 1px solid var(--color-neutral-100); transition: background 200ms ease; }
.corregir li:last-child { border-bottom: 0; }
.corregir li.marcado { background: var(--color-warning-light); }
.corregir-item { display: flex; align-items: flex-start; gap: 8px; font-size: var(--font-size-sm); cursor: pointer; }
.corregir-item input { margin-top: 3px; }
.corregir-item b { font-family: var(--font-mono); font-weight: 700; margin-right: 4px; }
.corregir-nota { width: 100%; margin-top: 6px; animation: nota-entra 200ms var(--ease-enter); }
@keyframes nota-entra { from { opacity: 0; transform: translateY(-4px); } }
.modal-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: calc(-1 * var(--space-2)); }
.modal-actions { display: flex; justify-content: flex-end; gap: var(--space-3); }

/* Movimiento */
.fade-enter-active { transition: opacity 200ms var(--ease-enter); }
.fade-leave-active { transition: opacity 120ms ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from { opacity: 0; transform: translateY(-6px); }
.aviso-leave-to { opacity: 0; }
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
  .modal-enter-active .modal, .modal-leave-active .modal, .destino-op, .corregir li { transition: none; }
  .corregir-nota { animation: none; }
  .sugerido-enter-active, .sugerido-usar { transition: none; }
  .sugerido-enter-from { transform: none; }
  .aviso-enter-from, .modal-enter-from .modal, .modal-leave-to .modal { transform: none; }
}
</style>
