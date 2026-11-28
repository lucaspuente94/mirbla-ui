
## Cómo correr la demo

```bash
cd demo && npm install
npm run dev      # http://localhost:5173 (o el puerto que indique Vite)
npm run build    # compila a dist/ — correr con sandbox desactivado si los binarios nativos de rollup/esbuild desaparecen
npm run smoke    # resuelve las 5 cotizaciones preset y verifica placeholders, numeración y sugerencia de bomba
```

Estructura relevante de la demo:
- `src/data/catalogo/` — catálogo en árbol hardcodeado: `ejes.js`, `bombas.js` (familias, modelos, tablas de desempeño), `bloques.js` (biblioteca de bloques con variantes), `plantillas.js`, `index.js` (árbol y lookups).
- `src/domain/` — `resolver.js` (resuelve ítem → bloques con placeholders), `numeracion.js`, `flujo.js` (bloques de flujo para el PDF), `cotizacion.js`, `unidades.js`.
- `src/data/presets.js` — las 5 cotizaciones reales reproducidas con el catálogo.
- Sesión: `composables/useSesion.js` guarda el usuario logueado en memoria; `data/usuarios.js` tiene los 3 usuarios de demo y resuelve cualquier email. `views/GeneradasView.vue` filtra `COTIZACIONES` (sin borradores) por `generadoPor` contra el usuario de sesión, por cliente y por texto.
- Borradores: `composables/useBorradores.js` (array reactivo en memoria). `WizardView` guarda con el botón de la barra superior o al salir con la flecha si hay cliente o ítems; `form.borradorId` identifica el borrador para actualizarlo en vez de duplicarlo. El dashboard muestra solo filas con `generadoPor === usuario.nombre` (presets + borradores) y "Seguir editando" hace `resetWizard()` + `cargarEnForm()` + `goToStep(2)`. `Step4Preview` quita el borrador al volver al inicio después de generar.
- `src/components/items/` — configurador de 3 columnas (el árbol se muestra también al editar; el modelo de bomba se elige solo desde el árbol, las opciones no lo cambian; la vista previa pagina el ítem en hojas con `usePaginacion`), árbol de catálogo recursivo (`CatalogoArbol` + `ArbolNodo`), tarjeta de ítem, panel de cierre (notas y garantía). La lista de equipos no tiene pantalla (decisión 20 del SPEC); `listaEquipos`/`equiposIds` siguen en el modelo y el preset SACDE para reproducir su PDF.
- Gotcha: en `<script setup>` un ref destructurado de un composable se pasa al template como `ref="nombre"` (string), no `:ref="nombre"`; el binding dinámico lo desenvuelve y queda null.
- `src/components/wizard/` — `WizardResumen.vue` (panel "Expediente": resumen acumulado de los 5 pasos, clicable para volver; usa `maxStep` de `useWizard`) y `WizardFooter.vue` (barra fija Anterior/Siguiente con slot y pista).
- Tokens y piezas compartidas (botones `.btn`, campos `.field-input`, `.card`, `.switch`, `.step-*`) en `src/assets/styles/global.css`; fuentes en `index.html`. Los pasos no redefinen footers ni botones.
- Wizard de 4 pasos: Origen · Encabezado y proceso (condiciones estructuradas desde `catalogo/parametros.js`, alcance técnica/comercial y condiciones comerciales; ciudad y unidades viven en el bloque colapsado "Formato del documento") · Ítems (pestañas Ítems / Cierre; precio por ítem si lleva comercial) · Documento (preview). No hay paso Comercial. La intro y el texto puente se generan solos en `domain/cotizacion.js`.
- Garantía: `form.garantiaManual` se enciende cuando el usuario toca el switch en el cierre; a partir de ahí cambiar el tipo de propuesta (firme/budget) no la pisa. Los presets cargan con `garantiaManual: true` porque reflejan documentos reales.
- El configurador (`ItemConfigurador.vue`) atrapa el foco con Tab/Shift+Tab, cierra con Escape y devuelve el foco al elemento que lo abrió.
- `src/components/pdf/` — `PdfDocument.vue` (paginado dinámico), `FlowBlock.vue`.
- Catálogo (`views/CatalogoView.vue`) es solo consulta: el mismo árbol que el configurador (reusa `CatalogoArbol`), con tabla de desempeño del modelo, ejes con defaults, bloques con sus variantes y condiciones y datos fijos; la vista previa del ítem por defecto se abre en un modal con el botón "Ver cómo sale en el PDF". Linkea a Parametrías para editar.
- Parametrías → pestaña Catálogo de ítems (`components/admin/CatalogoEditor.vue`, se abre con `?tab=items`) es la administración: lista de ítems por tipo, alta de ítem (borrador hasta "Crear ítem"), edición en vivo del ítem seleccionado, alta de tipo, de eje, de bloque (una línea por viñeta, `-` para segundo nivel) y de modelo. `FAMILIAS_BOMBA`, `EJES`, `BLOQUES`, `PLANTILLAS` y `TIPOS_ITEM` son `reactive()` (clonados de sus `*_BASE`), así que todo se refleja al instante en el configurador y en el PDF, sin persistencia. Gotcha: en un mustache no se puede escribir un template literal con `${}` seguido de `}` (el tokenizer corta en `}}`); usar una función helper.
