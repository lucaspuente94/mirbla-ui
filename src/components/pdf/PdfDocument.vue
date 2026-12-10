<script setup>
import { computed, ref } from 'vue'
import FlowBlock from './FlowBlock.vue'
import EditorBloque from './EditorBloque.vue'
import { usePaginacion } from '@/composables/usePaginacion.js'
import { construirFlujoTecnico, construirFlujoComercial } from '@/domain/flujo.js'
import { formatearTextoBloque } from '@/domain/documento.js'
import { apiEditarBloque, apiEditarTextosCotizacion } from '@/api/cotizaciones.ts'
import { EMPRESA } from '@/data/textos.js'

const props = defineProps({
  cotizacion: { type: Object, required: true },
  editable: { type: Boolean, default: false },
})

const emit = defineEmits(['bloqueEditado'])

const ALTO_UTIL = 955

const flujoTecnico = computed(() => construirFlujoTecnico(props.cotizacion))
const flujoComercial = computed(() => (props.cotizacion.comercial?.incluir ? construirFlujoComercial(props.cotizacion) : []))

const tecnico = usePaginacion(flujoTecnico, { altoUtil: ALTO_UTIL })
const comercial = usePaginacion(flujoComercial, { altoUtil: ALTO_UTIL })

const paginasContenido = computed(() => [
  ...tecnico.paginas.value.map((bloques) => ({ bloques, seccion: 'tecnica' })),
  ...comercial.paginas.value.map((bloques) => ({ bloques, seccion: 'comercial' })),
])

const totalPaginas = computed(() => paginasContenido.value.length + 1)

const editando = ref(null) // { block, rect }
const saving = ref(false)

function textoActual(block) {
  if (block.textoEditado != null) return block.textoEditado
  if (block.editMeta?.tipo === 'bloque') {
    return formatearTextoBloque(
      block.parrafosOriginales ?? block.parrafos ?? [],
      block.bulletsOriginales ?? block.bullets ?? [],
    )
  }
  return block.texto ?? ''
}

function textoOriginal(block) {
  if (block.editMeta?.tipo === 'bloque') {
    return formatearTextoBloque(
      block.parrafosOriginales ?? block.parrafos ?? [],
      block.bulletsOriginales ?? block.bullets ?? [],
    )
  }
  return block.texto ?? ''
}

function abrirEditor(block, rect) {
  editando.value = { block, rect }
}

function cerrarEditor() {
  editando.value = null
}

async function onGuardar(textoNuevo) {
  if (!editando.value) return
  const { block } = editando.value
  const meta = block.editMeta
  if (!meta) return
  saving.value = true
  try {
    if (meta.tipo === 'bloque') {
      await apiEditarBloque(props.cotizacion.cotId, meta.bloqueResueltoId, textoNuevo)
    } else if (meta.tipo === 'intro') {
      await apiEditarTextosCotizacion(meta.cotId, { introEditada: textoNuevo })
    } else if (meta.tipo === 'textoPuente') {
      await apiEditarTextosCotizacion(meta.cotId, { textoPuenteEditado: textoNuevo })
    }
    cerrarEditor()
    emit('bloqueEditado')
  } catch (e) {
    console.error('Error al guardar texto:', e)
  } finally {
    saving.value = false
  }
}

async function onRestaurar() {
  if (!editando.value) return
  const { block } = editando.value
  const meta = block.editMeta
  if (!meta) return
  saving.value = true
  try {
    if (meta.tipo === 'bloque') {
      await apiEditarBloque(props.cotizacion.cotId, meta.bloqueResueltoId, null)
    } else if (meta.tipo === 'intro') {
      await apiEditarTextosCotizacion(meta.cotId, { introEditada: null })
    } else if (meta.tipo === 'textoPuente') {
      await apiEditarTextosCotizacion(meta.cotId, { textoPuenteEditado: null })
    }
    cerrarEditor()
    emit('bloqueEditado')
  } catch (e) {
    console.error('Error al restaurar texto:', e)
  } finally {
    saving.value = false
  }
}

defineExpose({ totalPaginas })
</script>

