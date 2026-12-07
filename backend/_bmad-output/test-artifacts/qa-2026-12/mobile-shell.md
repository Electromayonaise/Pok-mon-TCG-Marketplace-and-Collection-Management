# QA móvil/iPad: shell y landing (`SHELL`)

- **Área:** shell (header, nav, panel "Apariencia", footer) y páginas públicas: landing, ayuda, privacidad, estado y "no disponible".
- **Fecha:** 2026-12-06.
- **Código revisado:** `A:\Deployments\tezg-frontend` (`src/app/layouts/Shell.tsx`, `LookSwitch.tsx`, `layouts.module.css`, `src/pages/LandingPage.tsx`, `landing.module.css`, `privacy.module.css`, `index.html`). No se tocó código.
- **Pantallas cubiertas:**

| Ruta | Persona | Qué se miró |
|---|---|---|
| `/` | sin sesión | Hero, statement fijo, 4 pilares (CH 01-04), vitrina "El catálogo, en vivo", pasos, confianza, vendedores, FAQ y cierre |
| `/ayuda`, `/estado`, `/privacidad` (con anclas del índice) | sin sesión | Página completa y footer |
| `/ruta-que-no-existe` (NotAvailablePage) | sin sesión | Página completa |
| Header, nav, Apariencia y footer (sobre `/ayuda` y `/`) | sin sesión, camila (compradora), andres (tienda), admin | Todos los estados del header |
| `/` en producción (`base: 'prod'`) | sin sesión | Comparación con local |

- **Matriz corrida:**
  - **Barrido `kit.check`:** 9 combinaciones pantalla×persona × `kit.ALL_VIEWPORTS` (10) × `kit.CORE_LOOKS` (4) = **360 corridas**, sin fallos de carga.
  - **Anchos del header:** de 320 a 1366 px en pasos de 20 a 60 px, en crtNight y classicDay, para las 4 personas.
  - **Panel Apariencia:** abierto en 3 personas × 10 viewports × 4 looks = **120 mediciones**, con Escape y clic fuera.
  - **Teclado:** desktop1280 en crtNight y classicDay; ipadMiniLandscape classicDay con andres.
  - **axe:** las 5 rutas en crtNight y classicDay, y el shell en 4 combinaciones. Resultado: **0 violaciones**.
  - **Prod vs. local:** iphone12 e ipadMiniPortrait.
  - **Capturas:** las que se citan abajo, en `shots/shell/`.

## Resumen

| Severidad | Conteo |
|---|---|
| P0 | 0 |
| P1 | 5 |
| P2 | 5 |
| P3 | 3 |

**Los 3 más graves:**

1. **SHELL-01 (bug conocido 4, ampliado):** en celular el header no tiene patrón móvil. Ocupa 2 filas (105 px) entre 320 y 767 px, y **3 filas en CRT a 320-340 px**. Con sesión, las pestañas Mi colección, Actividad, Cuenta, Mi tienda y Administración quedan **escondidas** detrás del difuminado del scroll horizontal, y la única pista es el fade.
2. **SHELL-02:** en el rango iPad, con sesión, el header crece a **181-229 px (3-4 filas)**. Andres y admin en CRT siguen con 2 filas incluso en desktop1280. Solo hay una fila desde 1180 (camila) o 1366 (andres/admin).
3. **SHELL-03 (bug conocido 1, confirmado y medido):** sin sesión, el panel Apariencia se abre cortado por la izquierda en celular: left −76 px a 360, −60 a 390, −36 a 414 en CRT, y −22/−2 en classic. Además, ni Escape ni el clic fuera lo cierran, en ningún viewport.

Producción es **idéntica** a local en el landing: mismo docH, mismas alturas de sección y mismos hashes de CSS (solo cambia el hash del JS).

---

## Hallazgos

### SHELL-01: Header sin patrón móvil: 2-3 filas y pestañas escondidas tras el fade (bug conocido 4, ampliado)

