<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useCatalogoStore } from '@/stores/catalogo'

const props = defineProps({
  item: { type: Object, required: true },
  resuelto: { type: Object, required: true },
  index: { type: Number, required: true },
  total: { type: Number, required: true },
  moneda: { type: String, default: 'USD' },
  precio: { type: Number, default: null },
  padre: { type: String, default: '' },
})
const emit = defineEmits(['editar', 'duplicar', 'eliminar', 'mover', 'toggleBloque', 'reintentar', 'update:precio'])

const authStore = useAuthStore()
const catalogoStore = useCatalogoStore()
const abierto = ref(false)
const badges = computed(() => {
  const { bomba, cantidad } = props.item
  return [
    bomba && { tipo: 'bomba', texto: `${bomba.modeloId} ${bomba.cabezal} ${bomba.golpes}` },
    cantidad > 1 && { tipo: 'cantidad', texto: `×${cantidad}` },
  ].filter(Boolean)
})
const tipo = computed(() => {
  const tipoId = catalogoStore.plantillaPorId(props.item.plantillaId)?.tipoId
  return catalogoStore.arbolParaNavegacion().find((t) => t.id === tipoId) ?? null
})
const relacion = computed(() => props.item.relacion?.tipo ?? 'principal')
const bloquesIncluidos = computed(() => props.resuelto.bloques.filter((b) => b.incluido).length)
const textosEditados = computed(() => props.item.textosEditados ?? {})
const cantTextosEditados = computed(() => Object.keys(textosEditados.value).length)
function bloqueEsEditado(bloqueId) { return !!textosEditados.value[bloqueId] }
</script>

<template>
  <article class="card" :class="[`card--${relacion}`]" :style="{ '--tipo': tipo?.color }">
    <div class="card-main">
      <button class="card-toggle" @click="abierto = !abierto" :aria-expanded="abierto" :aria-label="abierto ? 'Contraer secciones' : 'Ver secciones'">
        <svg viewBox="0 0 16 16" fill="none" class="chev" :class="{ abierto }" aria-hidden="true"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>

      <div class="card-num">
        <span class="etiqueta">{{ resuelto.etiqueta }}</span>
        <span v-if="relacion !== 'principal'" class="rel" :class="`rel--${relacion}`">{{ relacion }}<template v-if="padre"> del {{ padre }}</template></span>
      </div>

      <div class="card-body" @dblclick="emit('editar')">
        <h3 class="card-titulo">{{ resuelto.titulo }}</h3>
        <div class="card-meta">
          <span class="tipo-pill">{{ tipo?.nombre }}</span>
          <code v-if="resuelto.codigo" class="codigo">{{ resuelto.codigo }}</code>
        </div>
        <div class="badges">
          <span v-for="(b, i) in badges" :key="i" class="badge" :class="`badge--${b.tipo}`">{{ b.texto }}</span>
          <span class="badge badge--bloques">{{ bloquesIncluidos }} secciones</span>
          <span v-if="cantTextosEditados > 0" class="badge badge--editado" :title="`${cantTextosEditados} ${cantTextosEditados === 1 ? 'sección con texto editado' : 'secciones con texto editado'}`">✎ {{ cantTextosEditados }} editado{{ cantTextosEditados > 1 ? 's' : '' }}</span>
        </div>
        <TransitionGroup name="aviso" tag="ul" class="avisos">
          <li v-if="item.errorGuardado" key="error" class="aviso aviso--error" role="alert">
            <span>No se guardó: {{ item.errorGuardado }}</span>
            <button class="aviso-btn" @click="emit('reintentar')">Reintentar</button>
          </li>
          <li v-for="aviso in resuelto.avisos" :key="aviso" class="aviso">{{ aviso }}</li>
        </TransitionGroup>
      </div>

      <div v-if="!authStore.esTecnico" class="card-precio" :class="{ 'card-precio--vacio': precio == null }">
        <span class="precio-moneda">{{ moneda }}</span>
        <input type="number" min="0" step="10" :value="precio ?? ''" @input="emit('update:precio', $event.target.value === '' ? null : Number($event.target.value))" placeholder="a cotizar" :aria-label="`Precio unitario de ${resuelto.etiqueta}`" />
        <span v-if="item.cantidad > 1 && precio != null" class="precio-sub">× {{ item.cantidad }}</span>
      </div>

      <button class="btn-conf" @click="emit('editar')">Configurar</button>

      <div class="card-actions">
        <button class="ib" @click="emit('mover', -1)" :disabled="index === 0" aria-label="Subir" title="Subir"><svg viewBox="0 0 16 16" fill="none"><path d="M8 12V4M5 7l3-3 3 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="ib" @click="emit('mover', 1)" :disabled="index === total - 1" aria-label="Bajar" title="Bajar"><svg viewBox="0 0 16 16" fill="none"><path d="M8 4v8M5 9l3 3 3-3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="ib" @click="emit('duplicar')" aria-label="Duplicar" title="Duplicar"><svg viewBox="0 0 16 16" fill="none"><rect x="5" y="5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 11V4a1 1 0 011-1h7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
        <button class="ib ib--danger" @click="emit('eliminar')" aria-label="Eliminar" title="Eliminar"><svg viewBox="0 0 16 16" fill="none"><path d="M3 4h10M6 4V3h4v1M5 4l.5 9h5L11 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
    </div>

    <Transition name="bloques">
      <ul v-if="abierto" class="bloques">
        <li v-for="b in resuelto.bloques" :key="b.id" class="bloque" :class="{ off: !b.incluido }">
          <label class="switch">
            <input type="checkbox" :checked="b.incluido" @change="emit('toggleBloque', b.id)" />
            <span class="track"><span class="thumb"></span></span>
          </label>
          <span class="bloque-nombre">{{ b.titulo.replace(/, compuesta por:|:$/, '') }}</span>
          <span v-if="b.flags.includes('confirmar')" class="flag">a confirmar</span>
          <span v-if="b.detalle" class="flag flag--detalle">detalle</span>
          <span v-if="bloqueEsEditado(b.id)" class="flag flag--editado">texto editado</span>
          <span class="bloque-count">{{ b.bullets.length ? `${b.bullets.length} ítems` : `${b.parrafos.length} párr.` }}</span>
        </li>
        <li v-if="resuelto.equipos.length" class="bloque bloque--info">
          <span class="bloque-nombre">Tabla de equipos cubiertos</span>
          <span class="bloque-count">{{ resuelto.equipos.length }} filas</span>
        </li>
        <li v-if="item.detalle" class="bloque bloque--info">
          <span class="bloque-nombre bloque-nombre--detalle">“{{ item.detalle }}”</span>
        </li>
      </ul>
    </Transition>
  </article>
