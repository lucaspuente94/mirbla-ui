<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue'
import { apiActualizarValorEje, apiCrearValorEje, apiEliminarValorEje, apiGetEjes } from '@/api/admin'
import { useCatalogoStore } from '@/stores/catalogo'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'

interface Valor {
  id: string
  etiqueta: string
  codigoCorto: string | null
  textoComercial: string | null
  textoDraft: boolean
  subCodigo: string | null
  condicion: Record<string, string> | null
  orden: number
}
interface Opcion {
  id: string
  nombre: string
  valores: Valor[]
}

const catalogo = useCatalogoStore()
const { nomenclador } = useNomencladorAdmin()

const opciones = ref<Opcion[]>([])
const cargando = shallowRef(true)
const error = shallowRef('')
const guardadoId = shallowRef<string | null>(null)
const borradoArmado = shallowRef<string | null>(null)
const nuevo = reactive<Record<string, { codigo: string; etiqueta: string; texto: string }>>({})

/** Productos que se cotizan con el nomenclador y las opciones propias que cada uno suma. */
const productosPorOpcion = computed(() => {
  const posiciones = new Set((nomenclador.value?.posiciones ?? []).map((p) => p.nombreClave))
  const usos = new Map<string, string[]>()
  for (const p of catalogo.plantillas as unknown as { nombre: string; usaNomenclador?: boolean; ejes?: string[] }[]) {
    if (!p.usaNomenclador) continue
    for (const ejeId of p.ejes ?? []) {
      if (!posiciones.has(ejeId)) usos.set(ejeId, [...(usos.get(ejeId) ?? []), p.nombre])
    }
  }
  return usos
})
const visibles = computed(() => opciones.value.filter((o) => productosPorOpcion.value.has(o.id)))