- **Área y pantalla:** shell, todas las rutas. `src/app/layouts/Shell.tsx` y `layouts.module.css`.
- **Severidad:** P1.
- **Dónde ocurre** (medido sobre `/ayuda`):

  | Estado | Look | Ancho | Altura del header | Qué se ve |
  |---|---|---|---|---|
  | Sin sesión | classicDay | 320-767 px | 2 filas (105 px) | |
  | Sin sesión | classicDay | ≥768 px | 1 fila (61 px) | |
  | Sin sesión | crtNight | 320-340 px | **3 filas (149 px)** | logo solo, luego herramientas, luego nav |
  | Sin sesión | crtNight | 360-767 px | 2 filas (105 px) | |
  | Sin sesión | crtNight | 768-834 px | 2 filas (121 px) | headerEnd baja: "Apariencia" mide 162 px en CRT |
  | Sin sesión | crtNight | ≥900 px | 1 fila | |
  | Con sesión | todos | 320-767 px | siempre 2 filas (105 px) | nav en scroll horizontal con `mask-image`; pestañas fuera de la vista sin ninguna señal salvo el fade |

  Pestañas que quedan fuera de la vista, con sesión:
  - **camila, CRT:** Mi colección, Actividad y Cuenta hasta 430 px; Actividad y Cuenta a 480-540 px; Cuenta a 600 px.
  - **camila, classic:** Actividad y Cuenta hasta 390 px; Cuenta a 414-430 px.
  - **andres, CRT:** hasta 4 escondidas (Mi colección, Actividad, Cuenta, Mi tienda); "Mi tienda" sigue fuera a 640-720 px.
  - **admin, CRT:** "Administración" fuera de la vista hasta 767 px.
- **Pasos:** abre `/ayuda` en iphone12 crtNight con camila y mira la segunda fila del header.
- **Esperado:** una sola barra compacta, con todas las secciones descubribles desde un menú.
- **Observado:**
  - El header ocupa 105 px (12 % de 844) o 149 px a 320.
  - La nav corta "Mi colecc…" con un fade.
  - Cuenta y Mi tienda solo aparecen si se hace swipe horizontal sobre el header, un gesto que nadie espera ahí.
  - El ícono de Apariencia no tiene texto en celular (`.lookLabel` visualmente oculto) y queda junto a la cámara, otro ícono sin texto.
- **Capturas:**
  - `shots/shell/header-camila-iphone12-crtNight.png`
  - `shots/shell/header-andres-iphone12-crtNight.png`
  - `shots/shell/header-admin-iphone12-crtNight.png`
  - `shots/shell/header-anon-320-crtNight.png` (3 filas)
  - `shots/shell/ruta-que-no-existe-iphone12-crtNight.png` (sin sesión, 2 filas)
- **Sugerencia de arreglo** (patrón concreto):
  - **Breakpoint:** menú compacto **por debajo de 1024 px**. En CRT con sesión de tienda o admin, la nav en línea no cabe en una fila hasta 1366 px; ver SHELL-02 para el ajuste de ≥1024.
  - **Fila única visible** (< 1024 px): logo a la izquierda. A la derecha, en este orden:
    - **cámara** (`/vender/escanear`, solo con sesión);
    - **Apariencia** (solo el ícono, 44×44);
    - sin sesión, **"Ingresar"** compacto (queda visible porque es la acción principal de quien llega);
    - un botón **"Menú"** (hamburguesa, 44×44, `aria-expanded`, `aria-controls="menu-principal"`, con etiqueta "Menú" visible al menos a ≥390 px).
    - "Crear cuenta" y "Salir" pasan al menú.
  - **Drawer** desde la derecha:
    - **Posición:** `position: fixed; inset: 0 0 0 auto; width: min(20rem, 100vw);`, con fondo `--surface-overlay` y un backdrop que cierra al tocar.
    - **Comportamiento:** foco atrapado dentro; Escape cierra y devuelve el foco al botón; se cierra al cambiar de ruta (`useLocation`); `overscroll-behavior: contain`; padding con `env(safe-area-inset-*)` (ver SHELL-13).
    - **Contenido, en orden:**
      1. Las entradas de `NAV` según el rol: Catálogo, Cerca de ti, Mi colección, Actividad, Cuenta, Mi tienda (tienda) y Administración (admin). Cada ítem con `min-height: var(--target-min)` y `aria-current` en el activo.
      2. Un separador y Ayuda · Estado del servicio · Aviso de privacidad.
      3. Al final, "Salir" (con sesión) o "Crear cuenta" (primario) + "Ingresar" (sin sesión).
    - Se puede partir de `src/ui/reactbits/StaggeredMenu.tsx/.css`, que ya existe, o de un `<dialog>` nativo con `showModal()`, que da Escape y foco gratis.
  - **CSS mínimo en `layouts.module.css`:**
    ```css
    @media (max-width: 1023px) {
      .header { flex-wrap: nowrap; }
      .nav { display: none; }            /* la nav vive en el drawer */
      .menuButton { display: inline-flex; min-width: var(--target-min); min-height: var(--target-min); }
      .headerCta { display: none; }      /* "Crear cuenta" pasa al drawer */
      .lookLabel { /* visually-hidden, como ya está bajo 767 */ }
    }
    @media (min-width: 1024px) { .menuButton { display: none; } }
    ```
  - Con esto el header mide 61 px de 320 a 1023 px en todos los looks y estados.

