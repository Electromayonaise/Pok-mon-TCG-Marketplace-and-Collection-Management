# Inspección móvil / tablet — Catálogo (`CAT`)

- **Área:** catálogo (`catalog`)
- **Fecha:** 2026-12-06
- **Pantallas cubiertas:**

  | Ruta | Persona / base | Estados |
  |---|---|---|
  | `/catalogo` | anónimo, local | sin búsqueda (18 entradas), sin resultados (`?q=zzqqxx`), término largo (80 caracteres), filtros Tipo / Idioma / Colección abiertos, paginación |
  | `/catalogo?q=Charizard`, `?q=Pikachu` | anónimo, **prod** | 60 y 191 resultados (8 páginas); paginación Anterior / Siguiente |
  | `/c/ofq6jvcyr0tlehbzzl3lfxvr` (Charizard ex, 2 publicaciones demo) | anónimo y **camila**, local | detalle, precios, gráfica (30 d / 90 d / 1 año, tap, arrastre, "Ver como tabla"), publicaciones, corazón de deseos |
  | `/c/hzznunculiiy607gyw8c3x5m`, `/c/xs0hxo9ingkqebo75q2lko4m` (sellados) | camila, local | detalle de sellado, placeholder sin arte |
  | `/c/gpf9co3gogk7v2s4aeq2ocv6` (Charizard ex SIR, TCGplayer + Cardmarket) | anónimo, **prod** | dos fuentes de precio, gráfica con datos reales, sin publicaciones (prod tiene 0) |
  | `/c/xkour9i6c4bgwvp172or6n5l` (リザードン JA, sin imagen) | anónimo, **prod** | placeholder grande, nombre japonés |
  | `/c/di0x4hsjqewi2pofks4ket5m` (Pikachu with Grey Felt Hat) | anónimo, **prod** | nombre largo, precio de 7 cifras en COP |
  | Vista en inglés (`tezg.uiLanguage='en'`) | local y prod | catálogo iphone12 CRT, detalle phone360 classicDay, catálogo prod iPad mini portrait, detalle prod iphone12 |

- **Matriz ejecutada:**
  - Barrido `kit.check` de 9 pantallas × 10 viewports (phone360, iphone12, phone414, los 6 iPad, desktop1280) × 4 looks (crtNight, crtNightFx0, classicDay, classicNight) = **360 combinaciones**.
  - **Re-barrido de overflow** con el `kit.check` corregido (ancho del dispositivo): 11 pantallas × 9 viewports de celular/iPad × 2 looks = **198 combinaciones**.
  - Interacción táctil con CDP (`Input.dispatchTouchEvent`) sobre la gráfica en phone360, local y prod.
  - Paginación en phone360 / iphone12 / iPad mini portrait.
  - Recorrido de teclado (Tab y flechas) en desktop1280 e iPad mini landscape, CRT y classic.
  - axe en 6 pantallas × 2 looks (iphone12).
  - Inglés en 4 combinaciones, más la gráfica de 1 año en inglés (local y prod).

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 2 |
| P2 | 8 |
| P3 | 4 |
| **Total** | **14** |

**Los 3 más graves:**
1. **CAT-01 (P1):** el tooltip de la gráfica de precio se corta por la derecha en celular. `.chart{overflow:hidden}` recorta el nombre de la fuente y el valor.
2. **CAT-02 (P1):** en inglés, la vista de 1 año de la gráfica pierde el nombre del mes. Eje, tooltip y `aria-valuetext` dicen "1, 2025 / 1, 2026 / 1, 2026", y en 30 días quedan "Nov 6," con una coma colgando.
3. **CAT-03 / CAT-04 (P2):** en celular la gráfica se lee mal. Las etiquetas del eje X se montan en CRT a 360 px, y el tooltip táctil se comporta distinto en local (desaparece al levantar el dedo) y en prod (se queda pegado y tapa el eje Y).

**Lo que está bien (sin hallazgo):**
- Overflow horizontal: ninguno con el check corregido, salvo el bug conocido del panel Apariencia.
- No hay zoom de iOS: los inputs miden 16 px.
- axe: 0 violaciones en las 12 corridas.
- Teclado: orden lógico (skip link → header → búsqueda → Buscar → segmentos → select → tiles) y foco visible en todos los looks, incluidos los tiles (vía `:has`).
- El slider de la gráfica responde a las flechas y muestra el tooltip.
- Tras "Siguiente", la página sube y el foco va al h1.
- El select de Colección no desborda con nombres JA largos.
- En inglés no hay overflow, y `lang` es `en-US`.

