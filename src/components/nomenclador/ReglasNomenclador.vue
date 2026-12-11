<script setup lang="ts">
import { computed, reactive } from 'vue'
import { apiCrearRegla, apiEliminarRegla } from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'
import type { PosicionNomenclador, ReglaNomenclador } from '@/types'

const { nomenclador, guardar } = useNomencladorAdmin()

const posiciones = computed(() => nomenclador.value?.posiciones ?? [])
const posicionPorId = computed(() => new Map(posiciones.value.map((p) => [p.id, p])))

const nueva = reactive({
  objetivoPosicion: '',
  objetivoCodigo: '',
  objetivoSub: '',
  tipo: 'solo_si' as ReglaNomenclador['tipo'],
  posicionId: '',
  codigos: [] as string[],
  nota: '',
})

function subcodigosDe(posicion: PosicionNomenclador | undefined, codigoId: string) {
  const listaId = posicion?.codigos.find((c) => c.id === codigoId)?.listaSubId
  return nomenclador.value?.listas.find((l) => l.id === listaId)?.subcodigos ?? []
}

const subsObjetivo = computed(() => subcodigosDe(posicionPorId.value.get(nueva.objetivoPosicion), nueva.objetivoCodigo))

/** Códigos de la posición condición; los que tienen sub-códigos se ofrecen también como "FL.150". */
const codigosCondicion = computed(() => {
  const posicion = posicionPorId.value.get(nueva.posicionId)
  return (posicion?.codigos ?? []).flatMap((c) => [
    c.codigo,
    ...subcodigosDe(posicion, c.id).map((s) => `${c.codigo}.${s.codigo}`),
  ])
})

function alternarCodigo(codigo: string) {
  const i = nueva.codigos.indexOf(codigo)
  if (i >= 0) nueva.codigos.splice(i, 1)
  else nueva.codigos.push(codigo)
}

const objetivo = computed(() => {
  if (!nueva.objetivoPosicion) return ''
  if (!nueva.objetivoCodigo) return nueva.objetivoPosicion
  // El id del sub-código lleva guion bajo donde el código tiene espacios.
  return nueva.objetivoSub ? `${nueva.objetivoCodigo}.${nueva.objetivoSub.trim().replace(/ /g, '_')}` : nueva.objetivoCodigo
})

async function agregar() {
  const ok = await guardar(() =>
    apiCrearRegla({
      objetivo: objetivo.value,
      tipo: nueva.tipo,
      posicionId: nueva.posicionId,
      codigos: [...nueva.codigos],
      nota: nueva.nota.trim() || null,
    }),
  )
  if (ok) Object.assign(nueva, { objetivoPosicion: '', objetivoCodigo: '', objetivoSub: '', posicionId: '', codigos: [], nota: '' })
}

function nombreObjetivo(id: string) {
  const [posicionId, ...resto] = id.split('.')
  const posicion = posicionPorId.value.get(posicionId)
  return resto.length ? `${posicion?.etiqueta ?? posicionId} · ${resto.join(' ').replace(/_/g, ' ')}` : posicion?.etiqueta ?? id
}
</script>