### SHELL-02: En iPad, con sesión, el header crece a 3-4 filas (181-229 px), y en CRT sigue con 2 filas en desktop1280

- **Área y pantalla:** shell, todas las rutas. `layouts.module.css` (`.header { flex-wrap: wrap }` y nav en línea desde 768 px).
- **Severidad:** P1. En ipadMiniPortrait con admin, el header ocupa ~22 % de la altura útil (229 de 1024) y es sticky, así que ese espacio se pierde en todas las pantallas.
- **Dónde ocurre:**

  | Persona | Look | Rango | Altura del header |
  |---|---|---|---|
  | camila | crtNight | 768-800 px | 181 px (3 filas) |
  | camila | crtNight | 820-1100 px | 121 px |
  | camila | crtNight | ≥1180 px | 1 fila |
  | andres | crtNight | 768-800 px | **229 px** (nav en 2 líneas + fila de herramientas) |
  | andres | crtNight | 820-900 px | 181 px |
  | andres | crtNight | 960-1280 px | **121 px, 2 filas incluso en desktop1280** |
  | andres | crtNight | 1366 px | 1 fila |
  | admin | crtNight | 768-834 px | **229 px** |
  | admin | crtNight | 900-960 px | 181 px |
  | admin | crtNight | 1024-1280 px | 121 px |
  | admin | crtNight | 1366 px | 61 px |
  | admin | classic | 768 px | 181 px |
  | con sesión | classic | 768 hasta 900/960/1024 px (camila/andres/admin) | 121 px (2 filas) |

  - **Dónde NO ocurre:** sin sesión en classic desde 768 px; sin sesión en CRT desde 900 px.
- **Pasos:** abre `/ayuda` con admin en ipadMiniPortrait crtNight.
- **Esperado:** header de una fila (≤ 64 px) en todo el rango de tablet.
- **Observado:** 4 filas visuales: logo; nav en dos líneas; cámara, Apariencia y Salir.
- **Capturas:**
  - `shots/shell/header-admin-ipadMiniPortrait-crtNight.png`
  - `shots/shell/header-andres-ipadMiniPortrait-crtNight.png`
  - `shots/shell/header-camila-ipadMiniPortrait-crtNight.png`
  - `shots/shell/header-andres-desktop1280-crtNight.png`
  - `shots/shell/header-anon-ipadMiniPortrait-crtNight.png`
- **Sugerencia de arreglo:**
  - Por debajo de 1024 px, el drawer de SHELL-01 lo resuelve.
  - Desde 1024 px, que el header no pueda partirse y que Apariencia ceda espacio en CRT:
    ```css
    @media (min-width: 1024px) {
      .header { flex-wrap: nowrap; }
      .nav { min-width: 0; flex: 1 1 auto; }
      .nav ul { flex-wrap: nowrap; }
    }
    @media (min-width: 1024px) and (max-width: 1365px) {
      .lookLabel { /* visually-hidden: solo el ícono, como en celular */ }
      .nav a { padding-inline: var(--space-2); }
    }
    ```
  - Si aun así no cabe (admin con tienda), sube el breakpoint del drawer a 1180 px solo cuando la persona tiene más de 5 entradas de nav. Por ejemplo, con `data-nav-count` en el `<header>` y `@container`/`@media` según ese atributo, o calculándolo en `Shell.tsx`.

### SHELL-03: Panel "Apariencia" cortado por la izquierda en celular sin sesión (bug conocido 1, confirmado y medido)

