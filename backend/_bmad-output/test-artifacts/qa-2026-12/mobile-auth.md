# QA responsive: área auth (ingreso, registro, verificación de correo)

- **Área:** auth (prefijo `AUTH`)
- **Fecha:** 2026-12-06
- **Entorno:** local `http://localhost:4173` (vite preview → backend `next dev` :3000, demo seed). No se tocó producción para envíos.
- **Inspector:** agente QA móvil/iPad (Grupo A)

## Pantallas cubiertas

| Ruta | Estado | Persona |
|---|---|---|
| `/ingresar` | vacío, errores de validación (envío vacío), credenciales malas, foco/Tab, teclado virtual 390x500 | sin sesión. Credenciales malas: lucia (1 intento), felipe (2), mateo (1) |
| `/ingresar`: recuperación de contraseña | buscada en código (rutas, SignInPage, backend). **No existe** | — |
| `/registrarse` | vacío, errores de validación, correo existente, **éxito con correo largo**, foco/Tab, teclado 390x500 | sin sesión. Un registro real en LOCAL: `qa.auth.registro.correo.muy.largo.1796584779164@tezg.test`. El resto de las capturas de éxito tienen `/api/auth/sign-up/email` interceptado (respuesta 200), para no gastar el límite de 5 registros/h por IP. Correo existente: el de camila (Better Auth responde con un éxito sintético, sin crear ni cambiar nada) |
| `/verificar-correo` | sin token, `?token=token-invalido-qa`, `?listo=1` | sin sesión |
| AuthFrame (marco común) | todos los viewports y looks | — |

## Matriz corrida

- **Barrido automático (`kit.check`):** 7 estados × 10 viewports (`kit.ALL_VIEWPORTS`) × 4 looks (`kit.CORE_LOOKS`) = 280 combinaciones. Ningún fallo de navegación ni error de página. JSON crudo en `scratchpad/qa-auth/sweep.json`.
- **Estados interactivos:**
  - credenciales malas: iphone12 crtNight, ipadMiniPortrait classicDay, phone360 classicNight
  - éxito del registro en 12 combinaciones viewport×look
  - correo existente: phone360
  - teclado simulado: 390x500
- **Teclado y foco:** desktop1280 classicDay e ipadMiniPortrait crtNight.
- **`kit.axe`:** las 7 pantallas/estados más el éxito, en crtNight y classicDay. **0 violaciones** WCAG 2.2 AA en `<main>`.
- **Capturas:** 45, en `shots/auth/`.

## Resumen

| Severidad | Cantidad |
|---|---|
| P0 | 0 |
| P1 | 4 |
| P2 | 6 |
| P3 | 4 |
| **Total** | **14** |

**Los 3 problemas más graves:**

1. **AUTH-01:** el banner de éxito del registro se desborda con un correo largo (bug conocido 2, **confirmado y más amplio de lo descrito**):
   - En celular, el texto se corta en el borde y la página gana scroll horizontal.
   - En iPad horizontal y en el iPad Pro vertical, el correo atraviesa el borde del banner y se mete bajo la pantalla decorativa.
   - También se desborda el párrafo "¿No llegó?…".
2. **AUTH-02:** no hay recuperación de contraseña:
   - No hay enlace "¿Olvidaste tu contraseña?", no hay ruta y el backend no configura `sendResetPassword`.
   - Quien olvida su clave no puede volver a entrar.
3. **AUTH-03:** al registrarse (con éxito o con rechazo) el foco cae en `<body>` y nada se anuncia.
   - El formulario desaparece y el lector de pantalla no dice nada. En celular el resultado puede quedar fuera de vista.

## Hallazgos

### AUTH-01: El banner de éxito del registro se desborda con un correo largo (bug conocido 2, confirmado y ampliado)

