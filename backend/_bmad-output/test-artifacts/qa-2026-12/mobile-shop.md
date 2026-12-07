# Inspección móvil/iPad: vender y tienda (SHOP)

- **Área:** vender (perfil de vendedor) y tienda (solicitud de verificación, estado y consola de la tienda).
- **Fecha:** 2026-12-06.
- **Entorno:** local, `http://localhost:4173` (vite preview) con el backend local y el demo seed. Kit compartido `qa-kit.cjs`. No se envió ningún formulario real: en los formularios, cada POST a `/api/trpc/*` se interceptó y se respondió con un rechazo falso. Se probaron: la solicitud, el perfil, los datos de pago, la recarga y "Confirmar que recibí el pago" (este último no se pulsó).
- **Inspector:** SHOP (Grupo A).

## Pantallas cubiertas

| Ruta | Persona | Estado que se ve |
|---|---|---|
| `/vender/perfil` | camila | Todavía no vende: formulario vacío |
| `/vender/perfil` | valentina | Vendedora individual: el formulario sale vacío (ver SHOP-11) |
| `/tienda/solicitud` | julian | Sin tienda: formulario largo, archivos, ciudad y validaciones (sin enviar) |
| `/tienda/estado` | laura | En revisión |
| `/tienda/estado` | felipe | Rechazada |
| `/tienda/estado` | andres | Verificada |
| `/tienda` (redirige a `/tienda/pedidos`) y `/tienda/pedidos` | andres, lucia | Mesa de ventas |
| `/tienda/pedidos/:orderId` | andres (Pagado; "Ver comprobante") y lucia (Cerrado) | Detalle de una venta |
| `/tienda/saldo` | andres (saldo $293.840) y lucia (saldo −$1.200, agotado, publicaciones pausadas) | Saldo y recargas |
| `/tienda/movimientos` | andres, lucia | Movimientos |
| `/tienda/pagos` | andres, lucia | Datos de pago |
| Navegación interna de la consola (rail de `SectionLayout`) | andres | Celular, iPad y escritorio |

## Matriz corrida

- **Barrido automático (`kit.check`):** 17 combinaciones de pantalla y persona, en las 11 vistas de `kit.ALL_VIEWPORTS` y los 4 looks de `kit.CORE_LOOKS`. Son 680 filas y ninguna falló.
- **Overflow repetido con el kit corregido:** el ancho se mide contra el dispositivo. Se repitió en los 3 celulares y los 6 iPads, con crtNight y classicDay, en 15 combinaciones de pantalla y persona: 270 filas, 0 con overflow.
- **Capturas:** iphone12 crtNight, phone360 classicDay, ipadMiniPortrait (classicNight) e ipadAirLandscape (crtNightFx0) de cada pantalla, más una por hallazgo. En total hay unas 40, en `shots/shop/`.
- **Estados interactivos, en celular e iPad:**
  - Select Documento NIT/CC y la pista del dígito de verificación.
  - Archivo inválido (.txt) y archivo de más de 5 MB.
  - Envío sin consentimiento.
  - URL por defecto.
  - ErrorSummary con 5 errores (rechazo falso), y el foco al pulsar cada enlace.
  - Rechazo falso en perfil y en pagos.
  - "Ver comprobante".
- **Teclado y foco:** recorrido con Tab en desktop1280 (crtNight y classicDay) y en ipadAirPortrait (classicNight), sobre `/tienda/saldo`.
- **axe (WCAG 2.2 AA en `<main>`):** las 13 pantallas, en iphone12 crtNight y en desktop1280 classicDay.
- JSON crudo en el scratchpad: `qa-shop/sweep.json`, `overflow.json` y `axekb.json`, y la salida de `interact.cjs`.

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 4 |
| P2 | 11 |
| P3 | 3 |

Los 3 problemas más graves:

1. **SHOP-01.** Con los efectos de animación activos, el saldo negativo de una tienda pausada sale con doble signo, **"−$−1.200"**.
2. **SHOP-02.** El estado "Rechazada" muestra el mensaje del servidor en crudo: "(motivo DataMismatch)" y una fecha ISO que se parte en dos líneas. Lo muestra en un banner **verde** de éxito, lo repite y anuncia una fecha para volver a solicitar que ya pasó.
3. **SHOP-03.** En las tablas apiladas (por debajo de 1024 px, es decir, en celulares y iPads en vertical), cuando una celda tiene más de un nodo, el contenido se mete en la columna de la etiqueta. Pasa con "ver pedido" en movimientos y con el motivo de rechazo de una recarga. Es el componente compartido `DataTable`.

