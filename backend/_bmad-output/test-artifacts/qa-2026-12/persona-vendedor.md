# Prueba de usabilidad con persona: vendedor primerizo (Grupo B)

## 1. Quién soy y qué intenté

- **Persona:** Andrés Felipe, 34 años, contador en Pereira. Encontró una caja con unas 200 cartas de Pokémon de cuando era niño (años 1999-2002) y quiere vender algunas. Usa Mercado Libre y WhatsApp en el celular. No sabe nada del mercado actual de cartas.
- **Dispositivo:** `phone` · **Look:** el que viene por defecto (oscuro, morado, estilo CRT/VHS, letra pixelada). No lo cambié.
- **Sitio:** local, http://localhost:4173 · **Sesión:** `persona-vendedor`
- **Tarea:** crear la cuenta, completar el perfil de vendedor si el sitio lo pide, y publicar UNA carta vieja (un Pikachu o un Charizard) en buen estado, a un precio justo.
- **Cuenta creada:** `qa.vendedor.583027@tezg.test`

## 2. Resultado

**¿Logré la tarea? NO.** Creé la cuenta, confirmé el correo y completé el perfil de vendedor, pero **no pude publicar ninguna carta**: el buscador de cartas del formulario «Nueva publicación» no muestra resultados (borra lo que escribí y recarga la página), y sin elegir la carta el botón «Publicar» no hace nada. Me rendí.

**Pasos:** 24 llamadas con acciones (capturas `step-01` a `step-25`).

### Recorrido

1. **Inicio** (`shots/persona-vendedor/step-01.png`): portada llamativa. Arriba están «Ingresar» y «Crear cuenta», y se entiende. Toqué «Crear cuenta».
2. **Registro** (`step-02.png`): formulario corto (nombre, correo, contraseña de mínimo 10 caracteres, casilla de privacidad). Fácil.
3. **Confirmación** (`step-03.png`): «[OK] Te enviamos un enlace...». El correo se sale del recuadro por la derecha. Arriba sigue diciendo «Ingresar / Crear cuenta», así que no sé si quedé adentro o no.
4. **Correo**: llegó «Confirma tu correo». Toqué el enlace → «Tu correo está confirmado. Ya puedes comprar, ofertar...» (`step-04.png`). Pero el menú sigue diciendo «Ingresar», o sea que no estoy adentro.
5. **Ingresar** (`step-05.png`, `step-06.png`): entré con correo y contraseña y me llevó a «Cuenta». Ahí hay una sección **Vender** clara: «Vender como persona» o «Registrar mi tienda». Escogí persona.
6. **Perfil de vendedor** (`step-07.png`): nombre, celular, punto de encuentro y una casilla. **Pereira no está** entre las ciudades (solo Bogotá, Medellín, Cali, Barranquilla, Bucaramanga, Cartagena). Escogí Medellín a regañadientes.
7. Escribí mi celular como lo escribo siempre, `3157654321` → error «no tiene el formato esperado», sin decir de qué campo (`step-08.png`). Lo cambié a `+573157654321`.
8. En el segundo intento se habían borrado la ciudad y la casilla. Toqué «Guardar perfil» y no pasó nada visible (`step-09.png`). Llené todo otra vez y por fin guardó: me llevó directo a **Nueva publicación** con el aviso «Completaste tu perfil de vendedor» (`step-10.png`). Esa parte me gustó.
9. **Nueva publicación:** escribí «Charizard» en «Carta o producto» y toqué «Buscar». La página se recargó (la dirección quedó en `/vender/nueva?`), el campo quedó vacío y no salió ningún resultado (`step-11.png`). Lo intenté con «Pikachu», con Enter, esperando a que salieran sugerencias y letra por letra: nada (`step-12`, `step-13`, `step-18`, `step-24`).
10. Me fui al **Catálogo** a buscar por allá (`step-14.png`). Solo hay 18 cartas, todas modernas (2023-2024). «Charizard» da 2 resultados, los dos «Charizard ex» de la colección «151» (`step-15.png`). **Mi Charizard viejo no está.**
11. Abrí «Pikachu #025» (`step-16.png`). Ahí vi el precio de referencia ($1.134), pero **no hay un botón para vender esta carta** ni para agregarla a mi colección. Solo «Agregar a lista de deseos».
12. Volví a Cuenta → «Nueva publicación» y busqué otra vez: nada. Llené estado «Poco jugada», precio 5000 y toqué «Publicar» sin carta elegida: **no pasó nada y no salió ningún mensaje** (`step-19.png`).
13. Miré «Un lote de varias cartas» (`step-20.png`), que usa el mismo buscador, y «Escanear cartas» (`step-21.png`), que pide una foto de la página de la carpeta. «Mi colección» está vacía y me manda al catálogo (`step-22.png`). «Mis publicaciones»: «Aún no tienes publicaciones» (`step-25.png`). **Me rendí.**

