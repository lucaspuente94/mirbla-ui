export const COTIZACIONES = [
  {
    id: 1,
    ref: 'POSCO14.0926',
    cliente: 'POSCO Argentina S.A.',
    contacto: 'Fidel Ángel León',
    proyecto: 'Reemplazo Sistema Polímero',
    fecha: '14/09/2026',
    estado: 'Generada',
    generadoPor: 'Juan Rodríguez',
    hora: '10:32',
  },
  {
    id: 2,
    ref: 'SACDE26rev2.0925',
    cliente: 'SACDE S.A.',
    contacto: 'Martín Torres',
    proyecto: '50 Skids de Dosificación',
    fecha: '19/11/2025',
    estado: 'Enviada',
    generadoPor: 'Juan Rodríguez',
    hora: '14:15',
  },
  {
    id: 3,
    ref: 'Trafigura17.0125',
    cliente: 'Trafigura Argentina',
    contacto: 'Carolina Méndez',
    proyecto: 'Reemplazo bombas ISMR',
    fecha: '17/01/2025',
    estado: 'Generada',
    generadoPor: 'Juan Rodríguez',
    hora: '09:48',
  },
  {
    id: 4,
    ref: 'YPF20.0525',
    cliente: 'YPF S.A.',
    contacto: 'Roberto Suárez',
    proyecto: 'Refinerías Paquetes Químicos',
    fecha: '21/05/2025',
    estado: 'Borrador',
    generadoPor: 'Juan Rodríguez',
    hora: '16:05',
  },
  {
    id: 5,
    ref: 'YPFDuctos19.0325',
    cliente: 'YPF Ductos',
    contacto: 'Sebastián Romero',
    proyecto: 'Agitador BIN1000 DRA',
    fecha: '19/03/2025',
    estado: 'Generada',
    generadoPor: 'Juan Rodríguez',
    hora: '11:20',
  },
]

export const CLIENTES_DATA = [
  { id: 'cl-1', empresa: 'POSCO Argentina S.A.',    contacto: 'Fidel Ángel León',    email: 'fleon@posco.com.ar',     telefono: '011 4320-7800', ciudad: 'Ensenada, Buenos Aires' },
  { id: 'cl-2', empresa: 'SACDE S.A.',              contacto: 'Martín Torres',       email: 'm.torres@sacde.com.ar',  telefono: '011 5273-2000', ciudad: 'CABA' },
  { id: 'cl-3', empresa: 'Trafigura Argentina',     contacto: 'Carolina Méndez',     email: 'c.mendez@trafigura.com', telefono: '011 4116-5000', ciudad: 'CABA' },
  { id: 'cl-4', empresa: 'YPF S.A.',                contacto: 'Roberto Suárez',      email: 'r.suarez@ypf.com',       telefono: '011 5441-2000', ciudad: 'La Plata, Buenos Aires' },
  { id: 'cl-5', empresa: 'YPF Ductos',              contacto: 'Sebastián Romero',    email: 's.romero@ypf.com',       telefono: '011 5441-2800', ciudad: 'Dock Sud, Buenos Aires' },
  { id: 'cl-6', empresa: 'Raízen S.A.',             contacto: 'Luciana Paz',         email: 'l.paz@raizen.com',       telefono: '011 4119-6000', ciudad: 'CABA' },
  { id: 'cl-7', empresa: 'Axion Energy Argentina',  contacto: 'Fernando Ríos',       email: 'f.rios@axionenergy.com', telefono: '011 4898-4000', ciudad: 'Dock Sud, Buenos Aires' },
]

// Alias simple para compatibilidad con wizard
export const CLIENTES = CLIENTES_DATA.map(c => c.empresa)

