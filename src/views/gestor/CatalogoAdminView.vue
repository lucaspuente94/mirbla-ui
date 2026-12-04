<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const SECCIONES = [
  { id: 'sistemas', nombre: 'Sistemas', ayuda: 'Nomenclador BT.0001: posiciones, códigos y textos', vista: defineAsyncComponent(() => import('@/components/nomenclador/PlanillaNomenclador.vue')) },
  { id: 'bombas', nombre: 'Bombas y plantillas', ayuda: 'Tipos de ítem, familias, modelos y tablas de desempeño', vista: defineAsyncComponent(() => import('./GestorCatalogoView.vue')) },
  { id: 'textos', nombre: 'Textos de la oferta', ayuda: 'Párrafos fijos y sus variantes', vista: defineAsyncComponent(() => import('./GestorBloquesView.vue')) },
  { id: 'opciones', nombre: 'Otras opciones', ayuda: 'Material de línea, clase de presión, área y tablero', vista: defineAsyncComponent(() => import('./GestorEjesView.vue')) },
]

const route = useRoute()
const router = useRouter()

const activa = computed(() => SECCIONES.find((s) => s.id === route.query.seccion) ?? SECCIONES[0])
</script>

<template>
  <div class="catalogo">
    <nav class="pestanas" aria-label="Secciones del catálogo">
      <h1>Catálogo</h1>
      <button
        v-for="s in SECCIONES"
        :key="s.id"
        class="pestana"
        :class="{ activa: s.id === activa.id }"
        :aria-current="s.id === activa.id ? 'page' : undefined"
        :title="s.ayuda"
        @click="router.replace({ query: { seccion: s.id } })"
      >{{ s.nombre }}</button>
    </nav>
    <div class="contenido">
      <Transition name="seccion" mode="out-in">
        <component :is="activa.vista" :key="activa.id" />
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.catalogo { display: flex; flex-direction: column; height: 100vh; }
.pestanas {
  display: flex; align-items: stretch; gap: 2px; height: 50px; flex-shrink: 0; padding: 0 var(--space-6);
  background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200);
}
.pestanas h1 { align-self: center; margin-right: var(--space-5); font-size: 17px; }
.pestana {
  padding: 0 14px; font-size: var(--font-size-sm); color: var(--color-text-secondary);
  box-shadow: inset 0 -2px 0 transparent; transition: color 200ms ease, box-shadow 200ms ease;
}
.pestana:hover { color: var(--color-text-primary); }
.pestana.activa { color: var(--color-text-primary); font-weight: 600; box-shadow: inset 0 -2px 0 var(--color-accent); }
/* Las vistas internas calculan su alto restando --header-height: acá es la barra de pestañas. */
.contenido { flex: 1; min-height: 0; overflow-y: auto; --header-height: 50px; }

.seccion-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.seccion-leave-active { transition: opacity 120ms ease; }
.seccion-enter-from { opacity: 0; transform: translateY(6px); }
.seccion-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .seccion-enter-active, .seccion-leave-active, .pestana { transition: none; }
  .seccion-enter-from { transform: none; }
}
</style>
