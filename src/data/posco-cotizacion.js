// Contenido completo de la cotización POSCO - hardcodeado para POC
export const POSCO_COTIZACION = {
  meta: {
    ciudad: 'Haedo',
    fecha: '14 de Septiembre de 2026',
    cliente: 'POSCO',
    refInterna: 'POSCO14.092026 – OFERTA TECNICA',
    prNumero: '1432',
    contacto: 'Fidel Ángel León',
    proyecto: 'Sistema de Preparación y Dosificación de Polímero',
  },

  introParrafo: `Atento a lo solicitado, tenemos el agrado de dirigirnos a Uds. con el motivo de cotizarles nuestra mejor propuesta técnica-comercial por el siguiente componente.`,

  condicionesOperacion: [
    { parametro: 'Caudal de solución diluida', valor: '1.93 m³/h' },
    { parametro: 'Concentración Solución Diluida', valor: '0.025 % P/P' },
    { parametro: 'Caudal polvo en solución diluida', valor: '0.48 Kg/h (suministro manual a tolva mediante bolsas de 25 kg)' },
  ],

  items: [
    {
      id: 'item-1a',
      numero: '1a',
      titulo: 'SISTEMA DE PREPARACIÓN Y DOSIFICACIÓN TK INOXIDABLE SERIE DPC',
      descripcionIntro: 'Sistema Mirbla modelo DPC compuesto por:',
      svgKey: 'dpc',
      componentes: [
        {
          tipo: 'bullet',
          texto: 'Tolva de recepción de 60 kg con resistencia térmica para minimizar la humectación del polímero dentro de la tolva. Plataforma de carga con escalera de cinco peldaños para carga de la tolva, construida en caño estructural y revestida con pintura epoxi de acuerdo con procedimiento interno Mirbla.',
        },
        {
          tipo: 'bullet',
          texto: 'Sistema dosificador de polímero en acero inoxidable AISI 304, accionado mediante variador de frecuencia (VDF). Capacidad de 0.5 Kg/hs a 4,5 Kg/hs.',
        },
        {
          tipo: 'bullet',
          texto: 'Eductor para incorporación gradual del polímero al agua y reducción del riesgo de formación de grumos.',
        },
        {
          tipo: 'bullet',
          texto: 'Línea de suministro de agua: Filtro tipo Y — Válvula esclusa — Caudalímetro tipo rotámetro — Válvula reguladora de presión — Cañería de interconexión en PVC.',
        },
        {
          tipo: 'bullet',
          texto: 'Tanque de preparación y maduración — 1.000 litros Ac Inox. El sistema contará con un tanque de 1.000 litros de capacidad total, construido en acero inoxidable y dividido en dos compartimentos funcionales: Preparación/maduración y Stock de solución preparada.',
        },
        {
          tipo: 'bullet',
          texto: 'Sistema de control con PLC.',
        },
        {
          tipo: 'bullet',
          texto: 'Nivel tipo Radar con dos alarmas: bajo nivel y muy bajo nivel.',
        },
      ],
      descripcionCierre: 'La configuración del equipo será automática. Cuando el compartimiento de stock alcance el nivel mínimo, el sistema iniciará un nuevo ciclo de preparación en el compartimiento de preparación/maduración, incorporando agua y polímero en forma proporcional y simultánea. La dosificación a proceso se realizará mediante bomba de tornillo de desplazamiento positivo. Caudal nominal: 2.000 L/h, con capacidad de ajuste según requerimiento de operación.',
    },
    {
      id: 'item-1b',
      numero: '1b',
      titulo: 'SISTEMA DE PREPARACIÓN Y DOSIFICACIÓN TK POLIPROPILENO SERIE DPC',
      descripcionIntro: 'Ídem ítem 1.a, con la diferencia de que el tanque será construido en Polipropileno.',
      svgKey: null,
      componentes: [],
      descripcionCierre: 'Este material asegura plena compatibilidad química con el producto a almacenar, ofreciendo resistencia frente a ambientes corrosivos y estabilidad mecánica en servicio continuo. Representa una alternativa más económica respecto al ítem anterior en acero inoxidable, manteniendo las prestaciones requeridas y reduciendo los costos de inversión sin comprometer la seguridad ni la confiabilidad del sistema.',
    },
    {
      id: 'item-2',
      numero: '2',
      titulo: 'SISTEMA AUTOMÁTICO DE PREPARACIÓN DE POLÍMERO CON SOLUCIÓN MADRE Y POST-DILUCIÓN SERIE SPP',
      descripcionIntro: 'Como alternativa al sistema convencional de preparación directa, Mirbla propone un sistema compacto basado en la preparación de una solución madre de alta concentración, su etapa de maduración y una posterior post-dilución controlada antes de la dosificación al proceso.',
      svgKey: 'spp',
      tablaCaracteristicas: [
        { parametro: 'Capacidad de producción de solución diluida', valor: 'Hasta 3.000 L/h' },
        { parametro: 'Concentración final ajustable', valor: '0.02 a 0.2 %' },
      ],
      componentes: [
        {
          tipo: 'seccion',
          titulo: 'Dosificador de polvo',
          subitems: [
            'Tolva de 60 kg de capacidad, fabricada en Polipropileno, con tapa abisagrada. Resistencia térmica para minimizar la humectación del polímero.',
            'Sistema dosificador de polímero en acero inoxidable AISI 304, accionado mediante variador de frecuencia (VDF). Capacidad de 0.5 Kg/hs a 4,5 Kg/hs.',
            'Módulo Eductor VAC para que el contacto entre agua y polímero sea gradual y reducir la formación de grumos.',
            'Plataforma de carga con escalera de cinco peldaños.',
            'Línea de suministro de agua: Filtro tipo Y — Válvula esclusa — Caudalímetro tipo rotámetro — Válvula reguladora de presión — Cañería de interconexión en PVC.',
            'Tanque de preparación de solución madre — 250 litros, construido en polietileno dividido en dos compartimentos: preparación/maduración y stock.',
          ],
        },
        {
          tipo: 'seccion',
          titulo: 'Módulo Post-dilución y distribución a proceso',
          subitems: [
            'La solución madre concentrada será tomada desde el compartimiento de stock por el módulo de post-dilución, incorporando agua de manera controlada para entregar una solución final ajustable entre 0.02 y 0.2 %, con una capacidad de producción de hasta 3.000 L/h.',
            'Válvulas tipo esclusas de bronce para regular el caudal de entrada.',
            'Válvula reguladora de presión para no superar la presión de trabajo de las bombas volumétricas.',
            'Caudalímetro tipo rotámetro para corroborar el caudal de agua.',
            'Válvula tipo anti retorno para evitar el retroceso del producto hacia el cuadro de regulación.',
            '1 Bomba Volumétrica (DOSATRON).',
          ],
        },
      ],
      descripcionCierre: `Este sistema utiliza el concepto de "Solución Madre" y post-dilución en línea, una práctica ampliamente aplicada en la industria del Oil & Gas. Nuestra experiencia confirma los excelentes resultados obtenidos en: Refinería La Plata – YPF, Refinería Luján de Cuyo – YPF, Raízen, Axion Energy.`,
    },
  ],

  notasAclaratorias: [
    'El Sistema de Dosificación propuesto es diseño e ingeniería de MIRBLA S.A.',
    'Se considera un DATA BOOK estándar MIRBLA por cada modelo de Sistema de dosificación. SE ENTREGARÁ UN MANUAL IMPRESO POR MODELO DE EQUIPO Y UNA COPIA ELECTRÓNICA POR CADA EQUIPO ENTREGADO.',
    'Se realizarán pruebas Hidráulicas y de Funcionalidad.',
    'Queda a cargo del cliente la Base de hormigón para instalación del Sistema Dosificador.',
    'Queda a cargo del cliente la provisión y tendido de la cañería de acero inoxidable desde el Sistema Dosificador hasta el punto de inyección.',
  ],

  garantia: `Durante 12 meses a partir de la puesta en marcha ó 18 meses desde la fecha de entrega, lo que ocurra primero. Opera por mal funcionamiento o vicios ocultos de los elementos que conforman el sistema de inyección; no incluye componentes eléctricos tales como fusibles, relay, bobinas, etc.`,
}