<template>
  <div class="pdf-doc">

    <!-- ══════════════ PORTADA ══════════════ -->
    <div class="pdf-page cover-page">
      <div class="cover-bg">
        <svg viewBox="0 0 794 1123" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <rect width="794" height="1123" fill="#1a2132"/>
          <rect x="480" y="200" width="18" height="600" fill="#232f46" opacity="0.8"/>
          <rect x="520" y="280" width="12" height="520" fill="#232f46" opacity="0.6"/>
          <rect x="560" y="320" width="20" height="480" fill="#232f46" opacity="0.5"/>
          <rect x="600" y="260" width="15" height="540" fill="#1e2a3a" opacity="0.7"/>
          <rect x="640" y="340" width="10" height="460" fill="#232f46" opacity="0.4"/>
          <rect x="680" y="300" width="14" height="500" fill="#232f46" opacity="0.5"/>
          <rect x="720" y="380" width="22" height="420" fill="#1e2a3a" opacity="0.6"/>
          <rect x="460" y="420" width="340" height="6" fill="#2a3550" opacity="0.5"/>
          <rect x="460" y="520" width="300" height="4" fill="#2a3550" opacity="0.4"/>
          <rect x="480" y="600" width="260" height="4" fill="#2a3550" opacity="0.3"/>
          <circle cx="489" cy="200" r="6" fill="#E67E22" opacity="0.7"/>
          <circle cx="489" cy="200" r="14" fill="#E67E22" opacity="0.15"/>
          <circle cx="526" cy="280" r="4" fill="#C0392B" opacity="0.6"/>
          <circle cx="570" cy="320" r="5" fill="#E67E22" opacity="0.5"/>
          <circle cx="608" cy="260" r="4" fill="#C0392B" opacity="0.4"/>
          <rect x="0" y="800" width="794" height="323" fill="#151b28"/>
          <rect x="440" y="795" width="360" height="8" fill="#2a3550" opacity="0.8"/>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#151b28" stop-opacity="0.55"/>
            <stop offset="45%" stop-color="#151b28" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#151b28" stop-opacity="0.97"/>
          </linearGradient>
          <rect width="794" height="1123" fill="url(#cg)"/>
        </svg>
      </div>

      <div class="cover-logo-area">
        <img src="/mirbla-logo.png" alt="Mirbla" class="cover-logo-img" />
        <p class="cover-tagline">ingeniería en dosificación</p>
      </div>

      <div class="cover-main">
        <div class="cover-headline">
          <div>Investigamos,</div>
          <div>desarrollamos,</div>
          <div>innovamos.</div>
        </div>
        <svg class="cover-chevron" viewBox="0 0 28 14" fill="none">
          <path d="M2 2l12 9 12-9" stroke="rgba(255,255,255,0.35)" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      </div>

      <div class="cover-bottom">
        <div class="cover-accent-bar"></div>
        <div class="cover-url">{{ EMPRESA.web }}</div>
      </div>
    </div>

    <!-- ══════════════ PÁGINAS DE CONTENIDO ══════════════ -->
    <div
      v-for="(pagina, idx) in paginasContenido"
      :key="`${pagina.seccion}-${idx}`"
      class="pdf-page content-page"
      :class="`content-page--${pagina.seccion}`"
    >
      <div class="c-topbar"></div>
      <div class="c-header">
        <div class="c-logo">
          <div class="c-logo-pill">
            <img src="/mirbla-logo.png" alt="Mirbla" class="c-logo-img" />
          </div>
          <div class="c-logo-sub">ingeniería en dosificación</div>
        </div>
        <div class="c-header-right">
          <div v-if="pagina.seccion === 'comercial'" class="c-doc-type">Oferta comercial</div>
          <div class="c-date">{{ cotizacion.meta.ciudad }}, {{ cotizacion.meta.fechaTexto }}</div>
        </div>
      </div>
      <div class="c-hr"></div>

      <div class="page-body">
        <FlowBlock
          v-for="(block, i) in pagina.bloques"
          :key="i"
          :block="block"
          :editable="editable"
          @editar="abrirEditor"
        />
      </div>

      <div class="c-footer">
        <div class="cf-left">
          <div>{{ EMPRESA.direccion }}</div>
          <div>{{ EMPRESA.telefono }} · {{ EMPRESA.email }}</div>
        </div>
        <div class="cf-right">
          <div class="cf-brand">Mirbla</div>
          <div>{{ EMPRESA.web }}</div>
          <div class="cf-page">Página {{ idx + 2 }} de {{ totalPaginas }}</div>
        </div>
      </div>
    </div>

    <!-- Contenedores de medición: mismo ancho que .page-body, fuera de pantalla -->
    <div class="medicion" :ref="tecnico.contenedorMedicion" aria-hidden="true">
      <FlowBlock v-for="(block, i) in flujoTecnico" :key="i" :block="block" />
    </div>
    <div class="medicion" :ref="comercial.contenedorMedicion" aria-hidden="true">
      <FlowBlock v-for="(block, i) in flujoComercial" :key="i" :block="block" />
    </div>
  </div>

  <EditorBloque
    v-if="editando"
    :texto="textoActual(editando.block)"
    :textoOriginal="textoOriginal(editando.block)"
    :esEditado="!!editando.block.esEditado"
    :saving="saving"
    :rect="editando.rect"
    @guardar="onGuardar"
    @restaurar="onRestaurar"
    @descartar="cerrarEditor"
  />