Lo que está bien:
- axe no encontró violaciones en ninguna pantalla, en ninguno de los dos looks.
- El foco se ve en todo el recorrido, en ambos looks: contorno de 2 px, y de 3 px en el input de archivo.
- El orden de Tab es lógico: header, rail de la consola, contenido y footer.
- En los rechazos falsos ningún POST llegó al servidor.
- Overflow horizontal, repetido con el kit corregido (que mide contra el ancho del dispositivo): 0 de 270 filas (3 celulares y 6 iPads × crtNight y classicDay × 15 combinaciones de pantalla y persona). Las tablas de `saldo` y `movimientos` no desbordan la página a 360 px; en modo apilado no hace falta scroll horizontal.

---

## Hallazgos

### SHOP-01 · Doble signo menos en el saldo negativo (P1)

- **Área y pantalla:** tienda, `/tienda/saldo` (lucia, saldo −1.200, agotado).
- **Dónde ocurre:** en todos los viewports, con los looks de efectos completos (crtNight, y classicDay/classicNight con efectos `full`). **No ocurre** con efectos apagados (crtNightFx0, o classic con efectos en `off`): ahí sale bien, "−$1.200".
- **Pasos:** entrar como lucia en `/tienda/saldo` con crtNight y esperar a que termine la animación del contador.
- **Esperado:** "−$1.200". **Observado:** "−$−1.200". El prefijo trae el signo y el número animado trae otro. El texto oculto para lectores de pantalla sí dice "−$1.200", así que lo visible y lo que se lee no coinciden.
- **Captura:** `shots/shop/saldo-lucia-iphone12-crtNight.png`. Comparar con `shots/shop/saldo-lucia-phone360-classicDay.png`, que sale bien.
- **Arreglo:**
  - En `src/ui/fx/adapters.tsx`, `FxCountUp`, pasar el valor absoluto al contador y dejar el signo solo en el prefijo: `<CountUpRB to={Math.abs(value)} … prefix={prefix} />`.
  - Si no, que el componente derive el prefijo con `value < 0 ? MINUS + '$' : '$'` y no lo reciba de la página.
  - Es un componente compartido: revisar cualquier otro `FxCountUp` que pueda recibir valores negativos.

### SHOP-02 · Estado "Rechazada": mensaje crudo, tono verde, texto duplicado y fecha vencida (P1)

- **Área y pantalla:** tienda, `/tienda/estado` (felipe, rechazada, `reapplyNotBefore` = 2026-10-04, que ya pasó).
- **Dónde ocurre:** en todos los viewports y looks. En celular de 360 px la fecha ISO se parte a mitad de la cadena.
- **Pasos:** entrar como felipe en `/tienda/estado`.
- **Esperado:** un aviso de rechazo con tono de rechazo, el motivo en lenguaje claro, tratamiento de usted y "Puede volver a solicitar ahora", con su botón.
- **Observado:**
  - El `ExplainabilityBanner` muestra el `humanMessage` tal como llega del servidor. Incluye "(motivo DataMismatch)" y "2026-10-04T19:13:01.000Z", trata al usuario de "tú" en una página de usted y usa el tono **verde** `done`, porque `outcome` = `allowed`.
  - Debajo se repite la misma información: "Puede volver a solicitar desde el 4 oct 2026, 2:13 p. m..". Tiene doble punto y anuncia una fecha que ya pasó, mientras el botón "Volver a solicitar" sí aparece.
  - El enlace "¿Por qué?" del banner mide 32 px de alto (P2 de objetivo táctil, dentro del mismo componente).
