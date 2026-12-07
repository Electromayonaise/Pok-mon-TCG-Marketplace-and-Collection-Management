# Prueba de usabilidad con persona: Valentina, solo teclado (Grupo B)

## 1. Quién soy y qué intenté

- **Persona:** Valentina, 31 años, desarrolladora en Bogotá. Tiene tendinitis crónica en la muñeca, así que no usa mouse ni trackpad: navega solo con el teclado (Tab, Shift+Tab, Enter, Espacio, flechas, Escape). A veces usa lector de pantalla. Vende cartas como particular y acepta intercambios.
- **Dispositivo:** `desktop` (1280×800). **Look:** el que viene por defecto (CRT / VHS, efectos completos).
- **Sitio:** local, http://localhost:4173. **Sesión:** `persona-teclado`.
- **Tarea (solo teclado):** 1) iniciar sesión; 2) revisar ofertas o intercambios pendientes y abrir uno; 3) ir a "Mis publicaciones" y abrir una; 4) editar el perfil de vendedor (presentación o ciudad) y guardarlo.
- **Regla especial:** después del `goto` inicial usé solo `key` y `typeHere`. No usé tap, type, choose ni scroll.

> **Límite de la herramienta (no es del sitio):** el navegador de prueba recarga la página en cada llamada, así que el foco vuelve al principio cada vez. Por eso cada llamada empieza con Tab desde arriba y no pude usar Alt+← para volver atrás. Los conteos de Tab de abajo son desde que carga la página.

## 2. Resultado

**¿Logré la tarea?** **En parte.** Hice las partes 1, 2 y 3 solo con teclado. La parte 4 **no**: no encontré ningún lugar para editar el perfil de vendedor. Me rendí después de revisar Cuenta, el perfil público, Nueva publicación, Cerca de ti, Mi colección y Ayuda.

**Pasos:** 28 llamadas al navegador.

**Recorrido:**
1. Abrí el inicio. El **primer Tab** muestra un enlace **"Saltar al contenido"** visible y con buen contraste (`shots/persona-teclado/step-01.png`). Muy bien.
2. **6 Tab** hasta "Ingresar" (Saltar, logo, Catálogo, Cerca de ti, Apariencia, Ingresar). Con Enter abrió la página y el foco quedó al inicio del contenido: **1 Tab** más y estaba en "Correo electrónico", con un borde blanco claro (`step-05.png`). Escribí el correo, Tab, la contraseña y Enter. Entré, y el foco fue al título "CUENTA" (`step-06.png`).
3. Con la sesión iniciada, "Actividad" está a **6 Tab**. Llegué a Pedidos (vacío) y desde ahí "Intercambios" está a **2 Tab**, o "Saltar al contenido" + 2 Tab (`step-07.png`, `step-08.png`). Vi 3 intercambios, pero la lista no dice en cuál me toca responder.
4. Abrí el primero ("Saltar" + **6 Tab**). Decía "Esperando la respuesta de la otra persona" (`step-10.png`). Desde la lista abrí el segundo (Inicio → Actividad → Intercambios → 7 Tab): ese sí decía "**Es tu turno**", con los botones Aceptar, Contraofertar y Rechazar (`step-12.png`).
5. Con Enter en "Contraofertar" se abrió el formulario, pero **el foco se perdió** ("nada enfocado", `step-13.png`). Con Tab siguió al primer campo. **10 Tab** después llegué a "Enviar contraoferta", con el foco visible (`step-15.png`), y **no lo activé**. Con Enter en "Cancelar" el formulario se cerró y el foco **se perdió otra vez** (`step-16.png`).
6. "Cuenta" está a **7 Tab**. "Mis publicaciones" está 2 Tab más abajo (`step-18.png`). Probé "Editar" con Enter: se abre la edición en la misma tarjeta, el botón cambia a "Cerrar" y el foco se queda en él (`step-19.png`). Abrí la publicación de Pikachu ("Saltar" + **4 Tab**, `step-20.png`).
7. Para el perfil: en la publicación seguí el enlace "Valentina" y llegué al perfil público. Solo deja verlo, no editarlo (`step-21.png`). En Cuenta no hay "Editar perfil" (`step-06.png`). Nueva publicación dice "Se publica en tu punto de encuentro del perfil", pero no tiene enlace (`step-22.png`). Cerca de ti, Ayuda y Mi colección tampoco tienen nada (`step-23.png`, `step-24.png`). Me rendí.
8. De paso probé el menú "Apariencia" (**9 Tab**): abre con Enter y las opciones se recorren con Tab y flechas, pero **Escape no lo cierra** (`step-25.png`, `step-26.png`).

