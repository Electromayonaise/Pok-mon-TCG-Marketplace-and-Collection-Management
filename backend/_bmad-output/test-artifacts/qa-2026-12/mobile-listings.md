# Inspección móvil/iPad: descubrimiento y publicaciones (LST)

- **Área:** descubrimiento (`/cerca`) y publicaciones: el detalle, crear, mis publicaciones y escanear.
- **Fecha:** 2026-12-06.
- **Entorno:**
  - Local, en `http://localhost:4173` (vite preview), con el backend local y el demo seed. Se usó el kit compartido `qa-kit.cjs`.
  - Producción, en `https://tezg-frontend.vercel.app`: solo `/cerca` sin sesión. Como hay 0 publicaciones, ahí solo se ve el estado vacío.
- **Envíos:** no se envió ningún formulario de las personas demo. En `/vender/nueva` se abrió el formulario, se buscó una carta, se pulsó "Publicar" sin carta y se canceló; no salió ningún POST. En `/vender/publicaciones` se abrió el panel de edición y se cerró sin guardar.
- **Inspector:** LST.

## Pantallas cubiertas

| Ruta | Persona | Estado que se ve |
|---|---|---|
| `/cerca` | sin sesión, camila | Filtros, "Más filtros", geolocalización concedida (Medellín) y denegada, filas de resultados, estado vacío ("Ampliar a 10 km"); comparación con producción |
| `/publicacion/:id` | visitante (camila) y sin sesión | Tienda verificada (andres), individual (valentina), pausada por saldo (lucia), lote (wozhp), agotada (cdmdz) |
| `/publicacion/:id` | dueña o dueño (valentina, lucia, mateo) | Aviso de dueña, enlace a "Mis publicaciones"; oculta por moderación (mateo) |
| `/vender/nueva` | valentina | Carta suelta y lote: buscador de carta, campos y "Publicar" sin enviar |
| `/vender/publicaciones` | valentina, mateo | Lista con estados; mateo tiene una publicación "Oculta por moderación"; panel de edición |
| `/vender/escanear` | valentina | Sin cámara (fallback de subir archivo) y con cámara falsa de Chromium (visor y "Tomar foto") |

## Matriz corrida

- **Barrido automático (`kit.check`):** 17 combinaciones de pantalla y persona, en 10 vistas y en los 4 looks de `kit.CORE_LOOKS`. Son 680 filas.
- **Overflow repetido con el kit corregido** (el ancho se mide contra el dispositivo): 18 combinaciones, en los 3 celulares y los 6 iPads, con crtNight y classicDay. Son 324 filas y **ninguna tiene overflow**.
- **Interacción, en celular e iPad:**
  - El buscador de carta de `/vender/nueva` (clic en "Buscar" y Enter) y "Publicar" sin carta.
  - El panel de edición de "Mis publicaciones".
  - "Más filtros" en `/cerca`.
  - La geolocalización concedida y denegada.
  - La cámara falsa (`--use-fake-device-for-media-stream`) y el fallback sin cámara.
- **Teclado y foco:** recorrido con Tab en desktop1280 (crtNight y classicDay) y en ipadAirPortrait (classicNight), en `/cerca`, en el detalle y en `/vender/nueva`.
- **axe (WCAG 2.2 AA en `<main>`):** las pantallas del área, en iphone12 crtNight y en desktop1280 classicDay.
- **Capturas:** 39 en `shots/listings/`.
- **JSON crudo:** queda en el scratchpad (`qa-listings/sweep.json`, `overflow.json`, `inter2-*.json`), no en el repo.

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 1 |
| P1 | 4 |
| P2 | 10 |
| P3 | 6 |

**Top 3:**

1. **LST-01 (P0):** en `/vender/nueva` no se puede publicar. El buscador de carta es un `<form>` dentro de otro `<form>`. "Buscar" o Enter hacen un GET nativo a `/vender/nueva?`, que recarga la página y borra la búsqueda. Así nunca aparece una carta para elegir.
2. **LST-02 (P1):** a una publicación oculta por moderación nunca se le muestra el motivo a su dueño. "Mis publicaciones" dice que "el motivo está en el detalle", pero el detalle muestra "Esta publicación ya no está disponible".
3. **LST-05 (P1):** en `/vender/escanear`, el selector de archivo es el `<input type=file>` nativo: mide 21 px de alto, no tiene estilo y está en inglés ("Choose File / No file chosen"). Es la única salida cuando no hay cámara.

