# Prueba de usabilidad: Doña Gloria (persona-mayor)

## 1. Quién soy y qué intenté

- **Persona:** Doña Gloria, 68 años, pensionada en Bucaramanga. Quiere regalarle cartas de Pokémon a su nieto de 10 años. Usa el celular para WhatsApp, Facebook y videollamadas. Le cuesta leer letra pequeña, saber qué se puede tocar y entender palabras en inglés o técnicas. Se asusta si le piden datos o plata sin explicarle. Nunca ha "verificado un correo".
- **Dispositivo:** `phone`. Look: la apariencia por defecto (oscura, morada, letra tipo computador). No la cambié.
- **Sitio:** local, http://localhost:4173. Sesión `persona-mayor`.
- **Tarea:** crear una cuenta, confirmar el correo, buscar un Pikachu para el nieto, entender cuánto cuesta y cómo se compra. Llegar hasta el botón de comprar sin tocarlo.

## 2. Resultado

- **¿Logré la tarea?** **Con ayuda (probable).** Llegué al botón **[COMPRAR]**, pero Doña Gloria sola se habría rendido en uno de dos momentos: cuando el sitio le pidió "Ingresar" justo después de decirle que ya podía comprar, o cuando el primer Pikachu que eligió no tenía botón de comprar, solo "Contactar al vendedor" por WhatsApp para verse en persona. Encontré el botón de comprar en el segundo Pikachu, y casi por casualidad.
- **Pasos:** 19 llamadas con acciones (`step-01` a `step-19`). Dos de esas (pasos 4 y 5) fueron repeticiones del formulario porque mi navegador de prueba pierde lo escrito entre llamadas, así que no cuentan contra el sitio.

