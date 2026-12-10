<script setup>
import { ref, computed, watch, onMounted, shallowRef } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { apiListarClientes, apiListarContactos } from '@/api/admin.ts'
import ClientePanel from '@/components/clientes/ClientePanel.vue'
import { UNIDADES_PRESION, UNIDADES_CAUDAL } from '@/domain/unidades.js'
import { PARAMETROS_PROCESO, parametroPorId, unidadCanonica } from '@/data/catalogo/parametros.js'
import WizardFooter from '@/components/wizard/WizardFooter.vue'
import { useAuthStore } from '@/stores/auth'

const { form, proceso, guardarYAvanzarDesdeStep2, prevStep } = useWizard()
const com = form.comercial
const authStore = useAuthStore()
if (authStore.esTecnico) com.incluir = false

// ── Clientes desde backend ──────────────────────────────────
const clientes = ref([])
const cargandoClientes = shallowRef(false)
const errorClientes = shallowRef(false)

onMounted(async () => {
  try {
    cargandoClientes.value = true
    const { data } = await apiListarClientes()
    clientes.value = data ?? []
  } catch {
    errorClientes.value = true
    clientes.value = []
  } finally {
    cargandoClientes.value = false
  }
})

function onClienteChange() {
  form.clienteId = clientes.value.find((c) => c.razonSocial === form.cliente)?.id ?? null
}

// ── Ficha del cliente sin salir de la cotización ────────────
const fichaAbierta = shallowRef(false)
const clienteEnFicha = shallowRef(null)
const contactos = ref([])
const clienteElegido = computed(() => clientes.value.find((c) => c.id === form.clienteId) ?? null)

function abrirFicha(cliente) {
  clienteEnFicha.value = cliente
  fichaAbierta.value = true
}

function alGuardarCliente(cliente, personas) {
  clientes.value = [...clientes.value.filter((c) => c.id !== cliente.id), cliente]
    .sort((a, b) => a.razonSocial.localeCompare(b.razonSocial, 'es'))
  errorClientes.value = false
  form.cliente = cliente.razonSocial
  form.clienteId = cliente.id
  contactos.value = personas
  if (!form.contacto && personas.length) form.contacto = personas[0].nombre
  fichaAbierta.value = false
}

watch(() => form.clienteId, async (id) => {
  contactos.value = []
  if (!id) return
  try {
    const { data } = await apiListarContactos(id)
    if (form.clienteId === id) contactos.value = data
  } catch {
    // Sin sugerencias el contacto se escribe a mano.
  }
}, { immediate: true })

watch(
  () => [form.cliente, form.fecha],
  ([cliente, fecha]) => {
    if (!cliente || form.cotizacionBase) return
    const d = new Date(`${fecha}T12:00:00`)
    const dia = String(d.getDate()).padStart(2, '0')
    const mes = String(d.getMonth() + 1).padStart(2, '0')
    const anio = String(d.getFullYear()).slice(-2)
    form.refInterna = `${cliente.split(' ')[0].replace(/[^\w]/g, '')}${dia}.${mes}${anio}`
  },
  { immediate: true },
)

// ── Avanzar con persistencia ────────────────────────────────
const errorGuardado = shallowRef('')

async function handleNext() {
  if (!form.cliente) {
    errorGuardado.value = 'El campo Cliente es obligatorio.'
    return
  }
  errorGuardado.value = ''
  try {
    await guardarYAvanzarDesdeStep2()
  } catch (e) {
    console.error('Error al guardar encabezado:', e)
    errorGuardado.value = 'No se pudo guardar en el servidor. Revisá la conexión e intentá de nuevo.'
  }
}

const today = new Date().toISOString().slice(0, 10)

const disponibles = computed(() => PARAMETROS_PROCESO.filter((p) => !form.condiciones.some((c) => c.parametroId === p.id)))
const param = (c) => parametroPorId(c.parametroId)

function agregarParametro(id) {
  const p = parametroPorId(id)
  form.condiciones.push({ id: `c-${id}-${Date.now()}`, parametroId: id, valor: p.tipo === 'opcion' ? p.opciones[0] : '', observacion: '' })
}

function quitar(id) {
  const i = form.condiciones.findIndex((c) => c.id === id)
  if (i !== -1) form.condiciones.splice(i, 1)
}

const obsAbierta = ref({})
const formatoAbierto = ref(false)