**Lo que está bien:**

- Ningún overflow horizontal en celulares ni en iPads, en ninguno de los dos looks.
- axe da 0 violaciones en CRT y en classic.
- El foco es visible (contorno de 2 px) en los tres looks probados, y el orden de Tab es lógico.
- Producción y local muestran el mismo estado vacío en `/cerca`.
- La geolocalización concedida filtra bien.
- La publicación pausada se ve bien desde la dueña ("Pausada: la tienda está recargando su saldo" más el aviso de dueña).
- El panel de edición de "Mis publicaciones" abre bien en celular.

## Hallazgos

### LST-01 · P0 · El buscador de carta de "Nueva publicación" recarga la página y no se puede publicar

- **Ruta:** `/vender/nueva`, pestañas "Carta suelta" y "Lote".
- **Vista, look y modo:** todas las vistas y todos los looks (probado en iphone12 classicDay, phone360, ipadMiniPortrait y ipadAirLandscape crtNightFx0).
- **Pasos:**
  1. Entrar como valentina a `/vender/nueva`.
  2. Escribir "Pikachu" en "Carta".
  3. Pulsar "Buscar", o Enter.
- **Esperado:** la lista de resultados aparece debajo y se puede elegir una carta para seguir con precio, estado y "Publicar".
- **Observado:**
  - El navegador navega a `/vender/nueva?` (un GET nativo) y la página se recarga.
  - El campo vuelve a quedar vacío y salen 0 resultados.
  - En el DOM, `document.querySelectorAll('form form').length === 1`.
  - Sin carta, "Publicar" no hace nada (ver LST-12), así que **no hay forma de crear una publicación desde la web**.
  - "Escanear" no sufre esto: ahí el `CardPicker` no está dentro de un `<form>`.
- **Captura:** `shots/listings/vender-nueva-buscar-recarga-iphone12-classicDay.png`.
- **Arreglo:**
  - El problema está en `src/features/selling/SellingPages.tsx`: `CardPicker` (líneas 71-94) pinta su propio `<form role="search">`, y `SingleForm` (≈115) y `BundleForm` (≈151) lo meten dentro de su `<form>`. El HTML no permite formularios anidados: el navegador descarta el `<form>` interior, y el botón "Buscar" termina enviando el exterior por GET, sin pasar por el `onSubmit` de React.
  - Opción 1: que `CardPicker` pinte un `<div role="search">`, con `<Button type="button" onClick={buscar}>`, y que el `TextField` haga `onKeyDown` de Enter con `preventDefault()` más la búsqueda.
  - Opción 2: sacar el picker fuera del `<form>` de publicación.
  - Conviene una prueba de Vitest o Playwright que haga "Buscar" dentro de `/vender/nueva` y espere resultados sin navegar.

### LST-02 · P1 · A una publicación oculta por moderación nunca se le muestra el motivo a su dueño

- **Ruta:** `/vender/publicaciones` y `/publicacion/:id` (mateo, en su publicación oculta).
- **Vista, look y modo:** todas las vistas (capturas en iphone12 crtNight y classicDay).
- **Pasos:**
  1. Entrar como mateo a `/vender/publicaciones`.
  2. Leer el banner de la publicación "Oculta por moderación".
  3. Abrir el detalle.
- **Esperado:** el motivo de la decisión de moderación y una salida (corregir o apelar), sea en la lista o en el detalle.
- **Observado:**
  - El banner dice "Un administrador ocultó esta publicación; el motivo está en el detalle." con "¿Por qué?".
  - El detalle, abierto por el propio dueño, muestra "No disponible · Esta publicación ya no está disponible", sin motivo.
  - `ListingPage.tsx` nunca pinta `l.decision`.
  - Así, el dueño no tiene manera de saber por qué se ocultó.
