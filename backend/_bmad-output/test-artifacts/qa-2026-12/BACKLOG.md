# Backlog del pase de QA móvil, responsive y de usabilidad (diciembre de 2026)

Consolida 10 informes de inspector (`mobile-auth`, `shell`, `reviews`, `collections`, `catalog`, `shop`, `listings`, `trading`, `orders`, `admin`), 9 informes de persona (`persona-*.md`) y las capturas de `shots/`. Todos corrieron en local con datos de demo, salvo `persona-casual`, que corrió en producción. Los artefactos del entorno local van con alcance **entorno**: catálogo de 18 cartas frente a 16.068 en producción, 0 publicaciones en producción y el adaptador de almacenamiento local. No cuentan como bug salvo que se hayan verificado.

Prefijos de las fuentes: SHELL, AUTH, REV, CAT, COL, SHOP, LST, TRD, ORD, ADM (inspectores); CAS, IPD, VEN, TND, DSC, TRA, MAY, TEC, ADP (personas).

Abreviaturas: FE = frontend; BE = backend+contrato; COPY = contenido/copy; ENT = entorno. Esfuerzo: S (≤ ½ día), M (1–2 días), L (> 2 días).

---

## 1. Resumen

### Cifras

| | P0 | P1 | P2 | P3 | Total |
|---|---|---|---|---|---|
| Hallazgos brutos de los inspectores | 2 | 37 | 81 | 45 | 165 |
| Hallazgos brutos de las personas | 3 | 16 | 67 | 27 | 113 |
| **Hallazgos brutos en total** | **5** | **53** | **148** | **72** | **278** |
| **Ítems tras deduplicar** | **3** | **34** | **40** | **12** | **93** (89 con severidad + 4 decisiones de producto) |

Cuatro ítems tienen una severidad distinta de la más alta de sus fuentes, y está justificado en cada uno:
- **BL-84** (ADP-01, de P1 a P3): verificado como artefacto del entorno.
- **BL-89** («0 cartas»): queda como entorno hasta comprobarlo en producción.
- **BL-67** (TRA-11, de P2 a P3).
- **BL-90** (VEN-03): de P1 a decisión de producto.

En cambio, TEC-01 se mantiene en P0: la tarea queda bloqueada aunque el arreglo sea S.

Notas sobre las cifras:
- La tabla de ORD dice 5/8/4, pero lista 17 hallazgos (01–17).
- Producción tenía 0 publicaciones y local solo datos de demo, así que los flujos de compra en móvil real no se probaron de punta a punta.

### Personas

| Persona | Dispositivo | ¿Lo logró? | Nota |
|---|---|---|---|
| Sebastián, casual (CAS) | teléfono pequeño, **prod** | Sí, con dudas | 6/10 |
| Camila, coleccionista (IPD) | iPad horizontal | Parcialmente, con ayuda | 6/10 |
| Andrés Felipe, vendedor (VEN) | teléfono | **No** (CardPicker anidado) | 3/10 |
| Don Jorge, tienda (TND) | iPad vertical | No, solo en parte (no pudo subir el documento: límite de la herramienta) | 6/10 |
| Mateo, desconfiado (DSC) | teléfono | Con reservas; no enviaría dinero | 5/10 |
| Julián, tradeador (TRA) | teléfono pequeño | Paso 1 **no** (TermsEditor anidado); paso 2 sí | 4/10 |
| Doña Gloria, mayor (MAY) | teléfono | Con ayuda (probablemente) | 4/10 |
| Valentina, teclado (TEC) | escritorio, solo teclado | Parcialmente (pasos 1–3 sí, 4 no) | 6/10 |
| Natalia, admin (ADP) | escritorio | Parte 1 sí; parte 2 a medias | 5/10 |

**Media: 5,0/10.** Hay 3 personas bloqueadas por un P0 (VEN, TRA, TEC).

### Las 5 causas raíz que explican más hallazgos

1. **El header no tiene patrón para móvil ni tablet** (cerca de 25 hallazgos). Ocupa 2–4 filas, oculta las pestañas detrás del degradado, recorta el menú y queda sticky sobre el teclado virtual.
   - Fuentes: SHELL-01/02/08/10/12, AUTH-07/11/14, ORD-04, VEN-10, TRA-07, MAY-11.
   - Los rails y TabNav repiten el problema: SHOP-05/06, ADM-04, COL-02, LST-11.
   - Ítems: BL-01, BL-04, BL-20.
2. **Primitivas y patrones compartidos por debajo de los 44 px** (cerca de 30 hallazgos):
   - checkbox de 20 px; linkButton de 20–32 px;
   - enlaces de filas y tablas de 17–25 px; footer de 17 px;
   - segmentos de 28–32 px.

   Una sola corrección por primitiva arregla decenas de pantallas. Ítems: BL-02, BL-09, BL-10, BL-14, BL-18.
3. **Formularios `<form>` anidados.** CardPicker dentro de SingleForm/BundleForm, y TermsEditor dentro de «Tu oferta» y «Tu contraoferta». Rompen el envío, y son 4 de los 5 P0 brutos más el bloqueo de 2 personas. Ítems: BL-52, BL-61.
4. **Las respuestas y el foco de los formularios se pierden:**
   - `useAction` descarta los `issues` del servidor (solo 7 de 16 usos los leen);
   - ErrorSummary tiene `fieldId` rotos y texto crudo de Zod o del servidor;
   - hay envíos que fallan en silencio;
   - el foco cae en `<body>` después de las acciones.

   Suma más de 25 hallazgos. Ítems: BL-21, BL-22, BL-26.
5. **CSS compartido que no se adapta a anchos estrechos ni al look CRT** (más de 25 hallazgos):
   - Banner sin `min-width:0`;
   - UploadDropzone nativo, en inglés y sin `overflow-wrap`;
   - modo apilado de DataTable;
   - corchetes CRT que se parten y entran en el nombre accesible;
   - `.narrow` y `.rowItem`;
   - ConfirmDialog.

   Ítems: BL-16, BL-19, BL-23, BL-24, BL-25, BL-29, BL-73.

Temas secundarios que también se repiten:
- texto crudo, en inglés o con jerga (BL-28);
- ausencia de sesión tras verificar el correo (BL-33);
- precios ausentes en los listados (BL-38);
- señales de confianza (BL-86);
- listado de intercambios sin indicar de quién es el turno (BL-62).

---

## 2. Ítems deduplicados

### 2.1 Shell, header y footer

**BL-01 · Header sin patrón móvil/tablet: cajón (drawer) por debajo de 1024 px** · P1
- **Fuentes:** SHELL-01, SHELL-02, SHELL-10, AUTH-11, VEN-10, TRA-07, MAY-11
- **Pantallas:**
  - todas; phone360–phone414 (2 filas, 105 px; 3 filas en CRT a 320–340 px);
  - iPad vertical y horizontal (3–4 filas);
  - menú recortado y pestañas con sesión ocultas detrás del degradado.
- **Fix:** `Shell.tsx` y `layouts.module.css`. Barra de una fila (logo + buscar + botón de menú) y un cajón `<dialog>` (o StaggeredMenu) con la navegación, Apariencia y cuenta. Ocultar los CTA de cabecera en las rutas de auth (AUTH-11).
- **Alcance / esfuerzo:** FE · L

**BL-02 · Footer y controles del header por debajo de 44 px** · P1
- **Fuentes:** SHELL-04 (enlaces del footer de 17 px), SHELL-09 (objetivos de 24–43 px)
- **Pantallas:** todas, en táctil.
- **Fix:** `min-block-size: var(--target-min)` y padding en los enlaces de `layouts.module.css`. El footer pasa a una lista con gap.
- **Alcance / esfuerzo:** FE · S

