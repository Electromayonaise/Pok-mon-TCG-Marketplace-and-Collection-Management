# QA responsive: trading (ofertas e intercambios)

- **Área:** trading. Prefijo `TRD`.
- **Fecha:** 2026-12-06.
- **Entorno:** build local (`vite preview` en :4173) con proxy a `next dev` y el demo seed. Chromium headless del kit compartido.
- **Código revisado:** `A:\Deployments\tezg-frontend\src\features\trading\` (`TradingPages.tsx`, `TermsEditor.tsx`), `src/ui/patterns/page.module.css`, `src/ui/primitives/controls.*`.

## Pantallas cubiertas

| Ruta | Persona | Estado o caso |
|---|---|---|
| `/ofertar/pj57js16ycn7x99sdr1kbhtn` | julian | Mew ex de valentina, abierta a intercambio. Formulario vacío, con dos cartas y dinero, y envío vacío con el rechazo simulado. |
| `/ofertar/cdmdz26j7ssgjbxofvm9sqcm` | julian | Mew ex de andres, NO abierta a intercambio. Formulario y envío vacío con el rechazo simulado. |
| `/actividad/intercambios` | julian, valentina | Lista "Todas". |
| `/intercambios/xrsp92dp1mr3n70e43zwx7xr` | julian (proponente), valentina (vendedora) | Abierta, turno del vendedor. Formulario de contraoferta abierto sin enviar. |
| `/intercambios/cwl46avoqjrsk9zizc266yjg` | camila (proponente), valentina (vendedora) | Contraofertada, turno del proponente. Formulario de contraoferta abierto sin enviar. |
| `/intercambios/amonr89q0cjgr0uzamvdp7j8` | julian (proponente), mateo (vendedor) | Aceptada y completada por ambos. Diálogo "Cancelar intercambio" abierto y cerrado con Volver/Escape. |
| `/intercambios/rn9h4mdmjcufg4yk5ad7y6pn` | julian, valentina | Retirada. |
| `/intercambios/detj1u1j22md70wycndfn177` | camila, mateo | Rechazada. |

Ninguna mutación llegó al backend. Una ruta de Playwright interceptaba en el contexto todas las llamadas `trading.(offer|counter|accept|reject|withdraw|cancel|confirmCompletion)` y respondía con un rechazo simulado: `EmptyTradeOffer` para términos vacíos y `QaBlocked` para el resto.

## Matriz corrida

- **Barrido 1:** 17 pantallas o estados × `kit.ALL_VIEWPORTS` (13) × `kit.CORE_LOOKS` (4) = 680 corridas de `kit.check`, sin errores.
- **Barrido 2 (overflow):** se repitió después de la corrección del kit (overflow medido contra el ancho del dispositivo). 17 pantallas × teléfonos (phone360, iphone12, phone414) e iPads (mini, Air y Pro, vertical y horizontal) × crtNight y classicDay = 306 corridas. **Overflow horizontal: 0 px en todas y ningún elemento culpable.** El único texto recortado es la etiqueta "Apariencia" del shell. Los únicos fijos fuera del viewport son el skip link, que es lo esperado, y el `vhs-head` del efecto CRT.
- **Capturas** (41, en `shots/trading/`):
  - las 17 pantallas en iphone12 crtNight a página completa;
  - una selección en phone360 classicDay, ipadMiniPortrait classicNight e ipadAirLandscape crtNight;
  - una captura por hallazgo.
- **Estados interactivos:** agregar cartas (búsqueda, resultados, Estado y Cantidad), error de validación del servidor, formulario de contraoferta, diálogo de cancelar en phone360, iphone12 y iPad mini.
- **Teclado y foco:** desktop1280 e ipadMiniPortrait, en crtNight y classicDay.
- **axe (WCAG 2.2 AA):** las 17 pantallas en crtNight y classicDay. **0 violaciones.**

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 1 |
| P1 | 3 |
| P2 | 10 |
| P3 | 3 |
| **Total** | **17** |

Los 3 problemas más graves:

1. **TRD-01 (P0).** "Buscar", o Enter en "Agregar carta", recarga la página y se pierde lo escrito. El buscador de `TermsEditor` es un `<form>` anidado dentro del formulario de oferta y del de contraoferta. No se puede agregar ninguna carta a una oferta ni a una contraoferta.
2. **TRD-02 (P1).** La contraoferta del vendedor usa los textos del proponente ("Lo que ofreces", "Dinero que agregas") y viene precargada con las cartas del otro. El vendedor no puede saber qué está pidiendo.
3. **TRD-03 (P1).** Un intercambio completado por ambas partes se sigue mostrando como "Aceptada", con los botones "Ya hicimos el intercambio" y "Cancelar intercambio". No hay estado final.

---

## Hallazgos

### TRD-01 · P0 · El buscador de cartas recarga la página: no se pueden agregar cartas

- **Área y pantalla:** `/ofertar/:listingId` (formulario "Tu oferta") e `/intercambios/:offerId` (formulario "Tu contraoferta").
- **Dónde:** todos los viewports y looks, porque es un fallo de estructura y no de layout. Probado en phone360 classicDay, iphone12 crtNight e iPad mini.
- **Pasos:**
  1. Como valentina, abrir `/intercambios/xrsp92dp1mr3n70e43zwx7xr` y pulsar "Contraofertar".
  2. Escribir 70000 en el campo de dinero.
  3. En "Agregar carta", escribir "Pikachu" y pulsar "Buscar" o Enter.
- **Esperado:** aparecen los resultados debajo del buscador y el formulario conserva lo escrito.
- **Observado:**
  - El navegador hace un envío nativo (`defaultPrevented=false`) y navega a `.../intercambios/xrsp92dp1mr3n70e43zwx7xr?`, recargando la página.
  - El formulario de contraoferta desaparece, los 70000 se pierden y no aparece ningún resultado.
  - En `/ofertar` pasa lo mismo: la página se recarga vacía.
  - El navegador ignora el `<form>` interno porque está anidado (HTML inválido), así que "Buscar" (`type="submit"`) envía el formulario externo y nunca se ejecuta el `onSubmit` de React del buscador.
- **Captura:** `shots/trading/bug-buscar-antes-phone360-classicDay.png` (antes) y `shots/trading/bug-buscar-despues-phone360-classicDay.png` (después de pulsar Buscar).
- **Sugerencia de arreglo:** `src/features/trading/TermsEditor.tsx`, línea 56. No renderizar un `<form>`:
  ```tsx
  <div className={styles.filters} role="search">
    <TextField … onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setSubmitted(query.trim()); } }} />
    <Button type="button" onClick={() => setSubmitted(query.trim())}>{tr('Buscar')}</Button>
  </div>
  ```
  - Los "Agregar" de los resultados y "Quitar" ya son botones sin submit. Comprobar que todos tengan `type="button"`, porque dentro del `<form>` externo un `<button>` sin tipo envía la oferta.
  - Agregar una prueba de Testing Library: Enter en el buscador no llama a `trading.offer` ni a `trading.counter`.

### TRD-02 · P1 · La contraoferta del vendedor dice "Lo que ofreces / Dinero que agregas" y viene con las cartas del proponente

- **Área y pantalla:** `/intercambios/:offerId`, rol vendedor, al pulsar "Contraofertar".
- **Dónde:** todos los viewports y looks.
- **Pasos:** como valentina, abrir `/intercambios/xrsp92dp1mr3n70e43zwx7xr` y pulsar "Contraofertar".
- **Esperado:** el vendedor ve lo que le ofrecen y lo que pide a cambio, con textos de su lado, por ejemplo "Lo que te ofrecen" y "Dinero que pides que agregue".
- **Observado:**
  - Ve "Lo que ofreces" con las cartas de julian (Pikachu ex, Mew ex) y "Dinero que agregas (opcional)" con $50.000.
  - Si edita el dinero, no está claro si está poniendo plata él o pidiéndola.
  - Para el proponente, en el caso de camila, el texto sí es correcto.
- **Captura:** `shots/trading/t-open-seller-counterform-iphone12-crtNight.png` y `shots/trading/t-open-seller-counterform-ipadAirLandscape-crtNight.png`.
- **Sugerencia de arreglo:** en `src/features/trading/TermsEditor.tsx`, agregar la prop `perspective: 'proposer' | 'seller'` y cambiar con ella el `<h3>` (línea 37) y la etiqueta de `TextField` (línea 73). En `TradingPages.tsx`, línea 181, pasar `perspective={iAmSeller ? 'seller' : 'proposer'}`. El formulario de contraoferta también debería tener un `<h2>` visible, como "Tu contraoferta".

### TRD-03 · P1 · Un intercambio completado sigue como "Aceptada" y con sus acciones

- **Área y pantalla:** `/intercambios/amonr89q0cjgr0uzamvdp7j8` (julian y mateo ya confirmaron) y su fila en `/actividad/intercambios`.
- **Dónde:** todos los viewports y looks, desde ambos lados.
- **Pasos:** como julian o como mateo, abrir el intercambio.
- **Esperado:** se ve que el intercambio terminó (por ejemplo, el estado "Completado" o "Ambos confirmaron") y no se ofrece ni confirmar de nuevo ni cancelar.
- **Observado:**
  - El estado sigue en "Aceptada".
  - Siguen visibles "Ya hicimos el intercambio" (primario) y "Cancelar intercambio" (destructivo), además de la tarjeta "Para encontrarse".
  - En la lista también aparece como "Aceptada".
  - El DTO de `trading.get` no expone la confirmación: el backend tiene `confirmCompletion`, pero la vista no recibe ningún campo que diga quién confirmó.
- **Captura:** `shots/trading/t-accepted-proposer-iphone12-crtNight.png`, `shots/trading/t-accepted-seller-phone360-classicDay.png` y `shots/trading/t-accepted-proposer-ipadMiniPortrait-classicNight.png`.
- **Sugerencia de arreglo:**
  - **Backend:** agregar `completedByMe` / `completedByOther` (o un estado `Completed`) a la vista en `backend/src/modules/trading/application/trd.v2.ts`.
  - **Frontend, `TradingPages.tsx`, líneas 188 a 195:**
    - Ocultar "Ya hicimos el intercambio" cuando yo ya confirmé, y mostrar en su lugar "Esperando que la otra persona confirme".
    - Si ambos confirmaron, mostrar un estado final y ocultar "Cancelar intercambio".
    - Agregar ese estado a `OFFER_STATUS` para que la lista lo muestre.

### TRD-04 · P1 · En la lista, la única entrada al detalle es un enlace de 17 a 19 px de alto, y todas las filas se ven iguales

- **Área y pantalla:** `/actividad/intercambios`, como julian y como valentina.
- **Dónde:** teléfonos e iPads, todos los looks. En desktop el problema es el mismo, pero allí es menos grave.
- **Pasos:** abrir `/actividad/intercambios` y tocar una fila.
- **Esperado:**
  - Se puede tocar toda la fila, o un objetivo de 44 px o más.
  - La fila dice de qué carta es el intercambio, con quién, si la oferta es enviada o recibida, y si es mi turno.
- **Observado:**
  - Solo el texto "Intercambio · ronda 1" es enlace, con 17 a 19 px de alto (menos de 24 px: P1). El resto de la fila no responde.
  - Todos los títulos son iguales ("Intercambio · ronda 1"). Nada dice qué carta se pide, quién es la contraparte ni si me toca responder. Solo distingue "Última oferta", que es lo que da el proponente.
- **Captura:** `shots/trading/mis-julian-phone360-classicDay.png`, `shots/trading/mis-valentina-iphone12-crtNight.png` y `shots/trading/mis-valentina-ipadAirLandscape-crtNight.png`.
- **Sugerencia de arreglo:**
  - `src/ui/patterns/page.module.css`: hacer clicable toda la tarjeta. Es un patrón compartido, así que sirve también para pedidos:
    ```css
    .rowItem:has(h3 a) { position: relative; }
    .rowItem h3 a::after { content: ''; position: absolute; inset: 0; }
    ```
    Si el `:has` preocupa, usar una clase `.rowItemLink`.
  - `TradingPages.tsx`, línea 95: cambiar el título a `{listingTitle} · con {contraparte}` y agregar un indicador "Te toca responder" cuando `myTurn`.

### TRD-05 · P2 · "Rechazar" y "Retirar mi oferta" son irreversibles con un toque y sin confirmación

- **Área y pantalla:** `/intercambios/:offerId`, en estado abierto o contraofertado.
- **Dónde:** todos los viewports. En teléfono, "Rechazar" queda a 8 px de "Contraofertar" dentro de la fila de acciones que se envuelve.
- **Pasos:** como valentina, abrir `xrsp92…` y mirar la fila "Aceptar · Contraofertar · Rechazar". Como julian, abrir el mismo intercambio y mirar "Retirar mi oferta".
- **Esperado:** las acciones terminales piden confirmación, igual que "Cancelar intercambio", que ya usa `ConfirmDialog`.
- **Observado:** las dos se ejecutan al primer toque (líneas 173 y 177). En el QA quedaron bloqueadas por la intercepción.
- **Captura:** `shots/trading/t-open-seller-iphone12-crtNight.png` y `shots/trading/t-open-proposer-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, reutilizar el `ConfirmDialog` de "Cancelar intercambio" para "Rechazar" y "Retirar mi oferta".

