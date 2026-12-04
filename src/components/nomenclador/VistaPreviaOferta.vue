<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { apiVistaPreviaNomenclador } from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import PdfDocument from '@/components/pdf/PdfDocument.vue'
import { fechaLarga } from '@/domain/cotizacion.js'
import { alternar, depurar, estaElegido, idsElegidos, reglaQueExcluye, type Opciones } from '@/domain/nomenclador'
import type { OpcionSistemaApi, VistaPreviaNomenclador } from '@/types'

/** `foco`: código que se está editando en la planilla; la vista previa lo incluye en el ejemplo. */
const props = defineProps<{ foco: string | null }>()
const emit = defineEmits<{ cerrar: [] }>()

const { borrador } = useNomencladorAdmin()

const opciones = ref<Opciones>({})
const vista = shallowRef<VistaPreviaNomenclador | null>(null)
const armando = shallowRef(false)
const escala = shallowRef(0.75)
const pdfDoc = ref<{ totalPaginas: number } | null>(null)
const botonCerrar = ref<HTMLButtonElement | null>(null)
onMounted(() => botonCerrar.value?.focus())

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
  { immediate: true },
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
  },
  { immediate: true },
)

/** El mismo documento que ve quien cotiza, con un solo ítem armado con el borrador. */
const documento = computed(() => ({
  meta: {
    ciudad: 'Buenos Aires', fechaTexto: fechaLarga(new Date().toISOString().slice(0, 10)), cliente: 'Cliente de ejemplo',
    contacto: '', refInterna: 'VISTA PREVIA', prNumero: '', proyecto: '', tipoDocumento: 'OFERTA TÉCNICA',
  },
  tipoPropuesta: 'firme',
  unidades: { presion: 'bar', caudal: 'lh' },
  intro: '',
  condiciones: { lista: [], equipos: [] },
  textoPuente: '',
  items: [{
    id: 0, etiqueta: 'ITEM 1', titulo: 'SISTEMA DE DOSIFICACIÓN', codigo: vista.value?.codigo ?? '', intro: '', cantidad: 1,
    tag: '', detalle: '', svgKey: null, equipos: [],
    bloques: (vista.value?.secciones ?? []).map((s) => ({
      id: s.posicionId, titulo: s.titulo, incluido: true, activado: true, parrafos: s.parrafos, bullets: [], tabla: null, flags: [], detalle: '',
    })),
  }],
  notas: [],
  hayDesvios: false,
  garantia: '',
  comercial: { incluir: false, precios: {}, lineas: [] },
}))
const paginas = computed(() => pdfDoc.value?.totalPaginas ?? 2)
const alturaEscalada = computed(() => `calc(${paginas.value} * 1123px * var(--s) + ${(paginas.value - 1) * 20}px)`)
</script>

<template>
  <div class="fondo" @click.self="emit('cerrar')" @keydown.esc="emit('cerrar')">
    <div class="previa" role="dialog" aria-modal="true" aria-label="Vista previa de la oferta">
      <aside class="ejemplo">
        <p class="step-eyebrow">Combinación de ejemplo</p>
        <p class="pista">Elegí qué lleva el sistema para ver cómo queda la oferta. Usa el borrador actual, incluso lo que todavía no publicaste.</p>
        <div class="campos">
        <div v-for="p in posiciones" :key="p.id" class="campo">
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
      </aside>

      <section class="doc">
        <header class="doc-cab">
          <code class="codigo" :class="{ armando }">{{ vista?.codigo || '—' }}</code>
          <div class="zoom" role="group" aria-label="Zoom">
            <button v-for="z in [0.55, 0.75, 1]" :key="z" class="zoom-btn" :class="{ activo: escala === z }" @click="escala = z">{{ Math.round(z * 100) }}%</button>
          </div>
          <button ref="botonCerrar" class="btn btn--ghost" @click="emit('cerrar')">Cerrar</button>
        </header>
        <div class="doc-cuerpo">
          <div class="escala-fuera" :style="{ height: alturaEscalada, '--s': escala }">
            <div class="escala-dentro"><PdfDocument ref="pdfDoc" :cotizacion="documento" /></div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.fondo { position: fixed; inset: 0; z-index: 1000; display: flex; padding: var(--space-5); background: rgba(22, 27, 38, 0.5); }
.previa { flex: 1; min-width: 0; display: flex; overflow: hidden; background: var(--color-surface); border-radius: var(--radius-xl); box-shadow: var(--shadow-xl); }
.ejemplo { width: 300px; flex-shrink: 0; overflow-y: auto; padding: var(--space-5); border-right: 1px solid var(--color-neutral-200); }
.pista { margin: 4px 0 var(--space-4); font-size: var(--font-size-xs); line-height: 1.45; color: var(--color-text-secondary); }
.campos { display: flex; flex-direction: column; gap: 10px; }
.campo-nombre { display: block; margin-bottom: 3px; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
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

.doc { flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--color-neutral-200); }
.doc-cab { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-5); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); }
.codigo { flex: 1; min-width: 0; font-size: var(--font-size-sm); font-weight: 600; word-break: break-word; transition: opacity 150ms ease; }
.codigo.armando { opacity: 0.5; }
.zoom { display: inline-flex; gap: 2px; background: var(--color-neutral-200); padding: 3px; border-radius: var(--radius-md); }
.zoom-btn { padding: 5px 10px; border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 500; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease; }
.zoom-btn.activo { background: var(--color-surface); color: var(--color-text-primary); box-shadow: var(--shadow-sm); }
.doc-cuerpo { flex: 1; overflow: auto; padding: var(--space-6); }
.escala-fuera { width: calc(794px * var(--s)); margin: 0 auto; position: relative; }
.escala-dentro { position: absolute; top: 0; left: 0; transform: scale(var(--s)); transform-origin: top left; width: 794px; pointer-events: none; transition: transform 200ms var(--ease-move); }
.escala-dentro :deep(.pdf-page) { box-shadow: 0 6px 28px rgba(22, 27, 38, 0.18); margin-bottom: 20px; }

@media (prefers-reduced-motion: reduce) {
  .chip, .codigo, .escala-dentro { transition: none; }
}
</style>