**BL-03 · El panel Apariencia se recorta por la izquierda** · P1
- **Fuentes:** SHELL-03
- **Pantallas:** phone360–414.
- **Fix:** anclar el popover a `inset-inline-end` con `max-inline-size: calc(100vw - 2rem)`, o moverlo al cajón de BL-01. Escape: ver BL-27.
- **Alcance / esfuerzo:** FE · S

**BL-04 · El header sticky se come la pantalla con el teclado virtual o con poca altura** · P1
- **Fuentes:** AUTH-07, SHELL-08 (el título se desliza bajo el header), SHELL-12 (scroll-margin fijo), AUTH-14, ORD-04 (parte del header)
- **Pantallas:** formularios de auth, hilo de mensajes y anclas de ErrorSummary.
- **Fix:**
  - `@media (max-height:560px){.header{position:static}}`;
  - `scroll-padding-top: var(--header-h)` medido en `html`, en lugar de un scroll-margin fijo.
- **Alcance / esfuerzo:** FE · S

**BL-05 · Viewport y safe areas** · P2
- **Fuentes:** SHELL-13, ORD-13
- **Pantallas:** iPhone con notch; teclado virtual.
- **Fix:**
  - en `index.html`: `<meta name="viewport" content="…, viewport-fit=cover, interactive-widget=resizes-content">`;
  - `env(safe-area-inset-*)` en el header, el footer y el composer.
- **Alcance / esfuerzo:** FE · S

**BL-06 · Rejilla del shell y solapamientos del landing** · P2
- **Fuentes:** SHELL-05 (CH 04 se monta sobre el marco), SHELL-07 (rejilla `auto 1fr auto`)
- **Pantallas:** landing a 360–414 px; páginas cortas con el footer flotando.
- **Fix:** `layouts.module.css` `.shell{grid-template-rows:auto 1fr auto}`; recolocar la etiqueta CH 04 por debajo de 480 px.
- **Alcance / esfuerzo:** FE · S

**BL-07 · El skip link tapa el logo y el h1 enfocado parece un input** · P3
- **Fuentes:** TEC-08, TEC-09
- **Pantallas:** escritorio, con teclado.
- **Fix:** skip link fuera del flujo del header; en `h1:focus` usar `outline-offset` sin borde de caja.
- **Alcance / esfuerzo:** FE · S

**BL-08 · «No disponible … en tu cuenta» cuando no hay sesión; /cuenta sin «Salir»** · P3
- **Fuentes:** SHELL-11, REV-12
- **Fix:** texto condicionado a `viewer`; añadir «Salir» en `AccountPage.tsx`.
- **Alcance / esfuerzo:** COPY/FE · S

### 2.2 Primitivas

**BL-09 · Checkbox de 20 px, poco visible y que se desmarca tras un error** · P1
- **Fuentes:** AUTH-04, SHOP-14, LST-04, MAY-09, VEN-09
- **Pantallas:**
  - registro, solicitud de tienda, publicar y perfil de vendedor;
  - el resumen de errores queda fuera de pantalla.
- **Fix:**
  - primitiva `Checkbox`: caja de 24 px dentro de un `label` con área de 44 px y borde de alto contraste;
  - no reiniciar el estado `consent` cuando falla la acción (`SellingPages.tsx` `SellerProfileStepPage`).
- **Alcance / esfuerzo:** FE · S

**BL-10 · linkButton y enlaces sueltos de 20–32 px** · P1
- **Fuentes:** COL-04 («Ver valor» de 20 px), COL-05 («Ver todas mis carpetas»), COL-13 (linkButton de 32 px)
- **Fix:** la clase `linkButton` (primitiva Button `variant="link"`) con `min-block-size: var(--target-min)` y padding de bloque.
- **Alcance / esfuerzo:** FE · S

**BL-11 · Contraste y legibilidad del look CRT para usuarios nuevos** · P1
- **Fuentes:** MAY-02 (bajo contraste, fuente mono, efectos VHS), MAY-12 (imagen borrosa por VHS), COL-17 (`.qty` a 3,23:1), CAT P3 de contraste
- **Fix:**
  - `.qty` y textos secundarios a ≥ 4,5:1 en crtNight;
  - sin efectos VHS sobre las imágenes de cartas;
  - decisión de producto sobre el look por defecto para cuentas nuevas (ver D-04).
- **Alcance / esfuerzo:** FE + COPY · M

**BL-12 · Adaptadores fx vendorizados que muestran valores erróneos** · P1
- **Fuentes:**
  - SHOP-01: «−$−1.200» en FxCountUp;
  - REV-01: tocar la estrella elegida borra la nota;
  - REV-03 y MAY-15: 4,5 se dibuja como 5;
  - REV-05: PeekRating dice «1 of 5»;
  - CAT-05: FxHeart muestra «0».
- **Fix:** en `src/ui/fx/adapters.tsx`:
  - formatear el valor absoluto con el signo fuera;
  - `allowClear={false}`;
  - medias estrellas en lugar de `Math.round` (`Rating.tsx`);
  - etiqueta pasada por `tr`;
  - ocultar el contador cuando vale 0.
- **Alcance / esfuerzo:** FE · S

**BL-13 · BellToggle sin foco visible; animaciones que ignoran el movimiento reducido** · P1
- **Fuentes:** ORD-05 (`outline:none` + clip-path, WCAG 2.4.7), REV-13 (el sello gira con reduced motion), REV-14 (CircularText)
- **Fix:**
  - en `src/ui/reactbits/BellToggle.css`: `:focus-visible` con un anillo fuera del clip;
  - parar el giro con `prefers-reduced-motion` o `data-effects!="full"`.
- **Alcance / esfuerzo:** FE · S

**BL-14 · Controles segmentados de 28–32 px e inconsistentes** · P2
- **Fuentes:** CAT-09, COL-12, IPD-09, IPD-14 (otro control de periodo)
- **Fix:** FxSegment/RubberSegment con 44 px de alto; un único control de periodo compartido entre el catálogo y las colecciones.
- **Alcance / esfuerzo:** FE · S

**BL-15 · Atributos de los campos** · P2
- **Fuentes:** AUTH-13 (autocapitalize/spellcheck en el correo), AUTH-07 (`enterkeyhint`), ORD-17 (`inputMode="numeric"`), ORD-06 (input de archivo a 14 px que hace zoom en iOS)
- **Fix:** primitivas `Field`/`Input` con valores por tipo y `font-size ≥ 16px` en táctil.
- **Alcance / esfuerzo:** FE · S

**BL-16 · Los corchetes de los botones CRT se parten, se leen y no parecen botones** · P2
- **Fuentes:** AUTH-05, COL-14, LST-10, MAY-08, nota de ADM sobre el nombre accesible, ORD-10 (OrderStatusRow ocupa 3–4 líneas en CRT)
- **Fix:**
  - `white-space:nowrap` en el par de corchetes;
  - `content:'[ ' / ''` para sacarlos del nombre accesible;
  - fondo o borde de botón también en CRT.
- **Alcance / esfuerzo:** FE · S

**BL-17 · Mostrar u ocultar la contraseña** · P2
- **Fuentes:** AUTH-10, MAY-10
- **Fix:** botón de alternar en `PasswordField` (SignIn y SignUp) con `aria-pressed`.
- **Alcance / esfuerzo:** FE · S

### 2.3 Patrones

**BL-18 · Filas de listas (rowList/rowItem) con enlaces de 17–25 px** · P1
- **Fuentes:** LST-03, LST-06 (resumen de 25 px), TRD-04 (parte de los enlaces), ADM-02 (único acceso a la revisión), ADM-06, MAY-05
- **Fix:** en `patterns.module.css`, que la fila entera sea el objetivo (`a::after{inset:0}` estirado), de 44 px como mínimo.
- **Alcance / esfuerzo:** FE · S