### TRD-06 · P2 · El proponente ve "Retirar mi oferta" junto al formulario de contraoferta abierto

- **Área y pantalla:** `/intercambios/cwl46avoqjrsk9zizc266yjg`, como camila, después de pulsar "Contraofertar".
- **Dónde:** todos los viewports.
- **Pasos:** como camila, abrir `cwl46…` y pulsar "Contraofertar".
- **Esperado:** mientras se edita la contraoferta solo se ven sus acciones: enviar y cancelar.
- **Observado:** "Retirar mi oferta" queda visible sobre el formulario. La condición de la línea 176, `t.status === 'Open' && !iAmSeller`, no considera `countering`. Junto con el "Rechazar" de la fila de turno, el proponente tiene dos salidas destructivas distintas.
- **Captura:** `shots/trading/t-counter-proposer-counterform-phone360-classicDay.png` y `shots/trading/t-counter-proposer-counterform-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, línea 176, cambiar la condición a `t.status === 'Open' && !iAmSeller && !countering`.

### TRD-07 · P2 · En una publicación no abierta a intercambio se muestra igual el formulario completo, y el error no lo explica

- **Área y pantalla:** `/ofertar/cdmdz26j7ssgjbxofvm9sqcm` (andres), como julian.
- **Dónde:** todos los viewports y looks.
- **Pasos:** abrir la ruta y pulsar "Enviar oferta" sin agregar nada.
- **Esperado:** si la carta no está abierta a intercambio, se muestra el aviso y un enlace a la publicación o a contactar al vendedor, sin formulario.
- **Observado:**
  - Aparece el banner "Esta carta no está abierta a intercambios…", pero debajo sigue el formulario completo y activo.
  - Al enviar, el error es "Agrega una carta o un monto a tu oferta." (el `EmptyTradeOffer` del servidor) y no dice que la carta no acepta intercambios.
- **Captura:** `shots/trading/ofertar-andres-iphone12-crtNight.png` y `shots/trading/ofertar-andres-vacia-rechazo-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, líneas 60 y 61, renderizar `<form>` solo si `l.openToTrade`. En caso contrario, mostrar el banner con un `Link` a `/publicaciones/:id`, o a contactar.

