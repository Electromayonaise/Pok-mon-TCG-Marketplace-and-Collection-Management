# Prueba de usabilidad con persona: administradora (Grupo B)

## 1. Quién soy y qué intenté

- **Persona:** Natalia, 27 años, analista de operaciones. Primer día como administradora de TEZG, sin capacitación. Le dijeron: "revisa las solicitudes de tienda pendientes y modera lo que haya reportado". Es cuidadosa: no quiere aprobar algo indebido ni borrar algo por error, y quiere saber qué hace cada botón y si se puede deshacer.
- **Dispositivo:** desktop (1280 px), look por defecto (CRT oscuro).
- **Sitio:** local, http://localhost:4173. Sesión `persona-admin`, cuenta admin.demo@tezg.test.
- **Tarea:** (1) revisar una solicitud de verificación de tienda y decidir; (2) encontrar contenido reportado, en especial una reseña, y moderarlo.

## 2. Resultado

- **Parte 1 (solicitud de tienda): sí.** La rechacé con el motivo «Faltan documentos o no se pueden leer» y una nota, porque el único documento adjunto no abría.
- **Parte 2 (moderación): a medias.** No encontré ninguna lista de "reportados". Para ver reseñas tuve que buscar una palabra cualquiera ("a"). La única reseña problemática (spam de Instagram) ya estaba oculta, así que decidí dejarla así. Abrí el diálogo de «Ocultar» en una reseña normal para ver qué pedía y lo cancelé. **No ejecuté ninguna acción de moderación**, porque ocultar una reseña legítima habría sido un error.
- **Pasos:** 19 llamadas al navegador.

### Recorrido
1. Inicio y login sin problemas (`shots/persona-admin/step-01.png` a `step-03.png`). En «Cuenta», el botón destacado es «Vender como persona». El de «Ir a Administración» queda como secundario (`step-03.png`).
2. «Administración» abre directo en «Solicitudes de tiendas»: una sola, «Tienda Pokeparadise», Bogotá (`step-04.png`).
3. En el detalle veo nombre, ciudad, Instagram, «NIT 9012223339», fecha, estado y «Documento 1». Solo hay dos botones: Aprobar y Rechazar (`step-05.png`).
4. Toco «Documento 1»: no pasa nada en la pestaña. Al abrir el enlace aparece una página en blanco con «Not found» (`step-07.png`). Al volver atrás, el navegador quedó en una página vacía y tuve que reabrir la solicitud (`step-08.png`).
5. «Rechazar» abre un diálogo claro: motivo, nota opcional y la frase «La tienda verá el motivo y la nota. Sus publicaciones se retirarán hasta que la aprueben» (`step-09.png`). Elijo «Faltan documentos o no se pueden leer (puede volver en 0 días)», escribo la nota y confirmo. El estado pasa a «Rechazada» (`step-11.png`). No vi ningún mensaje visible de confirmación, ni el motivo o la nota que dejé.
6. «Moderación»: solo hay un buscador de reseñas y un formulario que pide el «Identificador de la publicación» (`step-12.png`). Buscar sin texto no hace nada (`step-13.png`). «estafa» da «Ninguna reseña coincide» (`step-14.png`). Con «a» aparecen 6 reseñas, una ya «Oculta» (spam) (`step-15.png`).
7. «Auditoría»: está la ocultación del spam («hide», «Spam»), pero **mi rechazo no aparece**. Hay más de 50 filas de «verification.getApplicationForReview», una por cada vez que abrí la solicitud (`step-16.png`).
8. «Ocultar» en una reseña abre un diálogo con la cita, la consecuencia («Dejará de contar en la calificación de inmediato; quien la escribió verá el motivo») y el motivo preseleccionado «Spam». Cancelé (`step-17.png`).
9. «Solicitudes» ahora dice «No hay solicitudes pendientes». No hay historial de las ya resueltas (`step-18.png`).
10. En el perfil público de Mateo el spam no se ve y la calificación ya no lo cuenta («4,0 de 5 · 1 reseña») (`step-19.png`).

## 3. Dónde dudé