- **Captura:** `shots/shop/estado-felipe-phone360-classicDay.png`. También `estado-felipe-iphone12-crtNight.png`.
- **Arreglo:**
  1. `src/features/shop/ShopPages.tsx` (`ApplicationStatusPage`, rama Rejected, línea ~113): escoger el texto con la misma condición que el botón. Si `Date.parse(s.reapplyNotBefore) > now`, "desde el {fecha}"; si no, "Puede volver a solicitar ahora."
  2. Quitar el punto final que deja `fecha()` antes de agregar el de la frase.
  3. No mostrar el `ExplainabilityBanner` en la rama Rejected cuando `decision.outcome === 'allowed'`. Si se deja, pasarle un tono de rechazo.
  4. Backend: `verification.myStatus` no debería mandar códigos internos ni fechas ISO en `humanMessage`.
  5. En `src/ui/patterns/patterns.module.css`, `.why summary { min-height: var(--target-min) }` (componente compartido).

### SHOP-03 · Tabla apilada: el contenido de varias piezas se mete en la columna de la etiqueta (P1)

- **Área y pantalla:**
  - `/tienda/movimientos` (andres, lucia): la celda "Comisión de un pedido · ver pedido".
  - `/tienda/saldo` (andres): la celda Estado "Rechazada" con su motivo de rechazo.
  - Afecta a cualquier tabla con celdas compuestas, también en admin.
- **Dónde ocurre:** por debajo de 1024 px (`.stacking`), en los 3 celulares y en ipadMini/Air/Pro en vertical, en todos los looks. **No ocurre** desde 1024 px, donde se ve la tabla real.
- **Pasos:** andres, `/tienda/movimientos` en phone360. También `/tienda/saldo` en ipadMiniPortrait: bajar hasta "Tus recargas".
- **Esperado:** etiqueta a la izquierda y todo el valor en la columna derecha.
- **Observado:** `td` es un grid de 2 columnas (`9rem 1fr`) cuyo primer hijo es el `::before`. Los nodos extra del valor caen en la fila siguiente, empezando por la columna de la etiqueta: "ver pedido" y "La referencia no aparece en el extracto bancario de esa fecha." quedan debajo de "Concepto" o "Estado", con el formato de etiqueta.
- **Capturas:** `shots/shop/movimientos-andres-phone360-classicDay.png` y `shots/shop/saldo-andres-ipadMiniPortrait-classicNight.png`.
- **Arreglo, en el componente compartido:** en `src/ui/patterns/DataTable.tsx`, línea 25, envolver el valor: `<td data-label=…><div className={styles.cellValue}>{c.cell(row)}</div></td>`. Como alternativa solo de CSS, en `patterns.module.css`, dentro de `@media (max-width: 1023px)`: `.stacking td > * { grid-column: 2; }`. Ojo: los nodos de texto sueltos no se ven afectados por esta regla, así que se recomienda el envoltorio.
- Las tablas en sí caben a 360 px sin desbordar la página (ver el barrido de overflow).

### SHOP-04 · Enlaces de tabla y "Ver movimientos" de 15 a 19 px de alto en iPad horizontal (P1); 25 px en celular (P2)

- **Área y pantalla:**
  - `/tienda/pedidos` y `/tienda` (enlaces de carta: "Mew ex", "Blastoise ex", "Charizard ex").
  - `/tienda/movimientos` ("ver pedido").
  - `/tienda/saldo` ("Ver movimientos").
- **Dónde ocurre:**
  - Por debajo de 24 px, que es P1: en modo tabla (desde 1024 px), es decir, ipadMiniLandscape, ipadAirLandscape, ipadProPortrait/Landscape y desktop. Miden 54×17, 86×17, 67×19 (CRT) y 74×17. "Ver movimientos" mide 118×17 en todos los viewports.
  - Entre 24 y 43 px, que es P2: en la tabla apilada de los celulares. Miden 25 px de alto.
- **Pasos:** andres, `/tienda/pedidos` en ipadAirLandscape; tocar el nombre de la carta.
- **Esperado:** objetivos de al menos 24 px, y 44 px en táctil. **Observado:** el enlace mide lo que mide una línea de texto.
- **Captura:** `shots/shop/pedidos-andres-ipadAirLandscape-crtNightFx0.png`.
- **Arreglo:**
  - En el componente compartido, `src/ui/patterns/patterns.module.css`: `.table td a { display: inline-flex; align-items: center; min-height: var(--target-min); }`. Si eso infla demasiado las filas en escritorio, limitarlo a `@media (pointer: coarse)`.
  - Para "Ver movimientos", en `ShopPages.tsx` (`BalancePage`), dar al enlace la misma clase de enlace táctil o convertirlo en `button-link`.