---

## Hallazgos

### CAT-01 — P1 — El tooltip de la gráfica de precio se corta por la derecha en celular
- **Área / pantalla:** `/c/:id`, sección "Historial de precios" (`PriceHistoryChart`)
- **Dónde pasa:** phone360 e iphone12, todos los looks, local y prod. En la mitad derecha del plot el tooltip se ancla a la derecha y cabe; el fallo aparece en la franja central. **No pasa** en iPad ni en desktop, donde el plot es ancho.
- **Pasos:** abrir `/c/ofq6jvcyr0tlehbzzl3lfxvr` en phone360 y arrastrar el dedo por la gráfica hasta un poco antes de la mitad.
- **Esperado:** el tooltip queda completo dentro de la gráfica.
- **Observado:**
  - El tooltip se ancla con `left: at + 10` sin tener en cuenta su propio ancho. Medido: left 178 + ancho 179, contra un borde de 344.
  - `.chart{overflow:hidden}` recorta la parte que sobra, y la etiqueta de la fuente ("demo-feed") y parte del valor no se ven.
  - En prod (dos fuentes más el promedio) el tooltip es más ancho (236 px) y el recorte es mayor.
- **Captura:** `shots/catalog/chart-drag-local-phone360.png`, `shots/catalog/chart-drag-prod-phone360.png`
- **Sugerencia:**
  - En `src/ui/patterns/PriceHistoryChart.tsx`, medir el tooltip con un `ref` (o `useLayoutEffect`) y acotarlo a `left = clamp(at + 10, 0, width - tipW)`, o voltearlo a la izquierda cuando `at + 10 + tipW > width`.
  - Como red de seguridad, en `src/ui/patterns/patterns.module.css`, regla `.chartTip { max-width: calc(100% - 1rem); }`.
  - Alternativa para pantallas angostas (`@container (max-width: 420px)`): el tooltip va como franja de ancho completo encima del plot.

### CAT-02 — P1 — En inglés, la gráfica de 1 año no muestra el mes (eje, tooltip y lector de pantalla)
- **Área / pantalla:** `/c/:id`, gráfica, vista en inglés
- **Dónde pasa:** `tezg.uiLanguage='en'`, todos los viewports y looks, local y prod. **No pasa** en español ("dic 2025", "may 2026").
- **Pasos:** poner `localStorage['tezg.uiLanguage']='en'`, abrir `/c/gpf9co3gogk7v2s4aeq2ocv6?periodo=365` (prod) o `/c/ofq6jvcyr0tlehbzzl3lfxvr?periodo=365` (local) y enfocar el slider de la gráfica con End.
- **Esperado:** ticks "Dec 2025 · May 2026 · Oct 2026", y el tooltip y `aria-valuetext` con el mes.
- **Observado:**
  - Ticks leídos del SVG: `"1, 2025", "1, 2026", "1, 2026"` (dos ticks iguales).
  - Tooltip: `"1, 2026"`.
  - `aria-valuetext`: `"1, 2026, TCGplayer $299,923, …"`.
  - En las vistas de 30 y 90 días los ticks quedan "Nov 6," / "Nov 17," con una coma al final.
  - Causa: `monthOf = dia(t).split(' ').slice(1).join(' ')` y `shortDay = dia(t).replace(/ \d{4}$/, '')` asumen el orden español "6 nov 2026". En inglés, `dia()` devuelve "Nov 6, 2026".
- **Captura:** `shots/catalog/en-detalle-phone360-classicDay.png` (coma colgando en 30 días). Lo del mes en 1 año se verificó leyendo el texto del SVG y `aria-valuetext`; no hay captura para no pasar del cupo.
- **Sugerencia:** en `src/lib/format.ts`, añadir helpers por idioma, `diaCorto(t)` → "6 nov" / "Nov 6" y `mesAno(t)` → "nov 2026" / "Nov 2026", y usarlos en `PriceHistoryChart.tsx` (líneas 90-94) en lugar de recortar el texto de `dia()`.