<template>
  <section class="reglas">
    <header class="cab">
      <h2>Reglas entre posiciones</h2>
      <p>Definen cuándo una posición, un código o un sub-código aplica según lo elegido en otra posición. Es el "NO APLICA" del Excel.</p>
    </header>

    <ul class="lista">
      <li v-for="r in nomenclador?.reglas" :key="r.id" class="regla">
        <p>
          <b>{{ nombreObjetivo(r.objetivo) }}</b>
          <span class="tipo" :class="r.tipo">{{ r.tipo === 'solo_si' ? 'solo aplica si' : 'no aplica si' }}</span>
          <b>{{ posicionPorId.get(r.posicionId)?.etiqueta }}</b>
          <template v-if="r.codigos.length"> es <code v-for="c in r.codigos" :key="c">{{ c }}</code></template>
          <template v-else> tiene algo elegido</template>
        </p>
        <span v-if="r.nota" class="nota">{{ r.nota }}</span>
        <button class="btn btn--link" @click="guardar(() => apiEliminarRegla(r.id))">Quitar</button>
      </li>
    </ul>

    <form class="nueva card" @submit.prevent="agregar">
      <h3>Nueva regla</h3>
      <div class="linea">
        <select v-model="nueva.objetivoPosicion" class="field-input" aria-label="Posición a la que aplica" @change="nueva.objetivoCodigo = ''; nueva.objetivoSub = ''">
          <option value="" disabled>Posición…</option>
          <option v-for="p in posiciones" :key="p.id" :value="p.id">{{ p.id }} · {{ p.etiqueta }}</option>
        </select>
        <select v-model="nueva.objetivoCodigo" class="field-input" aria-label="Código" :disabled="!nueva.objetivoPosicion" @change="nueva.objetivoSub = ''">
          <option value="">Toda la posición</option>
          <option v-for="c in posicionPorId.get(nueva.objetivoPosicion)?.codigos" :key="c.id" :value="c.id">{{ c.codigo }}</option>
        </select>
        <select v-if="subsObjetivo.length" v-model="nueva.objetivoSub" class="field-input" aria-label="Sub-código">
          <option value="">Todo el código</option>
          <option v-for="s in subsObjetivo" :key="s.id" :value="s.codigo">{{ s.codigo }}</option>
        </select>
        <select v-model="nueva.tipo" class="field-input" aria-label="Tipo de regla">
          <option value="solo_si">solo aplica si</option>
          <option value="no_si">no aplica si</option>
        </select>
        <select v-model="nueva.posicionId" class="field-input" aria-label="Posición condición" @change="nueva.codigos = []">
          <option value="" disabled>Posición…</option>
          <option v-for="p in posiciones" :key="p.id" :value="p.id">{{ p.id }} · {{ p.etiqueta }}</option>
        </select>
      </div>
      <div v-if="nueva.posicionId" class="codigos">
        <span class="ayuda">es alguno de (ninguno marcado = cualquier selección):</span>
        <button v-for="c in codigosCondicion" :key="c" type="button" class="chip" :class="{ activo: nueva.codigos.includes(c) }" :aria-pressed="nueva.codigos.includes(c)" @click="alternarCodigo(c)">{{ c }}</button>
      </div>
      <div class="linea">
        <input v-model="nueva.nota" class="field-input nota-in" maxlength="300" placeholder="Nota que ve quien cotiza (ej. Solo aplica en equipos neumáticos)" />
        <button class="btn btn--primary" :disabled="!objetivo || !nueva.posicionId">Agregar regla</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.reglas { padding: var(--space-6); max-width: 980px; }
.cab h2 { font-size: 18px; }
.cab p { margin-top: 4px; color: var(--color-text-secondary); max-width: 70ch; }
.lista { margin: var(--space-5) 0; border-top: 1px solid var(--color-neutral-200); }
.regla { display: flex; align-items: center; gap: 12px; padding: 10px 4px; border-bottom: 1px solid var(--color-neutral-200); }
.regla p { flex: 1; line-height: 1.6; }
.regla code { margin-left: 4px; padding: 1px 6px; border-radius: var(--radius-sm); background: var(--color-neutral-100); font-size: var(--font-size-sm); }
.tipo { margin: 0 6px; padding: 1px 7px; border-radius: var(--radius-sm); font-size: var(--font-size-xs); font-weight: 600; }
.tipo.solo_si { background: var(--color-info-light); color: var(--color-info); }
.tipo.no_si { background: var(--color-error-light); color: var(--color-error); }
.nota { font-size: var(--font-size-sm); color: var(--color-text-secondary); max-width: 30ch; }
.nueva { padding: var(--space-4); display: grid; gap: 10px; }
.nueva h3 { font-size: var(--font-size-base); }
.linea { display: flex; flex-wrap: wrap; gap: 8px; }
.linea select { min-width: 150px; }
.nota-in { flex: 1; min-width: 240px; }
.codigos { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ayuda { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.chip {
  padding: 4px 10px; border-radius: var(--radius-full); border: 1.5px solid var(--color-neutral-300);
  font-family: var(--font-mono); font-size: var(--font-size-xs); background: var(--color-surface);
  transition: background 150ms ease, color 150ms ease, border-color 150ms ease, transform 120ms var(--ease-enter);
}
.chip:active { transform: scale(0.97); }
.chip.activo { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
@media (prefers-reduced-motion: reduce) { .chip { transition: none; } }
</style>
