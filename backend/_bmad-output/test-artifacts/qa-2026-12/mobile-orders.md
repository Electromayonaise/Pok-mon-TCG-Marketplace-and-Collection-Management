# Inspección móvil/iPad: pedidos y mensajes (ORD)

- **Área**: orders y messaging (compra, pedidos, contacto, bandeja e hilos de mensajes).
- **Fecha**: 2026-12-06.
- **Entorno**: build de producción local (`http://localhost:4173`, vite preview → backend local con el demo seed). Código revisado: `A:\Deployments\tezg-frontend`.
- **No se cambió ningún dato demo.** Todas las mutaciones (POST tRPC) se interceptaron con `page.route`. `messaging.markRead` se respondió en falso, `inventory.contact` salió de una respuesta grabada y todo lo demás recibió un 409 "Bloqueado por QA". Por eso los banners de rechazo de las capturas dicen "Bloqueado por QA (no se envía nada)". No se envió ningún mensaje ni se cambió el estado de ningún pedido.
- **Estados simulados**: el seed no tiene pedidos en `PaymentConfirmed` ni hilos con mensajes largos. Esos estados se simularon modificando en el navegador la respuesta GET y van marcados como **(sim)**:
  - pedido en PaymentConfirmed;
  - pedido por pagar con comprobante ya subido;
  - hilo con palabras de 120 caracteres sin espacios, una URL larga y un párrafo largo.

## Pantallas cubiertas

| Ruta | Persona | Estado / nota |
|---|---|---|
| `/comprar/:listingId` | camila | Charizard ex de Cartas Andrés (2 disponibles) y lote "Lote iniciales de Kanto (151)". Sin enviar. Envío probado solo con el rechazo simulado. |
| `/actividad/pedidos` | camila, julian | camila: pagado, cerrado ×2, cancelado. julian: por pagar, vencido, cerrado. |
| `/pedidos/:orderId` | camila / julian | AwaitingPayment (julian), AwaitingPayment con comprobante (sim), Paid, PaymentConfirmed (sim), Closed, Cancelled, Expired. |
| `/contactar/:listingId` | camila | Pikachu de valentina (respuesta de `inventory.contact` grabada). |
| `/mensajes` | camila, andres | Bandeja de los dos lados. |
| `/mensajes/nueva/:recipientId` | camila → andres | Composer vacío. |
| `/mensajes/:conversationId` | camila↔andres (los dos lados), camila↔laura, julian↔lucia (silenciada), hilo largo (sim) | Burbujas, composer sticky, teclado virtual simulado a 390×500 y envío rechazado (simulado). |

## Matriz corrida

- **Barrido automático** (`kit.check`): 20 pantallas × 10 viewports (`kit.ALL_VIEWPORTS`) × 4 looks (`kit.CORE_LOOKS`) = 800 cargas, todas con `main h1` cargado.
- **Repetición del overflow** con el `kit.check` corregido (mide contra el ancho del dispositivo): 9 viewports de celular/iPad × crtNight y classicDay = 360 cargas, **0 px de overflow** en las pantallas en reposo. El único overflow del área aparece al interactuar (ORD-01).
- **Interacciones** en phone360, iphone12 e ipadMiniPortrait:
  - cantidad inválida (7 > 2) y envío rechazado en la compra;
  - diálogo "Cancelar pedido" (abrir, Escape, Volver);
  - selección de archivo con nombre largo y subida fallida;
  - fallback manual de "Copiar datos de pago";
  - teclado simulado a 390×500 en dos hilos.
- **axe** (WCAG 2.2 AA en `<main>`): 12 pantallas en crtNight y classicDay, en iphone12. **0 violaciones.**
- **Teclado y foco**: recorrido con Tab en desktop1280 (crt y classic) y en ipadMiniLandscape (classic) por compra, pedido por pagar, hilo y bandeja.
- **Capturas**: unas 54 en `shots/orders/`. Algo más de las 40 sugeridas, porque varias son estados interactivos.

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 5 |
| P2 | 8 |
| P3 | 4 |

**Los 3 problemas más graves**

