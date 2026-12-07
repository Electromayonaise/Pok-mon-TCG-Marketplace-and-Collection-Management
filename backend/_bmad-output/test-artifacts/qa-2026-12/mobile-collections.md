# QA móvil, tablet y usabilidad: Colecciones (`COL`)

- **Área:** collections (carpetas, binder, lista de deseos, agregar carta, valor, historial y sugerencias)
- **Fecha:** 2026-12-06
- **Entorno:** local (`vite preview` :4173 con proxy a `next dev` :3000, seed demo). No se tocó producción.
- **Pantallas cubiertas (ruta, persona):**
  - `/coleccion`: camila (2 carpetas), valentina (vacía), más camila con 9 carpetas simuladas con nombres largos
  - `/coleccion/deseos`: camila (3 deseos), valentina (vacía)
  - `/coleccion/:id` (binder):
    - camila «Mi carpeta 151» (7 cartas, 3×4)
    - camila «Promos y extras» (1 carta externa, 3×3)
    - julian «Colección principal» (5 cartas, 3×3)
    - camila con 60 cartas simuladas (5 páginas)
  - `/coleccion/:id/agregar`: camila. Se buscó, se eligió una carta y se disparó la validación del formulario «Por enlace». **No se envió nada.**
  - `/coleccion/:id/valor` y `/coleccion/:id/valor/historial`: camila (201 puntos en el historial), con 90 y 365 días y la tabla abierta
  - `/actividad/sugerencias`: camila (una pendiente y una aceptada), valentina (vacía)
