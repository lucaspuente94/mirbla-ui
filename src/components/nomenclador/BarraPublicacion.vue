<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
import {
  apiDescartarBorrador,
  apiExportarNomenclador,
  apiImportarNomenclador,
  apiPublicarNomenclador,
} from '@/api/admin'
import { useNomencladorAdmin } from '@/composables/useNomencladorAdmin'

defineProps<{ vistaAbierta: boolean }>()
const emit = defineEmits<{ alternarVista: [] }>()

const { estado, guardar } = useNomencladorAdmin()

const publicando = shallowRef(false)
const nota = shallowRef('')
const descarteArmado = shallowRef(false)
const aviso = shallowRef('')
const selector = useTemplateRef<HTMLInputElement>('selector')

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function avisar(texto: string) {
  aviso.value = texto
  setTimeout(() => (aviso.value = ''), 6000)
}

async function publicar() {
  if (!(await guardar(() => apiPublicarNomenclador(nota.value)))) return
  publicando.value = false
  nota.value = ''
  avisar('Publicado: los cotizadores ya ven estos cambios.')
}

async function descartar() {
  if (!descarteArmado.value) {
    descarteArmado.value = true
    setTimeout(() => (descarteArmado.value = false), 3000)
    return
  }
  descarteArmado.value = false
  publicando.value = false
  if (await guardar(() => apiDescartarBorrador())) avisar('Se descartaron los cambios sin publicar.')
}

async function exportar() {
  const { data } = await apiExportarNomenclador()
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(data)
  enlace.download = 'nomenclador.xlsx'
  enlace.click()
  URL.revokeObjectURL(enlace.href)
}

async function importar(e: Event) {
  const entrada = e.target as HTMLInputElement
  const archivo = entrada.files?.[0]
  entrada.value = ''
  if (!archivo) return
  await guardar(async () => {
    const { data } = await apiImportarNomenclador(archivo)
    avisar(`Excel importado al borrador: ${data.creados} nuevos, ${data.actualizados} modificados, ${data.sinCambios} sin cambios.`)
  })
}
</script>

<template>
  <header class="barra" :class="{ pendiente: estado?.pendiente }">
    <div class="estado" role="status">
      <span class="punto" aria-hidden="true"></span>
      <div v-if="estado">
        <strong>{{ estado.pendiente ? 'Hay cambios sin publicar' : 'Todo publicado' }}</strong>
        <span class="detalle">
          {{ estado.pendiente ? 'Los cotizadores siguen viendo la versión del' : 'Última publicación:' }}
          {{ fecha(estado.ultima.fecha) }} · {{ estado.ultima.usuario }}
        </span>
      </div>
    </div>

    <Transition name="aviso">
      <span v-if="aviso" class="aviso-ok" role="status">{{ aviso }}</span>
    </Transition>

    <div class="acciones">
      <button class="btn btn--ghost btn--sm" @click="exportar">Descargar Excel</button>
      <button class="btn btn--ghost btn--sm" @click="selector?.click()">Subir Excel</button>
      <input ref="selector" type="file" accept=".xlsx" hidden @change="importar" />
      <button class="btn btn--ghost btn--sm" :aria-pressed="vistaAbierta" @click="emit('alternarVista')">
        {{ vistaAbierta ? 'Ocultar oferta' : 'Ver oferta' }}
      </button>
      <template v-if="estado?.pendiente">
        <button class="btn btn--ghost btn--sm" :class="{ 'btn--peligro': descarteArmado }" @click="descartar">
          {{ descarteArmado ? '¿Descartar todo?' : 'Descartar' }}
        </button>
        <button class="btn btn--accent btn--sm" @click="publicando = !publicando">Publicar…</button>
      </template>
    </div>

    <Transition name="pub">
      <form v-if="publicando && estado?.pendiente" class="publicar" @submit.prevent="publicar">
        <input v-model="nota" class="field-input" maxlength="300" placeholder="Nota opcional: qué cambió (queda en el historial)" aria-label="Nota de la publicación" />
        <button class="btn btn--accent btn--sm">Publicar ahora</button>
        <button type="button" class="btn btn--ghost btn--sm" @click="publicando = false">Cancelar</button>
      </form>
    </Transition>
  </header>
</template>

<style scoped>
.barra {
  display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); padding: 10px var(--space-6);
  background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200);
}
.estado { display: flex; align-items: center; gap: 10px; font-size: var(--font-size-sm); }
.estado strong { display: block; }
.detalle { color: var(--color-text-secondary); font-size: var(--font-size-xs); }
.punto { width: 9px; height: 9px; border-radius: var(--radius-full); background: var(--color-success); transition: background 200ms ease; }
.pendiente .punto { background: var(--color-warning); }
.aviso-ok { padding: 4px 10px; border-radius: var(--radius-md); background: var(--color-success-light); color: var(--color-success); font-size: var(--font-size-sm); }
.acciones { display: flex; flex-wrap: wrap; gap: 6px; margin-left: auto; }
.btn--sm { padding: 6px 12px; font-size: var(--font-size-sm); }
.btn--peligro { border-color: var(--color-error); color: var(--color-error); background: var(--color-error-light); }
.publicar { display: flex; gap: 8px; width: 100%; }
.publicar .field-input { flex: 1; min-width: 0; }

.aviso-enter-active, .pub-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active, .pub-leave-active { transition: opacity 120ms ease; }
.aviso-enter-from, .pub-enter-from { opacity: 0; transform: translateY(-4px); }
.aviso-leave-to, .pub-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .aviso-enter-active, .aviso-leave-active, .pub-enter-active, .pub-leave-active, .punto { transition: none; }
  .aviso-enter-from, .pub-enter-from { transform: none; }
}
</style>
