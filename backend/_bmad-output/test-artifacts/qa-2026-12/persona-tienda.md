# Prueba de usabilidad con persona: tienda (Don Jorge)

## 1. Quién soy y qué intenté

- **Persona:** Don Jorge, 47 años, dueño de "Cartas El Poblado S.A.S." (local de cartas y juegos de mesa en el centro comercial de Laureles, Medellín). NIT de prueba 900123456-7. Comerciante con experiencia, tiene RUT y Cámara de Comercio. Usa poco la tecnología (se la maneja el sobrino); hoy prueba él solo.
- **Dispositivo:** iPad en vertical (`ipad-portrait`), sobre el mostrador.
- **Sitio:** local, http://localhost:4173. Look por defecto (oscuro, estilo CRT/morado); no lo cambié.
- **Tarea:** crear la cuenta, confirmar el correo y solicitar que verifiquen la tienda para vender con el sello de confianza.

## 2. Resultado

**¿Logré la tarea?** **No, parcialmente.** Creé la cuenta, confirmé el correo, encontré el formulario de verificación y llené todos los campos, pero no pude adjuntar el documento: mi navegador de prueba no tiene acción para subir archivos. Sin documento el sitio no deja enviar, así que la solicitud no salió. Todo lo anterior a ese punto lo logré sin ayuda.

**Pasos:** 13 llamadas al navegador con acciones.

**Recorrido:**

1. **Portada** (`shots/persona-tienda/step-01.png`): la primera pantalla habla de colección y precios en pesos. De tiendas solo dice "tiendas verificadas" en el subtítulo. No veo nada para mí como tienda sin bajar mucho. Toco "Crear cuenta" arriba a la derecha.
2. **Crear cuenta** (`step-02.png`): un formulario corto y claro. Dudé con "Tu nombre / Así te verán otros coleccionistas": ¿pongo mi nombre o el de la tienda? Puse "Jorge Cartas El Poblado".
3. **Confirmación enviada** (`step-03.png`): el aviso "[OK] Te enviamos un enlace…" se entiende. Pero arriba siguen "Ingresar" y "Crear cuenta", así que no sé si quedé adentro.
4. **Correo confirmado** (`step-04.png`): "Tu correo está confirmado". Arriba siguen "Ingresar" y "Crear cuenta". Toco "Ingresar" y entro con mi correo y contraseña.
5. **Cuenta** (`step-06.png`): aquí sí aparece lo mío: "Vender: como persona o como tienda". El botón resaltado es "Vender como persona", pero yo soy tienda, así que toco "Registrar mi tienda" (en la portada se llamaba "Verificar mi tienda"). Me asusta un poco "Una cuenta solo puede ser una de las dos".
6. **Solicitar verificación** (`step-07.png`): la página me gusta. Me trata de "usted", me dice qué gano y que puedo publicar desde hoy. Pide nombre, NIT, enlace de Instagram, ciudad, documentos y datos del banco. Lo lleno todo.
7. **Envío sin documento** (`step-08.png`): sale "Revise 1 campo antes de continuar: debe tener al menos 1 elementos". No entiendo de qué campo habla. Debajo del NIT apareció "Si su NIT es 900123456, el dígito de verificación es 8", y el mío dice 7. ¿Está mal mi NIT? No sale en rojo ni aparece en la lista de errores.
8. **Toco el enlace del error** (`step-10.png`, después de volver a llenar el formulario): la pantalla no me lleva a la sección del problema; sigo arriba, en "Su tienda". Con el dígito corregido a 8 la ayuda del NIT dice exactamente lo mismo.
9. **"Subir documento 1"** (`step-11.png`): el botón dice "CHOOSE FILE / No file chosen", en inglés. Aquí me detengo porque no puedo adjuntar el archivo.
10. **"Ver el estado de su solicitud"** (`step-12.png`): la página explica 3 pasos (envía, la revisamos, vende con la insignia). Esto sí lo entiendo.
11. **Ayuda** (`step-13.png`): solo trae el correo y el WhatsApp de soporte. No explica nada sobre tiendas ni verificación.

**Qué entendió Don Jorge que le pedían:** "Mis papeles de la empresa: la Cámara de Comercio o el RUT, y mi cédula, en foto o PDF. También la cuenta de Bancolombia donde me consignan y el Instagram del local, que eso lo sabe mi sobrino." Lo entendió bien. Lo que no le quedó claro es si debe subir los dos papeles, porque solo ve un espacio ("Subir documento 1").