- **Matriz ejecutada:**
  - Barrido automático: 12 pantallas × 10 viewports × 4 looks = 480 corridas. Viewports: phone360, iphone12, phone414, iPad mini/Air/Pro en vertical y horizontal, desktop1280. Looks: crtNight, crtNightFx0, classicDay, classicNight.
  - Geometría del binder: 2 personas × 12 viewports (incluye iPad Pro 11").
  - **Nueva medición de overflow con el kit corregido:** 12 pantallas × 9 viewports de celular/iPad × 2 looks = 216 corridas, revisando `layoutViewportWidth`.
  - axe en iphone12 con crtNight y classicDay: 8 pantallas.
  - Interacciones:
    - menú de portada, renombrar, diálogo de eliminar, crear carpeta vacía
    - tocar una carta para abrir el panel
    - arrastre táctil con long-press (CDP touch)
    - muchos ítems (respuestas simuladas, solo lectura)
    - buscar y elegir en «Agregar»
    - historial a 365 días con la tabla
    - teclado: Tab, levantar con Espacio, Tab dentro del panel
  - Guardia de mutaciones: todo POST a `/api/trpc` se respondió en falso. Ningún dato de las personas demo cambió.
- **Capturas:** `shots/collections/` (42 archivos).

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 6 |
| P2 | 13 |
| P3 | 5 |
| **Total** | **24** |

**Lo que está bien:**
- No hay scroll horizontal en ninguna pantalla ni viewport. Esto se confirmó con el kit corregido: `layoutViewportWidth` es igual al ancho del dispositivo en los 9 viewports.
- Ningún input provoca zoom en iOS.
- No hubo errores de página.
- El arrastre táctil con long-press funciona en iPad: aparece la carta fantasma y el riel muestra «Soltar aquí».
- El orden de Tab es lógico y los anillos de foco son visibles.
- Los diálogos caben en pantalla y abren con el foco en «Cancelar».
- Los estados vacíos tienen mensaje y una llamada a la acción.

**Top 3:**
1. **COL-01:** en iPad en horizontal (1180 y 1366) el binder pasa a doble página y las cartas quedan a la mitad de tamaño (81×113 px). No se pueden leer, justo en el escenario «armar el binder en el sofá».
2. **COL-02:** si una carpeta tiene un nombre largo, las pestañas del riel se salen de su columna y tapan el selector «Ordenar por» y la ayuda del binder. Pasa desde 1024 px, en todos los iPad en horizontal.
3. **COL-03:** `ConfirmDialog` usa un `id` fijo. Con dos portadas, el diálogo «Eliminar "Promos y extras"» se anuncia como «Eliminar "Mi carpeta 151"». Es un componente compartido.

---

## Hallazgos

### P1

#### COL-01: En iPad horizontal el binder pasa a doble página y las cartas quedan ilegibles
- **Área / pantalla:** binder, `/coleccion/:collectionId`
- **Viewports / look / modo:**
  - ipadAirLandscape (1180×820), ipadPro11Landscape (1194×834), ipadProLandscape (1366×1024) y desktop1280
  - Todos los looks
- **Severidad:** P1 (ilegible)
- **Pasos:**
  1. Entrar como camila en un iPad Air en horizontal.
  2. Abrir «Mi carpeta 151» (3×4).
- **Esperado:** en una tablet en horizontal las cartas se ven igual o más grandes que en vertical, y se reconocen el nombre y el número.
- **Observado:**
  - Desde 1180 px el binder muestra dos páginas y el riel sigue ocupando 15rem a la izquierda.
  - El bolsillo mide **81×113 px** en el iPad Air horizontal y **88×123 px** en el iPad Pro 12.9" horizontal.
  - A 1024 px (iPad mini horizontal, iPad Pro vertical) se muestra una sola página con bolsillos de **154×216 px**. Con julian (3×3) pasa de 209×292 a 112×156 px.
  - El tamaño de las cartas se reduce a la mitad justo en el ancho del iPad Air.
  - Con 7 cartas, la página derecha queda entera de fundas vacías.
  - El texto de las cartas no se lee y los objetivos táctiles quedan justos para arrastrar con el dedo.
  - Para comparar, en iPad vertical son 4 columnas de 165 a 180 px, que se ven bien.
- **Capturas:**
  - `shots/collections/int-binder-arrastre-ipadAirLandscape-classicDay.png`
  - `shots/collections/int-binder-carta-ipadAirLandscape-crtNight.png`
  - `shots/collections/muchos-binder-ipadAirLandscape-classicDay.png`
  - Referencia a 1024 px: `shots/collections/int-binder-carta-ipadMiniLandscape-classicDay.png`
- **Sugerencia:**
  - En `src/features/collections/BinderPage.tsx`, el `useMediaQuery('(min-width: 1180px)')` que decide `wide` debería subir a unos `1440px`.
  - Mejor aún, calcularlo con el ancho real del contenedor del binder (ResizeObserver): usar doble página solo si cada bolsillo queda en 130 px o más.
  - Además, mostrar una sola página cuando la segunda estaría vacía (`entries.length <= rows*cols`).
  - Como alternativa, en `binder.module.css`, cambiar `.layout { grid-template-columns: 15rem minmax(0,1fr) }` solo a partir de 1280 px y dejar el riel arriba, como tira horizontal, por debajo de ese ancho.

#### COL-02: Las pestañas del riel con nombres largos tapan la barra de herramientas del binder (≥1024 px)
- **Área / pantalla:** binder, `/coleccion/:collectionId`, riel «Tus carpetas»
- **Viewports / look / modo:** desde 1024 px de ancho (iPad mini, Air y Pro en horizontal, iPad Pro vertical, desktop). Todos los looks.
- **Severidad:** P1 (layout roto; tapa controles)
- **Pasos:**
  1. Tener una carpeta con un nombre largo, dentro del límite de 60 caracteres. Por ejemplo, «Ilustraciones especiales de Escarlata y Púrpura» o «Cartas para intercambiar con Julián».
  2. Abrir cualquier carpeta en un iPad en horizontal.
- **Esperado:** el nombre se recorta con «…» dentro de la columna de 15rem del riel.
- **Observado:**
  - La lista del riel mide 403 px de ancho, cuando la columna mide 240 px.
  - Todas las pestañas se estiran por encima del binder y tapan el título de la columna «Ordenar por», su selector y el inicio del texto de ayuda.
  - Los nombres largos ni siquiera se recortan, porque el elipsis de `.spineName` nunca se activa.
  - Se reprodujo con nombres simulados. Un usuario real llega a esto con solo nombrar así su carpeta.
- **Captura:** `shots/collections/muchos-binder-ipadAirLandscape-classicDay.png`
- **Sugerencia:**
  - En `binder.module.css`, `.rail` es `display:grid` con una columna implícita `auto`, y el `ul` toma su ancho mínimo del texto en `nowrap`.
  - Añadir `.rail { grid-template-columns: minmax(0, 1fr); }`, o `.rail ul { min-width: 0; }` junto con `.rail li { min-width: 0; }`, para que funcione el `text-overflow: ellipsis` de `.spineName`.
  - Añadir `title={name}` en el enlace de la pestaña.

#### COL-03: El diálogo de eliminar anuncia el nombre de otra carpeta (id duplicado en `ConfirmDialog`)
- **Área / pantalla:** carpetas, `/coleccion`, menú «•••» → «Eliminar»
- **Viewports / look / modo:** todos (verificado en iphone12 crtNight y ipadMiniLandscape classicDay)
- **Severidad:** P1 (accesibilidad: un lector de pantalla anuncia la acción sobre otra carpeta)
- **Pasos:**
  1. Entrar como camila en `/coleccion`.
  2. Abrir «•••» en «Promos y extras» y elegir «Eliminar».
- **Esperado:** el nombre accesible del diálogo es «¿Eliminar "Promos y extras"?».
- **Observado:**
  - Cada portada renderiza su propio `ConfirmDialog`, y todos usan `id="confirm-title"`. Hay 2 ids duplicados.
  - El `aria-labelledby` resuelve al primero y anuncia «¿Eliminar "Mi carpeta 151"?».
  - Lo visual está bien: el diálogo cabe, Escape cierra y el foco empieza en «Cancelar».
- **Captura:** `shots/collections/int-coleccion-eliminar-iphone12-crtNight.png`
- **Sugerencia:** **componente compartido.** En `src/ui/primitives/ConfirmDialog.tsx`, usar `const titleId = useId()` y pasar `aria-labelledby={titleId}` / `<h2 id={titleId}>`. Esto arregla todas las pantallas que usan `ConfirmDialog` más de una vez.

#### COL-04: El enlace «Ver valor» de las portadas mide 20 px de alto
- **Área / pantalla:** carpetas, `/coleccion`
- **Viewports / look / modo:** todos. Mide 88×20 px en classic y 54×20 px en CRT.
- **Severidad:** P1 (objetivo táctil menor de 24 px)
- **Pasos:** entrar como camila en `/coleccion` y medir el enlace «Ver valor» de cada portada.
- **Esperado:** un área táctil de 44 px o más (`--target-min`).
- **Observado:**
  - El área táctil es solo la línea de texto, de 20 px.
  - Está en la misma fila que el botón «•••» de 44×44, así que es fácil tocar uno por otro.
- **Captura:** `shots/collections/coleccion-ipadAirLandscape-classicDay.png`
- **Sugerencia:** en `src/features/collections/collections.module.css`, `.toolLink`, añadir `display:inline-flex; align-items:center; min-height: var(--target-min); padding-inline: var(--space-2);`.

#### COL-05: El enlace «Ver todas mis carpetas» del riel mide 20 px de alto
- **Área / pantalla:** binder, `/coleccion/:collectionId`
- **Viewports / look / modo:** todos
- **Severidad:** P1 (objetivo táctil menor de 24 px)
- **Pasos:** abrir cualquier binder y medir el enlace bajo el riel.
- **Esperado:** 44 px o más.
- **Observado:** el área es de 20 px de alto (`.railAll { font: var(--type-meta) }`, sin padding).
- **Captura:** `shots/collections/muchos-binder-iphone12-crtNight.png`
- **Sugerencia:** en `binder.module.css`, `.railAll`, aplicar el mismo patrón que en COL-04: `display:inline-flex; align-items:center; min-height: var(--target-min);`.

#### COL-06: La gráfica ASCII del historial en CRT es ilegible en celular
- **Área / pantalla:** historial, `/coleccion/:collectionId/valor/historial`
- **Viewports / look / modo:** celulares (phone360, iphone12, phone414) con crtNight y crtNightFx0
- **Severidad:** P1 (ilegible)
- **Pasos:**
  1. Entrar como camila con el look CRT.
  2. Abrir el historial, que viene en 90 días, y cambiar a 365 días.
- **Esperado:** una tendencia que se lea en 360 px.
- **Observado:**
  - `AsciiChart` usa `font-size: min(1rem, calc(100cqi / var(--cols) / 0.72))`. Con 201 puntos y 328 px de ancho, eso da **2,27 px** de fuente.
  - La gráfica queda en 18 px de alto, como una franja.
  - En 90 días se ve como un bloque sólido sin forma.
  - Solo la frase de resumen da información.
- **Capturas:**
  - `shots/collections/historial-iphone12-crtNight.png`
  - `shots/collections/int-historial-365-tabla-phone360-crtNight.png`
- **Sugerencia:**
  - En `src/ui/patterns/ValuationChart.tsx` (AsciiChart), reducir la serie a 60 columnas o menos con `Math.floor(containerChars)` antes de dibujar, para que la fuente nunca baje de unos 10 px.
  - Por debajo de cierto número de caracteres, mostrar la SVG también en CRT.

### P2

#### COL-07: El panel de carta no es modal y no maneja bien el foco táctil
- **Área / pantalla:** binder, `/coleccion/:collectionId`. Se abre al tocar una carta.
- **Viewports / look / modo:** todos. Lo más grave es en celular y iPad horizontal.
- **Severidad:** P2
- **Pasos:** abrir «Mi carpeta 151» y tocar una carta.
- **Esperado:**
  - En celular, una hoja inferior modal con fondo oscurecido.
  - El foco va al título y queda atrapado dentro del panel.
  - En iPad, el panel no tapa los controles del encabezado.
- **Observado:**
  - Es un `<aside role="dialog">` fijo, sin fondo oscurecido y sin trampa de foco.
  - En iphone12 cubre de y=167 a y=828 (casi toda la pantalla) y el binder sigue activo detrás.
  - En el iPad Air horizontal tapa la página derecha y se monta sobre el botón «Agregar carta» (top 143).
  - Después de tocar, el foco queda en el `li` (iPad) o en `body` (iphone12), no en el `h2`, porque el `mousedown` de compatibilidad le roba el foco al `focus()` del montaje.
  - Con Tab desde el panel, el foco se va al pie de página.
  - Escape sí cierra el panel.
- **Capturas:**
  - `shots/collections/int-binder-carta-iphone12-crtNight.png`
  - `shots/collections/int-binder-carta-ipadAirLandscape-crtNight.png`
  - `shots/collections/int-binder-carta-phone360-classicDay.png`
- **Sugerencia:**
  - En `BinderPage.tsx` (`CardPanel`), en pantallas de menos de 720 px renderizarlo como `<dialog>` modal (`showModal()`, para tener foco atrapado y `::backdrop` gratis) con estilo de hoja inferior.
  - En pantallas más anchas, dejarlo como panel con `top` por debajo de `.head`.
  - Mover el `focus()` del título a un `requestAnimationFrame` después del `pointerup`.
  - En `binder.module.css`, `.panel`, en pantallas de menos de 720 px: `inset: auto 0 0 0; width: 100%; max-height: 85dvh; border-radius: var(--radius-lg) var(--radius-lg) 0 0`.

#### COL-08: En celular y en iPad vertical las cartas del binder quedan por debajo del primer pantallazo
- **Área / pantalla:** binder, `/coleccion/:collectionId`
- **Viewports / look / modo:**
  - phone360 (el binder empieza en y=891 con alto de ventana 800)
  - iphone12 (871 de 844)
  - phone414 (819)
  - ipadMiniPortrait (649) y ipadAirPortrait (589)
  - Todos los looks
- **Severidad:** P2
- **Pasos:** abrir «Mi carpeta 151» en un iphone12.
- **Esperado:** la primera pantalla muestra al menos una fila de cartas.
- **Observado:** el riel, el título, los dos botones apilados, los tres selectores (Ordenar, Colección del catálogo, Bolsillos) y la ayuda de teclado, de 4 líneas, empujan el binder fuera de la pantalla.
- **Captura:** `shots/collections/muchos-binder-iphone12-crtNight.png`
- **Sugerencia:**
  - En `BinderPage.tsx`, en pantallas de menos de 720 px, agrupar los tres `Select` en un `<details>` «Opciones de la carpeta», o moverlos debajo del binder.
  - Ocultar la ayuda de teclado con `@media (hover: none) and (pointer: coarse)` (ver COL-20).
  - Poner «Ver valor» y «Agregar carta» en una sola fila.

#### COL-09: La gráfica de historial (SVG) no tiene ejes, valores ni fechas, y se estira
- **Área / pantalla:** historial, `/coleccion/:collectionId/valor/historial`
- **Viewports / look / modo:** todos los looks classic. En iPad horizontal la SVG mide 1148×192.
- **Severidad:** P2
- **Pasos:** abrir el historial como camila.
- **Esperado:** se pueden leer el mínimo y el máximo, y las fechas de inicio y fin, sobre la propia gráfica.
- **Observado:**
  - Es solo una línea: `viewBox 640×200` con `preserveAspectRatio="none"`, sin ejes ni etiquetas.
  - En pantallas anchas se deforma: los escalones se vuelven casi verticales y el trazo se ve irregular.
  - La única referencia numérica es la frase debajo de la gráfica.
- **Capturas:**
  - `shots/collections/historial-ipadAirLandscape-classicNight.png`
  - `shots/collections/int-historial-365-tabla-ipadAirLandscape-classicDay.png`
- **Sugerencia:**
  - En `src/ui/patterns/ValuationChart.tsx`, añadir etiquetas HTML superpuestas, que no se deforman: valor máximo arriba a la izquierda, mínimo abajo a la izquierda, y fechas de inicio y fin bajo el eje.
  - Usar `vector-effect: non-scaling-stroke` en la línea.
  - En `patterns.module.css`, limitar `.chartSvg` a una relación de aspecto, por ejemplo `aspect-ratio: 16/5; max-height: 16rem`.

#### COL-10: La tabla del historial tiene cientos de filas sin contenedor ni encabezado fijo
- **Área / pantalla:** historial, botón «Ver como tabla»
- **Viewports / look / modo:** todos. En phone360, la página alcanza 14.179 px de alto en classic y 19.075 px en CRT, a 365 días.
- **Severidad:** P2
- **Pasos:**
  1. Abrir el historial y elegir 365 días.
  2. Tocar «Ver como tabla».
- **Esperado:** una tabla con scroll propio y encabezado fijo, o solo las últimas N filas con la opción de ver más.
- **Observado:**
  - Se pintan 201 filas seguidas en la página.
  - Al bajar se pierde el encabezado, y volver a la gráfica obliga a desplazarse mucho.
- **Captura:** `shots/collections/int-historial-365-tabla-phone360-classicDay.png`
- **Sugerencia:**
  - En `ValuationChart.tsx`, envolver la tabla en el `.tableWrap` existente, con `max-height: 60dvh; overflow:auto`.
  - Agregar `thead th { position: sticky; top: 0 }` en `patterns.module.css` (`.table`).
  - Considerar mostrar un punto por semana cuando el rango sea de más de 90 días.

#### COL-11: El menú «•••» de las portadas no se cierra con Escape ni al tocar fuera
- **Área / pantalla:** carpetas, `/coleccion`
- **Viewports / look / modo:** todos (verificado en iphone12 crtNight y ipadMiniLandscape classicDay)
- **Severidad:** P2
- **Pasos:**
  1. Abrir «•••» en una portada.
  2. Presionar Escape, o tocar fuera del menú.
- **Esperado:** el menú se cierra.
- **Observado:** sigue abierto en los dos casos. Es un `<details>` nativo, y `.menuList` queda flotando sobre la portada.
- **Capturas:**
  - `shots/collections/int-coleccion-menu-iphone12-crtNight.png`
  - `shots/collections/int-coleccion-menu-ipadMiniLandscape-classicDay.png`
- **Sugerencia:**
  - En `CollectionsPage.tsx`, cerrar el `<details>` (`open=false`) en `pointerdown` fuera de él y con `keydown` Escape, devolviendo el foco al `summary`.
  - Otra opción es migrar a la API `popover` (`popovertarget`), que da el cierre ligero de forma nativa.
  - Si hay otros `<details>` que funcionan como menú, conviene un hook compartido `useDismissableDetails`.

#### COL-12: Las opciones del período en «Valor» miden 30 px de alto y los radios 13 px
- **Área / pantalla:** valor, `/coleccion/:collectionId/valor`, segmento «Período» (7 días / 30 días / 90 días / 1 año)
- **Viewports / look / modo:** todos los looks classic
- **Severidad:** P2 (objetivo táctil de 24 a 43 px)
- **Pasos:** abrir «Valor» y medir las opciones.
- **Esperado:** 44 px o más, con aspecto de control segmentado.
- **Observado:** las etiquetas renderizan con 30 px de alto, con el radio nativo de 13×13 a la vista.
- **Captura:** `shots/collections/valor-iphone12-classicDay.png`
- **Sugerencia:**
  - **Componente compartido** `FxSegment`, en `src/ui/fx/fx.module.css`, `.segment label`.
  - Allí ya se declara `min-height: var(--target-min)` en una regla, pero algo la pisa: revisar el orden de las capas o la especificidad en classic.
  - Asegurar `display:inline-flex; align-items:center; min-height: var(--target-min)`.
  - Ocultar visualmente el `input` y pintar el estado `:has(input:checked)`.

#### COL-13: «Ver como tabla» mide 32 px de alto
- **Área / pantalla:** historial
- **Viewports / look / modo:** todos
- **Severidad:** P2 (objetivo táctil de 24 a 43 px)
- **Pasos:** abrir el historial y medir el botón.
- **Esperado:** 44 px o más.
- **Observado:** `.linkButton { min-height: 2rem }` da 32 px.
- **Captura:** `shots/collections/historial-iphone12-crtNight.png`
- **Sugerencia:** **componente compartido.** En `src/ui/patterns/patterns.module.css`, `.linkButton`, cambiar a `min-height: var(--target-min)`.

#### COL-14: En CRT, los corchetes de los botones parten las etiquetas y dejan «]» solos
- **Área / pantalla:** agregar, `/coleccion/:collectionId/agregar`: botón «Elegida» en resultados de 148 px, y «Agregar a la colección»
- **Viewports / look / modo:** celulares con crtNight y crtNightFx0
- **Severidad:** P2
- **Pasos:**
  1. Buscar «Pikachu» en el look CRT, en iphone12.
  2. Tocar «Elegir».
- **Esperado:** «[ ELEGIDA ]» en una línea.
- **Observado:**
  - «[ ELEGIDA ]» ocupa 3 líneas en la ficha de 148 px.
  - «[ AGREGAR A LA COLECCIÓN ]» deja el «]» solo en otra línea.
