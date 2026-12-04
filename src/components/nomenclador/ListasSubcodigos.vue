<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  apiActualizarSubcodigo,
  apiCrearListaSub,
  apiCrearSubcodigo,
  apiEliminarListaSub,
  apiEliminarSubcodigo,
  apiRenombrarListaSub,
  apiReordenarSubcodigos,
} from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import FilaCodigo from '@/components/nomenclador/FilaCodigo.vue'
import AltaCodigo from '@/components/nomenclador/AltaCodigo.vue'
import type { ListaSubNomenclador, SubcodigoNomenclador } from '@/types'

const props = defineProps<{ reglasDe: (objetivo: string) => { texto: string; nota: string | null }[] }>()
const listaId = defineModel<number | null>({ required: true })
const emit = defineEmits<{ irAPosicion: [posicionId: string] }>()

const { nomenclador, guardar } = useNomencladorAdmin()

const nombreNueva = shallowRef<string | null>(null)
const arrastrado = shallowRef<number | null>(null)
const borradoArmado = shallowRef(false)

const listas = computed(() => nomenclador.value?.listas ?? [])
const lista = computed(() => listas.value.find((l) => l.id === listaId.value) ?? listas.value[0] ?? null)

/** Códigos que ofrecen esta lista; lo que se edite acá cambia para todos ellos. */
const usos = (l: ListaSubNomenclador) =>
  (nomenclador.value?.posiciones ?? []).flatMap((p) =>
    p.codigos.filter((c) => c.listaSubId === l.id).map((c) => ({ posicion: p, codigo: c })),
  )
const usosDeLaLista = computed(() => (lista.value ? usos(lista.value) : []))

const reglasDelSubcodigo = (s: SubcodigoNomenclador) =>
  usosDeLaLista.value.flatMap(({ codigo }) =>
    props
      .reglasDe(`${codigo.id}.${s.codigo.replace(/ /g, '_')}`)
      .map((r) => ({ texto: `En ${codigo.codigo}: ${r.texto}`, nota: r.nota })),
  )

function renombrar(nombre: string) {
  const actual = lista.value!
  if (!nombre.trim() || nombre.trim() === actual.nombre) return
  guardar(() => apiRenombrarListaSub(actual.id, nombre.trim()))
}

async function eliminarLista() {
  if (!borradoArmado.value) {
    borradoArmado.value = true
    setTimeout(() => (borradoArmado.value = false), 3000)
    return
  }
  borradoArmado.value = false
  const id = lista.value!.id
  if (await guardar(() => apiEliminarListaSub(id))) listaId.value = null
}

async function crearLista() {
  const nombre = nombreNueva.value?.trim()
  if (!nombre) return
  let creada = 0
  if (!(await guardar(async () => { creada = (await apiCrearListaSub(nombre)).data.id }))) return
  nombreNueva.value = null
  listaId.value = creada
}

function mover(desde: number, hasta: number) {
  const ids = lista.value!.subcodigos.map((s) => s.id)
  ids.splice(hasta, 0, ...ids.splice(desde, 1))
  guardar(() => apiReordenarSubcodigos(lista.value!.id, ids))
}

function soltarEn(hasta: number) {
  const desde = arrastrado.value
  arrastrado.value = null
  if (desde !== null && desde !== hasta) mover(desde, hasta)
}
</script>