- **Capturas:** `shots/listings/vender-pubs-mateo-iphone12-crtNight.png` y `shots/listings/pub-oculta-duena-iphone12-classicDay.png`.
- **Arreglo:**
  - Opción 1: que el backend devuelva al dueño su propia publicación oculta, con `decision`, y que `src/features/listings/ListingPage.tsx` la pinte con `ExplainabilityBanner` cuando `isOwner && state === 'Hidden'`.
  - Opción 2: mostrar el motivo directamente en la fila de "Mis publicaciones" (`MyListing`, `SellingPages.tsx`).
  - En los dos casos hay que corregir el texto de `ListingHidden` en `backend/src/shared-kernel/messages.generated.ts:71` para que apunte adonde de verdad está el motivo.

### LST-03 · P1 · Los títulos de las publicaciones y el enlace al vendedor son objetivos de 17-19 px

- **Rutas:**
  - `/cerca`: el título de cada `ListingRow`.
  - `/vender/publicaciones`: el título de cada `MyListing`.
  - `/publicacion/:id`: el enlace al vendedor en `SellerBlock`.
- **Vista, look y modo:** celular e iPad, todos los looks.
- **Pasos:** medir la caja del enlace (es el objetivo principal de cada fila).
- **Esperado:** al menos 24 px, y mejor 44 px (`--target-min`).
- **Observado:**
  - Los títulos de fila miden 19 px de alto.
  - El enlace al vendedor mide 17 px.
  - Es el único enlace de cada fila: lo demás (arte, precio, etiquetas) no es clicable.
- **Captura:** `shots/listings/cerca-iphone12-crtNight.png`.
- **Arreglo:** en `src/ui/patterns/listing.module.css` hay dos caminos:
  - Hacer clicable toda la fila con `.row { position: relative }` y `.title a::after { content: ''; position: absolute; inset: 0 }`. Es el mismo patrón que ya usa `.tileLink`.
  - O bien `.title a { display: inline-block; min-height: var(--target-min); padding-block: .5rem }`.
  - Para `SellerBlock` sirve lo mismo, o un `min-height` en su enlace.

### LST-04 · P1 · Las casillas de verificación miden 20 px

- **Rutas:** `/cerca`, en "Más filtros" (7 casillas), y `/vender/nueva`, en "Abierta a intercambios".
- **Vista, look y modo:** todas las vistas y todos los looks.
- **Pasos:** abrir "Más filtros" y medir los `input[type=checkbox]`.
- **Esperado:** al menos 24 px.
- **Observado:** cada casilla es de 20 × 20 px. La etiqueta clicable lo compensa en parte, pero la casilla es el objetivo visible y queda bajo el mínimo.
- **Captura:** `shots/listings/cerca-masfiltros-iphone12-crtNight.png`.
- **Arreglo:** en `src/ui/primitives/controls.module.css`, cambiar `.checkbox { width: 1.25rem; height: 1.25rem }` por `1.5rem`, o dar a `.checkField` un `min-height: var(--target-min)` con `align-items: center`. Es un componente compartido (`Checkbox`), así que el arreglo alcanza otras áreas.

### LST-05 · P1 · Escanear: el selector de archivo es el input nativo de 21 px, en inglés

- **Ruta:** `/vender/escanear`.
- **Vista, look y modo:** todas las vistas y todos los looks, con y sin cámara.
- **Pasos:**
  1. Entrar como valentina a `/vender/escanear`.
  2. Sin permiso de cámara, se ve el fallback "Tomar o subir una foto".
  3. Con la cámara falsa, se ve el visor más "Tomar foto" y "O sube una foto".
- **Esperado:** un botón con el estilo de la app, de al menos 44 px y con el texto en español.
- **Observado:**
  - El `<input type=file>` está crudo: mide 253 × 21 px, tiene letra de 13,33 px y dice "Choose File / No file chosen".
  - La etiqueta ("Tomar o subir una foto" / "O sube una foto") es solo texto en negrita, sin aspecto de botón.
  - Sin cámara, es la única acción de la pantalla.
  - Con la cámara falsa, el visor y "TOMAR FOTO" funcionan bien.
