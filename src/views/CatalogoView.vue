<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import CatalogoArbol from '@/components/items/CatalogoArbol.vue'
import FlowBlock from '@/components/pdf/FlowBlock.vue'
import { EJES, PLANTILLAS, TIPOS_ITEM, FAMILIAS_BOMBA, plantillaPorId, tipoPorId, familiaBomba, modeloBomba, bloquePorId, arbolCatalogo } from '@/data/catalogo/index.js'
import { nuevoItem, resolverItem } from '@/domain/resolver.js'
import { construirFlujoItem } from '@/domain/flujo.js'
import { CATALOGO_SVG, SVG_PLACEHOLDER } from '@/data/catalogoImagenes.js'
import { caudal, presion } from '@/domain/unidades.js'

const UNIDADES = { presion: 'bar', caudal: 'lh' }

const hoja = ref(null)
const nodoId = ref(null)
const previsualizar = ref(false)

const item = computed(() => (hoja.value ? nuevoItem(hoja.value) : null))
const plantilla = computed(() => (item.value ? plantillaPorId(item.value.plantillaId) : null))
const tipo = computed(() => (plantilla.value ? tipoPorId(plantilla.value.tipoId) : null))
const familia = computed(() => (item.value?.bomba ? familiaBomba(item.value.bomba.familiaId) : null))
const modelo = computed(() => (item.value?.bomba ? modeloBomba(item.value.bomba.familiaId, item.value.bomba.modeloId) : null))
const resuelto = computed(() => (item.value ? resolverItem(item.value, { unidades: UNIDADES, etiqueta: 'ITEM' }) : null))
const flujo = computed(() => (resuelto.value ? construirFlujoItem(resuelto.value, { unidades: UNIDADES }) : []))
const svg = computed(() => CATALOGO_SVG[familia.value?.svgKey ?? plantilla.value?.svgKey] ?? SVG_PLACEHOLDER)

const totales = computed(() => {
  const modelos = FAMILIAS_BOMBA.reduce((a, f) => a + f.modelos.length, 0)
  const hojas = arbolCatalogo().flatMap(function cuenta(n) { return n.hoja ? [n] : (n.hijos ?? []).flatMap(cuenta) }).length
  return { tipos: TIPOS_ITEM.length, plantillas: PLANTILLAS.length, familias: FAMILIAS_BOMBA.length, modelos, hojas }
})

const bloques = computed(() =>
  (plantilla.value?.bloques ?? []).map((id) => {
    const b = bloquePorId(id)
    const incluido = resuelto.value?.bloques.some((x) => x.id === id)
    return { id, titulo: b?.titulo.replace(/, compuesta por:|:$/, '') ?? id, especial: b?.especial, variantes: (b?.variantes ?? []).map(describirVariante), incluido }
  }),
)

function describirVariante(v) {
  const cond = v.cuando
    ? Object.entries(v.cuando).map(([eje, val]) => `${EJES[eje]?.nombre ?? eje} = ${EJES[eje]?.valores.find((x) => x.id === val)?.label ?? val}`).join(' y ')
    : 'por defecto'
  const cuerpo = v.omitir ? 'no se imprime' : `${(v.bullets ?? []).length || (v.parrafos ?? []).length} líneas`
  return { cond, cuerpo, omitir: Boolean(v.omitir) }
}

function seleccionar(h) {
  hoja.value = h
  nodoId.value = h.nodoId
}

