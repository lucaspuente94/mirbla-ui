<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { apiVistaPreviaNomenclador } from '@/api/admin'
import { tienePendientes, tramosDe, useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import { alternar, depurar, estaElegido, idsElegidos, reglaQueExcluye, type Opciones } from '@/domain/nomenclador'
import type { OpcionSistemaApi, VistaPreviaNomenclador } from '@/types'

/** `foco`: código que se está editando en la planilla; la vista previa lo incluye en el ejemplo. */
const props = defineProps<{ posicionId: string; foco: string | null }>()

const { borrador } = useNomencladorAdmin()

const opciones = ref<Opciones>({})
const vista = shallowRef<VistaPreviaNomenclador | null>(null)
const armando = shallowRef(false)
const hoja = ref<HTMLElement | null>(null)

const posiciones = computed(() => borrador.value.posiciones.filter((p) => p.hijos.length))

/** Un código con sub-códigos se elige por su primer sub-código, igual que en el configurador. */
const hojaDe = (codigo: OpcionSistemaApi) => codigo.hijos[0] ?? codigo

function ejemploInicial(): Opciones {
  let ejemplo: Opciones = {}
  for (const posicion of posiciones.value) {
    const primero = posicion.hijos.map(hojaDe).find((nodo) => !reglaQueExcluye(borrador.value, nodo, ejemplo))
    if (primero && posicion.nombreClave) ejemplo = { ...ejemplo, [posicion.nombreClave]: primero.id }
  }
  return ejemplo
}

function elegir(posicion: OpcionSistemaApi, id: string) {
  const clave = posicion.nombreClave!
  const siguiente = { ...opciones.value }
  if (id) siguiente[clave] = id
  else delete siguiente[clave]
  opciones.value = depurar(borrador.value, siguiente)
}

function alternarCodigo(posicion: OpcionSistemaApi, codigo: OpcionSistemaApi) {
  const nodo = estaElegido(opciones.value, posicion.nombreClave!, codigo.id) ? codigo : hojaDe(codigo)
  opciones.value = depurar(borrador.value, alternar(borrador.value, opciones.value, posicion.nombreClave!, nodo))
}

watch(
  () => borrador.value.posiciones,
  () => {
    // Tras editar, los ids elegidos pueden haber dejado de existir (renombre, baja).
    const vigentes: Opciones = {}
    for (const [clave, valor] of Object.entries(opciones.value)) {
      const ids = idsElegidos(valor).filter((id) => borrador.value.porId.has(id))
      if (ids.length) vigentes[clave] = ids.join(',')
    }
    opciones.value = Object.keys(vigentes).length ? vigentes : ejemploInicial()
  },
  { immediate: true },
)

watch(
  () => props.foco,
  (id) => {
    const codigo = id ? borrador.value.porId.get(id) : null
    const posicion = codigo?.padreId ? borrador.value.porId.get(codigo.padreId) : null
    if (!codigo || !posicion?.nombreClave || estaElegido(opciones.value, posicion.nombreClave, codigo.id)) return
    opciones.value = alternar(borrador.value, opciones.value, posicion.nombreClave, hojaDe(codigo))
  },
)

watch(
  [opciones, () => borrador.value.posiciones],
  async () => {
    armando.value = true
    try {
      vista.value = (await apiVistaPreviaNomenclador(opciones.value)).data
    } finally {
      armando.value = false
    }
    await nextTick()
    hoja.value?.querySelector('.seccion--activa')?.scrollIntoView({ block: 'nearest' })
  },
  { immediate: true },
)

watch(
  () => props.posicionId,
  () => hoja.value?.querySelector('.seccion--activa')?.scrollIntoView({ block: 'nearest' }),
  { flush: 'post' },
)
</script>

<template>
  <aside class="previa" aria-label="Vista previa de la oferta">
    <header class="cab">
      <p class="step-eyebrow">Así sale en la oferta</p>
      <code class="codigo" :class="{ armando }">{{ vista?.codigo || '—' }}</code>
      <p class="pista">Con el borrador actual y la combinación de ejemplo de abajo.</p>
    </header>

    <div ref="hoja" class="hoja">
      <TransitionGroup name="sec">
        <section v-for="s in vista?.secciones" :key="s.posicionId" class="seccion" :class="{ 'seccion--activa': s.posicionId === posicionId }">
          <h4>{{ s.titulo }}</h4>
          <p v-for="(parrafo, i) in s.parrafos" :key="i">
            <template v-for="(t, j) in tramosDe(parrafo)" :key="j"><mark v-if="tienePendientes(t)">{{ t }}</mark><template v-else>{{ t }}</template></template>
          </p>
        </section>
      </TransitionGroup>
      <p v-if="vista && !vista.secciones.length" class="vacia">Con esta combinación ningún código agrega texto.</p>
    </div>

    <details class="ejemplo" open>
      <summary>Combinación de ejemplo</summary>
      <div class="campos">
        <div v-for="p in posiciones" :key="p.id" class="campo" :class="{ 'campo--activo': p.id === posicionId }">
          <span class="campo-nombre"><b>{{ p.posicion }}</b> {{ p.etiqueta }}</span>
          <div v-if="p.seleccion === 'multiple'" class="chips">
            <button
              v-for="c in p.hijos"
              :key="c.id"
              class="chip"
              :class="{ on: estaElegido(opciones, p.nombreClave!, c.id) }"
              :disabled="!!reglaQueExcluye(borrador, c, opciones)"
              :aria-pressed="estaElegido(opciones, p.nombreClave!, c.id)"
              @click="alternarCodigo(p, c)"
            >{{ c.codigo }}</button>
          </div>
          <select v-else :value="opciones[p.nombreClave!] ?? ''" :aria-label="p.etiqueta" @change="elegir(p, ($event.target as HTMLSelectElement).value)">
            <option value="">— sin elegir —</option>
            <template v-for="c in p.hijos" :key="c.id">
              <option v-if="!c.hijos.length" :value="c.id" :disabled="!!reglaQueExcluye(borrador, c, opciones)">{{ c.codigo }}</option>
              <option v-for="s in c.hijos" :key="s.id" :value="s.id" :disabled="!!reglaQueExcluye(borrador, s, opciones)">{{ c.codigo }} · {{ s.codigo }}</option>
            </template>
          </select>
        </div>
      </div>
    </details>
  </aside>
</template>

<style scoped>
.previa { display: flex; flex-direction: column; min-height: 0; height: 100%; background: var(--color-surface); border-left: 1px solid var(--color-neutral-200); }
.cab { padding: var(--space-4); border-bottom: 1px solid var(--color-neutral-200); }
.codigo { display: block; font-size: var(--font-size-sm); font-weight: 600; line-height: 1.5; word-break: break-word; transition: opacity 150ms ease; }
.codigo.armando { opacity: 0.5; }
.pista { margin-top: 4px; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.hoja { flex: 1; min-height: 120px; overflow-y: auto; padding: var(--space-4); }
.seccion { padding: 8px 10px; margin: 0 -10px 4px; border-left: 2px solid transparent; border-radius: var(--radius-sm); transition: background 200ms ease, border-color 200ms ease; }
.seccion--activa { background: var(--color-primary-light); border-left-color: var(--color-primary); }
.seccion h4 { font-size: var(--font-size-xs); font-weight: 700; letter-spacing: 0.05em; margin-bottom: 4px; }
.seccion p { font-size: var(--font-size-sm); line-height: 1.55; white-space: pre-line; }
.seccion p + p { margin-top: 4px; }
.seccion mark { padding: 0 3px; border-radius: 2px; background: var(--color-warning-light); color: var(--color-warning); font-weight: 600; }
.vacia { color: var(--color-text-secondary); font-size: var(--font-size-sm); }
.ejemplo { border-top: 1px solid var(--color-neutral-200); max-height: 42%; overflow-y: auto; }
.ejemplo summary { padding: 10px var(--space-4); font-size: var(--font-size-xs); font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-secondary); cursor: pointer; }
.campos { padding: 0 var(--space-4) var(--space-4); display: flex; flex-direction: column; gap: 8px; }
.campo-nombre { display: block; margin-bottom: 3px; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.campo--activo .campo-nombre { color: var(--color-primary); font-weight: 600; }
.campo-nombre b { font-family: var(--font-mono); margin-right: 4px; }
.campo select { width: 100%; padding: 5px 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-sm); background: var(--color-surface); font-size: var(--font-size-sm); }
.chips { display: flex; flex-wrap: wrap; gap: 4px; }
.chip {
  padding: 3px 8px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-full); font-family: var(--font-mono); font-size: var(--font-size-xs);
  transition: background 200ms ease, color 200ms ease, border-color 200ms ease, transform 120ms var(--ease-enter);
}
.chip:active:not(:disabled) { transform: scale(0.96); }
.chip.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
.chip:disabled { opacity: 0.35; cursor: not-allowed; }

.sec-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.sec-leave-active { transition: opacity 120ms ease; position: absolute; }
.sec-move { transition: transform 240ms var(--ease-move); }
.sec-enter-from { opacity: 0; transform: translateY(6px); }
.sec-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .sec-enter-active, .sec-leave-active, .sec-move, .seccion, .chip, .codigo { transition: none; }
  .sec-enter-from { transform: none; }
}
</style>
