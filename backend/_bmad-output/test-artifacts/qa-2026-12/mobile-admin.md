# QA móvil / iPad: área admin

- **Área:** admin (prefijo `ADM`)
- **Fecha:** 2026-12-06
- **Entorno:** preview local `http://localhost:4173` y backend local en 3000, con los datos demo
- **Persona:** admin (`as: 'admin'`) en todas las pantallas

## Pantallas cubiertas

| Ruta | Persona | Notas |
|---|---|---|
| `/admin` (índice, redirige a `solicitudes`) | admin | |
| `/admin/solicitudes` | admin | cola con 1 solicitud (Tienda Pokeparadise, Bogotá) |
| `/admin/solicitudes/hle67v5lvbr3f1u0e0c6lkfo` | admin | laura, en revisión. Se abrieron los diálogos de Aprobar y Rechazar y se cancelaron |
| `/admin/solicitudes/dqooo9iifaijvwsry2aogr57` · `q9k9ulrr5lggtd9jian0mjkz` · `qqckash5unrr3m532k2xy049` | admin | felipe (rechazada), andres y lucia (aprobadas); solo en CRT noche |
| `/admin/recargas` | admin | 1 recarga pendiente (lucia, BB-55002). El diálogo de rechazo se abrió y se canceló |
| `/admin/moderacion` (+ búsqueda «a») | admin | 6+ reseñas, entre ellas la oculta de mateo. El diálogo «Ocultar» se abrió y se canceló. Se probó la validación del formulario de publicación con un id inválido |
| `/admin/catalogo` y `/admin/catalogo/entregas` | admin | no se pulsó «Ejecutar ingesta» ni «Traer la TRM» |
| `/admin/comisiones` (+ libro de la tienda `demoandresx0000000000000`) | admin | «Programar» solo con la fecha vacía (el envío falla en el cliente; ver ADM-05) |
| `/admin/cuentas` (+ capacidades de andres y pedidos por tienda) | admin | solo consultas |
| `/admin/auditoria` | admin | |
| `/admin/politicas` | admin | solo validación (formulario vacío); no se guardó nada |

## Matriz ejecutada

- **Barrido automático (`kit.check`):**
  - 10 viewports: phone360, iphone12, phone414, iPad mini, Air y Pro (vertical y horizontal) y desktop1280.
  - 4 looks: crtNight, crtNightFx0, classicDay y classicNight.
  - 16 pantallas y estados, con 590 mediciones.
- **Repetición del overflow con el kit corregido:**
  - Mide contra el ancho del dispositivo.
  - 9 viewports de celular e iPad × crtNight/classicDay × 16 pantallas, con 279 mediciones.
  - Resultado: **0 px de overflow horizontal de página en todas**.
- **Medición de tablas:** ancho de cada `table` frente a su `.tableWrap` en todos los viewports.
- **Interacción:**
  - Diálogos de confirmación: abrir, Escape, Cancelar y retorno del foco.
  - Validación de los formularios de moderación, políticas y comisiones.
  - Orden de tabulación y foco visible.
  - axe-core en las pantallas con datos.
- **Capturas:** 31, en `shots/admin/`.

**Nada mutó datos.** No se confirmó ninguna aprobación, rechazo, ocultación, ingesta, TRM, tarifa ni política.

Efecto colateral que conviene saber: abrir `solicitudes/:id` llama a `verification.getApplicationForReview`, que queda auditado. Los barridos agregaron unas 70 filas a «Lecturas de identidad legal» del entorno local.

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 2 |
| P2 | 5 |
| P3 | 6 |

**Los 3 problemas más serios:**

1. **ADM-01 (P1):** en iPad a 1024 px (mini horizontal, Pro vertical) con look CRT, la tabla «Lecturas» de Auditoría corta la columna «Campos» en el borde. El scroll contenido no tiene ninguna pista visual.
2. **ADM-02 (P1):** en iPad horizontal, el único acceso a la revisión de una solicitud es el enlace de texto «Tienda Pokeparadise» de la cola, con 17–19 px de alto.
3. **ADM-03 (P2):** en celular, las tablas apiladas de Auditoría, Políticas y Cuentas son más anchas que su contenedor por los `<code>` largos que no se parten. Se cortan textos, ids y hasta los botones «[ DESACTIVAR ]».