### SHOP-05 · El rail de la consola ocupa 3 filas (unos 140 px) en celular antes del contenido (P2)

- **Área y pantalla:** toda la consola `/tienda/*` (andres, lucia).
- **Dónde ocurre:** phone360, iphone12 y phone414. Sumado al header, el `<h1>` empieza en y = 301 px de 800. En ipadMini/Air vertical es una sola fila (bien). Desde 1024 px es una columna lateral (bien).
- **Pasos:** andres, `/tienda/pedidos` en phone360.
- **Esperado:** una fila de pestañas desplazable, como la nav del header en celular.
- **Observado:** 6 enlaces en 3 filas con `flex-wrap: wrap`. "Estado de la solicitud" ocupa una fila entera.
- **Capturas:** `shots/shop/pedidos-andres-phone360-classicDay.png` y `shots/shop/pagos-errores-phone360-crtNight.png`.
- **Arreglo:** en `src/app/layouts/layouts.module.css`, dentro de `@media (max-width: 1023px)`: `.rail ul { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; mask-image: linear-gradient(90deg, #000 90%, transparent); }`, el mismo patrón que la nav del header en celular, más `scrollIntoView({ inline: 'nearest' })` del enlace activo en `SectionLayout.tsx`. Es el componente de rail compartido, así que también afecta a Cuenta y Admin.

### SHOP-06 · El rail lleva fuera de la consola y los estados activos no coinciden (P2)

- **Área y pantalla:** consola `/tienda/*`, `src/app/routes.tsx` (`SHOP_LINKS`) y `SectionLayout`.
- **Dónde ocurre:** en todos los viewports.
- **Pasos:**
  1. Desde `/tienda/saldo`, tocar "Publicaciones" o "Estado de la solicitud": llevan a `/vender/publicaciones` y a `/tienda/estado`, que están fuera de `SectionLayout`, y el rail desaparece.
  2. Abrir un pedido (`/tienda/pedidos/:id`): ningún enlace del rail queda activo, por `NavLink end`.
  3. En `/tienda/saldo`, `/movimientos` o `/pagos`, "Mi tienda" del header no queda marcado, porque apunta a `/tienda/pedidos`.
  4. El detalle de la venta no tiene enlace "Volver a pedidos".
- **Esperado:** quedarse en la consola, con "Pedidos" activo en el detalle y "Mi tienda" activo en todo `/tienda/*`.
- **Captura:** `shots/shop/pedido-andres-iphone12-crtNight.png` (detalle sin enlace activo en el rail y sin enlace para volver).
- **Arreglo:**
  - En `src/app/layouts/SectionLayout.tsx`, quitar `end` del enlace de Pedidos o aceptar una propiedad `end` por enlace.
  - En `src/app/layouts/Shell.tsx`, el NavLink "Mi tienda" puede apuntar a `/tienda` (que ya redirige) para que quede activo en todo el prefijo.
  - En `src/app/routes.tsx`, mover `estado` dentro del grupo `SectionLayout` o sacarlo de `SHOP_LINKS`.
  - En `SalePage` (`ShopPages.tsx`), agregar `<Link to="/tienda/pedidos">← Pedidos</Link>`.

### SHOP-07 · El aviso de "publicaciones pausadas" solo aparece en Saldo (P2)

- **Área y pantalla:** `/tienda/pedidos` (lucia, saldo agotado), que es la portada de la consola.
- **Dónde ocurre:** en todos los viewports.
- **Pasos:** lucia, `/tienda` (redirige a `/tienda/pedidos`).
- **Esperado:** desde que entra, un aviso de que sus publicaciones están pausadas, con una llamada a "Recargar saldo".
- **Observado:** solo la lista de pedidos. El `StateIndicator` "agotado" vive únicamente en `/tienda/saldo`.
- **Captura:** `shots/shop/pedidos-lucia-phone360-classicDay.png`.
- **Arreglo:** un `Banner tone="notice"` en `SectionLayout`, si la sección es la tienda, o al menos en `OrderDeskPage` (`ShopPages.tsx`), cuando `commission.account.status === 'Exhausted'`, con un enlace a `/tienda/saldo`.

### SHOP-08 · Solicitud: el envío sin consentimiento no hace nada, la validación nativa sale en inglés y el resumen de errores tiene enlaces rotos (P2)

