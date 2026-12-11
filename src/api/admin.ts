import http from './http'
import type {
  UsuarioAdmin,
  UsuarioCreado,
  Cliente,
  ClienteDatos,
  Contacto,
  ContactoDatos,
  ClienteFinal,
  Parametria,
  AuditoriaEntry,
  Paginated,
  Rol,
  NomencladorAdmin,
  PosicionNomenclador,
  OpcionSistemaApi,
  EstadoPublicacion,
  PublicacionNomenclador,
  VistaPreviaNomenclador,
  ImportacionNomenclador,
  CodigoNomenclador,
  SubcodigoNomenclador,
  ListaSubNomenclador,
  ReglaNomenclador,
  CambioNomenclador,
} from '@/types'

// ── Usuarios ───────────────────────────────────────────────
export function apiListarUsuarios() {
  return http.get<UsuarioAdmin[]>('/admin/usuarios')
}

export function apiCrearUsuario(payload: { nombre: string; email: string; roles: Rol[] }) {
  return http.post<UsuarioCreado>('/admin/usuarios', payload)
}

export function apiCambiarEstadoUsuario(id: number, activo: boolean) {
  return http.post(`/admin/usuarios/${id}/${activo ? 'habilitar' : 'deshabilitar'}`)
}

export function apiCambiarRoles(id: number, roles: Rol[]) {
  return http.put<UsuarioAdmin>(`/admin/usuarios/${id}/roles`, { roles })
}

export function apiCambiarPasswordAdmin(id: number, nuevaPassword: string) {
  return http.put(`/admin/usuarios/${id}/password`, { nuevaPassword })
}

// ── Clientes ───────────────────────────────────────────────
export function apiListarClientes() {
  return http.get<Cliente[]>('/admin/clientes')
}

export function apiCrearCliente(payload: ClienteDatos) {
  return http.post<Cliente>('/admin/clientes', payload)
}

export function apiActualizarCliente(id: number, payload: ClienteDatos) {
  return http.put<Cliente>(`/admin/clientes/${id}`, payload)
}

export function apiDeshabilitarCliente(id: number) {
  return http.post(`/admin/clientes/${id}/deshabilitar`)
}

export function apiListarContactos(clienteId: number) {
  return http.get<Contacto[]>(`/admin/clientes/${clienteId}/contactos`)
}

export function apiCrearContacto(clienteId: number, payload: ContactoDatos) {
  return http.post<Contacto>(`/admin/clientes/${clienteId}/contactos`, payload)
}

export function apiActualizarContacto(clienteId: number, contactoId: number, payload: ContactoDatos) {
  return http.put<Contacto>(`/admin/clientes/${clienteId}/contactos/${contactoId}`, payload)
}

export function apiEliminarContacto(clienteId: number, contactoId: number) {
  return http.delete(`/admin/clientes/${clienteId}/contactos/${contactoId}`)
}

export function apiListarClientesFinales() {
  return http.get<ClienteFinal[]>('/admin/clientes-finales')
}

export function apiCrearClienteFinal(payload: { razonSocial: string }) {
  return http.post<ClienteFinal>('/admin/clientes-finales', payload)
}

export function apiActualizarClienteFinal(id: number, payload: { razonSocial: string }) {
  return http.put<ClienteFinal>(`/admin/clientes-finales/${id}`, payload)
}

export function apiEliminarClienteFinal(id: number) {
  return http.delete(`/admin/clientes-finales/${id}`)
}

// ── Parámetros ─────────────────────────────────────────────
export function apiListarParametrias() {
  return http.get<Parametria[]>('/admin/parametrias')
}

export function apiActualizarParametria(id: number, valor: string) {
  return http.put<Parametria>(`/admin/parametrias/${id}`, { valor })
}

// ── Auditoría ──────────────────────────────────────────────
export function apiGetAuditoria(params?: { page?: number; usuarioId?: number; desde?: string; hasta?: string }) {
  return http.get<Paginated<AuditoriaEntry>>('/admin/auditoria', { params })
}

// ── Catálogo admin ─────────────────────────────────────────
export function apiGetCatalogoAdmin() {
  return http.get('/admin/catalogo')
}

export function apiGetCatalogoArbol() {
  return http.get('/catalogo/arbol')
}

export function apiGetPlantillas() {
  return http.get('/catalogo/plantillas')
}

export function apiGetFamilias() {
  return http.get('/catalogo/familias')
}