- **Captura:** `shots/collections/int-agregar-elegida-iphone12-crtNight.png`
- **Sugerencia:**
  - **Componente compartido.** En `src/ui/primitives/primitives.module.css`, la regla `:root[data-theme='crt'] .button > span:last-child::before/::after`, y en `src/theme/base.css` (líneas 117–120), la equivalente de `.button-link`.
  - Unir los corchetes con un espacio duro (`'[\00a0'` / `'\00a0]'`) y aplicar `text-wrap: balance` a la etiqueta.
  - Otra opción es usar `white-space: nowrap` en etiquetas cortas.

#### COL-15: Al elegir una carta en «Agregar», la pantalla no lleva al formulario
- **Área / pantalla:** agregar, `/coleccion/:collectionId/agregar`
- **Viewports / look / modo:** celulares y iPad vertical. Los resultados ocupan 2 columnas de 148 px en celular y 3 de 218 px en iPad mini.
- **Severidad:** P2
- **Pasos:**
  1. Buscar «Pikachu».
  2. Tocar «Elegir» en el primer resultado.
- **Esperado:** el formulario (Cantidad, Fecha, Lo que pagaste) aparece a la vista y recibe el foco.
- **Observado:**
  - El formulario aparece debajo de hasta 12 resultados.
  - El foco se queda en el botón «Elegida» y no hay desplazamiento.
  - En celular el usuario no ve que algo pasó.