1. **ORD-01**: en "Tu comprobante", un nombre de archivo largo desborda la tarjeta y ensancha toda la página del pedido en celular (iphone12 pasa a un layout de 541 px).
2. **ORD-03 / ORD-04**: en el chat de celular, el composer sticky ocupa media pantalla con el teclado abierto y tapa el banner que explica por qué falló un envío.
3. **ORD-02**: cuando falla la subida del comprobante no hay forma de reintentar con el mismo archivo. El botón "Subir archivo" desaparece y volver a elegir el mismo archivo no hace nada.

---

## Hallazgos

### ORD-01: El nombre del archivo elegido desborda el dropzone y ensancha la página (P1)
- **Área y pantalla**: pedidos, `/pedidos/:orderId` en AwaitingPayment, tarjeta "Tu comprobante" (julian).
- **Viewports**: phone360 y iphone12, en todos los looks. No pasa en iPad ni en escritorio, porque allí cabe el nombre.
- **Pasos**: abrir el pedido por pagar y elegir un archivo de nombre largo sin espacios (`comprobante_transferencia_bancolombia_2026-12-06_pedido_pikachu_ex_julian.png`, un nombre típico de una descarga del banco).
- **Esperado**: el nombre se parte dentro del dropzone y el botón "Subir archivo" queda debajo.
- **Observado**: el `<p>{file.name} <Button>Subir archivo</Button></p>` no parte la palabra. Sale de la tarjeta, la página gana scroll horizontal y Chromium móvil reduce el zoom: el layout viewport pasa de 390 a 541 px en iphone12 y de 360 a 404 px en phone360. Todo el pedido se ve más pequeño y el botón "Subir archivo" queda fuera de la pantalla.
- **Captura**: `shots/orders/pedido-subida-seleccion-iphone12-crtNight.png` (también `…-phone360-classicDay.png`).
- **Arreglo** (componente compartido `UploadDropzone`, que también usan `shop/ApplicationPage.tsx` y `shop/ShopPages.tsx`):
  - `src/ui/patterns/patterns.module.css`: `.dropzone p { overflow-wrap: anywhere; min-width: 0; margin: 0; }`.
  - Mejor aún, en `src/ui/patterns/UploadDropzone.tsx`, mostrar el nombre y el botón en bloques separados: `<p className={styles.fileName}>{file.name}</p><Button>…</Button>`, con `.fileName { overflow-wrap: anywhere; }`.

### ORD-02: Tras un error de subida no se puede reintentar con el mismo archivo (P1)
- **Área y pantalla**: pedidos, `/pedidos/:orderId` en AwaitingPayment, "Tu comprobante".
- **Viewports**: todos (es lógica del componente). Visto en phone360, iphone12 e ipadMiniPortrait.
- **Pasos**: elegir un archivo, tocar "Subir archivo" y que falle la subida (simulado con un 500 en la URL firmada). Luego volver a elegir el mismo archivo.
- **Esperado**: un botón "Reintentar" en el estado de error, o que volver a elegir el archivo lo deje listo para subir.
- **Observado**:
  - El estado de error solo muestra el mensaje. Desaparece el botón "Subir archivo".
  - El `<input type=file>` conserva su valor, así que elegir otra vez el mismo archivo no dispara `change` y no pasa nada.
  - La única salida es elegir un archivo distinto o recargar la página.
  - El texto del error habla de infraestructura y no le sirve a la persona compradora: "…el almacenamiento de archivos puede no estar disponible en este entorno".
- **Captura**: `shots/orders/pedido-subida-error-phone360-classicDay.png`.
- **Arreglo** (en `src/ui/patterns/UploadDropzone.tsx`, componente compartido):
  - En el estado de error, mantener el archivo elegido y mostrar `<Button onClick={() => upload(file)}>Reintentar</Button>`.
  - Limpiar el input (`inputRef.current.value = ''`) al entrar en error y después de cada `choose`.
  - Cambiar el texto por algo como "No pudimos subir el archivo. Revisa tu conexión e inténtalo de nuevo." y dejar la mención del entorno fuera de producción.

