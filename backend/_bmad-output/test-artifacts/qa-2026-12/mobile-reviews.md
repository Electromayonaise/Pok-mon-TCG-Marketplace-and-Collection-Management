# QA responsive: reseñas y perfiles (celular, iPad, escritorio)

- **Área:** reseñas y perfiles (`REV`)
- **Fecha:** 2026-12-06
- **Stack:** local `http://localhost:4173` (vite preview, build de producción) → backend local con el demo seed; producción `https://tezg-frontend.vercel.app` solo lectura y sin sesión.
- **Código revisado:** `src/features/reviews/SellerProfilePage.tsx`, `src/features/reviews/ReviewPage.tsx`, `src/pages/AccountPage.tsx`, `src/ui/patterns/Rating.tsx`, `src/ui/fx/adapters.tsx` (`FxRating`, `FxSeal`), `src/ui/reactbits/PeekRating.tsx`, `src/ui/patterns/Banner.tsx`, `src/ui/patterns/useAction.ts`.

## Pantallas cubiertas (ruta + persona)

| Estado | Ruta | Persona |
|---|---|---|
| perfil-andres | `/perfil/demoandresx0000000000000` (tienda verificada, 4,5 de 5 con 2 reseñas) | sin sesión |
| perfil-lucia | `/perfil/demoluciax00000000000000` (tienda pausada, 3,0 de 5) | sin sesión |
| perfil-valentina | `/perfil/demovalentinax0000000000` (individual) | sin sesión |
| perfil-mateo | `/perfil/demomateox00000000000000` (individual) | sin sesión |
| perfil-andres-camila | `/perfil/demoandres…` (ya lo reseñó) | camila |
| perfil-mateo-julian | `/perfil/demomateo…` | julian |
| perfil-propio-andres | `/perfil/demoandres…` (su propio perfil) | andres |
| resena-nueva-valentina | `/resenas/demovalentina…` (formulario nuevo, elegible) | camila |
| resena-editar-andres | `/resenas/demoandres…` (edición) | camila |
| resena-oculta-mateo | `/resenas/demomateo…` (edición de una reseña oculta por moderación) | camila |
| resena-noelegible-lucia | `/resenas/demolucia…` (no elegible: el pedido venció) | julian |
| cuenta-camila / cuenta-andres / cuenta-admin | `/cuenta` | camila, andres, admin |
| guardas sin sesión | `/resenas/:id` y `/cuenta` → `/ingresar?siguiente=…` (funciona) | sin sesión |
| producción | `/perfil/<id inexistente>` → «No encontramos este vendedor.» | sin sesión |

**Producción:** `discovery.search` no devuelve publicaciones en producción hoy (0 resultados en Bogotá, Medellín y Cali, radio de 100 km), así que no hay ningún id público de tienda para comparar. Solo revisé el estado «no encontrado» (`shots/reviews/prod-perfil-inexistente-iphone12-crtNight.png`, `…-phone360-classicDay.png`): se ve bien y no desborda. El único problema ahí es el bug conocido n.º 1 (panel «Apariencia» con left = -60 px en iphone12 y -22/-76 px en phone360).

## Matriz corrida

- **Barrido automático (`kit.check`):** 14 estados × 10 viewports (`kit.ALL_VIEWPORTS`) × 4 looks (`kit.CORE_LOOKS`) = **560 corridas, 0 fallos de carga**. JSON crudo: `C:\Users\agaza\AppData\Local\Temp\claude\s\408743038117\scratchpad\qa-reviews\sweep-*.json`.
  - **Overflow horizontal: 0 px en las 560 corridas.**
  - Objetivos pequeños dentro del área: ninguno real. Con puntero grueso (celular e iPad) las estrellas miden 44×44. En escritorio miden 34×36, que con puntero fino es aceptable. Los radios de 13×13 del modo sin efectos van dentro de un `<label>` de 44 px de alto, así que es un falso positivo.
  - Zoom de iOS: ninguno. El `textarea` tiene 16 px.
  - Las alertas restantes vienen del shell: pie, «Salir» de 43×44 en phone360, panel «Apariencia», `vhs-head`/`vhs-tracking`. Van en «Notas para la consolidación».