export const CATALOGO = [
  {
    id: 'cat-1',
    nombre: 'Sistema DPC - Tanque Inox 1000L',
    tipo: 'Sistema de preparación',
    descripcion: 'Sistema de preparación de polímeros con tanque de acero inoxidable 1000L, agitador de alta eficiencia y panel de control.',
    svgKey: 'dpc',
  },
  {
    id: 'cat-2',
    nombre: 'Sistema SPP - Solución Madre',
    tipo: 'Sistema automático',
    descripcion: 'Sistema automático de preparación de solución madre con control de concentración y dosificación proporcional.',
    svgKey: 'spp',
  },
  {
    id: 'cat-3',
    nombre: 'Bomba FA Serie - Émbolo Buzo',
    tipo: 'Bomba dosificadora',
    descripcion: 'Bomba dosificadora de émbolo buzo serie FA, caudal 0–120 L/h, presión máxima 10 bar, materiales AISI 316L.',
    svgKey: 'bomba-embolo',
  },
  {
    id: 'cat-4',
    nombre: 'Sistema SQS M3 TS6 - Baja Presión',
    tipo: 'Sistema dosificación',
    descripcion: 'Sistema de dosificación química de baja presión con manifold de 6 salidas y control por PLC Siemens.',
    svgKey: 'sqs',
  },
  {
    id: 'cat-5',
    nombre: 'Bomba BE5H - Diafragma Hidráulico API 675',
    tipo: 'Bomba dosificadora',
    descripcion: 'Bomba de diafragma hidráulico conforme API 675, caudal ajustable 0–500 L/h, presión hasta 40 bar.',
    svgKey: 'bomba-diafragma',
  },
  {
    id: 'cat-6',
    nombre: 'Agitador Doble Cono',
    tipo: 'Agitador',
    descripcion: 'Agitador de doble cono para tanques BIN de 1000 L, motor 1.5 kW, construcción en acero al carbono con recubrimiento epoxi.',
    svgKey: 'agitador',
  },
]

// Ítems pre-cargados por cotización base (para el wizard POC)
export const COTIZACION_ITEMS_PRESET = {
  // POSCO — Sistema de Preparación y Dosificación de Polímero
  1: {
    cliente: 'POSCO Argentina S.A.',
    contacto: 'Fidel Ángel León',
    proyecto: 'Sistema de Preparación y Dosificación de Polímero',
    ciudad: 'Haedo',
    items: [
      { id: 11, catalogId: 'cat-1', numero: 1, titulo: 'Sistema de Preparación y Dosificación TK Inoxidable Serie DPC', tipo: 'Sistema de preparación', descripcion: 'Sistema Mirbla modelo DPC con tanque de 1.000 litros de acero inoxidable AISI 304, dividido en dos compartimentos. Incluye tolva de recepción 60 kg, sistema dosificador con VDF, eductor, bomba de tornillo y PLC.' },
      { id: 12, catalogId: 'cat-1', numero: 2, titulo: 'Sistema de Preparación y Dosificación TK Polipropileno Serie DPC', tipo: 'Sistema de preparación', descripcion: 'Ídem ítem 1a con tanque construido en Polipropileno. Alternativa más económica con plena compatibilidad química y resistencia a ambientes corrosivos.' },
      { id: 13, catalogId: 'cat-2', numero: 3, titulo: 'Sistema Automático de Preparación de Polímero con Solución Madre Serie SPP', tipo: 'Sistema automático', descripcion: 'Sistema compacto basado en preparación de solución madre de alta concentración con etapa de maduración y post-dilución controlada. Capacidad hasta 3.000 L/h. Incluye módulo DOSATRON.' },
    ],
  },
  // SACDE — 50 Skids de Dosificación
  2: {
    cliente: 'SACDE S.A.',
    contacto: 'Martín Torres',
    proyecto: '50 Skids de Dosificación Química',
    ciudad: 'Haedo',
    items: [
      { id: 21, catalogId: 'cat-4', numero: 1, titulo: 'Sistema SQS M3 TS6 – Baja Presión', tipo: 'Sistema dosificación', descripcion: 'Sistema de dosificación química de baja presión con manifold de 6 salidas y control por PLC Siemens. Incluye válvulas de regulación, caudalímetros y tablero de control. Cantidad: 50 unidades.' },
      { id: 22, catalogId: 'cat-3', numero: 2, titulo: 'Bomba FA Serie – Émbolo Buzo', tipo: 'Bomba dosificadora', descripcion: 'Bomba dosificadora de émbolo buzo serie FA, caudal 0–120 L/h, presión máxima 10 bar, materiales AISI 316L. Una bomba por skid, 50 unidades totales.' },
    ],
  },
  // Trafigura — Reemplazo bombas ISMR
  3: {
    cliente: 'Trafigura Argentina',
    contacto: 'Carolina Méndez',
    proyecto: 'Reemplazo Bombas ISMR',
    ciudad: 'Haedo',
    items: [
      { id: 31, catalogId: 'cat-5', numero: 1, titulo: 'Bomba BE5H – Diafragma Hidráulico API 675', tipo: 'Bomba dosificadora', descripcion: 'Bomba de diafragma hidráulico conforme API 675, caudal ajustable 0–500 L/h, presión hasta 40 bar. Cabezal hidráulico con diafragma PTFE. Motor eléctrico 1 HP. Reemplaza bombas ISMR existentes.' },
    ],
  },
  // YPF — Refinerías Paquetes Químicos
  4: {
    cliente: 'YPF S.A.',
    contacto: 'Roberto Suárez',
    proyecto: 'Refinerías – Paquetes Químicos',
    ciudad: 'Haedo',
    items: [
      { id: 41, catalogId: 'cat-1', numero: 1, titulo: 'Sistema DPC – Tanque Inox 1000L', tipo: 'Sistema de preparación', descripcion: 'Sistema de preparación y dosificación DPC con tanque de 1.000 litros en acero inoxidable. Para manejo de inhibidores de corrosión en proceso de refinación.' },
      { id: 42, catalogId: 'cat-3', numero: 2, titulo: 'Bomba FA Serie – Émbolo Buzo', tipo: 'Bomba dosificadora', descripcion: 'Bomba dosificadora de émbolo buzo serie FA para dosificación precisa de aditivos químicos. Caudal 0–120 L/h, materiales compatibles con inhibidores de corrosión.' },
    ],
  },
  // YPF Ductos — Agitador BIN1000
  5: {
    cliente: 'YPF Ductos',
    contacto: 'Sebastián Romero',
    proyecto: 'Agitador BIN1000 DRA',
    ciudad: 'Haedo',
    items: [
      { id: 51, catalogId: 'cat-6', numero: 1, titulo: 'Agitador Doble Cono – BIN 1000L DRA', tipo: 'Agitador', descripcion: 'Agitador de doble cono para tanque BIN de 1.000 litros. Motor 1.5 kW, eje en acero inoxidable, impelentes de doble cono para manejo de DRA (Drag Reducing Agent). Construcción en acero al carbono con recubrimiento epoxi.' },
    ],
  },
}