- **Área y pantalla:** `/tienda/solicitud` (julian).
- **Dónde ocurre:** en todos los viewports y looks.
- **Pasos y observado:**
  1. Llenar algunos campos sin marcar el consentimiento y pulsar "Enviar solicitud".
     - Primero salta la validación **nativa** del navegador sobre el `type="url"`, que viene prellenado con "https://" (inválido): "Please enter a URL.", en el idioma del navegador.
     - Corregida la URL, el `if (!consent) return;` hace que el botón **no haga nada**: no hay mensaje, ni foco, ni error en el checkbox. Solo queda la pista estática.
  2. Con consentimiento, y con un rechazo falso de 5 campos, aparece el ErrorSummary ("Revise 5 campos…") y recibe el foco (bien), pero:
     - Los dos errores de `paymentInstructions.*` (número de cuenta y titular) enlazan a `#app-paymentInstructions`, que es el campo **Banco**. Además generan ids y `key` de React duplicados.
     - "Suba al menos un documento" enlaza a `#app-documentUploadKeys`, un `fieldset` que no se puede enfocar: el foco se queda en el enlace.
     - Ningún campo recibe error en línea ni `aria-invalid` (0 en el DOM).
- **Esperado:**
  - Un error en el checkbox ("Debe aceptar…") y el foco en él.
  - Mensajes de validación de la app, en español.
  - Cada enlace del resumen lleva al campo correcto, y cada campo muestra su error.
- **Captura:** `shots/shop/solicitud-errores-iphone12-crtNight.png`.
- **Arreglo:** en `src/features/shop/ApplicationPage.tsx`:
  - `<form noValidate …>`.
  - Prellenar la URL vacía con `placeholder="https://"`.
  - Sin consentimiento, poner un estado local `consentError` y pasárselo al `Checkbox error=…`, más `focus()`.
  - Construir el `fieldId` con la ruta completa (`paymentInstructions.accountNumber` → `app-accountNumber`) y dar esos ids a los `TextField` de número y titular.
  - `tabIndex={-1}` en el fieldset de documentos.
  - Pasar `error={issueFor('city')}` y los demás a cada `TextField`.
- El mismo patrón de envío silencioso existe en `/vender/perfil` (`SellingPages.tsx`, `if (!consent) return;`): el error del checkbox solo se ve si ya hubo un rechazo del servidor.

### SHOP-09 · ErrorSummary: el título y la lista quedan lado a lado y apretados en celular (P2)

- **Área y pantalla:** `/tienda/solicitud`, `/vender/perfil` y cualquier formulario con `ErrorSummary`.
- **Dónde ocurre:** en todos los viewports. Es lo más visible en celular, donde el título ocupa 4 líneas en una columna estrecha y la lista otra columna.
- **Pasos:** provocar errores del servidor (ver SHOP-08).
- **Esperado:** el título arriba y la lista debajo, a todo el ancho.
- **Observado:** `ErrorSummary` reutiliza `.banner` (`display: flex`, en fila), así que el `<p>` del título y la `<ul>` quedan en columnas.
- **Captura:** `shots/shop/solicitud-errores-iphone12-crtNight.png`.
- **Arreglo, en el componente compartido:** en `src/ui/patterns/ErrorSummary.tsx`, agregar la clase `styles.summary`, y en `patterns.module.css`: `.summary { flex-direction: column; gap: var(--space-2); }`.

### SHOP-10 · Solicitud: "Ciudad" y "Titular" quedan pegados al campo de arriba por debajo de 640 px (P2)

- **Área y pantalla:** `/tienda/solicitud`.
- **Dónde ocurre:** phone360, iphone12 y phone414 (por debajo de 640 px). **No ocurre** desde 640 px, donde el par va en 2 columnas.
- **Pasos:** julian, `/tienda/solicitud` en phone360; bajar hasta "Enlace público" / "Ciudad" y "Número de cuenta" / "Titular".
- **Esperado:** el mismo espacio entre campos que en el resto del formulario. **Observado:** la etiqueta "Ciudad" queda pegada al input de "Enlace público", y lo mismo pasa con "Titular".
- **Captura:** `shots/shop/solicitud-phone360-classicDay.png`.
- **Arreglo:** en `src/features/shop/shop.module.css`, línea 64, `.pair:last-child > *` quita el margen a **ambos** campos del par, también cuando están apilados. Cambiarlo por `.pair:last-child > :last-child { margin-bottom: 0; }` o mover la regla dentro del `@media (min-width: 640px)`.

