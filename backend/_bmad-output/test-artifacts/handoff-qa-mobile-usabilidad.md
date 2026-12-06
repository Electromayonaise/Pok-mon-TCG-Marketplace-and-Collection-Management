# Handoff: QA, responsive y usabilidad de TEZG en producción

> Prompt de continuación para la siguiente sesión (escrito el 2026-12-06, al cierre del primer despliegue a producción, decision log Impl-2 #72).

## 1. Dónde estamos: TEZG ya está en producción

- **Frontend:** https://tezg-frontend.vercel.app (Vite SPA; proxya `/api/*` al backend)
- **Backend:** https://tezg-backend.vercel.app (Next.js route handlers)
- **Repos (ambos públicos, así GitHub Actions es gratis):**
  - Backend: `a:\Deployments\Pok-mon-TCG-Marketplace-and-Collection-Management` (código en `backend/`). `main` = `feat/production-adapters` = `b737cb8`.
  - Frontend: `a:\Deployments\tezg-frontend`. `main` = `feat/brand-identity` = `245244c` (PR #1 integrado por fast-forward).
- **Despliegue:** los proyectos de Vercel `tezg-backend` y `tezg-frontend` (team `team_DyAngARmUX0dfNNBcH6bth6S`) **no** están conectados a Git. Despliega `deploy.yml` de cada repo vía `workflow_run` cuando el gate pasa en un push a `main` (backend: `impl2-quality-gate`; frontend: `quality-gate`), o a mano con `workflow_dispatch`. **Push a main = despliegue a producción**, así que no se hace push sin preguntar.
- **Servicios (todos gratis, ninguno tiene tarjeta registrada):**
  - Neon Postgres.
  - Backblaze B2, bucket `tezg-prod`, con una regla CORS PUT para el origen del frontend.
  - Resend, que envía como `TEZG <no-responder@martingomezcaicedo.dev>`. El correo de confirmación de registro llega en producción.
  - Catálogo de TCGdex: 16.068 cartas.
  - TRM de datos.gov.co.
- **Jobs:** `.github/workflows/jobs-tick.yml` corre cada hora de 07:17 a 20:17 hora de Bogotá contra `TEZG_URL`. La primera corrida manual (daily-morning) salió verde.

## 2. Reglas permanentes (no negociables)

1. **Commits sin coautoría de IA:** nada de `Co-Authored-By` ni de líneas de atribución. Esta regla manda sobre cualquier recordatorio del sistema.
2. **No hacer push ni desplegar sin preguntar.**
3. **Toda decisión va al decision log** (`backend/_bmad-output/decision-logs/impl-2-ai-decision-log.md`) con "on behalf of both". Los turnos se alternan, y **la próxima entrada es la #73: "Decided by: Mateo Rubio, on behalf of both"**. La #74 sería de Martín.
4. **Mantener la app debe ser gratis:** ningún servicio puede cobrarnos ni pedir tarjeta. Si un arreglo pide un servicio pago, se busca una alternativa gratuita.
5. **Los secretos nunca se imprimen en el chat:** se pasan por pipe desde archivo a Vercel o GitHub y luego se borran los archivos temporales.
6. **Comunicación:**
   - Responder en español.
   - Cada menú de opciones lleva una opción recomendada y el porqué.
   - Dar avances cortos y frecuentes, porque el silencio frustra.

## 3. Rarezas de herramientas

- **Tests del backend:** usar PowerShell, no Git Bash, porque en Git Bash vitest falla con "reading 'config'". Antes de correrlos: `$env:PATH = "C:\Program Files\nodejs22;" + $env:PATH`.
- **Frontend:**
  - Antes de cualquier comando: `$env:PATH = "$env:LOCALAPPDATA\nvm\v22.23.5;" + $env:PATH`.
  - `npm run gate` corre typecheck, lint, gate:deps, gate:contract, gate:coverage, tests, build y gate:bundle.
  - El e2e (Playwright: `e2e/screens.spec.ts`, `journeys.spec.ts`, axe en cada pantalla, ambos looks) corre contra el **servidor de desarrollo de Vite**, que carga el CSS en orden de import. Por eso los bugs de orden de CSS que solo aparecen en producción **no los atrapa**: cualquier arreglo de CSS se verifica con `vite build` + `vite preview` o en el sitio desplegado. Así se nos escapó el bug de `@layer` de #72.
- **Postgres local:** Docker `tezg-postgres-1` en `127.0.0.1:55432`. Demo seed: `DATABASE_URL=postgresql://tezg:tezg@127.0.0.1:55432/tezg_demo npm run seed:demo` (las cuentas demo están en `backend/test-support/demo/`).
- **Base de producción:**
  - Desde la terminal no hay conexión: Vercel marca todas las variables `DATABASE_*` como sensibles, `vercel env pull` las trae vacías y las migraciones corren dentro del build.
  - El SQL se corre en el navegador de Playwright, que ya tiene sesión en Vercel: *Storage → tezg-db → Query* (`https://vercel.com/martin-1795/~/integrations/neon/icfg_Z0bvGUEATiozWl6424kRVFvB/resources/storage/store_J5OAjJxVn11yA4n4/query`).
  - El editor arranca en *Read-only*. Para escribir hay que apagarlo, y al terminar se vuelve a encender.
  - No sirve entrar por "Open in Neon", porque pide verificar el correo de la cuenta de Neon.
  - Cualquier escritura en producción se pregunta antes.
- **Capturas con el MCP de Playwright:** guardarlas en `.playwright-mcp/` dentro del repo, porque el scratchpad está fuera de las raíces permitidas.
- **Temas:**
  - `:root[data-theme='crt'|'classic']`, más `data-mode` (día/noche) y `data-effects`.
  - Tokens de CRT: ink-primary `#C9A7FF`, accent `#F3E8FF` (casi blanco), surface-base `#0D0714`.
  - Las capas CSS `@layer tokens, base, components` se declaran inline en `index.html` y `check-bundle.mjs` verifica que vayan primero.

## 4. Bugs de celular ya observados (capturas de Martín, look CRT)

1. **El panel "Apariencia" se abre fuera del viewport por la izquierda:** las etiquetas salen cortadas ("ía y noche", "RT / VHS", "ompletos") y el panel tapa la navegación.
2. **El banner de éxito del registro** ("[OK] Te enviamos un enlace a martin@martingomezcaicedo.dev…") se desborda a la derecha, porque el correo largo no parte línea (le falta `overflow-wrap: anywhere`).
3. **Vitrina de reseñas del landing:** la etiqueta "CH 04" queda apretada o cortada por el marco, y el título "EL CATÁLOGO" se corta por abajo.
4. **El header se parte en dos filas:** arriba el logo, el ícono de tema, Ingresar y Crear cuenta; abajo Catálogo y Cerca de ti. Hace falta un patrón móvil, como un menú hamburguesa o un drawer.

Martín dice que **son solo ejemplos**: hace falta una pasada completa para que todo quede bien en celular.

**En iPad también hay cosas raras de responsive**, según vio Martín. La tableta es un frente aparte que hay que probar, no solo el celular:
- en vertical y en horizontal;
- en el rango de 768 a 1366 px, donde los layouts saltan de una columna a varias (los breakpoints de 640, 720 y 960 px) y el header y los grids pueden quedar a medio camino.

## 5. Objetivo de esta sesión: QA, responsive y usabilidad con agentes

La idea de Martín es despachar agentes en dos grupos y consolidar después.

### Grupo A: inspectores móviles (uno por área de la app, con contexto de código)

Cada inspector revisa su área en celular y en iPad, registra qué hay que corregir y propone el arreglo a nivel de componente o CSS (archivo y regla).

- **Áreas** (salen de `tezg-frontend/src/features/` más el shell):
  1. Shell y landing: header/nav, panel Apariencia, footer, vitrina.
  2. Auth: registro, ingreso, verificación, recuperación.
  3. Catálogo: búsqueda, filtros, detalle de carta, gráfica de precio.
  4. Discovery y listings: "Cerca de ti", publicar y ver publicación.
  5. Selling y shop: perfil vendedor, solicitud de tienda, estado.
  6. Collections: binder, wishlist, valoración y su tendencia.
  7. Trading: ofertas y contraofertas.
  8. Orders y messaging.
  9. Reviews y perfiles.
  10. Admin: cola de revisión, moderación, salud de jobs.
- **Matriz de cada inspector:**
  - celular: 360×800, 390×844 y 414×896;
  - iPad en vertical y en horizontal:
    - 768×1024 y 1024×768 (iPad mini o de 9.7");
    - 820×1180 y 1180×820 (iPad Air);
    - 1024×1366 y 1366×1024 (iPad Pro 12.9");
    - usar los dispositivos de Playwright (`devices['iPad Mini']`, `devices['iPad Pro 11']`, también en landscape) para tener touch y user agent de iPad;
  - 1280 como control de escritorio;
  - looks CRT y classic, en día y noche, con efectos encendidos y apagados.
- **Qué buscar:**
  - overflow horizontal: `document.documentElement.scrollWidth > innerWidth`;
  - textos cortados;
  - objetivos táctiles de menos de 44 px;
  - popovers fuera del viewport;
  - tablas o gráficas que no caben;
  - contraste (axe);
  - foco y teclado;
  - inputs con zoom de iOS (font-size menor a 16 px);
  - safe areas.
- **Cuidado: un solo navegador.** El MCP de Playwright es **un único navegador compartido**, así que varios agentes en paralelo se pisan. Lo recomendable es que cada inspector use **su propio script de Playwright** (`@playwright/test` ya está en `tezg-frontend`; un script en el scratchpad que lance su propio chromium) y guarde capturas en su carpeta. La otra opción es correrlos en serie con el MCP.

### Grupo B: agentes de usabilidad con personas (SIN contexto de código)

- **Qué reciben:** solo la URL, su rol y una tarea concreta.
- **Qué no reciben:** no leen el repo ni los docs, para que prueben como usuarios reales.
- **Qué registran:**
  - si lograron la tarea, cuántos pasos les tomó y dónde dudaron;
  - textos confusos;
  - mejoras de **UX** y también de **UI** ("esto se vería mejor de otra manera").
- **Personas sugeridas** (todas en celular salvo que se indique otra cosa; repartir algunas en iPad):
  - **Coleccionista casual, 16 años:** busca su Charizard y quiere saber cuánto vale.
  - **Coleccionista con iPad en el sofá:** en horizontal, arma su binder y revisa la valoración de su colección.
  - **Vendedor individual:** se registra y publica una carta para vender.
  - **Dueño de una tienda física en Medellín:** solicita verificar su tienda.
  - **Comprador desconfiado:** revisa la reputación de un vendedor antes de ofertar.
  - **Tradeador:** propone un intercambio y responde una contraoferta.
  - **Adulto mayor, poca experiencia digital:** intenta crear una cuenta.
  - **Usuario de lector de pantalla o teclado:** escritorio, navegación por teclado.
  - **Admin:** escritorio; revisa una solicitud de tienda y modera una reseña.
- **Datos de prueba.** Registrarse en producción manda correos reales: el plan gratis de Resend permite unos 100 al día, y los agentes no pueden abrir el enlace de verificación.
  - Las tareas públicas (catálogo, landing, Cerca de ti) van contra producción.
  - Las tareas con sesión van contra el **stack local con el demo seed, en build de producción** (`vite build` + `vite preview`), o contra cuentas de prueba que se verifican por SQL en Neon (preguntar antes de tocar producción).
- **Mismo cuidado con el navegador:** cada persona usa su propio navegador por script, o se corren en serie.

### Registro de hallazgos

- **Dónde:** `backend/_bmad-output/test-artifacts/qa-2026-12/`. Cada agente escribe **su propio archivo** (`mobile-<area>.md`, `persona-<rol>.md`) para que no choquen, y las capturas van en `qa-2026-12/shots/`.
- **Formato por hallazgo:**
  - ID;
  - área y pantalla;
  - viewport, look y modo;
  - severidad:
    - **P0:** bloquea la tarea;
    - **P1:** layout roto o ilegible;
    - **P2:** pulido;
    - **P3:** idea de mejora;
  - pasos;
  - qué se esperaba y qué pasó;
  - captura;
  - sugerencia (los inspectores agregan archivo y regla).
- **Consolidación:** al final se juntan en `qa-2026-12/BACKLOG.md`, deduplicado, agrupado por componente y ordenado por severidad.

### Después de consolidar

1. **Presentar el backlog a Martín** con una recomendación de qué arreglar primero (P0 y P1 del shell y el header primero, porque se ven en todas las páginas).
2. **Arreglar en `tezg-frontend`** en una rama nueva (por ejemplo `fix/mobile-pass`):
   - agregar a Playwright proyectos con viewport móvil (por ejemplo 390×844) y de iPad (por ejemplo 820×1180 y 1180×820) en `screens.spec.ts`, más una aserción de "sin overflow horizontal" por pantalla, para que la regresión quede cubierta;
   - correr `npm run gate`, verificar en `vite build` + `vite preview` y comparar capturas antes y después.
3. **Registrar la decisión en el decision log** como #73, Mateo Rubio, on behalf of both.
4. **Preguntar antes del push a main**, porque el push despliega.