**BL-19 · Modo apilado de DataTable** · P1
- **Fuentes:**
  - SHOP-03 (celdas compuestas, `DataTable.tsx` l. 25), SHOP-04 (enlaces de 17–19 px);
  - ADM-01 (Lecturas recortada a 1024 px en CRT, sin pista de scroll), ADM-03 (`<code>` largo ensancha la tabla);
  - ADM-07 (axe scrollable-region-focusable), ADM-11 (se apila entre 768 y 1023 px), ADM-13 (`code` fino en CRT).
- **Fix:**
  - `.stacking td{grid-template-columns:minmax(6rem,9rem) minmax(0,1fr)}`;
  - `td code{overflow-wrap:anywhere}`;
  - sombras de scroll;
  - `tableWrap tabIndex=0 role=region aria-label`;
  - `.cellValue` para las celdas compuestas.
- **Alcance / esfuerzo:** FE · M

**BL-20 · Rails y TabNav desbordados en móvil** · P1
- **Fuentes:** SHOP-05 (3 filas), SHOP-06 (sale de la consola; estado activo erróneo), ADM-04 (5 filas), ADM-10 (no es sticky), COL-02 (las pestañas largas tapan la barra de herramientas), LST-11 (3 filas)
- **Fix:**
  - `SectionLayout .rail` y `TabNav` con `flex-wrap:nowrap; overflow-x:auto; scroll-snap` y un degradado de pista;
  - el estado activo se decide por coincidencia de prefijo;
  - rail de 11rem en escritorio.
- **Alcance / esfuerzo:** FE · M

**BL-21 · ErrorSummary y useAction: los errores del servidor no llegan o llegan crudos** · P1
- **Fuentes:**
  - REV-02: los `issues` del 400 se descartan; solo 7 de 16 usos leen `.issues`;
  - AUTH-06 y SHOP-09: título y lista uno al lado del otro;
  - SHOP-08: `fieldId` roto por `split('.')[0]`;
  - TND-01: «debe tener al menos 1 elementos»;
  - TND-02: el ancla `#app-documentUploadKeys` no existe;
  - VEN-05: el error no nombra el campo;
  - COL-16: error crudo de Zod;
  - ADM-08: nombres internos de campo.
- **Fix:**
  - `useAction` siempre expone `issues`;
  - ErrorSummary en columna;
  - mapa `campo → id` explícito por formulario;
  - etiquetas humanas para las rutas anidadas;
  - pluralización en los mensajes del servidor (ver BL-28).
- **Alcance / esfuerzo:** FE + BE · M

**BL-22 · El foco se pierde tras las acciones** · P1
- **Fuentes:** AUTH-03 (foco en `body` tras el registro), SHOP-12, TRD-12, TEC-02 (contraoferta), COL-15 (elegir carta no lleva al formulario)
- **Fix:** un helper compartido `focusAfter(ref)` que, tras cada mutación con éxito o con error, mueve el foco al Banner o al siguiente campo; usarlo en los flujos citados.
- **Alcance / esfuerzo:** FE · M

**BL-23 · Banner: el texto largo desborda y el glifo se parte** · P1
- **Fuentes:** AUTH-01, VEN-07 (correo largo), REV-07 (`.glyph`)
- **Fix:** `.bannerBody{min-width:0;overflow-wrap:anywhere}` y `.glyph{flex:none}`.
- **Alcance / esfuerzo:** FE · S

**BL-24 · UploadDropzone: desborde, sin reintento, nativo y en inglés** · P1
- **Fuentes:**
  - ORD-01: un nombre largo ensancha la página a 541 px;
  - ORD-02: no hay reintento tras un error, el input no se reinicia y el texto habla de infraestructura;
  - SHOP-13, LST-05, TND-05: «CHOOSE FILE»;
  - VEN-10 y MAY-11: cámara sin etiqueta.
- **Fix:**
  - `patterns.module.css .dropzone p{overflow-wrap:anywhere}`;
  - botón propio traducido sobre un input oculto;
  - `input.value=''` tras un error;
  - botón «Reintentar»;
  - etiqueta para `capture`.
- **Alcance / esfuerzo:** FE · M

**BL-25 · ConfirmDialog: id fijo y acciones desiguales** · P1
- **Fuentes:** COL-03 (`id="confirm-title"` fijo; varios diálogos comparten `aria-labelledby`), ORD-08
- **Fix:** `useId()`; `flex-direction:column-reverse` y ancho completo por debajo de 480 px.
- **Alcance / esfuerzo:** FE · S

**BL-26 · Envíos que no hacen nada** · P1
- **Fuentes:** LST-12 y VEN-02 (Publicar sin carta), TRD-08, DSC-08, TRA-10 (oferta vacía enviable)
- **Fix:** validación en el cliente antes de llamar, con un error en ErrorSummary. El backend también rechaza la oferta vacía (ver BL-64).
- **Alcance / esfuerzo:** FE · S

**BL-27 · Menús `<details>` sin Escape ni contexto** · P2
- **Fuentes:**
  - SHELL-06 y TEC-05: Apariencia;
  - COL-11: «•••»;
  - TEC-06: Editar/Desactivar sin contexto, falta `aria-expanded`;
  - IPD-13: «•••» tapa el título.
- **Fix:** un `useDisclosure` compartido que cierra con Escape y con clic fuera; nombres accesibles del tipo «Acciones de {carpeta}».
- **Alcance / esfuerzo:** FE · S

**BL-28 · Plantillas de texto e i18n transversales** · P2
- **Fuentes:**
  - TRD-09 y TRA-05: «Tú ofreció»;
  - ORD-11: «a. m..»;
  - SHOP-15 y TND-10: tú y usted mezclados;
  - CAT-10: texto del servidor en español con la UI en inglés;
  - CAS-03: rareza en inglés;
  - TRD-17: nombres de set en inglés;
  - MAY-16 y CAS-04: jerga;
  - DSC-14: «demo-feed».
- **Fix:**
  - concordancia de persona en `tr` (variantes «Tú ofreciste» / «{0} ofreció»);
  - `Intl.DateTimeFormat` sin añadir punto (`OrderPage.tsx` l. 78);
  - tuteo en todo el sitio;
  - mapa de rarezas y nombres de fuente traducidos.
- **Alcance / esfuerzo:** COPY + FE · M

**BL-29 · Contenedores `.narrow` y `.pair` en tablet** · P2
- **Fuentes:** AUTH-09 (formulario a todo el ancho en iPad), REV-11 (`.narrow` sin centrar), LST-08, IPD-10 (media pantalla vacía), SHOP-10 (`.pair`)
- **Fix:** `.narrow{max-inline-size:40rem;margin-inline:auto}`; `.pair` a dos columnas desde 720 px.
- **Alcance / esfuerzo:** FE · S

**BL-30 · El hero se superpone a Topography** · P2
- **Fuentes:** LST-13, CAS-09 (el subtítulo pierde legibilidad)
- **Fix:** un velo (`background` con alfa) detrás del texto del hero, o bajar la opacidad de Topography por debajo de 600 px.
- **Alcance / esfuerzo:** FE · S

**BL-31 · Paginador en 3 líneas** · P2
- **Fuentes:** CAT-06
- **Fix:** en móvil, Pager compacto: «‹ 2 de 9 ›».
- **Alcance / esfuerzo:** FE · S

### 2.4 Auth y cuenta