- **Área y pantalla:** shell, todas las rutas. `src/app/layouts/LookSwitch.tsx` y `layouts.module.css` (`.lookSwitch { position: relative }`, `.lookPanel { position: absolute; right: 0; min-width: 14rem }`).
- **Severidad:** P1. Los títulos de los fieldsets (Estilo, Modo, Efectos…) y el inicio de cada etiqueta quedan fuera de la pantalla, y el panel tapa la nav.
- **Dónde ocurre** (sin sesión; posición del borde izquierdo del panel):

  | Viewport | crtNight / crtNightFx0 | classicDay | classicNight |
  |---|---|---|---|
  | phone360 | **−76 px** | −22 px | dentro (+124 px) |
  | iphone12 | **−60 px** | −2 px | −2 px |
  | phone414 | **−36 px** | dentro | dentro |

  - El panel mide 224 px de ancho y se alinea al borde derecho del botón. Sin sesión, ese botón queda a 148-246 px del borde izquierdo porque a su derecha están "Ingresar" y "Crear cuenta".
  - **Dónde NO ocurre:** con sesión (camila y admin; "Salir" es más angosto y el botón queda más a la derecha: left ≥ 30 px), y en todos los iPad y en escritorio.
  - **Riesgo adicional:** en classic el panel mide 595 px de alto (459 en CRT). No tiene `max-height` ni scroll, y está dentro de un header sticky. En un celular horizontal (alto útil < 400 px) el final del panel no se puede alcanzar.
- **Pasos:** sin sesión, en iphone12 crtNight, toca el ícono de tema (◐) del header.
- **Esperado:** el panel aparece completo, dentro del viewport, con margen.
- **Observado:** el panel empieza 60 px fuera de la pantalla y se cortan "Estilo", "Modo", "Efectos" e "Idioma".
- **Capturas:**
  - `shots/shell/look-panel-anon-iphone12-crtNight.png` (cortado)
  - `shots/shell/look-panel-anon-phone360-classicDay.png`
  - `shots/shell/look-panel-camila-phone360-classicDay.png` (con sesión: dentro)
  - `shots/shell/look-panel-anon-ipadMiniPortrait-crtNight.png` y `shots/shell/look-panel-admin-ipadMiniPortrait-crtNight.png` (iPad: dentro)
- **Sugerencia de arreglo** (regla exacta, `layouts.module.css`): en celular, que el panel se ancle al header y no al botón. El header es `position: sticky`, así que ya es bloque contenedor de los absolutos.
  ```css
  @media (max-width: 767px) {
    .lookSwitch { position: static; }          /* el panel se posiciona respecto a .header */
    .lookPanel {
      left: var(--space-3);
      right: var(--space-3);
      top: calc(100% + var(--space-1));        /* justo bajo el header, ocupe 1 o 2 filas */
      min-width: 0;
      max-height: calc(100dvh - 8rem);
      overflow-y: auto;
      overscroll-behavior: contain;
    }
  }
  /* Red de seguridad para cualquier ancho: */
  .lookPanel { max-width: calc(100vw - 2 * var(--space-3)); max-height: calc(100dvh - 6rem); overflow-y: auto; }
  ```
  Si se adopta el drawer de SHELL-01, aplica lo mismo: el panel debe anclarse al header (o abrirse como hoja inferior) y no al botón.

### SHELL-04: Los enlaces del footer miden 17 px de alto

- **Área y pantalla:** shell, footer de todas las rutas. `layouts.module.css` `.footer`.
- **Severidad:** P1 (objetivo táctil < 24 px).
- **Dónde ocurre:** todos los viewports y looks.
  - Ayuda: 49×17 px.
  - Estado del servicio y Aviso de privacidad: 186×17 px.
  - En iphone12 la línea se parte en dos y los enlaces de una fila quedan a 23 px de los de la otra.
- **Pasos:** abre `/ayuda` en iphone12 y mide los enlaces del footer.
- **Esperado:** ≥ 44 px de alto (`--target-min`), o al menos 24 px con separación.
- **Observado:** 17 px, en línea con "·" de separador y sin padding.
- **Captura:** `shots/shell/ayuda-iphone12-crtNight.png` y `shots/shell/ruta-que-no-existe-phone360-classicDay.png`.
- **Sugerencia de arreglo:**
  ```css
  .footer { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: var(--space-2); }
  .footer a { display: inline-flex; align-items: center; min-height: var(--target-min); padding-inline: var(--space-2); white-space: nowrap; }
  ```
  Si se quiere conservar el "·", pásalo a `aria-hidden` dentro de un `<span>`.

### SHELL-05: Vitrina de reseñas: "CH 04" pegado o cortado por el marco y la escena desborda la pantalla (bug conocido 3, confirmado)

