<script setup>
import { computed } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { COTIZACIONES } from '@/data/cotizaciones.js'
import { resolverCondiciones, fechaLarga } from '@/domain/cotizacion.js'
import { UNIDADES_PRESION, UNIDADES_CAUDAL, moneda } from '@/domain/unidades.js'
import { badgesItem } from '@/domain/resolver.js'

const { form, step, maxStep, itemsResueltos, goToStep } = useWizard()

const ORIGEN = { nueva: 'Desde cero', basada: 'Basada en otra', revision: 'Nueva revisión' }

const refBase = computed(() => COTIZACIONES.find((c) => c.id === form.cotizacionBase)?.ref ?? '')
const condiciones = computed(() => resolverCondiciones(form))
const unidades = computed(() => {
  const p = UNIDADES_PRESION.find((u) => u.id === form.unidades.presion)?.label
  const q = UNIDADES_CAUDAL.find((u) => u.id === form.unidades.caudal)?.label
  return `${p} · ${q}`
})
const desvios = computed(() => form.notas.filter((n) => n.tipo === 'desvio').length)

const com = computed(() => form.comercial)
const esOpcional = (id) => ['alternativa', 'opcional'].includes(form.items.find((i) => i.id === id)?.relacion?.tipo)
const total = computed(() =>
  itemsResueltos.value.reduce((acc, it) => {
    const p = com.value.precios[it.id]
    return esOpcional(it.id) || p == null ? acc : acc + p * (it.cantidad || 1)
  }, 0),
)
const sinPrecio = computed(() => itemsResueltos.value.filter((it) => com.value.precios[it.id] == null).length)

const o = (v) => (v === '' || v == null ? '' : String(v))

const secciones = computed(() => [
  {
    n: 1,
    titulo: 'Origen',
    filas: [
      ['Punto de partida', ORIGEN[form.origen] ?? ''],
      ['Cotización base', refBase.value],
    ],
  },
  {
    n: 2,
    titulo: 'Encabezado y proceso',
    filas: [
      ['Propuesta', form.tipoPropuesta === 'budget' ? 'Budget' : 'Oferta firme'],
      ['Documento', com.value.incluir ? 'Técnica y comercial' : 'Solo técnica'],
      ['Cliente', o(form.cliente)],
      ['Cliente final', o(form.clienteFinal)],
      ['Contacto', o(form.contacto)],
      ['Proyecto', o(form.nombreProyecto)],
      ['Ref. Int.', [form.refInterna, form.revision].filter(Boolean).join(' '), 'mono'],
      ['PR', o(form.prNumero), 'mono'],
      ['Fecha', form.fecha ? fechaLarga(form.fecha) : ''],
      ['Unidades', unidades.value, 'mono'],
    ],
    subs: [
      com.value.incluir && {
        titulo: 'Condiciones comerciales',
        filas: [
          ['Moneda', com.value.moneda, 'mono'],
          ['IVA', com.value.ivaPct != null ? `${com.value.ivaPct} %` : '', 'mono'],
          ['Pago', o(com.value.formaPago)],
          ['Entrega', o(com.value.plazoEntrega)],
          ['Lugar', o(com.value.lugarEntrega)],
          ['Validez', com.value.validezDias ? `${com.value.validezDias} días` : ''],
        ],
      },
      { titulo: 'Datos de proceso', filas: condiciones.value.map((c) => [c.parametro, c.valor, 'mono']), vacio: 'Sin condiciones de operación' },
    ].filter(Boolean),
  },
  {
    n: 3,
    titulo: 'Ítems',
    items: itemsResueltos.value,
    filas: [
      ['Total', total.value ? moneda(total.value, com.value.moneda) : '', 'mono'],
      ['Sin precio', sinPrecio.value ? `${sinPrecio.value} a cotizar` : ''],
      ['Notas', form.notasEnabled && form.notas.length ? `${form.notas.length}${desvios.value ? ` · ${desvios.value} desvíos` : ''}` : form.notasEnabled ? '' : 'No se imprimen'],
      ['Garantía', form.garantiaIncluida ? 'Incluida' : 'Sin garantía'],
    ].filter(Boolean),
  },
  {
    n: 4,
    titulo: 'Documento',
    filas: [
      ['Oferta técnica', 'Se genera'],
      ['Oferta comercial', com.value.incluir ? 'Se genera' : 'No lleva'],
    ],
  },
])