**BL-32 · No existe el restablecimiento de contraseña** · P1
- **Fuentes:** AUTH-02, VEN-11
- **Fix:** ver la verificación V-2. Añadir `sendResetPassword` en `backend/src/server/auth.ts` y una plantilla en los adaptadores de correo (Brevo/Resend/dev). En el frontend, rutas `/recuperar` y `/restablecer?token=` y el enlace «¿Olvidaste tu contraseña?» en SignIn.
- **Alcance / esfuerzo:** BE + FE · M

**BL-33 · Sin sesión después de verificar el correo** · P1
- **Fuentes:** MAY-01, VEN-06, TND-06, MAY-13 (pantalla de confirmación sin botón; «revisa spam»)
- **Fix:** ver V-3. `emailVerification.autoSignInAfterVerification: true`. En `VerifyEmailPage.tsx`, CTA «Iniciar sesión» si no hay sesión. En la pantalla «Te enviamos un correo», añadir el botón «Reenviar» y la nota de spam.
- **Alcance / esfuerzo:** BE + FE · S

**BL-34 · El inicio de sesión cae en Cuenta, no donde iba** · P2
- **Fuentes:** IPD-06
- **Fix:** `?next=` en el redirect a /entrar y volver allí tras el login.
- **Alcance / esfuerzo:** FE · S

**BL-35 · Registro con un correo existente: dice «Te enviamos»** · P2
- **Fuentes:** AUTH-08
- **Fix:** decidir entre antienumeración (mantener el texto y enviar un correo «ya tienes cuenta» con `onExistingUserSignUp`) o avisar en pantalla. Recomendado: lo primero (D-06).
- **Alcance / esfuerzo:** BE + COPY · S

**BL-36 · Detalles menores de auth** · P3
- **Fuentes:** AUTH-12 (`/verificar-correo` sin token), MAY-17 (correo de verificación seco)
- **Fix:** estado vacío con «Reenviar»; reescribir la plantilla del correo.
- **Alcance / esfuerzo:** COPY/FE · S

### 2.5 Catálogo y Cerca

**BL-37 · Gráfico de precios: tooltip recortado y ejes ilegibles** · P1
- **Fuentes:**
  - CAT-01: tooltip recortado;
  - CAT-02: en inglés, la escala de 1 año pierde el mes (`format.ts`);
  - CAT-03: las marcas se solapan;
  - CAT-04: no hay tooltip táctil;
  - CAS-06: un solo punto parece roto;
  - IPD-11: el eje arranca en $0.
- **Fix:** tooltip con `clamp` al contenedor y eventos de puntero; formato de mes por locale; reducir las marcas según el ancho; estado «un solo dato»; dominio Y ajustado a los datos.
- **Alcance / esfuerzo:** FE · M

**BL-38 · Precios: ausentes en el listado y demasiados en la ficha** · P1
- **Fuentes:** CAS-01, MAY-03 (sin precio en la lista), MAY-04 (demasiados precios en la ficha), CAS-05 (qué significa cada precio), CAS-04 («Cómo se calcula»)
- **Fix:**
  - incluir el precio de referencia en el DTO del listado y en la tarjeta;
  - en la ficha, un precio principal y el resto desplegable;
  - lenguaje llano.
- **Alcance / esfuerzo:** BE + FE + COPY · M

**BL-39 · Ficha en una columna en iPad vertical** · P2
- **Fuentes:** CAT-08 (860 px)
- **Fix:** dos columnas desde 768 px.
- **Alcance / esfuerzo:** FE · S

**BL-40 · Los filtros ocupan toda la primera pantalla** · P2
- **Fuentes:** CAT-07, CAS-11
- **Fix:** en móvil, filtros en un `<details>` u hoja con el contador de activos.
- **Alcance / esfuerzo:** FE · S

**BL-41 · Búsqueda: sinónimos, estado vacío y orden** · P2
- **Fuentes:** CAS-02 («charizard brillante» da 0 y el vacío habla de filtros), CAS-10 (una carta sin imagen sale primero)
- **Fix:**
  - sinónimos y normalización en la búsqueda («brillante» → holo/shiny);
  - el estado vacío distingue «sin filtros»;
  - las cartas sin imagen van al final.
- **Alcance / esfuerzo:** BE + FE · M

**BL-42 · Enlaces cruzados entre ficha, colección y deseos** · P2
- **Fuentes:**
  - CAS-07: se menciona una lista de deseos sin botón;
  - IPD-12: la ficha no dice «la tienes»;
  - DSC-13: no hay enlace a la ficha desde la publicación;
  - VEN-08: no existe «Vender esta carta».
- **Fix:** en la ficha, la insignia «En tu colección (n)» y los botones «Vender esta carta» y «Deseo»; en la publicación, un enlace a la ficha.
- **Alcance / esfuerzo:** FE (+ BE si falta el dato) · M

**BL-43 · Cerca: vacío confuso y Bogotá por defecto** · P2
- **Fuentes:** CAS-08 (vacía; «Ampliar a 300 km» aparece estando ya en 300), DSC-12, LST-14 (la geolocalización no se anuncia)
- **Fix:** ocultar «Ampliar» en el máximo; pedir la ciudad o la ubicación con un texto previo; `aria-live` al localizar.
- **Alcance / esfuerzo:** FE · S

**BL-44 · Pulido menor del catálogo** · P3
- **Fuentes:** CAT-11 a CAT-14
- **Alcance / esfuerzo:** FE · S

### 2.6 Colecciones

**BL-45 · Carpeta en iPad horizontal: doble página con cartas de 81 px** · P1
- **Fuentes:** COL-01, COL-19 (3 columnas forzadas con `!important`)
- **Fix:** página simple por debajo de 1366 px, o columnas con `minmax(120px,1fr)`; quitar el `!important`.
- **Alcance / esfuerzo:** FE · M

**BL-46 · Gráfico de valoración roto o ilegible** · P1
- **Fuentes:** IPD-02, COL-06 (gráfico ASCII a 2,27 px), COL-09 (SVG sin ejes)
- **Fix:** sustituir el ASCII por el SVG de BL-37 con ejes y tamaño mínimo.
- **Alcance / esfuerzo:** FE · M

**BL-47 · La tendencia de valoración es errónea (+1.135 %)** · P1
- **Fuentes:** IPD-01
- **Fix:** el valor pasado excluye las cartas añadidas hoy. Hay que calcular el valor pasado sobre las mismas entradas (precio histórico × cartas actuales), o mostrar la tendencia solo con las entradas comparables.
- **Alcance / esfuerzo:** BE · M

**BL-48 · Panel de carta no modal y sin interacción táctil** · P2
- **Fuentes:** COL-07, IPD-04 (tocar no hace nada; no se puede mover), COL-18 (touch-callout)
- **Fix:** el panel como `<dialog>` modal; toque = abrir; mover mediante «Mover a…»; `-webkit-touch-callout:none` en las cartas.
- **Alcance / esfuerzo:** FE · M

**BL-49 · Agregar carta: resultados enormes y formulario fuera de pantalla** · P2
- **Fuentes:** IPD-07 (además falta la condición), COL-08 (carpeta bajo el pliegue), IPD-05 (no hay bolsillos vacíos)
- **Fix:**
  - resultados en una rejilla compacta;
  - al elegir, desplazar al formulario (BL-22);
  - campo de condición;
  - bolsillos vacíos visibles.
- **Alcance / esfuerzo:** FE (+ BE para la condición) · M

**BL-50 · Tabla con cientos de filas** · P2
- **Fuentes:** COL-10
- **Fix:** paginación o virtualización en la vista de tabla.
- **Alcance / esfuerzo:** FE · S

**BL-51 · Pulido menor de colecciones** · P3
- **Fuentes:** COL-20 a COL-24
- **Alcance / esfuerzo:** FE · S

### 2.7 Publicar y vender

