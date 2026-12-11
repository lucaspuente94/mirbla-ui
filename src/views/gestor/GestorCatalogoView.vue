<script setup lang="ts">
import { ref, computed, onMounted, shallowRef, watch, nextTick } from 'vue'
import { useCatalogoStore } from '@/stores/catalogo'
import type { NodoCatalogoApiDto } from '@/types'
import {
  apiCrearTipo, apiActualizarTipo,
  apiCrearPlantilla, apiActualizarPlantilla,
  apiAgregarEjeAPlantilla, apiQuitarEjeAPlantilla,
  apiAgregarBloqueAPlantilla, apiQuitarBloqueAPlantilla,
  apiCrearNodo, apiActualizarNodo,
  apiAgregarFamiliaAPlantilla, apiQuitarFamiliaAPlantilla,
  apiCrearFilaDesempeno, apiActualizarFilaDesempeno, apiEliminarFilaDesempeno,
  apiCrearEje, apiCrearBloque,
  apiCrearValorEje, apiActualizarValorEje, apiEliminarValorEje,
  apiGuardarTextoBloque,
  apiPatchParrafosPlantilla,
  apiEliminarTipo, apiEliminarPlantilla, apiEliminarNodo,
  apiPlaceholdersDesconocidos,
} from '@/api/admin'
import { mensajeDeError } from '@/api/errores'
import { soloEnfasis } from '@/domain/htmlSeguro'

// ── Tipos de datos locales ─────────────────────────────────────────────────

interface Tipo { id: string; tipoItemId: number; nombre: string; color: string }
interface Plantilla {
  id: string; tipoId: string; nombre: string; descripcion?: string
  requiereBomba?: boolean; familiasPermitidas: string[]
  ejes: string[]; bloques: string[]
  parrafos: string[]
  usaNomenclador: boolean
  mandatorio: boolean
}
interface Familia { id: string; nombre: string; svgKey?: string; modelos: Modelo[]; parrafoEstandar: string[]; caracteristicasFijas: string[]; motorEstandar: string }
interface FilaDesempeno { id: number; golpesPorMinuto: number; cabezalCodigo: string; cabezalDescripcion: string; caudalMinLh: number; caudalMaxLh: number; presionMaxBar: number }
interface Modelo { id: string; familiaId: string; nombre: string; descripcion?: string; tablaDesempeno: FilaDesempeno[] }

interface ValorEje { id: string; codigo: string; codigoCorto: string | null; subCodigo: string | null; textoDraft: boolean; etiqueta: string; textoComercial: string; condicion: Record<string, string>; orden: number }
interface EjeDetalle { id: string; nombre: string; descripcion?: string; valores: ValorEje[] }

interface BulletApi { n: number; t: string; flags?: string[] }
interface VarianteApi {
  id: number; condicion: Record<string, unknown>; parrafos: string[]; bullets: BulletApi[]
  omitir?: boolean; flagAConfirmar?: boolean; flagNotaImportante?: boolean; flagDesvio?: boolean; orden?: number
}
interface BloqueDetalle { id: string; titulo: string; tipoBloque: string; especial: string | null; ordenSugerido: number | null; variantes: VarianteApi[] }

type SelKind = 'tipo' | 'plantilla' | 'familia' | 'modelo'
interface Sel { kind: SelKind; tipoId?: string; plantillaId?: string; familiaId?: string; modeloId?: string }

const COLORES = ['#7B2D8B','#2458A6','#1B6CA8','#C85A00','#334155','#1A7A4A','#6B7385']

// ── Store ──────────────────────────────────────────────────────────────────

const props = defineProps<{ modo: 'bombas' | 'productos' }>()

const store = useCatalogoStore()

// ── Helpers de nodo (acceso al árbol genérico) ────────────────────────────

function nodoPorId(id: string): NodoCatalogoApiDto | null {
  return store.nodoCatalogoPorId(id)
}

// ── Estado del árbol ───────────────────────────────────────────────────────

const sel = ref<Sel | null>(null)
const abiertos = ref<Set<string>>(new Set())
const busqueda = ref('')

// ── Datos derivados ────────────────────────────────────────────────────────

/** Categorías que el sistema usa para armar el árbol de bombas; no son productos que se coticen solos. */
const TIPOS_INTERNOS_DE_BOMBA = ['familia-bomba', 'modelo-bomba']

const tipos = computed<Tipo[]>(() => {
  const raw = ((store.arbol as any)?.tipos ?? []).filter((t: any) => !TIPOS_INTERNOS_DE_BOMBA.includes(String(t.id)))
  return raw.map((t: any, i: number) => ({ id: String(t.id), tipoItemId: t.tipoItemId, nombre: t.nombre, color: t.color ?? COLORES[i % COLORES.length] }))
})

const plantillas = computed<Plantilla[]>(() =>
  (store.plantillas as any[]).map((p: any) => ({
    id: p.id, tipoId: String(p.tipoId), nombre: p.nombre, descripcion: p.descripcion,
    requiereBomba: !!p.requiereBomba,
    familiasPermitidas: p.familiasPermitidas ?? [],
    ejes: p.ejes ?? [], bloques: p.bloques ?? [],
    parrafos: Array.isArray(p.camposAdicionales?.parrafos) ? p.camposAdicionales.parrafos : [],
    usaNomenclador: !!p.usaNomenclador,
    mandatorio: !!p.mandatorio,
  }))
)

const familias = computed<Familia[]>(() =>
  (store.familias as any[]).map((f: any) => ({
    id: f.id, nombre: f.nombre, svgKey: f.svgKey,
    parrafoEstandar: Array.isArray(f.parrafoEstandar) ? f.parrafoEstandar : [],
    caracteristicasFijas: Array.isArray(f.caracteristicasFijas) ? f.caracteristicasFijas : [],
    motorEstandar: f.motorEstandar ?? '',
    modelos: (f.modelos ?? []).map((m: any) => {
      const filas = m.tablaDesempeno ?? []
      const caudalMin = filas.length ? Math.min(...filas.map((r: any) => Number(r.caudalMinLh))) : null
      const caudalMax = filas.length ? Math.max(...filas.map((r: any) => Number(r.caudalMaxLh))) : null
      const presMax = filas.length ? Math.max(...filas.map((r: any) => Number(r.presionMaxBar))) : null
      const descripcion = filas.length ? `${caudalMin} – ${caudalMax} l/h · hasta ${presMax} bar` : undefined
      const filasMapped: FilaDesempeno[] = filas.map((r: any) => ({
        id: r.id, golpesPorMinuto: r.golpesPorMinuto, cabezalCodigo: r.cabezalCodigo,
        cabezalDescripcion: r.cabezalDescripcion ?? '',
        caudalMinLh: Number(r.caudalMinLh), caudalMaxLh: Number(r.caudalMaxLh), presionMaxBar: Number(r.presionMaxBar),
      }))
      return { id: m.id, familiaId: f.id, nombre: m.nombre ?? m.id, descripcion, tablaDesempeno: filasMapped }
    }),
  }))
)

function plantillasDeTipo(tipoId: string) {
  return plantillas.value.filter((p) => p.tipoId === tipoId)
}

function familiasDePermitidas(ids: string[]) {
  return familias.value.filter((f) => ids.includes(f.id))
}

function familiaPorId(id: string) { return familias.value.find((f) => f.id === id) ?? null }
function plantillaPorId(id: string) { return plantillas.value.find((p) => p.id === id) ?? null }
function tipoPorId(id: string) { return tipos.value.find((t) => t.id === id) ?? null }

const ejesDetalle = computed<EjeDetalle[]>(() =>
  (store.ejes as any[]).map((e: any) => ({
    id: e.id, nombre: e.nombre, descripcion: e.descripcion,
    valores: (e.valores ?? []).map((v: any): ValorEje => ({
      id: v.id, codigo: v.codigoCorto ?? v.id, codigoCorto: v.codigoCorto ?? null,
      subCodigo: v.subCodigo ?? null, textoDraft: !!v.textoDraft, etiqueta: v.etiqueta,
      textoComercial: v.textoComercial ?? '', condicion: v.condicion ?? {}, orden: v.orden ?? 0,
    })).sort((a: ValorEje, b: ValorEje) => a.orden - b.orden),
  }))
)
function ejePorId(id: string) { return ejesDetalle.value.find((e) => e.id === id) ?? null }

// Busqueda
const busqHits = computed<Set<string> | null>(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return null
  const hits = new Set<string>()
  if (props.modo === 'bombas') {
    familias.value.forEach((f) => {
      const coinciden = f.nombre.toLowerCase().includes(q)
        ? f.modelos
        : f.modelos.filter((m) => m.nombre.toLowerCase().includes(q) || m.descripcion?.toLowerCase().includes(q))
      coinciden.forEach((m) => hits.add(m.id))
      if (coinciden.length || f.nombre.toLowerCase().includes(q)) hits.add(`fam:${f.id}`)
    })
    return hits
  }
  tipos.value.forEach((t) => {
    let tipoMatch = t.nombre.toLowerCase().includes(q)
    plantillasDeTipo(t.id).forEach((p) => {
      const pMatch = [p.nombre, p.descripcion].filter(Boolean).some((s) => s!.toLowerCase().includes(q))
      let pHit = false
      familiasDePermitidas(p.familiasPermitidas).forEach((f) => {
        const fMatch = f.nombre.toLowerCase().includes(q)
        let fHit = false
        f.modelos.forEach((m) => {
          if (m.nombre.toLowerCase().includes(q) || m.descripcion?.toLowerCase().includes(q)) {
            hits.add(m.id); fHit = true
          }
        })
        if (fMatch || fHit) { hits.add(`fam:${f.id}`); pHit = true }
      })
      if (pMatch || pHit) { hits.add(`pl:${p.id}`); tipoMatch = true }
    })
    if (tipoMatch) hits.add(t.id)
  })
  return hits
})

watch(busqHits, (h) => {
  if (!h) return
  const s = new Set(abiertos.value)
  h.forEach((id) => s.add(id))
  abiertos.value = s
})

function toggle(id: string) {
  const s = new Set(abiertos.value)
  s.has(id) ? s.delete(id) : s.add(id)
  abiertos.value = s
}

function abrir(id: string) {
  if (!abiertos.value.has(id)) toggle(id)
}

/** Otros productos que comparten una opción o un texto: editarlo los cambia a todos. */
function otrosQueUsan(campo: 'ejes' | 'bloques', id: string): string {
  return plantillas.value
    .filter((p) => p.id !== activaPlantilla.value?.id && p[campo].includes(id))
    .map((p) => p.nombre)
    .join(', ')
}

const productosDeLaFamilia = computed(() =>
  activaFamilia.value ? plantillas.value.filter((p) => p.familiasPermitidas.includes(activaFamilia.value!.id)) : [],
)

function visible(id: string) { return !busqHits.value || busqHits.value.has(id) }

// ── Carga ──────────────────────────────────────────────────────────────────

onMounted(async () => {
  if (!store.cargado) await store.cargar()
  tipos.value.forEach((t) => { abiertos.value.add(t.id) })
})

async function recargar() {
  store.invalidar()
  sel.value = null
  await store.cargar()
  tipos.value.forEach((t) => { abiertos.value.add(t.id) })
}

async function recargarYResel(fn: () => void) {
  store.invalidar()
  await store.cargar()
  tipos.value.forEach((t) => { abiertos.value.add(t.id) })
  fn()
}

// ── Selección ──────────────────────────────────────────────────────────────

function selTipo(id: string) { sel.value = { kind: 'tipo', tipoId: id }; resetEdit() }
function selPlantilla(id: string) { sel.value = { kind: 'plantilla', plantillaId: id }; resetEdit() }
function selFamilia(id: string) { sel.value = { kind: 'familia', familiaId: id }; resetEdit() }
function selModelo(familiaId: string, modeloId: string) { sel.value = { kind: 'modelo', familiaId, modeloId }; resetEdit() }

const activoTipo = computed(() => sel.value?.kind === 'tipo' ? tipoPorId(sel.value.tipoId!) : null)
const activaPlantilla = computed(() => sel.value?.kind === 'plantilla' ? plantillaPorId(sel.value.plantillaId!) : null)
const activaFamilia = computed(() => sel.value?.kind === 'familia' ? familiaPorId(sel.value.familiaId!) : null)
const activoModelo = computed(() => {
  if (sel.value?.kind !== 'modelo') return null
  return familiaPorId(sel.value.familiaId!)?.modelos.find((m) => m.id === sel.value!.modeloId!) ?? null
})

const plantillaDeLaFamiliaActiva = computed(() => {
  const familiaId = sel.value?.familiaId
  if (!familiaId) return null
  return (store.plantillas as any[]).find((p: any) => (p.familiasPermitidas ?? []).includes(familiaId)) ?? null
})

const ejesDelModelo = computed<EjeDetalle[]>(() => {
  const p = plantillaDeLaFamiliaActiva.value
  if (!p) return []
  return (p.ejes ?? []).map((id: string) => ejePorId(id)).filter(Boolean) as EjeDetalle[]
})

