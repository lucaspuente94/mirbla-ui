<script setup lang="ts">
import { formatFecha } from '@/domain/unidades.js'
import type { CotizacionGuardada, ItemGuardado } from '@/types'

defineProps<{ guardada: CotizacionGuardada }>()

const RELACIONES: Record<string, string> = { alternativa_de: 'Alternativa', opcional: 'Opcional' }
const PROPUESTAS: Record<string, string> = { firme: 'Firme', budget: 'Budget' }

const secciones = (it: ItemGuardado) => it.bloques.filter((b) => b.incluido && b.titulo).map((b) => b.titulo as string)
const cantTextosEditados = (it: ItemGuardado) => it.bloques.filter((b) => b.esEditado).length
</script>

<template>
  <div class="resumen">
    <dl class="datos">
      <div><dt>Cliente</dt><dd>{{ guardada.cliente?.razonSocial || '—' }}</dd></div>
      <div v-if="guardada.contacto"><dt>Contacto (Atte.)</dt><dd>{{ guardada.contacto }}</dd></div>
      <div v-if="guardada.proyecto"><dt>Proyecto</dt><dd>{{ guardada.proyecto }}</dd></div>
      <div v-if="guardada.prNumero"><dt>N° P.R.</dt><dd>{{ guardada.prNumero }}</dd></div>
      <div><dt>Fecha</dt><dd>{{ formatFecha(guardada.fecha) }}</dd></div>
      <div v-if="guardada.tipoPropuesta"><dt>Propuesta</dt><dd>{{ PROPUESTAS[guardada.tipoPropuesta] ?? guardada.tipoPropuesta }}</dd></div>
      <div v-if="guardada.creadoPor"><dt>Armada por</dt><dd>{{ guardada.creadoPor.nombre }}</dd></div>
      <div><dt>Garantía</dt><dd>{{ guardada.garantiaIncluida ? 'Incluida' : 'No incluida' }}</dd></div>
    </dl>

    <div v-if="guardada.condiciones.length">
      <h3 class="sub">Condiciones de proceso</h3>
      <dl class="datos datos--chicos">
        <div v-for="c in guardada.condiciones" :key="c.parametroId"><dt>{{ c.parametro }}</dt><dd>{{ c.valorTexto }}</dd></div>
      </dl>
    </div>

    <div>
      <h3 class="sub">Ítems ({{ guardada.items.length }})</h3>
      <p v-if="!guardada.items.length" class="vacio">La cotización no tiene ítems.</p>
      <ul class="items">
        <li v-for="(it, i) in guardada.items" :key="it.id" class="item" :class="{ 'item--sub': it.relacion !== 'principal' }" :style="{ '--i': i }">
          <div class="item-cab">
            <span class="item-num">{{ it.numeroDisplay }}</span>
            <span class="item-titulo">{{ it.titulo || 'Ítem sin título' }}</span>
            <span v-if="RELACIONES[it.relacion]" class="rel">{{ RELACIONES[it.relacion] }}</span>
            <span v-if="cantTextosEditados(it) > 0" class="badge-editado" :title="`${cantTextosEditados(it)} sección${cantTextosEditados(it) > 1 ? 'es con' : ' con'} texto editado`">✎ {{ cantTextosEditados(it) }}</span>
            <span class="item-cant">× {{ it.cantidad }}</span>
          </div>
          <p v-if="it.codigoConfiguracionGenerado || it.tag" class="item-meta">
            <code v-if="it.codigoConfiguracionGenerado">{{ it.codigoConfiguracionGenerado }}</code>
            <span v-if="it.tag">TAG {{ it.tag }}</span>
          </p>
          <p v-if="it.detallePuntual" class="item-detalle">{{ it.detallePuntual }}</p>
          <p v-if="it.correccionPedida != null" class="item-corregir">
            <strong>A corregir</strong>{{ it.correccionPedida ? `: ${it.correccionPedida}` : '' }}
          </p>
          <details v-if="secciones(it).length" class="item-secciones">
            <summary>{{ secciones(it).length }} secciones en la oferta</summary>
            <ul><li v-for="s in secciones(it)" :key="s">{{ s }}</li></ul>
          </details>
        </li>
      </ul>
    </div>

    <div v-if="guardada.notas.length">
      <h3 class="sub">Notas aclaratorias</h3>
      <ul class="notas"><li v-for="n in guardada.notas" :key="n.id">{{ n.texto }}</li></ul>
    </div>
  </div>
</template>

<style scoped>
.item-corregir { margin: 6px 0 0; padding: 6px 10px; border-left: 3px solid var(--color-warning); border-radius: var(--radius-sm); background: var(--color-warning-light); font-size: var(--font-size-xs); }
.item-corregir strong { color: var(--color-warning); }
.resumen { display: flex; flex-direction: column; gap: var(--space-6); }
.sub { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--color-text-disabled); margin-bottom: var(--space-3); }
.vacio { font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.datos { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: var(--space-3) var(--space-5); margin: 0; }
.datos dt { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.datos dd { margin: 0; font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); overflow-wrap: anywhere; }
.datos--chicos dd { font-weight: 500; }
.items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-2); }
.item { padding: var(--space-3); background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); animation: entrar 260ms var(--ease-enter) backwards; animation-delay: calc(var(--i) * 30ms); }
.item--sub { margin-left: var(--space-6); border-left: 3px dashed var(--color-neutral-300); }
.item-cab { display: flex; align-items: baseline; gap: var(--space-3); }
.item-num { font-family: var(--font-mono); font-size: var(--font-size-xs); font-weight: 700; color: var(--color-primary); background: var(--color-primary-light); padding: 2px 8px; border-radius: var(--radius-sm); flex-shrink: 0; }
.item-titulo { flex: 1; min-width: 0; font-size: var(--font-size-sm); font-weight: 700; }
.item-cant { font-family: var(--font-mono); font-size: var(--font-size-xs); color: var(--color-text-secondary); flex-shrink: 0; }
.badge-editado { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: var(--radius-full); background: #FFF3CD; color: #92650A; border: 1px solid #F5C842; font-size: var(--font-size-xs); font-weight: 600; white-space: nowrap; flex-shrink: 0; }
.rel { display: inline-block; padding: 1px 8px; border-radius: var(--radius-full); background: var(--color-warning-light); color: var(--color-warning); font-size: var(--font-size-xs); font-weight: 600; white-space: nowrap; }
.item-meta { display: flex; flex-wrap: wrap; gap: var(--space-3); margin: var(--space-2) 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-meta code { font-family: var(--font-mono); overflow-wrap: anywhere; }
.item-detalle { margin: var(--space-2) 0 0; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-secciones { margin-top: var(--space-2); font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.item-secciones summary { cursor: pointer; font-weight: 600; }
.item-secciones ul { margin: var(--space-2) 0 0; padding-left: var(--space-5); display: flex; flex-direction: column; gap: 2px; }
.notas { margin: 0; padding-left: var(--space-5); display: flex; flex-direction: column; gap: 4px; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
@keyframes entrar { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) { .item { animation: none; } }
</style>