## 3. Dónde dudé

| Momento | Qué esperaba | Qué encontré |
|---|---|---|
| Después de registrarme y de confirmar el correo | Quedar adentro, con mi nombre arriba | Arriba sigue «Ingresar / Crear cuenta», aunque el mensaje dice «Ya puedes comprar». Tuve que volver a escribir correo y contraseña |
| Buscar dónde vender, ya adentro | Un botón «Vender» en el menú, como en Mercado Libre | En el menú no hay «Vender». Lo encontré en «Cuenta». El ícono de cámara de arriba no dice qué hace |
| Punto de encuentro | Mi ciudad, Pereira, o poder escribirla | Solo 6 ciudades grandes, sin opción «otra» |
| Celular | Escribir el número como siempre, 315... | Lo rechaza con «no tiene el formato esperado» y no dice de qué campo es |
| Guardar perfil en el segundo intento | Un mensaje de qué falta | Nada visible (la casilla de aceptar se había desmarcado) |
| Buscar mi carta en «Nueva publicación» | Que salga una lista de Charizards para escoger | Se borra lo que escribí y no sale nada, ni siquiera «sin resultados» |
| Catálogo | Encontrar mis cartas viejas, las de 1999 | Solo cartas nuevas. No sé si mi Charizard «es» el «Charizard ex 151» |
| Ficha de la carta | Un botón «Tengo esta carta / Venderla» | Solo «lista de deseos» y una tabla de precios en dólares |
| «Publicar» sin carta | Un aviso: «Primero escoge la carta» | No pasa nada |

## 4. Textos confusos

| Texto | Por qué no lo entiendo | Propuesta |
|---|---|---|
| «no tiene el formato esperado» (resumen de errores del perfil) | ¿Qué campo? ¿Qué formato? | «Celular: escríbelo con +57 adelante, por ejemplo +573157654321» (o mejor, aceptar 3157654321 y agregar el +57 solo) |
| «Formato +573XXXXXXXXX» | Las X parecen letras; no es como uno escribe su número | «Tu celular de 10 dígitos, ej.: 315 765 4321» |
| «Casi nueva (NM)», «Poco jugada (LP)», «Jugada (MP)», «Muy jugada (HP)», «Dañada (DMG)» | Las siglas no me dicen nada y no sé cuál es la mía | Dejar el nombre en español y agregar una ayuda corta: «Poco jugada: rayitas leves en el borde» |
| «demo-feed», «Precio en cada plataforma», «TRM», «US$0,28 × 4.051,19 COP/USD» | Parece técnico; no sé qué es «demo-feed» | «Precio de referencia: $1.134 (según precios internacionales, convertido a pesos el 5 dic)» |
| «Common» | Está en inglés | «Común» |
| «151», «SV3.5» | No sé qué colección es esa ni si es la mía | «Colección 151 (2023)», con el año |
| «Abierta a intercambios» | ¿Me pueden ofrecer otras cartas en vez de plata? | «Acepto cambiarla por otras cartas» |
| «Se publica en tu punto de encuentro del perfil.» | Suena raro | «La gente verá que entregas en Medellín (lo cambias en tu perfil)» |
| «Vender como persona / Registrar mi tienda» + «Una cuenta solo puede ser una de las dos» | Da miedo equivocarme sin vuelta atrás | «¿Vendes unas pocas cartas tuyas? Escoge Persona. ¿Tienes un negocio? Tienda» |
| Hora «SP 6 DIC 2026 7:45 P. M.» en el inicio | ¿Qué es «SP»? | Quitarlo o explicarlo |

