// Numeración de ítems según su relación:
//   principal   → ITEM n
//   alternativa → comparte n con el principal anterior; todo el grupo recibe letra (1a, 1b, 1c)
//   opcional    → consecutivos reciben número propio y letra: "ITEM 3 – OPCIONAL A / B"
//                 (YPF Ductos numera así: ITEM 1 agitador, ITEM 2 – OPCIONAL A/B tableros)
//   `padre` describe de qué ítem depende, solo para la pantalla; el PDF no lo imprime
//   servicios, adicionales y deducciones son principales: el título ya dice qué son

const LETRAS = 'abcdefghijklmnopqrstuvwxyz'

const tipoDe = (item) => item.relacion?.tipo ?? 'principal'

export function numerarItems(items) {
  const etiquetas = new Map()
  let n = 0
  let i = 0
  let ultimoPrincipal = ''

  while (i < items.length) {
    if (tipoDe(items[i]) === 'opcional') {
      n += 1
      let letra = 0
      while (i < items.length && tipoDe(items[i]) === 'opcional') {
        const L = LETRAS[letra++].toUpperCase()
        etiquetas.set(items[i].id, { n, letra: L, texto: `ITEM ${n} – OPCIONAL ${L}`, padre: ultimoPrincipal })
        i += 1
      }
      continue
    }

    n += 1
    const grupo = [items[i]]
    let j = i + 1
    while (j < items.length && tipoDe(items[j]) === 'alternativa') {
      grupo.push(items[j])
      j += 1
    }
    if (grupo.length === 1) {
      etiquetas.set(grupo[0].id, { n, texto: `ITEM ${n}` })
      ultimoPrincipal = `ITEM ${n}`
    } else {
      grupo.forEach((g, k) => etiquetas.set(g.id, { n, letra: LETRAS[k], texto: `ITEM ${n}${LETRAS[k]}`, padre: k ? `ITEM ${n}a` : '' }))
      ultimoPrincipal = `ITEM ${n}a`
    }
    i = j
  }

  return etiquetas
}

export const RELACIONES = [
  { id: 'principal', label: 'Principal', descripcion: 'Ítem numerado normal. Suma al total.' },
  { id: 'alternativa', label: 'Alternativa', descripcion: 'Otra forma de resolver el ítem anterior: el cliente elige una (1a / 1b). No suma al total.' },
  { id: 'opcional', label: 'Opcional', descripcion: 'Se agrega si el cliente quiere. Número propio con letra (ITEM n – OPCIONAL A / B). No suma al total.' },
]