**Recorrido:**
1. `shots/persona-mayor/step-01.png`: la portada. Es oscura, con letras grandes tipo videojuego ("PLAY ▶", "TU COLECCIÓN POKÉMON TCG"). Veo "Crear cuenta" arriba a la derecha en un recuadro claro y lo toco.
2. `step-02.png`: el formulario tiene nombre, correo, contraseña ("Mínimo 10 caracteres") y una casilla de privacidad. La casilla es gris oscuro sobre fondo oscuro y casi no se ve.
3. `step-03.png`: escribo "gloria123" y no marco la casilla. El sitio me dice en rojo y en español claro que la contraseña debe tener al menos 10 caracteres y que debo aceptar el aviso. Se entiende bien.
4. `step-06.png`: con "gloria1957" y la casilla marcada aparece **[OK] Te enviamos un enlace… Mientras tanto ya puedes explorar y armar tu colección.** Arriba sigue diciendo "Ingresar · Crear cuenta", así que no sé si quedé adentro. Tampoco hay botón para seguir.
5. Correo: llegó "Confirma tu correo" con "Toca este enlace…". Lo abro como si lo tocara en el celular.
6. `step-07.png`: **[OK] Tu correo está confirmado. Ya puedes comprar, ofertar y escribir a vendedores.** El botón "[ EXPLORAR EL CATÁLOGO ]" se parte en dos renglones de forma rara. Arriba sigue diciendo "Ingresar".
7. `step-08.png`: el catálogo. Hay filtros con palabras raras ("Sellados", "Colección: Scarlet & Violet, 151, Surging Sparks…").
8. `step-09.png` / `step-10.png`: escribo "pikachú" con tilde y en minúscula, y salen 4 Pikachu. Bien. Pero **ninguno muestra el precio**, solo "SV3.5 · INGLÉS", "Surging Sparks", "SWSH12.5".
9. `step-11.png`: elijo el Pikachu más colorido (#160). La foto grande sale **rota**: un cuadro negro con el ícono de imagen dañada. Luego aparece "PRECIO DE REFERENCIA $178.645 COP · demo-feed".
10. `step-12.png`: más abajo aparece una tabla con "Plataforma demo-feed", "US$44,09", "4.051,82 COP/USD (TRM…)" y una gráfica. No entiendo nada de eso.
11. `step-13.png`: al final está "PUBLICACIONES", con una cajita que dice "Vendedor individual", "[..] Se acuerda con el vendedor", "Ordenamos esta publicación por distancia… luego por su identificador" y $175.000. Lo único que se puede tocar es la palabra "PIKACHU", pequeña y subrayada.
12. `step-14.png`: la publicación cuesta $175.000 y no hay botón de comprar. Solo están "[CONTACTAR AL VENDEDOR]" y "[OFRECER UN INTERCAMBIO]".
13. `step-15.png`: toco "Contactar" y me pide **Ingresar** con correo y contraseña. "¿Pero no me había dicho que ya podía comprar?" Este es el primer punto donde Doña Gloria llamaría a la hija.
14. `step-16.png`: entro escribiendo el correo con mayúscula ("Qa.mayor…") y funciona. Me devuelve a "Contactar al vendedor": un mensaje listo para WhatsApp y el consejo "Encuéntrense en un lugar público". WhatsApp me resulta familiar, pero ¿verme con una desconocida para una carta de $175.000? No lo toqué.
15. `step-17.png`: vuelvo y busco el Pikachu #025. "Precio de referencia $1.134", pero la publicación dice **$4.000**, de una "Tienda verificada", con "[OK] Se puede comprar en TEZG".
16. `step-18.png`: en la publicación están **[COMPRAR]**, $4.000, "Disponibles 12", la tienda "Cartas Andrés" y ★★★★★ 4,5. Aquí me detengo. Nada me dice qué pasa si lo toco: si me cobra ya, si me pide la tarjeta o cuándo llega la carta.
17. `step-19.png`: volví al Pikachu #160 y esta vez la foto sí cargó, aunque se ve con rayitas y destellos que la hacen borrosa.

## 3. Dónde dudé

| Momento | Qué esperaba | Qué encontré |
|---|---|---|
| Portada (`step-01`) | Un botón claro de "Comprar cartas" o "Buscar" | Letras de videojuego, "PLAY ▶", "TCG", "SP 6 DIC 2026". El texto morado de abajo casi no se lee. |
| Contraseña (`step-02`) | Que me dijeran qué es "10 caracteres" | "Mínimo 10 caracteres." No hay ojito para ver lo que escribí, y me equivoco al escribir. |
| Casilla de privacidad (`step-02`) | Verla | Un cuadrito gris oscuro en fondo oscuro. Solo lo noté por el error. |
| Después de registrarme (`step-06`) | Quedar adentro, con mi nombre arriba | Arriba sigue "Ingresar / Crear cuenta" y no hay botón para seguir. |
| Confirmar correo (`step-07`) | Que, ya confirmado, estuviera adentro | Dice "Ya puedes comprar", pero luego me pide ingresar (`step-15`). |
| Lista de Pikachu (`step-10`) | Ver cuánto cuesta cada uno | Solo códigos ("SV3.5", "SWSH12.5") y nombres en inglés. |
| Detalle de la carta (`step-11`, `step-12`) | Ver la carta y un precio | Foto rota la primera vez. Varios precios: "de referencia", "en cada plataforma", "US$", "TRM", "publicación más barata". |
| Dos precios distintos (`step-17`) | Un solo precio | "Precio de referencia $1.134", pero la tienda pide $4.000. ¿Cuál pago? |
| Publicación del vendedor individual (`step-14`) | Botón "Comprar" | Solo WhatsApp e intercambio. Nadie explica por qué este no se puede comprar y el otro sí. |
| Botón [COMPRAR] (`step-18`) | Saber qué pasa al tocarlo | Nada lo explica. Me da miedo que me cobre de una vez. |
| Menú de arriba ya adentro (`step-16`) | Ver "Mi cuenta" | "Mi colecc…" queda cortado. "Actividad" y "Cuenta" no se ven, y el ícono de cámara no tiene nombre. |

## 4. Textos confusos

| Texto actual | Por qué confunde a Doña Gloria | Propuesta |
|---|---|---|
| "PLAY ▶", "SP 6 DIC 2026 8:00 P. M." (portada) | Está en inglés y no se sabe qué es "SP" | Quitarlo o poner "Hoy, 6 de diciembre" |
| "Pokémon TCG" | No sabe qué es TCG | "cartas Pokémon" |
| "Mínimo 10 caracteres." | "Caracteres" es palabra técnica | "Usa al menos 10 letras o números (ejemplo: gloria1957)" |
| "Revisa la carpeta de spam" | Está en inglés | "Si no lo ves, busca en la carpeta de correo no deseado" |
| "[OK]", "[..]" | Parecen código de computador | Un ícono ✓ con palabras: "Listo", "Se acuerda con el vendedor" |
| "Sellados" (filtro) | No sabe qué es | "Sobres y cajas cerradas" |
| "SV3.5 · Inglés", "SWSH12.5", "Surging Sparks", "Crown Zenith", "151" | Son códigos y nombres en inglés | Mostrar primero el precio y el idioma, y dejar el código pequeño o abajo |
| "Secret Rare", "Common", "ex", "(NM)" | Están en inglés y son jerga | "Muy rara", "Común", "Casi nueva (NM)" con explicación |
| "Precio de referencia · demo-feed" | "demo-feed" no significa nada para ella | "Precio aproximado en el mercado (6 dic 2026)" |
| "Precio en cada plataforma", "US$44,09 × 4.051,82 COP/USD (TRM…)" | Son cálculos de dólares | Esconderlo bajo "¿De dónde sale este precio?" |
| "Tendencia 30 días +0,30 %" | Es lenguaje de bolsa | "Este mes subió un poquito" |
| "Ordenamos esta publicación por distancia cuando eliges una zona, luego por precio y luego por su identificador." | Es incomprensible y no le sirve | Quitarlo de cada tarjeta |
| "Tipo: Carta o producto" | No dice nada | Quitarlo o poner "Carta suelta" |
| "Vendedor individual" frente a "Tienda verificada" | No sabe qué cambia para ella | "Persona particular: se ponen de acuerdo por WhatsApp" / "Tienda verificada: compras aquí mismo" |
| "[COMPRAR]" sin más | No sabe si le cobran ya | Debajo: "Primero apartas la carta. Todavía no pagas nada; te diremos cómo pagar." |

## 5. Hallazgos

### MAY-01: Después de crear la cuenta no quedé adentro, aunque el sitio me dijo que ya podía comprar
- **Pantalla:** /registrarse → /verificar-correo?listo=1 → /ingresar?siguiente=/contactar/…
- **Dispositivo y look:** phone, apariencia oscura por defecto.
- **Severidad:** P1. Casi me hace rendirme: es el punto donde Doña Gloria llamaría a la hija.
- **Pasos:** crear la cuenta, abrir el enlace del correo, tocar "Explorar el catálogo", abrir una publicación y tocar "Contactar al vendedor".
- **Esperaba:** quedar adentro al registrarme o al confirmar, como me dicen los mensajes ("Mientras tanto ya puedes explorar y armar tu colección", "Ya puedes comprar, ofertar y escribir a vendedores").
- **Pasó:** arriba siempre dice "Ingresar / Crear cuenta", y al querer contactar me piden correo y contraseña otra vez.
- **Captura:** `step-06.png`, `step-07.png`, `step-15.png`.
- **Sugerencia (UX):** dejarla adentro al registrarse, o al menos al confirmar el correo desde el mismo celular. Si eso no es posible, el mensaje debe decir: "Listo. Ahora toca **Ingresar** con tu correo y contraseña" y llevar un botón "Ingresar". **(UI):** al estar adentro, mostrar "Hola, Gloria" arriba.

### MAY-02: Letra pequeña o tipo computador, poco contraste y efectos que hacen borroso el texto
- **Pantalla:** todas (/, /registrarse, /c/…, /publicacion/…).
- **Dispositivo y look:** phone, oscura por defecto.
- **Severidad:** P1. Para ella, mucho del texto no se puede leer.
- **Pasos:** abrir cualquier página.
- **Esperaba:** letra clara y negra sobre fondo claro, o al menos blanca y grande.
- **Pasó:** el texto secundario es morado sobre casi negro (subtítulo de la portada, "Así te verán otros coleccionistas", "demo-feed", "Crown Zenith", "Ordenamos esta publicación…"). La letra es monoespaciada y los títulos parecen pixelados, con rayitas horizontales y brillo que los vuelven borrosos. El efecto también cae sobre la foto de la carta (`step-19`).
- **Captura:** `step-01.png`, `step-12.png`, `step-13.png`, `step-19.png`.
- **Sugerencia (UI):** subir el contraste del texto secundario (morado claro o blanco), usar una letra normal (sin serifa, no monoespaciada) para párrafos y precios, y quitar las rayitas y brillos del texto y de las fotos. Sería bueno ofrecer una opción visible de "Letra grande / modo claro" con palabras, no solo el ícono ◐.

### MAY-03: La lista de cartas no muestra el precio
- **Pantalla:** /catalogo?q=pikachú
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P1. Lo primero que quiere saber una abuela es cuánto cuesta.
- **Pasos:** buscar "pikachú" y mirar los resultados.
- **Esperaba:** "Pikachu, desde $4.000" en cada tarjeta.
- **Pasó:** solo "SV3.5 · INGLÉS / Pikachu #025 / 151". Para saber el precio hay que abrir cada carta y bajar hasta el final.
- **Captura:** `step-10.png`.
- **Sugerencia (UX):** mostrar "Desde $X" o "Sin vendedores ahora" en cada resultado, y permitir ordenar por precio. **(UI):** el precio debe ser el texto más grande de la tarjeta y el código de la colección el más pequeño.

### MAY-04: En la página de la carta hay muchos precios y no se sabe cuál se paga
- **Pantalla:** /c/dckd7nlu2dam7r6fb6w0b7ii (Pikachu #025), /c/ynd1rdg6rqgo9hwp8dg0seac (Pikachu #160)
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P1.
- **Pasos:** abrir un Pikachu y bajar.
- **Esperaba:** "Esta carta cuesta $4.000 en la tienda Cartas Andrés" arriba, cerca de la foto.
- **Pasó:** arriba aparece "PRECIO DE REFERENCIA $1.134 COP · demo-feed". Luego viene una tabla de "plataformas" con US$ y TRM, una gráfica, "Tendencia +5,00 %" y "Publicación más barata $4.000". Al final está la publicación real de $4.000. El precio grande no es el que se paga.
- **Captura:** `step-11.png`, `step-12.png`, `step-17.png`.
- **Sugerencia (UX):** poner arriba "Cómprala desde $4.000" con un botón que baje a las publicaciones, y mover el precio de referencia, la tabla y la gráfica a una sección plegable: "Para coleccionistas: historial de precios". Cambiar "demo-feed" por un nombre entendible.

### MAY-05: En la tarjeta de la publicación casi nada parece tocable
- **Pantalla:** /c/… (sección Publicaciones)
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** bajar hasta "Publicaciones".
- **Esperaba:** un botón grande de "Ver" o "Comprar" en la tarjeta.
- **Pasó:** lo único tocable es la palabra "PIKACHU", pequeña y subrayada. La caja también lleva el texto "Ordenamos esta publicación por distancia… identificador", que no aporta nada.
- **Captura:** `step-13.png`, `step-17.png`.
- **Sugerencia (UI):** hacer tocable toda la tarjeta y añadir un botón visible "[ Ver y comprar ]" o "[ Ver vendedor ]". Quitar el texto sobre el orden de cada tarjeta.

### MAY-06: El vendedor individual no tiene botón de comprar y nadie explica por qué
- **Pantalla:** /publicacion/tkfumucz8pvrm4jfmz1w5jr5 y /contactar/tkfumucz8pvrm4jfmz1w5jr5
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** abrir el Pikachu #160 y tocar la publicación de "Vendedor individual".
- **Esperaba:** poder comprar como en cualquier tienda.
- **Pasó:** solo hay "Contactar al vendedor" (WhatsApp) y "Ofrecer un intercambio". El consejo es "encuéntrense en un lugar público". A una señora de 68 años verse con una desconocida le da miedo, y nada le dice que en otra publicación sí puede comprar dentro del sitio.
- **Captura:** `step-14.png`, `step-16.png`.
- **Sugerencia (UX):** en la publicación, una línea clara: "Esta persona vende por su cuenta: se ponen de acuerdo por WhatsApp. Si prefieres comprar aquí con una tienda verificada, mira estas opciones →" con enlace a las publicaciones de tiendas. El mensaje de WhatsApp está muy bien hecho: conservarlo.

### MAY-07: El botón [COMPRAR] no dice qué pasa al tocarlo
- **Pantalla:** /publicacion/yhdknqj8y5iat319udna64el
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2. Para ella sería P1 emocional: se asusta si cree que le van a cobrar.
- **Pasos:** abrir la publicación de la tienda "Cartas Andrés".
- **Esperaba:** saber si le cobran ya, cómo paga (¿tarjeta? ¿transferencia?) y cómo le llega la carta.
- **Pasó:** solo "[COMPRAR]" y "[ESCRIBIR A LA TIENDA]". La explicación del proceso (apartar, transferir, subir el comprobante) existe en la portada, pero no aquí, que es donde se necesita. No toqué el botón.
- **Captura:** `step-18.png`.
- **Sugerencia (UX):** debajo del botón, en letra legible: "1. Apartas la carta (todavía no pagas). 2. Le transfieres a la tienda. 3. Subes el comprobante y la tienda te la envía." Mejor aún, cambiar la etiqueta a "[ Apartar y ver cómo pagar ]".

### MAY-08: Los botones con corchetes, en mayúsculas y letra de computador no parecen botones
- **Pantalla:** todas.
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** mirar la portada y la confirmación del correo.
- **Esperaba:** botones redondeados con texto normal.
- **Pasó:** "[ EXPLORAR EL CATÁLOGO ]", "[CREAR MI COLECCIÓN]" y "[ SALIR ]" llevan corchetes que parecen texto de programa. Los botones secundarios son solo un borde morado oscuro y casi no se ven. En `step-07` el botón se parte en dos renglones con los corchetes separados del texto. "Ingresar" arriba parece texto suelto, no algo tocable.
- **Captura:** `step-01.png`, `step-07.png`.
- **Sugerencia (UI):** quitar los corchetes, usar mayúscula inicial ("Explorar el catálogo"), poner fondo sólido a los botones principales y un borde más claro y grueso a los secundarios, y que el texto del botón no se corte.

### MAY-09: La casilla de privacidad casi no se ve y el resumen de errores queda fuera de la pantalla
- **Pantalla:** /registrarse
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** llenar el formulario sin marcar la casilla y enviar.
- **Esperaba:** ver la casilla desde el principio.
- **Pasó:** es un cuadrito gris oscuro sobre fondo oscuro. Al enviar, la página baja hasta la contraseña y el resumen "Revisa 2 campos" queda arriba, sin verse. Los mensajes rojos junto a cada campo sí son claros.
- **Captura:** `step-02.png`, `step-03.png`.
- **Sugerencia (UI):** casilla más grande, con borde claro y área tocable amplia. Resumir el aviso: "Acepto que TEZG guarde mis datos (leer aviso)".

### MAY-10: La contraseña no se puede ver y "10 caracteres" no se entiende
- **Pantalla:** /registrarse, /ingresar
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** escribir una contraseña.
- **Esperaba:** un ojito para ver lo que escribí, porque me equivoco.
- **Pasó:** solo puntos, y la nota "Mínimo 10 caracteres".
- **Captura:** `step-03.png`.
- **Sugerencia (UX/UI):** añadir un botón "Mostrar" y cambiar la nota por "Al menos 10 letras o números", con un contador "7 de 10".

### MAY-11: Ya adentro, el menú de arriba queda cortado y la cámara no tiene nombre
- **Pantalla:** cualquier página con sesión (p. ej. /contactar/…)
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** ingresar y mirar la barra de arriba.
- **Esperaba:** ver "Mi cuenta".
- **Pasó:** "Catálogo · Cerca de ti · Mi colecc…" se corta. "Actividad" y "Cuenta" quedan escondidos a la derecha sin señal de que hay más. El ícono de cámara (escanear para vender) no tiene texto.
- **Captura:** `step-16.png`, `step-18.png`.
- **Sugerencia (UI):** en el celular, usar un menú "☰ Menú" con palabras o una barra inferior con íconos y texto. Ponerle nombre a la cámara ("Vender").

### MAY-12: La foto de la carta salió rota la primera vez y luego se ve borrosa
- **Pantalla:** /c/ynd1rdg6rqgo9hwp8dg0seac
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2. Fue intermitente: la segunda vez cargó.
- **Pasos:** desde los resultados, tocar "Pikachu #160" y esperar 3 a 5 segundos.
- **Esperaba:** ver la carta grande.
- **Pasó:** la primera vez salió un cuadro negro con el ícono de imagen rota. La segunda vez cargó, pero con rayitas y destellos encima.
- **Captura:** `step-11.png` (rota), `step-19.png` (cargada).
- **Sugerencia (UI):** mientras carga, mostrar un recuadro gris con "Cargando foto…". Si falla, reintentar o mostrar "No pudimos cargar la foto". Quitar el efecto de rayitas de la foto o reducirlo mucho.

### MAY-13: La pantalla de "te enviamos un enlace" no deja seguir y dice "spam"
- **Pantalla:** /registrarse (después de enviar)
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** crear la cuenta.
- **Esperaba:** que me dijeran qué hacer: "Abre tu correo y toca el enlace", y un botón para seguir mirando cartas.
- **Pasó:** solo hay texto, sin botón. Ella no sabe qué es "confirmar el correo" ni qué es "spam".
- **Captura:** `step-06.png`.
- **Sugerencia (UX):** "Te mandamos un correo a qa.mayor…@tezg.test. Ábrelo y toca el botón **Confirmar**. Esto sirve para saber que el correo es tuyo." Debajo, "[ Mientras tanto, ver cartas ]".

### MAY-14: La portada dice "0 cartas para buscar"
- **Pantalla:** /
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** bajar en la portada hasta "El catálogo, en vivo".
- **Esperaba:** un número real (el catálogo tiene 18 resultados).
- **Pasó:** "0 cartas para buscar, guardar y comprar en pesos." Parece que el sitio está vacío o dañado.
- **Captura:** `step-01.png` (texto visible en el árbol de la página completa).
- **Sugerencia:** mostrar el número real, o quitar la frase si el número no carga.

### MAY-15: Las estrellas muestran 5 llenas para un 4,5
- **Pantalla:** /publicacion/yhdknqj8y5iat319udna64el
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P2.
- **Pasos:** mirar la caja "Vendedor".
- **Esperaba:** cuatro estrellas y media.
- **Pasó:** las cinco estrellas se ven llenas y verdes junto a "4,5 de 5".
- **Captura:** `step-18.png`.
- **Sugerencia (UI):** dibujar la media estrella, o mostrar solo el número.

### MAY-16: Hay mucho inglés y jerga de coleccionista en la portada, los filtros y las etiquetas
- **Pantalla:** /, /catalogo, /c/…
- **Dispositivo y look:** phone, oscura.
- **Severidad:** P3.
- **Pasos:** recorrer el sitio.
- **Pasó:** aparecen "PLAY ▶", "TCG", "Sellados", "Scarlet & Violet", "Surging Sparks", "Secret Rare", "Common", "ex", "NM", "SV3.5".
- **Captura:** `step-01.png`, `step-08.png`, `step-11.png`.
- **Sugerencia (UX):** ver la tabla de textos confusos. Añadir un pequeño "¿Qué significa?" junto a las etiquetas de rareza y estado.

### MAY-17: El correo de confirmación es muy seco
- **Pantalla:** buzón (correo "Confirma tu correo")
- **Severidad:** P3.
- **Pasó:** viene de "no-responder@tezg", sin saludo ni explicación, solo "Toca este enlace…" y un enlace largo.
- **Sugerencia:** "Hola, gloria: bienvenida a TEZG. Toca el botón para confirmar que este correo es tuyo. Si no fuiste tú, ignora este mensaje." Con un botón grande "Confirmar mi correo".

## 6. Lo que me gustó

- La búsqueda entiende "pikachú" con tilde y en minúscula.
- El inicio de sesión aceptó el correo con mayúscula inicial.
- Los errores del formulario están en español claro y dicen qué hacer.
- "Te traeremos de vuelta a esta página": después de ingresar volví justo a donde estaba.
- El mensaje de WhatsApp ya escrito es lo más familiar de todo el sitio para Doña Gloria.
- Los precios finales están en pesos y en letra grande ($4.000, $175.000).
- "Tienda verificada", las estrellas, las reseñas y el consejo de revisar la carta antes de pagar dan confianza.

## 7. Calificación general

**4 / 10** para esta tarea en celular.

> "Mija, eso es muy bonito para los muchachos, pero muy oscurito y con letra de computador. No supe cuál era el precio de verdad, me pidió la clave dos veces y casi me toca verme con una desconocida por una carta. Dígale a su hermana que entre ella y me ayude, porque yo sola no le compro nada ahí."