### CAT-03 — P2 — Las etiquetas del eje X se montan en CRT a 360 px (vista de 1 año)
- **Área / pantalla:** `/c/:id`, gráfica, período "1 año"
- **Dónde pasa:** phone360, looks CRT (fuente monoespaciada ancha), prod. **No pasa** en classicDay (local: ticks 80–126 y 156–209, con aire entre ellos).
- **Pasos:** abrir `/c/gpf9co3gogk7v2s4aeq2ocv6?periodo=365` en phone360 crtNight.
- **Esperado:** etiquetas separadas y legibles.
- **Observado:** "dic 2025" (x 103–171) se monta sobre "may 2026" (x 163–230). `labelEvery` supone 72 px por etiqueta, pero en CRT cada una mide unos 68 px, y la primera va anclada a `start`, lo que la corre hacia la derecha.
- **Captura:** `shots/catalog/chart-365-prod-phone360.png` (comparar con `shots/catalog/chart-365-local-phone360.png`)
- **Sugerencia:** en `PriceHistoryChart.tsx`, calcular `labelEvery` con el ancho medido del tick más largo más 12 px de margen (igual que ya hace `useLabelWidth` con el eje Y), o anclar siempre al centro (`middle`) y acotar la primera y la última etiqueta a los bordes del plot.

### CAT-04 — P2 — El tooltip táctil de la gráfica es inconsistente y, en prod, tapa el eje Y
- **Área / pantalla:** `/c/:id`, gráfica, interacción táctil
- **Dónde pasa:** phone360 e iphone12 (touch). Arrastrar en horizontal sí funciona (`touch-action: pan-y`). **No aplica** a ratón ni teclado, que funcionan bien.
- **Pasos:** tocar (tap) un punto de la gráfica y levantar el dedo. Repetir en local y en prod.
- **Esperado:** un tap fija el punto y el tooltip se queda hasta el siguiente tap o hasta tocar fuera, siempre de la misma forma.
- **Observado:**
  - En local el tooltip desaparece al levantar el dedo (se dispara `pointerleave`); en prod se quedó visible.
  - En prod (crtNight, 360) el tooltip mide 236×111 px y cubre cerca del 70 % del plot más las etiquetas del eje Y: "$300.000" queda tapado (tooltip en x=85, etiquetas hasta x=88).
- **Captura:** `shots/catalog/chart-tap-local-phone360.png`, `shots/catalog/chart-tap-prod-phone360.png`
- **Sugerencia:**
  - En `PriceHistoryChart.tsx`, al recibir `onPointerDown` con `e.pointerType === 'touch'`, fijar `active` e ignorar `onPointerLeave` para touch; limpiar con un segundo tap o con un tap fuera de la gráfica.
  - En pantallas angostas, poner el tooltip fuera del plot (ver la sugerencia de CAT-01).

### CAT-05 — P2 — El corazón de deseos muestra un contador "0" y su nombre accesible dice "…, 0"; el texto no se puede tocar
- **Área / pantalla:** `/c/:id` con sesión (camila), botón de lista de deseos (`FxHeart`)
- **Dónde pasa:** todos los viewports y looks con efectos. Con efectos apagados, revisar el fallback.
- **Pasos:** entrar como camila y abrir `/c/ofq6jvcyr0tlehbzzl3lfxvr`. No se activó el toggle, según el brief.
- **Esperado:** un corazón con la etiqueta "Agregar a lista de deseos", tocable entero y sin contador (un contador de deseos personal no tiene sentido).
- **Observado:**
  - Al lado del corazón aparece un "0" visible.
  - El nombre accesible del botón es "Agregar a lista de deseos, 0".
  - La etiqueta visible es un `<span aria-hidden>` fuera del botón (87×64), así que tocar el texto no hace nada.
- **Captura:** `shots/catalog/deseos-corazon-iphone12-crtNight.png`, `shots/catalog/detalle-iphone12-crtNight.png`
- **Sugerencia:** en `src/ui/fx/adapters.tsx` (`FxHeart`), pasar `showCount={false}` a `PulseHeartRB` (el prop ya existe en `src/ui/reactbits/PulseHeart.tsx`) y meter la etiqueta dentro del objetivo táctil (envolver en `<label>` o hacer de `.heart` entero el botón). **Componente compartido**: afecta a todos los lugares donde aparezca el corazón.