const formatoResumen = computed(() => {
  const p = UNIDADES_PRESION.find((u) => u.id === form.unidades.presion)?.label
  const q = UNIDADES_CAUDAL.find((u) => u.id === form.unidades.caudal)?.label
  return `${form.ciudad || '—'} · ${p} · ${q}`
})

// Budget apaga la garantía por defecto, pero no pisa lo que el usuario eligió en el cierre.
function setTipoPropuesta(tipo) {
  form.tipoPropuesta = tipo
  if (!form.garantiaManual) form.garantiaIncluida = tipo === 'firme'
}

const pistaPropuesta = computed(() => {
  const garantia = form.garantiaIncluida ? 'con garantía técnica' : 'sin garantía técnica'
  const origen = form.garantiaManual ? ' (según lo elegido en el cierre)' : ''
  return form.tipoPropuesta === 'budget'
    ? `Introducción budget, condición comercial budgetaria, ${garantia}${origen}.`
    : `Introducción estándar, ${garantia}${origen}.`
})
</script>

<template>
  <div class="step-container">
    <div class="step-content">
      <div class="step-head">
        <p class="step-eyebrow">Paso 2 · Destinatario y condiciones</p>
        <h2 class="step-heading">Encabezado y datos de proceso</h2>
        <p class="step-desc">Lo que va en el destinatario y las condiciones de operación. Con caudal y presión cargados, el configurador sugiere la bomba.</p>
      </div>

      <section class="card">
        <h3 class="card-title">Encabezado</h3>
        <div class="form-grid">
          <div class="field field--full">
            <span class="field-label">Tipo de propuesta <span class="field-hint">define la introducción, la garantía y el título comercial</span></span>
            <div class="seg" role="group" aria-label="Tipo de propuesta">
              <button class="seg-btn" :class="{ activo: form.tipoPropuesta === 'firme' }" @click="setTipoPropuesta('firme')" :aria-pressed="form.tipoPropuesta === 'firme'">Oferta firme</button>
              <button class="seg-btn" :class="{ activo: form.tipoPropuesta === 'budget' }" @click="setTipoPropuesta('budget')" :aria-pressed="form.tipoPropuesta === 'budget'">Propuesta budget</button>
            </div>
            <Transition name="pista" mode="out-in">
              <p :key="pistaPropuesta" class="seg-pista">{{ pistaPropuesta }}</p>
            </Transition>
          </div>

          <div v-if="!authStore.esTecnico" class="field field--full">
            <span class="field-label">Documento <span class="field-hint">con comercial, cada ítem lleva precio en el paso siguiente y el PDF suma la oferta comercial</span></span>
            <div class="seg" role="group" aria-label="Alcance del documento">
              <button class="seg-btn" :class="{ activo: !com.incluir }" @click="com.incluir = false" :aria-pressed="!com.incluir">Solo oferta técnica</button>
              <button class="seg-btn" :class="{ activo: com.incluir }" @click="com.incluir = true" :aria-pressed="com.incluir">Técnica y comercial</button>
            </div>
          </div>

          <div class="field">
            <div class="cliente-cab">
              <label class="field-label" for="cliente">
                Cliente <span class="required">*</span>
                <span v-if="cargandoClientes" class="field-hint">cargando…</span>
              </label>
              <span class="cliente-acciones">
                <button v-if="clienteElegido" type="button" class="enlace" @click="abrirFicha(clienteElegido)">Ver ficha</button>
                <button type="button" class="enlace" @click="abrirFicha(null)">+ Nuevo cliente</button>
              </span>
            </div>
            <!-- Selector con API -->
            <template v-if="clientes.length > 0">
              <select id="cliente" v-model="form.cliente" class="field-input" @change="onClienteChange">
                <option value="" disabled>Seleccioná un cliente</option>
                <option v-for="c in clientes" :key="c.id" :value="c.razonSocial">{{ c.razonSocial }}</option>
                <option v-if="form.cliente && !clientes.some((c) => c.razonSocial === form.cliente)" :value="form.cliente">{{ form.cliente }}</option>
              </select>
            </template>
            <!-- Fallback texto libre si la lista viene vacía o hay error -->
            <template v-else>
              <input id="cliente" v-model="form.cliente" type="text" class="field-input" placeholder="Ej.: POSCO" :aria-describedby="errorClientes ? 'cliente-error' : undefined" />
              <span v-if="errorClientes" id="cliente-error" class="field-warn">No se pudo cargar la lista de clientes. Escribí el nombre.</span>
            </template>
          </div>
          <div class="field">
            <label class="field-label" for="contacto">Contacto (Atte.)</label>
            <input id="contacto" v-model="form.contacto" type="text" class="field-input" placeholder="Ing. García" list="contactos-cliente" autocomplete="off" />
            <datalist id="contactos-cliente">
              <option v-for="c in contactos" :key="c.id" :value="c.nombre">{{ c.cargo }}</option>
            </datalist>
          </div>
          <div class="field">
            <label class="field-label" for="proyecto">Proyecto <span class="field-hint">si se carga, la introducción lo menciona</span></label>
            <input id="proyecto" v-model="form.nombreProyecto" type="text" class="field-input" placeholder="Ej.: 50 skids de dosificación" />
          </div>
          <div class="field">
            <label class="field-label" for="ref">Ref. Int. <span class="field-hint">se genera sola</span></label>
            <input id="ref" v-model="form.refInterna" type="text" class="field-input field-input--mono" />
          </div>
          <div class="field field--split">
            <div class="field">
              <label class="field-label" for="rev">Revisión</label>
              <input id="rev" v-model="form.revision" type="text" class="field-input field-input--mono" placeholder="— (rev2, rev3…)" />
            </div>
            <div class="field">
              <label class="field-label" for="pr">PR</label>
              <input id="pr" v-model="form.prNumero" type="text" class="field-input field-input--mono" placeholder="1433" />
            </div>
          </div>
          <div class="field">
            <label class="field-label" for="fecha">Fecha</label>
            <input id="fecha" v-model="form.fecha" type="date" class="field-input" :max="today" />
          </div>
        </div>
      </section>

      <section class="card card--formato">
        <button class="formato-head" @click="formatoAbierto = !formatoAbierto" :aria-expanded="formatoAbierto" aria-controls="formato-body">
          <span class="formato-t">Formato del documento</span>
          <span class="formato-resumen">{{ formatoResumen }}</span>
          <svg class="chev" :class="{ abierto: formatoAbierto }" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <Transition name="slide">
          <div v-if="formatoAbierto" id="formato-body" class="formato-body">
            <div class="field">
              <label class="field-label" for="ciudad">Ciudad de emisión</label>
              <input id="ciudad" v-model="form.ciudad" type="text" class="field-input" />
            </div>
            <div class="field">
              <span class="field-label">Unidades en el documento <span class="field-hint">se guardan en l/h y bar; acá elegís cómo se imprimen</span></span>
              <div class="unidades">
                <div class="seg" role="group" aria-label="Unidad de presión">
                  <span class="seg-label">Presión</span>
                  <button v-for="u in UNIDADES_PRESION" :key="u.id" class="seg-btn" :class="{ activo: form.unidades.presion === u.id }" @click="form.unidades.presion = u.id" :aria-pressed="form.unidades.presion === u.id">{{ u.label }}</button>
                </div>
                <div class="seg" role="group" aria-label="Unidad de caudal">
                  <span class="seg-label">Caudal</span>
                  <button v-for="u in UNIDADES_CAUDAL" :key="u.id" class="seg-btn" :class="{ activo: form.unidades.caudal === u.id }" @click="form.unidades.caudal = u.id" :aria-pressed="form.unidades.caudal === u.id">{{ u.label }}</button>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </section>

      <Transition name="slide">
        <section v-if="com.incluir" class="card card--comercial">
          <div class="card-head">
            <div>
              <h3 class="card-title">Condiciones comerciales</h3>
              <p class="card-sub">Solo valores. Los textos de IVA, orden de compra y tipo de cambio salen de parametrías.</p>
            </div>
          </div>
          <div class="form-grid form-grid--3">
            <div class="field"><label class="field-label" for="moneda">Moneda</label><select id="moneda" v-model="com.moneda" class="field-input"><option>USD</option><option>ARS</option><option>EUR</option></select></div>
            <div class="field"><label class="field-label" for="iva">IVA %</label><input id="iva" v-model.number="com.ivaPct" type="number" step="0.5" min="0" class="field-input field-input--mono" /></div>
            <div class="field"><label class="field-label" for="validez">Validez (días)</label><input id="validez" v-model.number="com.validezDias" type="number" min="1" class="field-input field-input--mono" /></div>
            <div class="field"><label class="field-label" for="pago">Forma de pago</label><input id="pago" v-model="com.formaPago" type="text" class="field-input" /></div>
            <div class="field"><label class="field-label" for="plazo">Plazo de entrega</label><input id="plazo" v-model="com.plazoEntrega" type="text" class="field-input" /></div>
            <div class="field"><label class="field-label" for="lugar">Lugar de entrega</label><input id="lugar" v-model="com.lugarEntrega" type="text" class="field-input" /></div>
          </div>
        </section>
      </Transition>

      <section class="card">
        <div class="card-head">
          <div>
            <h3 class="card-title card-title--plain">Condiciones de operación</h3>
            <p class="card-sub">Elegí parámetros del catálogo y cargá el valor. Si no hay, la sección no se imprime.</p>
          </div>
          <span v-if="proceso" class="proceso-ok">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8l3.5 3.5L13 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Datos suficientes para sugerir bomba
          </span>
        </div>

        <TransitionGroup v-if="form.condiciones.length" tag="ul" name="filas" class="cond-list">
          <li v-for="c in form.condiciones" :key="c.id" class="cond">
            <span class="cond-nombre">{{ param(c).nombre }}</span>
            <div class="cond-valor">
              <select v-if="param(c).tipo === 'opcion'" v-model="c.valor" class="in">
                <option v-for="o in param(c).opciones" :key="o" :value="o">{{ o }}</option>
              </select>
              <input v-else-if="param(c).tipo === 'numero'" v-model.number="c.valor" type="number" step="any" class="in in--n" :aria-label="param(c).nombre" />
              <input v-else v-model="c.valor" type="text" class="in" :placeholder="param(c).placeholder" :aria-label="param(c).nombre" />
              <span v-if="param(c).tipo === 'numero'" class="unidad">{{ unidadCanonica(param(c)) }}</span>
            </div>
            <button class="obs-btn" :class="{ activo: c.observacion }" @click="obsAbierta[c.id] = !obsAbierta[c.id]">observación</button>
            <button class="del" @click="quitar(c.id)" aria-label="Quitar parámetro"><svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
            <Transition name="slide">
              <input v-if="obsAbierta[c.id]" v-model="c.observacion" type="text" class="in in--obs" placeholder="Aclaración breve que se imprime entre paréntesis" />
            </Transition>
          </li>
        </TransitionGroup>
        <p v-else class="vacio">Sin condiciones cargadas.</p>

        <div class="chips">
          <button v-for="p in disponibles" :key="p.id" class="chip" @click="agregarParametro(p.id)">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            {{ p.nombre }}
          </button>
        </div>
      </section>
    </div>

    <p v-if="errorGuardado" class="step-error" role="alert">{{ errorGuardado }}</p>
    <WizardFooter @prev="prevStep" @next="handleNext" :nextDisabled="form.guardandoEnBackend" :nextLabel="form.guardandoEnBackend ? 'Guardando…' : 'Siguiente'" />
    <ClientePanel
      :abierto="fichaAbierta" :cliente="clienteEnFicha" :puede-dar-de-baja="false"
      @cerrar="fichaAbierta = false" @guardado="alGuardarCliente"
    />
  </div>