export function apiCrearTipo(payload: Record<string, unknown>) {
  return http.post('/admin/catalogo/tipos', payload)
}

export function apiActualizarTipo(id: number, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/tipos/${id}`, payload)
}

export function apiEliminarTipo(id: number) {
  return http.delete(`/admin/catalogo/tipos/${id}`)
}

export function apiCrearPlantilla(payload: Record<string, unknown>) {
  return http.post('/admin/catalogo/plantillas', payload)
}

export function apiActualizarPlantilla(id: string, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/plantillas/${id}`, payload)
}

export function apiEliminarPlantilla(id: string) {
  return http.delete(`/admin/catalogo/plantillas/${id}`)
}

export function apiPatchParrafosPlantilla(id: string, parrafos: string[]) {
  return http.put(`/admin/catalogo/plantillas/${id}/parrafos`, parrafos)
}

export function apiAgregarEjeAPlantilla(plantillaId: string, ejeId: string) {
  return http.post(`/admin/catalogo/plantillas/${plantillaId}/ejes`, { ejeId })
}

export function apiQuitarEjeAPlantilla(plantillaId: string, ejeId: string) {
  return http.delete(`/admin/catalogo/plantillas/${plantillaId}/ejes/${ejeId}`)
}

export function apiAgregarBloqueAPlantilla(plantillaId: string, bloqueId: string) {
  return http.post(`/admin/catalogo/plantillas/${plantillaId}/bloques`, { bloqueId })
}

export function apiQuitarBloqueAPlantilla(plantillaId: string, bloqueId: string) {
  return http.delete(`/admin/catalogo/plantillas/${plantillaId}/bloques/${bloqueId}`)
}

export function apiCrearNodo(payload: Record<string, unknown>) {
  return http.post('/admin/catalogo/nodos', payload)
}

export function apiActualizarNodo(id: string, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/nodos/${id}`, payload)
}

export function apiEliminarNodo(id: string) {
  return http.delete(`/admin/catalogo/nodos/${id}`)
}

export function apiAgregarFamiliaAPlantilla(plantillaId: string, nodoId: string) {
  return http.post(`/admin/catalogo/plantillas/${plantillaId}/familias/${nodoId}`)
}

export function apiQuitarFamiliaAPlantilla(plantillaId: string, nodoId: string) {
  return http.delete(`/admin/catalogo/plantillas/${plantillaId}/familias/${nodoId}`)
}

// ── Bloques admin ──────────────────────────────────────────
export function apiGetBloques() {
  return http.get('/catalogo/bloques')
}

export function apiCrearBloque(payload: Record<string, unknown>) {
  return http.post('/admin/catalogo/bloques', payload)
}

export function apiActualizarBloque(id: string, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/bloques/${id}`, payload)
}

interface VarianteGuardada {
  id: number
  condicion?: Record<string, unknown> | null
  omitir?: boolean
  flagAConfirmar?: boolean
  flagNotaImportante?: boolean
  flagDesvio?: boolean
  orden?: number
}

interface BloqueGuardado {
  id: string
  tipoBloque?: string | null
  especial?: string | null
  ordenSugerido?: number | null
  variantes?: VarianteGuardada[]
}

/** La variante sin condición es el texto que sale cuando ninguna otra aplica. */
export function varianteBase<V extends { condicion?: Record<string, unknown> | null }>(variantes: V[] = []): V | null {
  return variantes.find((v) => !v.condicion || !Object.keys(v.condicion).length) ?? variantes[0] ?? null
}

/**
 * Guarda el título de un bloque y su texto base. El servidor recibe condición, párrafos y viñetas
 * como JSON en texto, y pisa con vacío lo que no viaja: por eso se reenvía la variante completa.
 */
export async function apiGuardarTextoBloque(
  bloque: BloqueGuardado,
  texto: { titulo: string; tipoBloque?: string; parrafos: string[]; bullets: Array<{ n: number; t: string; flags?: string[] }> },
) {
  await apiActualizarBloque(bloque.id, {
    id: bloque.id,
    titulo: texto.titulo,
    tipoBloque: texto.tipoBloque ?? bloque.tipoBloque ?? null,
    especial: bloque.especial ?? null,
    ordenSugerido: bloque.ordenSugerido ?? null,
  })
  const base = varianteBase(bloque.variantes)
  const contenido = { parrafos: JSON.stringify(texto.parrafos), bullets: JSON.stringify(texto.bullets) }
  if (base) {
    await apiActualizarVariante(bloque.id, base.id, {
      ...contenido,
      condicion: JSON.stringify(base.condicion ?? {}),
      omitir: base.omitir ?? false,
      flagAConfirmar: base.flagAConfirmar ?? false,
      flagNotaImportante: base.flagNotaImportante ?? false,
      flagDesvio: base.flagDesvio ?? false,
      orden: base.orden ?? 0,
    })
  } else if (texto.parrafos.length || texto.bullets.length) {
    await apiCrearVariante(bloque.id, { ...contenido, condicion: '{}' })
  }
}

