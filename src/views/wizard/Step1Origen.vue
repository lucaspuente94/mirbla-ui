<script setup>
import { shallowRef, ref, onMounted, computed } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { apiListarCotizaciones, apiGetCotizacion } from '@/api/cotizaciones.ts'
import { formatFecha } from '@/domain/unidades.js'
import WizardFooter from '@/components/wizard/WizardFooter.vue'

const { form, nextStep, cargarEnForm } = useWizard()

const error = shallowRef('')
const cargandoLista = shallowRef(false)
const cotizaciones = ref([])

const opciones = [
  { key: 'nueva', titulo: 'Desde cero', desc: 'Encabezado vacío, catálogo completo. Para un pedido nuevo.', icon: 'doc-new' },
  { key: 'basada', titulo: 'Basada en otra', desc: 'Copia ítems, condiciones y notas de una oferta anterior. Cambiás lo que haga falta.', icon: 'copy' },
  { key: 'revision', titulo: 'Nueva revisión', desc: 'Misma referencia, rev2, rev3… Fecha de hoy y todo lo demás igual.', icon: 'refresh' },
]

onMounted(async () => {
  try {
    cargandoLista.value = true
    const { data } = await apiListarCotizaciones({ size: 50 })
    cotizaciones.value = data.content ?? []
  } catch {
    // Si el backend no está disponible la lista queda vacía; el usuario sigue con nueva cotización
    cotizaciones.value = []
  } finally {
    cargandoLista.value = false
  }
})

function select(key) {
  form.origen = key
  if (key !== 'basada' && key !== 'revision') {
    form.cotizacionBase = null
    form.basadaEnId = null
    form.revisionDeId = null
  }
  error.value = ''
}

function seleccionarBase(cot) {
  form.cotizacionBase = cot.id
  if (form.origen === 'basada') form.basadaEnId = cot.id
  if (form.origen === 'revision') form.revisionDeId = cot.id
  error.value = ''
}

async function handleNext() {
  if (!form.origen) {
    error.value = 'Elegí cómo querés empezar.'
    return
  }
  if ((form.origen === 'basada' || form.origen === 'revision') && !form.cotizacionBase) {
    error.value = 'Elegí la cotización de base.'
    return
  }

  if (form.cotizacionBase) {
    try {
      const { data } = await apiGetCotizacion(form.cotizacionBase)
      const { origen, cotizacionBase, basadaEnId, revisionDeId } = form
      cargarEnForm({
        cliente: data.cliente?.razonSocial ?? '',
        clienteId: data.cliente?.id ?? null,
        clienteFinal: data.clienteFinal?.razonSocial ?? '',
        clienteFinalId: data.clienteFinal?.id ?? null,
        refInterna: data.referenciaInterna ?? '',
        prNumero: data.prNumero ?? '1433',
        revision: data.revision > 1 ? `rev${data.revision}` : '',
        nombreProyecto: data.proyecto ?? '',
        contacto: data.contacto ?? '',
        ciudad: data.ciudad ?? 'Haedo',
        fecha: new Date().toISOString().slice(0, 10),
        unidades: { presion: data.unidadPresion ?? 'bar', caudal: data.unidadCaudal ?? 'lh' },
        tipoPropuesta: data.tipoPropuesta ?? 'firme',
        condiciones: data.condiciones ?? [],
        garantiaIncluida: data.garantiaIncluida ?? true,
        garantiaManual: false,
        notas: [],
        items: [],
      })
      form.origen = origen
      form.cotizacionBase = cotizacionBase
      form.basadaEnId = basadaEnId
      form.revisionDeId = revisionDeId
      form.cotizacionId = null  // nueva cotización, el backend la crea en step2
      if (origen === 'revision') {
        const actual = Number((form.revision || 'rev1').replace('rev', '')) || 1
        form.revision = `rev${actual + 1}`
        form.fecha = new Date().toISOString().slice(0, 10)
      }
    } catch {
      // Si falla la carga del detalle, avanzar igual con encabezado vacío
    }
  }

  nextStep()
}