- **Área y pantalla:** auth, `/registrarse`, estado de éxito.
- **Dónde ocurre:**

  | Viewports | Looks | Qué pasa |
  |---|---|---|
  | phone360, iphone12, phone414 | todos | El correo sale del banner y de la tarjeta y se corta en el borde de la pantalla |
  | ipadMiniLandscape, ipadAirLandscape, ipadProPortrait (≥ 900 px, columna de formulario más angosta) | CRT siempre; classic en ipadAirLandscape | El correo atraviesa el borde derecho del banner y se mete bajo la pantalla decorativa |

  Medidas en celular: el banner mide `scrollWidth` 703 px contra `clientWidth` de 326 a 380 px en CRT, y 451 contra 323–377 px en classic. El *layout viewport* se ensancha a 720 px (CRT) o 471 px (classic): en un teléfono real la página se aleja con zoom o se arrastra de lado.

  **No ocurre** en ipadMiniPortrait ni ipadAirPortrait (768/820, una columna ancha), ni en classic a ≥ 1180 px (ipadProLandscape, desktop1280). CRT es peor por la fuente monoespaciada.
- **Severidad:** P1 (layout roto o ilegible).
- **Pasos:**
  1. En `/registrarse`, completa nombre, correo `qa.auth.registro.correo.muy.largo.<timestamp>@tezg.test`, una contraseña de 10 o más caracteres y el consentimiento.
  2. Pulsa "Crear cuenta".
  3. Mira el banner "Te enviamos un enlace a…" y el párrafo "¿No llegó?… El correo es …".
- **Esperado:** el correo se parte dentro del banner y del párrafo, sin scroll horizontal.
- **Observado:** el correo, una sola palabra sin cortes, se sale del banner y de la tarjeta. En celular queda cortado y hay desplazamiento horizontal. En iPad horizontal invade la pantalla decorativa.
- **Capturas:**
  - Celular:
    - `shots/auth/registro-exito-phone360-classicDay.png`
    - `shots/auth/registro-exito-iphone12-crtNight.png`
    - `shots/auth/registro-exito-iphone12-classicNight.png`
    - `shots/auth/registro-exito-phone414-crtNight.png`
  - iPad con el problema:
    - `shots/auth/registro-exito-ipadMiniLandscape-crtNight.png`
    - `shots/auth/registro-exito-ipadAirLandscape-crtNight.png`
    - `shots/auth/registro-exito-ipadAirLandscape-classicDay.png`
    - `shots/auth/registro-exito-ipadProPortrait-crtNight.png`
  - Referencia sin el problema:
    - `shots/auth/registro-exito-ipadMiniPortrait-classicNight.png`
    - `shots/auth/registro-exito-ipadAirPortrait-classicDay.png`
    - `shots/auth/registro-exito-ipadProLandscape-classicDay.png`
    - `shots/auth/registro-exito-desktop1280-classicDay.png`
- **Sugerencia de arreglo:**
  - **Componente compartido Banner**, en `src/ui/patterns/patterns.module.css`:

    ```css
    .bannerBody { min-width: 0; overflow-wrap: anywhere; }
    ```

    El hijo flex de `.banner` no tiene `min-width: 0`, así que no puede encogerse por debajo de la palabra más larga. Esto sirve para todos los banners de la app.
  - En `src/pages/auth.module.css`: `.after { overflow-wrap: anywhere; }`.
  - Opcional: en `SignUpPage.tsx`, envuelve el correo en un `<span className={styles.email}>` con `word-break: break-all`. Así se parte por cualquier carácter y no solo en el `@`.

### AUTH-02: No existe recuperación de contraseña

- **Área y pantalla:** auth, `/ingresar`. No hay ruta de recuperación.
- **Dónde ocurre:** todos los viewports y looks. Es un problema de funcionalidad, no de layout.
- **Severidad:** P1. Para la tarea "recuperar el acceso" es en la práctica un P0: no hay ningún camino.
- **Pasos:**
  1. Abre `/ingresar`.
  2. Busca un enlace del tipo "¿Olvidaste tu contraseña?".
  3. Prueba también `/recuperar-contrasena`.
- **Esperado:** un enlace bajo el campo de contraseña que lleve a pedir un correo de restablecimiento, y una pantalla para fijar la nueva clave.
- **Observado:**
  - `SignInPage.tsx` termina solo con "¿Aún no tienes cuenta? Crea una."
  - `src/app/routes.tsx` no tiene ninguna ruta de recuperación.
  - El backend (`backend/src/server/auth.ts`, bloque `emailAndPassword`) no define `sendResetPassword`.
  - Tras credenciales malas, el banner solo sugiere "Revísalos e inténtalo de nuevo".
