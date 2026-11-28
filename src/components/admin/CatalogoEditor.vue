<script setup>
import { ref, reactive, computed, watch } from 'vue'
import FlowBlock from '@/components/pdf/FlowBlock.vue'
import { EJES, BLOQUES, PLANTILLAS, TIPOS_ITEM, FAMILIAS_BOMBA, plantillaPorId, tipoPorId, bloquePorId, primeraSeleccion } from '@/data/catalogo/index.js'
import { nuevoItem, resolverItem } from '@/domain/resolver.js'
import { construirFlujoItem } from '@/domain/flujo.js'
import { caudal, presion } from '@/domain/unidades.js'

const UNIDADES = { presion: 'bar', caudal: 'lh' }
const PLACEHOLDERS = ['{bomba}', '{caudalMax}', '{caudalMin}', '{presionMax}', '{golpes}', '{materialCabezal}', '{sistemaCodigo}', '{familia.nombre}', '{familia.tipoBomba}', '{litrosTanque}', '{presionSuccion}', '{presionImpulsion}']

const seleccionadoId = ref(null)
const modo = ref('ver')
const borrador = reactive(plantillaVacia())
const famActiva = ref(null)
const modActivo = ref(null)
const nuevoModeloId = ref('')
const nuevoBloque = reactive({ abierto: false, titulo: '', texto: '' })
const nuevoEje = reactive({ abierto: false, nombre: '' })
const nuevoTipo = reactive({ abierto: false, nombre: '', color: '#6B7385' })
const nuevoDato = reactive({ clave: '', valor: '' })
const verPreview = ref(false)
const confirmarQuitar = ref(false)

const plantilla = computed(() => (modo.value === 'nuevo' ? borrador : plantillaPorId(seleccionadoId.value)))
const tipo = computed(() => tipoPorId(plantilla.value?.tipoId))
const porTipo = computed(() => TIPOS_ITEM.map((t) => ({ ...t, items: PLANTILLAS.filter((p) => p.tipoId === t.id) })))
const bloquesDisponibles = computed(() => BLOQUES.filter((b) => !plantilla.value?.bloques.includes(b.id)))
const familiasPermitidas = computed(() => FAMILIAS_BOMBA.filter((f) => plantilla.value?.familiasPermitidas?.includes(f.id)))
const familia = computed(() => familiasPermitidas.value.find((f) => f.id === famActiva.value) ?? familiasPermitidas.value[0] ?? null)
const modelo = computed(() => familia.value?.modelos.find((m) => m.id === modActivo.value) ?? familia.value?.modelos[0] ?? null)

const errores = computed(() => {
  const p = plantilla.value
  if (!p) return []
  const out = []
  if (modo.value === 'nuevo') {
    if (!p.id.trim()) out.push('Falta el código del ítem.')
    else if (plantillaPorId(p.id)) out.push(`Ya existe un ítem con código ${p.id}.`)
  }
  if (!p.nombre.trim()) out.push('Falta el nombre.')
  if (!p.titulo.trim()) out.push('Falta el título que se imprime en el PDF.')
  if (p.requiereBomba && !p.familiasPermitidas.length) out.push('Un ítem con bomba necesita al menos una familia.')
  if (!p.bloques.length) out.push('Sin bloques el ítem se imprime solo con el título.')
  return out
})
const puedeCrear = computed(() => modo.value === 'nuevo' && !errores.value.some((e) => !e.startsWith('Sin bloques')))

const itemPreview = computed(() => {
  const p = plantilla.value
  if (!p || modo.value === 'nuevo') return null
  const f = familiasPermitidas.value[0]
  const bomba = p.requiereBomba && f?.modelos[0] ? primeraSeleccion(f, f.modelos[0]) : null
  return nuevoItem({ plantillaId: p.id, bomba })
})
const flujo = computed(() => {
  if (!itemPreview.value) return []
  const r = resolverItem(itemPreview.value, { unidades: UNIDADES, etiqueta: 'ITEM' })
  return r ? construirFlujoItem(r, { unidades: UNIDADES }) : []
})

watch(plantilla, () => { famActiva.value = null; modActivo.value = null; confirmarQuitar.value = false })

function plantillaVacia() {
  return { id: '', tipoId: TIPOS_ITEM[0]?.id ?? 'sistemas', nombre: '', descripcion: '', requiereBomba: false, familiasPermitidas: [], ejes: [], defaults: {}, campos: [], titulo: '', codigo: '', intro: '', bloques: [], datos: {} }
}
function slug(texto, { mayus = true, sep = '_', max = 24 } = {}) {
  const base = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, sep).replace(new RegExp(`^${sep}|${sep}$`, 'g'), '').slice(0, max)
  return mayus ? base.toUpperCase() : base.charAt(0).toLowerCase() + base.slice(1)
}
function camel(texto) {
  return slug(texto, { mayus: false, sep: ' ' }).split(' ').map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join('')
}

