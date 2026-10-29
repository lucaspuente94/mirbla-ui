// Thumbnails SVG de ingeniería para cada ítem del catálogo.
// Son diagramas técnicos esquemáticos del sistema — no fotos de producto.
// El cliente los reemplazará con sus planos/renders reales en producción.

export const CATALOGO_SVG = {

  dpc: `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Tolva -->
    <path d="M155 34 L168 14 H208 L221 34Z" fill="#E8EDF4" stroke="#2C3E50" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- Tanque principal -->
    <rect x="155" y="34" width="66" height="104" rx="3" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- Nivel líquido -->
    <rect x="156" y="80" width="64" height="57" fill="#BFDBFE" opacity="0.35" rx="0 0 2 2"/>
    <!-- Compartimento interno -->
    <line x1="188" y1="34" x2="188" y2="138" stroke="#9AA1B0" stroke-width="1.2" stroke-dasharray="4 2"/>
    <!-- Sensor nivel -->
    <line x1="229" y1="42" x2="229" y2="130" stroke="#C0392B" stroke-width="1" stroke-dasharray="2 3"/>
    <circle cx="229" cy="80" r="3" fill="#C0392B"/>
    <!-- Motor bomba -->
    <rect x="48" y="72" width="38" height="22" rx="2" fill="#E8EDF4" stroke="#2C3E50" stroke-width="1.5"/>
    <line x1="67" y1="94" x2="67" y2="98" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <!-- Bomba cuerpo -->
    <circle cx="67" cy="126" r="28" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <circle cx="67" cy="126" r="16" stroke="#C0392B" stroke-width="1.5" fill="none"/>
    <circle cx="67" cy="126" r="5" fill="#C0392B" opacity="0.3"/>
    <!-- Piping bomba → tanque -->
    <path d="M95 126 H138 V148 H155" stroke="#2C3E50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <!-- Salida tanque -->
    <path d="M188" y1="138" d="M188 138 V162" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <path d="M180 162 H196" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <!-- VFD box -->
    <rect x="8" y="18" width="46" height="38" rx="3" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.4"/>
    <rect x="14" y="27" width="34" height="20" rx="1" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <line x1="12" y1="24" x2="50" y2="24" stroke="#9AA1B0" stroke-width="1"/>
    <!-- Agua supply -->
    <path d="M8 126 H38" stroke="#9AA1B0" stroke-width="1.5" stroke-dasharray="4 3"/>
    <path d="M33 122 L38 126 L33 130" stroke="#9AA1B0" stroke-width="1.3" fill="none"/>
    <!-- PLC box -->
    <rect x="240" y="8" width="36" height="44" rx="2" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.3"/>
    <circle cx="248" cy="18" r="2.5" fill="#C0392B"/>
    <circle cx="248" cy="28" r="2.5" fill="#22C55E"/>
    <circle cx="248" cy="38" r="2.5" fill="#F59E0B"/>
    <line x1="255" y1="18" x2="272" y2="18" stroke="#9AA1B0" stroke-width="1"/>
    <line x1="255" y1="28" x2="272" y2="28" stroke="#9AA1B0" stroke-width="1"/>
    <line x1="255" y1="38" x2="272" y2="38" stroke="#9AA1B0" stroke-width="1"/>
    <!-- Label badge -->
    <rect x="8" y="162" width="42" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="29" y="172" font-family="monospace" font-size="8" fill="#C0392B" font-weight="700" text-anchor="middle">DPC</text>
  </svg>`,

  spp: `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Tolva -->
    <path d="M28 44 L38 26 H74 L84 44Z" fill="#E8EDF4" stroke="#2C3E50" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- Tanque madre (pequeño, izq) -->
    <rect x="28" y="44" width="56" height="80" rx="3" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <rect x="29" y="80" width="54" height="43" fill="#BFDBFE" opacity="0.35"/>
    <!-- Compartimento interno tanque madre -->
    <line x1="56" y1="44" x2="56" y2="124" stroke="#9AA1B0" stroke-width="1.2" stroke-dasharray="3 2"/>
    <!-- Conector tanque→módulo -->
    <path d="M84 110 H130" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <rect x="126" y="105" width="8" height="10" rx="1" fill="#E8EDF4" stroke="#2C3E50" stroke-width="1.3"/>
    <!-- Módulo post-dilución -->
    <rect x="134" y="80" width="70" height="64" rx="4" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <text x="169" y="100" font-family="monospace" font-size="7" fill="#6B7385" text-anchor="middle" dominant-baseline="middle">POST-DIL.</text>
    <line x1="134" y1="104" x2="204" y2="104" stroke="#9AA1B0" stroke-width="1" stroke-dasharray="3 2"/>
    <!-- DOSATRON -->
    <rect x="148" y="108" width="42" height="28" rx="3" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.5"/>
    <text x="169" y="125" font-family="monospace" font-size="7" fill="#C0392B" text-anchor="middle" font-weight="700">DOSATRON</text>
    <!-- Agua supply al módulo -->
    <path d="M204 108 H240 V86" stroke="#9AA1B0" stroke-width="1.5" stroke-dasharray="4 3" fill="none"/>
    <path d="M236 90 L240 86 L244 90" stroke="#9AA1B0" stroke-width="1.3" fill="none"/>
    <!-- Salida proceso -->
    <path d="M169 144 V162 H250 V170" stroke="#2C3E50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <!-- Caudalimetro -->
    <rect x="218" y="155" width="22" height="14" rx="2" fill="#E8EDF4" stroke="#9AA1B0" stroke-width="1.2"/>
    <line x1="229" y1="155" x2="229" y2="169" stroke="#9AA1B0" stroke-width="1"/>
    <!-- VFD motor -->
    <rect x="8" y="18" width="42" height="30" rx="2" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.3"/>
    <rect x="13" y="24" width="32" height="16" rx="1" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <!-- Label -->
    <rect x="8" y="162" width="40" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="28" y="172" font-family="monospace" font-size="8" fill="#C0392B" font-weight="700" text-anchor="middle">SPP</text>
  </svg>`,

  'bomba-embolo': `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Cuerpo principal bomba -->
    <rect x="80" y="56" width="120" height="80" rx="4" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- Cámara de bombeo -->
    <rect x="92" y="70" width="60" height="52" rx="2" fill="#E2E9F4" stroke="#9AA1B0" stroke-width="1.3"/>
    <!-- Émbolo/plunger -->
    <rect x="152" y="80" width="80" height="10" rx="5" fill="#E8EDF4" stroke="#2C3E50" stroke-width="1.6"/>
    <rect x="220" y="72" width="16" height="26" rx="2" fill="#D4DCE8" stroke="#2C3E50" stroke-width="1.4"/>
    <rect x="230" y="66" width="24" height="38" rx="3" fill="#C8D3E0" stroke="#2C3E50" stroke-width="1.5"/>
    <!-- Sello mecánico -->
    <rect x="148" y="66" width="10" height="38" rx="1" fill="#C0392B" opacity="0.25" stroke="#C0392B" stroke-width="1.2"/>
    <!-- Puerto succión (abajo-izq) -->
    <path d="M122 136 V158" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <path d="M110 158 H134" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <rect x="110" y="150" width="24" height="8" rx="2" fill="#E8EDF4" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Válvula succión -->
    <circle cx="122" cy="148" r="4" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.3"/>
    <!-- Puerto descarga (arriba-izq) -->
    <path d="M122 56 V34" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <path d="M110 34 H134" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <rect x="110" y="22" width="24" height="12" rx="2" fill="#E8EDF4" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Válvula descarga -->
    <circle cx="122" cy="42" r="4" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.3"/>
    <!-- Motor eléctrico -->
    <rect x="8" y="72" width="58" height="48" rx="5" fill="#E2E9F4" stroke="#2C3E50" stroke-width="1.8"/>
    <circle cx="37" cy="96" r="18" fill="#D4DCE8" stroke="#2C3E50" stroke-width="1.5"/>
    <circle cx="37" cy="96" r="8" fill="#EDF2F8" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Acoplamiento motor-bomba -->
    <rect x="66" y="84" width="14" height="24" rx="1" fill="#C8D3E0" stroke="#2C3E50" stroke-width="1.4"/>
    <line x1="73" y1="84" x2="73" y2="108" stroke="#9AA1B0" stroke-width="1" stroke-dasharray="3 2"/>
    <!-- Placa técnica -->
    <rect x="160" y="68" width="34" height="20" rx="1" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <text x="177" y="80" font-family="monospace" font-size="7" fill="#2C3E50" text-anchor="middle">AISI 316L</text>
    <text x="177" y="88" font-family="monospace" font-size="7" fill="#6B7385" text-anchor="middle">10 bar</text>
    <!-- Manómetro -->
    <circle cx="252" cy="72" r="16" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.4"/>
    <circle cx="252" cy="72" r="10" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <line x1="252" y1="72" x2="257" y2="65" stroke="#C0392B" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="252" cy="72" r="2" fill="#2C3E50"/>
    <path d="M200 80 H236" stroke="#2C3E50" stroke-width="1.5" stroke-linecap="round"/>
    <!-- Label -->
    <rect x="8" y="162" width="68" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="42" y="172" font-family="monospace" font-size="8" fill="#C0392B" font-weight="700" text-anchor="middle">BOMBA FA · ÉMBOLO</text>
  </svg>`,

  sqs: `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Panel de control izq -->
    <rect x="8" y="20" width="56" height="110" rx="4" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <rect x="14" y="28" width="44" height="30" rx="2" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <circle cx="22" cy="38" r="3" fill="#C0392B"/>
    <circle cx="22" cy="50" r="3" fill="#22C55E"/>
    <circle cx="34" cy="38" r="3" fill="#F59E0B"/>
    <circle cx="34" cy="50" r="3" fill="#22C55E"/>
    <line x1="14" y1="66" x2="58" y2="66" stroke="#9AA1B0" stroke-width="1"/>
    <rect x="16" y="72" width="40" height="8" rx="1" fill="#E2E9F4" stroke="#9AA1B0" stroke-width="1"/>
    <rect x="16" y="86" width="40" height="8" rx="1" fill="#E2E9F4" stroke="#9AA1B0" stroke-width="1"/>
    <rect x="16" y="100" width="40" height="8" rx="1" fill="#E2E9F4" stroke="#9AA1B0" stroke-width="1"/>
    <!-- Header pipe (manifold) horizontal -->
    <rect x="64" y="72" width="200" height="16" rx="8" fill="#D4DCE8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- 6 outlets del manifold -->
    <line x1="88" y1="88" x2="88" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="118" y1="88" x2="118" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="148" y1="88" x2="148" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="178" y1="88" x2="178" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="208" y1="88" x2="208" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="238" y1="88" x2="238" y2="110" stroke="#2C3E50" stroke-width="1.8" stroke-linecap="round"/>
    <!-- Válvulas en cada outlet -->
    <rect x="82" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <rect x="112" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <rect x="142" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <rect x="172" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <rect x="202" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <rect x="232" y="106" width="12" height="12" rx="1" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.4"/>
    <!-- Outlet lines a proceso -->
    <line x1="88" y1="118" x2="88" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <line x1="118" y1="118" x2="118" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <line x1="148" y1="118" x2="148" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <line x1="178" y1="118" x2="178" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <line x1="208" y1="118" x2="208" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <line x1="238" y1="118" x2="238" y2="150" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="4 2"/>
    <!-- Input supply line -->
    <path d="M64 80 H50 V44" stroke="#9AA1B0" stroke-width="1.5" stroke-dasharray="4 3" fill="none" stroke-linecap="round"/>
    <!-- Siemens PLC label -->
    <rect x="64" y="56" width="60" height="14" rx="2" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <text x="94" y="66" font-family="monospace" font-size="7" fill="#1B4F72" text-anchor="middle" font-weight="700">PLC SIEMENS</text>
    <!-- Label -->
    <rect x="8" y="162" width="54" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="35" y="172" font-family="monospace" font-size="7.5" fill="#C0392B" font-weight="700" text-anchor="middle">SQS · 6 SALIDAS</text>
  </svg>`,

  'bomba-diafragma': `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Cabezal hidráulico (izq) -->
    <circle cx="88" cy="90" r="52" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- Diafragma -->
    <path d="M70 62 Q88 78 106 62 Q112 76 106 90 Q112 104 106 118 Q88 102 70 118 Q64 104 70 90 Q64 76 70 62Z" fill="#C0392B" opacity="0.15" stroke="#C0392B" stroke-width="1.3"/>
    <path d="M88 48 V132" stroke="#9AA1B0" stroke-width="1" stroke-dasharray="3 2"/>
    <!-- Cámara hidráulica -->
    <circle cx="88" cy="90" r="28" fill="#D4E8F8" stroke="#9AA1B0" stroke-width="1.2" opacity="0.8"/>
    <circle cx="88" cy="90" r="10" fill="#BFDBFE" stroke="#9AA1B0" stroke-width="1"/>
    <!-- Cuerpo bomba centro -->
    <rect x="140" y="56" width="88" height="68" rx="4" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- Mecanismo interno -->
    <rect x="152" y="68" width="64" height="44" rx="2" fill="#E2E9F4" stroke="#9AA1B0" stroke-width="1.2"/>
    <path d="M184 68 V112" stroke="#9AA1B0" stroke-width="1" stroke-dasharray="2 2"/>
    <!-- Pistón hidráulico -->
    <rect x="152" y="80" width="32" height="20" rx="1" fill="#C8D3E0" stroke="#2C3E50" stroke-width="1.3"/>
    <line x1="168" y1="68" x2="168" y2="80" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <!-- Conexión cabezal-cuerpo -->
    <rect x="140" y="74" width="8" height="32" rx="1" fill="#D4DCE8" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Puerto succión abajo -->
    <path d="M164 124 V152 H148" stroke="#2C3E50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="130" y="146" width="18" height="10" rx="2" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.3"/>
    <!-- Puerto descarga arriba -->
    <path d="M196 56 V32 H220" stroke="#2C3E50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="220" y="26" width="18" height="10" rx="2" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.3"/>
    <!-- Motor -->
    <rect x="228" y="62" width="44" height="56" rx="4" fill="#E2E9F4" stroke="#2C3E50" stroke-width="1.6"/>
    <circle cx="250" cy="90" r="20" fill="#D4DCE8" stroke="#2C3E50" stroke-width="1.4"/>
    <circle cx="250" cy="90" r="8" fill="#EDF2F8" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Acoplamiento -->
    <rect x="226" y="84" width="14" height="12" rx="1" fill="#C8D3E0" stroke="#2C3E50" stroke-width="1.3"/>
    <!-- API 675 badge -->
    <rect x="148" y="20" width="56" height="16" rx="8" fill="#1B4F72" opacity="0.12"/>
    <text x="176" y="31" font-family="monospace" font-size="8" fill="#1B4F72" font-weight="700" text-anchor="middle">API 675</text>
    <!-- Manómetro -->
    <circle cx="36" cy="62" r="22" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.4"/>
    <circle cx="36" cy="62" r="14" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <line x1="36" y1="62" x2="43" y2="52" stroke="#C0392B" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="36" cy="62" r="2.5" fill="#2C3E50"/>
    <path d="M36 84 V88 H88" stroke="#2C3E50" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Label -->
    <rect x="8" y="162" width="66" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="41" y="172" font-family="monospace" font-size="7.5" fill="#C0392B" font-weight="700" text-anchor="middle">BE5H · DIAFRAGMA</text>
  </svg>`,

  agitador: `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="280" height="180" fill="#F7F9FC"/>
    <!-- Tanque BIN exterior -->
    <rect x="80" y="30" width="120" height="110" rx="4" fill="#EDF2F8" stroke="#2C3E50" stroke-width="1.8"/>
    <!-- Nivel líquido -->
    <rect x="81" y="80" width="118" height="59" fill="#BFDBFE" opacity="0.3" rx="0 0 3 3"/>
    <!-- Eje agitador (vertical, centrado) -->
    <line x1="140" y1="30" x2="140" y2="140" stroke="#2C3E50" stroke-width="2.5" stroke-linecap="round"/>
    <!-- Cono superior (doble cono) -->
    <path d="M108 70 L140 52 L172 70 L140 88 Z" fill="#C0392B" opacity="0.2" stroke="#C0392B" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- Cono inferior -->
    <path d="M116 104 L140 88 L164 104 L140 120 Z" fill="#C0392B" opacity="0.15" stroke="#C0392B" stroke-width="1.5" stroke-linejoin="round"/>
    <!-- Motor sobre el tanque -->
    <rect x="116" y="6" width="48" height="26" rx="4" fill="#E2E9F4" stroke="#2C3E50" stroke-width="1.8"/>
    <circle cx="140" cy="19" r="8" fill="#D4DCE8" stroke="#2C3E50" stroke-width="1.4"/>
    <circle cx="140" cy="19" r="3.5" fill="#EDF2F8" stroke="#9AA1B0" stroke-width="1.2"/>
    <!-- Soporte/brida en tapa tanque -->
    <rect x="128" y="28" width="24" height="6" rx="2" fill="#C8D3E0" stroke="#2C3E50" stroke-width="1.4"/>
    <!-- Cañerías entrada/salida tanque -->
    <path d="M80 100 H52 V90" stroke="#2C3E50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M52 90 V74 H40" stroke="#9AA1B0" stroke-width="1.5" stroke-dasharray="4 3" fill="none" stroke-linecap="round"/>
    <path d="M200 120 H230" stroke="#2C3E50" stroke-width="2" stroke-linecap="round"/>
    <rect x="228" y="114" width="14" height="12" rx="2" fill="#E8EDF4" stroke="#C0392B" stroke-width="1.3"/>
    <!-- Aireador/vent en tapa -->
    <path d="M170 32 V18 H188 V12" stroke="#9AA1B0" stroke-width="1.3" stroke-dasharray="3 2" fill="none" stroke-linecap="round"/>
    <!-- Tablero de control -->
    <rect x="224" y="30" width="44" height="56" rx="3" fill="#F0F4F8" stroke="#9AA1B0" stroke-width="1.3"/>
    <circle cx="236" cy="42" r="3" fill="#C0392B"/>
    <circle cx="236" cy="54" r="3" fill="#22C55E"/>
    <rect x="230" y="62" width="32" height="12" rx="1" fill="#DBEAFE" stroke="#9AA1B0" stroke-width="1"/>
    <text x="246" y="71" font-family="monospace" font-size="6.5" fill="#1B4F72" text-anchor="middle">1.5 kW</text>
    <!-- Referencia dimensión -->
    <line x1="200" y1="30" x2="200" y2="140" stroke="#9AA1B0" stroke-width="0.8" stroke-dasharray="2 2"/>
    <line x1="195" y1="30" x2="205" y2="30" stroke="#9AA1B0" stroke-width="0.8"/>
    <line x1="195" y1="140" x2="205" y2="140" stroke="#9AA1B0" stroke-width="0.8"/>
    <text x="210" y="90" font-family="monospace" font-size="7" fill="#9AA1B0" text-anchor="start">1000L</text>
    <!-- Label -->
    <rect x="8" y="162" width="76" height="14" rx="7" fill="#C0392B" opacity="0.12"/>
    <text x="46" y="172" font-family="monospace" font-size="7.5" fill="#C0392B" font-weight="700" text-anchor="middle">AGITADOR · DOBLE CONO</text>
  </svg>`,
}

// Thumbnail SVG genérico para ítems sin imagen asignada
export const SVG_PLACEHOLDER = `<svg viewBox="0 0 280 180" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="280" height="180" fill="#F0F4F8"/>
  <rect x="100" y="50" width="80" height="80" rx="6" fill="#E2E7EF" stroke="#C8D3E0" stroke-width="1.5" stroke-dasharray="6 4"/>
  <path d="M124 90 H156 M140 74 V106" stroke="#C8D3E0" stroke-width="2" stroke-linecap="round"/>
  <text x="140" y="152" font-family="monospace" font-size="9" fill="#9AA1B0" text-anchor="middle">Sin imagen asignada</text>
</svg>`