- **Área y pantalla:** landing `/`, pilar 4 "Comunidad" (`.pillarScreen` con `.channel` y `.pillarScene`). `src/pages/landing.module.css`.
- **Severidad:** P1 (texto cortado por el marco).
- **Dónde ocurre:**
  - **iphone12 crtNight:** la escena empieza 12 px por encima de la pantalla y mide 376 px dentro de una pantalla de 352 px. El rótulo "CH 04" toca el borde derecho del marco (el "4" queda pisado) y se monta sobre las estrellas.
  - **phone360 classicDay:** la escena mide 351 de 352 px y "CH 04" se superpone a la escena.
  - **Dónde NO ocurre:** ipadMiniPortrait y anchos mayores (`.pillarScreen` sube a `min(32rem, 62svh)` desde 960 px y hay aire).
- **Título "EL CATÁLOGO, EN VIVO"** (segunda parte del bug conocido 3):
  - En las capturas estáticas no se ve cortado: `shots/shell/landing-shelf-iphone12-crtNight.png` y `-phone360-classicDay.png`.
  - La medición, en cambio, muestra el riesgo: en CRT la fuente es de 44 px con `line-height: .95` (41,8 px), así que la tilde de "Á" y la coma quedan pegadas al borde de la caja de línea. En phone360 classic, scrollHeight es 74 y clientHeight 72: el h2 recorta 2 px.
  - Con otra fuente de fallback o con zoom de texto se cortará.
- **Pasos:** abre `/` en iphone12 crtNight y baja hasta el pilar "Comunidad" (CH 04).
- **Esperado:** el rótulo "CH 04" con aire dentro del marco, y la escena (estrellas, sello, cita, 3 cartas) contenida en la pantalla.
- **Observado:** "CH 04" pisado por el marco y la escena más alta que su pantalla.
- **Capturas:**
  - `shots/shell/landing-ch04-iphone12-crtNight.png`
  - `shots/shell/landing-ch04-phone360-classicDay.png`
  - `shots/shell/landing-ch04-ipadMiniPortrait-crtNight.png` (correcto)
- **Sugerencia de arreglo** (`landing.module.css`):
  ```css
  @media (max-width: 959px) {
    .pillarScreen { height: auto; min-height: 22rem; }               /* que la escena de la reseña defina la altura */
    .pillarScene { position: relative; inset: auto; margin: calc(var(--space-6) + 1.5rem) var(--space-4) var(--space-4); }
    .channel { top: var(--space-3); right: var(--space-4); }          /* dentro del marco, sobre una franja reservada */
    .review { padding: var(--space-4); }
    .reviewCards .art { width: 4.5rem; }
  }
  .sectionTitle { line-height: 1.05; padding-block-end: .08em; }       /* también en :root[data-theme='crt'] .sectionTitle, hoy .95 */
  ```
  Lo de `.sectionTitle` afecta a todos los títulos del landing, no solo a la vitrina.

### SHELL-06: Panel "Apariencia": ni Escape ni el clic fuera lo cierran

- **Área y pantalla:** shell, todas las rutas. `src/app/layouts/LookSwitch.tsx` (un `<details>` nativo sin manejadores).
- **Severidad:** P2.
- **Dónde ocurre:** las 120 combinaciones medidas (3 personas × 10 viewports × 4 looks) y la prueba de teclado en desktop1280 e ipadMiniLandscape. Tras Escape el panel sigue abierto con el foco en el radio. Tras un clic en el contenido de la página, sigue abierto.
  - En celular esto se suma a SHELL-03: el panel tapa la nav y para cerrarlo hay que encontrar de nuevo el ícono.
- **Pasos:** en desktop1280, haz Tab hasta "Apariencia", pulsa Enter, Tab al primer radio y Escape. O abre el panel y toca fuera.
- **Esperado:** Escape cierra el panel y devuelve el foco al `summary`; un clic o toque fuera también lo cierra.
- **Observado:** el panel queda abierto.
- **Captura:** `shots/shell/focus-apariencia-desktop1280-crtNight.png`.
- **Sugerencia de arreglo:** en `LookSwitch.tsx`, con `useRef` sobre el `<details>`:
  - `keydown` Escape en el details → `details.open = false; summary.focus()`;
  - `pointerdown` en `document` fuera del details → `details.open = false`;
  - cerrar también al cambiar de ruta.
  - Alternativa: migrar a la Popover API (`popover="auto"` + `popovertarget`), que trae Escape y light-dismiss nativos.

### SHELL-07: El footer queda a media pantalla en páginas cortas (la grilla del shell tiene una fila de más)

