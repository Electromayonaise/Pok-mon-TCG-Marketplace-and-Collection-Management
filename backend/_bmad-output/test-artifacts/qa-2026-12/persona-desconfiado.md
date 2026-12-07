# Prueba de usabilidad: persona "desconfiado" (Grupo B)

## 1. Quién soy y qué intenté

- **Persona:** Mateo, 38 años, ingeniero en Medellín. Una vez pagó una carta en Facebook Marketplace que nunca llegó. Desconfía de todo y lee la letra pequeña.
- **Dispositivo:** `phone`. **Look:** el que trae el sitio por defecto (CRT/VHS oscuro, morado).
- **Sitio:** local, http://localhost:4173. **Sesión:** `persona-desconfiado`.
- **Tarea:** escoger una carta de otro vendedor y, antes de ofertar o comprar, decidir si ese vendedor es de fiar: reseñas, calificación, antigüedad, si es tienda verificada, cómo funciona el pago y qué protección tengo si la carta no llega. Llegar al formulario final sin enviarlo.

## 2. Resultado

**Con reservas.** Llegué a los dos formularios finales: «Reservar y pagar» de una tienda verificada y «Enviar oferta» a una vendedora individual. Me tomó **19 llamadas con acciones**. Pero la parte que más me importa como Mateo **no la logré**: no encontré en ninguna parte qué pasa si pago y la carta no llega, ni cuánto lleva el vendedor en el sitio. **No enviaría ninguno de los dos.**

Recorrido:
1. Inicio (`step-01.png`). La portada promete «tiendas verificadas» y «Sin pasarelas de pago: el dinero va directo a la tienda». A Mateo eso último le prende una alarma: así fue como lo estafaron.
2. Ingresé con mi correo y mi clave (`step-02.png`, `step-03.png`). Funcionó a la primera.
3. Catálogo → Charizard ex #006 (`step-04.png`, `step-05.png`). La ficha dice «2 publicaciones activas», pero las tarjetas solo muestran «Tienda» y no dicen **quién** vende. Una dice «Tienda verificada · Se puede comprar en TEZG» y la otra «Aún no se puede comprar».
4. Publicación de la tienda verificada, $58.000 (`step-06.png`). Por fin aparece el nombre, «Cartas Andrés», con 4,5 de 5 y 2 reseñas. **El sello «Tienda verificada» que vi en la lista ya no está aquí.** Tampoco hay estado de la carta (NM, LP…), fotos reales, envío ni plazos.
5. Perfil de Cartas Andrés (`step-07.png`). Dos reseñas marcadas «compra verificada», bien. Pero no hay sello de verificación, ni «miembro desde», ni número de ventas, ni ciudad, ni sus otras publicaciones.
6. Toqué «Escribir una reseña» para ver si me dejaba (no envié nada). Me explicó que solo se reseña después de recibir un pedido (`step-08.png`). Está bien explicado, pero el botón no debería salirme si no puedo usarlo.
7. Busqué la protección del comprador en «Ayuda» (`step-09.png`). Solo hay un correo y un WhatsApp. Nada de reembolsos, disputas ni plazos.
8. Preguntas frecuentes del inicio (`step-10.png`). «Pagas a la tienda por transferencia, como siempre», y «las tiendas verificadas mostraron sus documentos». No hay ninguna pregunta del tipo «¿y si no me llega?».
9. Volví a la publicación y toqué «Comprar» (`step-12.png`). Formulario «Reservar y pagar»: cantidad, total y «tienes 48 horas para pagar por transferencia y subir tu comprobante». No dice a quién le pago, ni el envío, ni qué pasa si la tienda no despacha. **No lo envié.**
10. Revisé la otra publicación de Charizard (`step-15.png`): «Pausada: la tienda está recargando su saldo». No muestra vendedor y la ficha de la carta la contaba como «activa».
11. «Cerca de ti» (`step-16.png`): arrancó en **Bogotá** aunque yo vivo en Medellín. Abrí Mew ex de «Valentina», vendedora individual (`step-17.png`). Solo tiene «Contactar al vendedor» y «Ofrecer un intercambio».
12. Perfil de Valentina (`step-18.png`): 5,0, 1 reseña **sin** la marca «compra verificada». No sé de dónde salió esa reseña.
13. «Ofrecer un intercambio» (`step-19.png`). Puedo ofrecer cartas o solo dinero. El botón «Enviar oferta» está activo aunque la oferta dice «Nada». No dice cómo se paga ni cómo se entrega. **No lo envié.**

## 3. Dónde dudé