- **Captura:** `shots/auth/ingresar-phone360-classicDay.png` y `shots/auth/ingresar-credenciales-malas-iphone12-crtNight.png` (no hay enlace de recuperación).
- **Sugerencia de arreglo:**
  - **Backend:** `emailAndPassword.sendResetPassword` en Better Auth, con plantilla de correo y el mismo throttle de la app.
  - **Frontend:**
    - rutas `/recuperar-contrasena` (pide el correo y responde con un mensaje neutro) y `/restablecer-contrasena?token=` (nueva clave con `autocomplete="new-password"`), ambas dentro de `AuthFrame`
    - en `SignInPage.tsx`, un `<Link to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>` bajo el campo de contraseña, con 44 px de alto táctil
    - en el banner de credenciales malas, una mención a esa salida

### AUTH-03: El resultado del registro no recibe el foco ni se anuncia

- **Área y pantalla:** auth, `/registrarse`. Afecta el éxito, el rechazo y el correo existente.
- **Dónde ocurre:** todos los viewports y looks. Se midió en iphone12 y phone360 classicDay.
- **Severidad:** P1 (accesibilidad; WCAG 4.1.3 Mensajes de estado y 2.4.3 Orden del foco).
- **Pasos:**
  1. Completa el registro y envía. Hay que hacerlo en LOCAL, o interceptar la respuesta.
  2. Mira `document.activeElement` y las regiones vivas.
- **Esperado:** el banner de resultado recibe el foco y se anuncia: `polite` si salió bien, `assertive` si fue rechazado. Es lo que ya hace `SignInPage` con su banner de rechazo (comprobado: allí el foco pasa al banner).
- **Observado:**
  - Después del envío, el formulario se desmonta y `activeElement` queda en `BODY`.
  - Las regiones `aria-live` están vacías.
  - En un celular con el teclado abierto, la persona no recibe ninguna confirmación audible y puede quedar mirando una zona vacía.
- **Captura:** `shots/auth/registrarse-correo-existente-phone360-classicDay.png`. El estado se ve bien, pero el foco no está ahí.
- **Sugerencia de arreglo:** en `src/pages/SignUpPage.tsx`:
  - `<Banner focusOnMount tone={result.tone}>…`, la misma prop o patrón que usa `SignInPage`.
  - `announce(result.text, result.tone === 'done' ? 'polite' : 'assertive')`.
  - `scrollIntoView({ block: 'start' })`, contando con el alto del header (ver AUTH-14).

### AUTH-04: La casilla de consentimiento mide 20x20 px

- **Área y pantalla:** auth, `/registrarse`.
- **Dónde ocurre:** todos los viewports y looks.
- **Severidad:** P1 por la regla del brief (objetivo de menos de 24 px). Está mitigado: la `<label>` completa es clicable (273x74 px en iphone12), así que en la práctica se puede pulsar.
- **Pasos:** mide `#signup-consent` en `/registrarse`.
- **Esperado:** el control mide al menos 24x24, y lo ideal es un área táctil de 44x44.
- **Observado:** el control mide 20x20 (`.checkbox{width:1.25rem;height:1.25rem}`).
- **Captura:** `shots/auth/registrarse-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** **componente compartido Checkbox**, en `src/ui/primitives/controls.module.css`: `.checkbox { width: 1.5rem; height: 1.5rem; }`. Mejor aún, conservar el visual y ampliar el área con un pseudo-elemento: `.checkbox { position: relative } .checkbox::after { content: ''; position: absolute; inset: -0.75rem; }`. El arreglo vale para todas las casillas de la app.

### AUTH-05: En CRT, el `.button-link` que se parte en dos líneas deja los corchetes sueltos

- **Área y pantalla:** auth, `/verificar-correo?listo=1` ("Explorar el catálogo"). También afecta `/verificar-correo` sin token o con token malo ("Ir a mi cuenta").
- **Dónde ocurre:** iphone12 y phone360 en looks CRT (crtNight, crtNightFx0). **No ocurre** en classic, que no tiene corchetes, ni en iPad o escritorio, donde la etiqueta cabe en una línea.
- **Severidad:** P2.
- **Pasos:** abre `/verificar-correo?listo=1` en iphone12 con crtNight.
- **Esperado:** "[ EXPLORAR EL CATÁLOGO ]" en una línea, o partido de forma equilibrada con los corchetes pegados al texto.
- **Observado:** la etiqueta se parte en dos líneas. Con `display:inline-flex`, los pseudo-elementos `[ ` y ` ]` quedan como ítems flex separados, en los bordes, y el texto queda en medio en dos renglones.
- **Captura:** `shots/auth/verificar-listo-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** **estilo compartido** en `src/theme/base.css`, en la regla `:root[data-theme='crt'] .button-link`. Dos opciones:
  - Quitar el flex en CRT: `display: inline-block; text-align: center; padding-block: 0.6rem; text-wrap: balance;`, de modo que los corchetes fluyan con el texto.
  - Envolver la etiqueta en un `<span>` y poner los corchetes en `span::before` y `span::after`, como en `.button > span:last-child`.

  El mismo problema puede aparecer en cualquier `.button-link` largo de la app.