- **Capturas:**
  - `shots/collections/int-agregar-elegida-iphone12-crtNight.png`
  - `shots/collections/int-agregar-elegida-ipadMiniPortrait-classicDay.png`
- **Sugerencia:**
  - En `AddEntryPage.tsx` (`CatalogAdd`), después de `setChosen`, en un `useEffect`: `formRef.current?.scrollIntoView({block:'start', behavior: reduced ? 'auto' : 'smooth'})` y dar foco al encabezado del formulario.
  - Otra opción es mostrar el formulario como hoja inferior en celular.

#### COL-16: El error del formulario «Por enlace» es un texto crudo y no aparece junto al campo
- **Área / pantalla:** agregar, sección «Por enlace»
- **Viewports / look / modo:** todos
- **Severidad:** P2
- **Pasos:**
  1. Escribir un enlace `http://…` y dejar «Nombre» vacío.
  2. Tocar «Agregar por enlace». No se envía nada: la validación es del cliente.
- **Esperado:**
  - Un resumen con «Nombre: escribe el nombre de la carta» que enlace al campo.
  - El error se muestra bajo «Nombre».
  - El `http://` se marca como inválido, porque la ayuda dice «Debe empezar por https://».
- **Observado:**
  - El resumen dice «debe tener al menos 1 caracteres»: mensaje de Zod sin traducir, con un error de concordancia y sin nombrar el campo.
  - El campo `ext-title` no recibe la prop `error`, así que no se marca.
  - El `http://` no se señaló.
  - Lo bueno: el `ErrorSummary` sí recibe el foco.