function seleccionar(id) {
  modo.value = 'ver'
  seleccionadoId.value = id
  verPreview.value = false
}
function empezarNuevo() {
  Object.assign(borrador, plantillaVacia())
  modo.value = 'nuevo'
  verPreview.value = false
}
function cancelarNuevo() {
  modo.value = 'ver'
}
function sugerirId() {
  if (!borrador.id && borrador.nombre) borrador.id = slug(borrador.nombre)
}
function crear() {
  if (!puedeCrear.value) return
  borrador.id = slug(borrador.id)
  PLANTILLAS.push(JSON.parse(JSON.stringify(borrador)))
  seleccionar(borrador.id)
}
function quitarItem() {
  if (!confirmarQuitar.value) { confirmarQuitar.value = true; return }
  const i = PLANTILLAS.findIndex((p) => p.id === seleccionadoId.value)
  if (i >= 0) PLANTILLAS.splice(i, 1)
  seleccionadoId.value = null
  confirmarQuitar.value = false
}

function crearTipo() {
  const id = slug(nuevoTipo.nombre, { mayus: false, sep: '-' })
  if (!id || tipoPorId(id)) return
  TIPOS_ITEM.push({ id, nombre: nuevoTipo.nombre.trim(), color: nuevoTipo.color })
  plantilla.value.tipoId = id
  Object.assign(nuevoTipo, { abierto: false, nombre: '' })
}

function toggleFamilia(fid) {
  const arr = plantilla.value.familiasPermitidas
  const i = arr.indexOf(fid)
  i >= 0 ? arr.splice(i, 1) : arr.push(fid)
}
function toggleBomba(on) {
  const p = plantilla.value
  p.requiereBomba = on
  if (on && !p.familiasPermitidas) p.familiasPermitidas = []
  if (on && !p.bloques.includes('bomba')) p.bloques.unshift('bomba', 'caracteristicas')
}
function agregarFilaGolpes() {
  const ultima = modelo.value.desempeno.at(-1)
  modelo.value.desempeno.push(JSON.parse(JSON.stringify({ ...ultima, golpes: ultima.golpes + 10 })))
}
function quitarFilaGolpes(i) {
  if (modelo.value.desempeno.length > 1) modelo.value.desempeno.splice(i, 1)
}
function agregarModelo() {
  const id = nuevoModeloId.value.trim()
  if (!id || !familia.value || familia.value.modelos.some((m) => m.id === id)) return
  const base = modelo.value?.desempeno ?? [{ golpes: 115, S6: { caudalMin: 0, caudalMax: 0, presionMax: 0 }, PV: null }]
  familia.value.modelos.push({ id, desempeno: JSON.parse(JSON.stringify(base)) })
  modActivo.value = id
  nuevoModeloId.value = ''
}

function toggleEje(ejeId) {
  const p = plantilla.value
  const i = p.ejes.indexOf(ejeId)
  if (i >= 0) { p.ejes.splice(i, 1); delete p.defaults[ejeId] }
  else { p.ejes.push(ejeId); p.defaults[ejeId] = EJES[ejeId].valores[0].id }
}
function agregarValorEje(ejeId) {
  EJES[ejeId].valores.push({ id: slug(`v${Date.now().toString(36)}`), label: 'Nuevo valor', codigo: '' })
}
function quitarValorEje(ejeId, i) {
  const eje = EJES[ejeId]
  if (eje.valores.length > 1 && plantilla.value.defaults[ejeId] !== eje.valores[i].id) eje.valores.splice(i, 1)
}
function crearEje() {
  const id = camel(nuevoEje.nombre)
  if (!id || EJES[id]) return
  EJES[id] = { id, nombre: nuevoEje.nombre.trim(), valores: [{ id: 'A', label: 'Opción A', codigo: 'A' }, { id: 'B', label: 'Opción B', codigo: 'B' }] }
  toggleEje(id)
  Object.assign(nuevoEje, { abierto: false, nombre: '' })
}

function agregarBloque(ev) {
  const id = ev.target.value
  if (id) plantilla.value.bloques.push(id)
  ev.target.value = ''
}
function quitarBloque(i) { plantilla.value.bloques.splice(i, 1) }
function moverBloque(i, dir) {
  const arr = plantilla.value.bloques
  const j = i + dir
  if (j < 0 || j >= arr.length) return
  ;[arr[i], arr[j]] = [arr[j], arr[i]]
}
function crearBloque() {
  const titulo = nuevoBloque.titulo.trim()
  if (!titulo) return
  let id = camel(titulo)
  while (bloquePorId(id)) id += '2'
  const lineas = nuevoBloque.texto.split('\n').map((t) => t.trim()).filter(Boolean)
  BLOQUES.push({ id, titulo, variantes: [{ bullets: lineas.map((t) => ({ n: t.startsWith('-') ? 2 : 1, t: t.replace(/^-\s*/, '') })) }] })
  plantilla.value.bloques.push(id)
  Object.assign(nuevoBloque, { abierto: false, titulo: '', texto: '' })
}
function describirCondicion(v) {
  if (!v.cuando) return 'por defecto'
  return Object.entries(v.cuando).map(([eje, val]) => `${EJES[eje]?.nombre ?? eje} = ${EJES[eje]?.valores.find((x) => x.id === val)?.label ?? val}`).join(' y ')
}