**Lo que funciona bien:**

- Ninguna página desborda horizontalmente en celular ni en iPad.
- No hay inputs que provoquen zoom en iOS (todos a 16 px).
- No hay errores de página al cargar.
- Los diálogos de confirmación caben en todos los viewports, con botones de 44 px. El foco va al primer control, Escape cierra y devuelve el foco al botón que abrió el diálogo.
- El foco es visible (outline de 2 px) en los cuatro looks.
- El rail del admin funciona en touch (enlaces de 44 px).
- La moderación de emergencia es usable en celular: buscar, abrir «Ocultar» y confirmar caben sin zoom. Por eso no hay hallazgos P1 de celular.

---

## Hallazgos

### ADM-01 · P1 · Auditoría, tabla «Lecturas»: la columna «Campos» queda cortada a 1024 px

- **Dónde:** `/admin/auditoria`, sección «Lecturas de identidad legal».
- **Viewports:**
  - Ocurre en iPad mini horizontal (1024×768) e iPad Pro vertical (1024×1366), en crtNight y crtNightFx0.
  - En clásico a 1024 el margen es mínimo.
  - **No ocurre** en iPad Air horizontal (1180), iPad Pro horizontal (1366) ni desktop1280.
  - Por debajo de 1024 la tabla se apila (ver ADM-03).
- **Pasos:** entrar como admin, abrir Auditoría y bajar a «Lecturas».
- **Esperado:** las cuatro columnas caben, o se nota que hay más contenido a la derecha.
- **Observado:**
  - La tabla mide 813 px dentro de un contenedor de 744 px, porque el rail de 14rem y el contenido comparten 1024 px.
  - `verification.getApplicationForReview` no se parte, y «Campos» queda en «type, number, documen…».
  - El resto solo se alcanza deslizando dentro de la tabla, sin sombra ni barra visible.
- **Captura:** `shots/admin/auditoria-lecturas-ipadMiniLandscape-crtNight.png`
- **Arreglo:**
  - En `src/ui/patterns/patterns.module.css` (DataTable compartido): `.table td, .table td code { overflow-wrap: anywhere; }`.
  - Señal de scroll en `.tableWrap`, por ejemplo con `background: linear-gradient(...) local, radial-gradient(...) scroll` (sombras de scroll).
  - En `src/app/layouts/layouts.module.css`, de 1024 a 1279 px: `.sectionBody { grid-template-columns: 11rem minmax(0, 1fr) }`.

### ADM-02 · P1 · Cola de solicitudes: el enlace a la revisión mide 17–19 px de alto en iPad horizontal

- **Dónde:** `/admin/solicitudes` (cola) y, de paso, el enlace de Instagram en los datos de `solicitudes/:id`.
- **Viewports:**
  - Ocurre de 1024 px en adelante, cuando la tabla deja de apilarse: iPad mini y Pro en horizontal, iPad Air horizontal y desktop. Pasa en todos los looks.
  - Medidas: 213×19 en CRT y 150×17 en clásico.
  - En celular e iPad vertical (tabla apilada) mide 25 px de alto; eso es P2 y entra en ADM-06.
  - El enlace de Instagram de la revisión mide 17–19 px en tablet y desktop.
- **Pasos:** abrir Solicitudes en iPad horizontal y tocar el nombre de la tienda.
- **Esperado:** objetivo de al menos 44 px de alto, o un botón «Revisar» explícito.
- **Observado:**
  - El nombre de la tienda, como texto enlazado de una línea, es **el único camino** a la revisión, que es la tarea principal del admin.
  - Por la regla del brief (menos de 24 px = P1).
  - Es una instancia del hallazgo compartido de «enlaces de texto en filas de 17-19 px». Aquí pesa más porque no hay otra acción en la fila.