</template>

<style scoped>
.card { background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-left: 3px solid var(--tipo, var(--color-primary)); border-radius: var(--radius-lg); overflow: hidden; transition: box-shadow 200ms ease, border-color 200ms ease; }
.card:hover { box-shadow: var(--shadow-md); }
.card--alternativa { margin-left: 28px; border-left-style: dashed; border-left-color: var(--color-alternativa); }
.card--opcional { margin-left: 28px; border-left-style: dotted; border-left-color: var(--color-opcional); }
.card--alternativa .etiqueta { color: var(--color-alternativa); }
.card--opcional .etiqueta { color: var(--color-opcional); }

.card-main { display: grid; grid-template-columns: auto auto 1fr auto auto auto; align-items: flex-start; gap: var(--space-3); padding: var(--space-3) var(--space-4); }

.card-precio { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--color-neutral-300); border-radius: var(--radius-md); padding: 0 10px; background: var(--color-surface); transition: border-color 150ms ease, box-shadow 150ms ease; margin-top: 2px; }
.card-precio:focus-within { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.card-precio--vacio { border-style: dashed; }
.precio-moneda { font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; color: var(--color-text-disabled); }
.card-precio input { width: 96px; padding: 6px 0; border: none; outline: none; text-align: right; font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 600; background: transparent; font-variant-numeric: tabular-nums; color: var(--color-text-primary); }
.card-precio input::placeholder { font-family: var(--font-family); font-weight: 400; font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.card-precio input::-webkit-outer-spin-button, .card-precio input::-webkit-inner-spin-button { -webkit-appearance: none; }
.precio-sub { font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-secondary); white-space: nowrap; }
.card-toggle { width: 28px; height: 28px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-neutral-400); transition: background 150ms ease, color 150ms ease; margin-top: 2px; }
.card-toggle:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.chev { width: 16px; height: 16px; transition: transform 200ms cubic-bezier(0.25, 1, 0.5, 1); }
.chev.abierto { transform: rotate(90deg); }

.card-num { display: flex; flex-direction: column; gap: 2px; min-width: 64px; padding-top: 4px; }
.etiqueta { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); letter-spacing: 0.03em; white-space: nowrap; }
.rel { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; padding: 2px 6px; border-radius: var(--radius-sm); white-space: nowrap; align-self: flex-start; }
.rel--alternativa { color: var(--color-alternativa); background: var(--color-alternativa-light); }
.rel--opcional { color: var(--color-opcional); background: var(--color-opcional-light); }

.card-body { min-width: 0; display: flex; flex-direction: column; gap: 6px; cursor: default; }
.card-titulo { font-size: var(--font-size-sm); font-weight: 700; color: var(--color-text-primary); line-height: 1.35; }
.card-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tipo-pill { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--tipo, var(--color-primary)); }
.codigo { font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-secondary); background: var(--color-neutral-100); padding: 1px 6px; border-radius: 4px; }

