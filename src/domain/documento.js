// La cotización guardada en el servidor es la que imprime el PDF. Acá se convierte a las dos
// formas que usa el asistente: los ítems del formulario y el documento de la vista previa.

import { fechaLarga } from './cotizacion.js'
import { GARANTIA_ESTANDAR } from '@/data/textos.js'

/**
 * Convierte texto plano con prefijos de viñeta al formato {parrafos, bullets}
 * que usa construirFlujoItem.
 * Formato: líneas con "• " = bullet n1, "  ○ " = bullet n2, "    - " = bullet n3,
 * resto = párrafo; líneas vacías se omiten.
 */
export function parsearTextoBloque(texto) {
  const parrafos = []
  const bullets = []
  for (const linea of (texto ?? '').split('\n')) {
    const l = linea.trimEnd()
    if (!l) continue
    const b1 = l.match(/^•\s+(.+)/)
    const b2 = l.match(/^\s+○\s+(.+)/)
    const b3 = l.match(/^\s+-\s+(.+)/)
    if (b1) bullets.push({ n: 1, t: b1[1], flags: [] })
    else if (b2) bullets.push({ n: 2, t: b2[1], flags: [] })
    else if (b3) bullets.push({ n: 3, t: b3[1], flags: [] })
    else parrafos.push(l)
  }
  return { parrafos, bullets }
}

/**
 * Serializa {parrafos, bullets} al formato de texto plano editable.
 * Párrafos primero, luego bullets con sus prefijos.
 */
export function formatearTextoBloque(parrafos, bullets) {
  const lineas = [...(parrafos ?? [])]
  if (lineas.length && bullets?.length) lineas.push('')
  for (const b of (bullets ?? [])) {
    if (b.n === 2) lineas.push(`  ○ ${b.t}`)
    else if (b.n === 3) lineas.push(`    - ${b.t}`)
    else lineas.push(`• ${b.t}`)
  }
  return lineas.join('\n')
}

const RELACION_GUARDADA = { alternativa: 'alternativa_de' }
const RELACION_DEL_FORM = { alternativa_de: 'alternativa' }

export function relacionGuardada(tipo) {
  return RELACION_GUARDADA[tipo] ?? tipo ?? 'principal'
}

/** El servidor recrea las secciones en cada guardado del ítem: lo editado a mano tiene que viajar de vuelta. */
export function textosEditadosDe(guardado) {
  return Object.fromEntries((guardado.bloques ?? []).filter((b) => b.textoEditado).map((b) => [b.bloqueId, b.textoEditado]))
}

export function itemDesdeGuardado(guardado) {
  const ajustadas = guardado.bloques ?? []
  return {
    id: `it-${guardado.id}`,
    backendId: guardado.id,
    plantillaId: guardado.plantillaId,
    opciones: { ...guardado.opciones },
    bomba: guardado.bombaModeloId
      ? { familiaId: guardado.bombaFamiliaId, modeloId: guardado.bombaModeloId, golpes: guardado.bombaGolpes, cabezal: guardado.bombaCabezalCodigo }
      : null,
    cantidad: guardado.cantidad,
    tag: guardado.tag ?? '',
    relacion: { tipo: RELACION_DEL_FORM[guardado.relacion] ?? guardado.relacion },
    detalle: guardado.detallePuntual ?? '',
    campos: { ...guardado.campos },
    bloquesExcluidos: ajustadas.filter((b) => !b.incluido).map((b) => b.bloqueId),
    detallesBloque: Object.fromEntries(ajustadas.filter((b) => b.detallePuntual).map((b) => [b.bloqueId, b.detallePuntual])),
    textosEditados: textosEditadosDe(guardado),
    imagenClave: guardado.imagenClave ?? null,
    imagenUrl: guardado.imagenUrl ?? null,
    equiposIds: [],
  }
}

function leerJson(texto, vacio) {
  try {
    return texto ? JSON.parse(texto) : vacio
  } catch {
    return vacio
  }
}