- **El documento no abre.** Esperaba ver el RUT o el certificado de Cámara de Comercio. Encontré una pestaña en blanco con «Not found». Sin documento no puedo aprobar con tranquilidad.
- **No hay «pedir más información».** Esperaba una opción para devolver la solicitud al solicitante. Tuve que usar «Rechazar» con un motivo que permite volver «en 0 días», y me queda la duda de si la tienda lo vive como un rechazo de verdad.
- **¿«Aprobar» pide confirmación?** El botón no dice qué pasa ni si se puede revertir. Como no quería arriesgarme, no lo toqué.
- **¿Dónde están los reportes?** Me pidieron "moderar lo reportado" y en Moderación no hay ninguna cola. Tuve que adivinar palabras en un buscador.
- **¿Quién escribió la reseña?** La columna «Sobre» dice solo «Ver perfil» y no muestra nombre ni autor.
- **¿Quedó registro de mi rechazo?** En la solicitud no se ve el motivo ni la nota, en Auditoría no aparece y en Solicitudes desaparece de la lista.
- **¿Se puede deshacer?** Ningún diálogo lo dice. Para las reseñas lo deduje porque existe «Mostrar». Para el rechazo no hay forma de saberlo.

## 4. Textos confusos

| Texto | Problema | Propuesta |
|---|---|---|
| «Documento 1» | No dice qué documento es | «RUT (PDF)», «Cámara de Comercio (imagen)» |
| «(puede volver en 0 días)» | Suena raro y no deja claro si es rechazo o corrección | «(puede corregir y reenviar de inmediato)» |
| «vuelva a abrir la solicitud…» | Usa usted; el resto del sitio usa tú | «vuelve a abrir la solicitud…» |
| «Esta consulta quedó registrada.» | Suena a advertencia, sin explicar para qué | «Por seguridad, guardamos quién abre estos documentos.» |
| Auditoría: «hide», «Counterfeit» | En inglés | «Ocultada», «Falsificación» |
| «verification.getApplicationForReview», «type, number, documentKeys» | Nombres técnicos internos | «Abrió la solicitud de Tienda Pokeparadise (vio NIT y documentos)» |
| «Sobre: Ver perfil» | No dice de quién | «Sobre: Mateo (vendedor)» y una columna «Autor» |
| «Identificador de la publicación — El final de la dirección /publicacion/…» | Una administradora nueva no sabe de dónde sacarlo | Un buscador por carta o vendedor, o un botón «Moderar» en cada publicación |

## 5. Hallazgos

### ADP-01: el documento de la solicitud no abre («Not found»)
- **Pantalla:** /admin/solicitudes/hle67v5lvbr3f1u0e0c6lkfo → enlace «Documento 1»
- **Dispositivo / look:** desktop / CRT oscuro por defecto
- **Severidad:** P1
- **Pasos:** Administración → Solicitudes → Tienda Pokeparadise → Documento 1.
- **Esperaba / pasó:** esperaba ver el documento legal. Al tocarlo la pestaña no cambia, y al abrir el enlace sale una página en blanco con «Not found». Puede ser algo del almacenamiento local, pero para la administradora significa que no hay evidencia para decidir.
- **Captura:** `shots/persona-admin/step-07.png`
- **Sugerencia (UX):** mostrar el documento en una vista previa dentro de la misma página. Si falla, mostrar un aviso en lenguaje claro («No pudimos cargar este documento; pide a la tienda que lo reenvíe») y ofrecer esa acción ahí mismo.

### ADP-02: Moderación no tiene cola de contenido reportado
- **Pantalla:** /admin/moderacion
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P1
- **Pasos:** Administración → Moderación. Buscar sin texto, luego «estafa», luego «a».
- **Esperaba / pasó:** esperaba una lista «Reportado / pendiente» con el motivo del reporte y cuántas veces se reportó. Encontré un buscador de texto libre: si está vacío no hace nada ni avisa, y para ver reseñas hay que adivinar palabras. Para publicaciones hay que pegar un identificador. Ninguna reseña dice si fue reportada.
- **Captura:** `step-12.png`, `step-13.png`, `step-15.png`
- **Sugerencia (UX):** que «Moderación» abra en una pestaña «Reportes pendientes» ordenada por antigüedad, con quién reportó, el motivo y el contexto (perfil, pedido). El buscador puede quedar como herramienta secundaria. Si la búsqueda está vacía, listar las reseñas más recientes.

