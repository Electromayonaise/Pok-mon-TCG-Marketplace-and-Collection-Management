# Prueba con persona: Camila en iPad horizontal (Grupo B)

## 1. Quién soy y qué intenté
- **Persona:** Camila, 29 años, diseñadora gráfica en Bogotá. Colecciona en serio desde hace años: conoce sets, rarezas y condición. Es exigente con lo visual. Domingo por la tarde, en el sofá, con el iPad en horizontal.
- **Dispositivo:** `ipad-landscape` (sesión `persona-ipad`). Look por defecto (oscuro, estilo CRT/VHS morado).
- **Sitio:** local, http://localhost:4173.
- **Tarea:** iniciar sesión con su cuenta; revisar la colección y organizar la carpeta como la tendría en físico (agregar una carta, cambiarla de bolsillo); averiguar cuánto vale la colección en total y su tendencia; ver el historial de precio de una carta que le interese.

## 2. Resultado
**Lo logré en parte (con ayuda), en 25 pasos.**
- Agregar una carta: **sí**.
- Cambiarla de bolsillo: **con ayuda**. Lo hice con el teclado (Espacio y flechas), porque la herramienta de prueba no sabe arrastrar con el dedo. En la carpeta no hay ningún botón para "mover" que se pueda tocar: en el iPad solo queda arrastrar.
- Valor y tendencia: **solo por carpeta**. No hay un total de toda la colección, y la tendencia que me mostró (+1.135 %) está mal.
- Historial de una carta: **sí**, pero desde el Catálogo: tocar una carta en mi carpeta no hace nada.

Recorrido:
1. Abrí el inicio (`shots/persona-ipad/step-01.png`). El portal se ve llamativo y las cartas destacadas se ven bien. Toqué «Ingresar».
2. Inicié sesión y caí en «Cuenta» (`step-03.png`), no en mi colección. Fui a «Mi colección».
3. «Mi colección» (`step-04.png`): 2 carpetas con «Ver valor» cada una. No hay valor total.
4. Abrí «Mi carpeta 151» (`step-05.png`): una carpeta de anillos de dos páginas, de 3 × 4. Me encantó. Toqué a Pikachu para ver su detalle y no pasó nada (`step-06.png`, `step-07.png`).
5. «Agregar carta» → busqué «Gengar» e «Ivysaur»: «No encontramos cartas con ese nombre» (`step-09.png`, `step-10.png`). Con «Pikachu» salieron 4 resultados (`step-11.png`). Elegí el Pikachu ex SIR #238 de Surging Sparks (`step-13.png`). El formulario para agregarlo apareció abajo del todo, fuera de pantalla. Puse lo que pagué y lo agregué; volví a la carpeta con el aviso «Agregaste Pikachu ex a tu colección».
6. Moví el Pikachu ex del bolsillo 8 al 4 con el teclado (`step-17.png`). Mensaje: «Guardamos el nuevo orden de tu carpeta». Funcionó.
7. «Ver valor» (`step-18.png`): $894.167, con un cambio de **+1.135,21 %** en 30 días. Mientras tanto, «el mercado en general» bajó −1,19 %.
8. «Ver historial» (`step-19.png`): la gráfica está rota. No tiene ejes, la línea se monta encima del texto y hay una barra vertical suelta. Con «Ver como tabla» (`step-21.png`) se ve que el valor pasa de $71.353 el 5 dic a $894.167 el 6 dic.
9. En Catálogo abrí Charizard ex (`step-23.png`): la ficha y el historial de precio están bien hechos. En la ficha del Pikachu ex #238, el precio de hace 30 días era $785.420 y su tendencia es **+4,74 %**. Eso confirma que el valor de mi carpeta no contó esa carta en las fechas pasadas.
10. El menú «•••» de la carpeta solo trae «Cambiar nombre» y «Eliminar carpeta», y tapa el título (`step-25.png`).