- **Capturas:**
  - `shots/collections/int-agregar-error-enlace-iphone12-crtNight.png`
  - `shots/collections/int-agregar-error-enlace-ipadMiniPortrait-classicDay.png`
- **Sugerencia:**
  - En `AddEntryPage.tsx` (`ExternalAdd`), pasar `error={errors.title}` (y los de imagen y cantidad) a cada `TextField`.
  - Mapear los mensajes de Zod a textos propios por campo.
  - Validar `https://` en el cliente con el mismo esquema que la ayuda.

#### COL-17: El contraste de la insignia de cantidad (×12, ×3) es insuficiente en classic día
- **Área / pantalla:** binder
- **Viewports / look / modo:** classicDay, todos los viewports
- **Severidad:** P2 (axe `color-contrast`, serio: 3,23:1 con 12 px en negrita)
- **Pasos:** abrir «Mi carpeta 151» en classicDay y mirar las cartas con más de una copia.
- **Esperado:** 4,5:1 o más.
- **Observado:** el texto es `#0D0714` fijo sobre `var(--contrast)` = `#0B6E61`, un verde oscuro en classicDay.
- **Captura:** `shots/collections/muchos-binder-ipadAirLandscape-classicDay.png`
- **Sugerencia:** en `binder.module.css`, `.qty`, usar `color: var(--ink-on-accent)` (blanco sobre `#0B6E61`, unos 6:1) o `background: var(--contrast-fill)`, para que el texto oscuro fijo funcione en todos los looks.