- **Capturas mirando:** 24, en `shots/reviews/`.
- **Estados interactivos:** tocar las estrellas (tap en la elegida y en otra), enviar con calificación 0, que el servidor rechaza con zod; las demás calificaciones las abortaba un `page.route`, así que **no se publicó ninguna reseña**. También texto de 1100 caracteres (corta en 1000 y el contador lo muestra), banner de moderación, estado no elegible y guardas sin sesión.
- **Teclado y foco:** desktop1280 e ipadAirLandscape, en crtNight y classicDay. El orden de Tab es lógico (skip link → header → «Sobre Valentina» → la estrella elegida, con *roving tabindex* → textarea → Publicar → pie). El foco se ve en los dos looks y las flechas cambian la calificación. En `/perfil`, Tab llega a «Escribir una reseña».
- **axe WCAG 2.2 AA (`<main>`):** 14 estados × {crtNight, classicDay} en iphone12 = **0 violaciones**.

## Resumen

| Severidad | Conteo |
|---|---|
| P0 | 0 |
| P1 | 2 |
| P2 | 5 |
| P3 | 7 |

**Los 3 más graves:**
1. **REV-01 (P1):** en celular, tocar la estrella que ya está elegida (la 5, que viene preseleccionada) **borra la calificación a 0**.
2. **REV-02 (P1):** «Publicar reseña» con calificación 0 recibe un 400 del servidor y **no se muestra nada**: ni banner ni error de campo, y el foco se va a `<body>`. El formulario parece no hacer nada.
3. **REV-03 (P2):** el promedio de 4,5 se dibuja como ★★★★★. La reputación se ve perfecta de un vistazo, justo en la pantalla del «comprador desconfiado».

---

## Hallazgos

### REV-01 · P1 · Tocar la estrella elegida borra la calificación
- **Pantalla:** `/resenas/:targetId` (formulario nuevo y edición)
- **Dónde:** cualquier viewport con efectos `full` o `reduced` (crtNight, classicDayFx, classicNightFx), que es cuando se usa `PeekRating`. **No** pasa con efectos `off` (crtNightFx0, classicDay, classicNight), porque ahí el control es un grupo de radios.
- **Pasos:** camila → `/resenas/demovalentinax0000000000` en iphone12 crtNight. La 5.ª estrella viene marcada. Tócala (el gesto natural para «confirmar 5»).
- **Esperado:** sigue en 5 (o no hace nada).
- **Observado:** las cinco estrellas quedan apagadas y todos los `aria-checked` en `false`. Medido: antes `[F,F,F,F,T]`, después del tap `[F,F,F,F,F]`. Lo mismo pasa al tocar dos veces cualquier estrella (3 → 3 deja 0). Después nada dice que falta elegir.
- **Captura:** `shots/reviews/REV-tap-5a-estrella-borra-iphone12-crtNight.png`
- **Arreglo:** en `src/ui/fx/adapters.tsx` `FxRating`, `<PeekRatingRB … allowClear={false} />`. La calificación es obligatoria de 1 a 5 y el control vendorizado trae `allowClear = true` por defecto, que también hace que Backspace/Delete la borren. Como defensa extra, en `ReviewForm` (`src/features/reviews/ReviewPage.tsx`) no envíes si `rating < 1` y muestra el error del campo (ver REV-02).