</template>

<style scoped>
.step-content { max-width: 880px; }
.cliente-cab { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-3); }
.cliente-acciones { display: flex; gap: var(--space-3); }
.enlace { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; transition: color 200ms ease; }
.enlace:hover { color: var(--color-accent); }

.card { padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); }
.card-title { font-size: var(--font-size-lg); font-weight: 600; }
.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-4); }
.card-sub { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 2px; }
.proceso-ok { display: inline-flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); font-weight: 700; color: var(--color-success); background: var(--color-success-light); padding: 5px 10px; border-radius: var(--radius-full); white-space: nowrap; }
.proceso-ok svg { width: 12px; height: 12px; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
.form-grid--3 { grid-template-columns: 1fr 1fr 1fr; }
.card--comercial { border-left: 3px solid var(--color-accent); }
.field { display: flex; flex-direction: column; gap: var(--space-2); }
.field--full { grid-column: 1 / -1; }
.field--split { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }
.field-label { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
.required { color: var(--color-primary); }
.field-hint { font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-disabled); }
.field-input { padding: 10px 14px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-base); color: var(--color-text-primary); background: var(--color-surface); outline: none; transition: border-color 150ms ease, box-shadow 150ms ease; -webkit-appearance: none; }
.field-input::placeholder { color: var(--color-neutral-400); }
.field-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.field-input--mono { font-family: var(--font-mono); font-size: var(--font-size-sm); letter-spacing: 0.02em; }