### CAT-06 — P2 — El paginador en CRT se parte en 3 líneas en celular y se sale del padding
- **Área / pantalla:** `/catalogo?q=Pikachu` (prod, 8 páginas), `Pager`
- **Dónde pasa:** phone360 e iphone12, looks CRT (los OSD "◀◀ REW" / "FF ▶▶" son visibles). **No pasa** en classicDay ni en iPad.
- **Pasos:** buscar "Pikachu" en prod y pulsar "Siguiente".
- **Esperado:** "◀ Anterior · Página 2 de 8 · Siguiente ▶" en una fila, dentro del contenido.
- **Observado:**
  - Cada botón se parte en 3 líneas ("[ ◀◀ REW / ANTERIOR / ]", 76 px de alto).
  - "Página 2 de 8" también se parte.
  - El paginador va de x=9 a x=351 en una pantalla de 360, por fuera del padding del contenido.
- **Captura:** `shots/catalog/pager-p2-phone360-crtNight.png`, `shots/catalog/pager-p1-iphone12-crtNight.png`
- **Sugerencia:**
  - En `src/ui/primitives/controls.module.css`, cambiar `.pager` a `display:grid; grid-template-columns:1fr auto 1fr;`.
  - Añadir `@media (max-width:480px){ .pager :global(.osd){display:none} .pagerStatus{white-space:nowrap} }`.
  - Alternativa: en `src/ui/primitives/nav.tsx`, mostrar el `<Osd>` solo desde 481 px. **Componente compartido** (`Pager`).

### CAT-07 — P2 — En celular los filtros ocupan toda la primera pantalla; tras paginar se vuelve a ver cero cartas
- **Área / pantalla:** `/catalogo`
- **Dónde pasa:** phone360, iphone12 y phone414, sobre todo con efectos apagados o en classic (fieldset de radios nativos, donde "Japonés" cae solo a otra fila). **No pasa** en iPad.
- **Pasos:** abrir `/catalogo?q=Pikachu` (prod) en phone360 classicDay y pulsar "Siguiente".
- **Esperado:** ver al menos la primera fila de resultados sin hacer scroll, o que tras paginar la vista quede en los resultados.
- **Observado:**
  - Título, campo, Buscar, Tipo, Idioma (en 2 filas), Colección y el conteo de resultados empujan la primera carta a unos 645 px CSS, más allá del alto visible.
  - Tras "Siguiente", el scroll vuelve arriba (bien para el foco), pero el usuario vuelve a ver cero cartas y tiene que bajar en cada página.
- **Captura:** `shots/catalog/catalogo-phone360-classicDay.png`, `shots/catalog/pager-p2-phone360-classicDay.png`
- **Sugerencia:**
  - En `src/features/catalog/CatalogPage.tsx`, en celular agrupar Tipo / Idioma / Colección en un `<details>` "Filtros (n activos)" cerrado por defecto (estilo en `src/ui/patterns/page.module.css`, `.filters`).
  - O bien, al paginar, llevar el scroll y el foco a la región `aria-label="Resultados del catálogo"` en vez de al h1.

### CAT-08 — P2 — Detalle en iPad vertical (768–859 px): una sola columna con el arte arrinconado a la izquierda
- **Área / pantalla:** `/c/:id`
- **Dónde pasa:** ipadMiniPortrait (768), ipadAirPortrait (820) e ipadProPortrait (834), todos los looks. **No pasa** desde 860 px (dos columnas) ni en celular.
- **Pasos:** abrir `/c/gpf9co3gogk7v2s4aeq2ocv6` (prod) en iPad mini vertical.
- **Esperado:** arte y datos lado a lado, o el arte centrado.
- **Observado:** `.detail` sigue en una columna hasta 860 px. El arte ocupa como máximo 22rem, pegado a la izquierda, con un hueco vacío de unos 350 px a la derecha, y precios y gráfica quedan muy abajo.
- **Captura:** `shots/catalog/detalle-ipadMiniPortrait-classicNight.png`, `shots/catalog/prod-2fuentes-ipadMiniPortrait-classicDay.png`
- **Sugerencia:** en `src/ui/patterns/page.module.css`, bajar el breakpoint a `@media (min-width: 720px) { .detail { grid-template-columns: minmax(14rem, 18rem) 1fr } }`, o en una columna aplicar `.detail > :first-child { justify-self: center; }`.