### SHOP-11 · Perfil de vendedor y Datos de pago no muestran los datos guardados (P2)

- **Área y pantalla:** `/vender/perfil` (valentina, ya vendedora) y `/tienda/pagos` (andres y lucia, tiendas verificadas con datos de pago).
- **Dónde ocurre:** en todos los viewports.
- **Pasos:** valentina, `/vender/perfil`; andres, `/tienda/pagos`.
- **Esperado:** el formulario precargado con lo que ven hoy los compradores, para editar.
- **Observado:**
  - En el perfil: nombre vacío, celular "+573" y ciudad "Bogotá" por defecto.
  - En pagos: todo vacío.
  - La tienda no puede comprobar qué cuenta están viendo los compradores, y "Guardar" sobrescribe a ciegas.
- **Capturas:** `shots/shop/perfil-valentina-phone360-crtNight.png` y `shots/shop/pagos-andres-ipadMiniPortrait-classicNight.png`.
- **Arreglo:**
  - En `src/features/selling/SellingPages.tsx` (`SellerProfileStepPage`), si el viewer ya es individual, inicializar el estado con su perfil, o redirigir a `/cuenta` si esa ruta existe para editarlo.
  - En `src/features/shop/ShopPages.tsx` (`PaymentInstructionsPage`), leer los datos actuales (de `verification.myStatus` o un query de lectura) y usarlos como valores iniciales. Si el backend no expone la lectura, al menos mostrar "Cuenta actual: Bancolombia ···1234".

### SHOP-12 · Datos de pago tras un rechazo: el foco se pierde y el error del titular no queda en su campo (P2)

- **Área y pantalla:** `/tienda/pagos` (andres).
- **Dónde ocurre:** en todos los viewports (probado en phone360 crtNight).
- **Pasos:** pulsar "Guardar" con el formulario vacío (rechazo falso con número de cuenta y titular).
- **Esperado:** el foco en un resumen o en el primer campo con error, y cada error junto a su campo.
- **Observado:**
  - Solo "Número de cuenta" recibe `error` (borde rojo y texto).
  - El error del titular aparece únicamente en el `Banner` de abajo, que además repite el del número de cuenta.
  - El foco termina en `<body>`, y no hay ErrorSummary como en la solicitud.
- **Captura:** `shots/shop/pagos-errores-phone360-crtNight.png`. El header aparece a mitad de la imagen porque es fijo y la captura es de página completa; no es un bug.
- **Arreglo:** en `ShopPages.tsx` (`PaymentInstructionsPage`), usar el mismo `ErrorSummary` que la solicitud y pasar `error` también al titular (`i.field.includes('holderName')`) y al banco. Quitar el `Banner` que repite los mensajes.

### SHOP-13 · El input de archivo nativo sale en inglés y en CRT queda recortado (P2)

- **Área y pantalla:** `/tienda/solicitud` (documentos) y `/tienda/saldo` (comprobante de la recarga). Es el componente compartido `UploadDropzone`.
- **Dónde ocurre:** en todos los viewports. En CRT con la columna estrecha, el nombre se recorta ("No fi…chosen").
- **Pasos:** abrir cualquiera de las dos pantallas.
- **Esperado:** "Elegir archivo / Ningún archivo seleccionado", en el estilo de la app. **Observado:** "Choose File / No file chosen", el texto del navegador en su idioma.
- **Capturas:** `shots/shop/solicitud-archivo-invalido-iphone12-crtNight.png` y `shots/shop/saldo-andres-ipadMiniPortrait-classicNight.png`.
- **Arreglo:** en `src/ui/patterns/UploadDropzone.tsx`, ocultar el input visualmente (sin `display: none`, para que siga siendo enfocable) y mostrar un `<label htmlFor={id} className="button-link">Elegir archivo</label>` junto a un `<span>` con el nombre del archivo o "Ningún archivo seleccionado". El foco visible debe pasar al label con `:focus-within`.
- Además, el mensaje "Sube el comprobante para poder enviar la recarga." queda pegado al borde de la dropzone, sin margen superior.
- No es un hallazgo: la alerta de iOS zoom del barrido sobre este input es un falso positivo, porque un input de archivo no abre teclado.