### TRD-08 · P2 · Una oferta vacía se envía al servidor: no hay validación en el cliente

- **Área y pantalla:** `/ofertar/:listingId` y el formulario de contraoferta.
- **Dónde:** todos los viewports.
- **Pasos:** abrir `/ofertar/pj57js16ycn7x99sdr1kbhtn` y pulsar "Enviar oferta" sin cartas ni dinero.
- **Esperado:** el botón avisa en el cliente, sin llamar al servidor, que hay que agregar una carta o un monto.
- **Observado:**
  - Se llama a `trading.offer` con `offeredItems: []` y `cashCop: 0`. En el QA se interceptó y se respondió con el `EmptyTradeOffer` simulado.
  - El error sale en el banner. El foco va al banner (borde de 3 px visible), lo cual está bien.
- **Captura:** `shots/trading/ofertar-valentina-vacia-rechazo-iphone12-crtNight.png` y `shots/trading/ofertar-valentina-vacia-rechazo-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, en `submit` y en el `onSubmit` de la contraoferta, cortar antes de llamar al servidor si `!terms.offeredItems.length && !terms.cashCop`, y mostrar el mismo mensaje de `messages.generated.ts`.

### TRD-09 · P2 · Historial: "Tú ofreció", "Tú contraofertó"

- **Área y pantalla:** `/intercambios/:offerId`, lista "Rondas del intercambio".
- **Dónde:** todos los viewports y looks, en cualquier ronda propia.
- **Pasos:** como julian, abrir `xrsp92…` o `amonr89…`.
- **Esperado:** "Ofreciste: …", "Contraofertaste: …", "Aceptaste".
- **Observado:** "**Tú** ofreció: Pikachu ex (NM) + …". La línea 163 combina `tr('Tú')` con `ACTION_WORDS`, que está en tercera persona.
- **Captura:** `shots/trading/t-accepted-proposer-ipadMiniPortrait-classicNight.png` y `shots/trading/t-open-proposer-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, agregar un `ACTION_WORDS_ME` en segunda persona y usarlo cuando `r.actor === myRole`, sin el "Tú".