**Qué cree que pasa después de enviar:** "Alguien de TEZG revisa mis papeles, me avisa (supongo que al correo) y entonces me ponen el sello. Mientras tanto ya puedo ir subiendo cartas." Esto coincide con la página de estado. Lo que el sitio **no** le dice:
- cuánto tarda la revisión ("toma unos minutos" se refiere a llenar el formulario, no a la revisión);
- por dónde le avisan (correo, WhatsApp o dentro del sitio);
- qué pasa si lo rechazan;
- cuánto le cobran. La portada menciona "una comisión pequeña por venta, pagada con saldo prepagado", pero en el formulario y en la página de estado no aparece ni una palabra de eso.

## 3. Dónde dudé

| Momento | Esperaba | Encontré |
|---|---|---|
| Portada, primera pantalla | Algo como "¿Tiene una tienda? Véndale a coleccionistas" | Solo hay contenido para coleccionistas; lo de tiendas está muy abajo ("Para vendedores"). |
| Campo "Tu nombre" | Saber si va mi nombre o el de la tienda | "Así te verán otros coleccionistas". Yo no soy coleccionista. |
| Después de registrarme y confirmar | Quedar adentro, con mi cuenta | Arriba seguían "Ingresar" y "Crear cuenta"; tuve que volver a ingresar. |
| Página Cuenta | Un botón claro de "Verificar mi tienda" | El botón resaltado es "Vender como persona", y el aviso "solo puede ser una de las dos" no dice si se puede cambiar después. |
| Error al enviar | Que me dijera "Falta subir un documento" | "debe tener al menos 1 elementos", y el enlace no me lleva al lugar del problema. |
| Ayuda del NIT | Que me dijera si mi NIT está bien o mal | Una frase gris que calcula el dígito, sin decir si el mío coincide; con un 7 equivocado no sale ningún error. |
| Documentos | Dos espacios (Cámara/RUT y cédula) | Un solo espacio, "Subir documento 1"; no sé si después aparece el segundo. |
| Botón de archivo | "Elegir archivo" | "CHOOSE FILE / No file chosen" (en inglés). |

## 4. Textos confusos

| Texto actual | Por qué confunde | Propuesta |
|---|---|---|
| "debe tener al menos 1 elementos" | Es lenguaje técnico, tiene un error de concordancia y no nombra el campo | "Documentos: suba al menos un documento (Cámara de Comercio o RUT)." |
| "Si su NIT es 900123456, el dígito de verificación es 8." | No dice si el que yo escribí está bien o mal | Si no coincide, en rojo: "El dígito de verificación no coincide: para el NIT 900123456 debería ser 8. Revise su RUT." Si coincide: "✓ NIT válido". |
| "Tu nombre: Así te verán otros coleccionistas." | Una tienda no se siente coleccionista | "Tu nombre (o el de tu negocio): así te verán en TEZG." |
| "Tipo de cuenta: Coleccionista" | Una tienda no entiende por qué la llaman coleccionista | "Tipo de cuenta: Personal (todavía sin tienda)". |
| "Una cuenta solo puede ser una de las dos." | Suena irreversible y da miedo elegir mal | Agregar si se puede cambiar o no y cómo: "Elija con calma: después no se puede cambiar sin escribirnos." (o lo que aplique). |
| "Registrar mi tienda" (Cuenta) frente a "Verificar mi tienda" (portada) | Dos nombres para lo mismo | Usar uno solo: "Verificar mi tienda". |
| "Toma unos minutos y puede publicar desde que la envíe." | Parece que la verificación tarda minutos | "Llenarla toma unos minutos. Revisamos los documentos en X días hábiles y le avisamos por correo." |
| "CHOOSE FILE / No file chosen" | Está en inglés | "Elegir archivo / Ningún archivo elegido" (con un botón propio en español). |

## 5. Hallazgos

### TND-01: El error de documentos es técnico y no dice qué falta
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, look por defecto (oscuro CRT).
- **Severidad:** P1
- **Pasos:** llenar todo el formulario sin adjuntar documento → "[ Enviar solicitud ]".
- **Esperaba / pasó:** esperaba "Falta subir al menos un documento". Salió "Revise 1 campo antes de continuar: debe tener al menos 1 elementos", sin el nombre del campo y con un error de concordancia. Una persona como Don Jorge no sabe qué corregir.
- **Captura:** `shots/persona-tienda/step-08.png`
- **Sugerencia (UX):** usar mensajes con el nombre del campo y la acción: "Documentos: suba al menos uno (Cámara de Comercio o RUT)". Mostrar el mismo mensaje en rojo dentro de la caja "Documentos". **(UI)** Marcar el borde punteado de la caja en rojo.