const activaNodoSchema = computed<Array<{ key: string; label: string; tipo: string }>>(() => {
  const id = sel.value?.kind === 'familia' ? sel.value.familiaId!
            : sel.value?.kind === 'modelo' ? sel.value.modeloId!
            : null
  if (!id) return []
  return nodoPorId(id)?.schemaNodo ?? []
})

// ── Formularios de edición ─────────────────────────────────────────────────

const saving = shallowRef(false)
const guardadoOk = shallowRef(false)
const errGuardado = shallowRef('')

// Textos generales de plantilla
const parrafosEdit = ref<string[]>([])
const savingParrafos = shallowRef(false)
const parrafosOk = shallowRef(false)
const errParrafos = shallowRef('')

// Por id y no por objeto: cada recarga del catálogo crea un objeto nuevo y pisaría lo que se está escribiendo.
watch(() => activaPlantilla.value?.id, () => {
  parrafosEdit.value = [...(activaPlantilla.value?.parrafos ?? [])]
}, { immediate: true })

async function guardarParrafosPlantilla() {
  const p = activaPlantilla.value; if (!p) return
  savingParrafos.value = true; errParrafos.value = ''; parrafosOk.value = false
  try {
    const parrafos = parrafosEdit.value.filter(s => s.trim())
    await apiPatchParrafosPlantilla(p.id, parrafos)
    parrafosEdit.value = parrafos
    await recargarYResel(() => selPlantilla(p.id))
    await avisarPlaceholders(parrafos)
    parrafosOk.value = true; setTimeout(() => { parrafosOk.value = false }, 2000)
  } catch (e) { errParrafos.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { savingParrafos.value = false }
}

const editForm = ref<Record<string, any>>({})
const modoEdicion = shallowRef<string | null>(null)
const nuevaPlantillaTipoId = ref('')
const nuevoModeloFamiliaId = ref('')

function resetEdit() {
  saving.value = false; guardadoOk.value = false; errGuardado.value = ''
  errEliminar.value = ''; avisoPlaceholders.value = ''
  modoEdicion.value = null; editForm.value = {}
  showNuevoEje.value = false; showNuevoBloque.value = false
  nuevoEjeNombre.value = ''; nuevoBloqueNombre.value = ''
  nuevoEjeOpciones.value = [{ campo: '', valor: '' }]
  showNuevaFamPermitida.value = false; nuevaFamPermitidaId.value = ''
}

// ── Contenteditable (rich text) ────────────────────────────────────────────

const richRefs: Record<string, HTMLElement | null> = {}
function regRich(key: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (el: any) => { richRefs[key] = el as HTMLElement | null }
}
function initRich(key: string, html: string) {
  nextTick(() => { if (richRefs[key]) richRefs[key]!.innerHTML = html })
}

function htmlToLines(html: string, conservarSangria = false): string[] {
  return html
    .replace(/<div>/gi, '\n').replace(/<\/div>/gi, '')
    .replace(/<p>/gi, '\n').replace(/<\/p>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map(l => soloEnfasis(l.replace(/<(?!\/?(?:b|strong|em|i)\b)[^>]+>/gi, '')))
    .map(l => conservarSangria ? l.trimEnd() : l.trim())
    .filter(l => l.trim())
}

function initNodoSchema(nodoId: string) {
  const nodoData = nodoPorId(nodoId)
  if (!nodoData) return
  for (const campo of nodoData.schemaNodo ?? []) {
    const val = nodoData.campos?.[campo.key]
    if (campo.tipo === 'parrafos') {
      const html = Array.isArray(val) ? (val as string[]).join('<br>') : String(val ?? '')
      editForm.value[campo.key] = html
      initRich(campo.key, html)
    } else if (campo.tipo === 'bullets') {
      const html = Array.isArray(val) ? (val as string[]).map((s: string) => '• ' + s).join('<br>') : String(val ?? '')
      editForm.value[campo.key] = html
      initRich(campo.key, html)
    } else {
      editForm.value[campo.key] = val ?? (campo.tipo === 'booleano' ? false : '')
    }
  }
}

function buildCamposFromEdit(schema: Array<{ key: string; label: string; tipo: string }>): Record<string, unknown> {
  const campos: Record<string, unknown> = {}
  for (const campo of schema) {
    const rawVal = editForm.value[campo.key]
    if (campo.tipo === 'parrafos') {
      campos[campo.key] = htmlToLines(rawVal ?? '')
    } else if (campo.tipo === 'bullets') {
      campos[campo.key] = htmlToLines(rawVal ?? '').map((l: string) => l.replace(/^\s*•\s*/, '').trim()).filter(Boolean)
    } else if (campo.tipo === 'booleano') {
      campos[campo.key] = !!rawVal
    } else if (campo.tipo === 'numero') {
      const n = Number(rawVal)
      if (!isNaN(n) && rawVal !== '') campos[campo.key] = String(n)
    } else {
      if (rawVal) campos[campo.key] = rawVal
    }
  }
  return campos
}

function abrirEdicion(kind: string, datos: Record<string, any>) {
  modoEdicion.value = kind; editForm.value = { ...datos }
  guardadoOk.value = false; errGuardado.value = ''
  if (kind === 'familia') {
    const nodoId = activaFamilia.value?.id
    if (nodoId) initNodoSchema(nodoId)
  } else if (kind === 'modelo') {
    const nodoId = activoModelo.value?.id
    if (nodoId) initNodoSchema(nodoId)
  }
}

async function guardar(fn: () => Promise<unknown>, postFn?: () => void) {
  saving.value = true; guardadoOk.value = false; errGuardado.value = ''
  try {
    await fn()
    guardadoOk.value = true
    setTimeout(() => { guardadoOk.value = false }, 2500)
    if (postFn) await recargarYResel(postFn)
    else await recargar()
    modoEdicion.value = null
  } catch (e) { errGuardado.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { saving.value = false }
}

/** Las plantillas conocen su categoría por nombre interno; el servidor la pide por número. */
function tipoItemIdDe(tipoId: string): number | undefined {
  return tipoPorId(tipoId)?.tipoItemId
}

// Tipo
async function guardarTipo() {
  const t = activoTipo.value; if (!t) return
  const prevId = t.id
  await guardar(() => apiActualizarTipo(t.tipoItemId, { nombre: editForm.value.nombre }), () => selTipo(prevId))
}
async function crearTipo() {
  await guardar(() => apiCrearTipo({ nombre: editForm.value.nombre }))
}

// Plantilla
async function guardarPlantilla() {
  const p = activaPlantilla.value; if (!p) return
  const prevId = p.id
  await guardar(() => apiActualizarPlantilla(p.id, { id: p.id, tipoItemId: tipoItemIdDe(p.tipoId), nombre: editForm.value.nombre, descripcion: editForm.value.descripcion || undefined }), () => selPlantilla(prevId))
}
async function crearPlantilla() {
  await guardar(() => apiCrearPlantilla({ id: editForm.value.id, tipoItemId: tipoItemIdDe(nuevaPlantillaTipoId.value), nombre: editForm.value.nombre, descripcion: editForm.value.descripcion || undefined }))
}
async function toggleMandatorio() {
  const p = activaPlantilla.value; if (!p) return
  const prevId = p.id
  await guardar(
    () => apiActualizarPlantilla(p.id, { id: p.id, tipoItemId: tipoItemIdDe(p.tipoId), nombre: p.nombre, descripcion: p.descripcion || undefined, mandatorio: !p.mandatorio }),
    () => selPlantilla(prevId)
  )
}

// Familia
async function guardarFamilia() {
  const f = activaFamilia.value; if (!f) return
  const prevId = f.id
  const nodoData = nodoPorId(f.id)
  if (!nodoData) { errGuardado.value = 'No se encontró el nodo del catálogo.'; return }
  const camposObj = buildCamposFromEdit(nodoData.schemaNodo ?? [])
  await guardar(() => apiActualizarNodo(f.id, {
    id: f.id,
    nombre: editForm.value.nombre,
    tipoItemId: nodoData.tipoItemId,
    padreId: nodoData.padreId ?? null,
    campos: JSON.stringify(camposObj),
  }), () => selFamilia(prevId))
}
// Modelo
async function guardarModelo() {
  const m = activoModelo.value; if (!m) return
  const prevFam = m.familiaId; const prevMod = m.id
  const nodoData = nodoPorId(m.id)
  if (!nodoData) { errGuardado.value = 'No se encontró el nodo del catálogo.'; return }
  const camposObj = buildCamposFromEdit(nodoData.schemaNodo ?? [])
  await guardar(() => apiActualizarNodo(m.id, {
    id: m.id,
    nombre: editForm.value.nombre,
    tipoItemId: nodoData.tipoItemId,
    padreId: nodoData.padreId ?? null,
    campos: JSON.stringify(camposObj),
  }), () => selModelo(prevFam, prevMod))
}
async function crearModelo() {
  const famNodo = nodoPorId(nuevoModeloFamiliaId.value)
  const tipoHijoId = famNodo?.tipoHijoId
  if (!tipoHijoId) { errGuardado.value = 'No se encontró el tipo de nodo hijo.'; return }
  await guardar(() => apiCrearNodo({
    id: editForm.value.id,
    nombre: editForm.value.nombre,
    tipoItemId: tipoHijoId,
    padreId: nuevoModeloFamiliaId.value,
  }))
}

// ── Gestión de ejes/bloques en plantilla ───────────────────────────────────

const showNuevoEje = ref(false)
const nuevoEjeNombre = ref('')
const nuevoEjeOpciones = ref<Array<{campo: string, valor: string}>>([{ campo: '', valor: '' }])
const showNuevoBloque = ref(false)
const nuevoBloqueNombre = ref('')
const ejeExistenteId = ref('')
const bloqueExistenteId = ref('')

const ejesDisponibles = computed(() => {
  const p = activaPlantilla.value
  const usados = p?.ejes ?? []
  return (store.ejes as any[]).filter((e: any) => !usados.includes(e.id)).map((e: any) => ({ id: e.id, nombre: e.nombre }))
})

const bloquesDisponibles = computed(() => {
  const p = activaPlantilla.value
  const usados = p?.bloques ?? []
  return (store.bloques as any[]).filter((b: any) => !usados.includes(b.id)).map((b: any) => ({ id: b.id, titulo: b.titulo ?? b.id }))
})

const ejesEnPlantilla = computed(() => {
  const p = activaPlantilla.value; if (!p) return []
  return p.ejes.map((id) => { const e = (store.ejes as any[]).find((x: any) => x.id === id); return { id, nombre: e?.nombre ?? id } })
})

const ejesEnPlantillaDetalle = computed<EjeDetalle[]>(() => {
  const p = activaPlantilla.value; if (!p) return []
  return p.ejes.map((id) => ejePorId(id)).filter(Boolean) as EjeDetalle[]
})

const bloquesEnPlantilla = computed(() => {
  const p = activaPlantilla.value; if (!p) return []
  return p.bloques.map((id) => { const b = (store.bloques as any[]).find((x: any) => x.id === id); return { id, titulo: b?.titulo ?? id } })
})

const bloquesEnPlantillaDetalle = computed<BloqueDetalle[]>(() => {
  const p = activaPlantilla.value; if (!p) return []
  return p.bloques.map((id) => {
    const b = (store.bloques as any[]).find((x: any) => x.id === id)
    if (!b) return null
    return {
      id: b.id, titulo: b.titulo ?? id, tipoBloque: b.tipoBloque ?? 'parrafo',
      especial: b.especial ?? null, ordenSugerido: b.ordenSugerido ?? null,
      variantes: (b.variantes ?? []).map((v: any): VarianteApi => ({
        ...v, condicion: v.condicion ?? {}, parrafos: v.parrafos ?? [], bullets: v.bullets ?? [],
      })),
    }
  }).filter(Boolean) as BloqueDetalle[]
})

function varianteDefault(b: BloqueDetalle): VarianteApi | null {
  if (!b.variantes.length) return null
  return b.variantes.find(v => !v.condicion || Object.keys(v.condicion).length === 0) ?? b.variantes[0]
}

const SANGRIA_POR_NIVEL = ['', '  ', '    ']

function bulletsATexto(bullets: BulletApi[]): string {
  return bullets.map(bul => `${SANGRIA_POR_NIVEL[Math.min(bul.n, 3) - 1]}• ${bul.t}`).join('\n')
}

/** Las líneas con • son viñetas (la sangría da el nivel); el resto, párrafos. Las marcas de cada viñeta se conservan por su texto. */
function contenidoDeLineas(lineas: string[], originales: BulletApi[]): { parrafos: string[]; bullets: BulletApi[] } {
  const parrafos: string[] = []
  const bullets: BulletApi[] = []
  for (const linea of lineas) {
    const vineta = linea.match(/^(\s*)•\s*(.*)$/)
    if (!vineta) { parrafos.push(linea.trim()); continue }
    const t = vineta[2].trim()
    if (!t) continue
    const n = vineta[1].length >= 4 ? 3 : vineta[1].length >= 2 ? 2 : 1
    const flags = originales.find((o) => o.t === t)?.flags
    bullets.push(flags ? { n, t, flags } : { n, t })
  }
  return { parrafos, bullets }
}

const editandoBloque = ref<BloqueDetalle | null>(null)
const editBloqueForm = ref({ titulo: '', contenido: '' })
const savingBloque = shallowRef(false)
const errBloque = shallowRef('')

function abrirEditBloque(b: BloqueDetalle) {
  editandoBloque.value = b
  const v = varianteDefault(b)
  let contenidoHtml = ''
  if (v) {
    const lines = [...v.parrafos, ...bulletsATexto(v.bullets).split('\n')]
    contenidoHtml = lines.filter(Boolean).join('<br>')
  }
  editBloqueForm.value = { titulo: b.titulo, contenido: contenidoHtml }
  initRich('bloqueContenido', contenidoHtml)
  errBloque.value = ''
}

async function guardarBloque() {
  const b = editandoBloque.value; if (!b) return
  const selSnap = sel.value
  savingBloque.value = true; errBloque.value = ''
  try {
    const contenido = contenidoDeLineas(
      htmlToLines(editBloqueForm.value.contenido, true), varianteDefault(b)?.bullets ?? [])
    await apiGuardarTextoBloque(b, { titulo: editBloqueForm.value.titulo, ...contenido })
    editandoBloque.value = null
    await recargarYResel(() => { sel.value = selSnap })
    await avisarPlaceholders([...contenido.parrafos, ...contenido.bullets.map((bul) => bul.t)])
  } catch (e) { errBloque.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { savingBloque.value = false }
}

function nombreAEjeId(nombre: string): string {
  return nombre.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    || `eje_${Date.now()}`
}

async function crearYAsociarEje() {
  const p = activaPlantilla.value; if (!p || !nuevoEjeNombre.value.trim()) return
  const pid = p.id
  const nombre = nuevoEjeNombre.value.trim()
  const id = nombreAEjeId(nombre)
  const opcValidas = nuevoEjeOpciones.value.filter(o => o.campo.trim())
  if (new Set(opcValidas.map((o) => idDeValor(id, o.campo))).size < opcValidas.length) {
    errGuardado.value = 'Hay dos valores con el mismo nombre.'
    return
  }
  saving.value = true; errGuardado.value = ''
  try {
    await apiCrearEje({ id, nombre })
    await apiAgregarEjeAPlantilla(pid, id)
    for (let i = 0; i < opcValidas.length; i++) {
      await apiCrearValorEje(id, {
        id: idDeValor(id, opcValidas[i].campo),
        codigoCorto: campoACodigo(opcValidas[i].campo),
        etiqueta: opcValidas[i].campo,
        textoComercial: soloEnfasis(opcValidas[i].valor) || undefined,
        orden: i,
      })
    }
    nuevoEjeNombre.value = ''; nuevoEjeOpciones.value = [{ campo: '', valor: '' }]; showNuevoEje.value = false
    await recargarYResel(() => selPlantilla(pid))
    await avisarPlaceholders(opcValidas.map((o) => o.valor))
  } catch (e) {
    // Son varios pedidos: si uno falla, lo anterior ya quedó guardado y hay que mostrarlo.
    await recargarYResel(() => selPlantilla(pid))
    errGuardado.value = mensajeDeError(e, 'No se pudo crear la opción.')
  }
  finally { saving.value = false }
}

async function crearYAsociarBloque() {
  const p = activaPlantilla.value; if (!p || !nuevoBloqueNombre.value.trim()) return
  const pid = p.id
  const titulo = nuevoBloqueNombre.value.trim()
  const id = nombreAEjeId(titulo)
  saving.value = true; errGuardado.value = ''
  try {
    await apiCrearBloque({ id, titulo })
    await apiAgregarBloqueAPlantilla(pid, id)
    nuevoBloqueNombre.value = ''; showNuevoBloque.value = false
    await recargarYResel(() => selPlantilla(pid))
  } catch (e) { errGuardado.value = mensajeDeError(e, 'No se pudo crear el texto.') }
  finally { saving.value = false }
}

async function asociarEje(op: 'add' | 'rm', ejeId: string) {
  const p = activaPlantilla.value; if (!p) return
  const pid = p.id
  saving.value = true; errGuardado.value = ''
  try {
    if (op === 'add') await apiAgregarEjeAPlantilla(pid, ejeId)
    else await apiQuitarEjeAPlantilla(pid, ejeId)
    nuevoEjeNombre.value = ''; ejeExistenteId.value = ''; showNuevoEje.value = false
    await recargarYResel(() => selPlantilla(pid))
  } catch (e) { errGuardado.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { saving.value = false }
}

async function asociarBloque(op: 'add' | 'rm', bloqueId: string) {
  const p = activaPlantilla.value; if (!p) return
  const pid = p.id
  saving.value = true; errGuardado.value = ''
  try {
    if (op === 'add') await apiAgregarBloqueAPlantilla(pid, bloqueId)
    else await apiQuitarBloqueAPlantilla(pid, bloqueId)
    nuevoBloqueNombre.value = ''; bloqueExistenteId.value = ''; showNuevoBloque.value = false
    await recargarYResel(() => selPlantilla(pid))
  } catch (e) { errGuardado.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { saving.value = false }
}

// Familias permitidas
const showNuevaFamPermitida = ref(false)
const nuevaFamPermitidaId = ref('')

const familiasNoEnPlantilla = computed(() => {
  const p = activaPlantilla.value
  if (!p) return familias.value
  return familias.value.filter((f) => !p.familiasPermitidas.includes(f.id))
})

async function gestionarFamPermitida(op: 'add' | 'rm', famId: string) {
  const p = activaPlantilla.value; if (!p) return
  const pid = p.id
  saving.value = true; errGuardado.value = ''
  try {
    if (op === 'add') await apiAgregarFamiliaAPlantilla(pid, famId)
    else await apiQuitarFamiliaAPlantilla(pid, famId)
    nuevaFamPermitidaId.value = ''; showNuevaFamPermitida.value = false
    await recargarYResel(() => selPlantilla(pid))
  } catch (e) { errGuardado.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { saving.value = false }
}

// ── Valores de eje (textos comerciales) ───────────────────────────────────

const editandoValor = ref<ValorEje | null>(null)
const editValorForm = ref({ campo: '', valor: '', condicionEje: '', condicionValor: '' })
const showNuevoValorParaEje = ref<string | null>(null)
const nuevoValorForm = ref({ campo: '', valor: '' })
const errValor = shallowRef('')
const savingValor = shallowRef(false)

// El motor de la oferta busca cada valor como "opción:valor".
function idDeValor(ejeId: string, campo: string): string {
  return `${ejeId}:${nombreAEjeId(campo)}`.slice(0, 100)
}

function campoACodigo(campo: string): string {
  const pre = campo.split(/\s*[-–·:]\s*/)[0].trim()
  return (pre.length <= 10 ? pre : pre.slice(0, 10)).toUpperCase()
}

function abrirEditValor(v: ValorEje) {
  editandoValor.value = v
  const [condEje = '', condVal = ''] = Object.entries(v.condicion ?? {})[0] ?? []
  editValorForm.value = { campo: v.etiqueta, valor: v.textoComercial, condicionEje: condEje, condicionValor: condVal }
  initRich('editValor', v.textoComercial)
  errValor.value = ''
  showNuevoValorParaEje.value = null
}

async function guardarValor(ejeId: string) {
  const v = editandoValor.value; if (!v) return
  const selSnap = sel.value
  savingValor.value = true; errValor.value = ''
  try {
    // El formulario muestra solo la primera condición: las demás viajan como estaban.
    const [primera, ...otras] = Object.entries(v.condicion ?? {})
    const condicion: Record<string, string> = Object.fromEntries(otras)
    if (editValorForm.value.condicionEje.trim() && editValorForm.value.condicionValor.trim()) {
      condicion[editValorForm.value.condicionEje.trim()] = editValorForm.value.condicionValor.trim()
    } else if (primera && otras.length) {
      condicion[primera[0]] = primera[1]
    }
    const textoComercial = soloEnfasis(editValorForm.value.valor)
    await apiActualizarValorEje(ejeId, v.id, {
      id: v.id,
      codigoCorto: v.codigoCorto ?? campoACodigo(editValorForm.value.campo),
      subCodigo: v.subCodigo,
      textoDraft: v.textoDraft,
      etiqueta: editValorForm.value.campo,
      textoComercial: textoComercial || undefined,
      condicion,
      orden: v.orden,
    })
    editandoValor.value = null
    await recargarYResel(() => { sel.value = selSnap })
    await avisarPlaceholders([textoComercial])
  } catch (e) { errValor.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { savingValor.value = false }
}

async function eliminarValor(ejeId: string, v: ValorEje) {
  const selSnap = sel.value
  savingValor.value = true; errValor.value = ''
  try {
    await apiEliminarValorEje(ejeId, v.id)
    await recargarYResel(() => { sel.value = selSnap })
  } catch (e) { errValor.value = mensajeDeError(e, 'No se pudo eliminar.') }
  finally { savingValor.value = false }
}

async function agregarValor(ejeId: string, totalActual: number) {
  if (!nuevoValorForm.value.campo.trim()) return
  const selSnap = sel.value
  savingValor.value = true; errValor.value = ''
  try {
    const textoComercial = soloEnfasis(nuevoValorForm.value.valor)
    await apiCrearValorEje(ejeId, {
      id: idDeValor(ejeId, nuevoValorForm.value.campo),
      codigoCorto: campoACodigo(nuevoValorForm.value.campo),
      etiqueta: nuevoValorForm.value.campo,
      textoComercial: textoComercial || undefined,
      orden: totalActual,
    })
    await avisarPlaceholders([textoComercial])
    nuevoValorForm.value = { campo: '', valor: '' }
    showNuevoValorParaEje.value = null
    await recargarYResel(() => { sel.value = selSnap })
  } catch (e) { errValor.value = mensajeDeError(e, 'No se pudo agregar.') }
  finally { savingValor.value = false }
}

// ── Viñeta en textarea ────────────────────────────────────────────────────

function insertarVineta(nivel: 1 | 2 = 1) {
  const prefix = nivel === 2 ? '  • ' : '• '
  const active = document.activeElement as HTMLElement | null
  if (active?.getAttribute('contenteditable') === 'true') {
    document.execCommand('insertText', false, prefix)
  }
}

function insertarNegrita() {
  const active = document.activeElement as HTMLElement | null
  if (active?.getAttribute('contenteditable') === 'true') {
    document.execCommand('bold')
  }
}

// ── Tabla de desempeño ─────────────────────────────────────────────────────

const editandoFila = ref<FilaDesempeno | null>(null)
const editFilaForm = ref({ golpesPorMinuto: 0, cabezalCodigo: '', cabezalDescripcion: '', caudalMinLh: 0, caudalMaxLh: 0, presionMaxBar: 0 })
const showNuevaFila = ref(false)
const FILA_VACIA = { golpesPorMinuto: '', cabezalCodigo: '', cabezalDescripcion: '', caudalMinLh: '', caudalMaxLh: '', presionMaxBar: '' }
const nuevaFilaForm = ref({ ...FILA_VACIA })

/** Devuelve el motivo por el que la fila no se puede guardar, o '' si está bien. */
function problemaDeFila(f: { golpesPorMinuto: unknown; cabezalCodigo: string; caudalMinLh: unknown; caudalMaxLh: unknown; presionMaxBar: unknown }): string {
  const [golpes, qMin, qMax, presion] = [f.golpesPorMinuto, f.caudalMinLh, f.caudalMaxLh, f.presionMaxBar].map((n) => (n === '' ? NaN : Number(n)))
  if (!f.cabezalCodigo.trim()) return 'Falta el cabezal.'
  if (![golpes, qMin, qMax, presion].every((n) => n > 0)) return 'Golpes, caudales y presión tienen que ser números mayores a cero.'
  if (qMin > qMax) return 'El caudal mínimo no puede superar al máximo.'
  return ''
}
const errFila = shallowRef('')
const savingFila = shallowRef(false)

function abrirEditFila(fila: FilaDesempeno) {
  editandoFila.value = fila
  editFilaForm.value = { golpesPorMinuto: fila.golpesPorMinuto, cabezalCodigo: fila.cabezalCodigo, cabezalDescripcion: fila.cabezalDescripcion, caudalMinLh: fila.caudalMinLh, caudalMaxLh: fila.caudalMaxLh, presionMaxBar: fila.presionMaxBar }
  errFila.value = ''
}

async function guardarFila() {
  const m = activoModelo.value; const f = editandoFila.value
  if (!m || !f) return
  const fid = m.familiaId; const mid = m.id
  errFila.value = problemaDeFila(editFilaForm.value)
  if (errFila.value) return
  savingFila.value = true
  try {
    await apiActualizarFilaDesempeno(m.id, f.id, {
      golpesPorMinuto: Number(editFilaForm.value.golpesPorMinuto),
      cabezalCodigo: editFilaForm.value.cabezalCodigo,
      cabezalDescripcion: editFilaForm.value.cabezalDescripcion,
      caudalMinLh: Number(editFilaForm.value.caudalMinLh),
      caudalMaxLh: Number(editFilaForm.value.caudalMaxLh),
      presionMaxBar: Number(editFilaForm.value.presionMaxBar),
    })
    editandoFila.value = null
    await recargarYResel(() => selModelo(fid, mid))
  } catch (e) { errFila.value = mensajeDeError(e, 'No se pudo guardar.') }
  finally { savingFila.value = false }
}

async function eliminarFila(fila: FilaDesempeno) {
  const m = activoModelo.value; if (!m) return
  const fid = m.familiaId; const mid = m.id
  savingFila.value = true; errFila.value = ''
  try {
    await apiEliminarFilaDesempeno(m.id, fila.id)
    await recargarYResel(() => selModelo(fid, mid))
  } catch (e) { errFila.value = mensajeDeError(e, 'No se pudo eliminar.') }
  finally { savingFila.value = false }
}

async function agregarFila() {
  const m = activoModelo.value; if (!m) return
  const fid = m.familiaId; const mid = m.id
  errFila.value = problemaDeFila(nuevaFilaForm.value)
  if (errFila.value) return
  savingFila.value = true
  try {
    await apiCrearFilaDesempeno(m.id, {
      golpesPorMinuto: Number(nuevaFilaForm.value.golpesPorMinuto),
      cabezalCodigo: nuevaFilaForm.value.cabezalCodigo,
      cabezalDescripcion: nuevaFilaForm.value.cabezalDescripcion,
      caudalMinLh: Number(nuevaFilaForm.value.caudalMinLh),
      caudalMaxLh: Number(nuevaFilaForm.value.caudalMaxLh),
      presionMaxBar: Number(nuevaFilaForm.value.presionMaxBar),
    })
    nuevaFilaForm.value = { ...FILA_VACIA }
    showNuevaFila.value = false
    await recargarYResel(() => selModelo(fid, mid))
  } catch (e) { errFila.value = mensajeDeError(e, 'No se pudo agregar.') }
  finally { savingFila.value = false }
}

// ── Eliminar entidades completas ──────────────────────────────────────────

// El botón Eliminar está en la cabecera, fuera de las tarjetas de edición: su error se muestra aparte.
const errEliminar = shallowRef('')

async function eliminar(accion: () => Promise<unknown>) {
  saving.value = true; errEliminar.value = ''
  try { await accion(); await recargarYResel(() => { sel.value = null }) }
  catch (e) { errEliminar.value = mensajeDeError(e, 'No se pudo eliminar.') }
  finally { saving.value = false }
}

const eliminarTipo = (tipo: Tipo) => eliminar(() => apiEliminarTipo(tipo.tipoItemId))
const eliminarPlantilla = (p: Plantilla) => eliminar(() => apiEliminarPlantilla(p.id))
const eliminarNodo = (nodoId: string) => eliminar(() => apiEliminarNodo(nodoId))

// ── Aviso de placeholders ─────────────────────────────────────────────────

const avisoPlaceholders = shallowRef('')

/** Un {dato} mal escrito no da error: sale impreso así en la oferta. Se avisa después de guardar. */
async function avisarPlaceholders(textos: Array<string | undefined>) {
  const conLlaves = textos.filter((t): t is string => !!t && t.includes('{'))
  avisoPlaceholders.value = ''
  if (!conLlaves.length) return
  try {
    const { data } = await apiPlaceholdersDesconocidos(conLlaves)
    if (data.length) {
      avisoPlaceholders.value = `Se guardó, pero ${data.join(', ')} no coincide con ningún dato del catálogo y va a salir impreso tal cual en la oferta.`
    }
  } catch { /* el aviso es una ayuda: si falla, el texto ya quedó guardado */ }
}

// ── Modal de confirmación de eliminación ──────────────────────────────────
const confirmModal = ref<{ mensaje: string; accion: () => void; etiqueta: string } | null>(null)

function pedirConfirmacion(mensaje: string, accion: () => void, etiqueta = 'Eliminar') {
  confirmModal.value = { mensaje, accion, etiqueta }
}

function confirmarEliminar() {
  confirmModal.value?.accion()
  confirmModal.value = null
}
</script>

<template>
  <div class="cat-layout">

    <!-- Modal confirmación eliminar -->
    <Teleport to="body">
      <div v-if="confirmModal" class="confirm-overlay" @click.self="confirmModal = null">
        <div class="confirm-dialog" role="dialog" aria-modal="true">
          <p class="confirm-msg">{{ confirmModal.mensaje }}</p>
          <div class="confirm-btns">
            <button class="btn btn--ghost" @click="confirmModal = null">Cancelar</button>
            <button class="btn btn--danger-solid" @click="confirmarEliminar">{{ confirmModal.etiqueta }}</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ── PANEL IZQUIERDO ─────────────────────────────────────────────── -->
    <aside class="cat-side">
      <!-- Búsqueda -->
      <div class="arbol-search">
        <svg viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="1.5"/><path d="M15 15l-3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <input v-model="busqueda" type="search" :placeholder="modo === 'bombas' ? 'Buscar familia o modelo…' : 'Buscar producto…'" />
      </div>

      <div v-if="store.cargando" class="side-msg">Cargando catálogo…</div>
      <div v-else-if="store.error" class="side-msg side-msg--error">{{ store.error }}</div>

      <ul v-else-if="modo === 'bombas'" class="nivel-0">
        <li v-for="f in familias" :key="f.id" v-show="visible(`fam:${f.id}`)">
          <div class="nodo-row">
            <button class="nodo-tipo" :class="{ activo: sel?.kind === 'familia' && sel.familiaId === f.id }" @click="selFamilia(f.id); abrir(`fam:${f.id}`)">
              <span class="chevron" :class="{ abierto: abiertos.has(`fam:${f.id}`) }"><svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              <span class="nodo-nombre">{{ f.nombre }}</span>
              <span class="nodo-count">{{ f.modelos.length }}</span>
            </button>
          </div>
          <Transition name="desplegar">
            <ul v-if="abiertos.has(`fam:${f.id}`)" class="nivel-1">
              <li v-for="m in f.modelos" :key="m.id" v-show="visible(m.id)">
                <button class="nodo-hoja nodo-modelo" :class="{ activo: sel?.kind === 'modelo' && sel.modeloId === m.id }" @click="selModelo(f.id, m.id)">
                  <span class="nodo-texto">
                    <span class="nodo-nombre">{{ m.nombre }}</span>
                    <span v-if="m.descripcion" class="nodo-desc">{{ m.descripcion }}</span>
                  </span>
                </button>
              </li>
              <li>
                <button class="nodo-agregar" @click="nuevoModeloFamiliaId = f.id; modoEdicion = 'nuevo-modelo'; editForm = { id: '', nombre: '' }; sel = null">
                  <svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                  Nuevo modelo
                </button>
              </li>
            </ul>
          </Transition>
        </li>
      </ul>

      <ul v-else class="nivel-0">
        <li v-for="tipo in tipos" :key="tipo.id" v-show="visible(tipo.id)">
          <div class="nodo-row">
            <button class="nodo-tipo" @click="toggle(tipo.id)">
              <span class="chevron" :class="{ abierto: abiertos.has(tipo.id) }"><svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              <span class="punto" :style="{ background: tipo.color }"></span>
              <span class="nodo-nombre">{{ tipo.nombre }}</span>
              <span class="nodo-count">{{ plantillasDeTipo(tipo.id).length }}</span>
            </button>
            <button class="nodo-edit-btn" :class="{ activo: sel?.kind === 'tipo' && sel.tipoId === tipo.id }" title="Editar categoría" @click.stop="selTipo(tipo.id)"><svg viewBox="0 0 16 16" fill="none"><path d="M11 2l3 3-9 9H2v-3L11 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>
          </div>
          <Transition name="desplegar">
            <ul v-if="abiertos.has(tipo.id)" class="nivel-1">
              <li v-for="p in plantillasDeTipo(tipo.id)" :key="p.id" v-show="visible(`pl:${p.id}`)">
                <button class="nodo-hoja" :class="{ activo: sel?.kind === 'plantilla' && sel.plantillaId === p.id }" @click="selPlantilla(p.id)">
                  <span class="nodo-texto">
                    <span class="nodo-nombre">
                      {{ p.nombre }}
                      <span v-if="p.mandatorio" class="nodo-mandatorio-badge" title="Obligatorio">Oblig.</span>
                    </span>
                    <span v-if="p.descripcion" class="nodo-desc">{{ p.descripcion }}</span>
                  </span>
                </button>
              </li>
              <li>
                <button class="nodo-agregar" @click="nuevaPlantillaTipoId = tipo.id; modoEdicion = 'nueva-plantilla'; editForm = { id: '', nombre: '', descripcion: '' }; sel = null">
                  <svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                  Nuevo producto
                </button>
              </li>
            </ul>
          </Transition>
        </li>
        <li>
          <button class="nodo-agregar nodo-agregar--root" @click="modoEdicion = 'nuevo-tipo'; editForm = { nombre: '' }; sel = null">
            <svg viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            Nueva categoría
          </button>
        </li>
      </ul>

    </aside>

    <!-- ── PANEL DERECHO: Detalle / Edición ───────────────────────────── -->
    <main class="cat-detail">

      <p v-if="errEliminar" class="aviso aviso--error" role="alert">{{ errEliminar }}</p>
      <p v-if="avisoPlaceholders" class="aviso aviso--atencion" role="status">{{ avisoPlaceholders }}</p>

      <!-- Sin selección -->
      <div v-if="!sel && !modoEdicion" class="detail-vacio">
        <svg viewBox="0 0 48 48" fill="none" class="vacio-icon"><rect x="6" y="8" width="36" height="32" rx="4" stroke="currentColor" stroke-width="2"/><path d="M14 18h20M14 24h20M14 30h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <p>{{ modo === 'bombas' ? 'Elegí una familia o un modelo de bomba para editarlo.' : 'Elegí un producto para editar sus textos y opciones.' }}</p>
      </div>

      <!-- ── Formularios "nuevo" ──────────────────────────────────────── -->

      <template v-if="modoEdicion === 'nuevo-tipo'">
        <div class="detail-header"><div>
          <span class="detail-breadcrumb">Nueva categoría de producto</span>
          <h2 class="detail-title">Crear categoría</h2>
        </div></div>
        <div class="detail-card">
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" placeholder="Ej.: Sistemas de polímero" /></div>
          <div class="form-actions">
            <button class="btn btn--primary" :disabled="!editForm.nombre || saving" @click="crearTipo">Crear</button>
            <button class="btn btn--ghost" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Creado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>
      </template>

      <template v-if="modoEdicion === 'nueva-plantilla'">
        <div class="detail-header"><div>
          <span class="detail-breadcrumb">Nuevo producto en {{ tipoPorId(nuevaPlantillaTipoId)?.nombre }}</span>
          <h2 class="detail-title">Crear producto</h2>
        </div></div>
        <div class="detail-card">
          <div class="field"><label class="field-label">ID / Código</label><input v-model="editForm.id" type="text" class="field-input field-input--mono" placeholder="Ej.: SQS-FA" /></div>
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <div class="field"><label class="field-label">Descripción corta</label><input v-model="editForm.descripcion" type="text" class="field-input" /></div>
          <div class="form-actions">
            <button class="btn btn--primary" :disabled="!editForm.id || !editForm.nombre || saving" @click="crearPlantilla">Crear</button>
            <button class="btn btn--ghost" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Creado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>
      </template>

      <template v-if="modoEdicion === 'nuevo-modelo'">
        <div class="detail-header"><div>
          <span class="detail-breadcrumb">Nuevo modelo en {{ familiaPorId(nuevoModeloFamiliaId)?.nombre }}</span>
          <h2 class="detail-title">Crear modelo</h2>
        </div></div>
        <div class="detail-card">
          <div class="field"><label class="field-label">ID / Código</label><input v-model="editForm.id" type="text" class="field-input field-input--mono" placeholder="Ej.: FA-6" /></div>
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <div class="form-actions">
            <button class="btn btn--primary" :disabled="!editForm.id || !editForm.nombre || saving" @click="crearModelo">Crear</button>
            <button class="btn btn--ghost" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Creado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>
      </template>

      <!-- ── Detalle: TIPO ───────────────────────────────────────────── -->
      <template v-if="activoTipo">
        <div class="detail-header">
          <div>
            <span class="detail-breadcrumb">Categoría · {{ activoTipo.id }}</span>
            <h2 class="detail-title">{{ activoTipo.nombre }}</h2>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn--ghost btn--sm" @click="abrirEdicion('tipo', { nombre: activoTipo.nombre })">Editar</button>
            <button class="btn btn--ghost btn--sm btn--danger" @click="pedirConfirmacion(`¿Eliminar la categoría «${activoTipo.nombre}»? Solo se puede si no tiene productos.`, () => eliminarTipo(activoTipo!))">Eliminar</button>
          </div>
        </div>

        <div v-if="modoEdicion === 'tipo'" class="detail-card detail-card--edit">
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <div class="form-actions">
            <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarTipo">Guardar</button>
            <button class="btn btn--ghost btn--sm" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Guardado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>

        <div class="detail-card">
          <h3 class="detail-section-title">Productos de esta categoría ({{ plantillasDeTipo(activoTipo.id).length }})</h3>
          <div v-if="plantillasDeTipo(activoTipo.id).length" class="item-list">
            <div v-for="p in plantillasDeTipo(activoTipo.id)" :key="p.id" class="item-row" @click="selPlantilla(p.id)">
              <div>
                <div class="item-nombre">{{ p.nombre }}</div>
                <div v-if="p.descripcion" class="item-desc">{{ p.descripcion }}</div>
              </div>
              <span v-if="p.requiereBomba" class="tag-bomba">con bomba</span>
            </div>
          </div>
          <p v-else class="detail-vacio-inline">Sin productos. Usá "+ Nuevo producto" en la lista.</p>
        </div>
      </template>

      <!-- ── Detalle: PLANTILLA ─────────────────────────────────────── -->
      <template v-if="activaPlantilla">
        <div class="detail-header">
          <div>
            <span class="detail-breadcrumb">Producto · {{ activaPlantilla.id }}</span>
            <h2 class="detail-title">{{ activaPlantilla.nombre }}</h2>
            <p v-if="activaPlantilla.descripcion" class="detail-desc">{{ activaPlantilla.descripcion }}</p>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn--ghost btn--sm" @click="abrirEdicion('plantilla', { nombre: activaPlantilla.nombre, descripcion: activaPlantilla.descripcion ?? '' })">Editar nombre</button>
            <button class="btn btn--ghost btn--sm btn--danger" @click="pedirConfirmacion(`¿Eliminar el producto «${activaPlantilla.nombre}»?`, () => eliminarPlantilla(activaPlantilla!))">Eliminar</button>
          </div>
        </div>

        <div v-if="modoEdicion === 'plantilla'" class="detail-card detail-card--edit">
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <div class="field"><label class="field-label">Descripción</label><input v-model="editForm.descripcion" type="text" class="field-input" /></div>
          <div class="form-actions">
            <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarPlantilla">Guardar</button>
            <button class="btn btn--ghost btn--sm" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Guardado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>

        <!-- Obligatorio toggle -->
        <div class="detail-card mandatorio-card" :class="{ 'mandatorio-card--on': activaPlantilla.mandatorio }">
          <div class="mandatorio-row">
            <div class="mandatorio-info">
              <span class="mandatorio-label">
                <span v-if="activaPlantilla.mandatorio" class="mandatorio-dot"></span>
                Obligatorio en toda cotización
              </span>
              <span class="mandatorio-desc">Si está activo, el sistema avisa al cotizador cuando este producto no fue incluido.</span>
            </div>
            <label class="switch" :title="activaPlantilla.mandatorio ? 'Desactivar obligatorio' : 'Activar obligatorio'">
              <input type="checkbox" :checked="activaPlantilla.mandatorio" :disabled="saving" @change="toggleMandatorio" />
              <span class="track"><span class="thumb"></span></span>
            </label>
          </div>
          <span v-if="guardadoOk && modoEdicion === null" class="ok-msg" style="font-size:11px">✓ Guardado</span>
        </div>

        <!-- Textos generales de la plantilla -->
        <div class="detail-card">
          <h3 class="detail-section-title">Textos generales</h3>
          <p class="field-label" style="margin-bottom:var(--space-2)">Aparecen en el PDF para todos los ítems de este producto. Un párrafo por línea.</p>
          <div class="parrafos-editor">
            <div v-for="(_, idx) in parrafosEdit" :key="idx" class="parrafo-row">
              <textarea v-model="parrafosEdit[idx]" class="field-input parrafo-input" rows="2" placeholder="Párrafo de descripción…"></textarea>
              <button class="btn-icon-sm btn-icon-sm--danger" title="Eliminar párrafo" @click="pedirConfirmacion('¿Eliminar este párrafo?', () => parrafosEdit.splice(idx, 1))">
                <svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              </button>
            </div>
            <button class="btn btn--ghost btn--xs" @click="parrafosEdit.push('')">+ Agregar párrafo</button>
          </div>
          <div class="form-actions" style="margin-top:var(--space-2)">
            <button class="btn btn--primary btn--sm" :disabled="savingParrafos" @click="guardarParrafosPlantilla">Guardar textos</button>
            <span v-if="parrafosOk" class="ok-msg">✓ Guardado</span>
            <span v-if="errParrafos" class="err-msg">{{ errParrafos }}</span>
          </div>
        </div>

        <div v-if="activaPlantilla.usaNomenclador" class="detail-card">
          <h3 class="detail-section-title">Nomenclador de sistemas (BT.0001)</h3>
          <p class="field-label" style="margin-bottom:var(--space-3)">Las opciones de este producto (tipo de sistema, módulo, tanque, accesorios…) y el texto que cada una agrega a la oferta se cargan en el nomenclador.</p>
          <RouterLink class="btn btn--ghost btn--sm" :to="{ query: { seccion: 'sistemas' } }">Editar en Sistemas</RouterLink>
        </div>

        <!-- Ejes de variación con textos comerciales expandidos -->
        <div class="detail-card">
          <div class="card-head">
            <h3 class="detail-section-title">Otras opciones ({{ ejesEnPlantillaDetalle.length }})</h3>
            <button class="btn btn--ghost btn--sm" @click="showNuevoEje = !showNuevoEje">+ Agregar opción</button>
          </div>
          <Transition name="slide">
            <div v-if="showNuevoEje" class="nuevo-eje-form">
              <div v-if="ejesDisponibles.length" class="inline-form">
                <select v-model="ejeExistenteId" class="field-input" aria-label="Opción existente">
                  <option value="">Usar una opción que ya existe…</option>
                  <option v-for="e in ejesDisponibles" :key="e.id" :value="e.id">{{ e.nombre }}</option>
                </select>
                <button class="btn btn--primary btn--sm" :disabled="!ejeExistenteId || saving" @click="asociarEje('add', ejeExistenteId)">Agregar</button>
              </div>
              <div class="field">
                <label class="field-label">Nombre de la opción</label>
                <input v-model="nuevoEjeNombre" type="text" class="field-input" placeholder="Ej.: Material de accesorio" />
              </div>
              <div class="field-label" style="margin-top:var(--space-2); margin-bottom:4px; font-size:var(--font-size-xs); color:var(--color-text-secondary)">Opciones (campo / valor)</div>
              <div v-for="(op, idx) in nuevoEjeOpciones" :key="idx" class="opcion-row">
                <input v-model="op.campo" type="text" class="field-input" placeholder="Campo" />
                <div class="textarea-wrapper">
                  <div class="textarea-toolbar">
                    <button class="btn-vineta" @mousedown.prevent="insertarVineta(1)">• Viñeta</button>
                    <button class="btn-vineta" @mousedown.prevent="insertarVineta(2)">↳ Sub</button>
                    <button class="btn-vineta btn-vineta--bold" @mousedown.prevent="insertarNegrita"><strong>N</strong></button>
                  </div>
                  <div class="field-rich" contenteditable="true" :ref="regRich('eje_op_' + idx)" @input="op.valor = ($event.target as HTMLElement).innerHTML" style="min-height:48px"></div>
                </div>
                <button v-if="nuevoEjeOpciones.length > 1" class="btn-icon-sm btn-icon-sm--danger" title="Quitar" @click="pedirConfirmacion('¿Quitar esta opción del nuevo eje?', () => nuevoEjeOpciones.splice(idx, 1))">
                  <svg viewBox="0 0 16 16" fill="none"><path d="M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
                </button>
              </div>
              <button class="btn btn--ghost btn--xs" style="align-self:flex-start" @click="nuevoEjeOpciones.push({ campo: '', valor: '' })">+ Opción</button>
              <div class="form-actions">
                <button class="btn btn--primary btn--sm" :disabled="!nuevoEjeNombre.trim() || saving" @click="crearYAsociarEje">Crear opción</button>
                <button class="btn btn--ghost btn--sm" @click="showNuevoEje = false; nuevoEjeOpciones = [{ campo: '', valor: '' }]">Cancelar</button>
                <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
              </div>
            </div>
          </Transition>
          <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>

          <div v-if="ejesEnPlantillaDetalle.length" class="ejes-en-plantilla">
            <div v-for="eje in ejesEnPlantillaDetalle" :key="eje.id" class="eje-card">
              <!-- cabeza del eje -->
              <div class="eje-card-head">
                <div class="eje-card-info">
                  <span class="eje-card-nombre">{{ eje.nombre }}</span>
                  <span v-if="otrosQueUsan('ejes', eje.id)" class="compartido">También en: {{ otrosQueUsan('ejes', eje.id) }}</span>
                </div>
                <div style="display:flex;gap:4px">
                  <button class="btn btn--ghost btn--xs btn--danger" :disabled="saving" @click="pedirConfirmacion(`¿Quitar la opción «${eje.nombre}» de este producto? Sigue disponible para agregarla de nuevo o usarla en otros.`, () => asociarEje('rm', eje.id), 'Quitar')">Quitar</button>
                </div>
              </div>

              <!-- valores con textos comerciales -->
              <div v-if="eje.valores.length" class="valores-list">
                <template v-for="v in eje.valores" :key="v.id">
                  <!-- modo lectura -->
                  <div v-if="editandoValor?.id !== v.id" class="valor-item">
                    <div class="valor-cabeza">
                      <span class="valor-codigo">{{ v.codigo }}</span>
                      <span class="valor-etiqueta">{{ v.etiqueta }}</span>
                      <div class="valor-acciones">
                        <button class="btn-icon-sm" title="Editar" @click="abrirEditValor(v)">
                          <svg viewBox="0 0 16 16" fill="none"><path d="M11 2l3 3-9 9H2v-3L11 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                        </button>
                        <button class="btn-icon-sm btn-icon-sm--danger" title="Eliminar" :disabled="savingValor" @click="pedirConfirmacion(`¿Eliminar el valor «${v.etiqueta}»? Deja de ofrecerse en las cotizaciones nuevas.`, () => eliminarValor(eje.id, v))">
                          <svg viewBox="0 0 16 16" fill="none"><path d="M3 5h10M6 5V3h4v2M6 8v5M10 8v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
                        </button>
                      </div>
                    </div>
                    <p v-if="v.textoComercial" class="valor-texto" v-html="soloEnfasis(v.textoComercial)"></p>
                    <p v-else class="valor-texto valor-texto--vacio">Sin texto comercial</p>
                  </div>
                  <!-- modo edición -->
                  <div v-else class="valor-item valor-item--edit">
                    <div class="field">
                      <label class="field-label">Campo</label>
                      <input v-model="editValorForm.campo" type="text" class="field-input" placeholder="Ej.: PP – Polipropileno" />
                    </div>
                    <div class="field">
                      <label class="field-label">Valor</label>
                      <div class="textarea-wrapper">
                        <div class="textarea-toolbar">
                          <button class="btn-vineta" @mousedown.prevent="insertarVineta(1)">• Viñeta</button>
                          <button class="btn-vineta" @mousedown.prevent="insertarVineta(2)">↳ Sub</button>
                          <button class="btn-vineta btn-vineta--bold" @mousedown.prevent="insertarNegrita"><strong>N</strong></button>
                        </div>
                        <div class="field-rich" contenteditable="true" :ref="regRich('editValor')" @input="editValorForm.valor = ($event.target as HTMLElement).innerHTML" style="min-height:80px"></div>
                      </div>
                    </div>
                    <div class="field condicion-field">
                      <label class="field-label">Condición <span class="field-hint">(opcional — aparece solo si…)</span></label>
                      <div class="condicion-inputs">
                        <input v-model="editValorForm.condicionEje" type="text" class="field-input" placeholder="ID del eje (ej: modoControl)" />
                        <span class="condicion-sep">→</span>
                        <input v-model="editValorForm.condicionValor" type="text" class="field-input" placeholder="ID del valor (ej: modoControl:FL)" />
                      </div>
                    </div>
                    <div class="form-actions">
                      <button class="btn btn--primary btn--sm" :disabled="savingValor" @click="guardarValor(eje.id)">Guardar</button>
                      <button class="btn btn--ghost btn--sm" @click="editandoValor = null">Cancelar</button>
                      <span v-if="errValor" class="err-msg">{{ errValor }}</span>
                    </div>
                  </div>
                </template>
              </div>
              <p v-else class="detail-vacio-inline">Sin opciones definidas.</p>

              <!-- agregar nuevo valor -->
              <div class="eje-card-footer">
                <button v-if="showNuevoValorParaEje !== eje.id" class="btn btn--ghost btn--xs" @click="showNuevoValorParaEje = eje.id; nuevoValorForm = { campo: '', valor: '' }; editandoValor = null">+ Nueva opción</button>
                <div v-else class="valor-form-nueva">
                  <div class="field">
                    <label class="field-label">Campo</label>
                    <input v-model="nuevoValorForm.campo" type="text" class="field-input" placeholder="Ej.: PP – Polipropileno" />
                  </div>
                  <div class="field">
                    <label class="field-label">Valor</label>
                    <div class="textarea-wrapper">
                      <div class="textarea-toolbar">
                        <button class="btn-vineta" @mousedown.prevent="insertarVineta(1)">• Viñeta</button>
                        <button class="btn-vineta" @mousedown.prevent="insertarVineta(2)">↳ Sub</button>
                        <button class="btn-vineta btn-vineta--bold" @mousedown.prevent="insertarNegrita"><strong>N</strong></button>
                      </div>
                      <div class="field-rich" contenteditable="true" :ref="regRich('nuevoValor')" @input="nuevoValorForm.valor = ($event.target as HTMLElement).innerHTML" style="min-height:60px"></div>
                    </div>
                  </div>
                  <div class="form-actions">
                    <button class="btn btn--primary btn--sm" :disabled="!nuevoValorForm.campo.trim() || savingValor" @click="agregarValor(eje.id, eje.valores.length)">Agregar</button>
                    <button class="btn btn--ghost btn--sm" @click="showNuevoValorParaEje = null">Cancelar</button>
                    <span v-if="errValor" class="err-msg">{{ errValor }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p v-else class="detail-vacio-inline">Sin opciones cargadas. Usá "+ Agregar opción".</p>
        </div>

        <!-- Bloques -->
        <div class="detail-card">
          <div class="card-head">
            <h3 class="detail-section-title">Textos de la oferta ({{ bloquesEnPlantilla.length }})</h3>
            <button class="btn btn--ghost btn--sm" @click="showNuevoBloque = !showNuevoBloque">+ Agregar</button>
          </div>
          <Transition name="slide">
            <div v-if="showNuevoBloque" class="inline-form">
              <template v-if="bloquesDisponibles.length">
                <select v-model="bloqueExistenteId" class="field-input" aria-label="Texto existente">
                  <option value="">Usar un texto que ya existe…</option>
                  <option v-for="b in bloquesDisponibles" :key="b.id" :value="b.id">{{ b.titulo }}</option>
                </select>
                <button class="btn btn--primary btn--sm" :disabled="!bloqueExistenteId || saving" @click="asociarBloque('add', bloqueExistenteId)">Agregar</button>
                <span class="inline-form-o">o uno nuevo:</span>
              </template>
              <input v-model="nuevoBloqueNombre" type="text" class="field-input" placeholder="Título del texto (ej.: Garantía)" @keyup.enter="crearYAsociarBloque" />
              <button class="btn btn--primary btn--sm" :disabled="!nuevoBloqueNombre.trim() || saving" @click="crearYAsociarBloque">Crear y agregar</button>
              <button class="btn btn--ghost btn--sm" @click="showNuevoBloque = false">✕</button>
            </div>
          </Transition>
          <div v-if="bloquesEnPlantillaDetalle.length" class="ejes-en-plantilla">
            <div v-for="b in bloquesEnPlantillaDetalle" :key="b.id" class="eje-card">
              <!-- modo lectura -->
              <template v-if="editandoBloque?.id !== b.id">
                <div class="eje-card-head">
                  <div class="eje-card-info">
                    <span class="eje-card-nombre">{{ b.titulo }}</span>
                    <span v-if="otrosQueUsan('bloques', b.id)" class="compartido">También en: {{ otrosQueUsan('bloques', b.id) }}</span>
                  </div>
                  <div style="display:flex; gap:4px">
                    <button class="btn btn--ghost btn--xs" :disabled="saving" @click="abrirEditBloque(b)">Editar</button>
                    <button class="btn btn--ghost btn--xs btn--danger" :disabled="saving" @click="pedirConfirmacion(`¿Quitar el texto «${b.titulo ?? b.id}» de este producto? Sigue disponible para agregarlo de nuevo o usarlo en otros.`, () => asociarBloque('rm', b.id), 'Quitar')">Quitar</button>
                  </div>
                </div>
                <div v-if="varianteDefault(b)" class="eje-card .valores-list" style="padding: var(--space-2) var(--space-3)">
                  <p v-for="(par, i) in varianteDefault(b)!.parrafos" :key="i" class="bloque-parrafo">{{ par }}</p>
                  <ul v-if="varianteDefault(b)!.bullets.length" class="bloque-bullets">
                    <li v-for="(bul, i) in varianteDefault(b)!.bullets" :key="i" :class="{ 'bul-n2': bul.n >= 2 }" v-html="soloEnfasis(bul.t)"></li>
                  </ul>
                  <p v-if="!varianteDefault(b)!.bullets.length && !varianteDefault(b)!.parrafos.length" class="valor-texto valor-texto--vacio">Sin contenido</p>
                </div>
                <p v-else class="detail-vacio-inline" style="padding: var(--space-2) var(--space-3)">Sin contenido — usá Editar para agregar texto.</p>
              </template>
              <!-- modo edición -->
              <template v-else>
                <div class="eje-card-head"><span class="eje-card-nombre">Editando: {{ b.titulo }}</span></div>
                <div style="padding: var(--space-3); display:flex; flex-direction:column; gap:var(--space-3)">
                  <div class="field">
                    <label class="field-label">Título del bloque</label>
                    <input v-model="editBloqueForm.titulo" type="text" class="field-input" />
                  </div>
                  <div class="field">
                    <label class="field-label">Contenido (una línea por párrafo; usá «• Viñeta» y «↳ Sub» para las viñetas)</label>
                    <div class="textarea-wrapper">
                      <div class="textarea-toolbar">
                        <button class="btn-vineta" @mousedown.prevent="insertarVineta(1)">• Viñeta</button>
                        <button class="btn-vineta" @mousedown.prevent="insertarVineta(2)">↳ Sub</button>
                        <button class="btn-vineta btn-vineta--bold" @mousedown.prevent="insertarNegrita"><strong>N</strong></button>
                      </div>
                      <div class="field-rich" contenteditable="true" :ref="regRich('bloqueContenido')" @input="editBloqueForm.contenido = ($event.target as HTMLElement).innerHTML" style="min-height:160px"></div>
                    </div>
                  </div>
                  <div class="form-actions">
                    <button class="btn btn--primary btn--sm" :disabled="savingBloque" @click="guardarBloque">Guardar</button>
                    <button class="btn btn--ghost btn--sm" @click="editandoBloque = null">Cancelar</button>
                    <span v-if="errBloque" class="err-msg">{{ errBloque }}</span>
                  </div>
                </div>
              </template>
            </div>
          </div>
          <p v-else class="detail-vacio-inline">Sin bloques configurados.</p>
        </div>

      </template>

      <!-- ── Detalle: FAMILIA ───────────────────────────────────────── -->
      <template v-if="activaFamilia">
        <div class="detail-header">
          <div>
            <span class="detail-breadcrumb">Familia · {{ activaFamilia.id }}</span>
            <h2 class="detail-title">{{ activaFamilia.nombre }}</h2>
            <p v-if="productosDeLaFamilia.length" class="detail-desc">Se ofrece en: {{ productosDeLaFamilia.map((p) => p.nombre).join(', ') }}</p>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn--ghost btn--sm" @click="abrirEdicion('familia', { nombre: activaFamilia.nombre })">Editar</button>
            <button class="btn btn--ghost btn--sm btn--danger" @click="pedirConfirmacion(`¿Eliminar la familia «${activaFamilia.nombre}»? Solo se puede si no tiene modelos ni está en cotizaciones.`, () => eliminarNodo(activaFamilia!.id))">Eliminar</button>
          </div>
        </div>

        <div v-if="modoEdicion === 'familia'" class="detail-card detail-card--edit">
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <template v-for="campo in activaNodoSchema" :key="campo.key">
            <div v-if="campo.tipo === 'parrafos' || campo.tipo === 'bullets'" class="field">
              <label class="field-label">{{ campo.label }}</label>
              <div class="textarea-wrapper">
                <div class="textarea-toolbar">
                  <button class="btn-vineta" @mousedown.prevent="insertarVineta(1)">• Viñeta</button>
                  <button class="btn-vineta" @mousedown.prevent="insertarVineta(2)">↳ Sub</button>
                  <button class="btn-vineta btn-vineta--bold" @mousedown.prevent="insertarNegrita"><strong>N</strong></button>
                </div>
                <div class="field-rich" contenteditable="true" :ref="regRich(campo.key)" @input="editForm[campo.key] = ($event.target as HTMLElement).innerHTML" style="min-height:80px"></div>
              </div>
            </div>
            <div v-else-if="campo.tipo === 'texto'" class="field">
              <label class="field-label">{{ campo.label }}</label>
              <input v-model="editForm[campo.key]" type="text" class="field-input" />
            </div>
            <div v-else-if="campo.tipo === 'numero'" class="field">
              <label class="field-label">{{ campo.label }}</label>
              <input v-model.number="editForm[campo.key]" type="number" class="field-input" />
            </div>
            <div v-else-if="campo.tipo === 'booleano'" class="field" style="flex-direction:row;align-items:center;gap:var(--space-2)">
              <input type="checkbox" v-model="editForm[campo.key]" />
              <label class="field-label" style="margin:0">{{ campo.label }}</label>
            </div>
          </template>
          <div class="form-actions">
            <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarFamilia">Guardar</button>
            <button class="btn btn--ghost btn--sm" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Guardado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>

        <!-- Textos generales (solo lectura) -->
        <div v-if="modoEdicion !== 'familia'" class="detail-card">
          <h3 class="detail-section-title">Textos generales</h3>
          <div v-if="activaFamilia.parrafoEstandar.length" class="textos-generales-bloque">
            <div class="textos-generales-label">Descripción</div>
            <p v-for="(par, i) in activaFamilia.parrafoEstandar" :key="i" class="bloque-parrafo" v-html="soloEnfasis(par)"></p>
          </div>
          <div v-if="activaFamilia.caracteristicasFijas.length" class="textos-generales-bloque">
            <div class="textos-generales-label">Características fijas</div>
            <ul class="bloque-bullets">
              <li v-for="(c, i) in activaFamilia.caracteristicasFijas" :key="i" v-html="soloEnfasis(c)"></li>
            </ul>
          </div>
          <div v-if="activaFamilia.motorEstandar" class="textos-generales-bloque">
            <div class="textos-generales-label">Motor estándar</div>
            <p class="bloque-parrafo" v-html="soloEnfasis(activaFamilia.motorEstandar)"></p>
          </div>
          <p v-if="!activaFamilia.parrafoEstandar.length && !activaFamilia.caracteristicasFijas.length && !activaFamilia.motorEstandar" class="detail-vacio-inline">Sin textos cargados. Usá "Editar" para agregar.</p>
        </div>

        <div class="detail-card">
          <div class="card-head">
            <h3 class="detail-section-title">Modelos ({{ activaFamilia.modelos.length }})</h3>
            <button class="btn btn--ghost btn--sm" @click="nuevoModeloFamiliaId = activaFamilia.id; modoEdicion = 'nuevo-modelo'; editForm = { id: '', nombre: '' }; sel = null">+ Nuevo modelo</button>
          </div>
          <div v-if="activaFamilia.modelos.length" class="item-list">
            <div v-for="m in activaFamilia.modelos" :key="m.id" class="item-row" @click="selModelo(activaFamilia.id, m.id)">
              <div>
                <div class="item-nombre item-nombre--mono">{{ m.nombre }}</div>
                <div v-if="m.descripcion" class="item-desc">{{ m.descripcion }}</div>
              </div>
            </div>
          </div>
          <p v-else class="detail-vacio-inline">Sin modelos.</p>
        </div>
      </template>

      <!-- ── Detalle: MODELO ────────────────────────────────────────── -->
      <template v-if="activoModelo">
        <div class="detail-header">
          <div>
            <span class="detail-breadcrumb">Modelo · {{ activoModelo.id }}</span>
            <h2 class="detail-title detail-title--mono">{{ activoModelo.nombre }}</h2>
            <p v-if="activoModelo.descripcion" class="detail-desc">{{ activoModelo.descripcion }}</p>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn--ghost btn--sm" @click="abrirEdicion('modelo', { nombre: activoModelo.nombre })">Editar</button>
            <button class="btn btn--ghost btn--sm btn--danger" @click="pedirConfirmacion(`¿Eliminar el modelo «${activoModelo.nombre}»?`, () => eliminarNodo(activoModelo!.id))">Eliminar</button>
          </div>
        </div>

        <div v-if="modoEdicion === 'modelo'" class="detail-card detail-card--edit">
          <div class="field"><label class="field-label">Nombre</label><input v-model="editForm.nombre" type="text" class="field-input" /></div>
          <template v-for="campo in activaNodoSchema" :key="campo.key">
            <div v-if="campo.tipo === 'texto'" class="field">
              <label class="field-label">{{ campo.label }}</label>
              <input v-model="editForm[campo.key]" type="text" class="field-input" />
            </div>
            <div v-else-if="campo.tipo === 'numero'" class="field">
              <label class="field-label">{{ campo.label }}</label>
              <input v-model.number="editForm[campo.key]" type="number" class="field-input" />
            </div>
            <div v-else-if="campo.tipo === 'booleano'" class="field" style="flex-direction:row;align-items:center;gap:var(--space-2)">
              <input type="checkbox" v-model="editForm[campo.key]" />
              <label class="field-label" style="margin:0">{{ campo.label }}</label>
            </div>
          </template>
          <div class="form-actions">
            <button class="btn btn--primary btn--sm" :disabled="saving" @click="guardarModelo">Guardar</button>
            <button class="btn btn--ghost btn--sm" @click="modoEdicion = null">Cancelar</button>
            <span v-if="guardadoOk" class="ok-msg">✓ Guardado</span>
            <span v-if="errGuardado" class="err-msg">{{ errGuardado }}</span>
          </div>
        </div>

        <div class="detail-card">
          <div class="card-head">
            <h3 class="detail-section-title">Tabla de desempeño ({{ activoModelo.tablaDesempeno.length }} filas)</h3>
            <button class="btn btn--ghost btn--sm" @click="showNuevaFila = !showNuevaFila; editandoFila = null">+ Nueva fila</button>
          </div>

          <!-- Formulario nueva fila -->
          <Transition name="slide">
            <div v-if="showNuevaFila" class="tabla-edit-form">
              <input v-model="nuevaFilaForm.golpesPorMinuto" type="number" class="field-input field-input--mono" placeholder="Golpes/min" />
              <input v-model="nuevaFilaForm.cabezalCodigo" type="text" class="field-input field-input--mono" placeholder="Cabezal" maxlength="5" />
              <input v-model="nuevaFilaForm.cabezalDescripcion" type="text" class="field-input" placeholder="Material del cabezal (ej.: AISI 316)" maxlength="100" />
              <input v-model="nuevaFilaForm.caudalMinLh" type="number" class="field-input" placeholder="Q min (l/h)" step="0.01" />
              <input v-model="nuevaFilaForm.caudalMaxLh" type="number" class="field-input" placeholder="Q máx (l/h)" step="0.01" />
              <input v-model="nuevaFilaForm.presionMaxBar" type="number" class="field-input" placeholder="P máx (bar)" step="0.01" />
              <button class="btn btn--primary btn--sm" :disabled="!nuevaFilaForm.golpesPorMinuto || !nuevaFilaForm.cabezalCodigo || savingFila" @click="agregarFila">Agregar</button>
              <button class="btn btn--ghost btn--sm" @click="showNuevaFila = false">✕</button>
            </div>
          </Transition>

          <div v-if="activoModelo.tablaDesempeno.length" class="tabla-desempeno">
            <div class="tabla-head">
              <span>Golpes/min</span><span>Cabezal</span><span>Material</span><span>Q mín (l/h)</span><span>Q máx (l/h)</span><span>P máx (bar)</span><span></span>
            </div>
            <template v-for="fila in activoModelo.tablaDesempeno" :key="fila.id">
              <!-- Fila normal -->
              <div v-if="editandoFila?.id !== fila.id" class="tabla-row">
                <span class="td-mono">{{ fila.golpesPorMinuto }}</span>
                <span class="td-mono">{{ fila.cabezalCodigo }}</span>
                <span>{{ fila.cabezalDescripcion || '—' }}</span>
                <span>{{ fila.caudalMinLh }}</span>
                <span>{{ fila.caudalMaxLh }}</span>
                <span>{{ fila.presionMaxBar }}</span>
                <div class="td-actions">
                  <button class="btn-icon-sm" title="Editar" @click="abrirEditFila(fila)">
                    <svg viewBox="0 0 16 16" fill="none"><path d="M11 2l3 3-9 9H2v-3L11 2z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                  </button>
                  <button class="btn-icon-sm btn-icon-sm--danger" title="Eliminar" :disabled="savingFila" @click="pedirConfirmacion('¿Eliminar esta fila de desempeño?', () => eliminarFila(fila))">
                    <svg viewBox="0 0 16 16" fill="none"><path d="M3 5h10M6 5V3h4v2M6 8v5M10 8v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
                  </button>
                </div>
              </div>
              <!-- Fila en edición -->
              <div v-else class="tabla-row tabla-row--edit">
                <input v-model.number="editFilaForm.golpesPorMinuto" type="number" class="field-input field-input--sm field-input--mono" />
                <input v-model="editFilaForm.cabezalCodigo" type="text" class="field-input field-input--sm field-input--mono" maxlength="5" />
                <input v-model="editFilaForm.cabezalDescripcion" type="text" class="field-input field-input--sm" maxlength="100" />
                <input v-model.number="editFilaForm.caudalMinLh" type="number" class="field-input field-input--sm" step="0.01" />
                <input v-model.number="editFilaForm.caudalMaxLh" type="number" class="field-input field-input--sm" step="0.01" />
                <input v-model.number="editFilaForm.presionMaxBar" type="number" class="field-input field-input--sm" step="0.01" />
                <div class="td-actions">
                  <button class="btn btn--primary btn--sm" :disabled="savingFila" @click="guardarFila">OK</button>
                  <button class="btn btn--ghost btn--sm" @click="editandoFila = null">✕</button>
                </div>
              </div>
            </template>
          </div>
          <p v-else class="detail-vacio-inline">Sin datos de desempeño. Usá "+ Nueva fila" para agregar.</p>
          <span v-if="errFila" class="err-msg">{{ errFila }}</span>
        </div>
      </template>

    </main>
  </div>
</template>

<style scoped>
.cat-layout { display: flex; min-height: calc(100vh - var(--header-height)); background: var(--color-background); }

/* ── Panel izquierdo ─────────────────────────────────────────────────────── */
.cat-side {
  width: 320px; flex-shrink: 0;
  border-right: 1px solid var(--color-neutral-200);
  background: var(--color-surface);
  display: flex; flex-direction: column; gap: var(--space-3);
  overflow-y: auto; position: sticky; top: 0;
  height: calc(100vh - var(--header-height)); padding: var(--space-4);
}

.side-msg { font-size: var(--font-size-sm); color: var(--color-text-secondary); padding: var(--space-4); text-align: center; }
.side-msg--error { color: var(--color-error); }
.side-sep { height: 1px; background: var(--color-neutral-100); margin: var(--space-1) 0; }
.side-seccion { font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-disabled); padding: 0 4px; }

/* ── Búsqueda ─────────────────────────────────────────────────────────────── */
.arbol-search {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 8px 12px; border: 1px solid var(--color-neutral-300);
  border-radius: var(--radius-md); background: var(--color-background); color: var(--color-neutral-400);
}
.arbol-search:focus-within { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light); }
.arbol-search svg { width: 16px; height: 16px; flex-shrink: 0; }
.arbol-search input { flex: 1; border: none; outline: none; background: transparent; font-size: var(--font-size-sm); color: var(--color-text-primary); }

/* ── Árbol ────────────────────────────────────────────────────────────────── */
.nivel-0 { display: flex; flex-direction: column; gap: 1px; }
.nivel-1 { display: flex; flex-direction: column; gap: 1px; padding-left: 12px; margin-top: 2px; border-left: 1px solid var(--color-neutral-200); margin-left: 11px; }
.nivel-2 { display: flex; flex-direction: column; gap: 1px; padding-left: 12px; border-left: 1px solid var(--color-neutral-200); margin-left: 11px; margin-top: 2px; }
.nivel-3 { display: flex; flex-direction: column; gap: 1px; padding-left: 10px; border-left: 1px dashed var(--color-neutral-200); margin-left: 11px; margin-top: 2px; }

.nodo-row { display: flex; align-items: stretch; }
.nodo-row:hover .nodo-edit-btn { opacity: 1; }

.nodo-tipo {
  flex: 1; display: flex; align-items: center; gap: 8px; text-align: left;
  padding: 7px 4px; border-radius: var(--radius-md);
  font-weight: 600; font-size: var(--font-size-sm); color: var(--color-text-primary); transition: background 150ms;
}
.nodo-tipo:hover { background: var(--color-neutral-100); }

.nodo-rama {
  flex: 1; display: flex; align-items: center; gap: 8px; text-align: left;
  padding: 7px 4px; border-radius: var(--radius-md);
  font-weight: 600; font-size: var(--font-size-sm); color: var(--color-text-primary); transition: background 150ms;
}
.nodo-rama:hover { background: var(--color-neutral-100); }
.nodo-n2 { font-weight: 500; }

/* Plantilla con bomba: chevron independiente + nombre clickeable */
.nodo-rama-split {
  flex: 1; display: flex; align-items: center; border-radius: var(--radius-md); overflow: hidden; transition: background 150ms;
}
.nodo-rama-split.activo { background: var(--color-primary); color: #fff; }
.nodo-rama-split.activo .nodo-desc { color: rgba(255,255,255,0.75); }
.nodo-rama-split.activo .nodo-count { background: rgba(255,255,255,0.25); color: #fff; }
.nodo-rama-chevron {
  display: flex; align-items: center; padding: 7px 4px 7px 4px; flex-shrink: 0;
  color: var(--color-text-secondary); transition: background 150ms;
}
.nodo-rama-chevron:hover { background: var(--color-neutral-100); }
.nodo-rama-split.activo .nodo-rama-chevron:hover { background: rgba(255,255,255,0.15); }
.nodo-rama-nombre {
  flex: 1; display: flex; align-items: center; gap: 8px; text-align: left;
  padding: 7px 4px; font-weight: 600; font-size: var(--font-size-sm);
  color: inherit; transition: background 150ms;
}
.nodo-rama-nombre:hover { background: var(--color-neutral-100); }
.nodo-rama-split.activo .nodo-rama-nombre:hover { background: rgba(255,255,255,0.15); }

.nodo-hoja {
  width: 100%; display: flex; align-items: center; text-align: left;
  padding: 7px 4px 7px 10px; border-radius: var(--radius-md);
  font-size: var(--font-size-sm); color: var(--color-text-primary); transition: background 150ms, color 150ms;
}
.nodo-hoja:hover { background: var(--color-neutral-100); }
.nodo-hoja.activo { background: var(--color-primary); color: #fff; }
.nodo-hoja.activo .nodo-desc { color: rgba(255,255,255,0.75); }
.nodo-modelo { font-family: var(--font-mono); }
.nodo-modelo .nodo-desc { font-family: var(--font-family); }

.nodo-edit-btn {
  width: 28px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-sm); color: var(--color-text-disabled);
  opacity: 0; transition: background 150ms, color 150ms, opacity 150ms;
}
.nodo-edit-btn svg { width: 11px; height: 11px; }
.nodo-edit-btn:hover, .nodo-edit-btn.activo { background: var(--color-primary-light); color: var(--color-primary); opacity: 1; }

.nodo-texto { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.nodo-nombre { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nodo-desc { font-size: var(--font-size-xs); font-weight: 400; color: var(--color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nodo-count { margin-left: auto; font-family: var(--font-mono); font-size: 10px; color: var(--color-text-disabled); font-weight: 600; background: var(--color-neutral-100); padding: 1px 6px; border-radius: var(--radius-full); flex-shrink: 0; }
.punto { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.chevron { width: 14px; height: 14px; color: var(--color-neutral-400); flex-shrink: 0; transition: transform 200ms cubic-bezier(0.25, 1, 0.5, 1); }
.chevron.abierto { transform: rotate(90deg); }
.chevron svg { width: 14px; height: 14px; }

.nodo-agregar {
  display: flex; align-items: center; gap: 6px; padding: 5px 4px 5px 10px;
  font-size: var(--font-size-xs); color: var(--color-text-disabled);
  width: 100%; text-align: left; border-radius: var(--radius-md); transition: background 150ms, color 150ms;
}
.nodo-agregar:hover { background: var(--color-neutral-50); color: var(--color-primary); }
.nodo-agregar svg { width: 12px; height: 12px; }
.nodo-agregar--root { font-weight: 600; margin-top: var(--space-1); }

/* ── Transiciones ─────────────────────────────────────────────────────────── */
.desplegar-enter-active { transition: opacity 200ms, transform 200ms; transform-origin: top; }
.desplegar-leave-active { transition: opacity 100ms, transform 100ms; transform-origin: top; }
.desplegar-enter-from, .desplegar-leave-to { opacity: 0; transform: translateY(-4px) scaleY(0.98); }
.slide-enter-active { transition: opacity 180ms, transform 180ms; }
.slide-leave-active { transition: opacity 100ms; }
.slide-enter-from { opacity: 0; transform: translateY(-6px); }
.slide-leave-to { opacity: 0; }

/* ── Panel derecho ───────────────────────────────────────────────────────── */
.cat-detail { flex: 1; padding: var(--space-6); display: flex; flex-direction: column; gap: var(--space-5); overflow-y: auto; }

.detail-vacio {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: var(--space-3); color: var(--color-text-disabled); font-size: var(--font-size-sm); text-align: center; padding: var(--space-10);
}
.vacio-icon { width: 48px; height: 48px; color: var(--color-neutral-300); }
.detail-header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); }
.compartido { font-size: var(--font-size-xs); color: var(--color-info); background: var(--color-info-light); padding: 1px 8px; border-radius: var(--radius-full); }
.detail-breadcrumb { font-size: var(--font-size-xs); color: var(--color-text-disabled); font-family: var(--font-mono); display: block; }
.detail-title { font-size: var(--font-size-2xl); font-weight: 700; color: var(--color-text-primary); }
.detail-title--mono { font-family: var(--font-mono); }
.detail-desc { font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-top: 2px; }
.detail-section-title { font-size: var(--font-size-md); font-weight: 600; color: var(--color-text-primary); }
.detail-vacio-inline { font-size: var(--font-size-sm); color: var(--color-text-disabled); }

.detail-card {
  background: var(--color-surface); border: 1px solid var(--color-neutral-200);
  border-radius: var(--radius-lg); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4);
}
.detail-card--edit { border-color: var(--color-primary); background: var(--color-primary-light); }
.card-head { display: flex; align-items: center; justify-content: space-between; }

.item-list { display: flex; flex-direction: column; gap: var(--space-1); }
.item-row {
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
  padding: var(--space-2) var(--space-3); border: 1px solid var(--color-neutral-100);
  border-radius: var(--radius-md); background: var(--color-background);
  cursor: pointer; transition: background 120ms;
}
.item-row:hover { background: var(--color-neutral-50); border-color: var(--color-primary); }
.item-nombre { font-size: var(--font-size-sm); font-weight: 600; }
.item-nombre--mono { font-family: var(--font-mono); }
.item-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.tag-bomba { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: var(--radius-full); background: var(--color-primary-light); color: var(--color-primary); flex-shrink: 0; }

.chips-list { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.chip { display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--radius-full); background: var(--color-neutral-100); border: 1px solid var(--color-neutral-200); font-size: var(--font-size-xs); }
.chip-id { font-family: var(--font-mono); font-weight: 700; color: var(--color-primary); }
.chip-nombre { color: var(--color-text-secondary); }
.chip-quitar { color: var(--color-text-disabled); font-size: 14px; line-height: 1; transition: color 120ms; }
.chip-quitar:hover:not(:disabled) { color: var(--color-error); }
.chip-quitar:disabled { opacity: 0.4; cursor: not-allowed; }

.inline-form { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3); background: var(--color-neutral-50); border-radius: var(--radius-md); flex-wrap: wrap; }
.field { display: flex; flex-direction: column; gap: var(--space-2); }
.field-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); }
.field-input {
  padding: 8px 12px; border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-md); font-size: var(--font-size-sm);
  background: var(--color-surface); color: var(--color-text-primary); outline: none; transition: border-color 150ms;
}
.field-input:focus { border-color: var(--color-primary); }
.field-input--mono { font-family: var(--font-mono); }
.form-actions { display: flex; align-items: center; gap: var(--space-2); }

.btn { padding: 8px 16px; border-radius: var(--radius-md); font-size: var(--font-size-sm); font-weight: 600; transition: background 150ms, opacity 150ms; }
.btn--primary { background: var(--color-primary); color: #fff; }
.btn--primary:hover:not(:disabled) { opacity: 0.9; }
.btn--ghost { color: var(--color-text-secondary); border: 1.5px solid var(--color-neutral-200); }
.btn--ghost:hover:not(:disabled) { background: var(--color-neutral-50); }
.btn--sm { padding: 5px 12px; font-size: var(--font-size-xs); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

.ok-msg { font-size: var(--font-size-xs); color: var(--color-success); font-weight: 600; }
.err-msg { font-size: var(--font-size-xs); color: var(--color-error); }
.aviso { margin: 0 0 var(--space-3); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md); font-size: var(--font-size-sm); animation: aviso-entra 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.aviso--error { color: var(--color-error); background: var(--color-error-light, #fdecec); }
.aviso--atencion { color: var(--color-warning-dark, #7a4b00); background: var(--color-warning-light, #fff4d6); }
.inline-form-o { font-size: var(--font-size-xs); color: var(--color-text-secondary); }
@keyframes aviso-entra { from { opacity: 0; transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .aviso { animation: none; } }

/* ── Tabla de desempeño ──────────────────────────────────────────────────── */
.tabla-desempeno { display: flex; flex-direction: column; gap: 2px; }
.tabla-head {
  display: grid; grid-template-columns: 100px 80px 1.4fr 1fr 1fr 1fr 72px;
  padding: 6px var(--space-3);
  font-size: 11px; font-weight: 700; color: var(--color-text-disabled);
  letter-spacing: 0.04em; text-transform: uppercase;
}
.tabla-head > *, .tabla-row > * { text-align: center; }
.tabla-head > *:first-child, .tabla-row > *:first-child { text-align: left; }
.tabla-head > *:last-child, .tabla-row > *:last-child { text-align: right; }
.tabla-row {
  display: grid; grid-template-columns: 100px 80px 1.4fr 1fr 1fr 1fr 72px;
  align-items: center; padding: 5px var(--space-3);
  border-radius: var(--radius-md); font-size: var(--font-size-sm);
  transition: background 120ms; gap: var(--space-2);
}
.tabla-row:hover { background: var(--color-neutral-50); }
.tabla-row--edit { background: var(--color-primary-light); border: 1px solid var(--color-primary); }
.td-mono { font-family: var(--font-mono); font-weight: 600; color: var(--color-primary); }
.td-actions { display: flex; gap: 4px; justify-content: flex-end; }

.tabla-edit-form {
  display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap;
  padding: var(--space-3); background: var(--color-neutral-50); border-radius: var(--radius-md);
}

.btn-icon-sm {
  width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-sm); color: var(--color-text-disabled); transition: background 120ms, color 120ms;
}
.btn-icon-sm svg { width: 12px; height: 12px; }
.btn-icon-sm:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.btn-icon-sm--danger:hover { background: #FEE2E2; color: var(--color-error); }
.btn-icon-sm:disabled { opacity: 0.4; cursor: not-allowed; }

.field-input--sm { padding: 4px 8px; font-size: var(--font-size-xs); }

/* ── Textarea ────────────────────────────────────────────────────────────── */
.field-textarea {
  padding: 8px 12px; border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-md); font-size: var(--font-size-sm);
  background: var(--color-surface); color: var(--color-text-primary);
  outline: none; resize: vertical; font-family: var(--font-family);
  transition: border-color 150ms; line-height: 1.5;
}
.field-textarea:focus { border-color: var(--color-primary); }

.textarea-wrapper { display: flex; flex-direction: column; }
.textarea-toolbar {
  display: flex; gap: 4px; padding: 4px 8px;
  background: var(--color-neutral-50, #f8f8f8);
  border: 1px solid var(--color-border, #e2e2e2);
  border-bottom: none;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
}
.textarea-wrapper .field-textarea { border-radius: 0 0 var(--radius-sm) var(--radius-sm); }
.field-rich {
  padding: 8px 12px; border: 1.5px solid var(--color-neutral-200);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  font-size: var(--font-size-sm); background: var(--color-surface);
  color: var(--color-text-primary); outline: none;
  font-family: var(--font-family); line-height: 1.6;
  overflow-y: auto; white-space: pre-wrap; word-break: break-word;
}
.field-rich:focus { border-color: var(--color-primary); }
.field-rich:empty::before { content: attr(placeholder); color: var(--color-text-secondary, #aaa); pointer-events: none; }
.btn-vineta {
  font-size: 11px; line-height: 1; padding: 3px 8px;
  border: 1px solid var(--color-border, #e2e2e2); border-radius: 3px;
  background: var(--color-background); cursor: pointer;
  color: var(--color-text-secondary); user-select: none;
}
.btn-vineta:hover { background: var(--color-neutral-100, #f0f0f0); color: var(--color-text); }
.btn-vineta--bold strong { font-weight: 700; font-size: 12px; }

/* ── Lista de valores de eje ─────────────────────────────────────────────── */
.valores-list { display: flex; flex-direction: column; gap: var(--space-2); }

.valor-item {
  border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md);
  background: var(--color-background); padding: var(--space-3);
  display: flex; flex-direction: column; gap: var(--space-2);
  transition: border-color 150ms;
}
.valor-item:hover { border-color: var(--color-neutral-300); }
.valor-item--edit { border-color: var(--color-primary); background: var(--color-primary-light); }

.valor-cabeza { display: flex; align-items: center; gap: var(--space-2); }
.valor-codigo {
  font-family: var(--font-mono); font-size: var(--font-size-sm); font-weight: 700;
  color: var(--color-primary); background: var(--color-primary-light);
  padding: 2px 8px; border-radius: var(--radius-full); flex-shrink: 0;
}
.valor-etiqueta { font-size: var(--font-size-sm); font-weight: 500; color: var(--color-text-primary); flex: 1; }
.valor-acciones { display: flex; gap: 4px; margin-left: auto; }
.valor-texto { font-size: var(--font-size-xs); color: var(--color-text-secondary); line-height: 1.6; white-space: pre-wrap; }
.valor-texto--vacio { color: var(--color-text-disabled); font-style: italic; }
.condicion-field .field-hint { font-size: var(--font-size-xs); color: var(--color-text-disabled); font-weight: 400; }
.condicion-inputs { display: flex; align-items: center; gap: var(--space-2); }
.condicion-sep { font-family: var(--font-mono); color: var(--color-text-disabled); padding: 0 2px; }

/* ── Formulario nuevo eje con opciones inline ────────────────────────────── */
.nuevo-eje-form {
  display: flex; flex-direction: column; gap: var(--space-3);
  padding: var(--space-4); background: var(--color-neutral-50);
  border-radius: var(--radius-md); border: 1px dashed var(--color-neutral-300);
  margin-bottom: var(--space-3);
}
.opcion-row {
  display: grid; grid-template-columns: 1fr 2fr auto; gap: var(--space-2); align-items: start;
}

.valor-form-nueva {
  display: flex; flex-direction: column; gap: var(--space-3);
  padding: var(--space-4); background: var(--color-neutral-50);
  border-radius: var(--radius-md); border: 1px dashed var(--color-neutral-300);
}

/* ── Ejes expandidos dentro de plantilla ─────────────────────────────────── */
.ejes-en-plantilla { display: flex; flex-direction: column; gap: var(--space-3); margin-top: var(--space-3); }

.bloque-bullets { list-style: disc; padding-left: var(--space-5); display:flex; flex-direction:column; gap:2px; }
.bloque-bullets li { font-size: var(--font-size-xs); color: var(--color-text-secondary); line-height: 1.5; }
.bloque-bullets li.bul-n2 { list-style: circle; margin-left: var(--space-4); }
.bloque-parrafo { font-size: var(--font-size-xs); color: var(--color-text-secondary); line-height: 1.6; }

.textos-generales-bloque { display:flex; flex-direction:column; gap:var(--space-1); margin-bottom:var(--space-4); }
.textos-generales-bloque:last-child { margin-bottom:0; }
.textos-generales-label { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }

.eje-card {
  border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md);
  overflow: hidden; background: var(--color-background);
}
.eje-card-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: var(--space-2) var(--space-3);
  background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200);
}
.eje-card-info { display: flex; flex-direction: column; gap: 2px; }
.eje-card-nombre { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); }
.eje-card-id { font-size: var(--font-size-xs); font-family: var(--font-mono); color: var(--color-text-secondary); }

.eje-card .valores-list { padding: var(--space-2) var(--space-3); }
.eje-card-footer { padding: var(--space-2) var(--space-3); border-top: 1px solid var(--color-neutral-100); }

.btn--xs { padding: 2px 10px; font-size: var(--font-size-xs); }
.btn--danger { color: var(--color-danger); border-color: var(--color-danger-light, #fee2e2); }
.btn--danger:hover { background: var(--color-danger-light, #fee2e2); }

/* Editor de parrafos de plantilla */
.parrafos-editor { display: flex; flex-direction: column; gap: 8px; }
.parrafo-row { display: flex; gap: 8px; align-items: flex-start; }
.parrafo-input { flex: 1; resize: vertical; font-size: var(--font-size-sm); }

/* Modal de confirmación */
.confirm-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; z-index: 9999; }
.confirm-dialog { background: #fff; border-radius: 12px; padding: 28px 32px; max-width: 380px; width: 90%; box-shadow: 0 8px 32px rgba(0,0,0,.18); display: flex; flex-direction: column; gap: 20px; }
.confirm-msg { font-size: var(--font-size-sm); color: var(--color-text-primary); line-height: 1.5; margin: 0; }
.confirm-btns { display: flex; gap: 10px; justify-content: flex-end; }
.btn--danger-solid { background: #DC2626; color: #fff; border: none; padding: 8px 20px; border-radius: 8px; font-size: var(--font-size-sm); font-weight: 600; cursor: pointer; }
.btn--danger-solid:hover { background: #B91C1C; }

/* ── Obligatorio ─────────────────────────────────────────────────────────── */
.nodo-mandatorio-badge {
  display: inline-block; margin-left: 5px;
  font-size: 9px; font-weight: 700; letter-spacing: 0.03em;
  background: #FEF3C7; color: #92400E;
  border: 1px solid #FCD34D; border-radius: var(--radius-full);
  padding: 0 5px; vertical-align: middle; line-height: 16px;
}
.nodo-hoja.activo .nodo-mandatorio-badge { background: rgba(255,255,255,0.2); color: rgba(255,255,255,0.9); border-color: rgba(255,255,255,0.3); }

.mandatorio-card { transition: border-color 200ms, background 200ms; }
.mandatorio-card--on { border-color: #FCD34D; background: #FFFBEB; }
.mandatorio-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); }
.mandatorio-info { display: flex; flex-direction: column; gap: 2px; }
.mandatorio-label { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text-primary); display: flex; align-items: center; gap: 6px; }
.mandatorio-dot { width: 7px; height: 7px; border-radius: 50%; background: #D97706; flex-shrink: 0; }
.mandatorio-desc { font-size: var(--font-size-xs); color: var(--color-text-secondary); max-width: 380px; }
</style>