function estado(n) {
  if (n === step.value) return 'actual'
  return n <= maxStep.value ? 'listo' : 'pendiente'
}

function filasVisibles(filas, n) {
  const est = estado(n)
  if (est === 'pendiente') return []
  return est === 'actual' ? filas : filas.filter(([, v]) => v)
}

function bombaDe(it) {
  return badgesItem(form.items.find((i) => i.id === it.id) ?? {}).find((b) => b.tipo === 'bomba')?.texto ?? ''
}

function precioDe(it) {
  const p = com.value.precios[it.id]
  return p == null ? 'a cotizar' : moneda(p, com.value.moneda)
}
</script>

<template>
  <aside class="rail" aria-label="Resumen de lo cargado">
    <header class="rail-head">
      <p class="eyebrow">Expediente</p>
      <p class="rail-ref">{{ form.refInterna || 'Sin referencia' }}<span v-if="form.revision" class="rail-rev">{{ form.revision }}</span></p>
      <p class="rail-cliente">{{ form.cliente || 'Cliente a definir' }}<template v-if="form.clienteFinal"> · {{ form.clienteFinal }}</template></p>
    </header>

    <ol class="rail-steps">
      <li v-for="sec in secciones" :key="sec.n" class="sec" :class="`sec--${estado(sec.n)}`">
        <button class="sec-head" :disabled="estado(sec.n) === 'pendiente'" @click="goToStep(sec.n)" :aria-current="estado(sec.n) === 'actual' ? 'step' : undefined">
          <span class="sec-dot" aria-hidden="true">
            <svg v-if="estado(sec.n) === 'listo'" viewBox="0 0 12 12" fill="none"><path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span v-else>{{ sec.n }}</span>
          </span>
          <span class="sec-titulo">{{ sec.titulo }}</span>
          <span class="sec-estado">{{ estado(sec.n) === 'actual' ? 'en curso' : estado(sec.n) === 'listo' ? 'editar' : 'pendiente' }}</span>
        </button>

        <div v-if="estado(sec.n) !== 'pendiente'" class="sec-body">
          <ul v-if="sec.items" class="rail-items">
            <li v-for="it in sec.items" :key="it.id" class="rail-item">
              <span class="rail-item-etq" :class="`rail-item-etq--${form.items.find((i) => i.id === it.id)?.relacion?.tipo ?? 'principal'}`">{{ it.etiqueta }}</span>
              <span class="rail-item-tit">{{ it.titulo }}</span>
              <span class="rail-item-meta">
                <span>{{ bombaDe(it) }}</span>
                <span class="rail-item-precio" :class="{ vacio: com.precios[it.id] == null }">{{ precioDe(it) }}</span>
              </span>
            </li>
            <li v-if="!sec.items.length" class="rail-vacio">{{ estado(sec.n) === 'actual' ? 'Todavía sin ítems' : 'Sin ítems' }}</li>
          </ul>

          <dl v-if="filasVisibles(sec.filas, sec.n).length" class="rail-rows">
            <div v-for="[k, v, mono] in filasVisibles(sec.filas, sec.n)" :key="k" class="rail-row" :class="{ 'rail-row--vacia': !v }">
              <dt>{{ k }}</dt>
              <dd :class="{ mono }">{{ v || '—' }}</dd>
            </div>
          </dl>

          <template v-for="sub in sec.subs ?? []" :key="sub.titulo">
            <template v-if="estado(sec.n) === 'actual' || filasVisibles(sub.filas, sec.n).length">
              <p class="rail-sub">{{ sub.titulo }}</p>
              <dl v-if="filasVisibles(sub.filas, sec.n).length" class="rail-rows">
                <div v-for="[k, v, mono] in filasVisibles(sub.filas, sec.n)" :key="k" class="rail-row" :class="{ 'rail-row--vacia': !v }">
                  <dt>{{ k }}</dt>
                  <dd :class="{ mono }">{{ v || '—' }}</dd>
                </div>
              </dl>
              <p v-else class="rail-vacio">{{ sub.vacio ?? 'Sin datos' }}</p>
            </template>
          </template>
        </div>
      </li>
    </ol>
  </aside>
</template>

