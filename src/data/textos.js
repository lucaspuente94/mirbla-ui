// La introducción no se elige: la resuelve el sistema según el tipo de propuesta
// y si hay proyecto cargado.
export const TEXTOS_INTRO = {
  estandar: 'Atento a lo solicitado, tenemos el agrado de dirigirnos a Uds. con el motivo de cotizarles nuestra mejor propuesta técnico-comercial por los siguientes componentes.',
  proyecto: 'Atento a lo solicitado, tenemos el agrado de dirigirnos a Uds. con el motivo de cotizarles, según las siguientes condiciones de operación, los equipos para el proyecto {proyecto}.',
  budget: 'Por la presente nos dirigimos a Uds. con el fin de realizar la propuesta BUDGET de los equipos detallados a continuación, diseñados especialmente para la aplicación indicada.',
}

// Texto puente entre condiciones e ítems. Se genera desde la estructura de la
// oferta: cantidad de ítems, alternativas, opcionales y lista de equipos.
export const TEXTOS_ESTRUCTURA = {
  variosItems: 'La presente oferta se estructura en {n} ítems, cada uno con su descripción específica{equipos}.',
  conEquipos: ' y la lista de equipos que cubre',
  seleccionBomba: 'Para cada equipo se seleccionó la bomba en función del caudal máximo requerido, informando el caudal mínimo alcanzable, y se verificó que su presión máxima de operación supere la presión de apertura de la PSV.',
  alternativas: 'El ítem {n} se presenta en {k} alternativas excluyentes ({letras}).',
  opcionales: 'Para el ítem {n} se ofrecen {k} opcionales: {lista}.',
}

export const NOTAS_BIBLIOTECA = [
  { id: 'n-diseno', texto: 'El sistema de dosificación propuesto es diseño e ingeniería de MIRBLA S.A.' },
  { id: 'n-databook', texto: 'Se considera un DATA BOOK estándar MIRBLA por cada modelo de sistema de dosificación. Cualquier desvío a este documento deberá ser cotizado aparte. Se entregará un manual impreso por modelo de equipo y una copia electrónica por cada equipo entregado.' },
  { id: 'n-pruebas', texto: 'Se realizarán pruebas hidráulicas y de funcionalidad.' },
  { id: 'n-hormigon', texto: 'Queda a cargo del cliente la base de hormigón para instalación del sistema dosificador.' },
  { id: 'n-canieria', texto: 'Queda a cargo del cliente la provisión y tendido de la cañería desde el sistema dosificador hasta el punto de inyección.' },
  { id: 'n-paro', texto: 'El cliente debe entregar un contacto de paro o bloqueo de proceso.', flag: 'importante' },
  { id: 'n-motores', texto: 'Se consideran para todos los skids motores que cumplan IE3 y Exd. No se tienen en cuenta PT100 en rodamientos y bobinados ni calentadores, ya que por la aplicación no son requeridos.', tipo: 'desvio' },
  { id: 'n-dilucion', texto: 'Las bombas fueron seleccionadas para cumplir con el caudal máximo informado. En los casos en que no alcanzan el caudal mínimo requerido, se recomienda diluir el producto químico y realizar la inyección proporcional correspondiente.', tipo: 'desvio' },
  { id: 'n-boquilla', texto: 'Para los equipos que trabajan con caudales bajos, recomendamos la utilización de una boquilla de dosificación progresiva para evitar el pulso sobre el fluido y mantener una dosificación continua y estable.' },
  { id: 'n-repuestos', texto: 'No se requieren repuestos ni herramientas especiales para la puesta en marcha.' },
  { id: 'n-api675', texto: 'Se cotizan todas las bombas respetando la especificación del cliente que solicita que las bombas dosificadoras cumplan con la norma API 675.', tipo: 'desvio' },
  { id: 'n-memoria', texto: 'No se considera memoria de cálculo para el skid, solo ensayos de tintas penetrantes en los cáncamos de izaje.', tipo: 'desvio' },
  { id: 'n-ensayos-motor', texto: 'No se consideran ensayos de motores.', tipo: 'desvio' },
]

export const GARANTIA_ESTANDAR = 'Durante 12 meses a partir de la puesta en marcha o 18 meses desde la fecha de entrega, lo que ocurra primero. Opera por mal funcionamiento o vicios ocultos de los elementos que conforman el sistema de inyección; no incluye componentes eléctricos tales como fusibles, relés, bobinas, etc.'

export const COMERCIAL_DEFAULT = {
  incluir: false,
  moneda: 'USD',
  ivaPct: 10.5,
  formaPago: '30 días',
  plazoEntrega: '90 días (dependiendo de carga fabril)',
  lugarEntrega: 'Nuestra planta',
  validezDias: 25,
}

export const COMERCIAL_TEXTOS = {
  tituloCondicion: 'CONDICIÓN GENERAL DE CONTRATACIÓN',
  sufijoBudget: ' - BUDGETARIA',
  precios: 'Precios de venta unitarios estimados en {moneda}.',
  iva: 'Al precio cotizado se le deberá adicionar la alícuota correspondiente al IVA ({ivaPct} %).',
  ordenCompra: 'En caso de adjudicación se ruega colocar la leyenda "SISTEMA ..." (según corresponda para cada ítem) en la descripción del bien adquirido. Por favor indicar referencia de oferta en la orden de compra. Respetar moneda indicada.',
  notaPago: 'Para dar curso a su pedido en el caso de adjudicación necesitamos que por escrito acepte nuestras condiciones de pago. En el caso de no tener comentarios dentro de las 48 hs de haber enviado la OC se dará curso a la misma considerando que las condiciones mencionadas son aceptadas por el emisor del pedido.',
  cambio: 'El pago deberá efectuarse en pesos, cancelando la cantidad de dólares antes mencionados al tipo de cambio del dólar libre vendedor del Banco de la Nación Argentina vigente al cierre del día anterior al de emisión del pago. Por la diferencia de cambio que se produzca entre el momento de la facturación y del pago se enviará, de ser necesaria, una nota de débito o crédito según corresponda. La nota de débito será pagada a los 7 días de presentada.',
  despedida: 'Sin otro particular, lo saludamos muy atentamente.',
  firma: 'Departamento Comercial - MIRBLA S.A.',
}

export const EMPRESA = {
  direccion: 'Parque Industrial Morón · Valentín Gómez 151 · (B1706FMA) Haedo · Bs. As. Argentina',
  telefono: '54 11 4629 0606/2669',
  email: 'info@mirbla-sa.com.ar',
  web: 'mirbla-sa.com.ar',
}