function onKey(e) {
  if (e.key === 'Escape' && previsualizar.value) previsualizar.value = false
}
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <header class="page-header">
        <div>
          <p class="eyebrow">Consulta · Lo que ve el vendedor al agregar un ítem</p>
          <h1 class="page-title">Catálogo</h1>
          <p class="page-sub">El mismo árbol que ve el vendedor al agregar un ítem. Cada hoja es un ítem posible; a la derecha, qué datos trae y cómo se imprime.</p>
        </div>
        <dl class="conteos">
          <div><dt>Tipos</dt><dd>{{ totales.tipos }}</dd></div>
          <div><dt>Plantillas</dt><dd>{{ totales.plantillas }}</dd></div>
          <div><dt>Familias</dt><dd>{{ totales.familias }}</dd></div>
          <div><dt>Modelos</dt><dd>{{ totales.modelos }}</dd></div>
          <div><dt>Ítems posibles</dt><dd>{{ totales.hojas }}</dd></div>
        </dl>
      </header>

      <div class="cols">
        <section class="col col-arbol card" aria-label="Árbol del catálogo">
          <h2 class="col-title">Árbol</h2>
          <CatalogoArbol :seleccionado-id="nodoId" @seleccionar="seleccionar" />
        </section>

        <section class="col col-detalle card" aria-label="Detalle">
          <div v-if="!item" class="vacio">
            <p>Elegí una hoja del árbol para ver sus datos.</p>
          </div>
          <template v-else>
            <div class="det-toolbar">
              <span class="det-toolbar-txt">Solo consulta. Los ítems se dan de alta y se editan en <RouterLink to="/admin/parametrias?tab=items">Parametrías → Catálogo de ítems</RouterLink>.</span>
              <button class="btn btn--ghost btn-pdf" @click="previsualizar = true">
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="1.5" width="10" height="13" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                Ver cómo sale en el PDF
              </button>
            </div>
            <header class="det-head">
              <div class="det-img" v-html="svg" aria-hidden="true"></div>
              <div class="det-titulo">
                <p class="det-tipo"><span class="punto" :style="{ background: tipo.color }"></span>{{ tipo.nombre }} · {{ plantilla.nombre }}</p>
                <h2>{{ resuelto.titulo }}</h2>
                <code v-if="resuelto.codigo" class="det-codigo">{{ resuelto.codigo }}</code>
                <p class="det-desc">{{ plantilla.descripcion }}</p>
              </div>
            </header>

            <section v-if="familia" class="det-sec">
              <h3>Bomba · {{ familia.nombre }}</h3>
              <p class="det-txt">{{ familia.tipoBomba }}<template v-if="familia.norma"> · {{ familia.norma }}</template></p>
              <table class="tabla">
                <thead><tr><th>Golpes/min</th><th>Cabezal</th><th class="num">Caudal mín.</th><th class="num">Caudal máx.</th><th class="num">Presión máx.</th></tr></thead>
                <tbody>
                  <template v-for="d in modelo.desempeno" :key="d.golpes">
                    <tr v-for="(cab, ci) in ['S6', 'PV'].filter((c) => d[c])" :key="cab" :class="{ sel: d.golpes === item.bomba.golpes && cab === item.bomba.cabezal }">
                      <td><template v-if="ci === 0">{{ d.golpes }}</template></td>
                      <td>{{ cab }} · {{ familia.cabezales[cab] }}</td>
                      <td class="num">{{ caudal(d[cab].caudalMin, 'lh') }}</td>
                      <td class="num">{{ caudal(d[cab].caudalMax, 'lh') }}</td>
                      <td class="num">
                        {{ presion(d[cab].presionMax, 'bar') }}
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
              <p class="det-nota">Estos son los números que imprime el PDF en "Características técnicas". Se cargan una vez por modelo.</p>
              <h4 class="sub">Descripción de la familia</h4>
              <p v-for="(p, i) in familia.descripcion" :key="i" class="det-txt">{{ p }}</p>
              <h4 class="sub">Características fijas</h4>
              <ul class="lista">
                <li v-for="(c, i) in familia.caracteristicasFijas" :key="i">{{ c }}</li>
              </ul>
            </section>

            <section v-if="plantilla.ejes?.length" class="det-sec">
              <h3>Opciones del ítem <span class="hint">lo que elige el vendedor</span></h3>
              <div v-for="ejeId in plantilla.ejes" :key="ejeId" class="eje">
                <span class="eje-nombre">{{ EJES[ejeId].nombre }}</span>
                <div class="chips">
                  <span v-for="v in EJES[ejeId].valores" :key="v.id" class="chip" :class="{ def: plantilla.defaults?.[ejeId] === v.id }">{{ v.label }}<small v-if="v.codigo"> {{ v.codigo }}</small></span>
                </div>
              </div>
              <p class="det-nota">El resaltado es el valor por defecto. Las opciones cambian el título, el código y las variantes de cada bloque.</p>
            </section>

            <section v-if="plantilla.campos?.length" class="det-sec">
              <h3>Datos que se piden</h3>
              <ul class="lista">
                <li v-for="c in plantilla.campos" :key="c.id">{{ c.label }} <small>· default {{ c.default }}</small></li>
              </ul>
            </section>

            <section class="det-sec">
              <h3>Bloques de descripción <span class="hint">{{ bloques.length }} en orden de impresión</span></h3>
              <ol class="bloques">
                <li v-for="b in bloques" :key="b.id" class="bloque" :class="{ off: !b.incluido }">
                  <span class="bloque-titulo">{{ b.titulo }}</span>
                  <span v-if="b.especial" class="var var--esp">texto de la familia de bomba</span>
                  <template v-else>
                    <span v-for="(v, i) in b.variantes" :key="i" class="var" :class="{ 'var--omitir': v.omitir }">{{ v.cond }} → {{ v.cuerpo }}</span>
                  </template>
                </li>
              </ol>
              <p class="det-nota">Cada bloque tiene variantes que se eligen solas según las opciones. El vendedor solo puede incluirlo o excluirlo.</p>
            </section>

            <section v-if="plantilla.datos && Object.keys(plantilla.datos).length" class="det-sec">
              <h3>Datos fijos del modelo</h3>
              <dl class="kv">
                <div v-for="(v, k) in plantilla.datos" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div>
              </dl>
            </section>

            <p class="solo-lectura">Lo que se ve acá es lo que usa el cotizador en esta sesión. En el sistema real, cada cambio del catálogo aplica solo a cotizaciones nuevas (decisión 11).</p>
          </template>
        </section>
      </div>
    </main>

    <Teleport to="body">
      <Transition name="overlay">
        <div v-if="previsualizar && item" class="overlay" @click.self="previsualizar = false">
          <Transition name="modal" appear>
            <div class="modal" role="dialog" aria-modal="true" aria-label="Vista previa del ítem en el PDF">
              <header class="modal-head">
                <div>
                  <p class="eyebrow">Así sale en el PDF · con las opciones por defecto</p>
                  <h3 class="modal-title">{{ resuelto.titulo }}</h3>
                </div>
                <button class="btn btn--ghost" @click="previsualizar = false">Cerrar</button>
              </header>
              <div class="modal-body">
                <div class="paper">
                  <FlowBlock v-for="(b, i) in flujo" :key="i" :block="b" />
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; overflow: hidden; padding: var(--space-8) var(--space-10) var(--space-6); display: flex; flex-direction: column; gap: var(--space-5); min-width: 0; }