#### COL-18: Riesgo en iOS: el long-press sobre la carta puede abrir el menú de imagen y no el arrastre
- **Área / pantalla:** binder, arrastrar para reordenar o mover a otra carpeta
- **Viewports / look / modo:** iPad y iPhone reales (Safari). No se puede verificar en Chromium.
- **Severidad:** P2 (riesgo)
- **Pasos:** en un iPad real, mantener presionada una carta 220 ms o más para levantarla.
- **Esperado:** se levanta la carta.
- **Observado:**
  - En Chromium con toques CDP el arrastre funciona: aparece la carta fantasma, el riel muestra «Soltar aquí» y cambia el orden. La mutación fue bloqueada por la guardia.
  - Pero `.pocket img` solo declara `-webkit-user-drag:none; user-select:none`, **sin `-webkit-touch-callout: none`**.
  - En iOS, una pulsación larga sobre un `<img>` abre el menú «Guardar imagen / Copiar», que compite con el arrastre de 220 ms y la volteada de 600 ms.
- **Captura:** `shots/collections/int-binder-arrastre-ipadAirLandscape-classicDay.png`
- **Sugerencia:**
  - En `binder.module.css`, añadir `-webkit-touch-callout: none;` en `.pocket` y `.pocket img`.
  - Validar en un iPad físico como parte de la sesión de usabilidad.