### SHOP-14 · La casilla de consentimiento mide 20 px (P2)

- **Área y pantalla:** `/tienda/solicitud` y `/vender/perfil`. Es el componente compartido `Checkbox`.
- **Dónde ocurre:** en todos los viewports y looks.
- **Observado:** el `input` mide 20×20 px (`.checkbox { width: 1.25rem }`). Lo clasifico como P2 y no como P1 porque la etiqueta asociada (`htmlFor`) también activa la casilla, así que el objetivo efectivo es mayor. Aun así, la casilla sola queda por debajo de 24 px, y la etiqueta de la solicitud contiene un enlace ("aviso de privacidad"), así que tocar el texto puede abrir el enlace en vez de marcar.
- **Captura:** `shots/shop/solicitud-phone360-classicDay.png`.
- **Arreglo:** en `src/ui/primitives/controls.module.css`, `.checkbox { width: 1.5rem; height: 1.5rem; }`, y en `@media (pointer: coarse)` un área de toque de 44 px en `.checkField` (padding en el label).

### SHOP-15 · Mezcla de "tú" y "usted" dentro de la tienda (P2)

- **Área y pantalla:** la consola y la solicitud, que tratan de usted.
- **Observado:**
  - Saldo: "como aparece en **tu** banco", "**Tus** recargas", "**Sube** el comprobante…".
  - Detalle del pedido: "confirma que **recibiste** la transferencia".
  - Errores de `UploadDropzone`: "**Sube tu** archivo…" y "Sube una versión más liviana".
  - El banner de felipe ("tú"; ver SHOP-02).
  - Los pasos del Track: "**Envía** la solicitud", "**Vende** con la insignia".
  - Datos de pago tras el rechazo: "**Revisa** 2 campos" (el anuncio de `useAction`).
- **Capturas:** `shots/shop/saldo-andres-ipadMiniPortrait-classicNight.png` y `shots/shop/pedido-andres-iphone12-crtNight.png`.
- **Arreglo:**
  - Pasar a usted las cadenas de `ShopPages.tsx` (`BalancePage`, `SalePage`, `TRACK`).
  - En `UploadDropzone.tsx`, aceptar una propiedad `register: 'tu' | 'usted'`, o redactar en impersonal: "Suba un archivo PDF…" / "El archivo debe ser…".
  - En `PaymentInstructionsPage`, usar `t.form.summaryUsted`.
  - "Tus recargas" y la leyenda "Recargas" se repiten: dejar solo una.

### SHOP-16 · Tablas apiladas entre 768 y 1023 px, donde cabría la tabla (P3)

- **Área y pantalla:** `/tienda/pedidos`, `/tienda/movimientos` y la lista de recargas de `/tienda/saldo`.
- **Dónde ocurre:** ipadMiniPortrait (768), ipadAirPortrait (820) e ipadProPortrait (1024 queda en el límite: ya va en tabla).
- **Observado:** con 700 px o más de ancho útil y 3 o 4 columnas, la tabla sigue en tarjetas apiladas. Eso alarga la página y desperdicia ancho.
- **Captura:** `shots/shop/movimientos-andres-ipadMiniPortrait-classicNight.png`.
- **Arreglo:** en `src/ui/patterns/patterns.module.css`, bajar el `@media (max-width: 1023px)` de `.stacking` a `max-width: 767px`, o hacerlo configurable por tabla (`stackBelow`) en `DataTable.tsx`.

### SHOP-17 · Páginas largas en celular: la solicitud y el estado (P3)

- **Área y pantalla:** `/tienda/solicitud` y `/tienda/estado`.
- **Observado:**
  - En la solicitud, por debajo de 960 px, el bloque "Qué gana su tienda" va **antes** del formulario y lo empuja casi una pantalla hacia abajo.
  - En el estado, los 3 pasos son tarjetas grandes una debajo de otra (unos 1.100 px en phone360).
  - El sello "En revisión" usa un ✓, que se lee como "aprobado".