## 3. Dónde dudé
- **Al iniciar sesión:** esperaba llegar a mi colección (o a un resumen con el valor) y llegué a «Cuenta», que no me sirve para nada aquí.
- **«Mi colección»:** esperaba ver arriba "Tu colección vale $X" y la tendencia. Solo hay «Ver valor» en cada carpeta, y tuve que entrar a cada una.
- **Tocar una carta en la carpeta:** esperaba que se abriera (detalle, precio, condición, mover, quitar). No pasa nada. En el iPad no hay pista de que se puede mantener el dedo y arrastrar.
- **Cambiar de bolsillo:** el texto habla de arrastrar y del teclado («Espacio la levanta»). En un iPad sin teclado esa mitad no me sirve. No hay un "Mover a…" que se pueda tocar.
- **Bolsillos vacíos:** al mover la carta, las demás se corren. No puedo dejar un hueco para una carta que me falta, como en una carpeta de verdad. La página derecha siempre queda vacía, y no puedo poner una carta allí directamente.
- **Buscar Gengar/Ivysaur:** el inicio muestra un Mega Gengar ex, pero no aparece al buscarlo. Me hace dudar de que el catálogo esté completo.
- **Resultados de «Agregar carta»:** las cartas salen enormes, en 2 columnas, y no muestran rareza ni precio. Al elegir una, el formulario aparece abajo, fuera de pantalla, sin desplazarse hasta él. Además, no puedo elegir la condición (NM, LP…), que para mí es clave.
- **«Valor de la colección»:** el título dice "colección" pero es solo una carpeta. Un +1.135 % en un mes me pareció imposible, y efectivamente estaba mal.
- **Historial de valor:** el filtro es distinto al de la página anterior (pastillas de 30 días vs. una lista que viene en 90 días). La gráfica no se entiende.

## 4. Textos confusos
| Texto actual | Por qué confunde | Propuesta |
|---|---|---|
| «Valor de la colección» (en la página de una carpeta) | Es el valor de una carpeta, no de toda la colección | «Valor de Mi carpeta 151» |
| «Tus cartas actuales valían $72.390» | Mi carta nueva no está incluida en ese valor pasado | Contar todas las cartas, o decir «sin contar 1 carta agregada hoy» |
| «Arrastra… Con el teclado, Espacio la levanta, las flechas la mueven…» | En un iPad no hay teclado | En pantallas táctiles: «Mantén el dedo sobre una carta y arrástrala a otro bolsillo» |
| «demo-feed» (fuente del precio) | Parece un nombre técnico | Nombre real de la fuente, p. ej. «TCGplayer (mercado)» |
| «Ordenamos esta publicación por distancia cuando eliges una zona…» | Está en singular y suena a explicación técnica | «Ordenadas por cercanía (si eliges zona) y luego por precio» |
| «+1.135,21 %» vs «+2141,81 %» | Los porcentajes grandes usan separador de miles en una página y en la otra no | Usar siempre el mismo formato |
| «SP 6 DIC 2026» (en el inicio) | No sé qué es «SP» | Quitarlo o decir la hora sin prefijo |
| «2 carpetas, 9 cartas» | Tengo 2 Bulbasaur y 3 Squirtle; ¿son 9 o 12 cartas? | «9 cartas distintas · 12 en total» |

## 5. Hallazgos