- **Capturas:** `shots/listings/vender-escanear-iphone12-crtNight.png` (sin cámara) y `shots/listings/vender-escanear-camara-iphone12-crtNight.png` (con cámara falsa).
- **Arreglo:** en `src/features/selling/scan.module.css`:
  - Dar a `.fileLabel` el aspecto de botón: `display: inline-flex; align-items: center; min-height: var(--target-min); padding-inline: 1rem; border: …`, igual que `.button`.
  - Ocultar el input de forma accesible (`.visually-hidden`, que sigue enfocable), con un `:focus-within` visible en la etiqueta.
  - Mostrar el nombre del archivo elegido en español.

### LST-06 · P2 · El `<summary>` de "Más filtros" mide 25 px

- **Ruta:** `/cerca`.
- **Vista, look y modo:** todas.
- **Esperado:** 44 px.
- **Observado:** el `summary` mide 25 px de alto. Supera el mínimo de 24, pero queda corto para el dedo.
- **Captura:** `shots/listings/cerca-masfiltros-ipadMiniPortrait-classicDay.png`.
- **Arreglo:** en el CSS del filtro de `NearbyPage`, `summary { min-height: var(--target-min); display: flex; align-items: center }`.

### LST-07 · P2 · El detalle de un lote no dice qué cartas trae ni muestra arte

- **Ruta:** `/publicacion/wozhp…` (lote).
- **Vista, look y modo:** todas (captura en iphone12 classicDay).
- **Esperado:** la lista de cartas del lote, con miniaturas, como mínimo la misma información que la fila de `/cerca`.
- **Observado:** la fila de `/cerca` dice "Squirtle · Bulbasaur · Charmander". El detalle solo muestra el título, el precio y los CTA, sin arte ni componentes.
- **Captura:** `shots/listings/pub-lote-iphone12-classicDay.png`.
- **Arreglo:** en `ListingPage.tsx`, cuando `kind === 'Bundle'`, pintar la lista de componentes con un `CardArt sm` cada uno. Si el DTO del detalle no trae los componentes, hay que agregarlos al contrato (ver LST-15).

### LST-08 · P2 · En iPad horizontal y en escritorio, el detalle es una columna de 36rem pegada a la izquierda

- **Ruta:** `/publicacion/:id`.
- **Vista, look y modo:** ipadAirLandscape, ipadProLandscape y desktop1280, todos los looks.
- **Esperado:** el arte al lado de la información, o la columna centrada.
- **Observado:** `.narrow` limita a 36rem y alinea a la izquierda, así que unos 2/3 de la pantalla quedan vacíos.
- **Captura:** `shots/listings/pub-tienda-ipadAirLandscape-crtNightFx0.png`.
- **Arreglo:** en `ListingPage.tsx` y su CSS, usar una rejilla de 2 columnas a partir de 860 px (`grid-template-columns: minmax(14rem, 1fr) 2fr`), o como mínimo `margin-inline: auto` en `.narrow`.

### LST-09 · P2 · En celular, la fila de publicación aprieta el texto

- **Ruta:** `/cerca`, en `ListingRow`.
- **Vista, look y modo:** phone360 e iphone12, todos los looks.
- **Esperado:** el título, el precio y las etiquetas legibles en 2 o 3 líneas.
- **Observado:**
  - El arte ocupa 7rem fijos y la columna de texto queda angosta.
  - "Se puede comprar en TEZG" se parte en 3 líneas.
  - Las etiquetas se parten por dentro.
- **Capturas:** `shots/listings/cerca-iphone12-crtNight.png` y `shots/listings/cerca-geo-concedida-iphone12-classicDay.png`.
- **Arreglo:** en `src/ui/patterns/listing.module.css`, dentro de `@media (max-width: 480px)`, bajar el arte a 4.5-5rem y añadir `.tag { white-space: nowrap }`.

### LST-10 · P2 · En CRT, los títulos de fila se ven más pequeños que el precio

- **Rutas:** `/cerca` y `/vender/publicaciones`.
- **Vista, look y modo:** todas, con crt.
- **Esperado:** el título como el texto más prominente de la fila.
- **Observado:** el `h3` usa la fuente pixel de CRT a `1rem` (`base.css`), con `.title` a 1.0625rem. La fuente pixel rinde visualmente más chica que la meta y el precio, así que la jerarquía queda invertida.
- **Capturas:** `shots/listings/vender-pubs-mateo-ipadAirLandscape-crtNightFx0.png` y `shots/listings/cerca-titulos-crt-desktop1280-crtNight.png`.
- **Arreglo:** `:root[data-theme='crt'] .title { font-size: 1.25rem }` en `listing.module.css`. También se puede ajustar el `h3` de CRT de forma global en `src/theme/base.css`.