export function apiActualizarVariante(bloqueId: string, varianteId: number, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/bloques/${bloqueId}/variantes/${varianteId}`, payload)
}

export function apiCrearVariante(bloqueId: string, payload: Record<string, unknown>) {
  return http.post(`/admin/catalogo/bloques/${bloqueId}/variantes`, payload)
}

/** Placeholders de esos textos que ningún dato del catálogo completa y saldrían impresos tal cual. */
export function apiPlaceholdersDesconocidos(textos: string[]) {
  return http.post<string[]>('/admin/catalogo/placeholders/desconocidos', textos)
}

export function apiEliminarBloque(id: string) {
  return http.delete(`/admin/catalogo/bloques/${id}`)
}

// ── Notas de biblioteca ────────────────────────────────────
export function apiListarNotasBiblioteca() {
  return http.get<Array<{ id: number; texto: string; tipo: string }>>('/admin/notas-biblioteca')
}

// ── Ejes admin ─────────────────────────────────────────────
export function apiGetEjes() {
  return http.get('/catalogo/ejes')
}

export function apiCrearEje(payload: Record<string, unknown>) {
  return http.post('/admin/catalogo/ejes', payload)
}

export function apiActualizarEje(id: string, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/ejes/${id}`, payload)
}

export function apiEliminarEje(id: string) {
  return http.delete(`/admin/catalogo/ejes/${id}`)
}

// ── Tabla de desempeño ─────────────────────────────────────────────────────
export function apiCrearFilaDesempeno(nodoId: string, payload: Record<string, unknown>) {
  return http.post(`/admin/catalogo/nodos/${nodoId}/desempeno`, payload)
}