.badges { display: flex; flex-wrap: wrap; gap: 4px; }
.badge { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: var(--radius-full); background: var(--color-neutral-100); color: var(--color-text-secondary); }
.badge--bomba { background: var(--color-primary-light); color: var(--color-primary); font-family: var(--font-mono); }
.badge--cantidad { background: var(--color-warning-light); color: var(--color-warning); }
.badge--equipos { background: var(--color-success-light); color: var(--color-success); }
.badge--bloques { background: transparent; border: 1px dashed var(--color-neutral-300); }
.badge--editado { background: #FFF3CD; color: #92650A; border: 1px solid #F5C842; font-weight: 700; }

.avisos { display: flex; flex-direction: column; gap: 4px; list-style: none; padding: 0; margin: 0; }
.aviso { display: flex; align-items: center; gap: 8px; font-size: var(--font-size-xs); color: var(--color-warning); background: var(--color-warning-light); padding: 4px 8px; border-radius: var(--radius-md); line-height: 1.35; }
.aviso--error { color: var(--color-error); background: #FEE2E2; font-weight: 600; }
.aviso-btn { margin-left: auto; font-size: var(--font-size-xs); font-weight: 700; color: inherit; text-decoration: underline; white-space: nowrap; transition: opacity 150ms ease, transform 120ms var(--ease-enter); }
.aviso-btn:hover { opacity: 0.75; }
.aviso-btn:active { transform: scale(0.97); }
.aviso-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease-out; }
.aviso-enter-from { opacity: 0; transform: translateY(-4px); }
.aviso-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active, .aviso-leave-active { transition: opacity 120ms linear; }
  .aviso-enter-from { transform: none; }
}

.card-actions { display: flex; gap: 2px; opacity: 0.55; transition: opacity 150ms ease; }
.card:hover .card-actions, .card:focus-within .card-actions { opacity: 1; }
.ib { width: 28px; height: 28px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-text-secondary); transition: background 150ms ease, color 150ms ease, transform 120ms cubic-bezier(0.22, 1, 0.36, 1); }
.ib svg { width: 15px; height: 15px; }
.ib:hover:not(:disabled) { background: var(--color-neutral-100); color: var(--color-text-primary); }
.ib:active:not(:disabled) { transform: scale(0.94); }
.ib:disabled { opacity: 0.3; cursor: not-allowed; }
.btn-conf { margin-top: 2px; padding: 7px 12px; border-radius: var(--radius-md); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); border: 1px solid var(--color-primary-border); white-space: nowrap; transition: background 150ms ease, color 150ms ease, transform 120ms var(--ease-enter); }
.btn-conf:hover { background: var(--color-primary); color: #fff; }
.btn-conf:active { transform: scale(0.97); }
.ib--danger:hover:not(:disabled) { background: #FEE2E2; color: var(--color-error); }

.bloques { border-top: 1px solid var(--color-neutral-100); background: var(--color-neutral-50); padding: var(--space-2) var(--space-4) var(--space-2) 52px; display: flex; flex-direction: column; gap: 2px; }
.bloque { display: flex; align-items: center; gap: 10px; padding: 5px 6px; border-radius: var(--radius-md); font-size: var(--font-size-xs); color: var(--color-text-primary); }
.bloque.off .bloque-nombre { color: var(--color-text-disabled); text-decoration: line-through; }
.bloque--info { color: var(--color-text-secondary); padding-left: 48px; }
.bloque-nombre { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bloque-nombre--detalle { font-style: italic; white-space: normal; }
.bloque-count { color: var(--color-text-disabled); font-variant-numeric: tabular-nums; }
.flag { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--color-warning); background: var(--color-warning-light); padding: 1px 6px; border-radius: var(--radius-full); }
.flag--detalle { color: var(--color-primary); background: var(--color-primary-light); }
.flag--editado { color: #92650A; background: #FFF3CD; border: 1px solid #F5C842; }

.switch { position: relative; display: inline-flex; cursor: pointer; }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.track { width: 28px; height: 16px; border-radius: var(--radius-full); background: var(--color-neutral-300); position: relative; transition: background 200ms ease; }
.thumb { position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: var(--shadow-sm); transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.switch input:checked + .track { background: var(--color-success); }
.switch input:checked + .track .thumb { transform: translateX(12px); }
.switch input:focus-visible + .track { outline: 2px solid var(--color-primary); outline-offset: 2px; }

.bloques-enter-active { transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1); transform-origin: top; }
.bloques-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; transform-origin: top; }
.bloques-enter-from, .bloques-leave-to { opacity: 0; transform: translateY(-4px) scaleY(0.98); }
</style>
