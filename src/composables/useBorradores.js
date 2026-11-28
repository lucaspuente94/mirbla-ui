import { reactive, readonly } from 'vue'

// Borradores del wizard guardados en memoria, por usuario. Desaparecen al recargar (POC).
const _borradores = reactive([])

function ahora() {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return { fecha: `${dd}/${mm}/${d.getFullYear()}`, hora: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
}

function guardar(form, usuario) {
  const snapshot = JSON.parse(JSON.stringify(form))
  const { fecha, hora } = ahora()
  const existente = _borradores.find((b) => b.id === form.borradorId)
  const datos = {
    ref: form.refInterna || 'Sin referencia',
    cliente: form.cliente || 'Sin cliente',
    contacto: form.contacto || '',
    proyecto: form.nombreProyecto || '',
    fecha,
    hora,
    estado: 'Borrador',
    generadoPor: usuario.nombre,
    form: snapshot,
  }
  if (existente) {
    Object.assign(existente, datos)
    return existente
  }
  const nuevo = { id: `b-${Date.now()}`, ...datos }
  nuevo.form.borradorId = nuevo.id
  _borradores.push(nuevo)
  return nuevo
}

function porId(id) {
  return _borradores.find((b) => b.id === id) ?? null
}

function quitar(id) {
  const i = _borradores.findIndex((b) => b.id === id)
  if (i !== -1) _borradores.splice(i, 1)
}

export function useBorradores() {
  return { borradores: readonly(_borradores), guardar, porId, quitar }
}
