// ============================================================
// Tipos centrales del Cotizador Mirbla
// ============================================================

export type Rol = 'ADMIN' | 'TECNICO' | 'COMERCIAL' | 'GESTOR'

export interface Usuario {
  id: number
  nombre: string
  email: string
  roles: Rol[]
}

export interface AuthState {
  usuario: Usuario | null
  accessToken: string | null
  refreshToken: string | null
}

// ── Estados de cotización ───────────────────────────────────
export type EstadoCotizacion =
  | 'borrador_tecnico'
  | 'pendiente_precio'
  | 'en_proceso_comercial'
  | 'en_revision'
  | 'lista_para_generar'
  | 'generada'

export const ESTADO_LABELS: Record<EstadoCotizacion, string> = {
  borrador_tecnico: 'Borrador técnico',
  pendiente_precio: 'Pendiente de precio',
  en_proceso_comercial: 'En proceso comercial',
  en_revision: 'En revisión',
  lista_para_generar: 'Lista para generar',
  generada: 'Generada',
}

export const ESTADO_COLOR: Record<EstadoCotizacion, string> = {
  borrador_tecnico: 'gris',
  pendiente_precio: 'amarillo',
  en_proceso_comercial: 'azul',
  en_revision: 'naranja',
  lista_para_generar: 'verde-claro',
  generada: 'verde',
}

// ── Cotización ─────────────────────────────────────────────
export interface CotizacionResumen {
  id: number
  referenciaInterna: string
  prNumero: string | null
  revision: number
  fecha: string
  estado: EstadoCotizacion
  tipoPropuesta: string | null
  alcance: string | null
  cliente: { id: number; razonSocial: string } | null
  clienteFinal: { id: number; razonSocial: string } | null
  proyecto: string | null
  esEditable: boolean
  creadoPor: { id: number; nombre: string } | null
  itemsCount: number
  actualizadoAt: string
  motivoDevolucion: string | null
  /** Técnico que la tiene para corregir; null si quedó para que la tome cualquiera. */
  asignadoA: { id: number; nombre: string } | null
}

export interface ItemCotizacion {
  id: number
  numeroDisplay: string
  plantillaId: string
  titulo: string
  descripcionBreve?: string
  cantidad: number
  tag?: string
  detalle?: string
  opciones: Record<string, string>
  bloquesExcluidos: string[]
  detallesBloque: Record<string, string>
  bomba?: BombaRef | null
  relacion: { tipo: 'principal' | 'alternativa' | 'opcional' }
  precioUnitario?: number | null
  incluidoEnTotal?: boolean
}

export interface BombaRef {
  familiaId: string
  modeloId: string
  golpes: number
  cabezal: string
}

export interface NotaCotizacion {
  id: number
  texto: string
  tipo: 'aclaratoria' | 'desvio'
}

export interface EncabezadoCotizacion {
  referenciaInterna: string
  cliente: string
  clienteFinal?: string
  contacto?: string
  nombreProyecto?: string
  prNumero?: string
  revision?: string
  ciudad?: string
  fecha: string
  unidades?: { presion: string; caudal: string }
  tipoPropuesta?: 'firme' | 'budget'
}

export interface CotizacionDetalle {
  id: number
  referenciaInterna: string
  cliente: string
  clienteFinal?: string
  contacto?: string
  nombreProyecto?: string
  prNumero?: string
  revision?: string
  ciudad?: string
  fecha: string
  estado: EstadoCotizacion
  tipoPropuesta: 'firme' | 'budget'
  unidades: { presion: string; caudal: string }
  items: ItemCotizacion[]
  notas: NotaCotizacion[]
  garantiaIncluida: boolean
  condiciones: CondicionOperacion[]
  comercial?: CondicionesComerciales
  motivoDevolucion?: string
  creadoPor?: string
}

export interface CondicionOperacion {
  id?: number
  parametroId: string
  valor: string | number
  observacion?: string
}

// ── Comercial ──────────────────────────────────────────────
export type Moneda = 'USD' | 'ARS' | 'EUR'

export interface CondicionesComerciales {
  moneda: Moneda
  ivaPct: number
  formaPago: string
  plazoEntregaDias: number
  lugarEntrega: string
  validezDias: number
  condicionesGenerales?: string
  leyendaOC?: string
  notaComercial?: string
}

export interface PrecioItem {
  itemId: number
  precioUnitario: number | null
  incluidoEnTotal: boolean
  bonificacionPct: number | null
}

// ── Vista comercial (GET /comercial/cotizaciones/{id}) ─────
export interface CondicionesOferta {
  moneda: Moneda
  ivaPct: number
  formaPago: string | null
  plazoEntregaDias: number | null
  lugarEntrega: string | null
  validezDias: number | null
  condicionesGenerales: string | null
  leyendaOc: string | null
  notaComercial: string | null
  bonificacionGeneralPct: number | null
}

export interface ItemComercial extends PrecioItem {
  numeroDisplay: string | null
  titulo: string
  cantidad: number
  relacion: string
}