<style scoped>
.rail {
  width: var(--rail-width); flex-shrink: 0;
  position: sticky; top: var(--header-height); height: calc(100vh - var(--header-height));
  overflow-y: auto; overscroll-behavior: contain;
  background: var(--color-surface); border-right: 1px solid var(--color-neutral-200);
  display: flex; flex-direction: column;
}
.rail::-webkit-scrollbar { width: 6px; }
.rail::-webkit-scrollbar-thumb { background: var(--color-neutral-300); border-radius: 3px; }

.rail-head { padding: var(--space-5) var(--space-5) var(--space-4); border-bottom: 1px dashed var(--color-neutral-300); background: var(--color-surface-2); }
.rail-ref { font-family: var(--font-display); font-size: 19px; font-weight: 600; letter-spacing: -0.02em; margin-top: 6px; line-height: 1.1; color: var(--color-text-primary); word-break: break-all; }
.rail-rev { font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: var(--color-accent); margin-left: 8px; vertical-align: 3px; letter-spacing: 0.04em; }
.rail-cliente { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 4px; }

.rail-steps { padding: var(--space-3) 0 var(--space-8); position: relative; }
.sec { position: relative; padding: 0 var(--space-5); }
.sec::before { content: ''; position: absolute; left: calc(var(--space-5) + 10px); top: 30px; bottom: -6px; width: 1px; background: var(--color-neutral-200); }
.sec:last-child::before { display: none; }

.sec-head { display: grid; grid-template-columns: 22px 1fr auto; align-items: center; gap: 10px; width: 100%; padding: 10px 0; text-align: left; border-radius: var(--radius-md); transition: color 150ms ease; }
.sec-head:disabled { cursor: default; }
.sec-dot { width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; border: 1px solid var(--color-neutral-300); background: var(--color-surface); color: var(--color-text-disabled); position: relative; z-index: 1; transition: background 200ms ease, border-color 200ms ease, color 200ms ease, box-shadow 200ms ease; }
.sec-dot svg { width: 11px; height: 11px; }
.sec-titulo { font-family: var(--font-display); font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-disabled); transition: color 150ms ease; }
.sec-estado { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); }

.sec--actual .sec-dot { background: var(--color-accent); border-color: var(--color-accent); color: #fff; box-shadow: 0 0 0 4px var(--color-accent-light); }
.sec--actual .sec-titulo { color: var(--color-text-primary); }
.sec--actual .sec-estado { color: var(--color-accent); }
.sec--listo .sec-dot { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
.sec--listo .sec-titulo { color: var(--color-text-primary); }
.sec--listo .sec-head:hover .sec-titulo, .sec--listo .sec-head:hover .sec-estado { color: var(--color-accent); }

.sec-body { padding: 0 0 var(--space-4) 32px; display: flex; flex-direction: column; gap: 6px; }

.rail-rows { display: flex; flex-direction: column; gap: 3px; }
.rail-row { display: grid; grid-template-columns: 92px 1fr; gap: 8px; font-size: 12px; line-height: 1.4; align-items: baseline; }
.rail-row dt { color: var(--color-text-disabled); }
.rail-row dd { color: var(--color-text-primary); font-weight: 500; min-width: 0; overflow-wrap: anywhere; }
.rail-row dd.mono { font-family: var(--font-mono); font-size: 11.5px; font-weight: 500; }
.rail-row--vacia dd { color: var(--color-neutral-300); font-weight: 400; }

.rail-sub { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-text-secondary); margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--color-neutral-200); }
.rail-vacio { font-size: 12px; color: var(--color-text-disabled); font-style: italic; }

.rail-items { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
.rail-item { display: grid; grid-template-columns: auto 1fr; column-gap: 8px; row-gap: 2px; font-size: 12px; padding: 6px 8px; background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); }
.rail-item-etq { font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; color: var(--color-accent); white-space: nowrap; padding-top: 1px; }
.rail-item-etq--alternativa { color: var(--color-alternativa); }
.rail-item-etq--opcional { color: var(--color-opcional); }
.rail-item-tit { color: var(--color-text-primary); font-weight: 500; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rail-item-meta { grid-column: 2; display: flex; justify-content: space-between; gap: 8px; font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-secondary); }
.rail-item-precio { font-weight: 600; color: var(--color-text-primary); white-space: nowrap; }
.rail-item-precio.vacio { font-weight: 400; color: var(--color-text-disabled); font-style: italic; font-family: var(--font-family); }

@media (max-width: 1100px) {
  .rail { width: 100%; position: static; height: auto; border-right: none; border-bottom: 1px solid var(--color-neutral-200); }
}
</style>