### AUTH-06: El ErrorSummary pone el título y la lista lado a lado en celular

- **Área y pantalla:** auth, `/registrarse` y `/ingresar` con errores de validación.
- **Dónde ocurre:** phone360, iphone12 y phone414, todos los looks. En iPad el problema se nota menos porque hay más ancho, pero la estructura es la misma.
- **Severidad:** P2.
- **Pasos:**
  1. En `/registrarse`, escribe un nombre de 1 carácter, el correo `no-es-correo` y la contraseña `corta`.
  2. Pulsa "Crear cuenta".
- **Esperado:** el resumen muestra el título arriba y la lista de errores debajo, a todo el ancho.
- **Observado:** `ErrorSummary` usa el contenedor flex `.banner` y pone `<p class=bannerTitle>` y `<ul class=summaryList>` como hijos directos. En celular quedan dos columnas angostas, con el texto partido palabra por palabra.
- **Captura:** `shots/auth/registrarse-errores-phone360-classicDay.png`, `shots/auth/registrarse-errores-iphone12-crtNight.png` y `shots/auth/ingresar-errores-phone360-classicDay.png`. En esta última, "Revisa 2 campos antes de continuar:" va a la izquierda y la lista de enlaces se parte en 3 líneas a la derecha.
- **Sugerencia de arreglo:** **componente compartido ErrorSummary**, en `src/ui/patterns/ErrorSummary.tsx`. Envuelve el título y la lista en `<div className={styles.bannerBody}>`, como hace `Banner`; así también hereda el arreglo de AUTH-01. Otra opción: en `patterns.module.css`, `.summary { flex-direction: column; }`.

### AUTH-07: Con el teclado virtual (390x500), el botón principal queda tapado mientras se escribe

- **Área y pantalla:** auth, `/ingresar` y `/registrarse`.
- **Dónde ocurre:** viewport de 390x500, que simula un celular con el teclado abierto, en todos los looks. El header sticky de dos filas ocupa 105 de los 500 px (21 %).
- **Severidad:** P2. El botón se alcanza haciendo scroll, así que no bloquea.
- **Pasos:**
  1. Pon el viewport en 390x500.
  2. En `/ingresar`, enfoca el correo y luego la contraseña.
  3. En `/registrarse`, enfoca cualquier campo.
- **Esperado:** con el campo enfocado, el botón principal está visible o queda a un gesto mínimo. Además, "Siguiente" en el teclado lleva al próximo campo y "Ir" envía.
- **Observado:**
  - En `/ingresar`, el botón "Ingresar" queda en y = 489–533 y se ve cortado en el borde inferior, con la contraseña enfocada.
  - En `/registrarse`, el botón no se ve con ningún campo enfocado.
  - No hay `enterkeyhint`.
- **Captura:** `shots/auth/ingresar-teclado-390x500-crtNight.png` y `shots/auth/registrarse-teclado-390x500-crtNight.png`.
- **Sugerencia de arreglo:**
  - En `src/app/layouts/layouts.module.css`: `@media (max-width: 767px) and (max-height: 600px) { .header { position: static; } }`. Con el teclado abierto, el header deja de robar alto. Esto es del shell y beneficia a todos los formularios.
  - En `TextField`, aceptar y pasar `enterKeyHint`: `next` en los campos intermedios, `go` en la contraseña de ingreso y `done` en la de registro.