- **Área y pantalla:** shell. Se ve en `/ayuda`, `/estado` y `/ruta-que-no-existe` en celular y iPad vertical. `layouts.module.css` `.shell`.
- **Severidad:** P2.
- **Causa:**
  - `.shell` declara `grid-template-rows: auto auto 1fr auto` para 4 hijos.
  - `.skipLink` es `position: absolute` y `.vhs` (VhsOverlay) es `position: fixed`, así que solo hay 3 hijos en flujo: header, main y footer.
  - El `1fr` cae en el **footer**: la línea del footer y sus enlaces quedan justo bajo el contenido, y debajo hay un bloque vacío hasta el final de la pantalla.
- **Pasos:** abre `/ruta-que-no-existe` en iphone12.
- **Esperado:** el main crece y el footer queda pegado al final del viewport.
- **Observado:** el footer empieza a ~330 px de 844 y deja ~470 px vacíos debajo.
- **Captura:** `shots/shell/ruta-que-no-existe-iphone12-crtNight.png` y `shots/shell/ayuda-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** `.shell { min-height: 100dvh; grid-template-rows: auto 1fr auto; }`. `100dvh` evita además el salto de la barra de Safari.

### SHELL-08: El statement fijo del landing se desliza bajo el header sticky

- **Área y pantalla:** landing `/`, sección `.statement` (`.statementStage { position: sticky; top: 0 }`, 200svh; 180svh bajo 899 px).
- **Severidad:** P2.
- **Dónde ocurre** (posición superior de la frase mientras la escena está fija):

  | Viewport | Header | Frase al entrar | Al avanzar (~0,9) |
  |---|---|---|---|
  | iphone12 | 105 px | 112 px | **28 px** |
  | phone360 | 105 px | 112 px | **32 px** |
  | ipadMiniPortrait | 121 px | 112 px (ya bajo el header) | 9 px |

  - Mientras la escena está "pegada", las primeras líneas ("Hoy coleccionar en Colombia es…") quedan tapadas por el header.
  - **Dónde NO ocurre:** ipadMiniLandscape (header de 61 px, frase a 189 px).
- **Pasos:** abre `/` en iphone12 crtNight y baja despacio por la sección "Hoy coleccionar en Colombia…".
- **Esperado:** el escenario fijo se pega por debajo del header.
- **Observado:** el escenario se pega en top 0 y el header (opaco, z-index 60) tapa las primeras líneas.
- **Capturas:**
  - `shots/shell/landing-statement-iphone12-crtNight.png`
  - `shots/shell/landing-statement-phone360-crtNight.png`
  - `shots/shell/landing-statement-ipadMiniPortrait-crtNight.png`
- **Sugerencia de arreglo:**
  - Exponer la altura del header como variable. Puede ser en `Shell.tsx` con un `ResizeObserver` que escriba `--header-h` en `:root`, o, tras SHELL-01/02, como constante `--header-h: 3.8125rem`.
  - Luego, en `landing.module.css`:
    ```css
    .statementStage { top: var(--header-h, 0px); height: calc(100svh - var(--header-h, 0px)); }
    ```

### SHELL-09: Objetivos táctiles de 24-43 px en landing y shell

- **Área y pantalla:** landing `/` y shell.
- **Severidad:** P2.
- **Dónde ocurre:** celular e iPad, ambos looks:

  | Objetivo | Dónde | Archivo | Medida |
  |---|---|---|---|
  | `.rowLink` "Abrir mi carpeta", "Ver el catálogo", "Ver quién está cerca", "Explorar" | pilares del landing | `landing.module.css` | 24-43 px de alto |
  | Resumen "¿Por qué?" del `ExplainabilityBanner` | sección de confianza del landing | **componente compartido** | 24-43 px de alto |
  | Botón "Salir" | header, phone360 | | < 44 px de alto |
  | Etiquetas de radio del panel Apariencia | panel Apariencia | `.radio { min-height: 2rem }` | 32 px |

  - Los radios en sí miden 17,6 px, pero toda la etiqueta es clicable, así que cuenta como 24-43 px.
- **Pasos:** abre `/` en iphone12 y mide los enlaces de cada pilar; luego abre Apariencia.
- **Esperado:** ≥ 44 px de alto.
- **Observado:** 24-43 px.
- **Captura:** `shots/shell/landing-ch01-phone360-classicDay.png` y `shots/shell/look-panel-camila-phone360-classicDay.png`.
- **Sugerencia de arreglo:**
  - `landing.module.css`: `.rowLink { display: inline-flex; align-items: center; min-height: var(--target-min); }`
  - `layouts.module.css`: `.radio { min-height: var(--target-min); }`
  - `layouts.module.css`, bajo 767 px: `.headerEnd button { min-height: var(--target-min); }`
  - `ExplainabilityBanner` (compartido): `summary { min-height: var(--target-min); display: inline-flex; align-items: center; }`. **Va en el componente**, porque aparece también en catálogo, carta y mercado.

### SHELL-10: Header de 3 filas en CRT a 320-340 px

Se registra aparte porque el arreglo es inmediato si el drawer tarda.

- **Área y pantalla:** shell, todas las rutas.
- **Severidad:** P2. Queda resuelto por SHELL-01; mientras tanto se puede mitigar.
- **Dónde ocurre:** sin sesión, crtNight, 320-340 px.
  - El logo queda solo en la primera fila; "◐ Ingresar Crear cuenta" en la segunda y la nav en la tercera (149 px).
  - En classic a 320 px son 2 filas.
- **Pasos:** abre `/ayuda` a 320 px de ancho en crtNight, sin sesión.
- **Esperado:** como mucho 2 filas.
- **Observado:** 3 filas.
- **Captura:** `shots/shell/header-anon-320-crtNight.png`.
- **Sugerencia de arreglo** (temporal), dentro de `@media (max-width: 389px)` en `layouts.module.css`:
  - `:root[data-theme='crt'] .headerCta { padding-inline: var(--space-2); letter-spacing: 0; }`
  - y `.headerEnd { gap: var(--space-1); }`.

### SHELL-11: Copy de "No disponible" sin sesión dice "en tu cuenta"

- **Área y pantalla:** `/ruta-que-no-existe` (`src/pages/NotAvailablePage.tsx`).
- **Severidad:** P3.
- **Dónde ocurre:** todos los viewports y looks, sin sesión.
- **Pasos:** sin sesión, abre cualquier ruta inexistente.
- **Esperado:** "No encontramos esta página." sin referencia a una cuenta, o un texto distinto según haya sesión o no.
- **Observado:** "No encontramos esta página en tu cuenta.", aunque no hay sesión.
- **Captura:** `shots/shell/ruta-que-no-existe-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** en `NotAvailablePage.tsx` (o en su clave i18n), usar el mensaje genérico cuando no hay sesión. Se puede sumar un enlace a "Catálogo" junto a "Ir al inicio".