### ORD-03: El banner del envío rechazado queda tapado por el composer sticky (P1)
- **Área y pantalla**: mensajes, `/mensajes/:conversationId` (camila, en cualquier hilo largo).
- **Viewports**: iphone12 (390×844) y 390×500 con teclado, en todos los looks. En iPad y escritorio también ocurre si el hilo es más alto que la pantalla, porque el composer siempre es sticky.
- **Pasos**: abrir un hilo con varios mensajes, escribir y tocar "Enviar" cuando el servidor rechaza el envío (simulado con un 409).
- **Esperado**: ver el motivo del rechazo junto al composer.
- **Observado**: en `ThreadPage`, el `ExplainabilityBanner`/`Banner` del rechazo se renderiza entre la lista y el `<form>` sticky. Medido con `elementFromPoint`:
  - a 390×500, el banner (248–332 px) queda entero bajo el composer (214–500 px);
  - a 390×844, el banner (760–844 px) también queda bajo el composer (558–844 px).
  
  La persona solo ve "Tu texto sigue aquí…", sin saber por qué falló.
- **Captura**: `shots/orders/hilo-banner-bajo-composer-390x500-crtNight.png`.
- **Arreglo**: `src/features/messaging/MessagingPages.tsx`, mover el banner del rechazo dentro de `<Composer>`, arriba del textarea, para que viaje con la parte sticky. También se puede hacer `scrollIntoView({ block: 'nearest' })` del banner al aparecer, pero moverlo es más robusto.

### ORD-04: Con el teclado abierto, el hilo queda reducido a una franja de 109–162 px (P1)
- **Área y pantalla**: mensajes, `/mensajes/:conversationId` y `/mensajes/nueva/:recipientId`.
- **Viewports**: 390×500 (iphone12 con el teclado simulado), crtNight y classicDay. A 844 px de alto el problema es menor pero existe: header y composer ocupan 338 px.
- **Pasos**: abrir un hilo en el celular, enfocar "Mensaje" (sale el teclado) y escribir.
- **Esperado**: que se vean los últimos mensajes mientras se escribe, como en cualquier app de chat.
- **Observado**:
  - El header sticky mide 105 px (dos filas; es el bug conocido 4).
  - El composer sticky mide 233 px: etiqueta "MENSAJE", textarea de 3 filas (96 px), contador, botón de 44 px y padding.
  - Quedan **162 px** de hilo, unos 2 renglones de una burbuja, y **109 px** tras un error (el composer sube a 286 px por el texto "Tu texto sigue aquí…").
  - El composer no tiene borde superior, así que en CRT el texto del hilo parece cortarse contra él.
- **Captura**: `shots/orders/hilo-teclado-390x500-hilo-largo-sim-crtNight.png` y `shots/orders/hilo-envio-rechazado-390x500-hilo-camila-laura-classicDay.png`.
- **Arreglo**:
  - `src/features/messaging/MessagingPages.tsx` `Composer`: textarea `rows={1}` con auto-crecimiento hasta unas 5 líneas; la etiqueta solo para lectores de pantalla (`.visually-hidden`); el botón Enviar en la misma fila.
  - `src/features/messaging/chat.module.css`:
    - `.composer { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: var(--space-2); border-top: 1px solid var(--border-hairline); }`
    - el contador en `font: var(--type-meta)`, visible solo cerca del límite.
  - Shell (`src/app/layouts/layouts.module.css`): `@media (max-height: 560px) { .header { position: static; } }`, para que el header no sea sticky con el teclado abierto. Afecta a todo formulario largo, no solo al chat.