### AUTH-08: En el registro con un correo existente, la pantalla dice "Te enviamos un enlace a…" y no se envía nada

- **Área y pantalla:** auth, `/registrarse`.
- **Dónde ocurre:** todos los viewports y looks. Es un problema de producto y copy.
- **Severidad:** P2.
- **Pasos:** regístrate con el correo de una cuenta demo existente, por ejemplo el de camila.
- **Esperado:** un mensaje neutro que no prometa un correo que no llegará. Si se mantiene la protección contra enumeración de cuentas, al menos enviar un correo del tipo "ya tienes cuenta".
- **Observado:**
  - Better Auth (`autoSignIn: false`) responde 200 con un éxito sintético. La UI muestra "Te enviamos un enlace a camila.demo@…" aunque no se envía ningún correo, porque el backend no define `onExistingUserSignUp`.
  - La rama `exists` de `SignUpPage.tsx` nunca se alcanza: es código muerto.
- **Captura:** `shots/auth/registrarse-correo-existente-phone360-classicDay.png`.
- **Sugerencia de arreglo:**
  - Backend: en `backend/src/server/auth.ts`, añadir `emailAndPassword.onExistingUserSignUp` que envíe "Ya tienes una cuenta con este correo; ingresa o recupera tu contraseña" (enlaza con AUTH-02).
  - Frontend: el copy pasa a "Si {email} no tenía cuenta, te enviamos un enlace para confirmarlo…". Eliminar la rama `exists` o documentarla.

### AUTH-09: En iPad vertical (768–899 px), el formulario se estira a todo el ancho y deja un gran vacío

- **Área y pantalla:** auth, AuthFrame (`/ingresar`, `/registrarse`).
- **Dónde ocurre:** ipadMiniPortrait (768) e ipadAirPortrait (820), todos los looks. Por debajo de 900 px, la pantalla decorativa se oculta y el formulario ocupa 736–788 px. **No ocurre** a ≥ 900 px (dos columnas) ni en celular.
- **Severidad:** P2.
- **Pasos:** abre `/ingresar` en ipadMiniPortrait.
- **Esperado:** la tarjeta del formulario tiene un ancho de lectura (unos 34 rem), centrada.
- **Observado:** los campos miden unos 700 px de ancho, con un gran espacio vacío debajo. La página se ve desproporcionada.
- **Captura:** `shots/auth/ingresar-ipadMiniPortrait-classicNight.png` y `shots/auth/registrarse-ipadMiniPortrait-classicNight.png`.
- **Sugerencia de arreglo:** en `src/pages/auth.module.css`:

  ```css
  @media (max-width: 899.98px) { .formSide { max-width: 34rem; margin-inline: auto; } }
  ```

  O bien `.frame { margin-inline: auto; }` con `justify-items: center`.

### AUTH-10: No hay botón para mostrar u ocultar la contraseña

- **Área y pantalla:** auth, `/ingresar` y `/registrarse`.
- **Dónde ocurre:** todos los viewports y looks. Pesa más en celular, porque el registro exige 10 caracteres como mínimo.
- **Severidad:** P2.
- **Pasos:** escribe la contraseña en `/registrarse` desde un celular.
- **Esperado:** un botón "Mostrar" / "Ocultar" (`aria-pressed`, 44x44) dentro del campo.
- **Observado:** solo hay un campo `type=password`, sin forma de revisar lo escrito.
- **Captura:** `shots/auth/registrarse-iphone12-crtNight.png`.
- **Sugerencia de arreglo:** **componente compartido**: crear un `PasswordField` en `src/ui/primitives/`, sobre `TextField`, con un botón que alterne `type`, y usarlo en el ingreso, el registro y el futuro restablecimiento.

### AUTH-11: El header muestra "Ingresar" y "Crear cuenta" en las propias pantallas de auth