**BL-52 · CardPicker anidado en un `<form>`: Publicar queda roto** · **P0**
- **Fuentes:** LST-01, VEN-01
- **Pantallas:** `/vender/nueva` (individual y lote), en todos los viewports.
- **Fix:** ver V-4. CardPicker (`SellingPages.tsx:71–94`, `<form role="search">` en la l. 77) va dentro de SingleForm (l. 115) y BundleForm (l. 151). Hay que cambiarlo por `<div role="search">` con Button `type="button"` y Enter mediante `onKeyDown`.
- **Alcance / esfuerzo:** FE · S

**BL-53 · No se puede editar el perfil de vendedor** · **P0**
- **Fuentes:** TEC-01
- **Fix:** ver V-1. La ruta `/vender/perfil` existe, pero no hay ningún enlace a ella una vez completado el perfil, y además no precarga el teléfono ni la ciudad guardados. Hay que:
  - añadir «Editar perfil de vendedor» en `AccountPage.tsx` (rama individual) y en `SELL_TABS`;
  - precargar los datos.

  Necesita un getter del perfil si no existe.
- **Alcance / esfuerzo:** FE (+ BE si falta el getter) · S

**BL-54 · El dueño nunca ve por qué su publicación está oculta** · P1
- **Fuentes:** LST-02
- **Fix:** añadir el motivo de ocultación al DTO de «Mis publicaciones» y mostrarlo en un Banner en la fila y en el detalle.
- **Alcance / esfuerzo:** BE + FE · M

**BL-55 · Ciudades: falta Pereira** · P1
- **Fuentes:** VEN-04
- **Fix:** ampliar `CITIES` (capitales y áreas metropolitanas) o usar texto libre con geocodificación (D-05).
- **Alcance / esfuerzo:** BE + FE · S

**BL-56 · Ruta para vender poco descubrible** · P2
- **Fuentes:** VEN-10 (Vender no está en el menú), CAS-12 (no hay camino para vender), TND-07 (el camino de tienda está pensado para coleccionistas; «Registrar» frente a «Verificar»)
- **Fix:** «Vender» en la navegación principal y en el cajón (BL-01); unificar el verbo de tienda.
- **Alcance / esfuerzo:** FE + COPY · S

**BL-57 · Datos incompletos en las publicaciones** · P2
- **Fuentes:** LST-15 (el DTO no trae condición, descripción, ciudad ni fotos), LST-07 (el lote no dice qué cartas lleva), TRA-12 (falta la condición)
- **Fix:** ampliar el DTO de publicación y el de lote, y mostrar los datos en el detalle.
- **Alcance / esfuerzo:** BE + FE · M

**BL-58 · Una publicación pausada cuenta como activa y como «la más barata»** · P2
- **Fuentes:** DSC-05
- **Fix:** filtrar por estado `active` en el conteo y en el precio mínimo.
- **Alcance / esfuerzo:** BE · S

**BL-59 · Formato del teléfono** · P2
- **Fuentes:** VEN-05
- **Fix:** aceptar el número sin prefijo con normalización, y mostrar un ejemplo de formato en la ayuda del campo. El error nombra el campo (BL-21).
- **Alcance / esfuerzo:** FE + BE · S

**BL-60 · Pulido menor de publicar** · P3
- **Fuentes:** VEN-13 (no hay guía de precio), LST-16 a LST-21
- **Alcance / esfuerzo:** FE · S

### 2.8 Intercambios

**BL-61 · TermsEditor anidado: no se puede ofertar ni contraofertar** · **P0**
- **Fuentes:** TRD-01, TRA-01
- **Fix:** ver V-4. TermsEditor (`TermsEditor.tsx:56`) va dentro de `TradingPages.tsx:61` («Tu oferta») y de la l. 180 («Tu contraoferta»), así que también rompe la contraoferta. Mismo arreglo que BL-52.
- **Alcance / esfuerzo:** FE · S

**BL-62 · Listado de intercambios: filas idénticas, sin turno ni contraparte** · P1
- **Fuentes:** TRD-04, TRA-04, TEC-03 (enlaces con el mismo nombre), TEC-07 (el detalle no dice con quién)
- **Fix:** cada fila con contraparte, estado y «Te toca» / «Esperando a {nombre}», y un nombre de enlace único. El detalle encabezado con «Intercambio con {nombre}».
- **Alcance / esfuerzo:** FE (+ BE si falta la contraparte) · S

**BL-63 · La contraoferta confunde quién da qué** · P1
- **Fuentes:** TRD-02 (usa el texto del proponente), TEC-04 (etiquetas genéricas), TRD-14 (no compara lo que das con lo que recibes), TRA-03 (no hay precios en la oferta)
- **Fix:** columnas «Das» y «Recibes» con el precio de referencia y el total; textos según el rol.
- **Alcance / esfuerzo:** FE + COPY · M

**BL-64 · Un intercambio completado sigue diciendo «Aceptada»** · P1
- **Fuentes:** TRD-03
- **Fix:** en `trd.v2`, exponer el estado `completed` (y rechazar las ofertas vacías en el servidor; ver BL-26).
- **Alcance / esfuerzo:** BE · S

**BL-65 · Rechazar o retirar sin confirmación** · P2
- **Fuentes:** TRD-05, TRD-06 («Retirar» visible mientras se contraoferta)
- **Fix:** ConfirmDialog (BL-25) y ocultar «Retirar» en el modo contraoferta.
- **Alcance / esfuerzo:** FE · S

**BL-66 · Publicaciones abiertas a intercambio: sin filtro ni insignia** · P2
- **Fuentes:** TRA-02, TRD-07 (se puede ofertar sobre una publicación no abierta)
- **Fix:** un filtro y una insignia «Acepta intercambio»; no mostrar «Ofrecer» cuando no aplica.
- **Alcance / esfuerzo:** BE + FE · S

**BL-67 · Texto tras aceptar e instrucciones de contacto** · P2
- **Fuentes:** TRD-15, TRA-06 (texto de WhatsApp), TRA-11 (texto del orden de pasos; bajado de P2 a P3 porque es solo redacción)
- **Fix:** un bloque «Siguiente paso» con el contacto y un CTA.
- **Alcance / esfuerzo:** COPY · S

**BL-68 · Formulario de oferta: los resultados empujan el botón** · P2
- **Fuentes:** TRD-13, TRD-10 (margen de rowList), TRD-11 (rowItem usado como fila de formulario), TRA-08 (no hay forma de volver), TRD-16 (placeholder «Carta»)
- **Fix:** resultados en una lista con altura máxima y scroll; una fila de formulario propia; enlace «Volver»; un placeholder descriptivo.
- **Alcance / esfuerzo:** FE · S

**BL-69 · Ofertas a tiendas** · P3
- **Fuentes:** DSC-07
- **Alcance / esfuerzo:** COPY · S

### 2.9 Pedidos, compra y mensajes

**BL-70 · El composer con el teclado abierto deja el hilo en 109–162 px** · P1
- **Fuentes:** ORD-04
- **Fix:** textarea `rows=1` con autocrecimiento; `.composer` en grid compacto; header estático con poca altura (BL-04).
- **Alcance / esfuerzo:** FE · M

**BL-71 · El aviso de envío rechazado queda oculto bajo el composer sticky** · P1
- **Fuentes:** ORD-03
- **Fix:** renderizar el Banner dentro de `Composer` en `MessagingPages.tsx`.
- **Alcance / esfuerzo:** FE · S

**BL-72 · La compra no dice qué pasa ni con quién** · P2
- **Fuentes:**
  - DSC-06: el formulario no muestra vendedor, envío ni condición;
  - MAY-07: [COMPRAR] no explica qué pasa;
  - MAY-06: un vendedor individual no tiene «Comprar» y no se explica por qué.
