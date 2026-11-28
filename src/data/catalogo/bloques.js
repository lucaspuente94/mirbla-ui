import { reactive } from 'vue'

// Biblioteca única de bloques de descripción. Cada bloque tiene variantes elegidas por
// las opciones del ítem (`cuando`). La primera variante cuyo `cuando` matchea gana;
// una variante sin `cuando` es el default. `omitir: true` saca el bloque del documento.
// Los placeholders {nombre} se resuelven en domain/resolver.js.

const MOTOR_EXD = [
  { n: 1, t: 'Motor de la bomba que cumple con norma Exd apto Zona 2 GR IIA T3' },
  { n: 2, t: 'Línea W22Xdb, a prueba de explosión, Efficiency Level IE3' },
  { n: 2, t: 'Plan de pintura 212P (C5 y CX según ISO 12944), color final RAL 5010' },
  { n: 2, t: 'Carcaza IP65 y caja de borneras IP65' },
  { n: 2, t: 'Termistor 150 °C, desconexión por devanado' },
  { n: 2, t: 'Ventilador de aluminio, con sombrerete' },
  { n: 2, t: 'Placa adicional para arranque con convertidor de frecuencia' },
  { n: 2, t: 'Placa de bornera de 6 terminales, placa sentido de rotación' },
  { n: 2, t: 'Carga: par constante. Sello: retén sin resorte' },
  { n: 2, t: 'Certificación IECEx / ATEX' },
  { n: 2, t: 'Doble puesta a tierra: una exterior en la carcasa y una interior en la caja de conexiones' },
  { n: 2, t: 'Doble impregnación de poliéster. Brida FF (IEC) o D (NEMA)' },
  { n: 1, t: 'Los motores incluyen ensayo de rutina y ensayo de tipo, sin inspector' },
]

const SUCCION_COMUN = [
  { n: 2, t: 'La primera se encuentra instalada a la entrada del sistema para bloqueo y limpieza de filtro' },
  { n: 2, t: 'La segunda antes de la bureta; en caso de ruptura del vidrio se cierra la válvula y la dosificación no se interrumpe' },
  { n: 2, t: 'La tercera en la admisión de la bureta para seleccionar si se aspira desde la bureta o desde el tanque' },
  { n: 2, t: '{valvulasBombaTexto}' },
]

const BURETA = { n: 1, t: 'Bureta de calibración para verificar y/o controlar el volumen desplazado por embolada de la bomba, fabricada en vidrio PIREX con protección mecánica del vidrio en acero al carbono con revestimiento epoxi pintado según procedimiento interno PMI 010 STD. Escala graduada en cm³.' }