**Conteo de Tab para llegar a lo importante (desde que carga la página):**

| Destino | Tab |
|---|---|
| Saltar al contenido | 1 |
| Ingresar (sin sesión) | 6 |
| Campo de correo (en /ingresar) | Saltar + Enter + 1 (u 8 sin saltar) |
| Actividad (con sesión) | 6 |
| Pestaña Intercambios (en Actividad) | Saltar + 2 |
| Primer intercambio de la lista | Saltar + 6 |
| Contraofertar (dentro del intercambio) | Saltar + 3 |
| Enviar contraoferta (con el formulario abierto) | +10 |
| Cuenta | 7 |
| Mis publicaciones (desde Cuenta) | +2 |
| Primera publicación (en Mis publicaciones) | Saltar + 4 |
| Apariencia | 9 |

**Resumen de accesibilidad con teclado:**
- **Saltar al contenido:** sí. Es lo primero que enfoca Tab, es visible y funciona bien.
- **Foco visible:** casi siempre. Es un borde blanco grueso en enlaces, botones, campos y selectores. En los radios de Apariencia es más tenue, pero se ve.
- **Foco al cambiar de página:** muy bien. Siempre va al h1 de la página nueva, y el lector anuncia dónde estás.
- **Trampas de foco:** no encontré ninguna.
- **Pérdidas de foco:** sí, al abrir y al cancelar la contraoferta.
- **Diálogos y menús:** "Apariencia" abre con Enter pero no cierra con Escape. El formulario de contraoferta (está en la misma página) abre con Enter y cierra con "Cancelar", no con Escape. No me apareció ningún diálogo modal.
- **Selectores nativos** ("Mostrar", "Estado", "Cantidad"): se manejan bien con flechas.

## 3. Dónde dudé

- **¿Dónde están mis "ofertas"?** Esperaba una sección "Ofertas" o un aviso de "tienes 1 intercambio esperando tu respuesta". Lo encontré dentro de Actividad → Intercambios, pero la lista no dice cuál espera mi respuesta: tuve que abrir cada uno.
- **"Intercambio · ronda 1" repetido:** con lector de pantalla, la lista de enlaces dice "Intercambio · ronda 2, Intercambio · ronda 1, Intercambio · ronda 1". No sé cuál es cuál ni con quién.
- **"Por: Mew ex"**: no supe si era la carta que me piden o la que me dan. Tampoco dice el nombre de la otra persona ("Quien ofrece").
- **Formulario de contraoferta:** "Lo que ofreces" muestra Pikachu ex y Mew ex, que son las cartas que me ofrecen *a mí*. Y "Dinero que agregas" ya trae 50000, que es el dinero de la otra persona. Me confundió quién da qué.
- **Al abrir y cancelar la contraoferta**, el lector no dijo nada y el foco no estaba en ningún lado. Sin captura no habría sabido dónde estaba.
- **Editar mi perfil:** esperaba "Editar perfil" en Cuenta o en mi perfil público. No está en ninguno de los dos.
- **Escape en Apariencia:** esperaba que cerrara el menú, como cualquier menú desplegable.

## 4. Textos confusos

| Texto actual | Dónde | Problema | Propuesta |
|---|---|---|---|
| "Intercambio · ronda 1" (enlace) | /actividad/intercambios | Igual en varios; no dice con quién ni por qué carta | "Intercambio por Magikarp con Andrés · ronda 1 · es tu turno" |
| "Por: Mew ex" | /intercambios/… | "Por" es ambiguo | "Tu carta: Mew ex" o "Te piden: Mew ex" |
| "Quien ofrece ofreció…" | /intercambios/… | No dice quién es | "Andrés te ofreció…" |
| "Tú contraofertó" | /intercambios/… | Error de concordancia | "Tú contraofertaste" o "Contraofertaste" |
| "Lo que ofreces" | formulario de contraoferta | Muestra las cartas que te dan | "Lo que te dan" / "Lo que pides" |
| "Dinero que agregas (opcional)" con 50000 | formulario de contraoferta | No queda claro quién pone el dinero | "Dinero que te pagan (opcional)" |
| "1 disponibles" | /vender/publicaciones | Concordancia | "1 disponible" / "2 disponibles" |
| "Se publica en tu punto de encuentro del perfil." | /vender/nueva | Menciona el perfil pero no lleva a él | "Se publica en tu punto de encuentro. [Cambiarlo en tu perfil]" |

