# Prueba con persona: Julián, el tradeador (Grupo B)

## 1. Quién soy y qué intenté
- **Persona:** Julián, 22 años, estudiante universitario en Bogotá. Juega TCG competitivo los sábados en una tienda. Prefiere intercambiar a pagar porque anda corto de plata. Rápido con el celular, conoce el valor de las cartas, le gusta negociar.
- **Dispositivo:** `phone-small`. **Look:** el que trae por defecto (oscuro, estilo CRT/VHS morado). No lo cambié.
- **Sitio:** local, http://localhost:4173 (sesión `persona-tradeador`), con la cuenta julian.demo@tezg.test.
- **Tarea:** (1) proponer un intercambio nuevo en una publicación abierta a intercambios, con una o dos de mis cartas y algo de plata si hace falta; (2) revisar mis intercambios en curso y responder una contraoferta si hay alguna esperándome.

## 2. Resultado
- **Paso 1 (proponer intercambio): NO.** El buscador "Agregar carta" del formulario de oferta no funciona: al buscar, la página se recarga, el campo queda vacío y no aparece ningún resultado ni mensaje. Lo intenté 4 veces, en dos visitas, con cartas que sí tengo en mi carpeta (Mew ex, Charizard ex), y con el botón y con Enter. Me rendí. No envié ninguna oferta. Ofrecer solo plata no era una opción para Julián.
- **Paso 2 (revisar intercambios): SÍ, pero no había nada que responder.** Encontré mis 3 intercambios. El único abierto está "Esperando la respuesta de la otra persona", así que no tenía ninguna contraoferta pendiente. No cambié datos.
- **Pasos:** 21 llamadas al navegador.