### TRD-10 · P2 · Las tarjetas que siguen al historial quedan pegadas a él

- **Área y pantalla:** `/intercambios/:offerId`. La tarjeta "Para encontrarse" (aceptada) y el formulario de contraoferta quedan pegados a la lista de rondas.
- **Dónde:** todos los viewports y looks. Se nota más en iPad mini y en phone360 classicDay.
- **Pasos:** abrir `amonr89…` como julian, o `xrsp92…` como valentina y pulsar "Contraofertar".
- **Esperado:** la misma separación vertical que entre las demás tarjetas.
- **Observado:** 0 px entre la última fila del historial y la tarjeta siguiente. `.rowList` no tiene `margin-bottom` y `.card` solo tiene margen inferior.
- **Captura:** `shots/trading/t-accepted-proposer-ipadMiniPortrait-classicNight.png` y `shots/trading/t-open-seller-counterform-ipadMiniPortrait-classicNight.png`.
- **Sugerencia de arreglo:** en `src/ui/patterns/page.module.css` (compartido), agregar `.rowList { margin-bottom: var(--space-6); }`, o al menos `.rowList + .card, .rowList + .actions { margin-top: var(--space-6); }`.

### TRD-11 · P2 · Las filas de cartas ofrecidas se envuelven de forma irregular