.unidades { display: flex; gap: var(--space-4); flex-wrap: wrap; }
.seg { display: inline-flex; align-items: center; gap: 2px; background: var(--color-neutral-100); padding: 3px; border-radius: var(--radius-md); align-self: flex-start; }
.seg-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); padding: 0 10px 0 8px; }
.seg-btn { padding: 6px 14px; border-radius: calc(var(--radius-md) - 2px); font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease; }
.seg-btn.activo { background: var(--color-surface); color: var(--color-text-primary); font-weight: 600; box-shadow: var(--shadow-sm); }

.cond-list { display: flex; flex-direction: column; gap: 6px; position: relative; }
.cond { display: grid; grid-template-columns: 200px 1fr auto auto; gap: 10px; align-items: center; padding: 6px 8px; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); background: var(--color-neutral-50); }
.cond-nombre { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); }
.cond-valor { display: flex; align-items: center; gap: 8px; }
.in { padding: 7px 10px; border: 1.5px solid var(--color-neutral-300); border-radius: var(--radius-md); font-size: var(--font-size-sm); color: var(--color-text-primary); background: var(--color-surface); outline: none; transition: border-color 150ms ease, box-shadow 150ms ease; flex: 1; min-width: 0; }
.in:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.in--n { max-width: 160px; font-variant-numeric: tabular-nums; }
.in--obs { grid-column: 1 / -1; font-size: var(--font-size-xs); }
.unidad { font-size: var(--font-size-xs); color: var(--color-text-disabled); font-weight: 600; white-space: nowrap; }
.obs-btn { font-size: var(--font-size-xs); color: var(--color-text-secondary); text-decoration: underline; white-space: nowrap; transition: color 150ms ease; }
.obs-btn.activo { color: var(--color-primary); font-weight: 700; }
.del { width: 26px; height: 26px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); transition: background 150ms ease, color 150ms ease; }
.del svg { width: 12px; height: 12px; }
.del:hover { background: #FEE2E2; color: var(--color-error); }
.vacio { font-size: var(--font-size-sm); color: var(--color-text-disabled); }
.filas-move, .filas-enter-active { transition: transform 250ms cubic-bezier(0.25, 1, 0.5, 1), opacity 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.filas-leave-active { transition: opacity 120ms ease-out; position: absolute; left: 0; right: 0; }
.filas-enter-from { opacity: 0; transform: translateY(6px); }
.filas-leave-to { opacity: 0; }

.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: var(--radius-full); font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); background: var(--color-surface); border: 1.5px dashed var(--color-neutral-300); transition: background 150ms ease, color 150ms ease, border-color 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); }
.chip svg { width: 11px; height: 11px; color: var(--color-primary); }
.chip:hover { background: var(--color-primary-light); border-color: var(--color-primary); color: var(--color-primary); }
.chip:active { transform: scale(0.97); }