- **Fix:** un resumen en `PurchasePage` (vendedor, envío, condición, pasos) y un texto que explique «Contactar» frente a «Comprar». La protección al comprador es D-01.
- **Alcance / esfuerzo:** FE + COPY · M

**BL-73 · Detalles de pedido en móvil** · P2
- **Fuentes:** ORD-07 (el fallback de CopyButton queda en línea a 13 px), ORD-09 (las acciones de un pedido cerrado no tienen gap; `OrderPage.tsx` ~112), ORD-12 (el precio de rowItem zigzaguea con grid y `a::after`)
- **Fix:** fallback en un bloque de 16 px; `gap` en las acciones; rejilla fija de rowItem.
- **Alcance / esfuerzo:** FE · S

**BL-74 · Pulido de pedidos y mensajes** · P3
- **Fuentes:** ORD-14 (no hay contacto de soporte), ORD-15 (las URL no son enlaces), ORD-16 (la bandeja no tiene vista previa y deja un `<p>` vacío)
- **Alcance / esfuerzo:** FE · S

### 2.10 Tienda

**BL-75 · «Rechazada» muestra el humanMessage crudo en tono verde** · P1
- **Fuentes:** SHOP-02
- **Fix:** tono `refusal` y un texto por motivo.
- **Alcance / esfuerzo:** FE + COPY · S

**BL-76 · Solicitud de tienda: validación y documentos** · P2
- **Fuentes:**
  - SHOP-08: consentimiento silencioso y falta `noValidate`;
  - SHOP-11: no se precargan los datos guardados;
  - TND-03: no se valida el dígito de verificación del NIT;
  - TND-04: piden dos documentos pero hay un solo hueco.
- **Fix:** `noValidate` con validación propia; precargar desde la solicitud previa; verificar el DV del NIT en el cliente y en el servidor; dos slots con etiqueta.
- **Alcance / esfuerzo:** FE + BE · M

**BL-77 · Solicitud de tienda: expectativas** · P2
- **Fuentes:** TND-08 (no dice plazo, canal ni coste), TND-09 («una de las dos»)
- **Fix:** un bloque «Qué pasa después» con el plazo y el canal.
- **Alcance / esfuerzo:** COPY · S

**BL-78 · «Pausadas» solo aparece en Saldo** · P2
- **Fuentes:** SHOP-07
- **Fix:** mostrar el estado también en el inventario y en las publicaciones.
- **Alcance / esfuerzo:** FE · S

**BL-79 · Pulido menor de tienda** · P3
- **Fuentes:** SHOP-16 a SHOP-18
- **Alcance / esfuerzo:** FE · S

### 2.11 Admin

**BL-80 · Una decisión de moderación no deja rastro** · P1
- **Fuentes:** ADP-03 (sin motivo ni autor; no aparece en la auditoría)
- **Fix:** registrar el actor, el motivo y la nota en la auditoría y mostrarlos en el detalle de la solicitud.
- **Alcance / esfuerzo:** BE + FE · M

**BL-81 · Comisiones: una fecha vacía lanza un `RangeError`** · P2
- **Fuentes:** ADM-05 (`AdminPages.tsx` ~366)
- **Fix:** comprobar la fecha antes de `toISOString` y mostrar un error en el campo.
- **Alcance / esfuerzo:** FE · S

**BL-82 · Flujo de moderación** · P2
- **Fuentes:**
  - ADP-04: no se puede pedir más información;
  - ADP-05: falta contexto; «Aprobar» no explica qué hace;
  - ADP-06: motivos preseleccionados y recortados;
  - ADP-07: no hay deshacer ni confirmación;
  - ADM-09: el id se pega a mano y no se ven nombres.
- **Fix:** acciones con ConfirmDialog y un texto de efecto; motivos sin preselección; buscador por nombre.
- **Alcance / esfuerzo:** FE + BE · M

**BL-83 · Auditoría y reseñas en admin** · P2
- **Fuentes:** ADP-08 (auditoría en inglés y técnica), ADM-12 (sin paginación), ADP-09 (reseñas sin autor; botones separados)
- **Fix:** etiquetas humanas por evento; paginación; autor en las reseñas.
- **Alcance / esfuerzo:** FE + BE · M

**BL-84 · El documento de la solicitud da «Not found»** · P3 (entorno)
- **Fuentes:** ADP-01
- **Fix:** ver V-5. Es el adaptador local con el seed de demo sin bytes. Solo queda el residual: mostrar «Documento no disponible» si la descarga falla.
- **Alcance / esfuerzo:** ENT (+ FE · S)

**BL-85 · La cuenta admin se presenta como vendedora** · P3
- **Fuentes:** ADP-11
- **Alcance / esfuerzo:** FE · S

### 2.12 Reseñas y confianza

**BL-86 · Señales de confianza que faltan o desaparecen** · P2
- **Fuentes:**
  - REV-04: el perfil de una tienda nunca dice «verificada»;
  - DSC-03: el sello de verificado desaparece;
  - DSC-04: el listado no dice quién vende;
  - DSC-02: no se ve la antigüedad del vendedor;
  - REV-08.
- **Fix:** un componente `SellerBadge` (nombre, verificada, desde {mes año}, nota) en el listado, la publicación y el perfil.
- **Alcance / esfuerzo:** FE + BE · M

**BL-87 · Formulario de reseña: valor no visible y preseleccionado en 5** · P2
- **Fuentes:** REV-06
- **Fix:** sin valor inicial; texto «{n} de 5» visible; error si se envía sin nota.
- **Alcance / esfuerzo:** FE · S

**BL-88 · Elegibilidad para reseñar** · P3
- **Fuentes:** REV-09, REV-10, DSC-09 (no aparece «compra verificada»), DSC-10 («Escribir reseña» visible sin ser elegible)
- **Fix:** ocultar el CTA si no es elegible, o explicar por qué; etiqueta «Compra verificada».
- **Alcance / esfuerzo:** FE + COPY · S

### 2.13 Entorno y decisiones de producto

**BL-89 · La portada dice «0 cartas»** · P2 (entorno, por verificar)
- **Fuentes:** VEN-12, MAY-14, DSC-11, TRA-09, ADP-10, IPD-08
- **Fix:** en producción, CAS vio el catálogo completo. Hay que comprobar si el contador lee una tabla vacía en local o si es un bug del contador. Si en producción también dice 0, sube a P1 FE/BE.
- **Alcance / esfuerzo:** ENT · S

**BL-90 · Cartas antiguas fuera del catálogo** · decisión de producto
- **Fuentes:** VEN-03
- **Fix:** el catálogo local tiene 18 cartas (entorno). Queda la decisión de si se permite «publicar sin carta del catálogo» (D-03).
- **Alcance / esfuerzo:** ENT + producto

**BL-91 · Valor total de la colección** · decisión de producto
- **Fuentes:** IPD-03
- **Fix:** ver D-02.
- **Alcance / esfuerzo:** producto + BE · M

**BL-92 · Protección al comprador** · decisión de producto (P1 en la fuente)
- **Fuentes:** DSC-01
- **Fix:** ver D-01.
- **Alcance / esfuerzo:** producto + COPY

**BL-93 · Cola de reportes y moderación** · decisión de producto (P1 en la fuente)
- **Fuentes:** ADP-02
- **Fix:** ver D-07.
- **Alcance / esfuerzo:** producto + BE · L


---

## 3. Verificaciones puntuales en el código

Hechas leyendo el código, sin ejecutar ni modificar nada.

