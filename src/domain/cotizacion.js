// Construye el objeto cotización (lo que consume el PDF) a partir del form del
// wizard o de un preset con la misma shape. Lógica pura, sin estado de Vue.

import { resolverItem } from './resolver.js'
import { numerarItems } from './numeracion.js'
import { valorParametro } from './unidades.js'
import { desempenoBomba } from '@/data/catalogo/index.js'
import { parametroPorId } from '@/data/catalogo/parametros.js'
import { TEXTOS_INTRO, TEXTOS_ESTRUCTURA, GARANTIA_ESTANDAR } from '@/data/textos.js'

const UNIDADES_DEFAULT = { presion: 'bar', caudal: 'lh' }
const LETRAS = 'abcdefghijklmnopqrstuvwxyz'

export function fechaLarga(iso) {
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function resolverEquipos(form) {
  return (form.listaEquipos ?? []).map((e) => ({ ...e, bombaDatos: e.bomba ? desempenoBomba(e.bomba) : null }))
}

export function resolverTextoIntro(form) {
  if (form.tipoPropuesta === 'budget') return TEXTOS_INTRO.budget
  if (form.nombreProyecto) return TEXTOS_INTRO.proyecto.replace('{proyecto}', form.nombreProyecto)
  return TEXTOS_INTRO.estandar
}

export function resolverCondiciones(form) {
  const unidades = form.unidades ?? UNIDADES_DEFAULT
  return (form.condiciones ?? [])
    .map((c) => {
      const p = parametroPorId(c.parametroId)
      if (!p || c.valor === '' || c.valor == null) return null
      return { parametroId: p.id, parametro: p.nombre, valor: valorParametro(p, c.valor, unidades), valorCargado: c.valor, observacion: c.observacion ?? '' }
    })
    .filter(Boolean)
}

export function resolverItems(form, equipos = resolverEquipos(form)) {
  const etiquetas = numerarItems(form.items ?? [])
  const unidades = form.unidades ?? UNIDADES_DEFAULT
  return (form.items ?? [])
    .map((item) => resolverItem(item, { equipos, unidades, etiqueta: etiquetas.get(item.id)?.texto ?? '' }))
    .filter(Boolean)
}

// El texto puente sale de la estructura de la oferta, no se escribe.
export function resolverTextoPuente(form, items) {
  const frases = []
  const tipoDe = (i) => i.relacion?.tipo ?? 'principal'
  const conEquipos = items.some((it) => it.equipos?.length)

  if (items.length >= 3) {
    frases.push(TEXTOS_ESTRUCTURA.variosItems.replace('{n}', items.length).replace('{equipos}', conEquipos ? TEXTOS_ESTRUCTURA.conEquipos : ''))
  }
  if (conEquipos) frases.push(TEXTOS_ESTRUCTURA.seleccionBomba)

  const lista = form.items ?? []
  const etiquetas = numerarItems(lista)
  let i = 0
  while (i < lista.length) {
    const t = tipoDe(lista[i])
    if (t === 'principal' || (t === 'alternativa' && i === 0)) {
      let j = i + 1
      while (j < lista.length && tipoDe(lista[j]) === 'alternativa') j += 1
      const k = j - i
      if (k > 1) {
        const n = etiquetas.get(lista[i].id)?.n
        const letras = Array.from({ length: k }, (_, x) => `${n}${LETRAS[x]}`).join(', ')
        frases.push(TEXTOS_ESTRUCTURA.alternativas.replace('{n}', n).replace('{k}', k).replace('{letras}', letras))
      }
      i = j
      continue
    }
    if (t === 'opcional') {
      let j = i
      while (j < lista.length && tipoDe(lista[j]) === 'opcional') j += 1
      const grupo = lista.slice(i, j)
      const nAnterior = i > 0 ? etiquetas.get(lista[i - 1].id)?.n : null
      const detalle = grupo.map((g, x) => {
        const res = items.find((it) => it.id === g.id)
        return `${LETRAS[x].toUpperCase()} – ${res?.titulo ?? ''}`
      }).join('; ')
      if (nAnterior) frases.push(TEXTOS_ESTRUCTURA.opcionales.replace('{n}', nAnterior).replace('{k}', grupo.length).replace('{lista}', detalle))
      i = j
      continue
    }
    i += 1
  }
  return frases.join(' ')
}

export function construirCotizacionDesdeForm(form) {
  const equipos = resolverEquipos(form)
  const items = resolverItems(form, equipos)
  const comercial = form.comercial ?? { incluir: false, precios: {} }
  const cliente = [form.cliente, form.clienteFinal].filter(Boolean).join('; ')
  const notas = form.notasEnabled === false ? [] : (form.notas ?? [])
  return {
    meta: {
      ciudad: form.ciudad,
      fechaTexto: fechaLarga(form.fecha),
      cliente,
      contacto: form.contacto,
      refInterna: `${form.refInterna ?? ''}${form.revision ? ` ${form.revision}` : ''}`,
      prNumero: form.prNumero,
      proyecto: form.nombreProyecto,
      tipoDocumento: 'OFERTA TÉCNICA',
    },
    tipoPropuesta: form.tipoPropuesta ?? 'firme',
    unidades: { ...(form.unidades ?? UNIDADES_DEFAULT) },
    intro: resolverTextoIntro(form),
    condiciones: {
      lista: resolverCondiciones(form),
      equipos,
    },
    textoPuente: resolverTextoPuente(form, items),
    items,
    notas,
    hayDesvios: notas.some((n) => n.tipo === 'desvio'),
    garantia: form.garantiaIncluida === false ? '' : GARANTIA_ESTANDAR,
    comercial: {
      ...comercial,
      lineas: items.map((it) => ({ etiqueta: it.etiqueta, titulo: it.titulo, cantidad: it.cantidad, precio: comercial.precios?.[it.id] ?? null })),
    },
  }
}