### ADP-03: la decisión sobre la tienda no deja rastro visible
- **Pantalla:** /admin/solicitudes/…, /admin/solicitudes, /admin/auditoria
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P1
- **Pasos:** rechazar la solicitud → mirar el detalle, la lista y Auditoría.
- **Esperaba / pasó:** esperaba ver «Rechazada por Sebastián el 6 dic, motivo X, nota Y» y encontrar el rechazo en Auditoría. El detalle solo dice «Estado: Rechazada», sin motivo, nota, autor ni fecha. La lista queda en «No hay solicitudes pendientes», sin historial. Auditoría no tiene sección de decisiones de tiendas ni columna de quién hizo cada acción.
- **Captura:** `step-11.png`, `step-16.png`, `step-18.png`
- **Sugerencia (UX):** en el detalle, añadir un bloque «Decisión» con autor, fecha, motivo y nota. En Solicitudes, pestañas «Pendientes / Resueltas». En Auditoría, una sección «Decisiones de tiendas» y una columna «Quién» en todas las tablas.

### ADP-04: no existe «Pedir más información»
- **Pantalla:** /admin/solicitudes/…
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** abrir una solicitud con datos o documentos incompletos.
- **Esperaba / pasó:** esperaba una tercera opción para devolver la solicitud sin rechazarla. Solo hay Aprobar o Rechazar. El atajo es rechazar con «puede volver en 0 días».
- **Captura:** `step-05.png`, `step-09.png`
- **Sugerencia (UX):** agregar el botón «Pedir corrección» con nota obligatoria, que deje la solicitud en estado «Esperando a la tienda».

### ADP-05: falta contexto para decidir y no se explica qué hace «Aprobar»
- **Pantalla:** /admin/solicitudes/…
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** abrir la solicitud.
- **Esperaba / pasó:** esperaba ver quién la envió (nombre, correo, cuenta y antigüedad), qué tipo de documento es, si hubo solicitudes anteriores y una guía de qué revisar. No aparece nada de eso. Junto a «Aprobar» no hay ninguna pista de sus consecuencias (¿sello verificado?, ¿cobro de comisiones?, ¿se puede revertir?).
- **Captura:** `step-05.png`
- **Sugerencia (UX/UI):** agregar una tarjeta «Solicitante» y una lista «Qué verificar» (el NIT coincide con el documento, el Instagram existe, la ciudad corresponde). Debajo de cada botón, una línea gris con la consecuencia, por ejemplo «Aprobar: la tienda obtiene el sello y puede vender dentro de TEZG».

### ADP-06: los motivos vienen preseleccionados y se cortan
- **Pantalla:** diálogos «¿Rechazar la solicitud…?» y «¿Ocultar la reseña?»
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** tocar Rechazar u Ocultar.
- **Esperaba / pasó:** esperaba tener que elegir el motivo yo misma. Vienen preseleccionados «Los datos que ingresó no coinciden…» y «Spam», así que un clic apurado envía un motivo equivocado a la tienda o al autor. En el diálogo de tienda, el texto del motivo se corta («Los datos que ingresó no coinciden co…»).
- **Captura:** `step-09.png`, `step-17.png`
- **Sugerencia (UX/UI):** empezar con «Elige un motivo…» y desactivar el botón de confirmar hasta elegir uno. Usar botones de opción (radios) a ancho completo en lugar de un desplegable, para que se lea el texto entero.

### ADP-07: ningún diálogo dice si la acción se puede deshacer, y la confirmación no se ve
- **Pantalla:** diálogos de Rechazar y Ocultar, y el detalle después de rechazar
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** confirmar el rechazo.
- **Esperaba / pasó:** esperaba leer «Esto no se puede deshacer» o «Puedes volver a mostrarla desde aquí», y un aviso visible de éxito. Los diálogos no lo dicen. Tras rechazar, en la captura no aparece ningún aviso: solo cambia «Estado».
- **Captura:** `step-11.png`, `step-17.png`
- **Sugerencia (UX/UI):** añadir una línea sobre si se puede revertir en cada diálogo y un aviso visible (banner verde: «Rechazaste la solicitud de Tienda Pokeparadise. Le avisamos por correo.»). En reseñas, ofrecer «Deshacer» durante unos segundos.