**V-1 · TEC-01 (perfil de vendedor): se confirma; es un problema de descubribilidad.**
- `tezg-frontend/src/app/routes.tsx:116` define `vender/perfil` → `SellerProfileStepPage`.
- `pages/AccountPage.tsx` solo enlaza ahí desde la rama sin tipo de vendedor («Vender como persona»).
- La rama `sellerKind === 'individual'` ofrece solo «Nueva publicación» y «Mis publicaciones».
- `SELL_TABS` no incluye el perfil.
- «Completar perfil» solo aparece en los Banner de rechazo `IndividualSellerProfileIncomplete`.
- Además, `SellerProfileStepPage` inicializa el teléfono con `'+573'` y la ciudad con `'Bogotá'`: no precarga el perfil guardado.

→ BL-53 (FE, S).

**V-2 · AUTH-02 y VEN (restablecer contraseña): se confirma.**
- En `backend/src/server/auth.ts:61`, `emailAndPassword` no tiene `sendResetPassword`. Sin él, Better Auth no habilita `requestPasswordReset` ni `resetPassword`.
- Los adaptadores de correo (`brevo-email.ts`, `resend-email.ts`, el dev mail de `app/_server/dev-adapters.ts`) solo implementan `sendVerificationEmail`.
- El frontend no tiene ruta para ello.

→ BL-32 (BE+FE, M).

**V-3 · MAY-01 y VEN-06 (sin sesión tras verificar): se confirma.**
- En `auth.ts:62`, `emailVerification` solo define `sendOnSignUp` y `sendVerificationEmail`: no hay `autoSignInAfterVerification`.
- Además, `emailAndPassword.autoSignIn:false`.
- `VerifyEmailPage.tsx` invalida `SESSION_KEY` cuando la verificación sale bien, pero no hay sesión que recuperar.
- El Banner de éxito solo ofrece «Explorar el catálogo», sin «Iniciar sesión».

→ BL-33 (BE `autoSignInAfterVerification: true` + CTA en el FE, S).

**V-4 · `<form>` anidados: hay exactamente 2 y afectan a 3 flujos.**
- **CardPicker** (`features/selling/SellingPages.tsx:71–94`, `<form role="search">` en la l. 77) va dentro de SingleForm (`<form>` l. 115) y de BundleForm (l. 151).
- **TermsEditor** (`features/trading/TermsEditor.tsx:56`) va dentro de `TradingPages.tsx:61` («Tu oferta») **y** de la l. 180 («Tu contraoferta»). La contraoferta también está rota, cosa que ningún informe señaló.
- `ScanPage.tsx:236` usa CardPicker dentro de `Pocket`, que no está en ningún `<form>` (ScanPage no tiene `<form>`): está bien.
- Los demás `<form>` son hermanos, no anidados: AddEntryPage, CollectionsPage, SellingPages 229/238, Admin, Nearby, Messaging, Purchase, Review, Application, ShopPages, SignIn y SignUp.

→ BL-52 y BL-61.

**V-5 · ADP-01 (documento «Not found»): es artefacto del entorno.**
- `ver.v2.ts:270` firma con `storage.sign('ver-documents', …)`.
- En local, el adaptador `app/_server/dev-adapters.ts:69` devuelve `/api/dev/storage/object?...`, que Vite pasa al backend mediante su proxy de `/api`.
- La ruta `app/api/dev/storage/[op]/route.ts` responde `notFound()` (`'Not found'`, 404) cuando el archivo no existe en `.dev-storage/`.
- La solicitud de demo (`test-support/demo/demo-seed.ts`) inserta claves de documento sin escribir los bytes.
- En producción firma `s3-storage.ts`.

→ BL-84 (P3). Residual: un texto amable si el documento no carga.

---

## 4. Plan de lotes

### Lote 1: desbloquear tareas y arreglar lo que cruza pantallas (frontend)

| Ítem | Qué |
|---|---|
| BL-52 | CardPicker anidado → `<div role="search">` (P0) |
| BL-61 | TermsEditor anidado en la oferta y la contraoferta (P0) |
| BL-53 | Enlace «Editar perfil de vendedor» y precarga del perfil (P0) |
| BL-26 | Publicar sin carta y oferta vacía: error visible en lugar de silencio |
| BL-01 | Header de una fila con cajón por debajo de 1024 px |
| BL-02 | Footer y controles del header ≥ 44 px |
| BL-03 | Apariencia sin recorte |
| BL-04 | Header estático con poca altura; `scroll-padding-top` |
| BL-05 | `viewport-fit=cover, interactive-widget=resizes-content` y safe areas |
| BL-23 | Banner con `min-width:0; overflow-wrap:anywhere` |
| BL-24 | UploadDropzone: `overflow-wrap`, reintento, botón traducido |

**Pruebas e2e del lote 1:**
- **Proyectos de Playwright** en `tezg-frontend/playwright.config.ts`, que hoy solo tiene `chromium` de escritorio:
  - `mobile`: `{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }`;
  - `ipad-portrait`: `{ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }`;
  - `ipad-landscape`: `{ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true }`.

  Correr `e2e/screens.spec.ts` en los cuatro proyectos.
- **Aserción de no desborde horizontal** en `check()` de `screens.spec.ts`. Hoy compara `scrollWidth - clientWidth`, y eso da el falso negativo del kit cuando hay `overflow-x: clip` o el elemento se sale dentro de un contenedor. Hay que medirlo contra el ancho del dispositivo:
  ```ts
  const worst = await page.evaluate(() => Math.max(document.documentElement.scrollWidth,
    ...[...document.querySelectorAll('body *')].map((e) => e.getBoundingClientRect().right)) - window.innerWidth);
  expect(worst, `${path} horizontal overflow vs device width (px)`).toBeLessThanOrEqual(1);
  ```
- **Header:** en `mobile` e `ipad-*`, `header` mide ≤ 64 px de alto. El botón «Menú» abre un `dialog` con los enlaces de navegación y Escape lo cierra.
- **Targets:** en el footer y el header, cada `a, button` tiene `boundingBox().height ≥ 44` (y ≥ 24 en línea, regla 2.5.8).
- **Journeys** (`journeys.spec.ts`), en `mobile`:
  - publicar una carta individual y un lote hasta ver la publicación creada (BL-52);
  - enviar una oferta y una contraoferta (BL-61);
  - desde /cuenta, como vendedor individual, abrir «Editar perfil» y ver el teléfono guardado (BL-53);
  - Publicar sin carta muestra ErrorSummary (BL-26).
- **Desborde con datos largos:** registro con un correo de 80 caracteres (Banner) y subida de un archivo con un nombre de 120 caracteres (dropzone); la aserción de no desborde pasa en `mobile`.

### Lote 2: primitivas y patrones (frontend)

| Ítems | Qué |
|---|---|
| BL-09, BL-10, BL-18, BL-14, BL-15 | Objetivos ≥ 44 px y atributos de los campos |
| BL-19, BL-20 | DataTable apilada y rails/TabNav con scroll horizontal |
| BL-21, BL-22 | `useAction` + ErrorSummary + foco tras la acción |
| BL-12, BL-13, BL-16 | Adaptadores fx, BellToggle con foco y corchetes CRT |
| BL-27, BL-25, BL-29, BL-30, BL-31, BL-17 | Disclosure con Escape, ConfirmDialog, `.narrow`, hero, Pager, contraseña |
| BL-11 (parte FE) | Contraste de crtNight |

**Pruebas e2e del lote 2:**
- `screens.spec.ts`: barrido de targets dentro de `main`, con todos los `a, button, input[type=checkbox], [role=tab]` ≥ 44 px en `mobile` (allowlist explícita para los enlaces en línea).
- axe con `scrollable-region-focusable`, que ya se pasa (ADM-07), en los cuatro looks.
- En `foundation.spec.ts` (o vitest de componentes):
  - un 400 con `issues` pinta ErrorSummary con un enlace que enfoca el campo (BL-21);
  - después de cada mutación, `document.activeElement !== body` (BL-22);
  - FxCountUp con −1200 renderiza «−$1.200» (BL-12);
  - dos ConfirmDialog no comparten id (BL-25);
  - Escape cierra Apariencia y «•••» (BL-27);
  - BellToggle con `:focus-visible` tiene un outline distinto de `none` (BL-13).