async function cargar() {
  error.value = ''
  try {
    const [{ data }] = await Promise.all([apiGetEjes(), catalogo.cargar()])
    opciones.value = data as Opcion[]
    for (const o of opciones.value) nuevo[o.id] ??= { codigo: '', etiqueta: '', texto: '' }
  } catch {
    error.value = 'No se pudieron cargar las opciones.'
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

function cuerpo(v: Valor) {
  return {
    id: v.id,
    etiqueta: v.etiqueta,
    codigoCorto: v.codigoCorto,
    textoComercial: v.textoComercial || null,
    textoDraft: v.textoDraft,
    subCodigo: v.subCodigo,
    condicion: v.condicion,
    orden: v.orden,
  }
}

async function guardar(opcion: Opcion, v: Valor) {
  if (!v.etiqueta.trim()) return
  error.value = ''
  try {
    await apiActualizarValorEje(opcion.id, v.id, cuerpo(v))
    guardadoId.value = v.id
    setTimeout(() => guardadoId.value === v.id && (guardadoId.value = null), 1600)
  } catch {
    error.value = `No se pudo guardar "${v.etiqueta}".`
  }
}

async function agregar(opcion: Opcion) {
  const alta = nuevo[opcion.id]
  const codigo = alta.codigo.trim().toUpperCase().replace(/\s+/g, '_')
  if (!codigo || !alta.etiqueta.trim()) return
  const id = `${opcion.id}:${codigo}`
  // El servidor pisa el valor existente si el id se repite.
  if (opcion.valores.some((v) => v.id === id)) {
    error.value = `Ya hay un valor con el código ${codigo} en "${opcion.nombre}".`
    return
  }
  error.value = ''
  try {
    await apiCrearValorEje(opcion.id, {
      id,
      etiqueta: alta.etiqueta.trim(),
      codigoCorto: codigo,
      textoComercial: alta.texto.trim() || null,
      textoDraft: false,
      subCodigo: null,
      condicion: null,
      orden: opcion.valores.length,
    })
    Object.assign(alta, { codigo: '', etiqueta: '', texto: '' })
    await cargar()
  } catch {
    error.value = `No se pudo agregar "${alta.etiqueta}".`
  }
}

/** Borrar pide un segundo clic; si no llega en unos segundos se desarma. */
async function borrar(opcion: Opcion, v: Valor) {
  if (borradoArmado.value !== v.id) {
    borradoArmado.value = v.id
    setTimeout(() => borradoArmado.value === v.id && (borradoArmado.value = null), 3000)
    return
  }
  borradoArmado.value = null
  try {
    await apiEliminarValorEje(opcion.id, v.id)
    await cargar()
  } catch {
    error.value = `No se pudo borrar "${v.etiqueta}".`
  }
}
</script>

<template>
  <div class="fuera">
    <h2>Opciones que no van al código</h2>
    <p class="ayuda">
      Se eligen al cotizar junto con las posiciones, pero no forman parte del código BT.0001: solo imprimen su texto en la oferta.
      Lo que cambies acá queda guardado en el momento; no pasa por "Publicar".
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="cargando" class="vacio">Cargando…</p>
    <p v-else-if="!visibles.length" class="vacio">Ningún producto con nomenclador tiene opciones propias.</p>

    <section v-for="o in visibles" :key="o.id" class="opcion">
      <header class="opcion-cab">
        <h3>{{ o.nombre }}</h3>
        <span class="uso">La usa: {{ productosPorOpcion.get(o.id)?.join(', ') }}</span>
      </header>
      <div class="tabla-wrap">
        <table class="tabla">
          <thead>
            <tr><th>Código</th><th>Nombre al cotizar</th><th>Texto que sale en la oferta</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="v in o.valores" :key="v.id">
              <td><code class="cod">{{ v.codigoCorto ?? v.id }}</code></td>
              <td><textarea v-model="v.etiqueta" rows="2" aria-label="Nombre al cotizar" @change="guardar(o, v)"></textarea></td>
              <td><textarea v-model="v.textoComercial" rows="2" aria-label="Texto que sale en la oferta" @change="guardar(o, v)"></textarea></td>
              <td class="c-acc">
                <Transition name="tick"><span v-if="guardadoId === v.id" class="tick" role="status">Guardado</span></Transition>
                <button class="ico" :class="{ armado: borradoArmado === v.id }" :title="borradoArmado === v.id ? 'Clic de nuevo para borrar' : 'Borrar'" @click="borrar(o, v)">
                  {{ borradoArmado === v.id ? '¿Borrar?' : '×' }}
                </button>
              </td>
            </tr>
            <tr v-if="!o.valores.length"><td colspan="4" class="vacio">Todavía no tiene valores.</td></tr>
          </tbody>
        </table>
        <form class="alta" @submit.prevent="agregar(o)">
          <input v-model="nuevo[o.id].codigo" class="field-input field-input--mono a-cod" maxlength="40" placeholder="Código" :aria-label="`Código del nuevo valor de ${o.nombre}`" />
          <input v-model="nuevo[o.id].etiqueta" class="field-input a-nom" placeholder="Nombre al cotizar" />
          <input v-model="nuevo[o.id].texto" class="field-input a-txt" placeholder="Texto que sale en la oferta (se puede completar después)" />
          <button class="btn btn--primary" :disabled="!nuevo[o.id].codigo.trim() || !nuevo[o.id].etiqueta.trim()">Agregar</button>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.fuera h2 { font-size: 18px; }
.ayuda { margin: 4px 0 var(--space-4); max-width: 72ch; font-size: var(--font-size-xs); line-height: 1.45; color: var(--color-text-secondary); }
.error { margin-bottom: var(--space-3); font-size: var(--font-size-sm); font-weight: 600; color: var(--color-error); }
.vacio { padding: var(--space-6); text-align: center; color: var(--color-text-secondary); font-size: var(--font-size-sm); }

.opcion { margin-bottom: var(--space-6); }
.opcion-cab { display: flex; align-items: baseline; gap: var(--space-3); margin-bottom: var(--space-2); }
.opcion-cab h3 { font-size: var(--font-size-md); font-weight: 600; }
.uso { font-size: var(--font-size-xs); color: var(--color-text-secondary); }

.tabla-wrap { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-lg); overflow: hidden; }
.tabla { width: 100%; border-collapse: collapse; table-layout: fixed; }
.tabla th { padding: 8px 10px; text-align: left; font-size: 10.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-secondary); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.tabla th:nth-child(1) { width: 120px; }
.tabla th:nth-child(2) { width: 28%; }
.tabla th:nth-child(4) { width: 120px; }
.tabla td { padding: 6px 10px; vertical-align: top; border-bottom: 1px solid var(--color-neutral-100); }
.cod { display: inline-block; padding-top: 6px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 600; }
.tabla textarea { width: 100%; padding: 6px 8px; border: 1px solid transparent; border-radius: var(--radius-md); background: transparent; font: inherit; font-size: var(--font-size-sm); line-height: 1.4; resize: vertical; transition: border-color 200ms ease, background 200ms ease; }
.tabla textarea:hover { border-color: var(--color-neutral-200); }
.tabla textarea:focus { outline: none; border-color: var(--color-primary); background: var(--color-surface); }

.c-acc { text-align: right; white-space: nowrap; }
.tick { margin-right: 8px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-success); }
.ico { min-width: 26px; height: 26px; padding: 0 6px; border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-secondary); transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter); }
.ico:hover { background: #FEE2E2; color: var(--color-error); }
.ico:active { transform: scale(0.96); }
.ico.armado { background: var(--color-error); color: #fff; font-weight: 700; }

.alta { display: flex; gap: 8px; padding: 10px 8px; background: var(--color-surface-2); border-top: 1px solid var(--color-neutral-200); }
.a-cod { width: 110px; text-transform: uppercase; }
.a-nom { flex: 1; min-width: 0; }
.a-txt { flex: 2; min-width: 0; }

.tick-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.tick-leave-active { transition: opacity 120ms ease-out; }
.tick-enter-from { opacity: 0; transform: translateY(2px); }
.tick-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .tick-enter-active, .tick-leave-active, .ico, .tabla textarea { transition: none; }
  .tick-enter-from { transform: none; }
}
</style>
