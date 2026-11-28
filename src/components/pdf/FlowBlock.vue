<script setup>
import { computed } from 'vue'
import { CATALOGO_SVG, SVG_PLACEHOLDER } from '@/data/catalogoImagenes.js'
import { EMPRESA } from '@/data/textos.js'

const props = defineProps({
  block: { type: Object, required: true },
})

const CONFIRMAR = 'A confirmar en ingeniería de detalle'

const tieneFlag = (flag) => (props.block.flags ?? []).includes(flag)
const svg = computed(() => CATALOGO_SVG[props.block.svgKey] ?? SVG_PLACEHOLDER)
const bulletChar = computed(() => ({ 1: '•', 2: '○', 3: '-' })[props.block.n] ?? '•')

// Énfasis unificado: un "Rótulo: valor" al inicio va en negrita, y el catálogo
// puede marcar **énfasis** dentro del texto. Nadie elige negritas a mano.
function normalizar(texto = '') {
  // Convierte <b>/<strong> HTML (guardado por contenteditable) a **markdown** unificado
  return texto
    .replace(/<strong\b[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b\b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<[^>]+>/g, '') // quita cualquier otro tag HTML residual
}

function segmentos(texto = '', rotulo = false) {
  const out = []
  let resto = normalizar(texto)
  if (rotulo) {
    const m = resto.match(/^([^:*]{2,45}?):\s+(.+)$/s)
    if (m) {
      out.push({ t: `${m[1]}:`, b: true })
      resto = ` ${m[2]}`
    }
  }
  resto.split(/(\*\*[^*]+\*\*)/).forEach((p) => {
    if (!p) return
    out.push(p.startsWith('**') ? { t: p.slice(2, -2), b: true } : { t: p, b: false })
  })
  return out
}
</script>

<template>
  <!-- Destinatario -->
  <div v-if="block.t === 'destinatario'" class="fb recipient">
    <p class="r-company">Señores: <strong>{{ block.meta.cliente || '—' }}</strong></p>
    <div class="r-refs">
      <span>Ref. Int.: <strong>{{ block.meta.refInterna }} – {{ block.meta.tipoDocumento }}</strong></span>
      <span v-if="block.meta.prNumero">PR: <strong>{{ block.meta.prNumero }}</strong></span>
    </div>
    <p v-if="block.meta.proyecto" class="r-proyecto">Proyecto: <strong>{{ block.meta.proyecto }}</strong></p>
    <p class="r-atte">Atte.: {{ block.meta.contacto || '—' }}</p>
  </div>

  <!-- Intro -->
  <div v-else-if="block.t === 'intro'" class="fb intro">
    <p class="intro-sal">{{ block.saludo }}</p>
    <p class="intro-txt">{{ block.texto }}</p>
  </div>

  <!-- Sección -->
  <div v-else-if="block.t === 'seccion'" class="fb sec-title">{{ block.titulo }}</div>

  <!-- Condición de operación -->
  <div v-else-if="block.t === 'cond'" class="fb cond-row">
    <span class="red-bullet">•</span>
    <span><strong>{{ block.parametro }}:</strong> {{ block.valor }}<span v-if="block.observacion" class="cond-obs"> ({{ block.observacion }})</span></span>
  </div>

  <!-- Tabla de equipos -->
  <div v-else-if="block.t === 'tabla'" class="fb tabla-wrap">
    <div v-if="block.continuacion" class="tabla-cont">(continuación)</div>
    <table class="tabla">
      <thead>
        <tr><th v-for="(c, i) in block.columnas" :key="i">{{ c }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="(fila, i) in block.filas" :key="i">
          <td v-for="(celda, j) in fila" :key="j">{{ celda }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Párrafo -->
  <p
    v-else-if="block.t === 'parrafo'"
    class="fb parrafo"
    :class="{
      'parrafo--puente': block.estilo === 'puente',
      'parrafo--detalle': block.estilo === 'detalle',
      'parrafo--importante': block.estilo === 'importante' || tieneFlag('importante'),
    }"
  >
    <strong v-if="block.estilo === 'detalle'" class="detalle-rotulo">Aclaración: </strong>
    <template v-for="(s, i) in segmentos(block.texto)" :key="i">
      <strong v-if="s.b">{{ s.t }}</strong><template v-else>{{ s.t }}</template>
    </template>
  </p>

  <!-- Título de ítem -->
  <div v-else-if="block.t === 'itemTitulo'" class="fb item-title">
    <div>{{ block.etiqueta }}<span v-if="block.etiqueta && block.titulo"> – </span>{{ block.titulo }}</div>
    <div v-if="block.codigo" class="item-codigo">{{ block.codigo }}</div>
  </div>

  <!-- Clave / valor -->
  <p v-else-if="block.t === 'kv'" class="fb kv"><strong>{{ block.k }}:</strong> {{ block.v }}</p>

  <!-- Título de bloque -->
  <div v-else-if="block.t === 'bloqueTitulo'" class="fb bloque-title" :class="{ 'bloque-title--importante': tieneFlag('importante') }">
    {{ block.titulo }}
    <span v-if="tieneFlag('confirmar')" class="confirmar">{{ CONFIRMAR }}</span>
  </div>

  <!-- Bullet -->
  <div v-else-if="block.t === 'bullet'" class="fb comp-row" :class="`comp-row--n${block.n ?? 1}`">
    <span class="comp-bul" :class="{ 'comp-bul--sub': block.n > 1 }">{{ bulletChar }}</span>
    <span>
      <template v-for="(s, i) in segmentos(block.texto, true)" :key="i">
        <strong v-if="s.b">{{ s.t }}</strong><template v-else>{{ s.t }}</template>
      </template>
      <span v-if="tieneFlag('confirmar')" class="confirmar"> {{ CONFIRMAR }}</span>
    </span>
  </div>

  <!-- Tabla clave / valor -->
  <table v-else-if="block.t === 'tablaKV'" class="fb chars-table">
    <tbody>
      <tr v-for="(fila, i) in block.filas" :key="i">
        <td class="ct-param">{{ fila[0] }}</td>
        <td class="ct-val">{{ fila[1] }}</td>
      </tr>
    </tbody>
  </table>

  <!-- Imagen -->
  <div v-else-if="block.t === 'imagen'" class="fb diagram-box">
    <div class="diagram-svg" v-html="svg" aria-hidden="true"></div>
    <div class="diagram-caption">{{ block.caption }}</div>
  </div>

  <!-- Nota -->
  <div v-else-if="block.t === 'nota'" class="fb nota" :class="{ 'nota--importante': block.flag === 'importante' }">
    <span class="nota-num">{{ block.i }})</span>
    <span>
      <span v-if="block.desvio" class="nota-desvio">Desvío</span>
      <template v-for="(s, i) in segmentos(block.texto)" :key="i">
        <strong v-if="s.b">{{ s.t }}</strong><template v-else>{{ s.t }}</template>
      </template>
    </span>
  </div>

  <!-- Garantía -->
  <div v-else-if="block.t === 'garantia'" class="fb garantia">
    <strong>Garantía técnica:</strong> <em>{{ block.texto }}</em>
  </div>

  <!-- Precio -->
  <div v-else-if="block.t === 'precio'" class="fb precio">
    <div class="precio-row">
      <span class="precio-titulo">{{ block.etiqueta }} – {{ block.titulo }}</span>
      <span class="precio-dots"></span>
      <span class="precio-valor">{{ block.precio }}</span>
    </div>
    <div class="precio-cant">(Cantidad solicitada: {{ block.cantidad }} {{ block.cantidad === 1 ? 'unidad' : 'unidades' }})</div>
  </div>

  <!-- Firma -->
  <div v-else-if="block.t === 'firma'" class="fb firma">
    <p>{{ block.despedida }}</p>
    <p class="firma-nombre">{{ block.firma }}</p>
    <p class="firma-dir">{{ EMPRESA.direccion }}</p>
    <p class="firma-dir">Tel: {{ EMPRESA.telefono }} · {{ EMPRESA.email }}</p>
  </div>

  <div v-else class="fb parrafo">{{ block.texto ?? '' }}</div>
</template>

<style scoped>
.fb { color: #232B3B; }

.recipient { margin-bottom: 16px; }
.r-company { font-size: 12.5px; margin-bottom: 5px; }
.r-refs { font-size: 11.5px; color: #4A5265; display: flex; flex-direction: column; gap: 2px; align-items: flex-end; margin-bottom: 5px; }
.r-proyecto { font-size: 11.5px; color: #4A5265; margin-bottom: 4px; }
.r-atte { font-size: 12.5px; }

.intro { margin-bottom: 14px; }
.intro-sal { font-size: 12px; margin-bottom: 5px; }
.intro-txt { font-size: 11.5px; color: #4A5265; line-height: 1.7; text-indent: 28px; }

.sec-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1.5px solid #232B3B; padding-bottom: 3px; margin-bottom: 10px; display: inline-block; align-self: flex-start; }

.cond-row { display: flex; gap: 7px; font-size: 11.5px; line-height: 1.55; color: #353D50; margin-bottom: 4px; }
.cond-obs { color: #6B7385; font-style: italic; }
.red-bullet { color: #C0392B; font-weight: 700; flex-shrink: 0; }

.tabla-wrap { margin-bottom: 10px; }
.tabla-cont { font-size: 9px; color: #9AA1B0; font-style: italic; margin-bottom: 3px; }
.tabla { width: 100%; border-collapse: collapse; font-size: 9px; }
.tabla th { background: #EEF1F5; color: #4A5265; font-weight: 700; text-align: left; padding: 4px 6px; border: 1px solid #E2E5EB; white-space: nowrap; }
.tabla td { padding: 3px 6px; border: 1px solid #E2E5EB; color: #353D50; vertical-align: top; }

.parrafo { font-size: 11.5px; color: #4A5265; line-height: 1.65; margin-bottom: 8px; }
.parrafo--puente { font-style: italic; }
.parrafo--detalle { color: #353D50; border-left: 2px solid #C0392B; padding-left: 8px; }
.detalle-rotulo { color: #C0392B; }
.parrafo--importante { border: 1.5px solid #C0392B; background: #FDF4F2; color: #232B3B; padding: 8px 10px; border-radius: 3px; font-weight: 600; }

.item-title { font-size: 12.5px; font-weight: 700; color: #151b28; text-transform: uppercase; letter-spacing: 0.02em; border-bottom: 1px solid #E2E5EB; padding-top: 14px; padding-bottom: 4px; margin-bottom: 8px; }
.item-codigo { font-family: 'IBM Plex Mono', Menlo, monospace; font-size: 9px; color: #9AA1B0; text-transform: none; letter-spacing: 0.04em; margin-top: 3px; font-weight: 500; }

.kv { font-size: 11.5px; color: #353D50; line-height: 1.6; margin-bottom: 5px; }

.bloque-title { font-size: 11.5px; font-weight: 700; text-decoration: underline; margin-top: 8px; margin-bottom: 5px; }
.bloque-title--importante { color: #C0392B; }
.confirmar { font-variant: small-caps; text-decoration: none; font-weight: 500; font-size: 9.5px; color: #9AA1B0; letter-spacing: 0.04em; margin-left: 6px; }

.comp-row { display: flex; gap: 7px; font-size: 11.5px; line-height: 1.55; color: #353D50; margin-bottom: 3px; }
.comp-row--n2 { padding-left: 14px; font-size: 11px; color: #4A5265; }
.comp-row--n3 { padding-left: 28px; font-size: 11px; color: #4A5265; }
.comp-bul { flex-shrink: 0; color: #C0392B; font-weight: 700; min-width: 12px; }
.comp-bul--sub { color: #9AA1B0; font-weight: 400; }

.chars-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 11px; }
.ct-param { padding: 6px 10px; background: #F7F8FA; border: 1px solid #E2E5EB; color: #353D50; font-weight: 500; width: 65%; }
.ct-val { padding: 6px 10px; background: #fff; border: 1px solid #E2E5EB; color: #232B3B; font-weight: 700; }

.diagram-box { background: #F7F8FA; border: 1px solid #E2E5EB; border-radius: 4px; padding: 10px 14px; margin: 6px 0 10px; }
.diagram-svg { display: flex; justify-content: center; }
.diagram-svg :deep(svg) { height: 170px; width: auto; max-width: 100%; display: block; }
.diagram-caption { font-size: 9px; font-weight: 600; color: #9AA1B0; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 8px; text-align: center; }

.nota { display: flex; gap: 6px; font-size: 11px; color: #353D50; line-height: 1.6; margin-bottom: 4px; }
.nota-num { flex-shrink: 0; min-width: 18px; font-weight: 600; }
.nota-desvio { display: inline-block; font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #A0720C; background: #FDF3DC; border: 1px solid #E8D5A8; padding: 0 5px; border-radius: 2px; margin-right: 6px; vertical-align: 1px; }
.nota--importante { border: 1.5px solid #C0392B; background: #FDF4F2; padding: 6px 8px; border-radius: 3px; font-weight: 600; color: #232B3B; }

.garantia { margin-top: 16px; padding-top: 12px; border-top: 1px solid #E2E5EB; font-size: 10.5px; color: #6B7385; line-height: 1.7; }
.garantia strong { color: #232B3B; }

.precio { margin-bottom: 10px; }
.precio-row { display: flex; align-items: baseline; gap: 6px; font-size: 11.5px; }
.precio-titulo { font-weight: 700; text-transform: uppercase; color: #151b28; flex-shrink: 1; }
.precio-dots { flex: 1; border-bottom: 1px dotted #9AA1B0; min-width: 20px; transform: translateY(-3px); }
.precio-valor { font-weight: 700; color: #C0392B; white-space: nowrap; }
.precio-cant { font-size: 10px; color: #6B7385; margin-top: 2px; }

.firma { margin-top: 18px; font-size: 11.5px; color: #4A5265; line-height: 1.6; }
.firma-nombre { font-weight: 700; color: #232B3B; margin-top: 10px; }
.firma-dir { font-size: 10px; color: #9AA1B0; }
</style>