- **Captura:** `shots/admin/solicitudes-ipadAirLandscape-crtNight.png`
- **Arreglo:**
  - En `patterns.module.css`: `.table td a { display: inline-flex; align-items: center; min-height: var(--target-min); }`.
  - Alternativa: en `AdminPages.tsx` (cola), una columna «Acción» con `ButtonLink` «Revisar».

### ADM-03 · P2 · Tablas apiladas en celular: los `<code>` largos ensanchan la tarjeta y cortan el contenido dentro del scroll

- **Dónde:**
  - `/admin/auditoria`: «Lecturas», procedimiento `verification.getApplicationForReview`.
  - `/admin/politicas`: «Motivos», código `ExternalPresenceUnverified`.
  - `/admin/cuentas`: «Capacidades» (`canReceiveInAppMessages…`) e ids de «Pedidos».
- **Viewports:** phone360, iphone12 y phone414, en todos los looks; peor en CRT, por la fuente más ancha.
  - Auditoría: tabla de 461 px frente a contenedores de 328, 358 y 382 px.
  - Políticas: 390 frente a 358 en iphone12 CRT.
  - Cuentas, capacidades: 424 frente a 358 en CRT y 346 frente a 328 en clásico 360.
  - Cuentas, pedidos: 355 frente a 328.
  - **No ocurre** en iPad vertical (768–1023), donde la tarjeta apilada tiene sitio, ni con la página en sí: la página no desborda, porque el `.tableWrap` contiene el scroll.
- **Pasos:** en iphone12, abrir Políticas o Auditoría.
- **Esperado:** cada tarjeta cabe en el ancho y los valores largos se parten.
- **Observado:**
  - Todas las tarjetas de la tabla quedan tan anchas como la fila más ancha.
  - En Políticas se cortan el texto para la tienda («Los datos que ingre…»), la política («Puede volver en 7 d…») y el borde derecho de los botones «[ DESACTIVAR ]».
  - En Auditoría se cortan la fecha, el procedimiento y los campos.
  - En CRT, la etiqueta «Procedimiento» es más ancha que la columna de 9rem y choca con su valor.
- **Capturas:**
  - `shots/admin/politicas-iphone12-crtNight.png`
  - `shots/admin/auditoria-iphone12-crtNight.png`
  - `shots/admin/auditoria-phone360-classicDay.png`
  - `shots/admin/cuentas-resultados-iphone12-crtNight.png`
  - `shots/admin/cuentas-resultados-phone360-classicDay.png`
- **Arreglo** (DataTable compartido, `src/ui/patterns/patterns.module.css`, bloque `@media (max-width:1023px)` de `.stacking`):
  - `.stacking td { grid-template-columns: minmax(6rem, 9rem) minmax(0, 1fr); column-gap: var(--space-3); }`
  - `.stacking td, .stacking td code { overflow-wrap: anywhere; min-width: 0; }`
  - `.stacking td::before { overflow-wrap: anywhere; }`, para que la etiqueta no invada el valor.

### ADM-04 · P2 · El rail del admin ocupa media primera pantalla en celular

- **Dónde:** todas las rutas `/admin/*` (`SectionLayout`, `nav.rail` con 9 enlaces).
- **Viewports:**
  - iphone12 CRT: el rail se parte en 5 filas (unos 236 px) y el `h1` empieza en y≈397 de 844.
  - phone360 clásico: 140 px, con el `h1` en y≈301.
  - iPad mini vertical (768): 2 filas, con el `h1` en y≈329, bajo la cabecera del shell.
  - **No ocurre** de 1024 px en adelante, donde el rail pasa a columna lateral.
  - Touch: funciona; los enlaces miden 44 px.
