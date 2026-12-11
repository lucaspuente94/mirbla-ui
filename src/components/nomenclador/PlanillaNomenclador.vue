<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import {
  apiActualizarCodigo,
  apiActualizarPosicion,
  apiCrearCodigo,
  apiCrearListaSub,
  apiCrearPosicion,
  apiEliminarCodigo,
  apiEliminarPosicion,
  apiReordenarCodigos,
  type CodigoPayload,
} from '@/api/admin'
import { tienePendientes, tramosDe, useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import FilaCodigo from '@/components/nomenclador/FilaCodigo.vue'
import AltaCodigo from '@/components/nomenclador/AltaCodigo.vue'
import BarraPublicacion from '@/components/nomenclador/BarraPublicacion.vue'
import VistaPreviaOferta from '@/components/nomenclador/VistaPreviaOferta.vue'
import ListasSubcodigos from '@/components/nomenclador/ListasSubcodigos.vue'
import ReglasNomenclador from '@/components/nomenclador/ReglasNomenclador.vue'
import OpcionesFueraDelCodigo from '@/components/nomenclador/OpcionesFueraDelCodigo.vue'
import VersionesNomenclador from '@/components/nomenclador/VersionesNomenclador.vue'
import HistorialNomenclador from '@/components/nomenclador/HistorialNomenclador.vue'
import type { CodigoNomenclador, PosicionNomenclador } from '@/types'

const { nomenclador, cargando, error, cargar, guardar } = useNomencladorAdmin()
onMounted(cargar)

type Vista = 'planilla' | 'listas' | 'opciones' | 'reglas' | 'historial'
const vista = shallowRef<Vista>('planilla')
const posicionId = shallowRef('P1')
const codigoId = shallowRef<string | null>(null)
const busqueda = ref('')
const vistaPreviaAbierta = shallowRef(false)
const nuevaPosicion = shallowRef<string | null>(null)
const listaNueva = ref<{ codigoId: string; nombre: string } | null>(null)
const listaId = shallowRef<number | null>(null)
const arrastrado = shallowRef<number | null>(null)
const borradoArmado = shallowRef(false)

const posiciones = computed(() => nomenclador.value?.posiciones ?? [])
const listas = computed(() => nomenclador.value?.listas ?? [])
const posicion = computed(() => posiciones.value.find((p) => p.id === posicionId.value) ?? posiciones.value[0] ?? null)
const codigo = computed(() => posicion.value?.codigos.find((c) => c.id === codigoId.value) ?? null)

const coincide = (texto: string | null) => (texto ?? '').toLowerCase().includes(busqueda.value.trim().toLowerCase())
const codigoCoincide = (c: CodigoNomenclador) => coincide(c.codigo) || coincide(c.descripcionCorta) || coincide(c.descripcionComercial)
const codigosVisibles = computed(() => (posicion.value?.codigos ?? []).filter(codigoCoincide))
const aciertos = (p: PosicionNomenclador) => (busqueda.value.trim() ? p.codigos.filter(codigoCoincide).length : p.codigos.length)

/** Reglas que apuntan a una posición, código o sub-código, dichas en una línea. */
function reglasDe(objetivo: string) {
  return (nomenclador.value?.reglas ?? [])
    .filter((r) => r.objetivo === objetivo)
    .map((r) => {
      const numero = posiciones.value.find((p) => p.id === r.posicionId)?.numero ?? r.posicionId
      const que = r.codigos.length ? r.codigos.join(', ') : 'algo elegido'
      return { texto: `${r.tipo === 'solo_si' ? 'solo con' : 'no con'} ${que} en la posición ${numero}`, nota: r.nota }
    })
}

function abrir(v: Vista, id?: string) {
  vista.value = v
  borradoArmado.value = false
  if (id) posicionId.value = id
  codigoId.value = null
}

function editarPosicion(cambio: Partial<Pick<PosicionNomenclador, 'etiqueta' | 'seleccion' | 'activo' | 'obligatorio'>>) {
  const actual = posicion.value!
  const nueva = { etiqueta: actual.etiqueta, seleccion: actual.seleccion, activo: actual.activo, obligatorio: actual.obligatorio, ...cambio }
  nueva.etiqueta = nueva.etiqueta.trim()
  const igual = nueva.etiqueta === actual.etiqueta && nueva.seleccion === actual.seleccion && nueva.activo === actual.activo && nueva.obligatorio === actual.obligatorio
  if (!nueva.etiqueta || igual) return
  guardar(() => apiActualizarPosicion(actual.id, nueva))
}

/** Pide un segundo clic; al borrar pasa a la posición vecina para no dejar la hoja vacía. */
async function eliminarPosicion() {
  if (!borradoArmado.value) {
    borradoArmado.value = true
    setTimeout(() => (borradoArmado.value = false), 3000)
    return
  }
  borradoArmado.value = false
  const borrada = posicion.value!
  const indice = posiciones.value.indexOf(borrada)
  const vecina = posiciones.value[indice + 1] ?? posiciones.value[indice - 1]
  if (await guardar(() => apiEliminarPosicion(borrada.id))) abrir('planilla', vecina?.id)
}

async function crearPosicion() {
  const etiqueta = nuevaPosicion.value?.trim()
  if (!etiqueta) return
  let creada = ''
  const ok = await guardar(async () => {
    creada = (await apiCrearPosicion({ etiqueta, seleccion: 'unica', activo: true })).data.id
  })
  if (!ok) return
  nuevaPosicion.value = null
  abrir('planilla', creada)
}

/** Si el guardado renombra el código, su id cambia: la selección lo sigue. */
const guardarCodigo = (c: CodigoNomenclador) => (payload: CodigoPayload) =>
  guardar(async () => {
    const { data } = await apiActualizarCodigo(c.id, { ...payload, listaSubId: c.listaSubId })
    if (codigoId.value === c.id) codigoId.value = data.id
  })

function soltarEn(hasta: number) {
  const desde = arrastrado.value
  arrastrado.value = null
  if (desde !== null && desde !== hasta) moverCodigo(desde, hasta)
}

function moverCodigo(desde: number, hasta: number) {
  const ids = posicion.value!.codigos.map((c) => c.id)
  ids.splice(hasta, 0, ...ids.splice(desde, 1))
  guardar(() => apiReordenarCodigos(posicion.value!.id, ids))
}

function asignarLista(c: CodigoNomenclador, listaSubId: number | null) {
  codigoId.value = c.id
  return guardar(() =>
    apiActualizarCodigo(c.id, {
      descripcionCorta: c.descripcionCorta,
      descripcionComercial: c.descripcionComercial,
      valorNumerico: c.valorNumerico,
      activo: c.activo,
      listaSubId,
    }),
  )
}

function editarSubcodigos(c: CodigoNomenclador) {
  listaId.value = c.listaSubId
  abrir('listas')
}

function elegirLista(c: CodigoNomenclador, valor: string) {
  if (valor === 'nueva') listaNueva.value = { codigoId: c.id, nombre: '' }
  else asignarLista(c, valor === '' ? null : Number(valor))
}

async function crearLista(c: CodigoNomenclador) {
  const nombre = listaNueva.value?.nombre.trim()
  if (!nombre) return
  let creada = 0
  if (!(await guardar(async () => { creada = (await apiCrearListaSub(nombre)).data.id }))) return
  listaNueva.value = null
  await asignarLista(c, creada)
}
</script>

<template>
  <div class="nom">
    <BarraPublicacion @previsualizar="vistaPreviaAbierta = true" />

    <div class="cuerpo">
      <aside class="riel">
        <input v-model="busqueda" class="field-input buscar" type="search" placeholder="Buscar código o texto…" aria-label="Buscar en el nomenclador" />
        <nav class="posiciones" aria-label="Posiciones">
          <button
            v-for="p in posiciones"
            :key="p.id"
            class="pos"
            :class="{ activa: vista === 'planilla' && posicionId === p.id, apagada: (busqueda.trim() && !aciertos(p)) || !p.activo }"
            :title="p.etiqueta"
            @click="abrir('planilla', p.id)"
          >
            <span class="pos-num">{{ p.numero }}</span>
            <span class="pos-nombre">{{ p.etiqueta }}</span>
            <span class="pos-cuenta">{{ aciertos(p) }}</span>
          </button>
          <form v-if="nuevaPosicion !== null" class="pos-nueva" @submit.prevent="crearPosicion">
            <input v-model="nuevaPosicion" class="field-input" maxlength="200" placeholder="Nombre de la posición" aria-label="Nombre de la nueva posición" @keydown.esc="nuevaPosicion = null" />
            <button class="btn btn--primary" :disabled="!nuevaPosicion.trim()">Crear</button>
          </form>
          <button v-else class="pos pos--alta" @click="nuevaPosicion = ''">
            <span class="pos-num">+</span><span class="pos-nombre">Nueva posición</span>
          </button>
        </nav>
        <nav class="extras">
          <button class="pos" :class="{ activa: vista === 'listas' }" title="Listas de sub-códigos" @click="abrir('listas')">
            <span class="pos-num">≡</span>
            <span class="pos-nombre">Listas de sub-códigos</span>
            <span class="pos-cuenta">{{ listas.length }}</span>
          </button>
          <button class="pos" :class="{ activa: vista === 'opciones' }" title="Opciones que no van al código" @click="abrir('opciones')">
            <span class="pos-num">＋</span>
            <span class="pos-nombre">Opciones que no van al código</span>
          </button>
          <button class="pos" :class="{ activa: vista === 'reglas' }" title="Reglas entre posiciones" @click="abrir('reglas')">
            <span class="pos-num">⇄</span>
            <span class="pos-nombre">Reglas entre posiciones</span>
            <span class="pos-cuenta">{{ nomenclador?.reglas.length ?? 0 }}</span>
          </button>
          <button class="pos" :class="{ activa: vista === 'historial' }" title="Versiones e historial" @click="abrir('historial')">
            <span class="pos-num">↺</span>
            <span class="pos-nombre">Versiones e historial</span>
          </button>
        </nav>
      </aside>

      <main class="hoja">
        <Transition name="aviso">
          <p v-if="error" class="aviso" role="alert">{{ error }}</p>
        </Transition>
        <p v-if="cargando && !nomenclador" class="cargando">Cargando nomenclador…</p>

        <Transition name="vista" mode="out-in">
          <ListasSubcodigos v-if="vista === 'listas'" v-model="listaId" :reglas-de="reglasDe" @ir-a-posicion="abrir('planilla', $event)" />
          <OpcionesFueraDelCodigo v-else-if="vista === 'opciones'" />
          <ReglasNomenclador v-else-if="vista === 'reglas'" />
          <div v-else-if="vista === 'historial'">
            <VersionesNomenclador />
            <HistorialNomenclador />
          </div>

          <section v-else-if="posicion" :key="posicion.id" class="planilla">
            <header class="pl-cab">
              <span class="pl-num">{{ posicion.numero }}</span>
              <input
                class="pl-titulo"
                :value="posicion.etiqueta"
                aria-label="Nombre de la posición"
                @change="editarPosicion({ etiqueta: ($event.target as HTMLInputElement).value })"
              />
              <div class="segmento" role="group" aria-label="Cuántos códigos se pueden elegir">
                <button :class="{ activo: posicion.seleccion === 'unica' }" :aria-pressed="posicion.seleccion === 'unica'" @click="editarPosicion({ seleccion: 'unica' })">Se elige uno</button>
                <button :class="{ activo: posicion.seleccion === 'multiple' }" :aria-pressed="posicion.seleccion === 'multiple'" @click="editarPosicion({ seleccion: 'multiple' })">Se eligen varios</button>
              </div>
              <label class="switch switch--obligatorio" :title="posicion.obligatorio ? 'Obligatoria: debe completarse para guardar el ítem' : 'Opcional: puede quedar sin seleccionar'">
                <input type="checkbox" :checked="posicion.obligatorio" @change="editarPosicion({ obligatorio: !posicion.obligatorio })" />
                <span class="track"><span class="thumb"></span></span>
                <span class="switch-label">Obligatoria</span>
              </label>
              <label class="switch" :title="posicion.activo ? 'Activa: se ofrece al cotizar' : 'Inactiva: no aparece al cotizar'">
                <input type="checkbox" :checked="posicion.activo" @change="editarPosicion({ activo: !posicion.activo })" />
                <span class="track"><span class="thumb"></span></span>
              </label>
              <button class="borrar" :class="{ armado: borradoArmado }" :title="borradoArmado ? 'Hacé clic de nuevo para confirmar' : 'Elimina esta posición y todos sus códigos del borrador. Hasta que publiques se recupera con Descartar.'" @click="eliminarPosicion">
                {{ borradoArmado ? `¿Eliminar con sus ${posicion.codigos.length} códigos?` : 'Eliminar posición' }}
              </button>
            </header>
            <p v-for="r in reglasDe(posicion.id)" :key="r.texto" class="regla-pos">
              Regla de la posición: <b>{{ r.texto }}</b><template v-if="r.nota"> · {{ r.nota }}</template>
            </p>

            <div class="tabla-wrap">
              <table class="tabla">
                <thead>
                  <tr><th>Código</th><th>Descripción corta</th><th>Texto que sale en la oferta</th><th>Valor</th><th>Sub-códigos</th></tr>
                </thead>
                <tbody>
                  <FilaCodigo
                    v-for="(c, i) in codigosVisibles"
                    :key="c.id"
                    :fila="c"
                    :primera="i === 0 || !!busqueda.trim()"
                    :ultima="i === codigosVisibles.length - 1 || !!busqueda.trim()"
                    :seleccionada="codigoId === c.id"
                    :reglas="reglasDe(c.id)"
                    :guardar="guardarCodigo(c)"
                    :eliminar="() => guardar(() => apiEliminarCodigo(c.id))"
                    @foco="codigoId = c.id"
                    @mover="moverCodigo(i, i + $event)"
                    @arrastre="arrastrado = i"
                    @soltar="soltarEn(i)"
                  >
                    <form v-if="listaNueva?.codigoId === c.id" class="lista-nueva" @submit.prevent="crearLista(c)">
                      <input v-model="listaNueva.nombre" class="field-input" maxlength="100" placeholder="Nombre de la lista" aria-label="Nombre de la nueva lista" @keydown.esc="listaNueva = null" />
                      <button class="btn btn--primary" :disabled="!listaNueva.nombre.trim()">Crear</button>
                    </form>
                    <select v-else class="sel-lista" :value="c.listaSubId ?? ''" aria-label="Lista de sub-códigos" @change="elegirLista(c, ($event.target as HTMLSelectElement).value)">
                      <option value="">Sin sub-códigos</option>
                      <option v-for="l in listas" :key="l.id" :value="l.id">{{ l.nombre }}</option>
                      <option value="nueva">Nueva lista…</option>
                    </select>
                    <button v-if="c.listaSubId" class="ver-subs" @click="editarSubcodigos(c)">
                      Editar {{ listas.find((l) => l.id === c.listaSubId)?.subcodigos.length }} sub-códigos →
                    </button>
                  </FilaCodigo>
                  <tr v-if="!codigosVisibles.length">
                    <td colspan="5" class="vacio">{{ busqueda.trim() ? 'Ningún código de esta posición coincide con la búsqueda.' : posicion.nombreClave === 'modeloBomba' ? 'El modelo de bomba se elige del catálogo de bombas, no de esta lista.' : 'Esta posición todavía no tiene códigos.' }}</td>
                  </tr>
                </tbody>
              </table>
              <AltaCodigo etiqueta="código" :crear="(payload) => guardar(() => apiCrearCodigo(posicion!.id, payload))" />
            </div>

            <Transition name="panel">
              <section v-if="codigo" :key="codigo.id" class="detalle">
                <article class="vista-previa">
                  <h3>Texto de <code>{{ codigo.codigo }}</code> en la oferta</h3>
                  <p v-if="codigo.descripcionComercial" class="texto">
                    <template v-for="(t, i) in tramosDe(codigo.descripcionComercial)" :key="i"><mark v-if="tienePendientes(t)">{{ t }}</mark><template v-else>{{ t }}</template></template>
                  </p>
                  <p v-else class="texto texto--vacio">Sin texto: este código no agrega nada a la oferta.</p>
                </article>
              </section>
            </Transition>
          </section>
        </Transition>
      </main>

    </div>
    <Teleport to="body">
      <Transition name="previa">
        <VistaPreviaOferta v-if="vistaPreviaAbierta && nomenclador" :foco="codigoId" @cerrar="vistaPreviaAbierta = false" />
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.nom { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.cuerpo { flex: 1; min-height: 0; display: flex; }
.riel {
  width: 264px; flex-shrink: 0; display: flex; flex-direction: column; gap: var(--space-3);
  padding: var(--space-4) var(--space-3); background: var(--color-surface); border-right: 1px solid var(--color-neutral-200); overflow-y: auto;
}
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
.pos.apagada { opacity: 0.4; }
.pos--alta { color: var(--color-text-disabled); }
.pos-num { width: 20px; flex-shrink: 0; font-family: var(--font-mono); font-size: var(--font-size-xs); text-align: right; opacity: 0.7; }
.pos-nombre { flex: 1; min-width: 0; }
.pos-cuenta { font-family: var(--font-mono); font-size: var(--font-size-xs); opacity: 0.7; }
.pos-nueva, .lista-nueva { display: flex; gap: 4px; padding: 4px 0; }
.pos-nueva .field-input, .lista-nueva .field-input { flex: 1; min-width: 0; padding: 5px 8px; font-size: var(--font-size-sm); }
.pos-nueva .btn, .lista-nueva .btn { padding: 5px 10px; font-size: var(--font-size-xs); }


.hoja { flex: 1; min-width: 0; overflow: auto; }
.aviso { margin: var(--space-4) var(--space-6) 0; padding: 10px 14px; border-radius: var(--radius-md); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); }
.cargando { padding: var(--space-6); color: var(--color-text-secondary); }
.planilla { padding: var(--space-6); min-width: 760px; }
.pl-cab { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-3); }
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
.switch--obligatorio { display: flex; align-items: center; gap: 6px; }
.switch-label { font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap; user-select: none; }
.borrar {
  padding: 5px 10px; border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-secondary); white-space: nowrap;
  transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter);
}
.borrar:hover { color: var(--color-error); background: var(--color-error-light); }
.borrar:active { transform: scale(0.97); }
.borrar.armado { color: var(--color-error); background: var(--color-error-light); font-weight: 600; }
.regla-pos { margin-bottom: var(--space-3); padding: 6px 10px; border-radius: var(--radius-md); background: var(--color-info-light); color: var(--color-info); font-size: var(--font-size-sm); }