export function apiActualizarFilaDesempeno(nodoId: string, filaId: number, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/nodos/${nodoId}/desempeno/${filaId}`, payload)
}

export function apiEliminarFilaDesempeno(nodoId: string, filaId: number) {
  return http.delete(`/admin/catalogo/nodos/${nodoId}/desempeno/${filaId}`)
}

export function apiCrearValorEje(ejeId: string, payload: Record<string, unknown>) {
  return http.post(`/admin/catalogo/ejes/${ejeId}/valores`, payload)
}

export function apiActualizarValorEje(ejeId: string, valorId: string, payload: Record<string, unknown>) {
  return http.put(`/admin/catalogo/ejes/${ejeId}/valores/${encodeURIComponent(valorId)}`, payload)
}

export function apiEliminarValorEje(ejeId: string, valorId: string) {
  return http.delete(`/admin/catalogo/ejes/${ejeId}/valores/${encodeURIComponent(valorId)}`)
}

export function apiPatchOpcionSistema(id: string, payload: { etiqueta: string; textoPdf: string | null; valorNumerico: number | null }) {
  return http.put(`/admin/nomenclador/codigos/${id}`, {
    descripcionCorta: payload.etiqueta,
    descripcionComercial: payload.textoPdf,
    valorNumerico: payload.valorNumerico,
    activo: true,
  })
}

export function apiCrearOpcionSistema(payload: { id: string; padreId: string; posicion: number; nivel: number; codigo: string; etiqueta: string; textoPdf: string | null; valorNumerico: number | null; orden: number; activo: boolean }) {
  return http.post(`/admin/nomenclador/posiciones/${payload.padreId}/codigos`, {
    codigo: payload.codigo,
    descripcionCorta: payload.etiqueta,
    descripcionComercial: payload.textoPdf,
    valorNumerico: payload.valorNumerico,
    activo: payload.activo,
  })
}

export function apiEliminarOpcionSistema(id: string) {
  return http.put(`/admin/nomenclador/codigos/${id}`, { activo: false })
}

// ── Nomenclador ────────────────────────────────────────────
export interface CodigoPayload {
  codigo?: string
  descripcionCorta: string
  descripcionComercial: string | null
  valorNumerico: number | null
  listaSubId?: number | null
  activo: boolean
}

export type ReglaPayload = Omit<ReglaNomenclador, 'id'>

const NOM = '/admin/nomenclador'

export function apiGetNomenclador() {
  return http.get<NomencladorAdmin>(NOM)
}

export function apiActualizarPosicion(id: string, payload: { etiqueta: string; seleccion: string; activo: boolean; obligatorio?: boolean }) {
  return http.put(`${NOM}/posiciones/${id}`, payload)
}

export function apiCrearCodigo(posicionId: string, payload: CodigoPayload) {
  return http.post<CodigoNomenclador>(`${NOM}/posiciones/${posicionId}/codigos`, payload)
}

export function apiActualizarCodigo(id: string, payload: CodigoPayload) {
  return http.put<CodigoNomenclador>(`${NOM}/codigos/${encodeURIComponent(id)}`, payload)
}

export function apiReordenarCodigos(posicionId: string, ids: string[]) {
  return http.put(`${NOM}/posiciones/${posicionId}/codigos/orden`, ids)
}

export function apiCrearListaSub(nombre: string) {
  return http.post<ListaSubNomenclador>(`${NOM}/listas`, { nombre })
}

export function apiRenombrarListaSub(id: number, nombre: string) {
  return http.put(`${NOM}/listas/${id}`, { nombre })
}

export function apiCrearSubcodigo(listaId: number, payload: CodigoPayload) {
  return http.post<SubcodigoNomenclador>(`${NOM}/listas/${listaId}/subcodigos`, payload)
}

export function apiActualizarSubcodigo(id: number, payload: CodigoPayload) {
  return http.put<SubcodigoNomenclador>(`${NOM}/subcodigos/${id}`, payload)
}

export function apiReordenarSubcodigos(listaId: number, ids: number[]) {
  return http.put(`${NOM}/listas/${listaId}/subcodigos/orden`, ids)
}

export function apiCrearRegla(payload: ReglaPayload) {
  return http.post<ReglaNomenclador>(`${NOM}/reglas`, payload)
}

export function apiEliminarRegla(id: number) {
  return http.delete(`${NOM}/reglas/${id}`)
}

export function apiHistorialNomenclador(page = 0) {
  return http.get<Paginated<CambioNomenclador>>(`${NOM}/historial`, { params: { page, size: 30 } })
}

export function apiCrearPosicion(payload: { etiqueta: string; seleccion: string; activo: boolean }) {
  return http.post<PosicionNomenclador>(`${NOM}/posiciones`, payload)
}

export function apiEliminarCodigo(id: string) {
  return http.delete(`${NOM}/codigos/${encodeURIComponent(id)}`)
}

export function apiEliminarSubcodigo(id: number) {
  return http.delete(`${NOM}/subcodigos/${id}`)
}

export function apiArbolBorrador() {
  return http.get<OpcionSistemaApi[]>(`${NOM}/arbol`)
}

export function apiVistaPreviaNomenclador(opciones: Record<string, string>) {
  return http.post<VistaPreviaNomenclador>(`${NOM}/vista-previa`, opciones)
}

export function apiEstadoPublicacion() {
  return http.get<EstadoPublicacion>(`${NOM}/publicacion`)
}

export function apiPublicaciones() {
  return http.get<PublicacionNomenclador[]>(`${NOM}/publicaciones`)
}

export function apiPublicarNomenclador(nota: string) {
  return http.post(`${NOM}/publicar`, { nota })
}

export function apiDescartarBorrador() {
  return http.post(`${NOM}/descartar`)
}

export function apiRestaurarPublicacion(id: number) {
  return http.post(`${NOM}/publicaciones/${id}/restaurar`)
}

export function apiExportarNomenclador() {
  return http.get<Blob>(`${NOM}/exportar`, { responseType: 'blob' })
}

export function apiImportarNomenclador(archivo: File) {
  const cuerpo = new FormData()
  cuerpo.append('archivo', archivo)
  return http.post<ImportacionNomenclador>(`${NOM}/importar`, cuerpo)
}

export function apiEliminarPosicion(id: string) {
  return http.delete(`${NOM}/posiciones/${id}`)
}

export function apiEliminarListaSub(id: number) {
  return http.delete(`${NOM}/listas/${id}`)
}
