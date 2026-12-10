<script setup>
import { ref, computed } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { useAuthStore } from '@/stores/auth'
import { useCatalogoStore } from '@/stores/catalogo'
import ItemCard from '@/components/items/ItemCard.vue'
import ItemConfigurador from '@/components/items/ItemConfigurador.vue'
import CierrePanel from '@/components/items/CierrePanel.vue'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import { moneda } from '@/domain/unidades.js'
import WizardFooter from '@/components/wizard/WizardFooter.vue'

const { form, itemsResueltos, equiposResueltos, etiquetas, proceso, nextStep, prevStep, quitarItemConSync, moverItem, duplicarItem, agregarItemConSync, reemplazarItemConSync, alternarBloque, guardarItem, cargarDocumento, totalPrincipales, itemsSinPrecio } = useWizard()
const authStore = useAuthStore()
const catalogoStore = useCatalogoStore()

const plantillasMandatorias = computed(() =>
  catalogoStore.plantillas.filter((p) => p.mandatorio)
)
const plantillasEnItems = computed(() =>
  new Set(form.items.map((i) => i.plantillaId))
)
const mandatoriasFaltantes = computed(() =>
  plantillasMandatorias.value.filter((p) => !plantillasEnItems.value.has(p.id))
)

const alertaMandatorio = ref(null) // null | string[] — nombres de los que faltan

const drawer = ref(null) // null | { item: null } | { item }
const vista = ref('items')
const cierreResumen = computed(() => {
  const n = form.notasEnabled ? form.notas.length : 0
  const notas = n ? `${n} ${n === 1 ? 'nota' : 'notas'}` : 'sin notas'
  return `${notas} · ${form.garantiaIncluida ? 'garantía' : 'sin garantía'}`
})
const previsualizar = ref(false)
const previewDoc = ref(null)
const previewEscala = ref(0.75)
const cotizacionPreview = ref(null)
const errorPreview = ref('')

async function recargarPreview() {
  cotizacionPreview.value = null
  errorPreview.value = ''
  try {
    cotizacionPreview.value = await cargarDocumento()
  } catch {
    errorPreview.value = 'No se pudo cargar el documento guardado. Revisá la conexión e intentá de nuevo.'
  }
}

async function abrirPreview() {
  previsualizar.value = true
  await recargarPreview()
}
const previewPaginas = computed(() => previewDoc.value?.totalPaginas ?? 0)
const previewAlto = computed(() => `calc(${previewPaginas.value} * 1123px * ${previewEscala.value} + ${Math.max(previewPaginas.value - 1, 0) * 16}px)`)

const resueltoPorId = computed(() => new Map(itemsResueltos.value.map((r) => [r.id, r])))
const proximaEtiqueta = computed(() => `ITEM ${form.items.length + 1}`)

const pista = computed(() => {
  if (!form.items.length) return ''
  const falta = itemsSinPrecio.value ? ` · ${itemsSinPrecio.value} sin precio` : ''
  return `${form.items.length} ítems · total ${moneda(totalPrincipales.value, form.comercial.moneda)}${falta}`
})

function abrirNuevo() {
  drawer.value = { item: null }
}

function abrirEdicion(item) {
  drawer.value = { item }
}

async function guardar(item, precio) {
  const esEdicion = !!drawer.value?.item
  if (!esEdicion) {
    const esMandatorio = plantillasMandatorias.value.some((p) => p.id === item.plantillaId)
    if (!esMandatorio && mandatoriasFaltantes.value.length > 0) {
      alertaMandatorio.value = mandatoriasFaltantes.value.map((p) => p.nombre)
      drawer.value = null
      return
    }
  }
  form.comercial.precios[item.id] = precio ?? null
  if (esEdicion) {
    await reemplazarItemConSync(item)
  } else {
    await agregarItemConSync(item)
  }
  drawer.value = null
}

function etiquetaDe(item) {
  return etiquetas.value.get(item.id)?.texto ?? ''
}
</script>