function seccionDelDocumento(seccion) {
  const texto = leerJson(seccion.textoResuelto, {})
  const marcas = leerJson(seccion.flags, {})
  const esEditado = !!seccion.textoEditado
  const contenido = esEditado
    ? parsearTextoBloque(seccion.textoEditado)
    : { parrafos: texto.parrafos ?? [], bullets: (texto.bullets ?? []).map((b) => ({ n: b.n ?? 1, t: String(b.t ?? ''), flags: b.flags ?? [] })) }
  return {
    id: seccion.bloqueId,
    bloqueResueltoId: seccion.id,
    titulo: seccion.titulo ?? '',
    incluido: seccion.incluido,
    activado: true,
    parrafos: contenido.parrafos,
    bullets: contenido.bullets,
    parrafosOriginales: (texto.parrafos ?? []),
    bulletsOriginales: (texto.bullets ?? []).map((b) => ({ n: b.n ?? 1, t: String(b.t ?? ''), flags: b.flags ?? [] })),
    textoEditado: seccion.textoEditado ?? null,
    esEditado,
    tabla: null,
    flags: ['confirmar', 'importante', 'desvio'].filter((marca) => marcas[marca]),
    detalle: seccion.detallePuntual ?? '',
  }
}

function itemDelDocumento(guardado) {
  return {
    id: guardado.id,
    etiqueta: `ITEM ${guardado.numeroDisplay ?? ''}`.trim(),
    titulo: guardado.titulo ?? '',
    codigo: guardado.codigoConfiguracionGenerado ?? '',
    intro: guardado.intro ?? '',
    cantidad: guardado.cantidad,
    tag: guardado.tag ?? '',
    detalle: guardado.detallePuntual ?? '',
    svgKey: null,
    imagenUrl: guardado.imagenUrl ?? null,
    bloques: (guardado.bloques ?? []).map(seccionDelDocumento),
    equipos: [],
  }
}

/** Cabecera con la forma del formulario del asistente, para quien abre la cotización sin haberla armado. */
export function cabeceraGuardada(guardada) {
  return {
    items: [],
    ciudad: guardada.ciudad ?? '',
    fecha: guardada.fecha,
    cliente: guardada.cliente?.razonSocial ?? '',
    contacto: guardada.contacto ?? '',
    prNumero: guardada.prNumero ?? '',
    nombreProyecto: guardada.proyecto ?? '',
    tipoPropuesta: guardada.tipoPropuesta ?? 'firme',
    unidades: { presion: guardada.unidadPresion, caudal: guardada.unidadCaudal },
  }
}

/** Documento de la vista previa: textos del servidor, datos de cabecera y precios del formulario. */
export function construirCotizacionGuardada(guardada, form) {
  const items = guardada.items.map(itemDelDocumento)
  const idLocal = new Map(form.items.map((it) => [it.backendId, it.id]))
  const comercial = form.comercial ?? { incluir: false, precios: {} }
  const notas = guardada.notas.map((n) => ({ texto: n.texto, tipo: n.tipo ?? 'aclaracion' }))
  const introEditada = guardada.introEditada ?? null
  const textoPuenteEditado = guardada.textoPuenteEditado ?? null
  return {
    cotId: form.cotizacionId,
    meta: {
      ciudad: form.ciudad,
      fechaTexto: fechaLarga(form.fecha),
      cliente: form.cliente,
      contacto: form.contacto,
      refInterna: `${guardada.referenciaInterna ?? ''}${guardada.revision > 1 ? ` rev${guardada.revision}` : ''}`,
      prNumero: form.prNumero,
      proyecto: form.nombreProyecto,
      tipoDocumento: 'OFERTA TÉCNICA',
    },
    tipoPropuesta: form.tipoPropuesta ?? 'firme',
    unidades: { ...form.unidades },
    intro: introEditada ?? guardada.introGenerada,
    introEditada,
    condiciones: {
      lista: guardada.condiciones.map((c) => ({ parametro: c.parametro, valor: c.valorTexto, observacion: c.observacion ?? '' })),
      equipos: [],
    },
    textoPuente: textoPuenteEditado ?? guardada.textoPuenteGenerado,
    textoPuenteEditado,
    items,
    notas,
    hayDesvios: notas.some((n) => n.tipo === 'desvio'),
    garantia: guardada.garantiaIncluida ? GARANTIA_ESTANDAR : '',
    comercial: {
      ...comercial,
      lineas: items.map((it) => ({ etiqueta: it.etiqueta, titulo: it.titulo, cantidad: it.cantidad, precio: comercial.precios?.[idLocal.get(it.id)] ?? null })),
    },
  }
}