### ORD-05: El botón de avisos de la conversación no muestra el foco en CRT (P1, accesibilidad)
- **Área y pantalla**: mensajes, `/mensajes/:conversationId`, botón "Con avisos / Silenciada".
- **Viewports**: todos, en los looks con efectos (crtNight y fx `full`/`reduced`, donde `FxBell` usa `BellToggleRB`). En classic y en crtNightFx0 se usa el botón normal y el foco sí se ve.
- **Pasos**: en desktop1280 crtNight, recorrer con Tab: "Volver a Mensajes" → botón de avisos → "Mensaje".
- **Esperado**: anillo de foco visible, como en el resto de controles (2 px `--focus-ring`).
- **Observado**: el foco medido sobre el botón da `outline: none` y sin sombra. `src/ui/reactbits/BellToggle.css` declara `.bell-toggle__button { outline: none; clip-path: inset(...) }`, sin ninguna regla `:focus-visible`, y el `clip-path` recortaría además cualquier outline. Incumple WCAG 2.4.7 (foco visible).
- **Captura**: no se tomó; el dato sale del recorrido con Tab en `a11y.json` (scratchpad). Se ve en `shots/orders/hilo-largo-sim-ipadMiniPortrait-crtNight.png` como la píldora "Con avisos".
- **Arreglo**: `src/ui/reactbits/BellToggle.css`: `.bell-toggle:has(.bell-toggle__button:focus-visible) { outline: 2px solid var(--focus-ring); outline-offset: 2px; border-radius: var(--bt-radius); }`. El outline va en el contenedor, que no tiene `clip-path`. Conviene revisar los otros adaptadores `src/ui/reactbits/*` con el mismo patrón `outline: none`.

### ORD-06: El input de archivo usa 14 px y hace zoom en iOS (P2)
- **Área y pantalla**: `/pedidos/:orderId` en AwaitingPayment, con y sin comprobante (sim): "Subir comprobante de la transferencia" y "Reemplazar comprobante".
- **Viewports**: todos los celulares y iPads (45 de 45 cargas lo marcan).
- **Observado**:
  - `.dropzone input[type='file'] { font: var(--type-meta) }` deja el input en 14 px. iOS Safari hace zoom al tocarlo.
  - El nombre del archivo aparece dos veces, en el texto nativo truncado ("comprobante_tra…") y en el `<p>` de abajo.
- **Captura**: `shots/orders/pedido-porpagar-phone360-classicDay.png`.
- **Arreglo** (componente compartido): `src/ui/patterns/patterns.module.css`: `.dropzone input[type='file'] { font-size: max(16px, 1rem); }`. Para quitar la duplicación: ocultar el texto nativo con `color: transparent; width: auto` y dejar solo el `::file-selector-button`, ya que el `<p>` muestra el nombre.

### ORD-07: El fallback manual de "Copiar datos de pago" queda en línea y con letra de 13 px (P2)
- **Área y pantalla**: `/pedidos/:orderId` en AwaitingPayment, tarjeta "Cómo pagar".
- **Viewports**: phone360, iphone12 e ipadMiniPortrait (cuando el portapapeles no está disponible: http, permisos denegados o webviews).
- **Pasos**: tocar "Copiar datos de pago" con el portapapeles bloqueado.
- **Observado**:
  - `CopyButton` muestra `<label>` y `<textarea>` dentro de un `<span>` en línea. La etiqueta "Selecciona y copia el texto" queda al lado del botón y se parte en varias líneas.
  - El textarea no ocupa el ancho de la tarjeta y su letra de 13 px provoca zoom en iOS.
- **Captura**: `shots/orders/pedido-copiar-manual-phone360-classicDay.png`.
- **Arreglo** (componente compartido): en `src/ui/patterns/CopyButton.tsx`, envolver el fallback en un `<div className={styles.copyFallback}>`, con `.copyFallback { display: grid; gap: var(--space-1); width: 100%; margin-top: var(--space-2); }` y `.copyBox { width: 100%; font-size: max(16px, 1rem); }` en `patterns.module.css`.