### LST-11 · P2 · Las pestañas de "Vender" se apilan en 3 filas en celular

- **Rutas:** `/vender/nueva`, `/vender/publicaciones` y `/vender/escanear`.
- **Vista, look y modo:** phone360 e iphone12.
- **Observado:** la `TabNav` envuelve sus enlaces (`.tabs ul { flex-wrap: wrap }`) y ocupa 3 filas antes del contenido.
- **Captura:** `shots/listings/vender-nueva-phone360-classicDay.png`.
- **Arreglo:** en `src/ui/primitives/controls.module.css`, `.tabs ul { flex-wrap: nowrap; overflow-x: auto; scroll-snap-type: x proximity }`, con un indicador de desplazamiento. Es un componente compartido.

### LST-12 · P2 · "Publicar" sin carta no hace nada

- **Ruta:** `/vender/nueva`.
- **Vista, look y modo:** todas.
- **Pasos:** llenar el precio sin elegir carta y pulsar "Publicar".
- **Esperado:** un error en el `ErrorSummary` ("Elige una carta") y el foco en el buscador.
- **Observado:** 0 POST, ningún mensaje, y el foco se queda en "Publicar". La causa es `if (!card) return;` en `SingleForm`.
- **Captura:** `shots/listings/vender-nueva-iphone12-crtNight.png`.
- **Arreglo:** en `SellingPages.tsx`, en `SingleForm` (y lo mismo en `BundleForm` cuando no hay cartas), agregar un issue local al `ErrorSummary` y enfocar el picker.

### LST-13 · P2 · En CRT, el texto del héroe sobre el fondo Topography cuesta leerlo

- **Rutas:** `/cerca` y `/vender/*` (la banda de héroe).
- **Vista, look y modo:** celular, crtNight.
- **Observado:** las líneas del fondo cruzan el párrafo del héroe, y el contraste cae visualmente aunque axe lo dé por bueno.
- **Captura:** `shots/listings/cerca-iphone12-crtNight.png`.
- **Arreglo:** dar a `.heroBand p` un fondo semitransparente (`background: color-mix(in oklab, var(--bg) 80%, transparent)`) o bajar la opacidad del Topography detrás del texto.

### LST-14 · P2 · El aviso de geolocalización denegada no se anuncia

- **Ruta:** `/cerca`.
- **Vista, look y modo:** todas.
- **Pasos:** denegar el permiso de ubicación.
- **Observado:** el mensaje aparece en un `<p className={styles.meta}>`, sin `role="status"` ni `aria-live`, así que el lector de pantalla no lo anuncia.
- **Captura:** `shots/listings/cerca-geo-denegada-iphone12-crtNight.png`.
- **Arreglo:** en `src/features/discovery/NearbyPage.tsx`, ponerle `role="status"` (o usar el `Banner` informativo).

### LST-15 · P2 · El detalle no muestra el estado de la carta, la descripción, la ciudad ni las fotos

- **Ruta:** `/publicacion/:id`.
- **Observado:** el vendedor llena "Estado" y "Descripción" en `/vender/nueva`, pero el detalle no los muestra. Tampoco hay ciudad o distancia, ni galería. El contrato `ListingDetailDTO` no trae esos campos, así que el comprador decide sin el dato más importante para una carta usada.
- **Captura:** `shots/listings/pub-individual-iphone12-crtNight.png`.
- **Arreglo:** agregar `condition`, `description`, `city` o distancia y las fotos al DTO del detalle (backend y contrato), y pintarlos en `ListingPage.tsx`.

### LST-16 · P3 · La tienda verificada dice solo "Tienda" en el detalle

- **Ruta:** `/publicacion/:id` (andres).
- **Observado:** la lista dice "Tienda verificada" y el detalle solo "Tienda".
- **Captura:** `shots/listings/pub-tienda-iphone12-crtNight.png`.
- **Arreglo:** usar la misma etiqueta en `SellerBlock`.

### LST-17 · P3 · "1 disponibles"