function agregarCampo() {
  plantilla.value.campos ??= []
  plantilla.value.campos.push({ id: `campo${plantilla.value.campos.length + 1}`, label: 'Nuevo dato', tipo: 'number', default: 1 })
}
function agregarDato() {
  const k = camel(nuevoDato.clave)
  if (!k) return
  plantilla.value.datos[k] = Number(nuevoDato.valor) || 0
  Object.assign(nuevoDato, { clave: '', valor: '' })
}
function quitarDato(k) { delete plantilla.value.datos[k] }
function ph(nombre) { return '{' + nombre + '}' }
</script>

<template>
  <div class="editor">
    <aside class="ed-lista card" aria-label="Ítems del catálogo">
      <div class="ed-lista-head">
        <div>
          <p class="eyebrow">Catálogo de ítems</p>
          <p class="ed-lista-count">{{ PLANTILLAS.length }} ítems · {{ TIPOS_ITEM.length }} tipos</p>
        </div>
        <button class="btn btn--primary btn-nuevo" :class="{ activo: modo === 'nuevo' }" @click="empezarNuevo">
          <svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          Nuevo ítem
        </button>
      </div>
      <div v-for="t in porTipo" :key="t.id" class="grupo">
        <p class="grupo-nombre"><span class="punto" :style="{ background: t.color }"></span>{{ t.nombre }}<span class="grupo-n">{{ t.items.length }}</span></p>
        <button v-for="p in t.items" :key="p.id" class="fila" :class="{ activa: modo === 'ver' && p.id === seleccionadoId }" @click="seleccionar(p.id)">
          <span class="fila-nombre">{{ p.nombre }}</span>
          <span class="fila-meta">
            <code>{{ p.id }}</code>
            <span v-if="p.requiereBomba">{{ p.familiasPermitidas.length }} fam.</span>
            <span v-if="p.ejes.length">{{ p.ejes.length }} opc.</span>
            <span>{{ p.bloques.length }} bloques</span>
          </span>
        </button>
        <p v-if="!t.items.length" class="grupo-vacio">Sin ítems</p>
      </div>
    </aside>

    <section class="ed-panel card" aria-live="polite">
      <Transition name="panel" mode="out-in">
        <div v-if="!plantilla" key="vacio" class="vacio">
          <p>Elegí un ítem de la lista para editarlo, o creá uno nuevo.</p>
        </div>

        <div v-else :key="modo === 'nuevo' ? 'nuevo' : plantilla.id" class="form">
          <header class="form-head">
            <div class="form-head-txt">
              <p class="eyebrow">{{ modo === 'nuevo' ? 'Nuevo ítem' : 'Editando' }}<template v-if="tipo"> · {{ tipo.nombre }}</template></p>
              <h2>{{ plantilla.nombre || 'Ítem sin nombre' }}</h2>
              <p v-if="modo === 'ver'" class="form-head-nota">Los cambios se aplican al instante en el cotizador y en el PDF de esta sesión. En el sistema real se guardan y afectan solo cotizaciones nuevas.</p>
              <p v-else class="form-head-nota">Completá los datos y creá el ítem. Aparece en el árbol del cotizador apenas se crea.</p>
            </div>
            <div v-if="modo === 'ver'" class="form-head-acc">
              <button class="btn btn--ghost" :class="{ 'btn--peligro': confirmarQuitar }" @click="quitarItem" @blur="confirmarQuitar = false">{{ confirmarQuitar ? '¿Quitar del catálogo?' : 'Quitar ítem' }}</button>
            </div>
          </header>

          <section class="sec">
            <h3>Identidad</h3>
            <div class="grid2">
              <label class="campo">
                <span>Tipo</span>
                <div class="inline">
                  <select v-model="plantilla.tipoId" class="field-input">
                    <option v-for="t in TIPOS_ITEM" :key="t.id" :value="t.id">{{ t.nombre }}</option>
                  </select>
                  <button class="mini" @click="nuevoTipo.abierto = !nuevoTipo.abierto">+ tipo</button>
                </div>
                <div v-if="nuevoTipo.abierto" class="inline sub-form">
                  <input v-model="nuevoTipo.nombre" class="field-input" placeholder="Nombre del tipo, ej. Filtros" @keydown.enter="crearTipo" />
                  <input v-model="nuevoTipo.color" type="color" class="color" aria-label="Color del tipo" />
                  <button class="mini" :disabled="!nuevoTipo.nombre.trim()" @click="crearTipo">Crear</button>
                </div>
              </label>
              <label class="campo">
                <span>Código del ítem <small>identificador interno</small></span>
                <input v-model="plantilla.id" class="field-input field-input--mono" :disabled="modo === 'ver'" placeholder="EJ. FILTRO_Y" @blur="borrador.id = slug(borrador.id)" />
              </label>
              <label class="campo grid-full">
                <span>Nombre <small>como aparece en el árbol</small></span>
                <input v-model="plantilla.nombre" class="field-input" placeholder="Ej. Filtro autolimpiante" @blur="modo === 'nuevo' && sugerirId()" />
              </label>
              <label class="campo grid-full">
                <span>Descripción corta <small>debajo del nombre en el árbol</small></span>
                <input v-model="plantilla.descripcion" class="field-input" placeholder="Una línea que ayude al vendedor a elegirlo" />
              </label>
            </div>
          </section>

          <section class="sec">
            <h3>Cómo se imprime <span class="hint">título, código e introducción del ítem en el PDF</span></h3>
            <label class="campo">
              <span>Título</span>
              <input v-model="plantilla.titulo" class="field-input" placeholder="EJ. FILTRO AUTOLIMPIANTE {materialLinea.codigo}" />
            </label>
            <div class="grid2">
              <label class="campo">
                <span>Código de configuración <small>opcional</small></span>
                <input v-model="plantilla.codigo" class="field-input field-input--mono" placeholder="EJ. FLT {bomba}" />
              </label>
              <label class="campo">
                <span>Introducción <small>opcional, un párrafo</small></span>
                <input v-model="plantilla.intro" class="field-input" placeholder="Recomendamos…" />
              </label>
            </div>
            <p class="nota">Entre llaves se reemplaza por datos reales. Disponibles: <code v-for="ph in PLACEHOLDERS" :key="ph">{{ ph }}</code><code v-for="e in plantilla.ejes" :key="e">{{ ph(e + '.codigo') }}</code><code v-for="(v, k) in plantilla.datos" :key="k">{{ ph(k) }}</code><code v-for="c in plantilla.campos ?? []" :key="c.id">{{ ph(c.id) }}</code></p>
          </section>

          <section class="sec">
            <div class="sec-row">
              <h3>Bomba dosificadora</h3>
              <label class="switch" aria-label="El ítem lleva bomba">
                <input type="checkbox" :checked="plantilla.requiereBomba" @change="toggleBomba($event.target.checked)" />
                <span class="track"><span class="thumb"></span></span>
              </label>
              <span class="sec-row-txt">{{ plantilla.requiereBomba ? 'El vendedor elige familia y modelo en el árbol' : 'Sin bomba: el ítem es una hoja directa del árbol' }}</span>
            </div>
            <template v-if="plantilla.requiereBomba">
              <div class="chips">
                <button v-for="f in FAMILIAS_BOMBA" :key="f.id" class="chip chip--btn" :class="{ on: plantilla.familiasPermitidas.includes(f.id) }" @click="toggleFamilia(f.id)">{{ f.nombre }}<small>{{ f.modelos.length }} mod.</small></button>
              </div>
              <template v-if="familia">
                <div class="tabs">
                  <button v-for="f in familiasPermitidas" :key="f.id" class="tab" :class="{ on: f.id === familia.id }" @click="famActiva = f.id; modActivo = null">{{ f.nombre }}</button>
                </div>
                <div class="chips">
                  <button v-for="m in familia.modelos" :key="m.id" class="chip chip--btn chip--mono" :class="{ on: modelo?.id === m.id }" @click="modActivo = m.id">{{ m.id }}</button>
                  <span class="inline">
                    <input v-model="nuevoModeloId" class="in-mini" :placeholder="`Nuevo modelo ${familia.id}…`" @keydown.enter="agregarModelo" />
                    <button class="mini" :disabled="!nuevoModeloId.trim()" @click="agregarModelo">+ modelo</button>
                  </span>
                </div>
                <table v-if="modelo" class="tabla">
                  <thead><tr><th>Golpes/min</th><th>Cabezal</th><th class="num">Caudal mín. l/h</th><th class="num">Caudal máx. l/h</th><th class="num">Presión máx. bar</th></tr></thead>
                  <tbody>
                    <template v-for="(d, di) in modelo.desempeno" :key="di">
                      <tr v-for="(cab, ci) in ['S6', 'PV'].filter((c) => d[c])" :key="cab">
                        <td><input v-if="ci === 0" v-model.number="d.golpes" type="number" class="celda" /></td>
                        <td>{{ cab }} · {{ familia.cabezales[cab] }}</td>
                        <td class="num"><input v-model.number="d[cab].caudalMin" type="number" step="any" class="celda" /></td>
                        <td class="num"><input v-model.number="d[cab].caudalMax" type="number" step="any" class="celda" /></td>
                        <td class="num"><input v-model.number="d[cab].presionMax" type="number" step="any" class="celda" /><button v-if="ci === 0" class="mini mini--del" @click="quitarFilaGolpes(di)" aria-label="Quitar fila">×</button></td>
                      </tr>
                    </template>
                  </tbody>
                </table>
                <div class="inline"><button class="mini" @click="agregarFilaGolpes">+ fila de golpes</button><span class="nota">Compartido: la tabla del modelo es la misma para todos los ítems que lo usan.</span></div>
                <details class="det">
                  <summary>Textos de la familia {{ familia.nombre }}</summary>
                  <textarea v-for="(p, i) in familia.descripcion" :key="i" v-model="familia.descripcion[i]" class="ta" rows="3"></textarea>
                  <div v-for="(c, i) in familia.caracteristicasFijas" :key="i" class="inline"><input v-model="familia.caracteristicasFijas[i]" class="in-linea" /><button class="mini mini--del" @click="familia.caracteristicasFijas.splice(i, 1)" aria-label="Quitar">×</button></div>
                  <button class="mini" @click="familia.caracteristicasFijas.push('')">+ característica</button>
                </details>
              </template>
            </template>
          </section>

          <section class="sec">
            <h3>Opciones que elige el vendedor <span class="hint">cada opción cambia título, código y variantes</span></h3>
            <div class="ejes">
              <div v-for="(eje, ejeId) in EJES" :key="ejeId" class="eje" :class="{ on: plantilla.ejes.includes(ejeId) }">
                <label class="eje-head">
                  <input type="checkbox" :checked="plantilla.ejes.includes(ejeId)" @change="toggleEje(ejeId)" />
                  <span class="eje-nombre">{{ eje.nombre }}</span>
                  <code class="eje-id">{{ ejeId }}</code>
                </label>
                <template v-if="plantilla.ejes.includes(ejeId)">
                  <div v-for="(v, i) in eje.valores" :key="v.id" class="valor" :class="{ def: plantilla.defaults[ejeId] === v.id }">
                    <input type="radio" :name="`def-${ejeId}`" :checked="plantilla.defaults[ejeId] === v.id" @change="plantilla.defaults[ejeId] = v.id" :aria-label="`Default ${v.label}`" title="Valor por defecto" />
                    <input v-model="v.label" class="in-linea" placeholder="Etiqueta" />
                    <input v-model="v.codigo" class="in-mini in-mini--cod" placeholder="cód." />
                    <button class="mini mini--del" :disabled="plantilla.defaults[ejeId] === v.id" @click="quitarValorEje(ejeId, i)" aria-label="Quitar valor">×</button>
                  </div>
                  <button class="mini" @click="agregarValorEje(ejeId)">+ valor</button>
                </template>
              </div>
            </div>
            <div class="inline">
              <button class="mini" @click="nuevoEje.abierto = !nuevoEje.abierto">+ nueva opción</button>
              <template v-if="nuevoEje.abierto">
                <input v-model="nuevoEje.nombre" class="field-input" placeholder="Nombre, ej. Grado de filtrado" @keydown.enter="crearEje" />
                <button class="mini" :disabled="!nuevoEje.nombre.trim()" @click="crearEje">Crear con 2 valores</button>
              </template>
            </div>
          </section>

          <section class="sec">
            <h3>Datos que se piden al cotizar <span class="hint">números sueltos, ej. días o años</span></h3>
            <div v-for="(c, i) in plantilla.campos ?? []" :key="i" class="inline">
              <input v-model="c.id" class="in-mini" placeholder="id" />
              <input v-model="c.label" class="in-linea" placeholder="Etiqueta" />
              <input v-model.number="c.default" type="number" class="celda" />
              <button class="mini mini--del" @click="plantilla.campos.splice(i, 1)" aria-label="Quitar">×</button>
            </div>
            <button class="mini" @click="agregarCampo">+ dato</button>
          </section>

          <section class="sec">
            <h3>Bloques de descripción <span class="hint">{{ plantilla.bloques.length }} en orden de impresión</span></h3>
            <ol class="bloques">
              <li v-for="(id, i) in plantilla.bloques" :key="id" class="bloque">
                <div class="bloque-head">
                  <span class="bloque-titulo">{{ bloquePorId(id)?.titulo ?? id }}</span>
                  <code>{{ id }}</code>
                  <span class="bloque-acc">
                    <button class="mini" :disabled="i === 0" @click="moverBloque(i, -1)" aria-label="Subir">↑</button>
                    <button class="mini" :disabled="i === plantilla.bloques.length - 1" @click="moverBloque(i, 1)" aria-label="Bajar">↓</button>
                    <button class="mini mini--del" @click="quitarBloque(i)" aria-label="Quitar bloque">×</button>
                  </span>
                </div>
                <p v-if="bloquePorId(id)?.especial" class="nota">Texto de la familia de bomba elegida. Se edita arriba, en Bomba dosificadora.</p>
                <details v-else-if="bloquePorId(id)" class="det">
                  <summary>{{ bloquePorId(id).variantes.length }} variante{{ bloquePorId(id).variantes.length === 1 ? '' : 's' }}</summary>
                  <div v-for="(v, vi) in bloquePorId(id).variantes" :key="vi" class="variante">
                    <span class="var" :class="{ 'var--omitir': v.omitir }">{{ describirCondicion(v) }}{{ v.omitir ? ' → no se imprime' : '' }}</span>
                    <template v-if="!v.omitir">
                      <textarea v-for="(p, pi) in v.parrafos ?? []" :key="`p${pi}`" v-model="v.parrafos[pi]" class="ta" rows="2"></textarea>
                      <div v-for="(bl, bi) in v.bullets ?? []" :key="`b${bi}`" class="inline" :class="`n${bl.n}`">
                        <input v-model="bl.t" class="in-linea" />
                        <button class="mini mini--del" @click="v.bullets.splice(bi, 1)" aria-label="Quitar línea">×</button>
                      </div>
                      <button class="mini" @click="(v.bullets ??= []).push({ n: 1, t: '' })">+ línea</button>
                    </template>
                  </div>
                </details>
              </li>
            </ol>
            <div class="inline">
              <select class="field-input sel-bloque" @change="agregarBloque" aria-label="Agregar bloque de la biblioteca">
                <option value="">Agregar bloque de la biblioteca…</option>
                <option v-for="b in bloquesDisponibles" :key="b.id" :value="b.id">{{ b.titulo }} ({{ b.id }})</option>
              </select>
              <button class="mini" @click="nuevoBloque.abierto = !nuevoBloque.abierto">+ bloque nuevo</button>
            </div>
            <div v-if="nuevoBloque.abierto" class="sub-form col">
              <input v-model="nuevoBloque.titulo" class="field-input" placeholder="Título del bloque, ej. Filtro autolimpiante, compuesto por:" />
              <textarea v-model="nuevoBloque.texto" class="ta" rows="4" placeholder="Una línea por viñeta. Empezá con - para una viñeta de segundo nivel. Podés usar {placeholders}."></textarea>
              <div class="inline"><button class="btn btn--primary" :disabled="!nuevoBloque.titulo.trim()" @click="crearBloque">Crear bloque y agregarlo</button><button class="btn btn--ghost" @click="nuevoBloque.abierto = false">Cancelar</button></div>
            </div>
          </section>

          <section class="sec">
            <h3>Datos fijos <span class="hint">medidas y pesos del modelo, usables como placeholder</span></h3>
            <dl class="kv">
              <div v-for="(v, k) in plantilla.datos" :key="k"><dt>{{ k }}</dt><dd><input v-model.number="plantilla.datos[k]" type="number" class="celda" /><button class="mini mini--del" @click="quitarDato(k)" aria-label="Quitar dato">×</button></dd></div>
            </dl>
            <div class="inline">
              <input v-model="nuevoDato.clave" class="in-mini" placeholder="clave, ej. peso" @keydown.enter="agregarDato" />
              <input v-model="nuevoDato.valor" type="number" class="celda" placeholder="0" @keydown.enter="agregarDato" />
              <button class="mini" :disabled="!nuevoDato.clave.trim()" @click="agregarDato">+ dato fijo</button>
            </div>
          </section>

          <section v-if="modo === 'ver'" class="sec">
            <div class="sec-row">
              <h3>Vista previa en el PDF</h3>
              <button class="btn btn--ghost" @click="verPreview = !verPreview">{{ verPreview ? 'Ocultar' : 'Mostrar' }}</button>
              <span class="sec-row-txt">con las opciones por defecto</span>
            </div>
            <Transition name="panel">
              <div v-if="verPreview" class="paper">
                <FlowBlock v-for="(b, i) in flujo" :key="i" :block="b" />
              </div>
            </Transition>
          </section>

          <footer class="form-foot">
            <ul v-if="errores.length" class="errores">
              <li v-for="e in errores" :key="e">{{ e }}</li>
            </ul>
            <div v-if="modo === 'nuevo'" class="inline">
              <button class="btn btn--ghost" @click="cancelarNuevo">Cancelar</button>
              <button class="btn btn--primary" :disabled="!puedeCrear" @click="crear">Crear ítem</button>
            </div>
          </footer>
        </div>
      </Transition>
    </section>
  </div>