- **Pasos:** abrir cualquier pantalla del admin en celular.
- **Esperado:** navegación de sección compacta, de una sola fila con scroll horizontal o un selector, para que el contenido aparezca en la primera pantalla.
- **Observado:**
  - Es el mismo patrón que el `TabNav` apilado ya reportado, pero en otro componente: `SectionLayout` y `.rail` en `layouts.module.css`.
  - El arreglo de `TabNav` no lo cubre.
- **Capturas:** `shots/admin/solicitudes-iphone12-crtNight.png`, `shots/admin/solicitudes-phone360-classicDay.png`, `shots/admin/solicitudes-ipadMiniPortrait-classicNight.png`
- **Arreglo:** en `src/app/layouts/layouts.module.css`, bajo `@media (max-width: 1023px)`:
  - `.rail ul { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; mask-image: linear-gradient(to right, #000 85%, transparent); }`, igual que `.nav ul` del shell.
  - Alternativa: un `<details>` o `<select>` «Secciones del admin».
  - Conviene unificarlo con el arreglo de `TabNav`.

### ADM-05 · P2 · Comisiones, «Programar» con la fecha vacía: excepción sin ningún aviso

- **Dónde:** `/admin/comisiones`, formulario «Programar tarifa».
- **Viewports:** todos (es lógica, no layout). Confirmado en iphone12 y desktop1280.
- **Pasos:** dejar «Vigente desde» vacía o incompleta y pulsar «Programar».
- **Esperado:** error en línea, como «Indica la fecha de vigencia», o que el navegador bloquee el envío con `required`.
- **Observado:**
  - `RangeError: Invalid time value` sin capturar, lanzado por `new Date(from).toISOString()` en el `onSubmit`.
  - No aparece banner ni mensaje; el botón no hace nada visible.
  - En celular, donde el selector de fecha nativo es más fácil de dejar a medias, el admin no sabe qué falló.
- **Captura:** sin captura; no hay estado visual que mostrar. Evidencia en la consola de `interact.log` del scratchpad.
- **Arreglo:** en `src/features/admin/AdminPages.tsx`, línea ~366 (`CommissionsPage`):
  - Poner `required` en el input de fecha.
  - Validar `from` y `Number(rate)` antes de construir el payload, con un error en línea si no hay valor (`const d = new Date(from); if (Number.isNaN(d.getTime())) { setError(...); return; }`).

### ADM-06 · P2 · Enlaces de acción de 25 px en tablas y en catálogo

- **Dónde:**
  - Cola, en modo apilado: «Tienda Pokeparadise».
  - Recargas: «Ver tienda».
  - Moderación, filas de reseñas: «Ver perfil».
  - `/admin/catalogo`: enlace «Entregas fallidas» de la fila de acciones.
- **Viewports:**
  - Celular e iPad vertical: 25 px de alto, en todos los looks.
  - A 1024 px, «Ver perfil» y «Ver tienda» se parten en 2 líneas (35×42 y 44×42).
- **Pasos:** abrir Recargas o Moderación (búsqueda «a») en iphone12.
- **Esperado:** al menos 44 px de alto.
- **Observado:** 25 px, de 24 a 43 px según la regla del brief (P2).
- **Capturas:** `shots/admin/recargas-iphone12-crtNight.png`, `shots/admin/moderacion-busqueda-iphone12-crtNight.png`, `shots/admin/catalogo-iphone12-crtNight.png`
- **Arreglo:**
  - El mismo `.table td a { min-height: var(--target-min); display: inline-flex; align-items: center; white-space: nowrap; }` de ADM-02, en `patterns.module.css`.
  - Para «Entregas fallidas», usar `ButtonLink` en lugar del enlace de texto, en `AdminPages.tsx` (catálogo, `styles.actions`).

### ADM-07 · P2 · axe `scrollable-region-focusable`: las tablas con scroll contenido no son alcanzables con teclado

