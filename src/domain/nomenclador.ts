import type { OpcionSistemaApi, ReglaNomenclador } from '@/types'

export type Opciones = Record<string, string>

export interface Nomenclador {
  posiciones: OpcionSistemaApi[]
  porId: Map<string, OpcionSistemaApi>
  reglas: ReglaNomenclador[]
}

export function idsElegidos(valor: string | undefined): string[] {
  return valor ? valor.split(',').filter(Boolean) : []
}

function codigosElegidos(nom: Nomenclador, posicionId: string, opciones: Opciones): string[] {
  const posicion = nom.porId.get(posicionId)
  if (!posicion?.nombreClave) return []
  return idsElegidos(opciones[posicion.nombreClave]).flatMap((id) => {
    const nodo = nom.porId.get(id)
    if (!nodo) return []
    const padre = nodo.nivel === 3 && nodo.padreId ? nom.porId.get(nodo.padreId) : null
    return padre ? [padre.codigo, `${padre.codigo}.${nodo.codigo}`] : [nodo.codigo]
  })
}

function cumple(nom: Nomenclador, regla: ReglaNomenclador, opciones: Opciones): boolean {
  const elegidos = codigosElegidos(nom, regla.posicionId, opciones)
  const coincide = regla.codigos.length ? regla.codigos.some((c) => elegidos.includes(c)) : elegidos.length > 0
  return regla.tipo === 'solo_si' ? coincide : !coincide
}

/** Primera regla que deja fuera al nodo (o a su código o posición); null si aplica. */
export function reglaQueExcluye(nom: Nomenclador, nodo: OpcionSistemaApi, opciones: Opciones): ReglaNomenclador | null {
  const cadena = new Set<string>([nodo.id])
  for (let padre = nodo.padreId; padre; padre = nom.porId.get(padre)?.padreId ?? null) cadena.add(padre)
  return nom.reglas.find((r) => cadena.has(r.objetivo) && !cumple(nom, r, opciones)) ?? null
}

export function estaElegido(opciones: Opciones, clave: string, nodoId: string): boolean {
  return idsElegidos(opciones[clave]).some((id) => id === nodoId || id.startsWith(nodoId + '.'))
}

/** Marca o desmarca un código o sub-código respetando la selección única o múltiple de la posición. */
export function alternar(nom: Nomenclador, opciones: Opciones, clave: string, nodo: OpcionSistemaApi): Opciones {
  const posicion = nom.posiciones.find((p) => p.nombreClave === clave)
  const actuales = idsElegidos(opciones[clave])
  const codigoId = nodo.nivel === 3 && nodo.padreId ? nodo.padreId : nodo.id
  const delMismoCodigo = (id: string) => id === codigoId || id.startsWith(codigoId + '.')
  const otros = posicion?.seleccion === 'multiple' ? actuales.filter((id) => !delMismoCodigo(id)) : []

  let propio: string[]
  if (nodo.nivel === 3) propio = [actuales.includes(nodo.id) ? codigoId : nodo.id]
  else propio = actuales.some(delMismoCodigo) ? [] : [nodo.id]

  return conValor(opciones, clave, [...otros, ...propio])
}

/** Quita las selecciones que dejaron de aplicar por una regla; repite porque una baja puede arrastrar otras. */
export function depurar(nom: Nomenclador, opciones: Opciones): Opciones {
  let actual = opciones
  for (let vuelta = 0; vuelta < nom.posiciones.length; vuelta++) {
    let siguiente = actual
    for (const posicion of nom.posiciones) {
      const clave = posicion.nombreClave
      if (!clave || !actual[clave]) continue
      const ids = idsElegidos(actual[clave])
      const validos = ids.filter((id) => {
        const nodo = nom.porId.get(id)
        return nodo && !reglaQueExcluye(nom, nodo, actual)
      })
      if (validos.length !== ids.length) siguiente = conValor(siguiente, clave, validos)
    }
    if (siguiente === actual) break
    actual = siguiente
  }
  return actual
}

function conValor(opciones: Opciones, clave: string, ids: string[]): Opciones {
  const copia = { ...opciones }
  if (ids.length) copia[clave] = ids.join(',')
  else delete copia[clave]
  return copia
}