### Recorrido
1. Inicio (`step-01`). Me llama la atención "0 cartas para buscar" en la sección "El catálogo, en vivo".
2. Ingresar → formulario → entro y caigo en "Cuenta" (`step-02`, `step-03`).
3. Busco dónde están los intercambios. El inicio decía "Intercambios → Ver quién está cerca", así que voy a **Cerca de ti** (`step-04`). La lista no dice qué publicaciones aceptan intercambio. Abro "Más filtros" (`step-05`): hay estado, precio y "solo las que se pueden comprar", pero ningún filtro de intercambio.
4. Abro **Pikachu** (Crown Zenith #160, $175.000, de Valentina) a ver si tengo suerte: dice "Abierta a intercambios" y tiene **[Ofrecer un intercambio]** (`step-06`). Bien.
5. Formulario de oferta (`step-07`): "Lo que ofreces", buscador "Agregar carta", plata opcional, "Tu oferta: Nada". Esperaba ver mis cartas para tocarlas, pero hay que buscarlas por nombre.
6. Busco con el campo vacío, después "Charizard", después "Mew" (con el botón y con Enter) (`step-08` a `step-11`). Cada vez la URL pasa a terminar en `?`, el campo se vacía y no aparece nada.
7. Me pregunto si será que no tengo esas cartas. Voy a **Mi colección → Colección principal** (`step-12`, `step-13`): tengo Miraidon ex, Koraidon ex ×2, Pikachu ex, Charizard ex y Mew ex. O sea que sí las tengo.
8. Quise volver atrás y el navegador quedó en blanco (`step-14`). Abro de nuevo la publicación, entro a la oferta, espero 5 s y busco "Mew ex": pasa lo mismo (`step-15`).
9. Pruebo con otra publicación (Venusaur ex de la misma vendedora): no está abierta a intercambios, no tiene el botón (`step-16`). Me rindo con el paso 1.
10. **Actividad → Intercambios** (`step-17`, `step-18`): 3 tarjetas que se llaman igual, "Intercambio · ronda 1". Toqué una y me abrió la aceptada (Koraidon ex) (`step-19`). No hay enlace para volver a la lista (`step-20`). Vuelvo por Actividad y abro la abierta (`step-21`): mi oferta por un Magikarp (Pikachu ex + Mew ex + $50.000), "Esperando la respuesta de la otra persona". No hay contraoferta para mí, así que el paso 2 termina aquí.

## 3. Dónde dudé
- **Encontrar publicaciones con intercambio:** esperaba un filtro o una etiqueta "Acepta intercambio" en la lista. No hay ninguno de los dos: toca abrir una por una. La segunda que abrí no aceptaba intercambio.
- **Elegir mis cartas:** esperaba ver mi carpeta con casillas para marcar. Encontré un buscador que, encima, no devuelve nada ni dice "sin resultados". Primero pensé que el error era mío (que no tenía la carta) y tuve que salir a revisar mi colección.
- **Valor del trato:** en el formulario no aparece el precio de la carta que pido ni el valor de las mías, así que no puedo calcular cuánta plata agregar. Julián lo calcula de cabeza, pero el sitio presume de "precios en pesos" y aquí no los usa.
- **Lista de intercambios:** las 3 tarjetas se llaman "Intercambio · ronda 1". No dicen por qué carta es, con quién, ni a quién le toca. Toqué una y me abrió la que no era.
- **Volver:** el detalle del intercambio no tiene un "← Mis intercambios"; tuve que pasar otra vez por el menú.
- **Menú de arriba:** en mi celular se ve "Catálogo · Cerca de ti · Mi col…" cortado. "Actividad" y "Cuenta" no se ven hasta que uno desliza el menú, y nada indica que se puede deslizar.

## 4. Textos confusos
| Texto | Por qué confunde | Propuesta |
|---|---|---|
| "Tú ofreció: …" (historial) | Error de concordancia | "Ofreciste: …" / "Tú ofreciste: …" |
| "Vendedor aceptó" | Frío. Ya sé cómo se llama (Mateo) | "Mateo aceptó" |
| "Intercambio · ronda 1" (título de cada tarjeta) | Todas se llaman igual | "Por Magikarp · con Valentina · le toca a ella" |
| "Ordenamos esta publicación por distancia cuando eliges una zona, luego por precio y luego por su identificador." | Está en singular, y "identificador" no le dice nada a nadie | "Más cercanas primero; si están a la misma distancia, la más barata primero." |
| "0 cartas para buscar, guardar y comprar en pesos." (inicio) | Parece que el sitio está vacío | Ocultar el número si es 0, o mostrar el total real |
| Mensaje de WhatsApp en un intercambio **aceptado**: "Te propongo un intercambio… ¿Te interesa?" | Ya está aceptado. Suena a que aún hay que proponerlo | "¡Hola Mateo! Aceptaste mi Miraidon ex por tu Koraidon ex en TEZG. ¿Dónde y cuándo nos vemos?" |
| "SP 6 DIC 2026 7:55 P. M." (inicio) | "SP" no significa nada para mí | Quitar "SP" o explicarlo |
| "[..]", "[--]", "[OK]" delante de los estados | Uno se acostumbra, pero "[..]" no comunica "esperando" | Mantener el estilo, pero con un ícono o color más claro por estado |

## 5. Hallazgos

### TRA-01 — El buscador "Agregar carta" de la oferta no devuelve nada y borra lo escrito
- **Pantalla:** `/ofertar/tkfumucz8pvrm4jfmz1w5jr5` (oferta por Pikachu)
- **Dispositivo / look:** phone-small / por defecto (oscuro CRT)
- **Severidad:** **P0**
- **Pasos:** ingresar como Julián → Cerca de ti → Pikachu → [Ofrecer un intercambio] → escribir "Mew ex" (o "Charizard", "Mew") en "Agregar carta" → [Buscar] o Enter.
- **Esperaba:** ver mis cartas que coinciden (tengo Mew ex y Charizard ex en la carpeta) para agregarlas a la oferta.
- **Pasó:** la página se recarga (la URL queda en `/ofertar/…?`), el campo se vacía, "Lo que ofreces" sigue en "Aún no agregas cartas" y no sale ningún mensaje. Pasa lo mismo esperando 5 s antes de buscar. Así no se puede ofrecer ninguna carta: solo plata.
- **Capturas:** `shots/persona-tradeador/step-09.png`, `step-11.png`, `step-15.png`; colección que prueba que sí tengo las cartas: `step-13.png`.
- **Sugerencia (UX):** arreglar la búsqueda: parece que el botón envía el formulario de afuera en vez de buscar. Mejor aún, mostrar de entrada las cartas de mi colección como lista con casillas y dejar el buscador solo como filtro. Si no hay resultados, decir "No tienes cartas que se llamen así en tu colección".

### TRA-02 — No se sabe qué publicaciones aceptan intercambio sin abrirlas
- **Pantalla:** `/cerca` (y su panel "Más filtros")
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** Cerca de ti → mirar la lista → abrir Más filtros.
- **Esperaba:** una etiqueta "Acepta intercambio" en cada tarjeta y un filtro "Solo abiertas a intercambio".
- **Pasó:** nada de eso. La única forma de saberlo es abrir cada publicación: Pikachu sí aceptaba, Venusaur ex no (`step-16`).
- **Capturas:** `step-04.png`, `step-05.png`, `step-16.png`
- **Sugerencia (UX/UI):** agregar el filtro (casilla junto a "Solo las que se pueden comprar en TEZG") y una etiqueta pequeña verde "⇄ Intercambio" en la tarjeta, al lado de la distancia.

### TRA-03 — La oferta no muestra precios para armar un trato justo
- **Pantalla:** `/ofertar/…`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** abrir el formulario de oferta.
- **Esperaba:** ver el precio de la carta que pido ($175.000) y el valor de referencia de las cartas que ofrezco, con un total tipo "Ofreces ~$X por $175.000".
- **Pasó:** solo dice "Por: Pikachu" y "Tu oferta: Nada". Para saber el precio hay que devolverse a la publicación.
- **Captura:** `step-07.png`
- **Sugerencia (UX/UI):** una cabecera con miniatura, nombre, set y precio de la carta pedida. Debajo, una barra "Tu oferta ≈ $X / Piden $175.000", con la diferencia sugerida en plata.

### TRA-04 — La lista de intercambios no dice por qué carta, con quién ni a quién le toca
- **Pantalla:** `/actividad/intercambios`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** Actividad → Intercambios.
- **Esperaba:** "Magikarp · con Valentina · esperando su respuesta" y, si me toca a mí, un aviso destacado tipo "Te toca responder".
- **Pasó:** las 3 tarjetas se titulan "Intercambio · ronda 1". Solo muestran mi última oferta y un estado. Toqué la primera y me abrió otra (`step-19`).
- **Capturas:** `step-18.png`, `step-19.png`
- **Sugerencia (UX/UI):** usar como título la carta pedida, con miniatura, y poner debajo el nombre de la otra persona. Una etiqueta de turno ("Te toca" en verde, "Le toca" en gris) arriba a la derecha. Ordenar con "Te toca" primero.

### TRA-05 — "Tú ofreció" en el historial
- **Pantalla:** `/intercambios/xrsp92dp1mr3n70e43zwx7xr` y `/intercambios/amonr89q0cjgr0uzamvdp7j8`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** abrir cualquier intercambio.
- **Esperaba:** "Ofreciste" o "Tú ofreciste".
- **Pasó:** "**Tú** ofreció: …". Además, la otra parte sale como "Vendedor" aunque en el mensaje la llaman por su nombre (Mateo).
- **Capturas:** `step-21.png`, `step-19.png`
- **Sugerencia (UI):** conjugar según quién habla y usar el nombre de la otra persona.

### TRA-06 — En un intercambio ya aceptado, el mensaje de WhatsApp vuelve a proponer el intercambio
- **Pantalla:** `/intercambios/amonr89q0cjgr0uzamvdp7j8` (Koraidon ex, aceptado)
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** Actividad → Intercambios → el aceptado → "Para encontrarse".
- **Esperaba:** un mensaje para cuadrar la entrega ("¿dónde y cuándo nos vemos?").
- **Pasó:** "¡Hola Mateo! Te propongo un intercambio por tu Koraidon ex… ¿Te interesa?". Suena a que aún no está acordado.
- **Captura:** `step-19.png`
- **Sugerencia (UX):** mensaje propio del estado aceptado, con lo pactado y una pregunta por lugar y hora. Mostrar también el punto de encuentro del vendedor, si lo tiene.

### TRA-07 — El menú principal se corta en celular pequeño
- **Pantalla:** todas, con sesión iniciada
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** ingresar y mirar la barra bajo el logo.
- **Esperaba:** ver todas las secciones, o un menú hamburguesa.
- **Pasó:** "Catálogo · Cerca de ti · Mi col…" cortado. "Actividad" y "Cuenta" (donde están los intercambios) quedan escondidos a la derecha, sin flecha ni sombra que avise que se puede deslizar.
- **Capturas:** `step-04.png`, `step-21.png` (deslizado)
- **Sugerencia (UI):** un degradado o flecha en el borde derecho, o mover el menú a una barra inferior de íconos (Catálogo, Cerca, Colección, Actividad, Cuenta).

### TRA-08 — El detalle del intercambio no tiene "volver a mis intercambios"
- **Pantalla:** `/intercambios/…`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P3
- **Pasos:** abrir un intercambio y querer ver los otros.
- **Esperaba:** un enlace "← Mis intercambios".
- **Pasó:** no hay ninguno. Toca volver a Actividad y otra vez a Intercambios (`step-20`).
- **Captura:** `step-20.png`
- **Sugerencia (UX):** un enlace de miga encima del título.

### TRA-09 — El inicio dice "0 cartas" en el catálogo
- **Pantalla:** `/`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** abrir el inicio y bajar a "El catálogo, en vivo".
- **Esperaba:** un número grande que dé confianza.
- **Pasó:** "0 cartas para buscar, guardar y comprar en pesos", aunque sí hay publicaciones y cartas.
- **Captura:** `step-01.png` (texto en el árbol de esa pantalla)
- **Sugerencia (UX):** corregir el conteo, o esconder la frase mientras no haya un número real.

### TRA-10 — "Enviar oferta" se ve activo con "Tu oferta: Nada"
- **Pantalla:** `/ofertar/…`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P3
- **Pasos:** abrir el formulario sin agregar nada.
- **Esperaba:** el botón apagado, con una pista ("Agrega una carta o una cantidad de dinero").
- **Pasó:** el botón se ve igual de activo que siempre. No lo toqué para no crear datos.
- **Captura:** `step-15.png`
- **Sugerencia (UI):** botón deshabilitado y explicación debajo mientras la oferta esté vacía.

### TRA-11 — Texto de orden confuso en "Cerca de ti"
- **Pantalla:** `/cerca`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P2
- **Pasos:** mirar el texto encima de la lista.
- **Esperaba:** una frase corta, o ninguna.
- **Pasó:** "Ordenamos esta publicación por distancia cuando eliges una zona, luego por precio y luego por su identificador." Está en singular y habla de un "identificador".
- **Captura:** `step-04.png`
- **Sugerencia (UI):** "Más cercanas primero" o quitarla.

### TRA-12 — La publicación no dice el estado de la carta (NM, LP…)
- **Pantalla:** `/publicacion/tkfumucz8pvrm4jfmz1w5jr5`
- **Dispositivo / look:** phone-small / por defecto
- **Severidad:** P3
- **Pasos:** abrir la publicación de Pikachu.
- **Esperaba:** el estado y el set en texto, porque para un tradeador el estado cambia el valor. Mis intercambios sí muestran "(NM)".
- **Pasó:** "Tipo: Carta o producto" y "Disponibles: 1"; el estado no aparece.
- **Captura:** `step-06.png`
- **Sugerencia (UI):** cambiar "Tipo: Carta o producto", que no aporta nada, por "Estado: NM" y "Set: Crown Zenith #160".

## 6. Lo que me gustó
- Iniciar sesión fue rápido y sin enredos.
- En la publicación, "Abierta a intercambios" se ve clarito (recuadro verde) y "[Ofrecer un intercambio]" está justo debajo de contactar.
- En el formulario, "La oferta vence en 7 días si nadie responde" deja claras las reglas.
- El detalle del intercambio abierto dice exactamente en qué va: "Esperando la respuesta de la otra persona · vence el 11 dic". Así es como debería verse también la lista.
- Que el intercambio aceptado traiga [Abrir WhatsApp] y [Copiar mensaje] es justo lo que uno hace en la vida real.
- "Cerca de ti", con la distancia en km, sirve mucho para cuadrar en la tienda del sábado.

## 7. Calificación general
**4/10** para esta tarea en celular pequeño. Revisar mis intercambios fue fácil, pero no pude armar una oferta con cartas, que es justo lo que yo vengo a hacer.

> "Parce, la idea está brutal para cambiar cartas cerca, pero el botón para meter tus cartas en la oferta no sirve. Por ahora toca cuadrar por WhatsApp."