## 5. Hallazgos

### VEN-01 · P0 · El buscador de cartas de «Nueva publicación» no funciona
- **Pantalla:** http://localhost:4173/vender/nueva
- **Dispositivo y look:** phone · look por defecto (oscuro CRT)
- **Pasos:** ya con el perfil de vendedor → Nueva publicación → escribir «Charizard» (o «Pikachu») en «Carta o producto» → tocar «[ Buscar ]» (o Enter, o esperar a que salgan sugerencias).
- **Qué esperaba:** una lista de cartas para escoger la mía.
- **Qué pasó:** la página se recarga a `/vender/nueva?`, el campo queda vacío y no sale ningún resultado ni mensaje. Escribir letra por letra tampoco muestra sugerencias. Lo intenté 5 veces. Pasa lo mismo en «Un lote de varias cartas», que usa el mismo buscador. **Sin esto no se puede publicar nada.**
- **Captura:** `shots/persona-vendedor/step-11.png`, `step-13.png`, `step-18.png`, `step-24.png`
- **Sugerencia (UX):** que buscar no envíe el formulario de la página. Que muestre resultados con foto debajo del campo mientras escribo y, si no hay, «No encontramos "X". Prueba con otro nombre». **(UI):** al escoger la carta, mostrarla grande con su foto arriba del formulario para confirmar que es la mía.

### VEN-02 · P1 · «Publicar» sin carta escogida no dice nada
- **Pantalla:** http://localhost:4173/vender/nueva
- **Dispositivo y look:** phone · por defecto
- **Pasos:** sin elegir carta → Estado «Poco jugada (LP)» → Precio 5000 → «[ Publicar ]».
- **Qué esperaba:** «Primero escoge qué carta vas a vender».
- **Qué pasó:** nada visible. La página se queda igual, sin aviso.
- **Captura:** `step-19.png`
- **Sugerencia (UX):** usar el mismo resumen de errores del perfil, nombrando el campo («Carta: escoge la carta que vas a vender») y llevando el foco a él. **(UI):** no dejar el botón con cara de activo hasta que haya carta, o mostrar el aviso en rojo junto al buscador.

### VEN-03 · P1 · El catálogo no tiene cartas viejas: la carta de Andrés no existe
- **Pantalla:** http://localhost:4173/catalogo?q=Charizard
- **Dispositivo y look:** phone · por defecto
- **Pasos:** Catálogo → buscar «Charizard» / «Pikachu».
- **Qué esperaba:** el Charizard y el Pikachu de la primera colección (Base Set, 1999), que es lo que tiene en la caja.
- **Qué pasó:** solo hay 18 productos, todos de 2023-2024. «Charizard» da 2 resultados («Charizard ex», colección 151). Aunque el buscador de VEN-01 funcionara, Andrés no podría publicar *su* carta. (Puede que en local solo esté el catálogo de demostración; si producción también es así, aplica igual.)
- **Captura:** `step-14.png`, `step-15.png`
- **Sugerencia (UX):** si no encuentro la carta, ofrecer «¿No está tu carta? Publícala igual con nombre, colección y fotos» o «Avísanos y la agregamos». Mostrar el año de cada colección para que un principiante sepa si es «de las viejas».

### VEN-04 · P1 · El punto de encuentro no incluye Pereira ni deja escribir otra ciudad
- **Pantalla:** http://localhost:4173/vender/perfil
- **Dispositivo y look:** phone · por defecto
- **Pasos:** Cuenta → Vender como persona → «Punto de encuentro habitual».
- **Qué esperaba:** Pereira (o poder escribir mi ciudad o barrio).
- **Qué pasó:** solo Bogotá, Medellín, Cali, Barranquilla, Bucaramanga y Cartagena. Tuve que poner Medellín, que queda a horas, y los compradores verán una ciudad que no es la mía.
- **Captura:** `step-07.png`
- **Sugerencia (UX):** lista completa de ciudades o municipios con buscador, u opción «Otra ciudad» con campo libre. Además del nombre de la ciudad, un punto concreto («C.C. Victoria, Pereira»).