### SHELL-12: `scroll-margin-top` fijo de la privacidad no sigue la altura real del header

- **Área y pantalla:** `/privacidad`, enlaces del índice. `src/pages/privacy.module.css` `.section { scroll-margin-top: calc(var(--space-16) + var(--space-4)) }` (80 px).
- **Severidad:** P3.
- **Dónde ocurre:** hoy no tapa nada. Al saltar a un ancla, el título queda en top 160, por debajo del header (105 px en iphone12, 121 en ipadMiniPortrait, 61 en desktop1280). Pero con el header de 181-229 px de SHELL-02, o en otras páginas que usen el mismo patrón, quedaría tapado.
- **Pasos:** abre `/privacidad` y toca una entrada del índice.
- **Esperado / observado:** se ve bien hoy, pero el margen es frágil.
- **Captura:** `shots/shell/privacidad-anchor-iphone12-crtNight.png` y `shots/shell/privacidad-anchor-ipadMiniPortrait-crtNight.png`.
- **Sugerencia de arreglo:** con la variable `--header-h` de SHELL-08, en `base`:
  ```css
  html { scroll-padding-top: calc(var(--header-h, 4rem) + var(--space-4)); }
  ```
  Así quitas los `scroll-margin-top` sueltos. Sirve para todas las anclas de la app.

### SHELL-13: Safe areas: hoy no hacen falta; sí cuando haya drawer o barra fija abajo

- **Área y pantalla:** `index.html` y shell.
- **Severidad:** P3.
- **Estado actual:**
  - El meta viewport es `width=device-width, initial-scale=1`, **sin `viewport-fit=cover`**, así que iOS mantiene el contenido dentro del área segura.
    - En vertical, el header sticky empieza bajo la barra de estado.
    - En horizontal, Safari rellena los costados del notch con el color de fondo.
  - Ningún elemento fijo queda bajo el notch ni bajo el indicador de inicio:
    - `.counter` (TapeCounter) está oculto bajo 767 px;
    - `.vhs` no es interactivo;
    - `SwipeToast.css` ya usa `env(safe-area-inset-bottom, 0px)`.
  - **No es necesario agregar `viewport-fit=cover` hoy.**