- En `ipad-landscape` y `mobile`, la página de las tablas de admin y tienda pasa la aserción de no desborde con un `<code>` largo (BL-19).

### Lote 3: áreas (frontend)

| Área | Ítems |
|---|---|
| Auth | BL-34, BL-36 |
| Catálogo y Cerca | BL-37, BL-39, BL-40, BL-43, BL-44 |
| Colecciones | BL-45, BL-46, BL-48, BL-49, BL-50, BL-51 |
| Publicar | BL-56, BL-60 |
| Intercambios | BL-62, BL-63, BL-65, BL-68, BL-67 |
| Pedidos y mensajes | BL-70, BL-71, BL-73, BL-72 (FE), BL-74 |
| Tienda | BL-75, BL-78, BL-79 |
| Admin | BL-81, BL-82 (FE), BL-85, BL-84 (residual) |
| Reseñas | BL-87, BL-88 |
| Copy transversal | BL-28, BL-08, BL-07, BL-06 |

**Pruebas e2e del lote 3:**
- **Journeys en `mobile`:**
  - hilo de mensajes con el teclado simulado (`page.setViewportSize({width:390,height:500})`): el hilo visible mide ≥ 240 px y el Banner de rechazo es visible (BL-70, BL-71);
  - el listado de intercambios tiene nombres de enlace únicos y el texto «Te toca» (BL-62);
  - Comisiones con la fecha vacía no produce `pageerror` (BL-81).
- **En `ipad-landscape`:** la carpeta tiene cartas ≥ 120 px de ancho (BL-45).
- **En `ipad-portrait`:** la ficha de carta tiene dos columnas (BL-39).
- **Gráficos:** el tooltip queda dentro del `getBoundingClientRect()` del contenedor (BL-37); con la UI en inglés, la escala de 1 año contiene el nombre del mes.
- **Copy:** no aparecen «Tú ofreció», «a. m..» ni «1 elementos» (búsqueda de texto en las páginas recorridas).

### Lote B: backend y contrato (independiente; se puede paralelizar con los lotes 2–3)

| Ítem | Qué |
|---|---|
| BL-53 (parte BE) | Procedimiento para leer y editar el perfil de vendedor individual (hoy `claimSellerTrack` lo escribe una sola vez y nada devuelve el celular ni la ciudad); luego el FE precarga y edita. El lote 1 solo cubrió el FE: estado del perfil completo en lugar del formulario (decision log #73) |
| BL-33 | `autoSignInAfterVerification: true` (+ CTA del FE) |
| BL-32 | `sendResetPassword`, plantilla de correo, rutas del FE |
| BL-64 | `trd.v2` expone el estado `completed`; rechaza la oferta vacía |
| BL-47 | Tendencia de valoración sobre entradas comparables |
| BL-54 | Motivo de ocultación en el DTO del dueño |
| BL-57 | DTO de publicación y lote con condición, descripción, ciudad, fotos y cartas |
| BL-58 | Una publicación pausada no cuenta como activa ni como la más barata |
| BL-38 | Precio de referencia en el DTO del listado |
| BL-41 | Sinónimos y normalización de la búsqueda; las cartas sin imagen al final |
| BL-80, BL-83 | Auditoría con actor y motivo; etiquetas humanas; paginación |
| BL-76 | Dígito de verificación del NIT; dos documentos |
| BL-21 (parte BE) | Mensajes de validación pluralizados y en español llano |
| BL-55, BL-59 | Ciudades; normalización del teléfono |
| BL-86, BL-66 | Antigüedad del vendedor y verificada en el DTO; marca `openToTrade` filtrable |

**Pruebas del lote B:** vitest de integración por procedimiento, corridos desde PowerShell:
- reset de contraseña de punta a punta con el correo dev;
- la verificación devuelve una cookie de sesión;
- `trd.v2` pasa `accepted → completed`;
- tendencia de valoración con entradas añadidas hoy = 0 %;
- el DTO del dueño incluye el motivo;
- una publicación pausada queda fuera del mínimo.

Y en el FE, un journey de «olvidé mi contraseña» en `mobile`.

### Decisiones de producto y copy (no son de ingeniería; bloquean los ítems marcados)

| Id | Decisión | Ítems |
|---|---|---|
| D-01 | **Protección al comprador:** qué promete TEZG (pago en la plataforma solo con tiendas; consejos para la entrega en persona; reclamos) y dónde se dice | BL-92, BL-72 |
| D-02 | **Valor total de la colección:** si se muestra, con qué precio (referencia o mercado) y con qué advertencia | BL-91 |
| D-03 | **Publicar cartas fuera del catálogo** (cartas antiguas o raras) | BL-90 |
| D-04 | **Look por defecto para cuentas nuevas:** ¿classicDay en lugar de crtNight, con CRT como opción? | BL-11 |
| D-05 | **Ciudades:** lista cerrada ampliada o texto libre con geocodificación | BL-55 |
| D-06 | **Antienumeración en el registro:** se recomienda mantenerla con `onExistingUserSignUp` | BL-35 |
| D-07 | **Cola de reportes y moderación:** alcance de la primera versión (reportes de publicaciones y reseñas, estados, SLA) | BL-93, BL-82 |
| D-08 | **Guía de tono:** tuteo en todo el sitio; glosario de precios sin jerga | BL-28, BL-38, BL-77 |

**Decididas el 2026-12-09** (Martín y Mateo Rubio; en cada una se eligió la opción recomendada):

- **D-01:** decir la verdad. Una página «Cómo te protegemos» y un aviso en cada publicación.
  - Con tiendas: pago por TEZG, soporte y reclamo.
  - Con particulares: TEZG no interviene, más consejos para la entrega en persona.
  - Es solo texto: no hay dinero en custodia.
- **D-02:** el total de la colección se muestra con el precio de referencia. Lleva la advertencia «Estimado con precios de referencia; no es una oferta de compra» y dice cuántas cartas no tienen precio.
- **D-03:** no se publica fuera del catálogo. Si una carta falta, el vendedor la pide con «¿No la encuentras?» y un admin la agrega.
- **D-04:** las cuentas nuevas y los visitantes ven classicDay, y CRT queda como opción en «Apariencia». Las cuentas existentes conservan su look.
- **D-05:** lista cerrada ampliada de ciudades, con las capitales de departamento y las áreas metropolitanas, unas 40. Las coordenadas van fijas en el código, sin servicios externos.
- **D-06:** la pantalla de registro no cambia. A quien ya tiene cuenta le llega un correo «Ya tienes una cuenta» (`onExistingUserSignUp`).
- **D-07:** «Reportar» con motivo en publicaciones y reseñas, y una cola en Moderación con los estados Abierto y Resuelto. Usa los motivos y la auditoría que ya existen. No promete un plazo de respuesta.
- **D-08:** tuteo en todo el sitio, también en tienda y admin, con un glosario de precios sin jerga.

### Entorno (verificar antes de planificar)

- **BL-89:** «0 cartas» en la portada, a contrastar con producción.
- **BL-84:** documentos sin bytes en el seed de demo. Opcional: escribir PDF de muestra en `.dev-storage/` desde `demo-seed.ts`.
- **Catálogo local de 18 cartas:** afecta a IPD-08 y VEN-03. Para el próximo pase, sembrar en local un subconjunto mayor del catálogo.