### REV-02 · P1 · Un error de validación del servidor no se muestra: el envío falla en silencio
- **Pantalla:** `/resenas/:targetId`
- **Dónde:** todos los viewports y looks. Es un problema de lógica, no de layout.
- **Pasos:** sigue REV-01 hasta dejar 0 estrellas y toca «Publicar reseña».
- **Esperado:** un resumen de errores o un mensaje en el campo «Calificación» («Elige de 1 a 5 estrellas»), con el foco ahí.
- **Observado:** el botón queda pendiente unos segundos y luego vuelve a su estado normal **sin ningún mensaje**. El servidor responde `400 RequestValidationFailed`, «Revisa rating: no es válido.», con `issues:[{field:'rating'}]`. `useAction` pone `refusal = null` cuando hay `issues`, y `ReviewForm` nunca lee `action.issues`. El foco termina en `<body>`. Solo el lector de pantalla oye «N errores» por la región viva.
- **Capturas:** `shots/reviews/REV-calificacion-0-enviada-iphone12-crtNight.png` (pendiente), `shots/reviews/REV-calificacion-0-respuesta-iphone12-crtNight.png` (después: nada).
- **Arreglo:**
  - En `ReviewForm` (`src/features/reviews/ReviewPage.tsx`): `{action.issues.length > 0 && <ErrorSummary items={action.issues.map((i) => ({ fieldId: i.field === 'text' ? 'review-text' : 'review-rating', message: i.issue }))} />}` y validación en cliente antes de `onSubmit` (`rating >= 1`).
  - **Compartido:** en `src/ui/patterns/useAction.ts`, si hay `issues` y la pantalla no los pinta, se pierden. Solo 7 de los 16 archivos que usan `useAction` leen `.issues`. Opción segura: mantener `refusal: error.decision` también cuando hay `issues`, o que `ExplainabilityBanner` liste los `issues`, para que siempre haya algo visible.

### REV-03 · P2 · El promedio se redondea a estrellas enteras: 4,5 se ve como 5 de 5
- **Pantalla:** `/perfil/:userId` (resumen); `ReviewCard` no tiene el problema porque sus calificaciones son enteras.
- **Dónde:** todos los viewports y looks.
- **Pasos:** sin sesión → `/perfil/demoandresx0000000000000`.
- **Esperado:** cuatro estrellas y media, o cuatro llenas y una a medias, que encajen con «4,5».
- **Observado:** ★★★★★ «4,5 de 5 · 2 reseñas». `Stars` usa `Math.round(value)`, así que 4,5 sube a 5 y 4,4 baja a 4. De un vistazo en celular, las estrellas dicen «perfecto» y el número dice otra cosa. Las estrellas del resumen miden unos 15 px por glifo (fuente de 16 px, 75×25 el conjunto), poco para leerlas en celular.
- **Capturas:** `shots/reviews/perfil-andres-phone360-classicDay.png`, `shots/reviews/perfil-andres-iphone12-crtNight.png`
- **Arreglo:** en `src/ui/patterns/Rating.tsx` `Stars`, pinta siempre ★★★★★ con relleno proporcional, `<span className={styles.stars} style={{ '--pct': `${(value / 5) * 100}%` }}>★★★★★</span>`. En `src/ui/patterns/patterns.module.css`: `.stars { background: linear-gradient(90deg, var(--contrast) var(--pct), var(--ink-disabled) var(--pct)); -webkit-background-clip: text; background-clip: text; color: transparent; letter-spacing: 0.1em; }`. En `.rating .stars`, sube a `font-size: 1.25rem` para que el resumen pese más que las estrellas de cada reseña.

### REV-04 · P2 · El perfil de tienda nunca dice «verificada»; sin efectos, la insignia es un ✓ suelto en una caja vacía de 84 px
- **Pantalla:** `/perfil/:userId` de una tienda (andres, lucia)
- **Dónde:**
  - Con efectos (CRT y classic Fx), el sello es un texto circular girando, «TIENDA*EN*TEZG*», que en celular no se alcanza a leer mientras gira.
  - Con efectos `off` (classicDay, classicNight, crtNightFx0), es un «✓» solo dentro de una caja de 84×84. En phone360 classicDay esa caja obliga a partir la fila: el ✓ queda solo arriba y el nombre baja a otra fila (`h1` top 245 px contra 158 px en CRT). En ipadAirLandscape classicDay el ✓ flota sin contexto a la izquierda del nombre.
  - La etiqueta solo dice «Tienda». `/cuenta` sí dice «Tienda verificada», pero el comprador nunca lo ve.