- **Área y pantalla:** auth, `/ingresar` y `/registrarse`, en el header del shell.
- **Dónde ocurre:** todos los viewports. En celular agrava el header de dos filas (bug conocido 4, visible en todas las capturas de celular).
- **Severidad:** P3.
- **Esperado:** en `/registrarse`, el CTA primario "Crear cuenta" del header se oculta o se marca `aria-current="page"`; lo mismo para "Ingresar" en `/ingresar`.
- **Observado:** el header repite la acción de la página. En `/registrarse` hay dos botones "Crear cuenta" visibles, y el del header tiene más peso visual.
- **Captura:** `shots/auth/registrarse-phone360-classicDay.png` y `shots/auth/ingresar-teclado-390x500-crtNight.png`.
- **Sugerencia de arreglo:** en el header del shell (`src/app/layouts/`), usar `NavLink` con `aria-current` y ocultar el CTA cuya ruta coincide con la actual.

### AUTH-12: `/verificar-correo` sin token dice "Este enlace ya no sirve", y el CTA lleva a una ruta protegida

- **Área y pantalla:** auth, `/verificar-correo`, sin token y con `?token=token-invalido-qa`.
- **Dónde ocurre:** todos los viewports y looks.
- **Severidad:** P3.
- **Pasos:** abre `/verificar-correo` sin parámetros.
- **Esperado:**
  - Sin token, un texto propio, por ejemplo "Abre el enlace que te enviamos por correo".
  - Para quien no tiene sesión, el CTA va a `/ingresar`.
- **Observado:** el texto es el mismo que con un token vencido ("venció o ya se usó"). El botón "Ir a mi cuenta" va a `/cuenta`, que redirige al ingreso si no hay sesión. El layout está bien.
- **Captura:** `shots/auth/verificar-token-malo-iphone12-crtNight.png` y `shots/auth/verificar-token-malo-phone360-classicDay.png`.
- **Sugerencia de arreglo:** en `src/pages/VerifyEmailPage.tsx`, distinguir `!token` de un token rechazado y, si no hay sesión, apuntar el CTA a `/ingresar?volver=/cuenta`.

### AUTH-13: Faltan pistas del teclado móvil en nombre y correo

- **Área y pantalla:** auth, `/registrarse` y `/ingresar`.
- **Dónde ocurre:** celular e iPad (teclados virtuales).
- **Severidad:** P3.
- **Observado:**
  - Nombre: `autocomplete="name"` es correcto, pero falta `autocapitalize="words"`.
  - Correo del registro: tiene `type=email` y no tiene `inputMode`. Basta con `type=email`.
  - Falta `spellcheck={false}` en los correos.
  - Falta `enterkeyhint` (ver AUTH-07).
  - Lo que está bien: email `autocomplete="email"`, contraseña `current-password` en el ingreso y `new-password` en el registro, todos los inputs a 16 px (sin zoom en iOS) y 44 px de alto.
- **Sugerencia de arreglo:** en `SignUpPage.tsx`, poner `autoCapitalize="words"` en el nombre y `spellCheck={false} autoCapitalize="off"` en los correos de las dos páginas.

### AUTH-14: `scroll-padding-top` (80 px) es menor que el header de celular (105 px)

- **Área y pantalla:** shell, pero afecta los formularios de auth.
- **Dónde ocurre:** celular, donde el header sticky mide 105 px; en iPad mide 61 px y está bien cubierto.
- **Severidad:** P3 (preventivo). En las pruebas de Shift+Tab a 390x500, ningún campo de auth quedó tapado: el navegador desplazó lo suficiente.
- **Riesgo:** con `scrollIntoView` o anclas (`#id`, enlaces del ErrorSummary), hasta 25 px del elemento pueden quedar bajo el header (WCAG 2.4.11).
- **Sugerencia de arreglo:** en `src/theme/base.css`, línea 62, `html { scroll-padding-top: calc(var(--header-h, 6.5rem) + 1rem); }`, con `--header-h` según el breakpoint de `layouts.module.css`.

## Lo que se verificó y está bien