const BLOQUES_BASE = [
  {
    id: 'bomba',
    titulo: 'Bomba dosificadora',
    especial: 'familia',
  },
  {
    id: 'caracteristicas',
    titulo: 'Características técnicas',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Caudal máximo: {caudalMax}' },
          { n: 1, t: 'Caudal mínimo: {caudalMin}' },
          { n: 1, t: 'Presión máxima: {presionMax}' },
          { n: 1, t: 'Golpes por minuto: {golpes}' },
          { n: 1, t: 'Materiales del cabezal: {materialCabezal}' },
        ],
      },
    ],
  },
  {
    id: 'motor',
    titulo: 'Motor',
    variantes: [
      { cuando: { area: 'EXD' }, bullets: MOTOR_EXD },
      {
        bullets: [
          { n: 1, t: '{motorEstandar}' },
          { n: 1, t: 'Los motores incluyen ensayo de rutina y ensayo de tipo, sin inspector' },
        ],
      },
    ],
  },
  {
    id: 'lineaSuccion',
    titulo: 'Línea de succión, compuesta por:',
    variantes: [
      {
        cuando: { materialLinea: 'PP' },
        bullets: [
          { n: 1, t: '{cantidadValvulasSuccion} válvulas de bloqueo tipo esférica en material sintético (polipropileno)' },
          ...SUCCION_COMUN,
          { n: 1, t: 'Filtro tipo "Y" para evitar que sólidos del producto químico ingresen al sistema, construido en material sintético (PVC)' },
          { n: 1, t: 'Tubería de interconexión construida en material sintético Hidro 3 tricapa con accesorios soldados por termofusión' },
          BURETA,
          { n: 1, t: 'Presión de trabajo en la línea de succión: {presionSuccion}' },
        ],
      },
      {
        bullets: [
          { n: 1, t: '{cantidadValvulasSuccion} válvulas de bloqueo tipo esférica de cuerpo forjado y bolilla en acero inoxidable AISI 316 (marca INDAVE)' },
          ...SUCCION_COMUN,
          { n: 1, t: 'Filtro tipo "Y" para evitar que sólidos del producto químico ingresen al sistema, instalado al comienzo del sistema, cuerpo en acero inoxidable AISI 316 y elemento filtrante de malla de acero inoxidable' },
          { n: 1, t: 'Tubería de interconexión construida en acero inoxidable AISI 316 sin costura de 3/8", con accesorios de interconexión tipo cierre de doble virola del mismo material, según norma ASTM A 269 o A 213, dureza HRB 80 máx., desde el suministro hasta la bomba' },
          BURETA,
          { n: 1, t: 'Presión de trabajo en la línea de succión: {presionSuccion}' },
        ],
      },
    ],
  },
  {
    id: 'lineaImpulsion',
    titulo: 'Línea de impulsión, compuesta por:',
    variantes: [
      {
        cuando: { materialLinea: 'PP' },
        bullets: [
          { n: 1, t: 'Tubería de interconexión construida en material sintético Hidro 3 tricapa con accesorios soldados por termofusión' },
          { n: 1, t: '{cantidadValvulasImpulsion} válvulas de bloqueo tipo esférica en material sintético (polipropileno), la primera instalada a la salida del sistema' },
          { n: 1, t: 'Válvula de retención a la salida de químico del sistema, que asegura una correcta dosificación independizando las presiones o velocidades de flujo del proceso' },
          { n: 1, t: 'Válvula de alivio seteada según TAG, con Pset 10 % por encima de la presión máxima indicada en la línea', flags: ['confirmar'] },
          { n: 1, t: 'Manómetro' },
          { n: 1, t: 'Máxima presión de trabajo en la línea de impulsión: {presionImpulsion}' },
        ],
      },
      {
        bullets: [
          { n: 1, t: 'Tubería de interconexión construida en acero inoxidable AISI 316 sin costura, con accesorios de interconexión tipo cierre de doble virola del mismo material, según norma ASTM A 269 o A 213, dureza HRB 80 máx.' },
          { n: 1, t: '{cantidadValvulasImpulsion} válvula(s) de bloqueo tipo esférica de cuerpo forjado y bolilla en acero inoxidable AISI 316 (marca INDAVE), la primera instalada a la salida del sistema' },
          { n: 1, t: 'Válvula de retención a la salida de químico del sistema, que asegura una correcta dosificación independizando las presiones o velocidades de flujo del proceso' },
          { n: 1, t: 'Válvula de alivio seteada según TAG, con Pset 10 % por encima de la presión máxima indicada en la línea', flags: ['confirmar'] },
          { n: 1, t: 'Manómetro' },
          { n: 1, t: 'Máxima presión de trabajo en la línea de impulsión: {presionImpulsion}' },
        ],
      },
    ],
  },
  {
    id: 'caudalimetro',
    titulo: 'Medición de caudal',
    variantes: [
      { cuando: { caudalimetro: 'NINGUNO' }, omitir: true },
      {
        cuando: { caudalimetro: 'RUEDAS' },
        bullets: [
          { n: 1, t: 'Caudalímetro de ruedas ovaladas modelo LC con indicador local y salida de pulsos' },
        ],
      },
      {
        bullets: [
          { n: 1, t: 'Caudalímetro másico línea Elite CMF de Micromotion (Emerson)', flags: ['confirmar'] },
          { n: 1, t: 'Transmisor modelo 2700', flags: ['confirmar'] },
        ],
      },
    ],
  },
  {
    id: 'deposito',
    titulo: 'Depósito químico',
    variantes: [
      {
        cuando: { tanque: 'TQ2000' },
        bullets: [
          { n: 1, t: 'Depósito de producto de 2.000 L de capacidad, configuración cilíndrica horizontal con fondo y tapa toriesféricos' },
          { n: 1, t: 'Construido en acero inoxidable AISI 316, revestimiento exterior poliuretánico alifático color blanco, pintado según procedimiento interno PMI 010 STD' },
          { n: 1, t: 'Válvulas de bloqueo tipo esférica de cuerpo forjado y bolilla en acero inoxidable AISI 316 para purga y carga' },
          { n: 1, t: 'Conexión de carga de químico ¾" NPT H con válvula esférica' },
          { n: 1, t: 'Medición de nivel por transmisor de presión (marca ABB)' },
        ],
      },
      {
        bullets: [
          { n: 1, t: 'Tipo contenedor, montado sobre estructura de caño tubular, apto para presión atmosférica, construido en polietileno de alta densidad por rotomoldeo, capacidad de reserva de {litrosTanque} L. Válvulas de bloqueo en salida del químico, válvula de drenaje y malla metálica' },
          { n: 1, t: 'Medición de nivel por transmisor de presión (marca ABB)' },
          { n: 1, t: 'Venteo atmosférico rompe vacío' },
          { n: 1, t: 'Carga superior con tapa roscada con junta O-ring' },
          { n: 1, t: 'Conexión para indicador visual de nivel' },
          { n: 1, t: 'Peso del depósito: 80 kg. Dimensiones: 1.000 × 1.200 × 1.160 mm' },
        ],
      },
    ],
  },
  {
    id: 'batea',
    titulo: 'Batea de contención',
    variantes: [
      {
        parrafos: [
          'Recipiente rectangular con base plana, elaborado en polietileno, con capacidad del 120 % del volumen del tanque más cañerías ({litrosBatea} L). Cubre toda la superficie del recinto de la bomba y el tanque, permitiendo contener la totalidad del químico del depósito ante un eventual derrame. Cuenta con malla anti-pájaros metálica y purga mediante tapón Ø ½".',
        ],
      },
    ],
  },
  {
    id: 'skid',
    titulo: 'Skid (tanque, bomba, batea)',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Construido en caño estructural revestido según esquema de pintura del pliego del cliente' },
          { n: 1, t: 'Cáncamos de izaje' },
          { n: 1, t: 'Escalera en la parte posterior al cuadro de bomba para recarga del tanque' },
        ],
      },
    ],
  },
  {
    id: 'tableroPotencia',
    titulo: 'Tablero de potencia',
    variantes: [
      {
        cuando: { area: 'EXD', tablero: 'VDF' },
        parrafos: ['El cliente deberá proveer alimentación trifásica 380 V 50 Hz + neutro. Caja Exd de aluminio fundido apta intemperie, con tapa abisagrada y O-ring en la brida de cierre, conteniendo:'],
        bullets: [
          { n: 1, t: '{cantidadBombas} variador(es) de frecuencia para comando proporcional según señal de proceso' },
          { n: 1, t: 'Interruptor diferencial tetrapolar 25 A 30 mA' },
          { n: 1, t: 'Guardamotor por bomba y llave termomagnética tetrapolar de corte general' },
          { n: 1, t: 'Borneras de paso y tierra con sujeción a tornillo para riel DIN' },
          { n: 1, t: 'En la tapa: luces testigo (marcha, detenida, falla), selectora ON-OFF y potenciómetro por bomba' },
        ],
      },
      {
        cuando: { area: 'EXD' },
        parrafos: ['El cliente deberá proveer alimentación trifásica 380 V 50 Hz + neutro. Caja Exd de aluminio fundido apta intemperie (marca DELGA), conteniendo:'],
        bullets: [
          { n: 1, t: 'Interruptor diferencial tetrapolar 25 A 30 mA' },
          { n: 1, t: 'Guardamotor 1–1,6 A' },
          { n: 1, t: 'Llave termomagnética tetrapolar 6 A' },
          { n: 1, t: 'Borneras de paso y tierra' },
          { n: 1, t: 'Fusibles y portafusibles tipo tabaquera de 6 A' },
          { n: 1, t: 'En la tapa: botonera ON-OFF para la bomba' },
        ],
      },
      {
        cuando: { tablero: 'VDF' },
        parrafos: ['Caja estanca donde se alojan los siguientes comandos:'],
        bullets: [
          { n: 1, t: '{cantidadBombas} variador(es) de frecuencia' },
          { n: 1, t: 'Interruptor termomagnético 4P 16 A y disyuntor diferencial 4P 25 A 30 mA' },
          { n: 1, t: 'Guardamotor regulable 1–1,6 A por bomba' },
          { n: 1, t: 'Fuente de alimentación regulada 24 V 1,25 A' },
          { n: 1, t: 'Borneras de paso y tierra con sujeción a tornillo para riel DIN' },
          { n: 1, t: 'Acometidas en la cara inferior en rosca NPT H' },
        ],
      },
      {
        parrafos: ['Caja estanca donde se alojan los siguientes comandos:'],
        bullets: [
          { n: 1, t: 'Interruptor termomagnético 4P 16 A' },
          { n: 1, t: 'Disyuntor diferencial 4P 25 A 30 mA' },
          { n: 1, t: 'Guardamotor regulable 1–1,6 A rotativo' },
          { n: 1, t: 'Fuente de alimentación regulada 24 V 1,25 A' },
          { n: 1, t: 'Relés para lógica de conmutación local-remoto' },
          { n: 1, t: 'Borneras de paso y tierra con sujeción a tornillo para riel DIN' },
          { n: 1, t: 'Acometidas en la cara inferior en rosca NPT H' },
        ],
      },
    ],
  },
  {
    id: 'tableroInstrumentacion',
    titulo: 'Tablero de instrumentación (Exe)',
    variantes: [
      { cuando: { caudalimetro: 'NINGUNO' }, omitir: true },
      {
        parrafos: ['Caja de acero inoxidable con tapa abisagrada, destinada a alojar un conversor de señales.'],
        bullets: [
          { n: 1, t: 'Entradas: señal de nivel del tanque y señal del caudalímetro' },
          { n: 1, t: 'Salida: comunicación digital mediante protocolo Modbus' },
        ],
      },
    ],
  },
  {
    id: 'dimensiones',
    titulo: 'Dimensiones y peso del sistema',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Ancho: {ancho} mm' },
          { n: 1, t: 'Profundidad: {profundidad} mm' },
          { n: 1, t: 'Altura: {alto} mm' },
          { n: 1, t: 'Peso: {peso} kg' },
        ],
      },
    ],
  },
  {
    id: 'conexiones',
    titulo: 'Conexiones del sistema',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Entrada de químico: boca de tanque' },
          { n: 1, t: 'Salida de químico: conexión NPT H' },
        ],
      },
    ],
  },

  // ── Sistemas de polímero (POSCO) ──
  {
    id: 'dpcComposicion',
    titulo: 'Sistema Mirbla modelo DPC compuesto por:',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Tolva de recepción de 60 kg con resistencia térmica para minimizar la humectación del polímero dentro de la tolva' },
          { n: 1, t: 'Plataforma de carga con escalera de cinco peldaños, construida en caño estructural y revestida con pintura epoxi según procedimiento interno Mirbla' },
          { n: 1, t: 'Sistema dosificador de polímero en acero inoxidable AISI 304, accionado mediante variador de frecuencia. Capacidad de 0,5 a 4,5 kg/h' },
          { n: 1, t: 'Eductor para incorporación gradual del polímero al agua y reducción del riesgo de formación de grumos' },
          { n: 1, t: 'Línea de suministro de agua: filtro tipo Y, válvula esclusa, caudalímetro tipo rotámetro, válvula reguladora de presión y cañería de interconexión en PVC' },
          { n: 1, t: 'Tanque de preparación y maduración de 1.000 L construido en {materialTanque.texto}, dividido en dos compartimientos: preparación/maduración y stock de solución preparada' },
          { n: 1, t: 'Sistema de control con PLC' },
          { n: 1, t: 'Sensor de nivel tipo radar con dos alarmas: bajo nivel y muy bajo nivel' },
        ],
      },
    ],
  },
  {
    id: 'dpcFuncionamiento',
    titulo: 'Funcionamiento',
    variantes: [
      {
        parrafos: [
          'La configuración del equipo será automática. Cuando el compartimiento de stock alcance el nivel mínimo, el sistema iniciará un nuevo ciclo de preparación en el compartimiento de preparación/maduración, incorporando agua y polímero en forma proporcional y simultánea. El tornillo dosificador de polvo y el agitador serán comandados por PLC mediante variador de frecuencia; la regulación del agua de preparación y de post-dilución será manual, con medición por rotámetros.',
          'La dosificación a proceso se realizará mediante bomba de tornillo de desplazamiento positivo, adecuada para soluciones viscosas y con sólidos en suspensión. Caudal nominal: 2.000 L/h, con capacidad de ajuste según requerimiento de operación.',
        ],
      },
    ],
  },
  {
    id: 'dpcMaterialPP',
    titulo: 'Material del tanque',
    variantes: [
      { cuando: { materialTanque: 'INOX' }, omitir: true },
      {
        parrafos: [
          'El tanque construido en polipropileno asegura plena compatibilidad química con el producto a almacenar, ofreciendo resistencia frente a ambientes corrosivos y estabilidad mecánica en servicio continuo. Representa una alternativa más económica respecto de la versión en acero inoxidable, manteniendo las prestaciones requeridas y reduciendo los costos de inversión sin comprometer la seguridad ni la confiabilidad del sistema.',
        ],
      },
    ],
  },
  {
    id: 'sppConcepto',
    titulo: 'Concepto de funcionamiento',
    variantes: [
      {
        parrafos: [
          'Como alternativa al sistema convencional de preparación directa, Mirbla propone un sistema compacto basado en la preparación de una solución madre de polímero de alta concentración, su etapa de maduración y una posterior post-dilución controlada antes de la dosificación al proceso.',
        ],
        tabla: [
          ['Capacidad de producción de solución diluida', 'Hasta 3.000 L/h'],
          ['Concentración final ajustable', '0,02 a 0,2 %'],
        ],
      },
    ],
  },
  {
    id: 'sppDosificador',
    titulo: 'Dosificador de polvo',
    variantes: [
      {
        bullets: [
          { n: 1, t: 'Tolva de 60 kg de capacidad, fabricada en polipropileno, con tapa abisagrada y resistencia térmica' },
          { n: 1, t: 'Sistema dosificador de polímero en acero inoxidable AISI 304, accionado mediante variador de frecuencia. Capacidad de 0,5 a 4,5 kg/h' },
          { n: 1, t: 'Módulo eductor VAC para contacto gradual entre agua y polímero' },
          { n: 1, t: 'Plataforma de carga con escalera de cinco peldaños' },
          { n: 1, t: 'Línea de suministro de agua: filtro tipo Y, válvula esclusa, caudalímetro tipo rotámetro, válvula reguladora de presión y cañería de interconexión en PVC' },
          { n: 1, t: 'Tanque de preparación de solución madre de 250 L en polietileno, dividido en dos compartimientos: preparación/maduración y stock. Tiempo de reposo de al menos 60 minutos' },
        ],
      },
    ],
  },
  {
    id: 'sppPostDilucion',
    titulo: 'Módulo de post-dilución y distribución a proceso',
    variantes: [
      {
        parrafos: [
          'La solución madre concentrada será tomada desde el compartimiento de stock por el módulo de post-dilución, que incorpora agua de manera controlada para entregar una solución final ajustable entre 0,02 y 0,2 %, con una capacidad de producción de hasta 3.000 L/h.',
        ],
        bullets: [
          { n: 1, t: 'Válvulas tipo esclusa de bronce para regular el caudal de entrada' },
          { n: 1, t: 'Válvula reguladora de presión para no superar la presión de trabajo de las bombas volumétricas' },
          { n: 1, t: 'Caudalímetro tipo rotámetro para corroborar el caudal de agua' },
          { n: 1, t: 'Válvula anti retorno para evitar el retroceso del producto hacia el cuadro de regulación' },
          { n: 1, t: 'Cañería de termofusión ¾" y válvulas de bloqueo para operación de las bombas volumétricas' },
          { n: 1, t: '1 bomba volumétrica DOSATRON' },
        ],
      },
    ],
  },
  {
    id: 'sppExperiencia',
    titulo: 'Experiencia Mirbla',
    variantes: [
      {
        parrafos: [
          'Este sistema utiliza el concepto de "solución madre" y post-dilución en línea, una práctica ampliamente aplicada en la industria del Oil & Gas. Nuestra experiencia confirma los excelentes resultados obtenidos en Refinería La Plata (YPF), Refinería Luján de Cuyo (YPF), Raízen y Axion Energy.',
        ],
      },
    ],
  },

  // ── Agitador y tableros (YPF Ductos) ──
  {
    id: 'agitadorComposicion',
    titulo: 'Compuesto por:',
    variantes: [
      {
        parrafos: ['Apto para depósitos tipo cúbicos de 1.000 L de capacidad (270 gal). Sistema de doble turbina para lograr un mejor mezclado de la emulsión del polímero.'],
        bullets: [
          { n: 1, t: 'Agitador doble cono, eje Ø 25 mm, largo 600 mm, AISI 316' },
          { n: 1, t: 'Motor 1,5 HP 3.000 rpm con reductor 1:10' },
          { n: 1, t: 'Soporte para instalación rápida a BIN1000' },
        ],
      },
    ],
  },
  {
    id: 'agitadorNota',
    titulo: 'Nota',
    variantes: [
      {
        parrafos: ['Para lograr una agitación completa, incluyendo los bordes del tanque, la tapa del BIN1000 por donde ingresa el doble cono debe ser de al menos Ø 300 mm.'],
        flags: ['importante'],
      },
    ],
  },
  {
    id: 'tableroVdfExd',
    titulo: 'Comando eléctrico con variador de frecuencia',
    variantes: [
      {
        parrafos: ['Caja Exd de aluminio fundido pintada, con tapa abisagrada y O-ring en la brida de cierre, incluyendo:'],
        bullets: [
          { n: 1, t: '1 variador de frecuencia' },
          { n: 1, t: 'Contactor y guardamotor de protección y corte general' },
          { n: 1, t: 'Relés 220 Vca e interruptor termomagnético de corte general' },
          { n: 1, t: 'Borneras de paso y tierra con sujeción a tornillo para riel DIN' },
          { n: 1, t: 'Cableado hasta el motor mediante cable armado y prensacables de bronce para cable armado' },
        ],
      },
    ],
  },
  {
    id: 'tableroOnOffExd',
    titulo: 'Comando eléctrico ON-OFF',
    variantes: [
      {
        parrafos: ['Tablero eléctrico Exd ON-OFF para comando del agitador, ofrecido como alternativa más económica.'],
      },
    ],
  },
  {
    id: 'alimentacionAlPie',
    titulo: 'Atención',
    variantes: [
      { parrafos: ['Es importante que la alimentación eléctrica esté al pie del tablero.'], flags: ['importante'] },
    ],
  },

  // ── Servicios y adicionales (SACDE) ──
  {
    id: 'startup',
    titulo: 'Alcance del servicio',
    variantes: [
      {
        parrafos: ['Se considera la visita de 1 (un) técnico de nuestra empresa para realizar las tareas de:'],
        bullets: [
          { n: 1, t: 'Supervisión de montaje y puesta en marcha del sistema de dosificación' },
          { n: 1, t: 'Entrenamiento teórico-práctico de la unidad' },
        ],
      },
    ],
  },
  {
    id: 'startupCondiciones',
    titulo: 'Condiciones',
    variantes: [
      {
        parrafos: [
          'El tiempo estimado para los trabajos indicados es de {dias} días. Para el cómputo del tiempo a facturar se considera un costo diario, en día hábil, en el horario de 8 a 17 h. Los costos de pasajes, alojamiento y estadía estarán a cargo del cliente. En caso de que el técnico deba permanecer durante el fin de semana se abonará un valor diario diferencial.',
        ],
      },
    ],
  },
  {
    id: 'kits',
    titulo: 'Kits de repuestos',
    variantes: [
      { parrafos: ['Para cada skid se contempla el kit de repuestos de la bomba para {anios} años de operación, según la bomba seleccionada en cada equipo.'] },
    ],
  },
  {
    id: 'aislacion',
    titulo: 'Aislación y tracing',
    variantes: [
      {
        parrafos: [
          'Sistema de aislamiento y trazado diseñado para la protección y conservación de los fluidos en las tuberías del skid de dosificación.',
        ],
        bullets: [
          { n: 1, t: 'Material de aislamiento: espuma elastomérica (elastómero soft, XPE o neopreno recubierto) de 25 mm de espesor' },
          { n: 1, t: 'Recubrimiento del aislante: chapa de aluminio de 0,6 mm contra daños mecánicos, corrosión y exposición atmosférica' },
        ],
      },
    ],
  },
  {
    id: 'aislacionNota',
    titulo: 'Nota',
    variantes: [
      { parrafos: ['Se cotiza como adicional ya que no se dispone de hoja de datos de los productos químicos para determinar la necesidad.'], flags: ['importante'] },
    ],
  },
  {
    id: 'deduccionCaudalimetro',
    titulo: 'Alternativa de caudalímetro',
    variantes: [
      {
        parrafos: [
          'En lugar de instalar un caudalímetro Micromotion línea Elite CMF con transmisor modelo 2700, se propone la incorporación de un caudalímetro de ruedas ovaladas modelo LC. Si bien esta alternativa no se encuentra dentro del vendor list del cliente final, la tecnología de ruedas ovaladas es utilizada actualmente en varias plantas similares, lo que respalda su confiabilidad y desempeño.',
          'La inclusión del caudalímetro de ruedas ovaladas en reemplazo del especificado generará una rebaja en el precio del ítem correspondiente.',
        ],
      },
    ],
  },
]

export function bloquePorId(id) {
  return BLOQUES.find((b) => b.id === id) ?? null
}

export const BLOQUES = reactive(JSON.parse(JSON.stringify(BLOQUES_BASE)))