</template>

<style scoped>
.pdf-doc {
  width: 794px;
  font-family: 'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif;
  background: #fff;
  color: #232B3B;
  position: relative;
}

.pdf-page {
  width: 794px;
  height: 1123px;
  overflow: hidden;
  position: relative;
  background: #fff;
}
.pdf-page + .pdf-page { margin-top: 12px; }

.medicion {
  position: absolute;
  left: -9999px;
  top: 0;
  width: 690px;
  visibility: hidden;
  pointer-events: none;
}

/* ═══ PORTADA ═══ */
.cover-page {
  background: #151b28;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.cover-bg { position: absolute; inset: 0; z-index: 0; }
.cover-bg svg { width: 100%; height: 100%; }
.cover-logo-area { position: relative; z-index: 1; padding: 42px 50px 0; }
.cover-logo-img { height: 38px; width: auto; display: block; }
.cover-tagline { font-size: 11.5px; color: rgba(255,255,255,0.5); letter-spacing: 0.04em; margin-top: 4px; }
.cover-main {
  position: relative;
  z-index: 1;
  padding: 0 50px;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.cover-headline { font-size: 56px; font-weight: 700; color: #fff; line-height: 1.12; letter-spacing: -0.025em; }
.cover-chevron { width: 28px; height: 14px; margin-top: 28px; }
.cover-bottom { position: relative; z-index: 1; padding: 0 50px 46px; display: flex; flex-direction: column; gap: 22px; }
.cover-accent-bar { height: 3px; background: linear-gradient(90deg, #C0392B, #E05A1E, #D4930A); border-radius: 2px; }
.cover-url {
  display: inline-block;
  border: 1.5px solid rgba(255,255,255,0.28);
  color: rgba(255,255,255,0.65);
  font-size: 11.5px;
  padding: 6px 18px;
  border-radius: 999px;
  width: fit-content;
}

/* ═══ CONTENIDO ═══ */
.content-page { display: flex; flex-direction: column; }
.c-topbar { height: 5px; flex-shrink: 0; background: linear-gradient(90deg, #C0392B 0%, #E05A1E 55%, #D4930A 100%); }
.c-header { display: flex; justify-content: space-between; align-items: center; padding: 18px 52px 14px; flex-shrink: 0; }
.c-logo { display: flex; align-items: center; gap: 8px; }
.c-logo-pill { background: #1e293b; border-radius: 4px; padding: 4px 10px; display: inline-flex; align-items: center; }
.c-logo-img { height: 18px; width: auto; display: block; }
.c-logo-sub { font-size: 8.5px; color: #9AA1B0; letter-spacing: 0.04em; margin-top: 2px; }
.c-header-right { text-align: right; }
.c-doc-type { font-size: 9px; font-weight: 700; color: #C0392B; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 2px; }
.c-date { font-size: 11px; color: #6B7385; font-weight: 500; }
.c-hr { height: 1px; background: linear-gradient(90deg, #C0392B 0%, #E05A1E 25%, #E2E5EB 100%); margin: 0 52px 16px; flex-shrink: 0; }

.page-body { flex: 1; overflow: hidden; padding: 0 52px; display: flex; flex-direction: column; align-items: stretch; }

.c-footer {
  flex-shrink: 0;
  border-top: 1px solid #E2E5EB;
  background: #F7F8FA;
  padding: 10px 52px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cf-left { display: flex; flex-direction: column; gap: 2px; font-size: 8.5px; color: #9AA1B0; }
.cf-right { text-align: right; }
.cf-brand { font-size: 13px; font-weight: 700; color: #C0392B; letter-spacing: -0.01em; }
.cf-right > div:not(.cf-brand) { font-size: 8.5px; color: #9AA1B0; }
.cf-page { margin-top: 1px; }
</style>
