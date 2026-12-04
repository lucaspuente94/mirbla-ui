<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import {
  apiActualizarCodigo,
  apiActualizarPosicion,
  apiActualizarSubcodigo,
  apiCrearCodigo,
  apiCrearListaSub,
  apiCrearSubcodigo,
  apiReordenarCodigos,
  apiReordenarSubcodigos,
  type CodigoPayload,
} from '@/api/admin'
import { tienePendientes, useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import FilaCodigo from '@/components/nomenclador/FilaCodigo.vue'
import AltaCodigo from '@/components/nomenclador/AltaCodigo.vue'
import ReglasNomenclador from '@/components/nomenclador/ReglasNomenclador.vue'
import HistorialNomenclador from '@/components/nomenclador/HistorialNomenclador.vue'
import type { CodigoNomenclador, PosicionNomenclador } from '@/types'

defineProps<{ embebida?: boolean }>()

const { nomenclador, cargando, error, cargar, guardar } = useNomencladorAdmin()
onMounted(cargar)

type Vista = 'planilla' | 'reglas' | 'historial'
const vista = shallowRef<Vista>('planilla')
const posicionId = shallowRef('P1')
const codigoId = shallowRef<string | null>(null)
const busqueda = ref('')

const posiciones = computed(() => nomenclador.value?.posiciones ?? [])
const listas = computed(() => nomenclador.value?.listas ?? [])
const posicion = computed(() => posiciones.value.find((p) => p.id === posicionId.value) ?? null)
const codigo = computed(() => posicion.value?.codigos.find((c) => c.id === codigoId.value) ?? null)
const lista = computed(() => listas.value.find((l) => l.id === codigo.value?.listaSubId) ?? null)

const coincide = (texto: string | null) => (texto ?? '').toLowerCase().includes(busqueda.value.trim().toLowerCase())
const codigoCoincide = (c: CodigoNomenclador) => coincide(c.codigo) || coincide(c.descripcionCorta) || coincide(c.descripcionComercial)
const codigosVisibles = computed(() => (posicion.value?.codigos ?? []).filter(codigoCoincide))
const aciertos = (p: PosicionNomenclador) => (busqueda.value.trim() ? p.codigos.filter(codigoCoincide).length : p.codigos.length)

/** Códigos de cualquier posición que usan la misma lista: editarla los afecta a todos. */
const compartidaCon = computed(() =>
  lista.value
    ? posiciones.value.flatMap((p) => p.codigos.filter((c) => c.listaSubId === lista.value!.id).map((c) => c.codigo))
    : [],
)

const tramos = computed(() => (codigo.value?.descripcionComercial ?? '').split(/(XXX|\bxx\b)/i))

function abrir(v: Vista, id?: string) {
  vista.value = v
  if (id) posicionId.value = id
  codigoId.value = null
}

function editarPosicion(cambio: Partial<Pick<PosicionNomenclador, 'etiqueta' | 'seleccion'>>) {
  const p = posicion.value!
  const etiqueta = (cambio.etiqueta ?? p.etiqueta).trim()
  if (!etiqueta || (etiqueta === p.etiqueta && (cambio.seleccion ?? p.seleccion) === p.seleccion)) return
  guardar(() => apiActualizarPosicion(p.id, { etiqueta, seleccion: cambio.seleccion ?? p.seleccion, activo: p.activo }))
}

const guardarCodigo = (c: CodigoNomenclador) => (payload: CodigoPayload) =>
  guardar(() => apiActualizarCodigo(c.id, { ...payload, listaSubId: c.listaSubId }))

function moverCodigo(indice: number, delta: -1 | 1) {
  const ids = posicion.value!.codigos.map((c) => c.id)
  ;[ids[indice], ids[indice + delta]] = [ids[indice + delta], ids[indice]]
  guardar(() => apiReordenarCodigos(posicion.value!.id, ids))
}

function moverSubcodigo(indice: number, delta: -1 | 1) {
  const ids = lista.value!.subcodigos.map((s) => s.id)
  ;[ids[indice], ids[indice + delta]] = [ids[indice + delta], ids[indice]]
  guardar(() => apiReordenarSubcodigos(lista.value!.id, ids))
}

async function asignarLista(c: CodigoNomenclador, valor: string) {
  let listaSubId: number | null = valor === '' ? null : Number(valor)
  if (valor === 'nueva') {
    const nombre = window.prompt('Nombre de la nueva lista de sub-códigos (ej. Tipo de cañería)')?.trim()
    if (!nombre) return
    let creada: number | null = null
    if (!(await guardar(async () => { creada = (await apiCrearListaSub(nombre)).data.id }))) return
    listaSubId = creada
  }
  await guardar(() =>
    apiActualizarCodigo(c.id, {
      descripcionCorta: c.descripcionCorta,
      descripcionComercial: c.descripcionComercial,
      valorNumerico: c.valorNumerico,
      activo: c.activo,
      listaSubId,
    }),
  )
  codigoId.value = c.id
}
</script>

<template>
  <div class="nom" :class="{ 'nom--embebida': embebida }">
    <aside class="riel">
      <header v-if="!embebida" class="riel-cab">
        <p class="step-eyebrow">BT.0001</p>
        <h1>Nomenclador de sistemas</h1>
      </header>
      <input v-model="busqueda" class="field-input buscar" type="search" placeholder="Buscar código o texto…" aria-label="Buscar en el nomenclador" />
      <nav class="posiciones" aria-label="Posiciones">
        <button
          v-for="p in posiciones"
          :key="p.id"
          class="pos"
          :class="{ activa: vista === 'planilla' && posicionId === p.id, apagada: busqueda.trim() && !aciertos(p) }"
          @click="abrir('planilla', p.id)"
        >
          <span class="pos-num">{{ p.numero }}</span>
          <span class="pos-nombre">{{ p.etiqueta }}</span>
          <span class="pos-cuenta">{{ aciertos(p) }}</span>
        </button>
      </nav>
      <nav class="extras">
        <button class="pos" :class="{ activa: vista === 'reglas' }" @click="abrir('reglas')">
          <span class="pos-nombre">Reglas entre posiciones</span>
          <span class="pos-cuenta">{{ nomenclador?.reglas.length ?? 0 }}</span>
        </button>
        <button class="pos" :class="{ activa: vista === 'historial' }" @click="abrir('historial')">
          <span class="pos-nombre">Historial de cambios</span>
        </button>
      </nav>
    </aside>

    <main class="hoja">
      <Transition name="aviso">
        <p v-if="error" class="aviso" role="alert">{{ error }}</p>
      </Transition>
      <p v-if="cargando && !nomenclador" class="cargando">Cargando nomenclador…</p>

      <Transition name="vista" mode="out-in">
        <ReglasNomenclador v-if="vista === 'reglas'" />
        <HistorialNomenclador v-else-if="vista === 'historial'" />

        <section v-else-if="posicion" :key="posicion.id" class="planilla">
          <header class="pl-cab">
            <span class="pl-num">{{ posicion.numero }}</span>
            <input
              class="pl-titulo"
              :value="posicion.etiqueta"
              aria-label="Nombre de la posición"
              @change="editarPosicion({ etiqueta: ($event.target as HTMLInputElement).value })"
            />
            <div class="segmento" role="group" aria-label="Tipo de selección">
              <button :class="{ activo: posicion.seleccion === 'unica' }" :aria-pressed="posicion.seleccion === 'unica'" @click="editarPosicion({ seleccion: 'unica' })">Una opción</button>
              <button :class="{ activo: posicion.seleccion === 'multiple' }" :aria-pressed="posicion.seleccion === 'multiple'" @click="editarPosicion({ seleccion: 'multiple' })">Varias</button>
            </div>
          </header>

          <div class="tabla-wrap">
            <table class="tabla">
              <thead>
                <tr><th>Código</th><th>Descripción corta</th><th>Descripción comercial (texto de la oferta)</th><th>Valor</th><th>Sub-códigos</th></tr>
              </thead>
              <tbody>
                <FilaCodigo
                  v-for="(c, i) in codigosVisibles"
                  :key="c.id"
                  :fila="c"
                  :primera="i === 0 || !!busqueda.trim()"
                  :ultima="i === codigosVisibles.length - 1 || !!busqueda.trim()"
                  :seleccionada="codigoId === c.id"
                  :guardar="guardarCodigo(c)"
                  @foco="codigoId = c.id"
                  @mover="moverCodigo(i, $event)"
                >
                  <select class="sel-lista" :value="c.listaSubId ?? ''" aria-label="Lista de sub-códigos" @change="asignarLista(c, ($event.target as HTMLSelectElement).value)">
                    <option value="">Sin sub-códigos</option>
                    <option v-for="l in listas" :key="l.id" :value="l.id">{{ l.nombre }}</option>
                    <option value="nueva">Nueva lista…</option>
                  </select>
                </FilaCodigo>
                <tr v-if="!codigosVisibles.length">
                  <td colspan="5" class="vacio">{{ busqueda.trim() ? 'Ningún código de esta posición coincide con la búsqueda.' : 'Esta posición no tiene códigos (el modelo de bomba se elige del catálogo).' }}</td>
                </tr>
              </tbody>
            </table>
            <AltaCodigo etiqueta="código" :crear="(payload) => guardar(() => apiCrearCodigo(posicion!.id, payload))" />
          </div>

          <Transition name="panel">
            <section v-if="codigo" :key="codigo.id" class="detalle">
              <article class="vista-previa">
                <h3>Así sale en la oferta · <code>{{ codigo.codigo }}</code></h3>
                <p v-if="codigo.descripcionComercial" class="texto">
                  <template v-for="(t, i) in tramos" :key="i"><mark v-if="tienePendientes(t)">{{ t }}</mark><template v-else>{{ t }}</template></template>
                </p>
                <p v-else class="texto texto--vacio">Sin descripción comercial: este código no agrega texto a la oferta.</p>
              </article>

              <article v-if="lista" class="sublista">
                <header>
                  <h3>Sub-códigos · {{ lista.nombre }}</h3>
                  <p v-if="compartidaCon.length > 1" class="compartida">
                    Lista compartida por <b>{{ compartidaCon.join(', ') }}</b>: lo que cambies acá vale para todos.
                  </p>
                </header>
                <table class="tabla">
                  <tbody>
                    <FilaCodigo
                      v-for="(s, i) in lista.subcodigos"
                      :key="s.id"
                      :fila="s"
                      :primera="i === 0"
                      :ultima="i === lista.subcodigos.length - 1"
                      :seleccionada="false"
                      :guardar="(payload) => guardar(() => apiActualizarSubcodigo(s.id, payload))"
                      @mover="moverSubcodigo(i, $event)"
                    />
                  </tbody>
                </table>
                <AltaCodigo etiqueta="sub-código" :crear="(payload) => guardar(() => apiCrearSubcodigo(lista!.id, payload))" />
              </article>
            </section>
          </Transition>
        </section>
      </Transition>
    </main>
  </div>
</template>

<style scoped>
.nom { display: flex; height: 100%; min-height: 0; }
.riel {
  width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: var(--space-3);
  padding: var(--space-5) var(--space-3); background: var(--color-surface); border-right: 1px solid var(--color-neutral-200); overflow-y: auto;
}
.riel-cab { padding: 0 var(--space-2); }
.riel-cab h1 { font-size: 17px; line-height: 1.25; }
.buscar { width: 100%; }
.posiciones, .extras { display: flex; flex-direction: column; gap: 1px; }
.extras { margin-top: auto; padding-top: var(--space-3); border-top: 1px solid var(--color-neutral-200); }
.pos {
  display: flex; align-items: baseline; gap: 8px; width: 100%; padding: 7px 8px; border-radius: var(--radius-md);
  text-align: left; font-size: var(--font-size-sm); color: var(--color-text-secondary);
  transition: background 200ms ease, color 200ms ease, opacity 200ms ease, transform 120ms var(--ease-enter);
}
.pos:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.pos:active { transform: scale(0.98); }
.pos.activa { background: var(--color-primary); color: #fff; }
.pos.apagada { opacity: 0.35; }
.pos-num { width: 20px; font-family: var(--font-mono); font-size: var(--font-size-xs); text-align: right; opacity: 0.7; }
.pos-nombre { flex: 1; min-width: 0; }
.pos-cuenta { font-family: var(--font-mono); font-size: var(--font-size-xs); opacity: 0.7; }

.hoja { flex: 1; min-width: 0; overflow-y: auto; }
.aviso { margin: var(--space-4) var(--space-6) 0; padding: 10px 14px; border-radius: var(--radius-md); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); }
.cargando { padding: var(--space-6); color: var(--color-text-secondary); }
.planilla { padding: var(--space-6); }
.pl-cab { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-4); }
.pl-num { font-family: var(--font-mono); font-size: 22px; font-weight: 600; color: var(--color-accent); }
.pl-titulo {
  flex: 1; min-width: 0; padding: 4px 8px; border: 1px solid transparent; border-radius: var(--radius-md);
  background: transparent; font: inherit; font-size: 20px; font-weight: 600; color: var(--color-text-primary); outline: none;
  transition: border-color 150ms ease, background 150ms ease;
}
.pl-titulo:hover { border-color: var(--color-neutral-300); }
.pl-titulo:focus { border-color: var(--color-primary); background: var(--color-surface); }
.segmento { display: flex; padding: 2px; border-radius: var(--radius-md); background: var(--color-neutral-200); }
.segmento button {
  padding: 5px 12px; border-radius: 4px; font-size: var(--font-size-sm); color: var(--color-text-secondary);
  transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter);
}
.segmento button:active { transform: scale(0.97); }
.segmento button.activo { background: var(--color-surface); color: var(--color-text-primary); font-weight: 600; box-shadow: var(--shadow-sm); }