### VEN-05 · P2 · El celular de 10 dígitos se rechaza con un error que no dice de qué campo es
- **Pantalla:** http://localhost:4173/vender/perfil
- **Dispositivo y look:** phone · por defecto
- **Pasos:** escribir `3157654321` en «Celular de contacto» → Guardar perfil.
- **Qué esperaba:** que lo aceptara (así escribe uno su número en Colombia).
- **Qué pasó:** arriba aparece «Revisa 1 campo antes de continuar: • no tiene el formato esperado», sin decir qué campo, y debajo del celular no hay nada en rojo.
- **Captura:** `step-08.png`
- **Sugerencia (UX):** aceptar 10 dígitos y agregar +57 solo, o dejar el «+57» fijo como prefijo que no se borra. **(UI):** que el enlace del resumen diga «Celular de contacto: ...» y que el campo se marque en rojo con el mensaje justo debajo.

### VEN-06 · P2 · Después de registrarse y confirmar el correo, no queda con la sesión iniciada
- **Pantalla:** http://localhost:4173/registrarse y http://localhost:4173/verificar-correo?listo=1
- **Dispositivo y look:** phone · por defecto
- **Pasos:** crear cuenta → abrir el enlace del correo.
- **Qué esperaba:** quedar adentro, porque el mensaje dice «Ya puedes comprar, ofertar y escribir a vendedores».
- **Qué pasó:** el menú sigue mostrando «Ingresar / Crear cuenta». Hay que volver a escribir correo y contraseña.
- **Captura:** `step-03.png`, `step-04.png`
- **Sugerencia (UX):** iniciar la sesión al confirmar el correo (o al registrarse). Si no, el botón del mensaje debería ser «[ Ingresar ]» y no «Explorar el catálogo».

### VEN-07 · P2 · El correo se sale del recuadro en el mensaje de confirmación
- **Pantalla:** http://localhost:4173/registrarse (después de enviar)
- **Dispositivo y look:** phone · por defecto
- **Pasos:** registrarse con un correo largo.
- **Qué esperaba:** el texto completo dentro de la caja.
- **Qué pasó:** «qa.vendedor.583027@tezg.test» se corta por el borde derecho de la pantalla.
- **Captura:** `step-03.png`
- **Sugerencia (UI):** permitir que el correo parta línea (`overflow-wrap: anywhere`) o ponerlo en su propia línea en negrita.

### VEN-08 · P2 · La ficha de una carta no tiene «Vender esta carta» ni «Agregar a mi colección»
- **Pantalla:** http://localhost:4173/c/dckd7nlu2dam7r6fb6w0b7ii (Pikachu #025)
- **Dispositivo y look:** phone · por defecto
- **Pasos:** Catálogo → Pikachu #025.
- **Qué esperaba:** desde la carta que encontré, un botón «Tengo esta, quiero venderla» (como «Vender uno igual» en Mercado Libre). La página de Mi colección dice «agrega una carta desde el catálogo», pero tampoco hay botón para eso.
- **Qué pasó:** solo «Agregar a lista de deseos», precios y publicaciones de otros. En la captura de página completa la imagen de la carta se ve como un recuadro vacío con el texto alternativo.
- **Captura:** `step-16.png`
- **Sugerencia (UX):** botón «[ Vender esta carta ]» que abra Nueva publicación con la carta ya escogida (evitaría también VEN-01) y botón «Agregar a mi colección». **(UI):** ponerlos justo debajo del precio de referencia, que es donde el vendedor decide.

### VEN-09 · P2 · «Guardar perfil» con la casilla sin marcar no muestra ningún aviso
- **Pantalla:** http://localhost:4173/vender/perfil
- **Dispositivo y look:** phone · por defecto
- **Pasos:** tras el error del celular, la ciudad volvió a «Bogotá» y la casilla se desmarcó → corregir el celular → Guardar perfil.
- **Qué esperaba:** «Debes aceptar que mostremos tu celular».
- **Qué pasó:** nada visible en la captura. Puede que el navegador mostrara una burbuja propia que la captura no recoge.
- **Captura:** `step-09.png`
- **Sugerencia (UX):** que el error de un campo no reinicie los demás campos y usar el mismo resumen de errores para la casilla.