- **Ruta:** `/vender/publicaciones`.
- **Observado:** el texto `{n} disponibles` no tiene singular.
- **Arreglo:** pluralizar en `MyListing` (`n === 1 ? 'disponible' : 'disponibles'`).

### LST-18 · P3 · Una publicación agotada no ofrece ninguna salida

- **Ruta:** `/publicacion/cdmdz…`.
- **Observado:** dice "Agotada", sin CTA ni sugerencia.
- **Arreglo:** añadir un enlace a "Ver otras publicaciones de esta carta" o al vendedor.

### LST-19 · P3 · Los selectores de filtro tienen anchos desiguales y el texto va en singular

- **Ruta:** `/cerca`.
- **Observado:** los `select` tienen anchos dispares en iPad. La explicación del orden dice "Ordenamos esta publicación…" encima de una lista, y ese texto viene del servidor.
- **Captura:** `shots/listings/cerca-ipadMiniPortrait-classicNight.png`.
- **Arreglo:** rejilla de columnas iguales en los filtros; corregir el texto en el catálogo de mensajes.

### LST-20 · P3 · "Mis publicaciones" no tiene miniaturas

- **Ruta:** `/vender/publicaciones`.
- **Observado:** las filas son solo texto, y cuesta reconocer cada carta.
- **Captura:** `shots/listings/vender-pubs-mateo-phone360-classicDay.png`.
- **Arreglo:** añadir un `CardArt sm` en `MyListing`.

### LST-21 · P3 · El dueño ve su detalle sin acciones directas, y los CTA tienen anchos desiguales

- **Ruta:** `/publicacion/:id` (como dueña o dueño).
- **Observado:**
  - Solo hay un enlace a "Mis publicaciones", sin acciones directas como pausar o editar.
  - En celular, los CTA del visitante se apilan con anchos distintos.
- **Captura:** `shots/listings/pub-duena-iphone12-crtNight.png`.
- **Arreglo:** acciones de dueño en línea; los CTA a `width: 100%` en celular.

## Notas para la consolidación

- **Componentes compartidos sospechosos:**
  - **Formulario anidado** (LST-01): `CardPicker` mete un `<form>` dentro de otro. Conviene buscar el mismo patrón en otras áreas (`grep -n "<form" src` y revisar los componentes con `role="search"` que se usen dentro de formularios).
  - **`Checkbox` / `.checkbox`** (LST-04), en `controls.module.css`: mide 20 px en toda la app.
  - **`TabNav` / `.tabs`** (LST-11): se envuelve en varias filas en celular.
  - **Objetivos de enlaces de texto** (LST-03): los títulos de fila y los enlaces en línea miden 17-19 px. El patrón `::after` de `.tileLink` ya resuelve esto en otros lados.
  - **`ListingRow` / `CardArt sm`** en celular (LST-09), y el tamaño del `h3` en CRT (LST-10), que afecta a todas las listas con títulos `h3`.
  - **Diseño `.narrow` de los detalles** (LST-08): una columna pegada a la izquierda en pantallas anchas.
  - **`<input type=file>` crudo** (LST-05), en `ScanPage` / `CameraCapture`. Hay que revisar si la solicitud de tienda u otras subidas usan el mismo input sin estilo.
- **Contrato y backend:**
  - LST-02: devolver al dueño su publicación oculta con la decisión, y corregir el texto `ListingHidden`.
  - LST-15: `ListingDetailDTO` no trae el estado, la descripción, la ciudad ni las fotos.
  - LST-07: los componentes del lote en el detalle.
- **Ya reportados por otros, vistos también aquí pero no repetidos:**
  - El header de varias filas y truncado en celular ("Mi colecc", "Activ").
  - El panel Apariencia.
  - Los corchetes de CRT en `.button`.
  - El footer.
- **Zoom de iOS:** solo el `<input type=file>` tiene letra de menos de 16 px (13,33 px). No abre el teclado, así que no provoca zoom, y quedó dentro de LST-05. Los `TextField` y `select` del área miden 16 px o más.
- **Producción:** `/cerca` sin sesión muestra el mismo estado vacío que en local, porque hay 0 publicaciones. No se pudo comparar ni el detalle ni las filas.