### CAT-09 — P2 — Objetivos táctiles de 30–32 px: segmentos Tipo / Idioma / Período y "Ver como tabla"
- **Área / pantalla:** `/catalogo` (Tipo, Idioma) y `/c/:id` (Período, "Ver como tabla")
- **Dónde pasa:** looks con efectos (crtNight, classicNight con fx), todos los viewports táctiles. **No pasa** con efectos apagados (radios dentro de labels de 44 px).
- **Pasos:** medir los botones de `RubberSegment` y el botón "Ver como tabla".
- **Esperado:** al menos 44 px de alto.
- **Observado:** los items de `RubberSegment` miden 30 px de alto; "Ver como tabla" (`.linkButton`) mide 32 px.
- **Captura:** `shots/catalog/catalogo-iphone12-crtNight.png`, `shots/catalog/chart-tabla-prod-phone360.png`
- **Sugerencia:** en el CSS de `RubberSegment` (react-bits), regla `.rubber-segment__item { min-height: var(--target-min, 44px) }`. En `src/ui/patterns/patterns.module.css`, regla `.linkButton { min-height: var(--target-min) }`. **Compartidos.**

### CAT-10 — P2 — En inglés quedan textos en español: el aviso de orden de las publicaciones y "promedio" en el lector de pantalla
- **Área / pantalla:** `/c/:id` en inglés
- **Dónde pasa:** `tezg.uiLanguage='en'`, local (publicaciones) y prod (gráfica con dos fuentes).
- **Pasos:** abrir el detalle en inglés.
- **Esperado:** todo el texto en inglés.
- **Observado:**
  - Sobre las publicaciones aparece "Ordenamos esta publicación por distancia…", que es el mensaje `ListingRanked` que el backend manda ya redactado en español (`backend/src/shared-kernel/messages.generated.ts:77`).
  - En el `aria-valuetext` de la gráfica, "Average" sale como "promedio" ("…, Cardmarket $299,853, promedio $299,888"), aunque el tooltip visible dice "Average".
- **Captura:** `shots/catalog/en-detalle-phone360-classicDay.png`
- **Sugerencia:** el frontend debería traducir el código del mensaje con `tr()` en vez de pintar el texto del servidor (o el backend debería mandar la clave). En `PriceHistoryChart.tsx`, envolver con `tr('promedio')` el texto que arma `aria-valuetext`.

### CAT-11 — P3 — En CRT con efectos apagados, las leyendas "Tipo" / "Idioma" / "Período" no van en mayúsculas
- **Área / pantalla:** `/catalogo`, `/c/:id`
- **Dónde pasa:** crtNightFx0 (fallback `<fieldset>` de `FxSegment`). **No pasa** con efectos encendidos (`.segmentLabel` sí lleva mayúsculas).
- **Observado:** "Tipo" convive con "NOMBRE DE LA CARTA" y "COLECCIÓN" en mayúsculas.
- **Captura:** `shots/catalog/catalogo-ipadAirLandscape-crtNightFx0.png`
- **Sugerencia:** en `src/ui/fx/fx.module.css`, regla `:root[data-theme='crt'] .segment legend { text-transform: uppercase; letter-spacing: inherit; }`.

### CAT-12 — P3 — En celular, la fila de publicación se ve apretada en el estado "Aún no se puede comprar"
- **Área / pantalla:** `/c/:id`, lista de publicaciones (`ListingRow`)
- **Dónde pasa:** iphone12 crtNight (con 360 px es igual o peor).
- **Observado:** el estado "[--] Aún no se puede comprar" queda en una columna angosta y se parte en varias líneas junto al precio.
- **Captura:** `shots/catalog/detalle-iphone12-crtNight.png`
- **Sugerencia:** en `src/ui/patterns/listing.module.css`, por debajo de 560 px, mandar el estado o la acción a su propia fila (`grid-column: 1 / -1`).