const listaBuscador = shallowRef('')
const cotizacionesFiltradas = computed(() => {
  const q = listaBuscador.value.toLowerCase().trim()
  if (!q) return cotizaciones.value
  return cotizaciones.value.filter(
    (c) =>
      c.referenciaInterna?.toLowerCase().includes(q) ||
      c.cliente?.toLowerCase().includes(q) ||
      c.nombreProyecto?.toLowerCase().includes(q) ||
      c.proyecto?.toLowerCase().includes(q),
  )
})
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <div class="step-head">
        <p class="step-eyebrow">Paso 1 · Punto de partida</p>
        <h2 class="step-heading">¿Cómo querés empezar?</h2>
        <p class="step-desc">Todo lo que elijas acá y en los próximos pasos queda anotado en el expediente de la izquierda. Podés volver a cualquier paso desde ahí.</p>
      </div>

      <div class="options-grid" role="radiogroup" aria-label="Origen de la cotización">
        <button
          v-for="(opcion, i) in opciones"
          :key="opcion.key"
          class="option-card"
          :class="{ 'option-card--selected': form.origen === opcion.key }"
          :style="{ '--i': i }"
          role="radio"
          :aria-checked="form.origen === opcion.key"
          @click="select(opcion.key)"
        >
          <span class="option-n">0{{ i + 1 }}</span>
          <div class="option-icon" aria-hidden="true">
            <svg v-if="opcion.icon === 'doc-new'" viewBox="0 0 40 40" fill="none">
              <rect x="7" y="5" width="22" height="28" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
              <path d="M13 14h10M13 20h10M13 26h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="30" cy="30" r="7.5" fill="var(--color-accent)"/>
              <path d="M26.5 30h7M30 26.5v7" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <svg v-if="opcion.icon === 'copy'" viewBox="0 0 40 40" fill="none">
              <rect x="5" y="9" width="21" height="26" rx="1.5" stroke="currentColor" stroke-width="1.8"/>
              <rect x="13" y="4" width="21" height="26" rx="1.5" fill="var(--color-surface)" stroke="currentColor" stroke-width="1.8"/>
              <path d="M19 13h9M19 18h9M19 23h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <svg v-if="opcion.icon === 'refresh'" viewBox="0 0 40 40" fill="none">
              <path d="M33 20a13 13 0 01-22.3 9.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M7 20A13 13 0 0129.3 10.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <path d="M29 6l4 5-6 1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M11 34l-4-5 6-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="option-info">
            <span class="option-titulo">{{ opcion.titulo }}</span>
            <span class="option-desc">{{ opcion.desc }}</span>
          </div>
          <span class="option-check" aria-hidden="true">
            <svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.5"/><path class="tick" d="M6 10l3 3 5-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
      </div>

      <Transition name="slide">
        <div v-if="form.origen === 'basada' || form.origen === 'revision'" class="cot-base-list card">
          <p class="cot-base-title">{{ form.origen === 'revision' ? 'Cotización a revisar' : 'Cotización de base' }}</p>
          <input
            v-model="listaBuscador"
            type="search"
            class="cot-buscador"
            placeholder="Buscar por referencia, cliente o proyecto…"
            aria-label="Filtrar cotizaciones"
          />
          <div v-if="cargandoLista" class="cot-cargando" aria-live="polite">Cargando cotizaciones…</div>
          <div v-else-if="cotizacionesFiltradas.length === 0" class="cot-vacio">Sin resultados.</div>
          <div v-else class="cot-base-items">
            <button
              v-for="cot in cotizacionesFiltradas"
              :key="cot.id"
              class="cot-base-item"
              :class="{ 'cot-base-item--selected': form.cotizacionBase === cot.id }"
              @click="seleccionarBase(cot)"
              :aria-pressed="form.cotizacionBase === cot.id"
            >
              <span class="cot-ref">{{ cot.referenciaInterna }}</span>
              <span class="cot-cliente">{{ cot.cliente }}</span>
              <span class="cot-proj">{{ cot.nombreProyecto ?? cot.proyecto ?? '—' }}</span>
              <span class="cot-fecha">{{ formatFecha(cot.fecha) }}</span>
            </button>
          </div>
        </div>
      </Transition>

      <p v-if="error" class="step-error" role="alert">{{ error }}</p>
    </div>

    <WizardFooter :prev="false" @next="handleNext" />
  </div>