</template>

<style scoped>
.editor { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: var(--space-4); align-items: start; }
.ed-lista { padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-4); position: sticky; top: 0; max-height: calc(100vh - 220px); overflow-y: auto; }
.ed-lista-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); }
.ed-lista-count { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 2px; }
.btn-nuevo { padding: 8px 12px; font-size: var(--font-size-xs); }
.btn-nuevo.activo { background: var(--color-navy); }
.grupo { display: flex; flex-direction: column; gap: 2px; }
.grupo-nombre { display: flex; align-items: center; gap: 6px; font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); padding: 4px 6px; }
.grupo-n { margin-left: auto; font-family: var(--font-mono); font-size: 10px; color: var(--color-text-disabled); }
.grupo-vacio { font-size: var(--font-size-xs); color: var(--color-text-disabled); padding: 2px 10px; font-style: italic; }
.punto { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
.fila { display: flex; flex-direction: column; gap: 2px; text-align: left; padding: 7px 10px; border-radius: var(--radius-md); transition: background 150ms ease, color 150ms ease; }
.fila:hover { background: var(--color-neutral-100); }
.fila.activa { background: var(--color-primary); color: #fff; }
.fila-nombre { font-size: var(--font-size-sm); font-weight: 500; line-height: 1.3; }
.fila-meta { display: flex; gap: 8px; font-size: 10.5px; color: var(--color-text-disabled); font-family: var(--font-mono); }
.fila.activa .fila-meta { color: rgba(255,255,255,0.75); }

.ed-panel { padding: var(--space-6); min-height: 400px; }
.vacio { display: flex; align-items: center; justify-content: center; min-height: 320px; color: var(--color-text-disabled); font-size: var(--font-size-sm); text-align: center; }
.form { display: flex; flex-direction: column; gap: var(--space-6); }
.form-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
.form-head h2 { font-size: var(--font-size-xl); font-weight: 600; margin-top: 4px; letter-spacing: -0.01em; }
.form-head-nota { font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-top: 6px; max-width: 64ch; line-height: 1.5; }
.btn--peligro { color: var(--color-error); border-color: var(--color-error); background: var(--color-error-light); }

.sec { display: flex; flex-direction: column; gap: var(--space-3); padding-top: var(--space-5); border-top: 1px dashed var(--color-neutral-300); }
.sec h3 { font-size: var(--font-size-md); font-weight: 600; }
.hint { font-weight: 400; color: var(--color-text-disabled); margin-left: 6px; font-size: var(--font-size-xs); }
.sec-row { display: flex; align-items: center; gap: var(--space-3); }
.sec-row-txt { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3) var(--space-4); }
.grid-full { grid-column: 1 / -1; }
.campo { display: flex; flex-direction: column; gap: 4px; }
.campo > span { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); }
.campo > span small { font-weight: 400; color: var(--color-text-disabled); margin-left: 4px; }
.campo .field-input { width: 100%; }
.field-input:disabled { background: var(--color-surface-2); color: var(--color-text-secondary); }
.inline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.inline.n2 { padding-left: 18px; }
.col { flex-direction: column; align-items: stretch; }
.sub-form { padding: 10px; background: var(--color-surface-2); border: 1px dashed var(--color-neutral-300); border-radius: var(--radius-md); }
.sub-form .field-input { flex: 1; min-width: 160px; }
.color { width: 36px; height: 34px; padding: 2px; border: 1px solid var(--color-neutral-300); border-radius: 6px; background: var(--color-surface); }
.nota { font-size: var(--font-size-xs); color: var(--color-text-disabled); line-height: 1.6; }
.nota code { font-size: 10.5px; background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: 3px; padding: 0 4px; margin-right: 4px; }

.chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chip { font-size: var(--font-size-xs); padding: 5px 10px; border-radius: var(--radius-full); border: 1px solid var(--color-neutral-300); color: var(--color-text-secondary); background: var(--color-surface); transition: background 150ms ease, border-color 150ms ease, color 150ms ease; }
.chip small { font-family: var(--font-mono); color: var(--color-text-disabled); margin-left: 5px; }
.chip--btn:hover { border-color: var(--color-primary); }
.chip--btn:active { transform: scale(0.97); }
.chip.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; font-weight: 600; }
.chip.on small { color: rgba(255,255,255,0.7); }
.chip--mono { font-family: var(--font-mono); }
.tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--color-neutral-200); }
.tab { padding: 6px 12px; font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-secondary); border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color 150ms ease, border-color 150ms ease; }
.tab.on { color: var(--color-primary); border-bottom-color: var(--color-primary); font-weight: 600; }

.tabla { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.tabla th { text-align: left; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-disabled); padding: 5px 6px; border-bottom: 1px solid var(--color-neutral-200); }
.tabla td { padding: 4px 6px; border-bottom: 1px solid var(--color-neutral-100); white-space: nowrap; }
.tabla .num { text-align: right; font-family: var(--font-mono); }
.celda { width: 72px; padding: 4px 6px; border: 1px solid var(--color-neutral-300); border-radius: 4px; font-family: var(--font-mono); font-size: var(--font-size-sm); text-align: right; background: var(--color-surface); }
.in-mini { padding: 6px 8px; border: 1px solid var(--color-neutral-300); border-radius: 4px; font-size: var(--font-size-xs); font-family: var(--font-mono); width: 150px; background: var(--color-surface); }
.in-mini--cod { width: 64px; }
.in-linea { flex: 1; min-width: 120px; padding: 6px 8px; border: 1px solid var(--color-neutral-300); border-radius: 4px; font-size: var(--font-size-sm); background: var(--color-surface); }
.ta { width: 100%; padding: 6px 8px; border: 1px solid var(--color-neutral-300); border-radius: 4px; font-size: var(--font-size-sm); font-family: inherit; line-height: 1.5; resize: vertical; background: var(--color-surface); }
.celda:focus, .in-mini:focus, .in-linea:focus, .ta:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 2px var(--color-primary-light); }
.mini { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-primary); padding: 5px 9px; border: 1px dashed var(--color-neutral-300); border-radius: 4px; background: var(--color-surface); transition: background 150ms ease, border-color 150ms ease; white-space: nowrap; }
.mini:hover:not(:disabled) { background: var(--color-primary-light); border-color: var(--color-primary); }
.mini:disabled { opacity: 0.4; cursor: not-allowed; }
.mini--del { color: var(--color-text-disabled); border-color: transparent; padding: 2px 6px; font-size: 14px; line-height: 1; }
.mini--del:hover:not(:disabled) { background: var(--color-error-light); color: var(--color-error); border-color: transparent; }
.det { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; background: var(--color-surface-2); }
.det summary { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); cursor: pointer; }