- **Área y pantalla:** "Lo que ofreces" en `/ofertar/:listingId` y en la contraoferta.
- **Dónde:**
  - Más visible en ipadAirLandscape y en iPad mini: con dos cartas, la primera fila tiene Estado y Cantidad en línea y la segunda los parte distinto, según el largo del nombre.
  - En teléfonos se apila, pero "Quitar" queda suelto a la derecha.
- **Pasos:** abrir `/ofertar/pj57js16ycn7x99sdr1kbhtn` y agregar Pikachu ex y Mew ex (ver TRD-01: hoy solo se puede invocando el submit de React).
- **Esperado:** las filas están alineadas en columnas: nombre, Estado, Cantidad, Quitar.
- **Observado:** `.rowItem` (flex-wrap, space-between) reparte los controles según el ancho del nombre y cada fila queda distinta.
- **Captura:** `shots/trading/ofertar-valentina-filled-ipadMiniPortrait-classicNight.png`, `shots/trading/ofertar-valentina-filled-phone360-classicDay.png` y `shots/trading/t-open-seller-counterform-ipadAirLandscape-crtNight.png`.
- **Sugerencia de arreglo:** en `TermsEditor.tsx`, línea 43, usar una clase propia en lugar de `.rowItem`, en un `TermsEditor.module.css` nuevo:
  ```css
  .offeredItem { display: grid; grid-template-columns: 1fr auto auto auto; align-items: end; gap: var(--space-3); }
  @media (max-width: 640px) {
    .offeredItem { grid-template-columns: 1fr 1fr auto; }
    .offeredItem > :first-child { grid-column: 1 / -1; }
  }
  ```

### TRD-12 · P2 · "Contraofertar" no mueve el foco al formulario, y "Cancelar" lo deja en `<body>`