<template>
  <div class="step-container">
    <div class="step-body" :style="{ '--dx': vista === 'cierre' ? '10px' : '-10px' }">
      <div class="vistas" role="tablist" aria-label="Secciones del paso">
        <button class="vista" :class="{ activo: vista === 'items' }" role="tab" :aria-selected="vista === 'items'" @click="vista = 'items'">Ítems <span class="vista-n">{{ form.items.length }}</span></button>
        <button class="vista" :class="{ activo: vista === 'cierre' }" role="tab" :aria-selected="vista === 'cierre'" @click="vista = 'cierre'">Cierre <span class="vista-sub">{{ cierreResumen }}</span></button>
      </div>

      <Transition name="vista" mode="out-in">
      <section v-if="vista === 'items'" key="items" class="panel panel-items" aria-label="Ítems de la cotización">
        <header class="panel-header">
          <div>
            <p class="step-eyebrow">Paso 3 · Alcance de la oferta</p>
            <h2 class="panel-title">Ítems de la cotización</h2>
            <p class="panel-subtitle">Cada ítem se arma desde el catálogo. El texto sale resuelto; vos elegís opciones.</p>
          </div>
          <div class="header-actions">
            <div v-if="form.items.length && !authStore.esTecnico" class="total-box" :title="'Suma de los ítems principales; alternativas y opcionales no suman'">
              <span class="total-l">Total de la cotización</span>
              <span class="total-v">{{ moneda(totalPrincipales, form.comercial.moneda) }}</span>
              <span v-if="itemsSinPrecio" class="total-f">{{ itemsSinPrecio }} sin precio</span>
            </div>
            <button v-if="form.items.length" class="btn btn--ghost" @click="abrirPreview">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="1.5" width="10" height="13" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              Previsualizar PDF
            </button>
            <button class="btn-add" @click="abrirNuevo">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              Agregar ítem
            </button>
          </div>
        </header>

        <div v-if="form.items.length === 0" class="items-empty">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="12" y="8" width="40" height="48" rx="4" stroke="currentColor" stroke-width="2"/>
            <path d="M20 22h24M20 30h20M20 38h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <circle cx="44" cy="44" r="10" stroke="var(--color-primary)" stroke-width="2"/>
            <path d="M40 44h8M44 40v8" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <p>Aún no hay ítems.</p>
          <p class="items-empty-hint">Abrí el catálogo, elegí un sistema o una bomba y configurá sus opciones.</p>
          <button class="btn-add" @click="abrirNuevo">Abrir catálogo</button>
        </div>

        <TransitionGroup v-else tag="ul" name="lista" class="items-list">
          <li v-for="(item, index) in form.items" :key="item.id">
            <ItemCard
              v-if="resueltoPorId.get(item.id)"
              :item="item"
              :resuelto="resueltoPorId.get(item.id)"
              :index="index"
              :total="form.items.length"
              @editar="abrirEdicion(item)"
              @duplicar="duplicarItem(item.id)"
              @eliminar="quitarItemConSync(item.id)"
              @mover="(d) => moverItem(item.id, d)"
              @toggleBloque="(id) => alternarBloque(item.id, id)"
              @reintentar="guardarItem(item.id)"
              :moneda="authStore.esTecnico ? undefined : form.comercial.moneda"
              :precio="authStore.esTecnico ? undefined : form.comercial.precios[item.id]"
              :padre="etiquetas.get(item.id)?.padre ?? ''"
              @update:precio="(v) => (form.comercial.precios[item.id] = v)"
            />
          </li>
        </TransitionGroup>

        <p v-if="form.items.length" class="leyenda">
          <span><i class="ley ley--p"></i> principal</span>
          <span class="ley-alt"><i class="ley ley--a"></i> alternativa (1a / 1b): el cliente elige una, no suma al total</span>
          <span class="ley-opc"><i class="ley ley--o"></i> opcional (ITEM n – OPCIONAL A / B): se agrega si el cliente quiere, no suma</span>
        </p>
      </section>
      <CierrePanel v-else key="cierre" />
      </Transition>
    </div>

    <WizardFooter @prev="prevStep" @next="nextStep" nextLabel="Ver documento" :hint="pista" />

    <Teleport to="body">
      <Transition name="overlay">
        <div v-if="previsualizar" class="overlay overlay--centro" @click.self="previsualizar = false">
          <Transition name="modal" appear>
            <div class="modal" role="dialog" aria-modal="true" aria-label="Vista previa del PDF">
              <header class="modal-head">
                <div>
                  <p class="step-eyebrow">Vista previa</p>
                  <h3 class="modal-title">{{ form.refInterna || 'Oferta' }} <span class="modal-sub">{{ cotizacionPreview && previewPaginas ? `${previewPaginas} páginas` : 'cargando…' }} · {{ form.comercial.incluir ? 'técnica + comercial' : 'solo técnica' }}</span></h3>
                </div>
                <div class="modal-tools">
                  <div class="zoom" role="group" aria-label="Zoom">
                    <button v-for="z in [0.55, 0.75, 1]" :key="z" class="zoom-btn" :class="{ activo: previewEscala === z }" @click="previewEscala = z">{{ Math.round(z * 100) }}%</button>
                  </div>
                  <button class="btn btn--ghost" @click="previsualizar = false">Cerrar</button>
                </div>
              </header>
              <div class="modal-body">
                <p v-if="errorPreview" class="step-error" role="alert">{{ errorPreview }}</p>
                <div v-else class="pdf-scale-outer" :style="{ height: previewAlto, width: `${794 * previewEscala}px` }">
                  <div class="pdf-scale-inner" :style="{ transform: `scale(${previewEscala})` }">
                    <PdfDocument v-if="cotizacionPreview" ref="previewDoc" :cotizacion="cotizacionPreview" :editable="true" @bloqueEditado="recargarPreview" />
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="overlay">
        <div v-if="drawer" class="overlay" @click.self="drawer = null">
          <Transition name="sheet" appear>
            <div class="sheet">
              <ItemConfigurador
                :item="drawer.item"
                :equipos="equiposResueltos"
                :proceso="proceso"
                :unidades="form.unidades"
                :etiqueta="drawer.item ? etiquetaDe(drawer.item) : proximaEtiqueta"
                :precio="authStore.esTecnico ? undefined : (drawer.item ? form.comercial.precios[drawer.item.id] ?? null : null)"
                :moneda="authStore.esTecnico ? undefined : form.comercial.moneda"
                :totalOtros="authStore.esTecnico ? 0 : totalPrincipales - (drawer.item && !['alternativa', 'opcional'].includes(drawer.item.relacion?.tipo) ? (form.comercial.precios[drawer.item.id] ?? 0) * (drawer.item.cantidad || 1) : 0)"
                @guardar="guardar"
                @cerrar="drawer = null"
              />
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="overlay">
        <div v-if="alertaMandatorio" class="overlay overlay--centro" @click.self="alertaMandatorio = null">
          <Transition name="modal" appear>
            <div v-if="alertaMandatorio" class="modal-mandatorio" role="alertdialog" aria-modal="true">
              <div class="modal-mandatorio-icon">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L21.5 19.5H2.5L12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1" fill="currentColor"/></svg>
              </div>
              <h3 class="modal-mandatorio-titulo">Faltan ítems obligatorios</h3>
              <p class="modal-mandatorio-desc">Este ítem no se puede agregar hasta que estén cargados los siguientes sistemas obligatorios:</p>
              <ul class="modal-mandatorio-lista">
                <li v-for="nombre in alertaMandatorio" :key="nombre">{{ nombre }}</li>
              </ul>
              <button class="btn btn--primary" @click="alertaMandatorio = null">Entendido</button>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.step-body { flex: 1; display: flex; flex-direction: column; padding: var(--space-8) var(--space-8) var(--space-5); max-width: 1100px; width: 100%; margin: 0 auto; }