.ejes { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 8px; }
.eje { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 8px 10px; display: flex; flex-direction: column; gap: 5px; background: var(--color-surface-2); transition: border-color 150ms ease, background 150ms ease; }
.eje.on { background: var(--color-surface); border-color: var(--color-primary); }
.eje-head { display: flex; align-items: center; gap: 8px; cursor: pointer; }
.eje-head input { accent-color: var(--color-primary); }
.eje-nombre { font-size: var(--font-size-sm); font-weight: 600; }
.eje-id { margin-left: auto; font-size: 10px; color: var(--color-text-disabled); }
.valor { display: flex; align-items: center; gap: 6px; }
.valor input[type="radio"] { accent-color: var(--color-primary); }
.valor.def .in-linea { border-color: var(--color-primary); }

.bloques { display: flex; flex-direction: column; gap: 6px; counter-reset: b; }
.bloque { border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 8px 10px; background: var(--color-surface); display: flex; flex-direction: column; gap: 6px; }
.bloque-head { display: flex; align-items: center; gap: 8px; }
.bloque-head::before { counter-increment: b; content: counter(b); font-family: var(--font-mono); font-size: 10.5px; color: var(--color-text-disabled); min-width: 16px; }
.bloque-titulo { font-size: var(--font-size-sm); font-weight: 600; }
.bloque-head code { font-size: 10px; color: var(--color-text-disabled); }
.bloque-acc { margin-left: auto; display: flex; gap: 4px; }
.variante { display: flex; flex-direction: column; gap: 4px; padding: 8px; background: var(--color-surface); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); }
.var { align-self: flex-start; font-size: 10.5px; color: var(--color-text-secondary); background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-sm); padding: 1px 6px; }
.var--omitir { color: var(--color-text-disabled); text-decoration: line-through; }
.sel-bloque { flex: 1; min-width: 240px; max-width: 420px; }