#### COL-19: En celular el binder siempre muestra 3 columnas, aunque la carpeta sea de 4×4 o 5×5
- **Área / pantalla:** binder, selector «Bolsillos por página»
- **Viewports / look / modo:** celulares (menos de 560 px)
- **Severidad:** P2
- **Pasos:**
  1. Abrir «Mi carpeta 151» (3×4) en un iphone12.
  2. Ver el selector y la cuadrícula, y mover una carta con las flechas.
- **Esperado:** lo que dice el selector coincide con lo que se ve, y ↑ y ↓ mueven una fila visual.
- **Observado:**
  - `@media (max-width:560px){ .page { grid-template-columns: repeat(3, …) !important } }` fuerza 3 columnas.
  - El selector sigue diciendo «3 × 4» (o «5 × 5»).
  - ↑ y ↓ se mueven según las columnas del dato, no las visibles, así que la carta salta a un lugar inesperado.
  - En 5×5, una página de 25 bolsillos se convierte en una tira de 9 filas.
- **Captura:** `shots/collections/muchos-binder-iphone12-crtNight.png`
- **Sugerencia:**
  - En `BinderPage.tsx`, usar las columnas efectivas (`min(cols, 3)` con `useMediaQuery('(max-width:560px)')`) tanto en el estilo inline como en el manejo de flechas.
  - Mostrar en el selector una nota como «En el celular se ven 3 por fila».
  - Quitar el `!important` de `binder.module.css`.

### P3

#### COL-20: La ayuda del binder habla de arrastrar y del teclado incluso en pantallas táctiles
- **Área / pantalla:** binder
- **Viewports / look / modo:** celulares y iPad
- **Severidad:** P3
- **Observado:**
  - El texto «Arrastra una carta… Con el teclado, Espacio la levanta…» ocupa 4 líneas en celular.
  - No menciona que en pantallas táctiles hay que **mantener presionada** la carta. El arrastre solo se activa tras 220 ms.
- **Captura:** `shots/collections/muchos-binder-iphone12-crtNight.png`
- **Sugerencia:**
  - En `BinderPage.tsx`, con `matchMedia('(pointer: coarse)')`, mostrar «Mantén presionada una carta para moverla o suéltala sobre otra carpeta».
  - Mostrar la ayuda de teclado solo con `(hover: hover)`.

#### COL-21: Hay mucho espacio vacío en la estantería y en el estado vacío
- **Área / pantalla:** carpetas, `/coleccion`
- **Viewports / look / modo:** todos. Lo más notorio es en celular.
- **Severidad:** P3
- **Observado:**
  - `.item { padding-top: 5.5rem }` reserva espacio para las cartas asomadas aunque la carpeta no tenga arte. Por ejemplo, «Promos y extras» queda con una franja vacía.
  - El estado vacío de valentina deja unos 260 px entre el mensaje y «Nueva carpeta».
  - El estado vacío ofrece dos llamadas a la acción que compiten: «Buscar cartas para agregar» y «Crear carpeta».
- **Capturas:**
  - `shots/collections/vacio-coleccion-iphone12-classicDay.png`
  - `shots/collections/coleccion-ipadAirLandscape-classicDay.png`
- **Sugerencia:**
  - En `collections.module.css`, aplicar `padding-top` solo con `.item:has(.peek img)`.
  - Reducir el `gap` de `.shelf` a `var(--space-8)` en pantallas de menos de 720 px.
  - En el estado vacío, quitar el `padding-top` de la ficha «Nueva carpeta».

#### COL-22: Las sugerencias no dicen qué carta es
- **Área / pantalla:** `/actividad/sugerencias`
- **Viewports / look / modo:** todos
- **Severidad:** P3
- **Observado:** la tarjeta dice «1 carta de tu pedido» y ofrece «Agregar a [carpeta]», pero no muestra el nombre ni la imagen de la carta. Para decidir hay que abrir «Ver pedido».
- **Captura:** `shots/collections/sugerencias-iphone12-classicDay.png`
- **Sugerencia:** en `PromptsPage.tsx` (`PromptItem`), mostrar las líneas del pedido: miniatura (`CardArt sm`) y nombre. Si el contrato no las trae, pedir los nombres al backend.