export const TEXTOS_INTRO = {
  'estandar-1': `Mirbla S.A. tiene el agrado de presentar a ${'{cliente}'} nuestra oferta técnico-comercial para el suministro de los equipos detallados a continuación. Los equipos ofrecidos han sido especialmente seleccionados para satisfacer los requerimientos de proceso indicados, garantizando la máxima confiabilidad operativa y facilidad de mantenimiento.`,
  'estandar-2': `En respuesta a su consulta técnica, Mirbla S.A. presenta la siguiente propuesta para el suministro e instalación de sistemas de dosificación. Nuestros equipos cumplen con las normas internacionales aplicables y han sido probados en condiciones similares a las requeridas. El presente presupuesto incluye todos los componentes necesarios para la puesta en marcha del sistema.`,
  personalizado: '',
}

export const CONDICIONES_OPERACION_DEFAULT = [
  { id: 1, parametro: 'Producto a dosificar', valor: 'Polímero aniónico' },
  { id: 2, parametro: 'Concentración', valor: '0.1 – 0.5 %' },
  { id: 3, parametro: 'Caudal de dosificación', valor: '0 – 120 L/h' },
  { id: 4, parametro: 'Presión de línea', valor: '6 bar' },
  { id: 5, parametro: 'Temperatura de operación', valor: '20 – 40 °C' },
]

export const GARANTIA_DEFAULT = `Mirbla S.A. garantiza todos los equipos ofrecidos por un período de doce (12) meses desde la fecha de puesta en marcha, o dieciocho (18) meses desde la fecha de entrega, lo que ocurra primero, contra defectos de fabricación y materiales. Esta garantía no cubre el desgaste normal por uso ni daños causados por manipulación incorrecta o condiciones de operación distintas a las especificadas.`