.seg-pista { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.field-warn { font-size: var(--font-size-xs); color: var(--color-warning); font-weight: 500; }
.step-error { font-size: var(--font-size-sm); color: var(--color-error); font-weight: 500; padding: 0 var(--space-5); }
.pista-enter-active { transition: opacity 180ms var(--ease-enter), transform 180ms var(--ease-enter); }
.pista-leave-active { transition: opacity 100ms ease-out; }
.pista-enter-from { opacity: 0; transform: translateY(-3px); }
.pista-leave-to { opacity: 0; }

.card--formato { padding: 0; gap: 0; }
.formato-head { display: flex; align-items: center; gap: var(--space-3); width: 100%; padding: var(--space-4) var(--space-5); text-align: left; border-radius: var(--radius-lg); transition: background 150ms ease; }
.formato-head:hover { background: var(--color-neutral-50); }
.formato-head:focus-visible { outline: 2px solid var(--color-accent); outline-offset: -2px; }
.formato-t { font-size: var(--font-size-md); font-weight: 600; }
.formato-resumen { margin-left: auto; font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.chev { width: 16px; height: 16px; color: var(--color-neutral-400); transition: transform 200ms var(--ease-move); }
.chev.abierto { transform: rotate(90deg); }
.formato-body { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); padding: var(--space-4) var(--space-5) var(--space-5); border-top: 1px solid var(--color-neutral-100); }

.slide-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.slide-leave-active { transition: opacity 120ms ease-out; }
.slide-enter-from { opacity: 0; transform: translateY(-4px); }
.slide-leave-to { opacity: 0; }

</style>