### IPD-01: La tendencia del valor de la carpeta está mal (+1.135 %)
- **Pantalla:** /coleccion/rv2c96gt8z4n6y78vt4zxorj/valor y …/valor/historial
- **Dispositivo y look:** ipad-landscape, look por defecto (oscuro CRT)
- **Severidad:** P1
- **Pasos:** agregar a la carpeta una carta cara del catálogo (Pikachu ex #238) → «Ver valor».
- **Qué esperaba y qué pasó:** el texto dice «Lo que valían tus cartas actuales en cada fecha», así que esperaba ver el valor de hace 30 días con el Pikachu ex incluido (~$785.000), con una subida de alrededor del 5 %. En cambio, dice que «valían $72.390» y que hubo un cambio de **+1.135,21 %** (+2.141 % en 90 días). La tabla salta de $71.353 a $894.167 en un día. La ficha de la carta sí tiene su precio de hace 30 días ($785.420), pero la carpeta no lo usa.
- **Captura:** `shots/persona-ipad/step-18.png`, `step-21.png`, `step-23.png`
- **Sugerencia (UX):** calcular el valor pasado con el historial de cada carta que tengo hoy, como promete el texto. Si falta historial, excluir esa carta de la comparación y decirlo. Para una coleccionista, un número así quita confianza en todos los demás.

### IPD-02: La gráfica del historial de valor está rota
- **Pantalla:** /coleccion/rv2c96gt8z4n6y78vt4zxorj/valor/historial
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P1
- **Pasos:** Ver valor → Ver historial.
- **Qué esperaba y qué pasó:** esperaba una gráfica como la de la ficha de una carta, con ejes, fechas y montos. En cambio, aparece una línea sin ejes ni fechas que ocupa solo la mitad derecha, se monta encima del párrafo «Valor de la colección entre…» y termina con una barra vertical suelta.
- **Captura:** `shots/persona-ipad/step-19.png`
- **Sugerencia (UI):** reutilizar el componente de gráfica de la ficha de carta (`step-23.png`), que se ve muy bien: ejes en pesos, fechas abajo, a todo el ancho y con aire debajo del texto.

### IPD-03: No hay valor total de la colección
- **Pantalla:** /coleccion
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2
- **Pasos:** Mi colección.
- **Qué esperaba y qué pasó:** esperaba ver arriba «Tu colección vale $X · ▲ Y % en 30 días». Solo hay «Ver valor» por carpeta, y tengo que sumar a mano.
- **Captura:** `shots/persona-ipad/step-04.png`
- **Sugerencia (UX/UI):** poner un bloque grande con el total y la tendencia junto a «2 carpetas, 9 cartas», que hoy está pequeño a la derecha, y mostrar el valor en cada tarjeta de carpeta. En horizontal sobra espacio para eso.

### IPD-04: En la carpeta, tocar una carta no hace nada, y en táctil no hay forma visible de moverla
- **Pantalla:** /coleccion/rv2c96gt8z4n6y78vt4zxorj
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2 (en la prueba solo pude mover con teclado; arrastrar con el dedo no se pudo comprobar)
- **Pasos:** abrir la carpeta → tocar a Pikachu.
- **Qué esperaba y qué pasó:** esperaba que se abriera un panel con el detalle, el precio, el historial, la cantidad, la condición y opciones para mover a otro bolsillo o carpeta y para quitar. No pasa nada. Las instrucciones hablan de arrastrar y de un teclado que el iPad no tiene.
- **Captura:** `shots/persona-ipad/step-05.png`, `step-07.png`
- **Sugerencia (UX):** al tocar, abrir una hoja lateral (en horizontal hay espacio) con «Ver precio e historial», «Mover a…» (bolsillo o carpeta), «Cambiar cantidad» y «Quitar». Mostrar el texto del teclado solo cuando haya uno.

### IPD-05: No se puede dejar un bolsillo vacío ni usar la página derecha
- **Pantalla:** /coleccion/rv2c96gt8z4n6y78vt4zxorj
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** mover el Pikachu ex del bolsillo 8 al 4.
- **Qué esperaba y qué pasó:** en una carpeta de verdad dejo huecos para las cartas que me faltan (p. ej. el bolsillo #002 para Ivysaur). Aquí las cartas se corren y siempre quedan pegadas desde el primer bolsillo. Las 12 casillas de la página derecha están vacías y no se pueden usar.
- **Captura:** `shots/persona-ipad/step-17.png`
- **Sugerencia (UX):** permitir soltar una carta en cualquier bolsillo vacío, también en la página derecha. Opcional: un modo "master set" que muestre la silueta de la carta que falta en su número.

### IPD-06: Al iniciar sesión llego a «Cuenta», no a mi colección
- **Pantalla:** /ingresar → /cuenta
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2
- **Pasos:** Ingresar con correo y contraseña.
- **Qué esperaba y qué pasó:** esperaba ir a mi colección, o volver a donde estaba. Llegué a una página con mis datos y opciones para vender.
- **Captura:** `shots/persona-ipad/step-03.png`
- **Sugerencia (UX):** redirigir a «Mi colección», o a la página desde la que se pidió el ingreso.

### IPD-07: «Agregar carta»: los resultados son enormes, falta información y el formulario queda fuera de vista
- **Pantalla:** /coleccion/…/agregar
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2
- **Pasos:** Agregar carta → buscar «Pikachu» → Elegir.
- **Qué esperaba y qué pasó:** los resultados ocupan solo la columna izquierda, en 2 columnas de cartas de unos 215 pt de ancho. Al elegir una, el formulario (cantidad, fecha, lo que pagué) aparece debajo de todos los resultados, fuera de pantalla. La columna derecha queda con mucho espacio vacío bajo «Por enlace». Los resultados no muestran rareza (SIR, Double rare…) ni precio. Tampoco hay campo para la condición.
- **Captura:** `shots/persona-ipad/step-11.png`, `step-13.png`
- **Sugerencia (UI/UX):** resultados en una cuadrícula de 4 a 5 columnas a todo el ancho, con rareza y precio de referencia en cada uno. Al elegir, abrir el formulario en un panel fijo a la derecha, o desplazar hasta él. Agregar «Condición» (NM/LP/MP/HP) y «Idioma». Mover «Por enlace» a un enlace secundario («¿No la encuentras? Agrégala por enlace»).

### IPD-08: El buscador no encuentra cartas que el propio sitio muestra
- **Pantalla:** /coleccion/…/agregar
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2
- **Pasos:** buscar «Gengar» (el inicio muestra un Mega Gengar ex) e «Ivysaur» (del set 151).
- **Qué esperaba y qué pasó:** esperaba resultados y salió «No encontramos cartas con ese nombre». Además, el inicio dice «0 cartas para buscar» en «El catálogo, en vivo», mientras el Catálogo dice 18 resultados.
- **Captura:** `shots/persona-ipad/step-09.png`, `step-10.png`, `step-01.png`
- **Sugerencia (UX):** que las cartas de la portada existan en el catálogo, y que el contador del inicio muestre el número real. Puede ser solo un tema de los datos de la demo, pero da mala primera impresión.

### IPD-09: En el iPad, los controles de período y algunos enlaces son pequeños para el dedo
- **Pantalla:** …/valor, /c/… (ficha de carta)
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P2
- **Pasos:** Ver valor → tocar «7 días» / «90 días».
- **Qué esperaba y qué pasó:** las pastillas «7 días · 30 días · 90 días · 1 año» miden unos 28 pt de alto, menos de los 44 pt recomendados para el dedo. Las que no están elegidas tienen poco contraste (gris morado sobre negro). «Ver como tabla» y «Volver a la carpeta» son enlaces de texto sin área de toque extra.
- **Captura:** `shots/persona-ipad/step-18.png`, `step-23.png`
- **Sugerencia (UI):** pastillas de 44 pt o más, con más contraste en las no elegidas. Convertir «Volver…» en un botón o miga de pan con área de toque.

### IPD-10: La página de valor desaprovecha media pantalla
- **Pantalla:** /coleccion/…/valor
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** Ver valor.
- **Qué esperaba y qué pasó:** todo está en la mitad izquierda (el total, los períodos y cuatro datos sueltos) y la mitad derecha está vacía. La gráfica está en otra página.
- **Captura:** `shots/persona-ipad/step-18.png`
- **Sugerencia (UI):** a la izquierda, el total grande con la tendencia; a la derecha, la gráfica, en la misma página. Debajo, la lista de cartas de la carpeta ordenada por valor, con lo que pagué vs. lo que vale hoy. Eso sería "cuánto vale tu colección" de verdad.

### IPD-11: La gráfica de la ficha de carta empieza en $0 y se ve plana
- **Pantalla:** /c/ofq6jvcyr0tlehbzzl3lfxvr (Charizard ex)
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** Catálogo → Charizard ex → Historial de precios.
- **Qué esperaba y qué pasó:** quería ver si sube o baja, pero con el eje de $0 a $40.000 la línea queda casi recta arriba. La tendencia (−1,06 %) está escrita debajo, separada de la gráfica.
- **Captura:** `shots/persona-ipad/step-23.png`
- **Sugerencia (UI):** ajustar el eje al rango de precios, o permitir hacer zoom. Poner la tendencia junto al título de la gráfica, con su color.

### IPD-12: La ficha de una carta no dice si ya la tengo, y la columna de la imagen queda vacía
- **Pantalla:** /c/… (ficha de carta)
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** Catálogo → abrir una carta que está en mi carpeta.
- **Qué esperaba y qué pasó:** esperaba ver «La tienes en Mi carpeta 151 · bolsillo 8», con un botón para agregar otra copia. Solo está «Agregar a lista de deseos». Bajo la imagen de la carta, la columna izquierda queda vacía.
- **Captura:** `shots/persona-ipad/step-23.png`
- **Sugerencia (UX/UI):** debajo de la imagen, un bloque «En tu colección» (carpeta, copias, lo que pagaste vs. hoy) y «Agregar a mi carpeta».

### IPD-13: El menú «•••» de la carpeta tapa el nombre
- **Pantalla:** /coleccion
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** Mi colección → «•••» de Mi carpeta 151.
- **Qué esperaba y qué pasó:** el menú se abre encima del título («MI CARPET…»).
- **Captura:** `shots/persona-ipad/step-25.png`
- **Sugerencia (UI):** abrir el menú hacia abajo o a la derecha del botón. Agregar «Elegir portada» y «Color»: para mí, la portada es parte de armar la carpeta. La de «Promos y extras» no tiene ninguna carta de portada.

### IPD-14: El historial de valor usa otro control de período y otro valor por defecto
- **Pantalla:** …/valor vs …/valor/historial
- **Dispositivo y look:** ipad-landscape, look por defecto
- **Severidad:** P3
- **Pasos:** Ver valor (30 días, en pastillas) → Ver historial.
- **Qué esperaba y qué pasó:** esperaba el mismo período y el mismo control. Llego a una lista desplegable de todo el ancho (~1.100 pt) que viene en «Últimos 90 días», y no hay opción de 7 días.
- **Captura:** `shots/persona-ipad/step-18.png`, `step-19.png`
- **Sugerencia (UI):** usar las mismas pastillas y conservar el período elegido. Mejor aún, unir las dos páginas (ver IPD-10).

## 6. Lo que me gustó
- **La carpeta de anillos de dos páginas** es preciosa y se siente como mi carpeta física: bolsillos, anillos, el «×2/×3» de las copias y la opción de bolsillos por página (2×2 a 5×5).
- **La ficha de carta:** imagen grande, rareza, ilustrador, cómo se pasa de dólares a pesos (con la TRM y la fecha) y una gráfica de historial limpia, con ejes.
- Los mensajes de confirmación son claros: «Agregaste Pikachu ex a tu colección», «Guardamos el nuevo orden de tu carpeta».
- Poder anotar «lo que pagué» y la fecha en que conseguí la carta.
- El estilo retro morado tiene personalidad; las imágenes de las cartas lucen bien sobre el fondo oscuro.

## 7. Calificación general
**6/10** para esta tarea en iPad horizontal.

> "La carpeta se ve divina, igualita a la de verdad, pero en el iPad no sé bien cómo mover las cartas, y me dijo que mi colección subió 1.000 % en un mes… ojalá fuera cierto. Para ver precios de una carta, buenísima."