#### COL-23: El selector «Mostrar» del historial ocupa todo el ancho en iPad y escritorio
- **Área / pantalla:** historial
- **Viewports / look / modo:** iPad en horizontal y escritorio. Mide 1148 px de ancho para «Últimos 90 días».
- **Severidad:** P3
- **Captura:** `shots/collections/historial-ipadAirLandscape-classicNight.png`
- **Sugerencia:** en `ValuePages.tsx` (`HistoryPage`), envolver el `Select` en `.filters` con `max-width: 20rem`, o usar el mismo `FxSegment` de «Valor» para ser coherente.

#### COL-24: En el panel la carta se ve en 9rem y no hay vista ampliada
- **Área / pantalla:** binder, panel de carta
- **Viewports / look / modo:** todos. Afecta sobre todo al iPad horizontal, donde las cartas del binder son pequeñas (ver COL-01).
- **Severidad:** P3
- **Observado:**
  - `.panelArt` mide 9rem (144 px). No se puede tocar para ampliarla ni hacer pinch-zoom sobre la carta.
  - Para revisar el estado de la carta o la ilustración, hay que salir a la ficha del catálogo.
- **Captura:** `shots/collections/int-binder-carta-ipadProLandscape-classicNight.png`
- **Sugerencia:** en `BinderPage.tsx` (`CardPanel`), hacer que la imagen abra un `<dialog>` a pantalla completa con la carta a su resolución máxima.

---

## No verificado / descartado

- **Crear carpeta con el nombre vacío:**
  - El botón muestra un spinner y la petición no se completó en la ventana de prueba, por la compilación en frío de `next dev`.
  - No pude confirmar si aparece un mensaje de validación.
  - El input no tiene `required`, así que conviene validarlo en el cliente.
- **Hueco en la fila 3 del binder simulado de 60 cartas en celular:** probablemente es un artefacto del mock, que duplica posiciones. No lo reporto.
- **Arrastre táctil en iphone12 sin efecto:** era un artefacto de la prueba (las coordenadas quedaban fuera de la pantalla porque el binder está bajo el pliegue, ver COL-08).
- **Elementos del barrido descartados:** `.menuList` cerrados fuera de pantalla, `skipLink` y capas `vhs-*` de CRT, y radios de 18 px de `lookPanel` (es el bug conocido 1, del shell).

## Notas para la consolidación

- **`ConfirmDialog` con `id="confirm-title"` fijo** (`src/ui/primitives/ConfirmDialog.tsx`): cualquier pantalla que monte más de uno tendrá el nombre accesible equivocado. Arreglarlo con `useId()` (COL-03).
- **Corchetes de CRT en `.button` y `.button-link`** (`primitives.module.css` y `theme/base.css` 117–120): parten las etiquetas en contenedores angostos y dejan «]» solos. Probablemente se ve en catálogo, mercado y formularios (COL-14).
- **`.linkButton` con `min-height: 2rem` (32 px)** en `src/ui/patterns/patterns.module.css`: es un objetivo táctil P2 en todos los lugares que lo usen (COL-13).
- **`FxSegment` (`src/ui/fx/fx.module.css`):** las etiquetas renderizan con 30 px de alto en classic aunque declaran `--target-min`. Hay que revisar la cascada (COL-12).
- **`ValuationChart` (`src/ui/patterns/ValuationChart.tsx`):**
  - La SVG no tiene ejes ni etiquetas y se estira con `preserveAspectRatio="none"`.
  - En CRT, `AsciiChart` escala la fuente según el número de puntos, hasta unos 2 px en celular.
  - La tabla no tiene contenedor con scroll.
  - Si el historial de precios del catálogo o del mercado usa el mismo componente, va a heredar COL-06, COL-09 y COL-10.
- **Enlaces de texto como acción con `font: var(--type-meta)` sin `min-height`** (`.toolLink`, `.railAll`): miden unos 20 px de alto. Es probable que el mismo patrón se repita en otras features. Propongo una utilidad común `.tapLink { display:inline-flex; align-items:center; min-height: var(--target-min) }`.
- **Menús con `<details>`** (portadas y el `<details>` «Apariencia» del header): no se cierran con Escape ni al tocar fuera (COL-11). El panel Apariencia ya es el bug conocido 1.
- **Shell:** en celular el header se parte en dos filas y la pestaña activa queda cortada («Mi colecc…», «Activida…»). Es el bug conocido 4: se ve en todas las capturas de celular de esta área y no lo reporto aparte. Los radios de 18 px del panel Apariencia corresponden al bug conocido 1.
- **Overflow con el kit corregido:** se repitió en 216 corridas de celular e iPad y hubo 0 px de overflow en todas. `layoutViewportWidth` coincide con el ancho del dispositivo. Los hallazgos de layout de esta área son de superposición o densidad, no de scroll horizontal.