### ORD-08: En celular, los botones del diálogo "Cancelar pedido" quedan desparejos y alineados a la derecha (P2)
- **Área y pantalla**: `/pedidos/:orderId` en AwaitingPayment, el botón "Cancelar pedido" abre un `ConfirmDialog`.
- **Viewports**: phone360 e iphone12. En ipadMiniPortrait se ve bien.
- **Observado**: `.dialogActions { display: flex; flex-wrap: wrap; justify-content: flex-end }`. "Volver" y "Cancelar pedido" se parten en dos filas de anchos distintos, pegadas a la derecha. Además, en CRT los corchetes parten las etiquetas (bug ya reportado por otros).
- **Lo que funciona**: Escape cierra el diálogo, el foco inicial está en "Volver" y al cerrar vuelve al botón que lo abrió.
- **Captura**: `shots/orders/pedido-cancelar-dialogo-phone360-classicDay.png`.
- **Arreglo** (componente compartido `ConfirmDialog`): en `src/ui/primitives/controls.module.css`, `@media (max-width: 480px) { .dialogActions { flex-direction: column-reverse; } .dialogActions > * { width: 100%; } }`. La acción principal queda arriba y "Volver" abajo, ambas a lo ancho.

### ORD-09: Las acciones del pedido cerrado quedan apiladas sin separación (P2)
- **Área y pantalla**: `/pedidos/:orderId` en Closed (camila).
- **Viewports**: phone360, iphone12 y phone414.
- **Observado**: "Reseñar a {tienda}" y "Agregar a mi colección" son dos `button-link` en línea dentro de un `<p>`. En el celular se parten en dos filas que se tocan, sin espacio vertical.
- **Captura**: `shots/orders/pedido-cerrado-phone360-classicDay.png`.
- **Arreglo**: en `src/features/orders/OrderPage.tsx` (línea ~112), cambiar el `<p>` por `<div className={styles.actions}>`, el contenedor flex con `gap` que ya usa la página.

### ORD-10: En CRT, las etapas del pedido se parten en hasta 4 líneas en el celular (P2)
- **Área y pantalla**: `/pedidos/:orderId`, `OrderStatusRow`: "Pago enviado / Pago confirmado por la tienda / Pedido recibido".
- **Viewports**: iphone12 y phone360 en crtNight (fuente mono más ancha). En classic y en iPad se ve bien.
- **Observado**: `.steps li { grid-template-columns: auto 1fr auto }`. La columna de fecha (fecha y hora, o "Pendiente") le quita ancho a la etiqueta, que se parte en 3–4 líneas junto a una fecha que también se parte.
- **Captura**: `shots/orders/pedido-confirmado-sim-iphone12-crtNight.png`.
- **Arreglo**: `src/ui/patterns/order.module.css`: `@media (max-width: 480px) { .steps li { grid-template-columns: auto 1fr; } .steps .when { grid-column: 2; } }`. La fecha pasa debajo de la etiqueta. Es un componente compartido: `OrderStatusRow` también se usa en `OrdersPage.tsx` y en `shop/ShopPages.tsx`.

### ORD-11: Doble punto en "Cómo pagar": "11:05 a. m.." (P2)
- **Área y pantalla**: `/pedidos/:orderId` en AwaitingPayment.
- **Viewports**: todos.
- **Observado**: "Transfiere $39.000 COP a Cartas Andrés antes del **8 dic 2026, 11:05 a. m.**." La hora en es-CO ya termina en "m.", y la plantilla agrega otro punto.
- **Captura**: `shots/orders/pedido-porpagar-ipadAirLandscape-classicDay.png`.
- **Arreglo**: en `src/features/orders/OrderPage.tsx` (línea 78), quitar el `.` final después de `<strong>{fecha(o.expiresAt)}</strong>` o reordenar la frase: "Tienes hasta el {fecha} para transferir {total} a {tienda}".

### ORD-12: En la lista de pedidos, el precio cambia de sitio según el largo del título (P2)
- **Área y pantalla**: `/actividad/pedidos` (camila y julian).
- **Viewports**: phone360, iphone12 y phone414.
- **Observado**: la fila (`page.module.css .rowItem`, flex con wrap) pone el precio a la derecha cuando el estado es corto ("Cancelado") y en la línea de abajo cuando es largo ("Pagado · esperando que la tienda confirme", "Recibido · pedido cerrado"), así que la columna de precios queda en zigzag. El área táctil limitada al título es el problema de "títulos y enlaces de texto en filas" ya reportado; aquí solo se suma que convendría que toda la fila fuera el enlace.
- **Captura**: `shots/orders/pedidos-camila-phone360-classicDay.png`.
- **Arreglo** (compartido; `.rowItem` también lo usa la bandeja de mensajes):
  - En `src/ui/page.module.css` (o donde viva `.rowItem`): `.rowItem { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; position: relative; }`.
  - Para que toda la fila sea tocable: `.rowItem h3 a::after { content: ''; position: absolute; inset: 0; }`.