- **Pasos:** sin sesión → `/perfil/demoandresx0000000000000` en phone360 classicDay y en iphone12 crtNight.
- **Esperado:** un sello legible de un vistazo, «✓ Tienda verificada», que no rompa el encabezado.
- **Observado:** lo descrito arriba. Además, la tienda pausada (lucia) se ve igual que una activa (ver REV-08).
- **Capturas:** `shots/reviews/perfil-andres-phone360-classicDay.png`, `shots/reviews/perfil-andres-ipadAirLandscape-classicDay.png`, `shots/reviews/perfil-andres-iphone12-crtNight.png`, `shots/reviews/perfil-lucia-iphone12-crtNight.png`
- **Arreglo:**
  - En `SellerProfilePage.tsx`, cambia `<Tag>` por `<Tag tone="accent">{p.seller.kind === 'business' ? tr('✓ Tienda verificada') : tr('Vendedor individual')}</Tag>` (o el texto que use el backend, si «business» puede existir sin aprobación).
  - En `src/ui/fx/adapters.tsx` `FxSeal`, si `!decorate`, no pintes la caja de 84 px (`return null`, porque el `Tag` ya lo dice) o pinta la palabra junto al ✓.
  - En `src/ui/fx/fx.module.css`: `@media (max-width: 480px) { .seal { width: 56px; height: 56px; } }` y `size={56}` en CircularText con viewport estrecho.
  - En el encabezado del perfil, usa una clase propia en vez de `.actions`, con `flex-wrap: nowrap; align-items: center; gap: var(--space-3)` y `min-width: 0` en el bloque del nombre.

### REV-05 · P2 · Las estrellas táctiles anuncian en inglés: «1 of 5, Muy mala»
- **Pantalla:** `/resenas/:targetId` (control con efectos)
- **Dónde:** cualquier look con efectos; lo oyen VoiceOver y TalkBack.
- **Pasos:** inspecciona `button.peek-rating__star` o recórrelo con el lector de pantalla.
- **Esperado:** «1 de 5, Muy mala».
- **Observado:** `aria-label="1 of 5, Muy mala"` … `"5 of 5, Excelente"`. En modo de solo lectura el control vendorizado pone `aria-label="${value} of ${count}"`. axe no lo detecta porque el nombre existe.
- **Captura:** `shots/reviews/REV-foco-estrellas-desktop1280-crtNight.png` (foco en la estrella; la etiqueta sale del JSON del barrido).
- **Arreglo:** en `src/ui/reactbits/PeekRating.tsx`, añade una prop `formatLabel?: (n, count, word) => string`, usada en `const label = …` y en el `aria-label` de solo lectura. `FxRating` le pasa `(n, c, w) => tr('{0} de {1}, {2}', n, c, w)`. Registra el parche en `src/ui/reactbits/PATCHES.md`.

### REV-06 · P2 · En táctil no hay texto visible del valor elegido, y el formulario nuevo trae 5 estrellas preseleccionadas
- **Pantalla:** `/resenas/:targetId`
- **Dónde:** looks con efectos, en celular e iPad. Con efectos `off` sí se ve «5 · Excelente» en los radios.
- **Pasos:** camila → `/resenas/demovalentinax0000000000` en iphone12 crtNight.
- **Esperado:** junto a las estrellas, un texto «5 · Excelente» que cambie al elegir. En una reseña nueva, ninguna calificación preelegida, para no sesgar la reputación hacia 5.
- **Observado:** el globo con la palabra (`peek-rating__tip`) solo aparece mientras el dedo está presionado y queda tapado por el dedo. Al soltar quedan cinco estrellas mudas. El formulario arranca en 5 (`initialRating = existing?.rating ?? 5`), y con REV-01 el usuario que toca la 5 para confirmar la borra.
- **Captura:** `shots/reviews/resena-nueva-valentina-iphone12-crtNight.png`
- **Arreglo:** en `src/ui/fx/adapters.tsx` `FxRating`, debajo de `PeekRatingRB` añade `<span className={styles.segmentValue} aria-hidden="true">{value ? `${value} · ${words[value - 1]}` : tr('Elige de 1 a 5 estrellas')}</span>`. En `fx.module.css`, `.segmentValue { font: var(--type-meta); color: var(--ink-secondary); }`. En `ReviewPage.tsx`, `initialRating={existing?.rating ?? 0}` junto con la validación de REV-02.