### CAT-13 — P3 — Carta sin imagen: el placeholder grande ocupa toda la primera pantalla en celular
- **Área / pantalla:** `/c/xkour9i6c4bgwvp172or6n5l` (prod, JA sin imagen) y sellados locales sin arte
- **Dónde pasa:** phone360, iphone12 y phone414.
- **Observado:** un recuadro punteado de unos 330×490 px con el nombre en el centro: hay que bajar una pantalla entera para ver el nombre, el precio o algún dato.
- **Captura:** `shots/catalog/ja-sinimagen-phone360-classicDay.png`, `shots/catalog/nombre-largo-phone360-crtNight.png`
- **Sugerencia:** en `src/ui/patterns/CardArt.tsx` (o su CSS), cuando no hay imagen y el viewport es angosto, usar una altura reducida (p. ej. `max-height: 40vh`).

### CAT-14 — P3 — Copy y textos repetidos
- **Área / pantalla:** `/catalogo`, `/c/:id`
- **Observado:**
  - El caption de la tabla, "Precio de X en cada plataforma", repite justo debajo el encabezado "PRECIO EN CADA PLATAFORMA".
  - El alt del placeholder de sellado repite el nombre: "Caja de Entrenador Élite 151, 151 #ETB1".
  - `ListingRanked` dice "esta publicación" en singular para toda la lista.
  - Una búsqueda sin resultados y sin filtros activos dice "Ninguna carta coincide con estos filtros" y ofrece "Quitar filtros".
- **Captura:** `shots/catalog/nombre-largo-phone360-crtNight.png`, `shots/catalog/vacio-largo-phone360-classicDay.png`
- **Sugerencia:**
  - En `CardDetailPage.tsx`, dejar el caption como `visually-hidden`.
  - En `CardArt.tsx`, no concatenar el número cuando ya va en el nombre.
  - En `CatalogPage.tsx`, si solo hay `q`, decir "Ninguna carta coincide con «…»" y el botón "Limpiar búsqueda".
  - Pasar el mensaje `ListingRanked` a plural.

---

## Bugs conocidos confirmados en el área
- **#1 Panel Apariencia fuera de pantalla a la izquierda en celular:** confirmado en las 11 pantallas del catálogo, anónimo, en phone360, iphone12 y phone414 (left entre −22 y −76 px). Es lo único que sale en el re-barrido de overflow. Con la sesión de camila no aparece.
- **#4 Header en dos filas en celular:** confirmado. Con sesión, en iphone12 y phone360 la nav hace scroll y corta "Mi colecc…". En iPad mini vertical, con sesión, el header también va en dos filas (nav + herramientas).

## Notas para la consolidación
- **`PriceHistoryChart` (`src/ui/patterns/PriceHistoryChart.tsx` + `patterns.module.css .chart/.chartTip`):** aquí se juntan CAT-01, CAT-02, CAT-03, CAT-04 y parte de CAT-10. Conviene arreglarlo en un solo pase: tooltip acotado o fuera del plot en pantallas angostas, ticks medidos, formato de fecha con helpers de `format.ts` y tap persistente en touch. Afecta a cualquier otra pantalla que use la gráfica (p. ej. colección, si la usa).
- **`FxHeart` (`src/ui/fx/adapters.tsx`):** el contador "0" y la etiqueta que no se puede tocar se repiten donde se use el corazón (lista de deseos, catálogo, perfil).
- **`Pager` (`src/ui/primitives/nav.tsx` + `controls.module.css`):** se parte en CRT en celular; vale en todo listado paginado.
- **`FxSegment` / `RubberSegment`:** objetivos de 30 px con efectos y leyenda sin mayúsculas en CRT sin efectos. Es compartido con otros filtros y selectores de período.
- **`.linkButton` (`patterns.module.css`):** 32 px de alto; revisar sus otros usos.
- **`page.module.css .detail`:** el breakpoint de 860 px deja mal el iPad vertical; probablemente afecte a otras páginas de detalle que usen el mismo patrón.
- **i18n de mensajes del servidor (`messages.generated.ts`):** el texto en español se cuela en la UI en inglés. Es un tema transversal, no solo del catálogo.
- **Shell:** los enlaces del footer (Ayuda, Estado del servicio, Aviso de privacidad) miden unos 17 px de alto (Ayuda 49×17): objetivo táctil de menos de 24 px, P1 del shell. El panel Apariencia y el header ya están listados como conocidos.
- **Prod vs. local:** el build de prod se ve algo distinto (el SectionHeader de CRT se ve más grande en prod, y el segmento Período tardó más en pintarse en la primera captura). Para revisar, sin hallazgo propio.