- **Lista de publicaciones (`step-05`).** Esperaba ver el nombre del vendedor y su calificación junto al precio. Solo vi «Tienda». Tuve que entrar a cada publicación para saber quién vende.
- **Sello verificado (`step-06`, `step-07`).** En la lista decía «Tienda verificada». En la publicación y en el perfil desapareció, así que dudé si de verdad lo está.
- **Antigüedad.** No encontré «en TEZG desde…» en ningún lado. Para Mateo es lo primero que se mira: una cuenta nueva con 2 reseñas puede ser cualquiera.
- **Protección del pago.** Busqué en la publicación, en el formulario de compra, en Ayuda y en las preguntas frecuentes. Lo único que encontré es que pago directo a la tienda por transferencia. Esperaba un texto claro de «si no te llega en X días, haz esto y TEZG hace aquello».
- **«Pausada: la tienda está recargando su saldo» (`step-15`).** No entendí qué saldo ni por qué es mi problema. Me sonó a que la tienda está corta de plata, y eso me espanta.
- **Hacer una oferta (`step-06`, `step-17`).** En la tienda no hay manera de ofertar, solo comprar al precio. Con la vendedora individual la oferta de dinero se llama «intercambio». Pensé que tenía que dar cartas.
- **Volver a la carta.** Desde la publicación, lo único que lleva a la ficha de la carta es la imagen. No hay un enlace «Ver la carta» ni «Volver» visible.
- **Ciudad (`step-16`).** «Cerca de ti» arrancó en Bogotá sin preguntarme. Las distancias de 1 a 5 km no me sirven en Medellín.

## 4. Textos confusos

| Texto actual | Por qué confunde | Propuesta |
|---|---|---|
| «Pausada: la tienda está recargando su saldo» | Expone un asunto interno de la tienda y suena a problema de plata | «Esta tienda no está vendiendo por ahora. Vuelve a intentarlo más tarde.» |
| «Ordenamos esta publicación por distancia cuando eliges una zona, luego por precio y luego por su identificador.» | «Identificador» no le dice nada a un comprador. Además dice «esta publicación» cuando ordena una lista | «Ordenamos por cercanía (si eliges zona) y luego por precio.» |
| «demo-feed» (fuente del precio de referencia) | Parece un error o un dato de prueba, y eso resta confianza | El nombre real de la fuente, p. ej. «TCGplayer», o «Precio de mercado internacional» |
| «Ofrecer un intercambio» cuando puedo ofrecer solo dinero | Pensé que tenía que dar cartas | «Hacer una oferta (dinero, cartas o ambos)» |
| «Tu oferta: Nada» con el botón activo | No sé si puedo enviar una oferta vacía | Botón desactivado y el texto «Agrega dinero o una carta para ofertar» |
| «Sin pasarelas de pago: el dinero va directo a la tienda» | Para alguien que ya fue estafado, esto es una advertencia y no una ventaja | Venderlo junto a la protección: «Pagas directo a la tienda verificada. Si no te llega, [qué hace TEZG].» |
| «[--] Aún no se puede comprar» | No dice por qué ni hasta cuándo | «No disponible por ahora: la tienda pausó sus ventas» |
| «Carta o producto» (Tipo) | No me dice nada que no sepa. Lo que quiero saber es el **estado** de la carta | Mostrar «Estado: Near Mint / Usada…» |

## 5. Hallazgos

### DSC-01 · No hay protección del comprador explicada en ningún lado
- **Pantalla:** `/comprar/f3t59culcrlqy91122jgeht0`, `/ayuda`, `/` (preguntas frecuentes)
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P1 (para esta persona es lo que decide la compra: sin esto, no compra)
- **Pasos:** Publicación → Comprar. Luego Ayuda. Luego Inicio → Preguntas frecuentes.
- **Qué esperaba / qué pasó:** Esperaba un «¿Qué pasa si no me llega?» con plazos, a quién reclamar y qué puede hacer TEZG (suspender la tienda, mediar, devolver el dinero). Solo encontré «pagas por transferencia, como siempre» y un correo o WhatsApp de soporte.
- **Captura:** `shots/persona-desconfiado/step-12.png`, `step-09.png`, `step-10.png`
- **Sugerencia (UX):** Un bloque fijo en el formulario de compra, de 2 o 3 líneas: «Si la tienda no despacha en X días, abre un reclamo desde tu pedido; TEZG revisa el comprobante y puede suspender la tienda». Que enlace a una página «Compra protegida» y que haya una pregunta frecuente con esa misma respuesta. Si TEZG no devuelve dinero, que lo diga claro. Es mejor la honestidad que el silencio.