- **Dónde:** `.tableWrap` en `/admin/cuentas` (resultados) y `/admin/auditoria`.
- **Viewports:** confirmado por axe en iphone12 crtNight (serious). Aplica siempre que el `.tableWrap` tenga scroll (ADM-01 y ADM-03).
- **Pasos:** ejecutar axe con los resultados de Cuentas o Auditoría cargados.
- **Esperado:** el contenedor con scroll se puede enfocar y desplazar con las flechas, y tiene nombre.
- **Observado:** sin `tabindex` ni rol. Un usuario de teclado o switch no ve la parte cortada.
- **Captura:** misma que ADM-03 (`shots/admin/auditoria-iphone12-crtNight.png`).
- **Arreglo:** en `src/ui/patterns/DataTable.tsx`, `<div className={styles.tableWrap} tabIndex={0} role="region" aria-label={caption}>`, con el foco visible ya existente.

### ADM-08 · P3 · Los errores de validación muestran los nombres internos de los campos, en un banner

- **Dónde:** `/admin/moderacion` (formulario «Moderar una publicación») y `/admin/politicas` (crear o editar motivo).
- **Viewports:** todos.
- **Pasos:** enviar el formulario de publicación con un id inválido, o el de motivo vacío.
- **Observado:**
  - Banner con «listingId: no tiene el formato esperado» y «code: … · textEsCo: …».
  - No hay error junto a cada campo; en celular el banner queda lejos del campo.
- **Esperado:** errores en línea con la etiqueta visible («Código», «Texto para la tienda»), o al menos el nombre legible.
- **Capturas:** `shots/admin/val-moderar-publicacion-iphone12-crtNight.png`, `shots/admin/val-politicas-iphone12-crtNight.png`
- **Arreglo:**
  - En `AdminPages.tsx`, en `Outcome`, mapear `i.field` a la etiqueta traducida en lugar de `${i.field}: ${i.issue}`.
  - Mejor aún, pasar `issues` a los `error` de cada control.
  - Esto es distinto del `useAction` que pierde `issues`: aquí sí llegan, pero se pintan crudos.

### ADM-09 · P3 · Moderación en celular: usable, pero lenta para una emergencia

- **Dónde:** `/admin/moderacion`; también aplica a `/admin/recargas`.
- **Viewports:** celular sobre todo; también iPad.
- **Observado:**
  - El formulario «Moderar una publicación» pide **pegar el id a mano** y está al final, debajo de todos los resultados de búsqueda.
  - Las filas de reseñas no muestran autor ni destinatario, solo «Ver perfil».
  - Las recargas muestran «Ver tienda», sin el nombre de la tienda.
  - Hay que abrir enlaces para saber a quién se modera.
- **Esperado:**
  - El formulario de publicación arriba, o una acción «Ocultar publicación» desde la publicación misma.
  - Nombre visible del autor y de la tienda en cada fila.
- **Capturas:** `shots/admin/moderacion-busqueda-iphone12-crtNight.png`, `shots/admin/moderacion-busqueda-phone360-classicDay.png`, `shots/admin/dlg-ocultar-resena-iphone12-crtNight.png`
- **Arreglo:** en `AdminPages.tsx`, mover el `form` «Moderar una publicación» (línea ~234) encima de la búsqueda y añadir columnas con el nombre del autor y de la tienda. Este segundo cambio necesita que el contrato las traiga.

### ADM-10 · P3 · El rail lateral no es sticky en iPad horizontal y desktop

- **Dónde:** todas las rutas `/admin/*` de 1024 px en adelante.
- **Observado:** en páginas largas (Auditoría, Moderación, Políticas) el rail se va con el scroll. Para cambiar de sección hay que volver arriba.
- **Captura:** `shots/admin/foco-8-recargas-ipadMiniLandscape-classicNight.png` (rail lateral a 1024).
- **Arreglo:** en `layouts.module.css`, dentro de `@media (min-width:1024px)`, `.rail { position: sticky; top: calc(var(--header-h) + var(--space-4)); align-self: start; }`.

### ADM-11 · P3 · De 768 a 1023 px, las tablas cortas se apilan y desperdician el ancho

