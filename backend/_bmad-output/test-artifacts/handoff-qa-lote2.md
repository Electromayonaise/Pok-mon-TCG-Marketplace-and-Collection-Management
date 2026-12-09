# Handoff: QA 2026-12, después del Lote 1 y del arreglo del título en iPad

Fecha: 2026-12-07. Sigue a `handoff-qa-mobile-usabilidad.md`. El backlog completo está en `qa-2026-12/BACKLOG.md` y el decision log va hasta Impl-2 #75.

## Estado

- **Lote 1** (decision log #73): está en producción desde el PR #3 de tezg-frontend. El smoke test en producción pasó: header, menú lateral y rutas.
- **Arreglo del título de la landing en iPad** (#74): el título ya no muestra el recuadro de foco que Safari le dibujaba. Además, el inicio pasa a una sola columna en las tablets verticales de hasta 1199 px.
  - El PR #4 de tezg-frontend tuvo el CI en verde (gate y e2e), y `main` se adelantó a `848ce00` y se subió el 2026-12-07.
- El repo del backend está en la rama `feat/production-adapters`, con la entrada #74 del log ya subida.

## Actualización 2026-12-08: Lote 2 hecho, falta subirlo

- **Deploy de `848ce00`:** quedó verificado. El quality-gate y el deploy salieron `success`, y en producción el título se ve bien en el iPad.
- **Lote 2** (decision log **#75**, de Mateo): está completo en tezg-frontend, en la rama `fix/qa-batch-2`, con 6 commits (uno por grupo) **sin subir**.
  - Pasaron `npm run gate` (24 archivos de vitest, 131 tests) y los 4 proyectos de Playwright (102 pasados y 1 saltado a propósito).
  - Una revisión de código encontró problemas; los arreglos ya están dentro de sus grupos.
- **Siguiente:**
  1. Con permiso: push de `fix/qa-batch-2` y abrir el PR en tezg-frontend.
  2. Con el CI en verde y con permiso: fast-forward de main, que despliega.
  3. Verificar el deploy en producción, igual que se hizo con `848ce00`.
  4. Push del backend (`feat/production-adapters`, con la #75) cuando se apruebe.
  5. Después, el Lote 3 o el Lote B.
- **Pendiente de producto:** D-04, el look por defecto para cuentas nuevas (BL-11).

## Actualización 2026-12-08 (tarde): Lote 2 en producción, Lote 3 hecho, falta subirlo

- **Lote 2** está en producción: es el PR #5 de tezg-frontend, y `main` está en `bc39538`.
- **Lote 3** (decision log **#76**, de Martín): está completo en tezg-frontend, en la rama `fix/qa-batch-3`, **sin subir**. Tiene 9 commits: uno por grupo, la caminata de textos en e2e, los arreglos de la revisión (`99773b4`) y lo que encontró la corrida completa (`345a622`).
  - El gate pasó: 24 archivos, 140 tests y un bundle de 165.6 KB de 170.
  - La corrida completa de los 4 proyectos de Playwright pasó con la base recién resembrada: 175 pasados y 6 saltados a propósito por ancho de pantalla.
  - La cabecera ahora mide su fila: por encima de 1024 px pasa al menú lateral cuando la fila completa no cabe (CRT, «Mi tienda», admin).
- **PR #18 del backend:** tiene el CI en verde, pero todo su contenido ya está en `main` y apunta a una base vieja (`feat/real-catalog-fx-adapters`). Se recomienda cerrarlo sin merge.
- **Siguiente:**
  1. Con permiso: push de `fix/qa-batch-3` y abrir el PR en tezg-frontend. Con el CI en verde, fast-forward de `main`, que despliega, y verificar en producción.
  2. Push del backend (`feat/production-adapters`, con la #75 y la #76).
  3. **Lote B** (backend y contrato, en una rama nueva): BL-53 (BE), BL-33, BL-32, BL-64 (trd.v2 más el rol del lector en la oferta), BL-47, BL-54, BL-57, BL-58, BL-38, BL-41, BL-80/83, BL-76, BL-21 (BE), BL-55/59, BL-86/66. También lo que el #76 deja pendiente.
  4. Las decisiones de producto D-01 a D-08, cada una con opciones y una recomendada.
- **Nota de pruebas:** los journeys corren en serie, así que si uno falla los siguientes no corren. Resembrar la base antes de cada corrida completa (`npm run seed:demo` con `DATABASE_URL` de `tezg_demo`).

## Siguiente: Lote 2, primitivas y patrones (frontend)

Hay unos 20 ítems; el detalle y las pruebas e2e del lote están en `BACKLOG.md` §4:

| Ítems | Qué |
|---|---|
| BL-09, BL-10, BL-18, BL-14, BL-15 | Áreas táctiles ≥ 44 px y atributos de los campos |
| BL-19, BL-20 | DataTable apilada y rails/TabNav con scroll horizontal |
| BL-21, BL-22 | `useAction` + ErrorSummary + foco tras la acción |
| BL-12, BL-13, BL-16 | Adaptadores fx, BellToggle con foco y corchetes CRT |
| BL-27, BL-25, BL-29, BL-30, BL-31, BL-17 | Disclosure con Escape, ConfirmDialog, `.narrow`, hero, Pager, contraseña |
| BL-11 (parte FE) | Contraste de crtNight |

Después vienen el Lote 3 (por áreas) y el Lote B (backend y contrato, que incluye la mitad BE de BL-53, la edición del perfil de vendedor).

## Cómo se trabaja

- **Flujo:**
  - rama desde `main` en tezg-frontend;
  - `npm run gate`;
  - `vite build`, `vite preview` en :4173 y Playwright con `FRONTEND_URL=http://localhost:4173` en los 4 proyectos (chromium, mobile, ipad-portrait, ipad-landscape);
  - PR, CI en verde, y fast-forward de main, que despliega.
  - El CI de tezg-frontend solo corre en `pull_request`, no al hacer push de una rama.
- **Entorno:**
  - Node: en PowerShell, `$env:PATH = "$env:LOCALAPPDATA\nvm\v22.23.5;" + $env:PATH`. Vitest y el gate se corren desde PowerShell, no desde Git Bash.
  - Stack local: el postgres de Docker en 127.0.0.1:55432, base `tezg_demo`.
  - El backend se levanta con `npx next dev --port 3000`, usando:
    - `DATABASE_URL`;
    - `TEZG_DEV_ADAPTERS=1`;
    - `BETTER_AUTH_URL=http://localhost:4173`.
  - Antes de una corrida completa hay que resembrar la base: con el backend detenido, `npm run seed:demo`. Si no, UJ-4 falla.
- **Reglas:**
  - Commits y PRs sin atribución de IA.
  - No hacer push ni desplegar sin preguntar.
  - Cada decisión va al decision log «on behalf of both». La próxima entrada es la **#77, de Mateo Rubio**.
  - Nada que sea de pago o que pida tarjeta.
  - Los secretos nunca se imprimen.
  - Como máximo 2 subagentes a la vez.
  - Respuestas en español, y cada menú con una opción recomendada y su porqué.

## Prompt para la próxima sesión

> Lee el handoff en A:\Deployments\Pok-mon-TCG-Marketplace-and-Collection-Management\backend\_bmad-output\test-artifacts\handoff-qa-lote2.md. Mira la actualización de la tarde del 2026-12-08: si el Lote 3 ya está en producción, verifica el deploy; si no, empieza por su PR. Luego seguimos con el Lote B y las decisiones de producto D-01 a D-08, con opciones recomendadas para cada una.