- **Recomendación** (si se quiere el header a sangre en iPhone horizontal, o cuando llegue el drawer de SHELL-01): agregar las dos cosas juntas, nunca solo `viewport-fit`.
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  ```
  ```css
  .header { padding-top: max(var(--space-2), env(safe-area-inset-top)); padding-inline: max(var(--space-4), env(safe-area-inset-left)) max(var(--space-4), env(safe-area-inset-right)); }
  .main, .footer { padding-inline: max(var(--space-4), env(safe-area-inset-left)) max(var(--space-4), env(safe-area-inset-right)); }
  .footer { padding-bottom: max(var(--space-4), env(safe-area-inset-bottom)); }
  .drawer { padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) var(--space-4); }
  .counter { bottom: max(var(--space-4), env(safe-area-inset-bottom)); left: max(var(--space-4), env(safe-area-inset-left)); }
  ```
  En `.main[data-bleed]` (landing), las secciones `.tape` deberían mantener el fondo a sangre y meter solo el contenido con esos `max()`.

---

## Verificado sin problemas

- **Overflow horizontal:** 0 px en las 360 corridas. Los elementos que el chequeo marca fuera del viewport son falsos positivos:
  - el abanico del hero y los glows están dentro de `.landing { overflow-x: clip }`;
  - `.skipLink` está oculto hasta recibir foco;
  - `.lookLabel` es un visually-hidden intencional.
- **Zoom de iOS:** no hay inputs con font-size < 16 px en estas pantallas.
- **axe (WCAG 2.2 AA):** 0 violaciones en `/`, `/ayuda`, `/privacidad`, `/estado` y la ruta inexistente, en crtNight y classicDay. También 0 en header y footer (sin sesión CRT/classic, admin CRT, andres classic).
- **Teclado:** el orden es lógico: saltar al contenido → logo → nav → (cámara) → Apariencia → Ingresar/Crear cuenta o Salir → contenido → footer. El foco se ve en ambos looks (outline sólido de 2 px: lila claro en CRT, violeta en classic). No hay trampas de foco. La única excepción es Escape en Apariencia (SHELL-06).
- **Prod vs. local** (iphone12 e ipadMiniPortrait):
  - mismo docH (10028 / 9990 px);
  - mismas alturas de sección, titulares, nav y footer;
  - mismos CSS (`index-CTXVV1TE.css`, `LandingPage-CfhDNxR2.css`…); solo difiere el hash del JS;
  - mismas fallas (SHELL-01, -03 y -05 también están en producción).
  - Capturas: `shots/shell/prod-landing-top-iphone12-crtNight.png` y `shots/shell/prod-landing-top-ipadMiniPortrait-crtNight.png`.
- `/ayuda`, `/estado` y `/privacidad` se leen bien en celular y iPad; el índice de privacidad es sticky solo desde 960 px y no estorba.

## Notas para la consolidación

1. **Header del shell** (`Shell.tsx` y `layouts.module.css`, SHELL-01, -02 y -10): es la causa de que **todas** las pantallas pierdan 105-229 px arriba en celular e iPad. Cualquier inspector verá "header de dos filas" o "pestaña escondida"; debe consolidarse aquí, no por pantalla. Es la misma raíz que el bug conocido 4.
2. **Panel Apariencia** (`LookSwitch.tsx`, SHELL-03 y -06): bug conocido 1 más la falta de Escape y de clic fuera. Se ve en cualquier ruta sin sesión.
3. **Altura del header sin variable** (SHELL-08, -12): los offsets sticky (`top: 0`) y los `scroll-margin` fijos chocan con el header variable. Probablemente aparezca en pantallas con barras sticky propias: filtros del catálogo, tabs de actividad, índices laterales. La solución común es `--header-h` (ResizeObserver en Shell) + `scroll-padding-top` en `html`.
4. **Grilla del shell** (SHELL-07): `grid-template-rows` con una fila de más hace que el footer no quede abajo en cualquier página corta (estados vacíos, errores, confirmaciones).
5. **Footer** (SHELL-04): enlaces de 17 px en todas las pantallas; arreglo único en `.footer`.
6. **`ExplainabilityBanner`** (SHELL-09): el "¿Por qué?" mide 24-43 px. Es un componente compartido (catálogo, detalle de carta, mercado), así que el arreglo va en el componente.
7. **`.sectionTitle` con `line-height: .95` en CRT** (SHELL-05): riesgo de recortar tildes y descendentes en mayúsculas. Si otras páginas reutilizan el mismo patrón de título CRT (o `PageHeading` con line-height < 1), revisar.