### VEN-10 · P2 · Para un vendedor, «Vender» no está a la vista en el menú
- **Pantalla:** cabecera, en todas las páginas con sesión iniciada
- **Dispositivo y look:** phone · por defecto
- **Pasos:** entrar a la cuenta y buscar dónde vender.
- **Qué esperaba:** un «Vender» o «Publicar» visible, como en Mercado Libre.
- **Qué pasó:** el menú dice «Catálogo · Cerca de ti · Mi colecc...», cortado sin pista de que se puede deslizar. Lo de vender está en «Cuenta» o detrás de un ícono de cámara sin texto, que no sé qué hace.
- **Captura:** `step-06.png`, `step-14.png`
- **Sugerencia (UI):** botón «Vender» con texto en la cabecera (o la cámara con la palabra «Vender»). Un degradado o flecha al final del menú para indicar que hay más opciones.

### VEN-11 · P2 · «Ingresar» no tiene «¿Olvidaste tu contraseña?»
- **Pantalla:** http://localhost:4173/ingresar
- **Dispositivo y look:** phone · por defecto
- **Pasos:** abrir Ingresar.
- **Qué esperaba:** el enlace de siempre para recuperar la clave.
- **Qué pasó:** solo correo, contraseña y «Crea una».
- **Captura:** `step-05.png`
- **Sugerencia (UX):** agregar «¿Olvidaste tu contraseña?» debajo del campo.

### VEN-12 · P2 · El inicio dice «0 cartas» en el catálogo
- **Pantalla:** http://localhost:4173/
- **Dispositivo y look:** phone · por defecto
- **Pasos:** bajar en el inicio hasta «El catálogo, en vivo».
- **Qué esperaba:** el número real de cartas.
- **Qué pasó:** «0 cartas para buscar, guardar y comprar en pesos», aunque el catálogo muestra 18. Da desconfianza: parece que el sitio está vacío.
- **Captura:** `step-01.png` (texto en el árbol de la página)
- **Sugerencia:** mostrar el conteo real, u ocultar la frase si no se puede calcular.

### VEN-13 · P3 · El formulario de publicación no orienta sobre el precio
- **Pantalla:** http://localhost:4173/vender/nueva
- **Dispositivo y look:** phone · por defecto
- **Pasos:** llegar al campo «Precio».
- **Qué esperaba:** como no sé cuánto vale, una pista: «Esta carta se vende alrededor de $X».
- **Qué pasó:** solo «Entre $1.000 y $100.000.000». El precio de referencia está en la ficha del catálogo, pero no aquí.
- **Captura:** `step-10.png`, `step-16.png`
- **Sugerencia (UX):** al escoger la carta, mostrar junto al precio «Referencia: $1.134 · La publicación más barata: $4.000» y una guía corta de estados con fotos.

## 6. Lo que me gustó

- El registro es corto y claro. El correo de confirmación llegó al instante, con un enlace que funciona.
- En «Cuenta», la sección **Vender** explica bien la diferencia entre vender como persona y como tienda.
- El perfil de vendedor explica para qué pide cada dato («cuéntales a los compradores...») y, al guardarlo, me llevó **directo** a Nueva publicación con un aviso de éxito. Ese flujo está bien pensado.
- El buscador del **Catálogo** sí funciona y es rápido.
- La ficha muestra el precio **en pesos**, con la fecha. Para alguien que no sabe nada del mercado, eso es oro.
- Los estados de la carta están en español («Casi nueva», «Poco jugada»...), no solo en siglas.

## 7. Calificación general

**3 / 10** para «crear cuenta y publicar una carta» en el celular. Hasta el perfil de vendedor todo va bien (7/10), pero el último paso, que es el importante, no funciona.

> «Parce, me registré fácil y todo, pero a la hora de montar la carta no me dejó escoger cuál era, y mis Charizard viejos ni aparecen. Por ahora sigo vendiendo por Marketplace.»