</template>

<style scoped>
.step-content { max-width: 820px; }

.options-grid { display: flex; flex-direction: column; gap: var(--space-3); }

.option-card {
  display: grid; grid-template-columns: 36px 44px 1fr 22px; align-items: center; gap: var(--space-4);
  padding: var(--space-5) var(--space-6) var(--space-5) var(--space-5);
  background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg);
  text-align: left; box-shadow: var(--shadow-sm);
  transition: border-color 150ms ease, box-shadow 200ms ease, transform 150ms var(--ease-enter), background 150ms ease;
  animation: in 320ms var(--ease-enter) both; animation-delay: calc(var(--i) * 45ms);
}
@keyframes in { from { opacity: 0; transform: translateY(8px); } }
@media (hover: hover) and (pointer: fine) {
  .option-card:hover { border-color: var(--color-neutral-400); box-shadow: var(--shadow-md); transform: translateY(-1px); }
}
.option-card:active { transform: scale(0.99); }
.option-card--selected, .option-card--selected:hover { border-color: var(--color-primary); background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-primary), var(--shadow-md); }

.option-n { font-family: var(--font-mono); font-size: 11px; font-weight: 600; letter-spacing: 0.08em; color: var(--color-text-disabled); transition: color 150ms ease; }
.option-card--selected .option-n { color: var(--color-accent); }

.option-icon { width: 44px; height: 44px; color: var(--color-neutral-400); transition: color 150ms ease; }
.option-card--selected .option-icon { color: var(--color-primary); }
.option-icon svg { width: 100%; height: 100%; }

.option-info { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.option-titulo { font-family: var(--font-display); font-size: var(--font-size-xl); font-weight: 600; color: var(--color-text-primary); letter-spacing: -0.01em; }
.option-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); line-height: 1.5; }

.option-check { width: 22px; height: 22px; color: var(--color-neutral-300); transition: color 150ms ease; }
.option-check svg { width: 100%; height: 100%; }
.option-check .tick { opacity: 0; transform: scale(0.6); transform-origin: center; transition: opacity 150ms ease, transform 200ms var(--ease-enter); }
.option-card--selected .option-check { color: var(--color-primary); }
.option-card--selected .option-check .tick { opacity: 1; transform: none; }

.cot-base-list { padding: var(--space-4) var(--space-5) var(--space-5); background: var(--color-surface-2); }
.cot-base-title { font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-text-secondary); margin-bottom: var(--space-3); }
.cot-buscador { width: 100%; padding: 9px 12px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-sm); outline: none; margin-bottom: var(--space-3); transition: border-color 150ms ease, box-shadow 150ms ease; }
.cot-buscador:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.cot-cargando { font-size: var(--font-size-sm); color: var(--color-text-secondary); padding: var(--space-3) 0; }
.cot-vacio { font-size: var(--font-size-sm); color: var(--color-text-disabled); padding: var(--space-3) 0; }
.cot-base-items { display: flex; flex-direction: column; gap: 6px; }
.cot-base-item {
  display: grid; grid-template-columns: 170px 150px 1fr auto; align-items: center; gap: var(--space-4);
  padding: 10px 14px; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md);
  text-align: left; transition: border-color 150ms ease, background 150ms ease, transform 120ms var(--ease-enter);
}
.cot-base-item:hover { border-color: var(--color-neutral-400); }
.cot-base-item:active { transform: scale(0.995); }
.cot-base-item--selected, .cot-base-item--selected:hover { border-color: var(--color-primary); box-shadow: 0 0 0 1px var(--color-primary); }
.cot-ref { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 600; color: var(--color-accent); }
.cot-cliente { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); }
.cot-proj { font-size: var(--font-size-sm); color: var(--color-text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cot-fecha { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-disabled); }

.step-error { font-size: var(--font-size-sm); color: var(--color-error); font-weight: 500; }

.slide-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.slide-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; }
.slide-enter-from, .slide-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 900px) {
  .cot-base-item { grid-template-columns: 1fr 1fr; }
  .cot-proj { grid-column: 1 / -1; }
}
</style>