## 5. Hallazgos

### TEC-01 · No hay forma de editar el perfil de vendedor
- **Pantalla:** /cuenta, /perfil/demovalentinax0000000000, /vender/nueva
- **Dispositivo / look:** desktop · CRT/VHS por defecto
- **Severidad:** **P0**
- **Pasos:** iniciar sesión → Cuenta (7 Tab) → revisar los enlaces; abrir "Ver mi perfil público"; abrir Nueva publicación; revisar Cerca de ti, Mi colección y Ayuda.
- **Esperaba / pasó:** Esperaba "Editar perfil" para cambiar la presentación, la ciudad o el punto de encuentro. No existe en ninguna de esas pantallas. El perfil público solo se puede ver. Nueva publicación menciona "tu punto de encuentro del perfil" sin enlace.
- **Captura:** `shots/persona-teclado/step-06.png`, `step-21.png`, `step-22.png`
- **Sugerencia (UX):** agregar "[ Editar mi perfil de vendedor ]" en Cuenta, en la sección "Vender", y un enlace "Editar" en el propio perfil público cuando lo ve su dueño. Enlazar también el texto de Nueva publicación.

### TEC-02 · El foco se pierde al abrir y al cancelar la contraoferta
- **Pantalla:** /intercambios/xrsp92dp1mr3n70e43zwx7xr
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P1**
- **Pasos:** abrir un intercambio con "Es tu turno" → Saltar + 3 Tab → Enter en "Contraofertar"; luego 11 Tab → Enter en "Cancelar".
- **Esperaba / pasó:** Esperaba que el foco fuera al formulario ("Tu contraoferta") al abrirlo y que volviera a "Contraofertar" al cancelar. En los dos casos el foco quedó en ningún lado. El lector de pantalla no anuncia nada, y si Valentina usa Shift+Tab no sabe dónde está.
- **Captura:** `step-13.png`, `step-16.png`
- **Sugerencia (UX):** al abrir, mover el foco al título del formulario (con `tabindex="-1"`) o al primer campo. Al cancelar o enviar, devolverlo al botón "Contraofertar" o al mensaje de estado.

### TEC-03 · La lista de intercambios no dice cuál espera tu respuesta, y todos los enlaces se llaman casi igual
- **Pantalla:** /actividad/intercambios
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P1**
- **Pasos:** Actividad → Intercambios.
- **Esperaba / pasó:** Esperaba ver "Es tu turno" en la lista y nombres de enlace distintos. Todos dicen "Abierta", y solo al entrar se sabe que en uno me toca responder. Los enlaces son "Intercambio · ronda 2" e "Intercambio · ronda 1" dos veces. En la lista de enlaces del lector no se pueden distinguir.
- **Captura:** `step-08.png`, `step-12.png`
- **Sugerencia (UX/UI):** mostrar en cada tarjeta "Es tu turno" o "Esperando a la otra persona", con su color, y ordenar primero los que esperan mi respuesta. Nombrar el enlace con la carta y la persona: "Intercambio por Magikarp con Andrés". Un contador en "Actividad" en la barra (p. ej. "Actividad (1)") ayudaría a enterarse sin entrar.

### TEC-04 · El formulario de contraoferta no se entiende con lector y confunde quién da qué
- **Pantalla:** /intercambios/xrsp92dp1mr3n70e43zwx7xr (formulario abierto)
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P2**
- **Pasos:** abrir la contraoferta y recorrerla con Tab.
- **Esperaba / pasó:** Los selectores se llaman "Estado", "Cantidad" y "Quitar" en las dos cartas, y el lector no dice de qué carta es cada uno. Además, "Lo que ofreces" muestra las cartas que me dan a mí, y "Dinero que agregas" ya trae 50000, que es el dinero de la otra persona.
- **Captura:** `step-13.png`, `step-15.png`
- **Sugerencia:** **UX:** nombres accesibles con la carta ("Estado de Pikachu ex", "Quitar Pikachu ex") y títulos según el rol ("Lo que te dan", "Dinero que te pagan"). **UI:** separar en dos columnas "Tú das" y "Recibes".

### TEC-05 · El menú "Apariencia" no se cierra con Escape
- **Pantalla:** cualquiera (cabecera), probado en /ayuda
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P2**
- **Pasos:** 9 Tab → Enter (abre) → Tab → Escape.
- **Esperaba / pasó:** Esperaba que se cerrara y que el foco volviera a "Apariencia". Sigue abierto, con el foco en "CRT / VHS".
- **Captura:** `step-25.png`, `step-26.png`
- **Sugerencia (UX):** cerrar con Escape y devolver el foco al botón "Apariencia". Cerrarlo también cuando el foco sale del panel.