- **Capturas:** `shots/shop/solicitud-iphone12-crtNight.png` y `shots/shop/estado-laura-phone360-classicDay.png`.
- **Arreglo:**
  - En `shop.module.css`, por debajo de 960 px: `.aside { order: 2 }`, o convertir los beneficios en un `<details>` compacto.
  - En `.track`, por debajo de 720 px, una línea de tiempo vertical compacta (círculo y texto en una fila) en lugar de tarjetas.
  - En el sello pendiente, usar un reloj o unos puntos suspensivos en vez del ✓.

### SHOP-18 · Indicador de estado centrado frente a textos de varias líneas (P3)

- **Área y pantalla:** `StateIndicator` en las tablas apiladas y en el saldo.
- **Observado:** el punto (`.state::before`) se centra verticalmente cuando la etiqueta ocupa 2 o 3 líneas (`align-items: center`), así que no queda alineado con la primera línea.
- **Arreglo:** en `src/ui/patterns/patterns.module.css`, `.state { align-items: baseline }` o `.state::before { align-self: flex-start; margin-top: 0.45em }` (componente compartido).

---

## Notas para la consolidación

Problemas que vienen de componentes compartidos o del shell y que otros inspectores probablemente también vean:

- **`DataTable` (`src/ui/patterns/DataTable.tsx` + `patterns.module.css`):**
  - Celdas compuestas que se meten en la columna de la etiqueta en modo apilado (SHOP-03).
  - Enlaces de celda de 17 a 19 px en modo tabla y de 25 px apilados (SHOP-04).
  - Apilado hasta 1023 px, incluso en iPad vertical (SHOP-16).
  - Afecta también a pedidos del comprador, admin y cualquier listado.
- **`FxCountUp` (`src/ui/fx/adapters.tsx`):** doble signo con valores negativos (SHOP-01). Revisar cualquier otro contador que pueda ser negativo.
- **`ExplainabilityBanner`:**
  - Muestra `humanMessage` sin filtrar y aplica el tono `done` (verde) a `outcome: allowed` aunque el contexto sea un rechazo.
  - `.why summary` mide 32 px (SHOP-02).
- **`ErrorSummary`:**
  - Hereda `.banner` en fila: título y lista lado a lado (SHOP-09).
  - El `fieldId` a partir de `field.split('.')[0]` produce enlaces e ids duplicados en campos anidados (SHOP-08).
- **`UploadDropzone`:** input de archivo nativo en el idioma del navegador y mensajes de error en "tú" (SHOP-13 y SHOP-15).
- **`Checkbox` (`controls.module.css`):** casilla de 20 px (SHOP-14).
- **Rail de `SectionLayout` (`layouts.module.css` `.rail`):**
  - 3 filas en celular (SHOP-05).
  - `NavLink end` deja sin activo las subrutas, por ejemplo el detalle (SHOP-06).
  - Afecta igual a Cuenta y Admin.
- **Shell:** "Mi tienda" apunta a `/tienda/pedidos` y no queda activo en el resto de `/tienda/*` (SHOP-06).
- **Patrón de formularios:**
  - Formularios con `if (!consent) return;` que no dan respuesta (solicitud y perfil).
  - `type="url"` sin `noValidate`: aparecen mensajes nativos en inglés.
  - `TextField` sin `error` en la mayoría de los campos.
  - Conviene una revisión transversal de `useAction` + `ErrorSummary` + `error` por campo.
- **Bugs ya conocidos, vistos en esta área (no se repiten como hallazgos):**
  - Header en 2 filas en celular y en ipadMiniPortrait (768 px), con las herramientas solas en la segunda fila: `shots/shop/pedidos-andres-ipadMiniPortrait-classicNight.png`.
  - Panel Apariencia y menús `<details>` sin Escape.
  - Enlaces del footer de 15 a 17 px.
  - Corchetes de CRT en `.button`: "[ CONFIRMAR QUE RECIBÍ EL PAGO ]" se parte en 2 líneas en iphone12 (`pedido-andres-iphone12-crtNight.png`).
- **Falsos positivos descartados del barrido:**
  - `clippedText` sobre `VisuallyHidden` (texto solo para lectores de pantalla, por diseño).
  - "Apariencia" recortado en celular (la etiqueta se oculta a propósito).
  - `skipLink` fuera de pantalla (por diseño hasta recibir el foco).
  - `.vhs-*` (efecto CRT).
  - iOS zoom en `input[type=file]`.
