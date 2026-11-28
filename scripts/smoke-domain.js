// Smoke test del dominio: resuelve las 5 cotizaciones preset, arma el flujo del
// documento y verifica que no queden placeholders sin resolver ni objetos
// serializados por error. Correr con: npm run smoke
import { PRESETS, presetComoForm } from '@/data/presets.js'
import { construirCotizacionDesdeForm } from '@/domain/cotizacion.js'
import { construirFlujoTecnico, construirFlujoComercial } from '@/domain/flujo.js'
import { numerarItems } from '@/domain/numeracion.js'
import { sugerirBomba } from '@/domain/resolver.js'
import { buscarEnArbol } from '@/data/catalogo/index.js'

let fallas = 0
const fail = (msg) => { fallas += 1; console.error('  ✗', msg) }
const ok = (msg) => console.log('  ✓', msg)

const textoDe = (b) => JSON.stringify(b)

for (const id of Object.keys(PRESETS)) {
  const form = presetComoForm(Number(id))
  const cot = construirCotizacionDesdeForm(form)
  console.log(`\n[${id}] ${cot.meta.cliente} — ${cot.meta.refInterna}`)
  const flujo = [...construirFlujoTecnico(cot), ...construirFlujoComercial(cot)]
  ok(`${cot.items.length} ítems, ${flujo.length} bloques de flujo`)
  ok(`intro: ${cot.intro.slice(0, 60)}…`)
  if (cot.textoPuente) ok(`puente: ${cot.textoPuente.slice(0, 110)}…`)
  ok(`condiciones: ${cot.condiciones.lista.map((c) => `${c.parametro} = ${c.valor}`).join(' · ') || '(sin lista)'} · equipos: ${cot.condiciones.equipos.length}`)

  for (const it of cot.items) {
    if (!it.etiqueta) fail(`ítem ${it.id} sin etiqueta`)
    if (!it.titulo || /\{[\w.]+\}/.test(it.titulo)) fail(`título sin resolver: ${it.titulo}`)
    if (/\{[\w.]+\}/.test(it.codigo)) fail(`código sin resolver: ${it.codigo}`)
    console.log(`    ${it.etiqueta} · ${it.titulo} · [${it.codigo}] · ${it.bloques.filter((b) => b.incluido).length} bloques`)
  }

  const serial = flujo.map(textoDe).join('\n')
  const pendientes = [...new Set(serial.match(/\{[\w.]+\}/g) ?? [])]
  if (pendientes.length) fail(`placeholders sin resolver: ${pendientes.join(', ')}`)
  if (serial.includes('[object Object]')) fail('hay "[object Object]" en el flujo')
  if (serial.includes('undefined')) fail('hay "undefined" en el flujo')
  if (serial.includes('NaN')) fail('hay "NaN" en el flujo')
}

console.log('\nNumeración:')
const casos = [
  { items: [{ id: 'a' }, { id: 'b', relacion: { tipo: 'alternativa' } }, { id: 'c' }], esperado: ['ITEM 1a', 'ITEM 1b', 'ITEM 2'] },
  { items: [{ id: 'a' }, { id: 'b', relacion: { tipo: 'opcional' } }, { id: 'c', relacion: { tipo: 'opcional' } }, { id: 'd' }], esperado: ['ITEM 1', 'ITEM 2 – OPCIONAL A', 'ITEM 2 – OPCIONAL B', 'ITEM 3'] },
  { items: [{ id: 'a', relacion: { tipo: 'alternativa' } }], esperado: ['ITEM 1'] },
]
for (const c of casos) {
  const et = numerarItems(c.items)
  const got = c.items.map((i) => et.get(i.id)?.texto)
  JSON.stringify(got) === JSON.stringify(c.esperado) ? ok(got.join(' | ')) : fail(`esperado ${c.esperado.join(' | ')} y dio ${got.join(' | ')}`)
}

console.log('\nSugerencia de bomba (SACDE):')
const s1 = sugerirBomba({ presionBar: 12.5 / 1.01972, caudalMin: 0.125, caudalMax: 2.917 })
s1?.modeloId === 'FA 6' && s1.golpes === 115 ? ok(`SK-1535 → ${s1.modeloId} ${s1.cabezal} ${s1.golpes}`) : fail(`SK-1535 dio ${JSON.stringify(s1)} (esperado FA 6 S6 115)`)
const s2 = sugerirBomba({ presionBar: 107 / 1.01972, caudalMin: 0.006, caudalMax: 5.104 })
s2 && /AP/.test(s2.modeloId) ? ok(`SK-1524 (107 kg/cm²) → ${s2.modeloId} ${s2.cabezal} ${s2.golpes}`) : fail(`SK-1524 dio ${JSON.stringify(s2)}: con 107 kg/cm² tiene que ser una bomba de alta presión`)

console.log('\nBúsqueda en el árbol:')
const casosBusqueda = [
  ['Serie FA', ['bombas', 'fam:FA', 'mod:FA:FA 6', 'pl:SQ:mod:FA:FA 12']],
  ['dosificación química', ['sistemas', 'pl:SQ', 'pl:SQ:fam:FA', 'pl:SQ:mod:FA:FA 6']],
  ['FA 12 AP', ['mod:FA:FA 12 AP', 'fam:FA', 'bombas']],
]
for (const [q, esperados] of casosBusqueda) {
  const hits = buscarEnArbol(q)
  const faltan = esperados.filter((id) => !hits.has(id))
  faltan.length ? fail(`"${q}" no muestra ${faltan.join(', ')}`) : ok(`"${q}" muestra ${esperados.length} nodos esperados (${hits.size} visibles)`)
}
const sinSubarbol = buscarEnArbol('Serie FA')
sinSubarbol.has('fam:SVM') ? fail('"Serie FA" muestra la familia SVM') : ok('"Serie FA" no muestra otras familias')

console.log(fallas ? `\n${fallas} fallas` : '\nTodo OK')
process.exit(fallas ? 1 : 0)