.tabla-wrap { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.tabla { width: 100%; border-collapse: collapse; table-layout: fixed; }
.tabla th {
  padding: 8px; text-align: left; font-size: var(--font-size-xs); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--color-text-secondary); background: var(--color-surface-2); border-bottom: 1px solid var(--color-neutral-300);
}
.tabla th:nth-child(1) { width: 96px; }
.tabla th:nth-child(2) { width: 26%; }
.tabla th:nth-child(4) { width: 78px; }
.tabla th:nth-child(5) { width: 190px; }
.vacio { padding: var(--space-6); text-align: center; color: var(--color-text-secondary); font-size: var(--font-size-sm); }
.sel-lista {
  width: 100%; margin-bottom: 4px; padding: 4px 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm);
  background: var(--color-surface); font-size: var(--font-size-xs); color: var(--color-text-primary);
}

.detalle { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: var(--space-4); margin-top: var(--space-4); align-items: start; }
.vista-previa, .sublista { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.vista-previa { padding: var(--space-4); }
.detalle h3 { font-size: var(--font-size-sm); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-secondary); }
.texto { margin-top: var(--space-3); white-space: pre-line; line-height: 1.6; font-size: var(--font-size-sm); }
.texto--vacio { color: var(--color-text-secondary); }
.texto mark { padding: 0 3px; border-radius: 2px; background: var(--color-warning-light); color: var(--color-warning); font-weight: 600; }
.sublista header { padding: var(--space-4) var(--space-4) var(--space-3); }
.compartida { margin-top: 6px; padding: 6px 10px; border-radius: var(--radius-md); background: var(--color-info-light); color: var(--color-info); font-size: var(--font-size-sm); }