### TND-02: El enlace del resumen de errores no lleva al campo
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** enviar sin documento → tocar el enlace rojo "debe tener al menos 1 elementos".
- **Esperaba / pasó:** esperaba que la página bajara a "Documentos". El foco se quedó en el enlace y la pantalla siguió arriba, en "Su tienda". El enlace apunta a `#app-documentUploadKeys`, que parece no existir en la página.
- **Captura:** `shots/persona-tienda/step-10.png`
- **Sugerencia (UX):** que el ancla apunte al campo de archivo o al grupo "Documentos", y que lleve la pantalla y el foco hasta allí.

### TND-03: El dígito de verificación del NIT no se valida y la ayuda es ambigua
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** escribir 9001234567 (dígito 7) → enviar. Repetir con 9001234568.
- **Esperaba / pasó:** con 7 esperaba un aviso de que el dígito no coincide. Solo apareció en gris "Si su NIT es 900123456, el dígito de verificación es 8", y en ambos casos el resumen de errores contaba 1 solo error, el del documento. Con 8 la frase es idéntica, así que no confirma nada. Don Jorge no sabe si su NIT quedó bien.
- **Captura:** `shots/persona-tienda/step-08.png`, `step-10.png`
- **Sugerencia (UX):** si el dígito no coincide, mostrar un error (o al menos una advertencia en ámbar) que diga cuál debería ser; si coincide, mostrar "✓ NIT válido". **(UI)** Usar color o icono para cambiar de "ayuda" a "aviso".

### TND-04: Piden dos documentos y solo hay un espacio para subir
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** ir a la sección "Documentos (entre 1 y 3)".
- **Esperaba / pasó:** el texto dice "Cámara de Comercio o RUT, **y** cédula del representante", pero solo aparece "Subir documento 1". No se sabe si el segundo espacio aparece después ni si la cédula es obligatoria (el mínimo es 1).
- **Captura:** `shots/persona-tienda/step-11.png`
- **Sugerencia (UX):** mostrar espacios con nombre: "Cámara de Comercio o RUT (obligatorio)", "Cédula del representante", "Otro (opcional)". O bien un botón "+ Agregar otro documento" visible desde el principio.

### TND-05: El botón para elegir archivo está en inglés
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** mirar la caja "Subir documento 1".
- **Esperaba / pasó:** esperaba "Elegir archivo". Salió "CHOOSE FILE / No file chosen". Puede ser el idioma del navegador de prueba, pero es el único texto en inglés del recorrido y a un usuario mayor lo frena.
- **Captura:** `shots/persona-tienda/step-11.png`
- **Sugerencia (UI):** ocultar el input nativo y poner un botón propio "Elegir archivo o tomar foto", con el nombre del archivo elegido al lado. En iPad, ofrecer de forma explícita "Tomar foto del documento".

### TND-06: Después de registrarse y confirmar el correo, el encabezado sigue diciendo "Ingresar / Crear cuenta"
- **Pantalla:** http://localhost:4173/registrarse y http://localhost:4173/verificar-correo?listo=1
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** crear cuenta → ver el aviso → abrir el enlace del correo.
- **Esperaba / pasó:** el aviso dice "ya puedes explorar y armar tu colección", pero el encabezado sigue mostrando "Ingresar" y "Crear cuenta". Al confirmar pasa lo mismo, así que tuve que ingresar a mano. No queda claro si la cuenta quedó abierta.
- **Captura:** `shots/persona-tienda/step-03.png`, `step-04.png`
- **Sugerencia (UX):** dejar la sesión iniciada al registrarse o al confirmar. Si no se puede, decirlo con claridad ("Ahora ingrese con su correo y contraseña") y poner un botón "Ingresar" en el aviso, en vez de "Explorar el catálogo".