.panel { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-xl); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; }
.panel-header { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-4); padding: var(--space-5) var(--space-6); border-bottom: 1px solid var(--color-neutral-100); }
.panel-title { font-size: var(--font-size-2xl); font-weight: 600; letter-spacing: -0.02em; }
.panel-subtitle { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }

.header-actions { display: flex; align-items: center; gap: var(--space-3); flex-shrink: 0; }
.total-box { display: flex; flex-direction: column; align-items: flex-end; padding: 6px 14px; border-right: 1px solid var(--color-neutral-200); margin-right: var(--space-1); }
.total-l { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); }
.total-v { font-family: var(--font-mono); font-size: var(--font-size-xl); font-weight: 600; color: var(--color-text-primary); font-variant-numeric: tabular-nums; line-height: 1.2; }
.total-f { font-size: 10.5px; color: var(--color-warning); font-weight: 600; }
.btn-add { display: inline-flex; align-items: center; gap: var(--space-2); padding: 10px 16px; background: var(--color-primary); color: #fff; font-size: var(--font-size-sm); font-weight: 700; border-radius: var(--radius-md); transition: background 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); white-space: nowrap; }
.btn-add svg { width: 14px; height: 14px; }
.btn-add:hover { background: var(--color-primary-hover); }
.btn-add:active { transform: scale(0.97); }

.items-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-2); padding: var(--space-16) var(--space-8); color: var(--color-text-secondary); text-align: center; }
.items-empty svg { width: 64px; height: 64px; color: var(--color-neutral-300); margin-bottom: var(--space-3); }
.items-empty p { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.items-empty-hint { font-size: var(--font-size-sm) !important; font-weight: 400 !important; color: var(--color-text-secondary) !important; margin-bottom: var(--space-4); max-width: 380px; }

.items-list { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-5) var(--space-6); position: relative; }
.lista-move, .lista-enter-active { transition: transform 250ms cubic-bezier(0.25, 1, 0.5, 1), opacity 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.lista-leave-active { transition: transform 150ms ease-out, opacity 150ms ease-out; position: absolute; left: var(--space-6); right: var(--space-6); }
.lista-enter-from { opacity: 0; transform: translateY(8px) scale(0.98); }
.lista-leave-to { opacity: 0; transform: scale(0.97); }

.leyenda { display: flex; gap: var(--space-4); flex-wrap: wrap; padding: 0 var(--space-6) var(--space-5); font-size: var(--font-size-xs); color: var(--color-text-secondary); align-items: center; }
.leyenda span { display: inline-flex; align-items: center; gap: 6px; }
.ley { width: 14px; height: 3px; border-radius: 2px; background: var(--color-neutral-400); display: inline-block; }
.ley--a { background: repeating-linear-gradient(90deg, var(--color-alternativa) 0 4px, transparent 4px 7px); }
.ley--o { background: repeating-linear-gradient(90deg, var(--color-opcional) 0 2px, transparent 2px 5px); }
.ley-alt { color: var(--color-alternativa); }
.ley-opc { color: var(--color-opcional); }

.vistas { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); margin-bottom: var(--space-4); align-self: flex-start; }
.vista { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: calc(var(--radius-md) - 2px); font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease; }
.vista.activo { background: var(--color-surface); color: var(--color-text-primary); font-weight: 600; box-shadow: var(--shadow-sm); }
.vista:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 1px; }
.vista-n { font-family: var(--font-mono); font-size: 10.5px; padding: 1px 7px; border-radius: var(--radius-full); background: var(--color-neutral-100); color: var(--color-text-secondary); }
.vista.activo .vista-n { background: var(--color-primary-light); color: var(--color-primary); }
.vista-sub { font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-disabled); }
.vista-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.vista-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; }
.vista-enter-from { opacity: 0; transform: translateX(var(--dx)); }
.vista-leave-to { opacity: 0; transform: translateX(calc(var(--dx) * -1)); }