<template>
  <section class="listas">
    <nav class="indice" aria-label="Listas de sub-códigos">
      <h2>Listas de sub-códigos</h2>
      <p class="ayuda">La segunda elección de un código (por ejemplo, el tipo de cañería de M1). Una lista puede servir a varios códigos.</p>
      <button v-for="l in listas" :key="l.id" class="item" :class="{ activa: l.id === lista?.id }" @click="listaId = l.id">
        <span class="item-nombre">{{ l.nombre }}</span>
        <span class="item-usos">{{ usos(l).map((u) => u.codigo.codigo).join(', ') || 'sin usar' }}</span>
        <span class="item-cuenta">{{ l.subcodigos.length }}</span>
      </button>
      <form v-if="nombreNueva !== null" class="nueva" @submit.prevent="crearLista">
        <input v-model="nombreNueva" class="field-input" maxlength="100" placeholder="Nombre de la lista" aria-label="Nombre de la nueva lista" @keydown.esc="nombreNueva = null" />
        <button class="btn btn--primary" :disabled="!nombreNueva.trim()">Crear</button>
      </form>
      <button v-else class="item item--alta" @click="nombreNueva = ''">+ Nueva lista</button>
    </nav>

    <Transition name="lista" mode="out-in">
      <div v-if="lista" :key="lista.id" class="editor">
        <header class="cab">
          <input class="titulo" :value="lista.nombre" aria-label="Nombre de la lista" @change="renombrar(($event.target as HTMLInputElement).value)" />
          <button
            class="borrar"
            :class="{ armado: borradoArmado }"
            :disabled="usosDeLaLista.length > 0"
            :title="usosDeLaLista.length ? 'Para eliminarla, primero quitásela a los códigos que la ofrecen' : undefined"
            @click="eliminarLista"
          >{{ borradoArmado ? `¿Eliminar con sus ${lista.subcodigos.length} sub-códigos?` : 'Eliminar lista' }}</button>
        </header>

        <p v-if="usosDeLaLista.length" class="usada">
          La ofrecen:
          <button v-for="u in usosDeLaLista" :key="u.codigo.id" class="uso" :title="`Ir a la posición ${u.posicion.numero} · ${u.posicion.etiqueta}`" @click="emit('irAPosicion', u.posicion.id)">
            <b>{{ u.codigo.codigo }}</b> · pos. {{ u.posicion.numero }}
          </button>
          <span v-if="usosDeLaLista.length > 1">Lo que cambies acá vale para todos.</span>
        </p>
        <p v-else class="usada usada--nadie">Ningún código ofrece esta lista todavía. Asignala desde la columna "Sub-códigos" de un código.</p>

        <div class="tabla-wrap">
          <table class="tabla">
            <thead>
              <tr><th>Sub-código</th><th>Descripción corta</th><th>Texto que sale en la oferta</th><th>Valor</th><th></th></tr>
            </thead>
            <tbody>
              <FilaCodigo
                v-for="(s, i) in lista.subcodigos"
                :key="s.id"
                :fila="s"
                :primera="i === 0"
                :ultima="i === lista.subcodigos.length - 1"
                :seleccionada="false"
                :reglas="reglasDelSubcodigo(s)"
                :guardar="(payload) => guardar(() => apiActualizarSubcodigo(s.id, payload))"
                :eliminar="() => guardar(() => apiEliminarSubcodigo(s.id))"
                @mover="mover(i, i + $event)"
                @arrastre="arrastrado = i"
                @soltar="soltarEn(i)"
              />
              <tr v-if="!lista.subcodigos.length"><td colspan="5" class="vacio">Esta lista todavía no tiene sub-códigos.</td></tr>
            </tbody>
          </table>
          <AltaCodigo etiqueta="sub-código" :crear="(payload) => guardar(() => apiCrearSubcodigo(lista!.id, payload))" />
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.listas { display: flex; align-items: flex-start; gap: var(--space-5); padding: var(--space-6); min-width: 860px; }
.indice { width: 250px; flex-shrink: 0; display: flex; flex-direction: column; gap: 2px; }
.indice h2 { font-size: 18px; }
.ayuda { margin: 4px 0 var(--space-3); font-size: var(--font-size-xs); line-height: 1.45; color: var(--color-text-secondary); }
.item {
  display: grid; grid-template-columns: 1fr auto; gap: 0 8px; padding: 8px 10px; border-radius: var(--radius-md); text-align: left;
  transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter);
}
.item:hover { background: var(--color-neutral-100); }
.item:active { transform: scale(0.98); }
.item.activa { background: var(--color-primary); color: #fff; }
.item-nombre { font-size: var(--font-size-sm); font-weight: 600; }
.item-cuenta { grid-row: 1 / 3; grid-column: 2; align-self: center; font-family: var(--font-mono); font-size: var(--font-size-xs); opacity: 0.7; }
.item-usos { font-family: var(--font-mono); font-size: var(--font-size-xs); opacity: 0.7; }
.item--alta { display: block; color: var(--color-text-secondary); font-size: var(--font-size-sm); }
.nueva { display: flex; gap: 4px; padding: 4px 0; }
.nueva .field-input { flex: 1; min-width: 0; padding: 5px 8px; font-size: var(--font-size-sm); }
.nueva .btn { padding: 5px 10px; font-size: var(--font-size-xs); }

.editor { flex: 1; min-width: 0; }
.titulo {
  width: 100%; padding: 4px 8px; margin-left: -8px; border: 1px solid transparent; border-radius: var(--radius-md); background: transparent;
  font: inherit; font-size: 20px; font-weight: 600; color: var(--color-text-primary); outline: none; transition: border-color 150ms ease, background 150ms ease;
}
.titulo:hover { border-color: var(--color-neutral-300); }
.titulo:focus { border-color: var(--color-primary); background: var(--color-surface); }
.cab { display: flex; align-items: center; gap: var(--space-3); }
.cab .titulo { flex: 1; min-width: 0; }
.borrar {
  padding: 5px 10px; border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap;
  transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter);
}
.borrar:hover { color: var(--color-error); background: var(--color-error-light); }
.borrar:active { transform: scale(0.97); }
.borrar.armado { color: var(--color-error); background: var(--color-error-light); font-weight: 600; }
.borrar:disabled { opacity: 0.4; cursor: not-allowed; }
.usada { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: var(--space-2) 0 var(--space-3); padding: 6px 10px; border-radius: var(--radius-md); background: var(--color-info-light); color: var(--color-info); font-size: var(--font-size-sm); }
.usada--nadie { background: var(--color-warning-light); color: var(--color-warning); }
.uso { padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-surface); color: var(--color-info); font-size: var(--font-size-xs); transition: transform 120ms var(--ease-enter), box-shadow 200ms ease; }
.uso:hover { box-shadow: var(--shadow-sm); }
.uso:active { transform: scale(0.96); }
.uso b { font-family: var(--font-mono); }

.tabla-wrap { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.tabla { width: 100%; border-collapse: collapse; table-layout: fixed; }
.tabla th {
  padding: 8px; text-align: left; font-size: var(--font-size-xs); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--color-text-secondary); background: var(--color-surface-2); border-bottom: 1px solid var(--color-neutral-300);
}
.tabla th:nth-child(1) { width: 120px; }
.tabla th:nth-child(2) { width: 26%; }
.tabla th:nth-child(4) { width: 70px; }
.tabla th:nth-child(5) { width: 150px; }
.vacio { padding: var(--space-6); text-align: center; color: var(--color-text-secondary); font-size: var(--font-size-sm); }

.lista-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.lista-leave-active { transition: opacity 120ms ease; }
.lista-enter-from { opacity: 0; transform: translateY(6px); }
.lista-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .lista-enter-active, .lista-leave-active, .item, .uso { transition: none; }
  .lista-enter-from { transform: none; }
}
</style>