### ORD-13: El composer no reserva la zona segura inferior (P2)
- **Área y pantalla**: `/mensajes/:conversationId` y `/mensajes/nueva/:recipientId`.
- **Viewports**: iPhone con barra de inicio (iphone12, en horizontal y en PWA).
- **Observado**: `.composer { position: sticky; bottom: 0; padding: var(--space-3) 0 }` no usa `env(safe-area-inset-bottom)`, y el meta viewport de `index.html` (`width=device-width, initial-scale=1`) no tiene `viewport-fit=cover` ni `interactive-widget`. En Safari iOS el botón Enviar queda pegado a la barra de inicio. En Chrome Android, sin `interactive-widget=resizes-content`, el teclado tapa el composer en lugar de achicar el viewport. Se dedujo del código y de la medición; Chromium headless no tiene zona segura que capturar.
- **Captura**: `shots/orders/hilo-teclado-390x500-hilo-camila-laura-classicDay.png` (borde inferior del composer).
- **Arreglo**:
  - `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">`. Es del shell y afecta a toda la app.
  - `chat.module.css`: `.composer { padding-bottom: max(var(--space-3), env(safe-area-inset-bottom)); }`.

### ORD-14: La página del pedido no muestra cómo contactar a soporte (P3)
- **Área y pantalla**: `/pedidos/:orderId` en todos los estados.
- **Observado**: el brief pide el "contacto de soporte" en el pedido, pero no aparece en ningún estado. El contacto de soporte (`orders.supportContact`, en el demo soporte@tezg.test / WhatsApp +57 300 111 2233) solo se ve en `/ayuda`. En los estados Paid (esperando la confirmación de la tienda), Cancelled y Expired es justo lo que la persona buscaría.
- **Captura**: `shots/orders/pedido-pagado-phone360-classicDay.png`.
- **Arreglo**: en `src/features/orders/OrderPage.tsx`, al final, agregar una línea `¿Problemas con este pedido? Escríbenos a {email} o por WhatsApp`, alimentada con `orders.supportContact.get`, con enlaces `mailto:` y `https://wa.me/`.

### ORD-15: Las URLs de los mensajes no son enlaces (P3)
- **Área y pantalla**: `/mensajes/:conversationId`.
- **Observado**: las palabras largas y las URLs se parten bien. Las burbujas respetan el 85 % y `overflow-wrap: anywhere` funciona en los 10 viewports. Pero una URL (por ejemplo, fotos en Drive) queda como texto plano y en el celular hay que seleccionarla a mano.
- **Captura**: `shots/orders/hilo-largo-sim-iphone12-crtNight.png`.
- **Arreglo**: en `MessagingPages.tsx`, al pintar el cuerpo, convertir `https?://…` en `<a href rel="noopener noreferrer nofollow" target="_blank">`, sin HTML del usuario y partiendo la cadena con una regex.

### ORD-16: La bandeja no muestra el último mensaje y deja un `<p>` vacío (P3)
- **Área y pantalla**: `/mensajes` (camila y andres).
- **Observado**: cada fila muestra solo el nombre (y "N sin leer" cuando hay mensajes sin leer). Sin un extracto del último mensaje ni la hora, cuesta elegir la conversación. Cuando no hay mensajes sin leer, el `<p>` vacío agrega altura.
- **Captura**: `shots/orders/mensajes-camila-phone360-classicDay.png`.
- **Arreglo**: en `MessagingPages.tsx` `InboxPage`, mostrar `lastMessage.body` en una línea truncada (`.preview { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`) más la hora relativa, y renderizar el `<p>` de no leídos solo cuando `unread > 0`.