.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-6); flex-shrink: 0; }
.page-title { font-size: var(--font-size-3xl); font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; margin-top: var(--space-2); }
.page-sub { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: var(--space-2); max-width: 62ch; }
.conteos { display: flex; gap: 0; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); background: var(--color-surface); overflow: hidden; }
.conteos div { display: flex; flex-direction: column; padding: 8px 16px; border-right: 1px solid var(--color-neutral-200); }
.conteos div:last-child { border-right: none; }
.conteos dt { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); }
.conteos dd { font-family: var(--font-mono); font-size: var(--font-size-lg); font-weight: 600; color: var(--color-text-primary); }

.cols { flex: 1; min-height: 0; display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: var(--space-4); }
.col { min-height: 0; overflow-y: auto; padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); }
.col-title { font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-text-disabled); }
.hint { font-weight: 500; letter-spacing: 0; text-transform: none; color: var(--color-text-disabled); margin-left: 6px; font-family: var(--font-family); font-size: var(--font-size-xs); }
.paper { width: min(794px, 100%); margin: 0 auto; background: #fff; padding: 36px 40px; box-shadow: 0 4px 24px rgba(22, 27, 38, 0.18); color: #232B3B; }

.vacio { flex: 1; display: flex; align-items: center; justify-content: center; color: var(--color-text-disabled); font-size: var(--font-size-sm); text-align: center; padding: var(--space-8); }

.det-head { display: grid; grid-template-columns: 140px 1fr; gap: var(--space-4); align-items: start; }
.det-img { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); background: var(--color-surface-2); padding: 6px; }
.det-img :deep(svg) { width: 100%; height: auto; }
.det-tipo { display: flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); color: var(--color-text-secondary); font-weight: 600; }
.punto { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.det-titulo h2 { font-size: var(--font-size-lg); font-weight: 600; margin-top: 4px; line-height: 1.3; }
.det-codigo { display: inline-block; margin-top: 4px; font-size: var(--font-size-xs); color: var(--color-accent); font-weight: 600; }
.det-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 6px; line-height: 1.5; }