.tabla-wrap { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.tabla { width: 100%; border-collapse: collapse; table-layout: fixed; }
.tabla th {
  padding: 8px; text-align: left; font-size: var(--font-size-xs); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--color-text-secondary); background: var(--color-surface-2); border-bottom: 1px solid var(--color-neutral-300);
}
.tabla th:nth-child(1) { width: 120px; }
.tabla th:nth-child(2) { width: 24%; }
.tabla th:nth-child(4) { width: 70px; }
.tabla th:nth-child(5) { width: 200px; }
.vacio { padding: var(--space-6); text-align: center; color: var(--color-text-secondary); font-size: var(--font-size-sm); }
.sel-lista {
  width: 100%; margin-bottom: 4px; padding: 4px 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm);
  background: var(--color-surface); font-size: var(--font-size-xs); color: var(--color-text-primary);
}

.ver-subs {
  display: block; width: 100%; margin-bottom: 4px; padding: 4px 6px; border-radius: var(--radius-sm); text-align: left;
  font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); background: var(--color-primary-light);
  transition: background 200ms ease, transform 120ms var(--ease-enter);
}
.ver-subs:hover { background: var(--color-accent-light-ui); }
.ver-subs:active { transform: scale(0.98); }
.detalle { display: flex; flex-direction: column; gap: var(--space-4); margin-top: var(--space-4); }
.vista-previa { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.vista-previa { padding: var(--space-4); }
.detalle h3 { font-size: var(--font-size-sm); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-secondary); }
.texto { margin-top: var(--space-3); white-space: pre-line; line-height: 1.6; font-size: var(--font-size-sm); }
.texto--vacio { color: var(--color-text-secondary); }
.texto mark { padding: 0 3px; border-radius: 2px; background: var(--color-warning-light); color: var(--color-warning); font-weight: 600; }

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
.previa-enter-active { transition: opacity 220ms var(--ease-enter); }
.previa-leave-active { transition: opacity 140ms ease; }
.previa-enter-active :deep(.previa) { transition: transform 220ms var(--ease-enter); }
.previa-leave-active :deep(.previa) { transition: transform 140ms ease; }
.previa-enter-from, .previa-leave-to { opacity: 0; }
.previa-enter-from :deep(.previa), .previa-leave-to :deep(.previa) { transform: scale(0.97); }

@media (prefers-reduced-motion: reduce) {
  .vista-enter-active, .vista-leave-active, .panel-enter-active, .panel-leave-active, .previa-enter-active :deep(.previa), .previa-leave-active :deep(.previa),
  .aviso-enter-active, .aviso-leave-active, .pos, .segmento button { transition: none; }
  .vista-enter-from, .panel-enter-from, .aviso-enter-from, .previa-enter-from :deep(.previa), .previa-leave-to :deep(.previa) { transform: none; }
}
</style>