export interface OfertaComercial extends CondicionesOferta {
  cotizacionId: number
  estado: EstadoCotizacion
  items: ItemComercial[]
}

// ── Catálogo ───────────────────────────────────────────────
export interface NodoCatalogo {
  id: string
  tipo: 'tipo' | 'familia' | 'modelo' | 'plantilla'
  nombre: string
  hijos?: NodoCatalogo[]
  datos?: Record<string, unknown>
}

export interface TablaDesempenoApi {
  id?: number
  modeloId?: string
  golpesPorMinuto: number
  cabezalCodigo: string
  cabezalDescripcion?: string
  caudalMinLh: number
  caudalMaxLh: number
  presionMaxBar: number
}

export interface ModeloBombaApi {
  id: string
  familiaId?: string
  nombre?: string
  altaPresion?: boolean
  pesoKg?: number
  potenciaMotorKw?: number
  tablaDesempeno: TablaDesempenoApi[]
}

export interface FamiliaBombaApi {
  id: string
  nombre: string
  norma?: string
  svgKey?: string
  motorEstandar?: string
  parrafoEstandar?: string[]
  caracteristicasFijas?: string[]
  cabezales?: Record<string, string>
  modelos: ModeloBombaApi[]
}

export interface NodoNavegacion {
  id: string
  nombre: string
  color?: string
  descripcion?: string
  svgKey?: string
  hoja?: { plantillaId: string; bomba?: BombaRef }
  hijos?: NodoNavegacion[]
}

export interface NodoCatalogoApiDto {
  id: string
  nombre: string
  tipoItemId: number
  tipoNombre?: string
  tipoSlug?: string
  tipoHijoId?: number | null
  tipoHijoSlug?: string | null
  schemaNodo: Array<{ key: string; label: string; tipo: string }>
  padreId: string | null
  campos: Record<string, unknown>
  tablaDesempeno: TablaDesempenoApi[]
  hijos: NodoCatalogoApiDto[]
}

// ── Opciones del nomenclador (nuevo árbol) ─────────────────
export interface OpcionSistemaApi {
  id: string
  padreId: string | null
  posicion: number
  nivel: number
  nombreClave: string | null
  codigo: string
  etiqueta: string
  textoPdf: string | null
  valorNumerico: number | null
  orden: number
  seleccion: 'unica' | 'multiple' | null
  obligatorio: boolean
  hijos: OpcionSistemaApi[]
}

export interface ReglaNomenclador {
  id: number
  objetivo: string
  tipo: 'solo_si' | 'no_si'
  posicionId: string
  codigos: string[]
  nota: string | null
}

// ── Administración del nomenclador ─────────────────────────
export interface CodigoNomenclador {
  id: string
  codigo: string
  descripcionCorta: string
  descripcionComercial: string | null
  valorNumerico: number | null
  listaSubId: number | null
  orden: number
  activo: boolean
}

export interface SubcodigoNomenclador {
  id: number
  codigo: string
  descripcionCorta: string
  descripcionComercial: string | null
  valorNumerico: number | null
  orden: number
  activo: boolean
}

export interface PosicionNomenclador {
  id: string
  numero: number
  nombreClave: string
  etiqueta: string
  seleccion: 'unica' | 'multiple'
  activo: boolean
  obligatorio: boolean
  codigos: CodigoNomenclador[]
}

export interface ListaSubNomenclador {
  id: number
  nombre: string
  subcodigos: SubcodigoNomenclador[]
}

export interface NomencladorAdmin {
  posiciones: PosicionNomenclador[]
  listas: ListaSubNomenclador[]
  reglas: ReglaNomenclador[]
}

export interface PublicacionNomenclador {
  id: number
  fecha: string
  usuario: string
  nota: string | null
}

export interface EstadoPublicacion {
  pendiente: boolean
  ultima: PublicacionNomenclador
}

export interface VistaPreviaNomenclador {
  codigo: string
  secciones: { posicionId: string; titulo: string; parrafos: string[] }[]
}

export interface ImportacionNomenclador {
  creados: number
  actualizados: number
  sinCambios: number
}

export interface CambioNomenclador {
  id: number
  entidad: string
  entidadId: string
  accion: string
  antes: string | null
  despues: string | null
  usuario: string
  fecha: string
}

// ── PDF ───────────────────────────────────────────────────
// ── Cotización guardada (GET /cotizaciones/{id}) ───────────
export interface SeccionGuardada {
  id: number
  bloqueId: string
  titulo: string | null
  orden: number
  incluido: boolean
  /** JSON con { parrafos, bullets } */
  textoResuelto: string | null
  detallePuntual: string | null
  /** JSON con { confirmar, importante, desvio } */
  flags: string | null
  textoEditado: string | null
  esEditado: boolean
}