### REV-07 · P2 · El glifo del banner en CRT se parte en dos líneas: «[-» / «-]»
- **Pantalla:** `/resenas/:targetId` en edición de una reseña oculta (banner `inert`). Afecta a todo `Banner` estrecho en CRT.
- **Dónde:** CRT en celular (iphone12, phone360), dentro del `.card` del formulario. Classic no muestra el glifo.
- **Pasos:** camila → `/resenas/demomateox00000000000000` en iphone12 crtNight.
- **Esperado:** «[--]» en una sola línea a la izquierda del texto.
- **Observado:** el glifo se encoge con el flex y se parte en «[–» y «–]».
- **Captura:** `shots/reviews/resena-oculta-mateo-iphone12-crtNight.png`
- **Arreglo (componente compartido `Banner`):** en `src/ui/patterns/patterns.module.css`, `.glyph { flex: none; white-space: nowrap; }`.

### REV-08 · P3 · Al perfil le faltan señales de confianza para un comprador desconfiado
- **Pantalla:** `/perfil/:userId`
- **Dónde:** todos.
- **Observado:** el perfil solo muestra nombre, «Tienda» o «Vendedor individual», el promedio y las reseñas. **No muestra sus publicaciones** (el brief las esperaba), ni ciudad, ni «en TEZG desde…», ni número de ventas completadas o compras verificadas. Una tienda **pausada** (lucia, sin saldo) se ve igual que una activa, y no dice que hoy no tiene publicaciones a la venta. Con 1 o 2 reseñas tampoco se avisa que la muestra es pequeña.
- **Captura:** `shots/reviews/perfil-lucia-iphone12-crtNight.png`
- **Arreglo:** en `SellerProfilePage.tsx`, añade bajo el resumen un `Facts` compacto (ciudad, miembro desde, compras verificadas = número de `purchaseVerified`) y una sección «Publicaciones» con `ListingRow` (2 a 4 elementos y «Ver todas»). Para una tienda pausada, un `Banner tone="inert"` que diga «Esta tienda no tiene publicaciones activas por ahora». Necesita datos de `reputation.profile` o de otra lectura.

### REV-09 · P3 · El llamado «Escribir una reseña» no se adapta: dice «Escribir» si ya reseñaste y no aparece sin sesión
- **Pantalla:** `/perfil/:userId`
- **Pasos:** camila (ya reseñó a Andrés) → `/perfil/demoandres…` muestra «Escribir una reseña» y lleva a «Editar reseña». Sin sesión no aparece ningún llamado.
- **Captura:** `shots/reviews/perfil-andres-camila-phone360-crtNight.png`
- **Arreglo:** en `SellerProfilePage.tsx`, lee `reputation.eligibility` cuando hay sesión. Muestra «Editar tu reseña» si `existingReview` existe y oculta el enlace si `!eligible && !existingReview`. Sin sesión, muestra `<Link to={`/ingresar?siguiente=/resenas/${userId}`}>Ingresa para reseñar</Link>`.

### REV-10 · P3 · El estado «no elegible» usa un texto genérico y no ofrece salida; la reseña oculta se puede editar sin explicación
- **Pantalla:** `/resenas/:targetId`
- **Pasos:**
  - julian → `/resenas/demoluciax00000000000000`. Se ve «Solo puedes reseñar a una tienda después de recibir un pedido…», aunque el servidor ya da un motivo preciso: `NotVerifiedPurchaser`, «Podrás reseñar esta tienda cuando confirmes que recibiste tu pedido; pagar no es suficiente.». No hay botón para volver al perfil ni a «Mis pedidos».
  - camila → `/resenas/demomateo…`. La elegibilidad responde `ReviewHiddenByModeration` (rechazado), pero el formulario de edición se ofrece igual. No lo envié; queda por confirmar qué pasa al guardar.