- **Área y pantalla:** `/intercambios/:offerId`.
- **Dónde:** probado con teclado en desktop1280 e ipadMiniPortrait. En teléfono el formulario aparece debajo del pliegue sin que la página se desplace.
- **Pasos:** como valentina, abrir `xrsp92…`, enfocar "Contraofertar" y pulsar Enter. Luego pulsar "Cancelar".
- **Esperado:** el foco pasa al encabezado o al primer campo del formulario. Al cancelar, el foco vuelve a "Contraofertar".
- **Observado:**
  - El formulario aparece, pero el foco queda en un botón que ya no existe (se desmonta) y cae a `body`.
  - Al cancelar pasa lo mismo.
  - El formulario no tiene encabezado visible: solo `aria-label`.
- **Captura:** `shots/trading/t-open-seller-counterform-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, en el formulario de contraoferta (línea 180), agregar `<h2 tabIndex={-1} ref={headingRef}>{tr('Tu contraoferta')}</h2>` y llamar a `headingRef.current?.focus()` en un `useEffect` cuando `countering` pasa a no nulo. Al cancelar, devolver el foco a un ref de "Contraofertar".

### TRD-13 · P2 · En teléfono, los resultados de búsqueda empujan el dinero y "Enviar" muy abajo

- **Área y pantalla:** `/ofertar/:listingId` y la contraoferta, después de buscar.
- **Dónde:** teléfonos (phone360, iphone12, phone414). En iPad es aceptable.
- **Pasos:** buscar "Pikachu" en "Agregar carta".
- **Esperado:** resultados compactos, de 4 a 5 visibles con "Ver más", y el campo de dinero y "Enviar oferta" alcanzables.
- **Observado:** 8 resultados con arte grande, que ocupan alrededor de 2,5 pantallas en phone360 antes del dinero y del envío.
- **Captura:** `shots/trading/ofertar-valentina-filled-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** en `TermsEditor.tsx`, líneas 60 a 70, usar una miniatura de unos 40 px en la fila de resultado, limitar a 5 con "Ver más resultados", y limpiar los resultados después de "Agregar".

### TRD-14 · P2 · No hay comparación "lo que das / lo que recibes", y el iPad horizontal desperdicia dos tercios del ancho

- **Área y pantalla:** `/intercambios/:offerId`, todos los estados.
- **Dónde:**
  - Todos los viewports.
  - En ipadAirLandscape y en iPad Pro, la columna `.narrow` (36rem) deja más de 600 px vacíos.
  - En 360 px y en iPad vertical no hay comparación lado a lado ni apilada: solo el historial.
- **Pasos:** como valentina, abrir `cwl46…` (contraofertada).
- **Esperado:** dos bloques, uno con lo que recibe cada parte (la carta publicada, con su imagen) y otro con lo que se ofrece a cambio, en la última ronda. Lado a lado desde 860 px y apilados por debajo.
- **Observado:**
  - Solo hay un "Por: <publicación>" en línea y el historial de rondas.
  - Cada ronda muestra solo los términos ofrecidos. Una contraoferta del vendedor como "Venusaur ex (LP) + $8.000" no dice en qué dirección va el dinero.
- **Captura:** `shots/trading/t-counter-seller-ipadAirLandscape-crtNight.png` y `shots/trading/t-counter-seller-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** en `TradingPages.tsx`, en `TradePage`, agregar arriba del historial un `<div className={styles.split}>` con dos `.card`: "Recibes" y "Das". Cada uno se calcula según `iAmSeller` a partir de `listing.data` y de los términos actuales. `.split` ya existe en `page.module.css` y cambia a 2 columnas en 860 px. En iPad horizontal, ampliar `.narrow` a `max-width: 56rem` para esta página.

### TRD-15 · P3 · El texto de "Para encontrarse" sigue sonando a propuesta después de aceptar

- **Área y pantalla:** `/intercambios/amonr89…`, tarjeta "Para encontrarse".
- **Dónde:** todos los viewports.
- **Observado:** "Te propongo… ¿Te interesa?" en un intercambio ya aceptado.
- **Captura:** `shots/trading/t-accepted-seller-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en el backend, `backend/src/modules/listings/domain/contact.ts`, agregar una variante para un intercambio aceptado ("Ya aceptamos el intercambio de X por Y. ¿Dónde y cuándo nos vemos?").

### TRD-16 · P3 · El nombre de la carta agregada muestra "Carta" un momento antes de resolverse