/* Modal de previsualización */
.overlay--centro { justify-content: center; align-items: stretch; padding: var(--space-6); }
.modal { width: min(1040px, 100%); background: var(--color-background); border-radius: var(--radius-xl); box-shadow: var(--shadow-xl); display: flex; flex-direction: column; overflow: hidden; }
.modal-head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) var(--space-6); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); }
.modal-title { font-size: var(--font-size-xl); font-weight: 600; display: flex; align-items: baseline; gap: var(--space-3); flex-wrap: wrap; }
.modal-sub { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); }
.modal-tools { display: flex; align-items: center; gap: var(--space-3); }
.zoom { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); }
.zoom-btn { padding: 5px 10px; border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn.activo { background: var(--color-surface); color: var(--color-text-primary); box-shadow: var(--shadow-sm); }
.modal-body { flex: 1; overflow: auto; padding: var(--space-6); background-image: radial-gradient(var(--color-neutral-300) 0.8px, transparent 0.8px); background-size: 14px 14px; }
.pdf-scale-outer { margin: 0 auto; position: relative; transition: height 200ms ease, width 200ms ease; }
.pdf-scale-inner { position: absolute; top: 0; left: 0; transform-origin: top left; width: 794px; transition: transform 200ms var(--ease-move); }
.pdf-scale-inner :deep(.pdf-page) { box-shadow: 0 6px 28px rgba(22, 27, 38, 0.18); margin-bottom: 16px; }
.modal-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.modal-leave-active { transition: opacity 140ms ease-out, transform 140ms ease-out; }
.modal-enter-from, .modal-leave-to { opacity: 0; transform: scale(0.97) translateY(8px); }

/* Drawer */
.overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 200; display: flex; justify-content: flex-end; }
.sheet { width: min(1380px, 96vw); height: 100%; background: var(--color-background); box-shadow: -12px 0 40px rgba(15, 23, 42, 0.25); will-change: transform; }
.overlay-enter-active { transition: opacity 300ms ease-out; }
.overlay-leave-active { transition: opacity 200ms ease-in; }
.overlay-enter-from, .overlay-leave-to { opacity: 0; }
.sheet-enter-active { transition: transform 500ms cubic-bezier(0.32, 0.72, 0, 1); }
.sheet-leave-active { transition: transform 300ms cubic-bezier(0.32, 0.72, 0, 1); }
.sheet-enter-from, .sheet-leave-to { transform: translateX(100%); }
.overlay-leave-active .sheet { transition: transform 250ms cubic-bezier(0.32, 0.72, 0, 1); transform: translateX(100%); }