### ADP-08: Auditoría ilegible (inglés, nombres técnicos y ruido)
- **Pantalla:** /admin/auditoria
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** abrir Auditoría.
- **Esperaba / pasó:** esperaba frases como «Sebastián ocultó una reseña por spam». Encontré «hide», «Counterfeit», «verification.getApplicationForReview» y «type, number, documentKeys». Cada vez que se abre una solicitud se agrega una fila, lo que ya suma más de 50 filas, sin filtros ni paginación, y las acciones importantes quedan perdidas.
- **Captura:** `step-16.png`
- **Sugerencia (UX/UI):** usar frases en español con columnas Quién, Qué y Sobre qué. Agregar filtros por tipo y fecha. Agrupar las lecturas repetidas («Abrió la solicitud 6 veces entre 7:34 y 8:12»).

### ADP-09: la tabla de reseñas no dice quién escribió ni sobre quién, y los botones se parten
- **Pantalla:** /admin/moderacion (resultados)
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** buscar «a».
- **Esperaba / pasó:** esperaba ver el autor y el nombre del perfil reseñado. Solo dice «Ver perfil» y no hay columna de autor. Los botones se ven en tres líneas («[», «OCULTAR», «]»), y al estar en rojo junto a cada reseña dan la sensación de peligro.
- **Captura:** `step-15.png`
- **Sugerencia (UI):** agregar las columnas «Autor» y «Sobre» con nombres. Evitar que el botón se parta en varias líneas (ancho mínimo o ícono más texto). Usar un estilo neutro para «Ocultar» y dejar el rojo solo para el botón de confirmación.

### ADP-10: la página de inicio dice «0 cartas»
- **Pantalla:** / (sección «El catálogo, en vivo»)
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P2
- **Pasos:** abrir el inicio.
- **Esperaba / pasó:** esperaba un número de cartas. Dice «0 cartas para buscar, guardar y comprar en pesos» y parece roto.
- **Captura:** `step-01.png` (árbol accesible)
- **Sugerencia (UX):** ocultar la cifra si no hay dato o mostrar «Miles de cartas».

### ADP-11: la cuenta de administradora se presenta como si fuera de vendedora
- **Pantalla:** /cuenta, /perfil/…
- **Dispositivo / look:** desktop / CRT oscuro
- **Severidad:** P3
- **Pasos:** entrar a Cuenta y abrir un perfil público.
- **Esperaba / pasó:** esperaba que el acceso a Administración fuera lo principal. El botón destacado es «Vender como persona», junto a «Registrar mi tienda». En los perfiles se le ofrece «Escribir una reseña».
- **Captura:** `step-03.png`, `step-19.png`
- **Sugerencia (UX/UI):** para administradores, poner como botón principal «Ir a Administración» con un resumen («1 solicitud pendiente, 0 reportes») y ocultar las opciones de vender y reseñar.

## 6. Lo que me gustó

- Los diálogos de Rechazar y Ocultar sí confirman, nombran lo que vas a afectar (cita la reseña, nombra la tienda) y explican la consecuencia («Dejará de contar en la calificación de inmediato»).
- La nota para la tienda o el autor, con contador de caracteres.
- Cada motivo de rechazo dice cuánto debe esperar la tienda para volver.
- Ocultar una reseña funciona de verdad: el perfil público ya no la muestra y recalcula la calificación.
- El menú lateral de Administración es claro y Solicitudes es la primera pantalla.

## 7. Calificación general

**5/10** en desktop.

> "Los botones peligrosos te preguntan antes, eso está bien. Pero el documento no abría, no hay dónde ver qué reportó la gente y después no encontré prueba de lo que hice. Para ser mi primer día me sentí a ciegas."