- **Dónde:** cola, Recargas, Cuentas y Catálogo en iPad vertical (768 y 820).
- **Observado:** tablas de 3 o 4 columnas cortas se pintan como tarjetas con etiqueta de 9rem, aunque cabrían como tabla.
- **Capturas:** `shots/admin/recargas-ipadMiniPortrait-classicNight.png`, `shots/admin/sol-laura-ipadMiniPortrait-classicNight.png`
- **Arreglo:** en `patterns.module.css`, hacer el apilado por contenedor (`@container (max-width: 40rem)` sobre `.tableWrap`) en lugar de `@media (max-width:1023px)`, o bajar el corte a 767 px.

### ADM-12 · P3 · Las tablas de auditoría no tienen paginación ni filtro

- **Dónde:** `/admin/auditoria`.
- **Observado:**
  - Todas las filas en una sola lista (el cursor llega a `null`), sin filtro por fecha ni por procedimiento.
  - Cada visita a una revisión añade una fila, como se vio en esta QA: unas 70.
  - Con uso real, la página crecerá sin límite, lo que en celular supone mucho scroll.
- **Arreglo:** paginación con cursor («Cargar más») y un filtro de procedimiento en `AdminPages.tsx` (auditoría).

### ADM-13 · P3 · En CRT, `<code>` usa una monoespaciada fina distinta del resto

- **Dónde:** códigos de Políticas, procedimientos de Auditoría y capacidades de Cuentas.
- **Viewports:** looks CRT, en todos los tamaños.
- **Observado:** los `<code>` se ven más finos y claros que el texto CRT que los rodea; en celular cuesta leerlos.
- **Captura:** `shots/admin/politicas-iphone12-crtNight.png`
- **Arreglo:** en `theme/base.css`, `:root[data-theme='crt'] code { font-family: inherit; font-weight: inherit; }`, o un token `--font-code` coherente con CRT.

---

## Notas para la consolidación

- **DataTable** (`src/ui/patterns/DataTable.tsx`, `patterns.module.css`) es la causa raíz de ADM-01, 02, 03, 06, 07 y 11.
  - Un solo arreglo compartido lo cubre: `overflow-wrap: anywhere` en celdas y `code`, `minmax(0,1fr)` en el apilado, objetivos de 44 px para `td a`, `tabindex`/`role=region` y sombras de scroll en `.tableWrap`.
  - Se suma al hallazgo ya reportado de «celdas de varios nodos en la columna de la etiqueta».
- **SectionLayout `.rail`** (`src/app/layouts/layouts.module.css`) tiene el mismo problema que `TabNav` apilado, pero es otro componente. El arreglo debe tocar los dos (ADM-04). Además, el rail de 14rem aprieta el contenido a 1024 px (ADM-01) y no es sticky (ADM-10).
- **Corchetes CRT de `.button`:** además de partir las etiquetas (ya reportado), entran en el **nombre accesible** («[ Confirmar ]», «[ Ver ]»).
  - Lo leen los lectores de pantalla y rompe los selectores de Playwright por nombre (`primitives.module.css:60`, `theme/base.css:118`).
  - Arreglo: texto alternativo vacío en el contenido generado, `content: '[ ' / '';`.
- **Shell:** en admin se ve igual que lo ya reportado (cabecera de 2 a 3 filas en iPad, footer). No hay nada distinto que añadir.
- **Formularios anidados:** en admin no hay formularios de búsqueda dentro de otro formulario. Todos los `<form>` de `AdminPages.tsx` son hermanos.
- **Datos de auditoría inflados:** las visitas de QA a `solicitudes/:id` quedan registradas como lecturas de identidad legal (unas 70 filas en local). Es comportamiento correcto, pero conviene limpiarlas antes de demos o no repetir barridos masivos sobre esas rutas.
- Los datos crudos (barridos, mediciones de tablas, axe, teclado) están en el scratchpad `qa-admin/`, fuera del repo.