### TEC-06 · Los botones "Editar" y "Desactivar" se repiten sin decir de qué publicación son
- **Pantalla:** /vender/publicaciones
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P2**
- **Pasos:** Cuenta → Mis publicaciones → recorrer con Tab.
- **Esperaba / pasó:** El lector dice "Editar, Desactivar, Editar, Desactivar…" cuatro veces. Un detalle bueno: "Editar" abre la edición en la tarjeta, cambia a "Cerrar" y mantiene el foco.
- **Captura:** `step-18.png`, `step-19.png`
- **Sugerencia (UX):** nombre accesible con la carta ("Editar Pikachu", "Desactivar Pikachu") y `aria-expanded` en Editar/Cerrar. Corregir "1 disponibles".

### TEC-07 · El detalle del intercambio no dice con quién negocias
- **Pantalla:** /intercambios/cwl46avoqjrsk9zizc266yjg
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P2**
- **Pasos:** abrir el primer intercambio.
- **Esperaba / pasó:** Esperaba el nombre de la otra persona y una forma de escribirle. Dice "Quien ofrece", "Por: Mew ex" y "Tú contraofertó", sin nombre y sin enlace para enviarle un mensaje.
- **Captura:** `step-10.png`
- **Sugerencia (UX):** "Con: Andrés (enlace a su perfil) · [ Escribirle ]", "Tu carta: Mew ex", y "Tú contraofertaste".

### TEC-08 · "Saltar al contenido" tapa el logo y "Catálogo" cuando aparece
- **Pantalla:** / (todas)
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P3**
- **Pasos:** cargar cualquier página → 1 Tab.
- **Esperaba / pasó:** El enlace funciona bien, pero cubre el logo y parte del menú mientras tiene el foco.
- **Captura:** `step-01.png`
- **Sugerencia (UI):** mostrarlo encima de la cabecera (por ejemplo, una franja arriba) para que no tape la navegación.

### TEC-09 · El título enfocado parece un campo de texto
- **Pantalla:** /cuenta, /actividad/…, /vender/publicaciones, /publicacion/…
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P3**
- **Pasos:** cambiar de página con el teclado.
- **Esperaba / pasó:** Llevar el foco al h1 está muy bien para el lector, pero el h1 recibe un rectángulo blanco a todo lo ancho que parece una caja para escribir.
- **Captura:** `step-06.png`, `step-07.png`
- **Sugerencia (UI):** en el h1 enfocado por programa usar un indicador más sutil (subrayado o barra lateral) en lugar del rectángulo de los campos.

### TEC-10 · El filtro "Mostrar" no anuncia el resultado
- **Pantalla:** /actividad/intercambios
- **Dispositivo / look:** desktop · CRT/VHS
- **Severidad:** **P3**
- **Pasos:** Saltar + 5 Tab → flecha abajo ×2 ("Las que recibiste").
- **Esperaba / pasó:** Funciona con flechas, pero la lista se veía igual y el lector no dice cuántos resultados hay, así que no sé si el filtro hizo algo.
- **Captura:** `step-09.png`
- **Sugerencia (UX):** una región "status" que diga "3 intercambios recibidos", o un texto visible con el número.

## 6. Lo que me gustó

- Hay un **"Saltar al contenido"** real y es lo primero que enfoca Tab.
- **El foco va al h1** en cada cambio de página: con lector siempre sé dónde estoy.
- El **foco es visible** casi siempre, con un borde blanco claro sobre el fondo oscuro.
- No encontré **ninguna trampa de foco**, y los formularios nativos (login, selectores) funcionan bien con teclado.
- "Editar" en Mis publicaciones mantiene el foco al abrir y cerrar.
- Los estados ("Abierta", "Es tu turno", "Activa") tienen texto además del color.

## 7. Calificación general

**6/10** para esta tarea en desktop con teclado. La base de accesibilidad es buena: saltar al contenido, foco en el h1 y foco visible. Bajan la nota que no se pueda editar el perfil y que el foco se pierda en la contraoferta.

> "Se nota que pensaron en el teclado: tiene 'saltar al contenido' y el foco nunca se esconde. Pero no encontré cómo editar mi perfil, y en los intercambios no sabes con quién estás negociando ni a quién le toca."