/* Modal ítems mandatorios obligatorios */
.modal-mandatorio {
  background: #fff; border-radius: 14px;
  padding: var(--space-7) var(--space-6);
  max-width: 400px; width: 92%;
  box-shadow: 0 20px 60px rgba(15,23,42,0.22);
  display: flex; flex-direction: column; align-items: center; gap: var(--space-4);
  text-align: center;
}
.modal-mandatorio-icon {
  width: 52px; height: 52px; border-radius: 50%;
  background: #FEF3C7; display: flex; align-items: center; justify-content: center;
  color: #D97706; flex-shrink: 0;
}
.modal-mandatorio-icon svg { width: 26px; height: 26px; }
.modal-mandatorio-titulo { font-size: var(--font-size-xl); font-weight: 700; color: var(--color-text-primary); }
.modal-mandatorio-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); line-height: 1.6; max-width: 320px; }
.modal-mandatorio-lista {
  width: 100%; background: #FFFBEB; border: 1px solid #FCD34D;
  border-radius: var(--radius-md); padding: var(--space-3) var(--space-4);
  display: flex; flex-direction: column; gap: var(--space-2);
}
.modal-mandatorio-lista li {
  display: flex; align-items: center; gap: var(--space-2);
  font-size: var(--font-size-sm); font-weight: 600; color: #92400E;
}
.modal-mandatorio-lista li::before {
  content: ''; width: 7px; height: 7px; border-radius: 50%;
  background: #D97706; flex-shrink: 0;
}

</style>