- **Captura:** `shots/reviews/resena-noelegible-lucia-phone360-classicDay.png`
- **Arreglo:** en `ReviewPage.tsx`, para `!el.eligible && !existing`, cambia el banner por `<ExplainabilityBanner decision={el.decision} />` con `action={<Link className="button-link" to={`/perfil/${targetId}`}>Ver el perfil</Link>}`. Si el formulario está oculto por moderación, explica qué pasa al editar o desactiva el envío.
- **Nota:** en la primera visita (cuando el backend compila la ruta) la pantalla quedó unos segundos en «Sobre este vendedor · Cargando…». En la segunda visita cargó en menos de 100 ms. No es un bug.

### REV-11 · P3 · En iPad horizontal y escritorio, perfil y reseña son una columna de 36rem pegada a la izquierda
- **Pantallas:** `/perfil/:userId`, `/resenas/:targetId`, `/cuenta`
- **Dónde:** ipadAirLandscape, ipadProLandscape, ipadMiniLandscape, desktop1280. En celular e iPad vertical se ve bien.
- **Observado:** `.narrow { max-width: 36rem }` sin centrar. En 1180 px queda más de la mitad derecha vacía.
- **Capturas:** `shots/reviews/perfil-andres-ipadAirLandscape-classicDay.png`, `shots/reviews/resena-nueva-valentina-ipadAirLandscape-classicDay.png`, `shots/reviews/cuenta-andres-ipadAirLandscape-classicDay.png`
- **Arreglo:** en `src/ui/patterns/page.module.css`, `.narrow { max-width: 36rem; margin-inline: auto; }`. Es compartido, así que conviene revisar las demás pantallas que lo usan. Para el perfil, otra opción es usar `.detail` (dos columnas desde 860 px), con resumen y sello a la izquierda y reseñas a la derecha.

### REV-12 · P3 · `/cuenta` no tiene preferencias, idioma ni cerrar sesión, y remite a «Apariencia, arriba», que en celular es solo un icono
- **Pantalla:** `/cuenta` (camila, andres, admin)
- **Dónde:** celular. En phone360 la etiqueta «Apariencia» del header está oculta o recortada y solo queda ◐.
- **Observado:**
  - La página solo muestra correo, tipo y verificación, más los accesos a vender. No tiene formularios: el idioma, el look y «Salir» viven solo en el header.
  - El texto «se cambian en «Apariencia», arriba» no coincide con lo que se ve en celular, donde solo hay ◐.
  - En celular, «Cuenta» del menú está fuera de vista, en la segunda fila del header con scroll horizontal (bug conocido n.º 4).
  - El admin ve «Vender como persona / Registrar mi tienda», que sobra para esa cuenta.
- **Capturas:** `shots/reviews/cuenta-camila-iphone12-crtNight.png`, `shots/reviews/cuenta-admin-iphone12-crtNight.png`, `shots/reviews/cuenta-andres-phone360-classicDay.png`, `shots/reviews/cuenta-camila-ipadMiniPortrait-crtNight.png`
- **Arreglo:** en `src/pages/AccountPage.tsx`, añade una sección «Preferencias» que reutilice los controles de `src/app/layouts/LookSwitch.tsx` (estilo, modo, efectos y los dos idiomas) y un botón «Salir» al final. Así el celular tiene un lugar alcanzable sin el panel del header, que hoy está roto (bug n.º 1). Esconde el bloque «Vender» si `viewer.isAdmin`.

### REV-13 · P3 · El sello gira aunque el usuario eligió efectos «reducidos»
- **Pantalla:** `/perfil/:userId` (tienda)
- **Observado (lectura de código):** `FxSeal` pasa `spinDuration={24}` siempre. `CircularText` solo se detiene con `prefers-reduced-motion` del sistema, no con `data-effects='reduced'` de la app (`animate` es false en ese nivel). Las capturas son estáticas, así que no se puede comprobar ahí.
- **Arreglo:** en `src/ui/fx/adapters.tsx` `FxSeal`, `const { decorate, animate } = useEffectsLevel();` … `<CircularTextRB … spinDuration={animate ? 24 : 0} />`.