- **Área y pantalla:** "Lo que ofreces", justo después de "Agregar".
- **Dónde:** todos los viewports. Se nota más con la red lenta del primer arranque.
- **Sugerencia de arreglo:** en `TermsEditor.tsx`, guardar el `name` del resultado al agregar, o mostrar un `Skeleton` de texto en lugar de "Carta".

### TRD-17 · P3 · Los nombres de expansión aparecen en inglés ("Surging Sparks")

- **Área y pantalla:** los resultados de "Agregar carta" y el resumen de términos.
- **Nota:** es probable que venga de los datos del catálogo. Si el inspector de catálogo ya lo reportó, consolidarlo allí.

---

## Verificado sin problemas

- **Overflow:** 0 px en las 306 corridas de teléfono e iPad del barrido 2, medido contra el ancho del dispositivo.
- **Zoom de iOS:** ningún input con font-size menor a 16 px.
- **axe:** 0 violaciones en las 17 pantallas, crtNight y classicDay.
- **Teclado:** el orden de Tab es lógico, el foco es visible (`outline` sólido de 2 px) en ambos looks y nada queda atrapado.
- **Diálogo "¿Cancelar el intercambio?":** abre con el foco en "Volver", Escape lo cierra y el foco vuelve a "Cancelar intercambio". Se ve bien en 360 px, iphone12 e iPad mini (`shots/trading/dialogo-cancelar-*.png`).
- **Errores de página:** ninguno.
- **Selects Estado y Cantidad:** usan `min-height: var(--target-min)`.

## Bugs ya conocidos que también aparecen en trading (no se repiten)

- **Header partido o truncado** en teléfonos ("Mi colecc…", "Activ…") y en 2 filas en iPad mini vertical.
- **Corchetes CRT de `.button` / `.button-link`:**
  - "[ YA HICIMOS EL INTERCAMBIO ]" se envuelve en 390 px y deja "]" solo en la última línea.
  - "Abrir WhatsApp" (`.button-link primary`) usa un estilo de corchete distinto al de los `Button`.
- **`Banner .glyph` partido:** "[--]" en el banner de andres.
- **Enlaces del pie de 17 px.**
- **Panel "Apariencia" fuera del viewport:** la etiqueta "Apariencia" sale recortada en el barrido.

## Notas para la consolidación

- **`TermsEditor` (trading, compartido entre oferta y contraoferta):** TRD-01 es un solo arreglo, el `<form>` anidado. Conviene revisar si otro feature usa `role="search"` con `<form>` dentro de otro `<form>`. Buscar en el repo `role="search"` en componentes que se montan dentro de formularios, por ejemplo los editores de colección o de publicación.
- **`src/ui/patterns/page.module.css`:**
  - **`.rowList`:** no tiene `margin-bottom`, así que todo lo que sigue a una lista queda pegado (TRD-10). Probablemente pase lo mismo en pedidos, mensajes y reseñas.
  - **`.rowItem`:** el título-enlace es la única zona tocable, de 17 a 19 px (TRD-04). Hacer clicable toda la tarjeta en el patrón compartido arregla también las listas de pedidos y mensajes.
  - **`.rowItem` como fila de formulario:** flex-wrap con space-between da filas irregulares cuando lleva controles (TRD-11). Mejor un patrón de fila de formulario en grid.
- **`ActivityNav` → `TabNav`:** en 360 a 414 px las pestañas Pedidos · Intercambios · Mensajes · Sugerencias se parten en 2 filas ("Sugerencias" queda sola abajo; `shots/trading/mis-julian-phone360-classicDay.png`). Es el mismo componente que en `/actividad/pedidos`, así que conviene consolidarlo con orders. Arreglo sugerido en el CSS de `TabNav`: `overflow-x: auto; flex-wrap: nowrap; scroll-snap-type: x proximity`, con indicador de desplazamiento.
- **Botones irreversibles sin confirmación (TRD-05):** si otras áreas tienen "Rechazar" o "Retirar" con un toque, como solicitudes o pedidos, conviene definir una regla común: toda acción terminal usa `ConfirmDialog`.
- **Gestión de foco al mostrar u ocultar formularios en línea (TRD-12):** es un patrón repetible. Puede valer un hook compartido, `useFocusOnReveal(ref, when)`.