### TND-07: El camino de "tienda" pasa por pantallas pensadas para coleccionistas
- **Pantalla:** http://localhost:4173/ y http://localhost:4173/cuenta
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P3
- **Pasos:** entrar a la portada → crear cuenta → Cuenta.
- **Esperaba / pasó:** en la primera pantalla de la portada no hay nada para tiendas; al registrarse, "Así te verán otros coleccionistas"; en Cuenta, "Tipo de cuenta: Coleccionista", con el botón resaltado en "Vender como persona". Lo encontré, pero sentí que el sitio no era para mí. Además, el mismo destino se llama "Verificar mi tienda" en la portada y "Registrar mi tienda" en Cuenta.
- **Captura:** `shots/persona-tienda/step-01.png`, `step-06.png`
- **Sugerencia (UX):** agregar una entrada visible "¿Tiene una tienda?" en el encabezado o en la primera pantalla de la portada, que lleve al registro y luego directo a la solicitud. Unificar el nombre ("Verificar mi tienda"). **(UI)** En Cuenta, no resaltar una opción sobre la otra, o mostrar dos tarjetas iguales con lo que implica cada una.

### TND-08: No dice cuánto tarda la revisión, cómo avisan ni cuánto cuesta
- **Pantalla:** http://localhost:4173/tienda/solicitud y http://localhost:4173/tienda/estado
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P2
- **Pasos:** leer la solicitud y "Ver el estado de su solicitud".
- **Esperaba / pasó:** como comerciante quiero saber plazo, canal de aviso y costo antes de dar mis datos del banco. La página de estado explica bien los 3 pasos, pero "Toma unos minutos" se confunde con la duración de la revisión, no dice si avisan por correo y no menciona la comisión ni el "saldo prepagado" que sí aparece en la portada.
- **Captura:** `shots/persona-tienda/step-07.png`, `step-12.png`
- **Sugerencia (UX):** agregar en "Qué gana su tienda" o junto al botón de enviar: "Revisamos en X días hábiles · Le avisamos por correo · Comisión de X % por venta, que se descuenta de un saldo que usted recarga" y "Si falta algo, le decimos qué corregir".

### TND-09: El aviso de "una cuenta solo puede ser una de las dos" no dice si se puede deshacer
- **Pantalla:** http://localhost:4173/cuenta
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P3
- **Pasos:** entrar a Cuenta → sección "Vender".
- **Esperaba / pasó:** el aviso da miedo de elegir mal, y no explica qué pasa si me equivoco.
- **Captura:** `shots/persona-tienda/step-06.png`
- **Sugerencia (UX):** aclarar si se puede cambiar y cómo, o pedir confirmación antes de fijar el tipo de cuenta.

### TND-10: El anuncio del error mezcla "tú" y "usted"
- **Pantalla:** http://localhost:4173/tienda/solicitud
- **Dispositivo y look:** ipad-portrait, por defecto.
- **Severidad:** P3
- **Pasos:** enviar sin documento.
- **Esperaba / pasó:** en pantalla dice "Revise 1 campo…" (usted), pero el anuncio para lectores de pantalla dice "Revisa 1 campo…" (tú). Además, la cuenta y el registro tratan de "tú" y la sección de tienda de "usted". Lo de "usted" a Don Jorge le gusta; lo que confunde es la mezcla.
- **Captura:** `shots/persona-tienda/step-08.png`
- **Sugerencia (UX):** unificar el trato dentro de cada flujo, incluidos los anuncios que no se ven.

## 6. Lo que me gustó

- La página de solicitud trata de "usted" y abre con "Qué gana su tienda". Es directa y respetuosa.
- "Puede publicar desde que envíe la solicitud": muy bueno para un comerciante, porque no tiene que esperar.
- Las ayudas debajo de cada campo ("Solo números, sin puntos ni guion", "Como aparece en el banco", "Entre 6 y 20 dígitos") son concretas.
- La página de estado con 3 pasos numerados (En curso / Pendiente) se entiende de un vistazo, y el sello "SIN VERIFICAR" es claro.
- El registro es corto (nombre, correo, contraseña) y el correo de confirmación llega enseguida, con un enlace que funciona.
- En Ayuda está el WhatsApp de soporte, que es como Don Jorge prefiere preguntar.
- En el iPad en vertical todo se lee grande, los campos son amplios y nada se sale de la pantalla.

## 7. Calificación general

**6/10** para esta tarea en iPad vertical. El camino existe y la página de verificación está bien pensada, pero el error de documentos no se entiende, el NIT no se valida, falta información de plazos y costos, y para llegar hay que pasar por pantallas que le hablan a un coleccionista.

> "Mijo, eso se ve bonito y me pidió los papeles como debe ser, pero al final me salió un error que no entendí y no me dijo cuánto me cobran ni cuándo me contestan. Venga usted el sábado y lo terminamos."