### REV-14 · P3 · El anillo de CircularText es más grande que su caja `.seal`
- **Pantalla:** `/perfil/:userId` (tienda) en celular e iPad con efectos
- **Observado:** el barrido marca `div.circular-text__ring` de -1 a 117 px de ancho, contra una caja `.seal` de 84 px. Las letras rotadas sobresalen hasta 1 px fuera del viewport con el margen de 16 px. No genera scroll horizontal (0 px en todas las corridas), pero puede tocar el borde del `h1` y del marco.
- **Captura:** `shots/reviews/perfil-andres-iphone12-crtNight.png`
- **Arreglo:** en `src/ui/fx/fx.module.css`, `.seal { overflow: visible; margin: 12px; }` o un `size` de CircularText unos 16 px menor que la caja (por ejemplo `size={68}` en una caja de 84).

---

## Lo que está bien (para no tocarlo)
- Ningún overflow horizontal en 560 corridas. El `textarea` tiene 16 px, así que iOS no hace zoom. El contador «0 / 1000» y el `maxLength` funcionan.
- Las estrellas táctiles miden 44×44 con puntero grueso (celular e iPad) gracias a `@media (pointer: coarse)` en `PeekRating.css`. Los radios del modo sin efectos tienen etiquetas de 44 px de alto.
- Teclado: orden lógico, foco visible en CRT y en classic, *roving tabindex* y flechas en las estrellas. Escape no aplica porque en el área no hay popovers propios.
- axe: 0 violaciones en las 28 corridas.
- Sin sesión, `/resenas/:id` y `/cuenta` redirigen a `/ingresar?siguiente=…` con un mensaje claro.

## Notas para la consolidación
- **`useAction` + formularios (compartido):** si el servidor devuelve `issues` y la pantalla no los pinta, el usuario no ve nada (REV-02). Solo 7 de los 16 archivos que usan `useAction` leen `.issues`. Conviene un fallback en `src/ui/patterns/useAction.ts`, o que `ExplainabilityBanner` liste los `issues`.
- **`Banner` (compartido):** el `.glyph` se parte en dos líneas en CRT dentro de contenedores estrechos (REV-07). Arreglo: `.glyph { flex: none; white-space: nowrap; }` en `patterns.module.css`.
- **`Stars` / `RatingSummary` (compartido):** el redondeo a enteros (REV-03) afecta a cualquier lugar que muestre el promedio de un vendedor, por ejemplo la ficha de publicación si lo usa.
- **`.narrow` (compartido):** columna de 36rem sin centrar en iPad horizontal y escritorio (REV-11).
- **Shell/header, bug conocido n.º 4 confirmado y ampliado:** en celular el header ocupa dos filas, y con sesión la segunda fila corta «Mi colecc…» con scroll horizontal, así que «Cuenta» queda fuera de vista. **También pasa en iPad mini vertical (768 px):** sin sesión, «Apariencia / Ingresar / Crear cuenta» bajan a una segunda fila (`shots/reviews/perfil-andres-ipadMiniPortrait-crtNight.png`).
- **Shell, bug conocido n.º 1 confirmado** en local y en producción: `lookPanel` con left de -60 px (iphone12), -76 px (phone360) y -36 px (phone414).
- **Pie (shell):** enlaces «Ayuda · Estado del servicio · Aviso de privacidad» de 15 a 17 px de alto en todos los viewports. Están en línea, así que caben en la excepción *inline* de WCAG 2.5.8, pero en táctil quedan muy juntos. Sugerencia en el CSS del shell (`.footer a`): `padding-block: 12px; display: inline-block`.
- **Shell:** «Salir» mide 43×44 en phone360, un px por debajo de 44. La etiqueta «Apariencia» se recorta en phone360.
- **Botones CRT inconsistentes:** `Button` pinta «[ PUBLICAR RESEÑA ]» con espacios y `.button-link` pinta «[VENDER COMO PERSONA]» sin espacios (ver `/cuenta`). Es un detalle de los primitivos `Button` y `button-link`.
- **Componentes vendorizados de React Bits:** `PeekRating` trae `aria-label` en inglés («of») y `allowClear` activo por defecto (REV-01, REV-05). Puede que otros adaptadores vendorizados tengan textos en inglés por defecto; vale la pena revisar `src/ui/reactbits/PATCHES.md`.