### DSC-02 · No se ve la antigüedad ni el historial del vendedor
- **Pantalla:** `/perfil/demoandresx0000000000000`, `/perfil/demovalentinax0000000000`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Publicación → nombre del vendedor.
- **Qué esperaba / qué pasó:** Esperaba «En TEZG desde…», número de ventas completadas, ciudad y otras publicaciones. El perfil solo tiene nombre, tipo, estrellas y reseñas. La portada promete «un perfil público con su historial», pero no hay historial.
- **Captura:** `step-07.png`, `step-18.png`
- **Sugerencia (UX/UI):** Una fila de datos bajo el nombre: «En TEZG desde mar 2026 · 34 ventas · Medellín». Debajo, la lista de sus publicaciones activas.

### DSC-03 · El sello «Tienda verificada» desaparece en la publicación y en el perfil
- **Pantalla:** `/publicacion/f3t59culcrlqy91122jgeht0`, `/perfil/demoandresx0000000000000`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Ficha de Charizard ex → la publicación con «Tienda verificada» → su vendedor.
- **Qué esperaba / qué pasó:** Esperaba ver el sello en todas partes, sobre todo junto al botón Comprar y en el perfil. Solo aparece en la tarjeta de la lista. En el perfil sale «Tienda», igual que una tienda sin verificar.
- **Captura:** `step-05.png` (sí aparece), `step-06.png` y `step-07.png` (no aparece)
- **Sugerencia (UI):** El sello en el recuadro «Vendedor» y en el encabezado del perfil, con un enlace «¿Qué significa?» que explique qué documentos se revisaron y cuándo.

### DSC-04 · La lista de publicaciones no dice quién vende
- **Pantalla:** `/c/ofq6jvcyr0tlehbzzl3lfxvr`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Catálogo → Charizard ex → sección Publicaciones.
- **Qué esperaba / qué pasó:** Esperaba nombre y estrellas del vendedor en cada tarjeta, para comparar sin entrar a cada una. Solo dice «Tienda».
- **Captura:** `step-05.png`
- **Sugerencia (UI):** «Cartas Andrés ★4,5 (2)» bajo el tipo de vendedor.

### DSC-05 · Una publicación pausada se cuenta como «activa» y su motivo asusta
- **Pantalla:** `/c/ofq6jvcyr0tlehbzzl3lfxvr` → `/publicacion/kz4pv7u4v4egx1symb0yya12`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Ficha de Charizard ex («2 publicaciones activas») → la de $55.000.
- **Qué esperaba / qué pasó:** Esperaba dos publicaciones que se pudieran comprar. Una está «Pausada: la tienda está recargando su saldo», sin vendedor visible y sin ninguna acción. Además la ficha la sumaba como activa y la mostraba como «Publicación más barata: $55.000», un precio que no se puede pagar.
- **Captura:** `step-05.png`, `step-15.png`
- **Sugerencia (UX):** No contar las pausadas como activas, o separarlas en «No disponibles por ahora». Que el «más barato» no las incluya. Cambiar el texto como en la tabla de arriba.

### DSC-06 · El formulario de compra no muestra vendedor, envío ni estado de la carta
- **Pantalla:** `/comprar/f3t59culcrlqy91122jgeht0`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Publicación → Comprar.
- **Qué esperaba / qué pasó:** Esperaba un resumen antes de comprometerme: a quién le compro, el estado de la carta, cómo llega, cuánto cuesta el envío y el total final. Solo hay precio, cantidad y total.
- **Captura:** `step-12.png`
- **Sugerencia (UX/UI):** Una tarjeta-resumen arriba con miniatura, «Vendido por Cartas Andrés ✓ verificada», estado, forma de entrega y costo, total con envío, y el bloque de protección de DSC-01 justo antes del botón.

### DSC-07 · No hay forma de ofertar a una tienda, y la oferta a un individuo se llama «intercambio»
- **Pantalla:** `/publicacion/f3t59culcrlqy91122jgeht0`, `/ofertar/pj57js16ycn7x99sdr1kbhtn`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Publicación de tienda (solo «Comprar» y «Escribir a la tienda»). Publicación individual → «Ofrecer un intercambio».
- **Qué esperaba / qué pasó:** Esperaba un botón «Hacer una oferta». En la tienda no existe. En el individual, la opción de ofrecer dinero está escondida bajo «intercambio».
- **Captura:** `step-06.png`, `step-17.png`, `step-19.png`
- **Sugerencia (UX):** Renombrar a «Hacer una oferta». Si las tiendas no aceptan ofertas, decirlo («Precio fijo») para que no se busque el botón.

### DSC-08 · «Enviar oferta» activo con la oferta vacía
- **Pantalla:** `/ofertar/pj57js16ycn7x99sdr1kbhtn`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Abrir el formulario sin agregar nada.
- **Qué esperaba / qué pasó:** Esperaba el botón desactivado mientras la oferta diga «Nada». Está activo (no lo toqué).
- **Captura:** `step-19.png`
- **Sugerencia (UI):** Desactivar el botón con una ayuda al lado, y mostrar el precio pedido («Valentina pide $25.000») como referencia en el formulario.