export interface ItemGuardado {
  id: number
  orden: number
  numeroDisplay: string | null
  relacion: string
  plantillaId: string
  titulo: string | null
  intro: string | null
  cantidad: number
  tag: string | null
  detallePuntual: string | null
  codigoConfiguracionGenerado: string | null
  bombaFamiliaId: string | null
  bombaModeloId: string | null
  bombaGolpes: number | null
  bombaCabezalCodigo: string | null
  opciones: Record<string, string>
  campos: Record<string, unknown>
  bloques: SeccionGuardada[]
  /** Lo que Comercial pidió corregir: null si no marcó el ítem, vacío si lo marcó sin nota. */
  correccionPedida: string | null
}

export interface CotizacionGuardada {
  id: number
  referenciaInterna: string
  revision: number
  prNumero: string | null
  fecha: string
  ciudad: string | null
  estado: EstadoCotizacion
  tipoPropuesta: string | null
  alcance: string | null
  cliente: { id: number; razonSocial: string } | null
  clienteFinal: { id: number; razonSocial: string } | null
  contacto: string | null
  proyecto: string | null
  unidadPresion: string
  unidadCaudal: string
  creadoPor: { id: number; nombre: string } | null
  asignadoA: { id: number; nombre: string } | null
  esEditable: boolean
  garantiaManual: boolean
  motivoDevolucion: string | null
  introGenerada: string
  textoPuenteGenerado: string
  garantiaIncluida: boolean
  condiciones: Array<{ parametroId: string; valor: unknown; observacion?: string; parametro: string; valorTexto: string }>
  items: ItemGuardado[]
  notas: Array<{ id: number; tipo: string | null; origen: string | null; notaBibliotecaId: number | null; texto: string; orden: number }>
}

export interface EventoHistorial {
  evento: 'creacion' | 'cambio_estado' | 'devolucion' | 'toma' | 'modificacion' | string
  estadoAnterior: EstadoCotizacion | null
  estadoNuevo: EstadoCotizacion | null
  usuario: string | null
  detalle: { motivo?: string; destino?: string; items?: string[]; comentario?: string }
  fecha: string
}

export interface PrecioSugerido {
  itemId: number
  precio: number
  moneda: string
  cliente: string | null
  fecha: string
  referencia: string | null
}

export interface FilaDashboard {
  id: number
  referencia: string | null
  cliente: string | null
  proyecto: string | null
  estado: EstadoCotizacion
  nota: string | null
  dias: number
}

export interface Dashboard {
  tecnico: {
    paraCorregir: FilaDashboard[]
    borradores: FilaDashboard[]
    enviadasMes: number
    devueltasMes: number
    horasArmado: number | null
  } | null
  comercial: {
    pendientes: FilaDashboard[]
    enProceso: number
    listas: number
    montoMes: Array<{ moneda: string; total: number; ofertas: number }>
    horasCiclo: number | null
    porVencer: FilaDashboard[]
  } | null
  general: {
    porEstado: Partial<Record<EstadoCotizacion, number>>
    horasTecnico: number | null
    horasComercial: number | null
    horasTotal: number | null
    productos: Array<{ nombre: string; cantidad: number }>
    clientes: Array<{ nombre: string; cantidad: number }>
    devoluciones: Array<{ tecnico: string; enviadas: number; devueltas: number }>
    motivos: Array<{ cotizacionId: number; referencia: string | null; motivo: string | null; fecha: string }>
  } | null
}

export interface CorreccionItem {
  itemId: number
  nota: string
}

export interface PdfResponse {
  url: string
  expiresAt: string
}

// ── Admin: Usuario ─────────────────────────────────────────
export interface UsuarioAdmin {
  id: number
  nombre: string
  email: string
  roles: Rol[]
  activo: boolean
}

export interface UsuarioCreado extends UsuarioAdmin {
  passwordGenerado: string
  passwordTemporal: boolean
  creadoAt: string
}

// ── Admin: Cliente ─────────────────────────────────────────
export interface Cliente {
  id: number
  razonSocial: string
  cuit?: string | null
  email?: string | null
  telefono?: string | null
  ciudad?: string | null
  direccion?: string | null
  provincia?: string | null
  pais?: string | null
  condicionIva?: CondicionIva | null
  sitioWeb?: string | null
  observaciones?: string | null
  activo: boolean
}

export type CondicionIva = 'responsable_inscripto' | 'monotributo' | 'exento' | 'consumidor_final' | 'exterior'

export type ClienteDatos = Omit<Cliente, 'id' | 'activo'>

export interface Contacto {
  id: number
  clienteId: number
  nombre: string
  email?: string | null
  telefono?: string | null
  cargo?: string | null
}

export type ContactoDatos = Omit<Contacto, 'id' | 'clienteId'>

export interface ClienteFinal {
  id: number
  razonSocial: string
  cuit?: string | null
  activo: boolean
}

// ── Admin: Parámetro ───────────────────────────────────────
export interface Parametria {
  id: number
  clave: string
  valor: string
  descripcion?: string
}

// ── Admin: Auditoría ───────────────────────────────────────
export interface AuditoriaEntry {
  id: number
  timestamp: string
  usuario: string
  accion: string
  cotizacionRef?: string
}

// ── Paginación ─────────────────────────────────────────────
export interface Paginated<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}
