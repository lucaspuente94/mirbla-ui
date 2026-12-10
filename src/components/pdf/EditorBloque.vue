<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'

const props = defineProps({
  texto: { type: String, required: true },
  esEditado: { type: Boolean, default: false },
  textoOriginal: { type: String, default: '' },
  saving: { type: Boolean, default: false },
  rect: { type: Object, default: null }, // DOMRect del bloque
})

const emit = defineEmits(['guardar', 'restaurar', 'descartar'])

const textoLocal = ref(props.texto)
const editorRef = ref(null)
const textareaRef = ref(null)

function insertar(antes, despues = '') {
  const ta = textareaRef.value
  if (!ta) return
  const ini = ta.selectionStart
  const fin = ta.selectionEnd
  const sel = textoLocal.value.slice(ini, fin)
  textoLocal.value = textoLocal.value.slice(0, ini) + antes + sel + despues + textoLocal.value.slice(fin)
  const nuevoCursor = ini + antes.length + (despues ? sel.length : 0)
  nextTick(() => {
    ta.selectionStart = despues ? ini + antes.length : nuevoCursor
    ta.selectionEnd = despues ? ini + antes.length + sel.length : nuevoCursor
    ta.focus()
  })
}

function insertarBold() { insertar('**', '**') }
function insertarBullet1() { insertar('• ') }
function insertarBullet2() { insertar('  ○ ') }

const style = computed(() => {
  if (!props.rect) return {}
  const margen = 10
  const altEstimado = 480
  const spaceBelow = window.innerHeight - props.rect.bottom
  const top = spaceBelow > altEstimado + margen
    ? props.rect.bottom + margen
    : Math.max(margen, props.rect.top - altEstimado - margen)
  const left = Math.min(
    Math.max(margen, props.rect.left),
    window.innerWidth - 360 - margen,
  )
  return {
    top: `${top}px`,
    left: `${left}px`,
    width: `${Math.max(360, props.rect.width + 40)}px`,
  }
})

function guardar() {
  emit('guardar', textoLocal.value)
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault()
    guardar()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    emit('descartar')
  }
}

function onClickOutside(e) {
  if (editorRef.value && !editorRef.value.contains(e.target)) {
    emit('descartar')
  }
}

onMounted(async () => {
  await nextTick()
  textareaRef.value?.focus()
  document.addEventListener('mousedown', onClickOutside, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onClickOutside, true)
})
</script>

<template>
  <Teleport to="body">
    <div ref="editorRef" class="editor-bloque" :style="style" role="dialog" aria-label="Editar texto del bloque">
      <div class="editor-head" @mousedown.stop>
        <span class="editor-titulo">Editar texto</span>
        <div class="editor-toolbar">
          <button class="tb-btn" type="button" title="Negrita (Ctrl+B)" @mousedown.prevent="insertarBold"><strong>B</strong></button>
          <button class="tb-btn" type="button" title="Viñeta nivel 1" @mousedown.prevent="insertarBullet1">•</button>
          <button class="tb-btn" type="button" title="Viñeta nivel 2" @mousedown.prevent="insertarBullet2">○</button>
        </div>
        <span class="editor-hint">Ctrl+Enter para guardar</span>
      </div>
      <div class="editor-ta-wrap">
        <textarea
          ref="textareaRef"
          v-model="textoLocal"
          class="editor-ta"
          @keydown="onKeydown"
        />
      </div>
      <div class="editor-acciones">
        <button v-if="esEditado" class="btn-restaurar" type="button" @click="emit('restaurar')">
          Restaurar original
        </button>
        <div class="editor-acciones-der">
          <button class="btn-descartar" type="button" @click="emit('descartar')">Descartar</button>
          <button class="btn-guardar" type="button" :disabled="saving" @click="guardar">
            {{ saving ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.editor-bloque {
  position: fixed;
  z-index: 9999;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 8px 32px rgba(15, 23, 42, 0.22), 0 2px 8px rgba(15, 23, 42, 0.12);
  border-top: 3px solid #C0392B;
  font-family: 'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  max-height: min(480px, calc(100vh - 40px));
}

.editor-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-bottom: 1px solid #E2E5EB;
}

.editor-toolbar {
  display: flex;
  gap: 2px;
}

.tb-btn {
  width: 26px;
  height: 26px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #353D50;
  border: 1px solid #D1D5DB;
  background: #fff;
  transition: background 100ms ease, border-color 100ms ease;
  line-height: 1;
  flex-shrink: 0;
}
.tb-btn:hover { background: #F3F4F6; border-color: #9AA1B0; }
.editor-titulo {
  font-size: 12px;
  font-weight: 700;
  color: #1B2435;
}
.editor-hint {
  font-size: 10px;
  color: #9AA1B0;
  font-family: 'IBM Plex Mono', monospace;
  flex-shrink: 0;
}
.editor-hint strong {
  font-weight: 600;
  color: #6B7385;
}

.editor-ta-wrap {
  flex: 1;
  min-height: 72px;
  overflow: hidden;
}

.editor-ta {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 72px;
  padding: 10px 14px;
  border: none;
  outline: none;
  resize: none;
  overflow-y: auto;
  font-family: 'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif;
  font-size: 11.5px;
  color: #232B3B;
  line-height: 1.65;
  box-sizing: border-box;
  background: #FAFBFC;
}
.editor-ta:focus {
  background: #fff;
}

.editor-acciones {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid #E2E5EB;
  background: #F7F8FA;
}
.editor-acciones-der {
  display: flex;
  gap: 6px;
}

.btn-restaurar {
  font-size: 11px;
  color: #6B7385;
  text-decoration: underline;
  padding: 4px 0;
  transition: color 120ms ease;
}
.btn-restaurar:hover { color: #353D50; }

.btn-descartar {
  padding: 5px 12px;
  font-size: 11.5px;
  font-weight: 500;
  color: #6B7385;
  border: 1px solid #D1D5DB;
  border-radius: 4px;
  background: #fff;
  transition: background 120ms ease, color 120ms ease;
}
.btn-descartar:hover { background: #F3F4F6; color: #353D50; }

.btn-guardar {
  padding: 5px 14px;
  font-size: 11.5px;
  font-weight: 700;
  color: #fff;
  background: #C0392B;
  border-radius: 4px;
  transition: background 120ms ease, transform 100ms cubic-bezier(0.22, 1, 0.36, 1);
}
.btn-guardar:hover:not(:disabled) { background: #A93226; }
.btn-guardar:active:not(:disabled) { transform: scale(0.97); }
.btn-guardar:disabled { opacity: 0.55; cursor: not-allowed; }
</style>