.kv { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
.kv div { background: var(--color-surface-2); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); padding: 6px 10px; }
.kv dt { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-disabled); }
.kv dd { display: flex; align-items: center; gap: 4px; margin-top: 2px; }

.paper { background: #fff; padding: 36px 40px; box-shadow: 0 4px 24px rgba(22, 27, 38, 0.18); color: #232B3B; max-width: 720px; }
.form-foot { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); padding-top: var(--space-4); border-top: 1px solid var(--color-neutral-200); }
.errores { font-size: var(--font-size-xs); color: var(--color-warning, #B7791F); display: flex; flex-direction: column; gap: 2px; padding-left: 16px; list-style: disc; }
.form-foot .inline { margin-left: auto; flex-wrap: nowrap; }

.panel-enter-active { transition: opacity 200ms var(--ease-enter), transform 200ms var(--ease-enter); }
.panel-leave-active { transition: opacity 120ms ease-out, transform 120ms ease-out; }
.panel-enter-from, .panel-leave-to { opacity: 0; transform: translateY(6px); }
@media (prefers-reduced-motion: reduce) { .panel-enter-active, .panel-leave-active, .fila, .chip, .eje { transition: none; } }
@media (max-width: 1100px) { .editor { grid-template-columns: 1fr; } .ed-lista { position: static; max-height: none; } }
</style>