### DSC-09 · Reseña sin «compra verificada» en el perfil de una vendedora individual
- **Pantalla:** `/perfil/demovalentinax0000000000`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Publicación de Mew ex → Valentina.
- **Qué esperaba / qué pasó:** La portada dice «solo quien compró puede reseñar». Esta reseña no trae la marca de compra verificada, y no sé qué la respalda.
- **Captura:** `step-18.png`
- **Sugerencia (UX):** Marcar el origen de cada reseña, p. ej. «después de un intercambio acordado en TEZG», y explicarlo con un enlace corto.

### DSC-10 · «Escribir una reseña» aparece aunque no puedo reseñar
- **Pantalla:** `/perfil/demoandresx0000000000000` → `/resenas/demoandresx0000000000000`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Perfil → Escribir una reseña.
- **Qué esperaba / qué pasó:** El botón está a la vista y luego la página dice que no puedo. El mensaje es claro, pero el botón sobra.
- **Captura:** `step-07.png`, `step-08.png`
- **Sugerencia (UX):** Ocultar el botón, o reemplazarlo por un texto gris: «Podrás reseñar cuando recibas un pedido de esta tienda».

### DSC-11 · La portada dice «0 cartas» en el catálogo, que tiene 18
- **Pantalla:** `/`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P2
- **Pasos:** Abrir el inicio y bajar a «El catálogo, en vivo».
- **Qué esperaba / qué pasó:** La sección dice «0 cartas para buscar, guardar y comprar en pesos», y el catálogo tiene 18 resultados. Para un desconfiado, un contador en cero es señal de sitio abandonado o falso.
- **Captura:** `step-01.png` (el texto está en el árbol de esa pantalla, más abajo del área visible)
- **Sugerencia (UX):** Mostrar el número real, u ocultar la frase mientras carga o si el conteo falla.

### DSC-12 · «Cerca de ti» arranca en Bogotá
- **Pantalla:** `/cerca`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Menú → Cerca de ti, con la sesión iniciada.
- **Qué esperaba / qué pasó:** Esperaba que me preguntara mi ciudad o la recordara. Puso Bogotá por defecto y me mostró vendedores «a 1,2 km» que en realidad están a 400 km.
- **Captura:** `step-16.png`
- **Sugerencia (UX):** Pedir la ciudad la primera vez y guardarla en la cuenta. Que el título diga «desde Bogotá · cambiar» bien visible.

### DSC-13 · Desde la publicación no hay un enlace visible a la ficha de la carta
- **Pantalla:** `/publicacion/f3t59culcrlqy91122jgeht0`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Desde «Comprar» volví a la publicación y quise regresar a la ficha con el historial de precios.
- **Qué esperaba / qué pasó:** Esperaba «Ver la carta» o «← Charizard ex #006». Solo la imagen enlaza, sin pista visual, y el enlace no tiene nombre para lectores de pantalla.
- **Captura:** `step-14.png`
- **Sugerencia (UI/accesibilidad):** Una miga de pan corta arriba («Catálogo › Charizard ex #006») y un nombre accesible en el enlace de la imagen.

### DSC-14 · El precio de referencia viene de «demo-feed»
- **Pantalla:** `/c/ofq6jvcyr0tlehbzzl3lfxvr`
- **Dispositivo y look:** phone · CRT/VHS por defecto
- **Severidad:** P3
- **Pasos:** Abrir cualquier ficha de carta.
- **Qué esperaba / qué pasó:** Esperaba una fuente que reconociera. «demo-feed» me hace pensar que los precios son inventados. Me gustó que el cálculo con la TRM esté explicado.
- **Captura:** `step-05.png`
- **Sugerencia (UX):** El nombre real de la fuente y un enlace a ella.

## 6. Lo que me gustó

- El ingreso fue directo y sin sorpresas.
- La conversión de dólares a pesos explicada con la TRM y la fecha: así se gana confianza.
- Las reseñas con «compra verificada» y con fecha, y la regla de que solo reseña quien compró, explicada con claridad.
- El formulario de compra dice el plazo («48 horas para pagar») sin rodeos.
- Los estados con texto, como «[OK] Se puede comprar en TEZG» o «Aún no se puede comprar», y no solo con colores.

## 7. Calificación general

**5 / 10** para esta tarea en phone. Encontrar la carta, el vendedor y el formulario es fácil. Pero un comprador que ya fue estafado no encuentra lo único que necesita: qué pasa con su plata si la carta no llega, y desde cuándo existe ese vendedor.

> «Se ve serio y te muestra los precios en pesos, pero al final es pagarle por transferencia a una tienda que no conoces. No dice qué hacen si no te llega. Yo por ahora solo compraría en persona.»
