// La cotización guardada en el servidor es la que imprime el PDF. Acá se convierte a las dos
// formas que usa el asistente: los ítems del formulario y el documento de la vista previa.

import { fechaLarga } from './cotizacion.js'
import { GARANTIA_ESTANDAR } from '@/data/textos.js'

const RELACION_GUARDADA = { alternativa: 'alternativa_de' }
const RELACION_DEL_FORM = { alternativa_de: 'alternativa' }

export function relacionGuardada(tipo) {
  return RELACION_GUARDADA[tipo] ?? tipo ?? 'principal'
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
  return {
    id: seccion.bloqueId,
    titulo: seccion.titulo ?? '',
    incluido: seccion.incluido,
    activado: true,
    parrafos: texto.parrafos ?? [],
    bullets: (texto.bullets ?? []).map((b) => ({ n: b.n ?? 1, t: String(b.t ?? ''), flags: b.flags ?? [] })),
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
    clienteFinal: guardada.clienteFinal?.razonSocial ?? '',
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
  return {
    meta: {
      ciudad: form.ciudad,
      fechaTexto: fechaLarga(form.fecha),
      cliente: [form.cliente, form.clienteFinal].filter(Boolean).join('; '),
      contacto: form.contacto,
      refInterna: `${guardada.referenciaInterna ?? ''}${guardada.revision > 1 ? ` rev${guardada.revision}` : ''}`,
      prNumero: form.prNumero,
      proyecto: form.nombreProyecto,
      tipoDocumento: 'OFERTA TÉCNICA',
    },
    tipoPropuesta: form.tipoPropuesta ?? 'firme',
    unidades: { ...form.unidades },
    intro: guardada.introGenerada,
    condiciones: {
      lista: guardada.condiciones.map((c) => ({ parametro: c.parametro, valor: c.valorTexto, observacion: c.observacion ?? '' })),
      equipos: [],
    },
    textoPuente: guardada.textoPuenteGenerado,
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