- **`autocomplete`:** correcto en correo, contraseña y nombre.
- **Inputs:** todos a 16 px (sin zoom en iOS) y con 44 px de alto (`--target-min`).
- **axe:** 0 violaciones en todas las pantallas y estados, en crtNight y classicDay.
- **Tab:** recorre en orden lógico. El foco se ve (contorno sólido de 2 px) en desktop1280 classicDay y en ipadMiniPortrait crtNight. No hay trampas de foco. Capturas `shots/auth/ingresar-foco-*.png` y `shots/auth/registrarse-foco-*.png`.
- **Credenciales malas:** el servidor responde 401 `INVALID_EMAIL_OR_PASSWORD`. Aparece el banner "El correo o la contraseña no coinciden…", el banner recibe el foco, el correo se conserva y la contraseña se mantiene. Capturas `shots/auth/ingresar-credenciales-malas-*.png`.
  - Un primer intento con felipe en ipadMiniPortrait mostró el banner de error del servidor ("No pudimos iniciar tu sesión en este momento…"). Fue transitorio: el backend compila rutas en caliente. El reintento dio el 401 esperado. Captura: `shots/auth/ingresar-credenciales-malas-ipadMiniPortrait-classicDay.png`.
- **Errores de validación:** React Hook Form lleva el foco al primer campo inválido, y ese campo queda visible bajo el resumen.
- **`/verificar-correo`:** con token malo y con `?listo=1`, el layout está bien en todos los viewports, salvo el botón CRT (AUTH-05).
- **Cuentas usadas:**
  - Credenciales malas: lucia 1, felipe 2, mateo 1 (por debajo del throttle de 10 por cuenta).
  - Un registro real en LOCAL.
  - No se modificó ningún dato de las personas demo.

## Notas para la consolidación

**Componentes compartidos:**

1. **`Banner` (`src/ui/patterns/patterns.module.css`):**
   - A `.bannerBody` le faltan `min-width: 0` y `overflow-wrap: anywhere` (AUTH-01). Cualquier banner con una URL, un correo o un id largo se desbordará igual en otras áreas.
2. **`ErrorSummary` (`src/ui/patterns/ErrorSummary.tsx`):**
   - Los hijos directos del flex `.banner` quedan en columnas angostas en celular (AUTH-06). Se verá en todos los formularios con validación.
3. **`Checkbox` (`src/ui/primitives/controls.module.css`):**
   - Mide 20x20, por debajo de 24 (AUTH-04).
   - Los radios del panel Apariencia miden 18x18.
4. **`.button-link` en CRT (`src/theme/base.css`):**
   - Los corchetes `[ ]` quedan sueltos cuando la etiqueta se parte en dos líneas (AUTH-05). Revisar en todas las áreas con CTAs largos en celular.
5. **Falta un `PasswordField` con mostrar/ocultar (AUTH-10).**

**Shell:**

6. **Header sticky de dos filas en celular** (bug conocido 4, confirmado en todas las capturas de celular de auth):
   - Mide 105 px y le roba el 21 % del alto a la pantalla con teclado (AUTH-07).
   - Duplica los CTAs de auth (AUTH-11).
   - Supera a `scroll-padding-top: 5rem` (AUTH-14).
7. **Panel Apariencia fuera del viewport en celular** (bug conocido 1): confirmado por el barrido en las pantallas de auth, con `left` entre −76 y −2 px en phone360, iphone12 y phone414.
8. **Footer:** los enlaces "Ayuda · Estado del servicio · Aviso de privacidad" miden 15–17 px de alto (por debajo de 24, P1 por la regla del brief) en todos los viewports. El *skip link* mide 41 px de alto (P2). Probablemente lo reporte cada inspector: conviene consolidarlo una sola vez en `layouts.module.css` (`.footer a { display: inline-block; padding-block: 0.75rem; }`).

**Falsos positivos del kit:**

9. **El kit da 0 de overflow cuando sí lo hay:**
   - Con emulación móvil, cuando el contenido se desborda, Chromium ensancha el *layout viewport* (`innerWidth` pasa a 720 o 471). Por eso `horizontalOverflowPx` del kit da 0 aunque el desbordamiento exista (así pasó con AUTH-01).
   - Recomendación: comparar `scrollWidth` con el ancho del viewport configurado, no con `innerWidth`, o medir `scrollWidth > clientWidth` por elemento.
   - Otros inspectores pueden haber pasado por alto desbordamientos por esto.
10. **Etiquetas ocultas visualmente:** el kit marca como "texto recortado" la etiqueta oculta "Apariencia" (1 px) y el texto oculto "(se abre en una pestaña nueva)". Son ocultaciones intencionales (`visually-hidden`), no hallazgos.