.det-sec { display: flex; flex-direction: column; gap: var(--space-3); padding-top: var(--space-4); border-top: 1px dashed var(--color-neutral-300); }
.det-sec h3 { font-size: var(--font-size-md); font-weight: 600; }
.det-txt { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.det-nota { font-size: var(--font-size-xs); color: var(--color-text-disabled); line-height: 1.5; }

.tabla { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.tabla th { text-align: left; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); padding: 6px 8px; border-bottom: 1px solid var(--color-neutral-200); }
.tabla td { padding: 5px 6px; border-bottom: 1px solid var(--color-neutral-100); white-space: nowrap; }
.tabla th { padding: 5px 6px; }
.tabla .num { text-align: right; font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.tabla tr.sel td { background: var(--color-primary-light); font-weight: 600; }

.lista { display: flex; flex-direction: column; gap: 3px; font-size: var(--font-size-sm); color: var(--color-text-primary); padding-left: 16px; list-style: disc; }
.lista small { color: var(--color-text-disabled); }

.eje { display: grid; grid-template-columns: 150px 1fr; gap: var(--space-3); align-items: start; }
.eje-nombre { font-size: var(--font-size-sm); font-weight: 600; padding-top: 4px; }
.chips { display: flex; flex-wrap: wrap; gap: 4px; }
.chip { font-size: var(--font-size-xs); padding: 4px 10px; border-radius: var(--radius-full); border: 1px solid var(--color-neutral-300); color: var(--color-text-secondary); background: var(--color-surface); }
.chip small { font-family: var(--font-mono); color: var(--color-text-disabled); }
.chip.def { background: var(--color-primary); border-color: var(--color-primary); color: #fff; font-weight: 600; }
.chip.def small { color: rgba(255,255,255,0.7); }

.bloques { display: flex; flex-direction: column; gap: 4px; counter-reset: b; }
.bloque { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; padding: 6px 10px; border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); background: var(--color-surface-2); font-size: var(--font-size-sm); }
.bloque::before { counter-increment: b; content: counter(b); font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-disabled); min-width: 16px; }
.bloque.off { opacity: 0.55; }
.bloque-titulo { font-weight: 600; margin-right: 4px; }
.var { font-size: 10.5px; color: var(--color-text-secondary); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-sm); padding: 1px 6px; }
.var--esp { color: var(--color-info); }
.var--omitir { color: var(--color-text-disabled); text-decoration: line-through; }

.kv { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 6px; }
.kv div { background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 6px 10px; }
.kv dt { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-disabled); }
.kv dd { font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; }

.det-toolbar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: 8px 12px; background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.det-toolbar a { color: var(--color-primary); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.btn-pdf { flex-shrink: 0; padding: 7px 12px; font-size: var(--font-size-xs); }
.btn-pdf svg { width: 13px; height: 13px; }

.overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 200; display: flex; justify-content: center; align-items: stretch; padding: var(--space-6); }
.modal { width: min(960px, 100%); background: var(--color-background); border-radius: var(--radius-xl); box-shadow: var(--shadow-xl); display: flex; flex-direction: column; overflow: hidden; }
.modal-head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) var(--space-6); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); }
.modal-title { font-size: var(--font-size-lg); font-weight: 600; margin-top: 4px; line-height: 1.3; }
.modal-body { flex: 1; overflow: auto; padding: var(--space-6); background-image: radial-gradient(var(--color-neutral-300) 0.8px, transparent 0.8px); background-size: 14px 14px; }
.overlay-enter-active { transition: opacity 200ms ease-out; }
.overlay-leave-active { transition: opacity 150ms ease-out; }
.overlay-enter-from, .overlay-leave-to { opacity: 0; }
.modal-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.modal-leave-active { transition: opacity 140ms ease-out, transform 140ms ease-out; }
.modal-enter-from, .modal-leave-to { opacity: 0; transform: scale(0.97) translateY(8px); }

.solo-lectura { margin-top: auto; padding-top: var(--space-4); font-size: var(--font-size-xs); color: var(--color-text-disabled); border-top: 1px dashed var(--color-neutral-300); }

@media (max-width: 1280px) {
  .cols { grid-template-columns: 280px minmax(0, 1fr); }
}
</style>