### ORD-17: La cantidad de la compra abre el teclado completo (P3)
- **Área y pantalla**: `/comprar/:listingId`.
- **Observado**: el campo Cantidad está bien: 16 px, 44 px de alto, la validación "Entre 1 y 2" aparece y el total se recalcula. Pero es `type="number"` sin `inputMode`. Con `inputMode="numeric"` (y `pattern="[0-9]*"`) iOS abre el teclado numérico grande, sin los decimales ni el signo menos.
- **Captura**: `shots/orders/comprar-phone360-classicDay.png`.
- **Arreglo**: en `src/features/orders/PurchasePage.tsx`, al `TextField` de cantidad agregarle `inputMode="numeric"`.

---

## Lo que se revisó y está bien

- **Compra**: el resumen, el total y el banner de rechazo con "Buscar otra publicación de esta carta" se ven bien en celular e iPad (`comprar-rechazo-*.png`).
- **Contactar**: se ve bien en celular. Detalle menor: los botones no tienen el mismo ancho.
- **Burbujas**: en todos los viewports caben en el 85 %, con 0 px de overflow, incluso con palabras de 120 caracteres y URLs de 180 (`hilo-largo-sim-*`). Los dos lados de la conversación (camila y andres) se ven simétricos.
- **iPad (vertical y horizontal)**: sin overflow en las pantallas del área. La columna `.narrow` en iPad horizontal ya está reportada; aquí se ve igual.
- **axe**: 0 violaciones en las 12 pantallas × 2 looks.
- **Tab**: el orden es lógico en compra, pedido, hilo y bandeja, y el foco es visible (2 px) salvo en el botón de avisos (ORD-05).
- **Cancelar pedido**: Escape cierra el diálogo y el foco vuelve al botón.

## Notas para la consolidación

Problemas que vienen de componentes compartidos o del shell, y que otros inspectores probablemente también vean:

- **`UploadDropzone`** (`src/ui/patterns/UploadDropzone.tsx` + `patterns.module.css`): nombre largo sin partir (ORD-01), sin reintento ni reseteo del input (ORD-02) y 14 px en el input (ORD-06). Lo usan también `shop/ApplicationPage.tsx` (solicitud de tienda) y `shop/ShopPages.tsx`.
- **`CopyButton`**: el fallback manual queda en línea y con 13 px (ORD-07). También lo usan `messaging/ContactPage.tsx` y `trading/TradingPages.tsx`.
- **`ConfirmDialog`**: las acciones se apilan desparejas en el celular (ORD-08). Es aparte del id fijo ya reportado.
- **`.rowItem` de `page.module.css`**: el precio/estado en zigzag por `flex-wrap` (ORD-12). Lo comparten la lista de pedidos y la bandeja, y probablemente otras listas.
- **`OrderStatusRow`** (`order.module.css`): la columna de fecha aprieta la etiqueta en CRT (ORD-10). Se repite en `OrdersPage.tsx` y en `shop/ShopPages.tsx` (lado tienda).
- **Adaptadores reactbits** (`src/ui/reactbits/*.css`): `BellToggle` con `outline: none` y `clip-path` sin `:focus-visible` (ORD-05). Hay que revisar los demás adaptadores con el mismo patrón.
- **Shell**:
  - El header sticky de 105 px (bug conocido 4) se vuelve crítico con el teclado abierto (ORD-04). Se sugiere `position: static` cuando `max-height` ≤ 560 px.
  - El meta viewport no tiene `viewport-fit=cover` ni `interactive-widget=resizes-content` (ORD-13). Afecta a cualquier barra o botón fijo abajo.
- **Ya reportados por otros** y vistos igual aquí, sin repetirlos:
  - el header en varias filas;
  - el panel Apariencia;
  - `TabNav` (ActivityNav: "Pedidos / Intercambios / Mensajes1 / Sugerencias") apilado;
  - los corchetes CRT en `.button`/`.button-link` (se ven en el diálogo y en el pedido cerrado);
  - los enlaces de texto de 17–25 px ("Volver a Mensajes" mide 25 px de alto en 6–7 viewports);
  - `.narrow` pegado a la izquierda en iPad horizontal;
  - `Banner .glyph`.