.vista-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.vista-leave-active { transition: opacity 120ms ease; }
.vista-enter-from { opacity: 0; transform: translateY(6px); }
.vista-leave-to { opacity: 0; }
.panel-enter-active { transition: opacity 240ms var(--ease-enter), transform 240ms var(--ease-enter); }
.panel-leave-active { transition: opacity 140ms ease; }
.panel-enter-from { opacity: 0; transform: translateY(8px) scale(0.99); }
.panel-leave-to { opacity: 0; }
.aviso-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from { opacity: 0; transform: translateY(-4px); }
.aviso-leave-to { opacity: 0; }

.nom--embebida { flex-direction: column; height: auto; }
.nom--embebida .riel {
  width: auto; flex-direction: row; flex-wrap: wrap; align-items: center; padding: 0 0 var(--space-3);
  background: none; border-right: 0; border-bottom: 1px solid var(--color-neutral-200); overflow: visible;
}
.nom--embebida .buscar { width: 240px; }
.nom--embebida .posiciones, .nom--embebida .extras { flex-direction: row; flex-wrap: wrap; gap: 4px; }
.nom--embebida .extras { margin: 0 0 0 auto; padding: 0; border: 0; }
.nom--embebida .pos { width: auto; }
.nom--embebida .pos-num { width: auto; }
.nom--embebida .hoja { overflow: visible; }
.nom--embebida .planilla { padding: var(--space-4) 0 0; }
.nom--embebida .detalle { grid-template-columns: 1fr; }

@media (max-width: 1180px) { .detalle { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) {
  .vista-enter-active, .vista-leave-active, .panel-enter-active, .panel-leave-active,
  .aviso-enter-active, .aviso-leave-active, .pos, .segmento button { transition: none; }
  .vista-enter-from, .panel-enter-from, .aviso-enter-from { transform: none; }
}
</style>
