# Prueba de usabilidad con una persona: coleccionista casual (CAS)

## 1. Quién soy y qué intenté

- **Persona:** Sebastián, 16 años, de Cali. Colecciona Pokémon por diversión y juega Pokémon GO. Se sabe todos los personajes, pero no sabe qué es un "set", una "rareza" ni la "condición" de una carta. Es impaciente: si algo tarda o no lo entiende, se va.
- **Dispositivo:** `phone-small` (Android barato, pantalla pequeña). Look por defecto (oscuro, morado, letra de máquina de escribir). No lo cambié.
- **Sitio:** producción, https://tezg-frontend.vercel.app. Sin cuenta y sin enviar formularios.
- **Tarea:** un amigo le dijo que su Charizard "vale una fortuna". Quiere encontrar su carta y saber cuánto vale más o menos. No sabe de qué set es; solo que es un Charizard "con fondo brillante". Si ve que alguien vende o le podría comprar cartas, quiere entenderlo también.

## 2. Resultado

**¿Lo logré?** Sí, pero con dudas. Encontré un precio en pesos para dos Charizard "brillantes" (uno dorado de $1.662.278 y uno plateado de $299.853), pero no estoy 100 % seguro de cuál es el mío ni de si alguien me pagaría eso. Nadie vende ni compra en el sitio todavía.

**Pasos:** 20 llamadas con acciones. Tuve el primer precio en el paso 5 y la carta que creo que es la mía en el paso 13. Lo demás fue la parte de vender y comprar, y revisar la página de inicio.

**Recorrido:**
1. **Inicio** (`shots/persona-casual/step-01.png`): título grande "Tu colección Pokémon TCG, en pesos". Toqué **[Explorar el catálogo]**: era lo más obvio.
2. **Catálogo** (`step-02.png`): hay un buscador con "Ej.: Charizard" de ejemplo, ¡perfecto! Abajo hay muchos filtros (Tipo, Idioma, Colección) que no entiendo. Las primeras cartas son japonesas.
3. **Busqué "charizard"** (`step-03.png`): 60 resultados. El primero no tiene foto, solo un recuadro punteado con letras japonesas. Para ver las cartas tuve que bajar una pantalla entera de filtros.
4. **Resultados** (`step-04.png`): las cartas se ven bien grandes, pero no tienen precio. Vi una toda dorada y pensé "esa es la brillante".
5. **Detalle de la dorada, Mega-Charizard Y ex #294** (`step-05.png`): ¡precio grande! **$1.662.278 COP**. Wow. Debajo dice "Mega Hyper Rare", que no sé qué es.
6. **Bajé** (`step-06.png`): una tabla con "€436,83 × 1,0801 USD/EUR (BCE…)" y "TRM". No entendí nada de eso.
7. **Historial** (`step-09.png`): un gráfico vacío con una rayita al final. "Sin tendencia" y "Sin precio al inicio del período". ¿Está roto?
8. **Publicaciones** (`step-07.png`): "Nadie la está vendiendo ahora. Puedes agregarla a tu lista de deseos." No veo ningún botón para agregarla.
9. **Probé "charizard brillante"** (`step-10.png`): 0 resultados, con el mensaje "Ninguna carta coincide con estos filtros". Yo no puse filtros.
10. **Volví a "charizard" y toqué Español** (`step-11.png`, `step-12.png`): 23 resultados. Ahí vi la **Charizard ex #223** con el fondo plateado brillante. ¡Esa se parece a la mía!
11. **Detalle de la #223** (`step-13.png`): **$299.853 COP**, "Special illustration rare". Ya tengo una idea: unos 300 mil pesos, no "una fortuna" de millones.
12. **Cerca de ti** (`step-14.png`, `step-15.png`): la ciudad estaba en Bogotá y la cambié a Cali. "Ninguna publicación coincide con estos filtros dentro de 25 km".
13. **Subí la distancia a 300 km** (`step-16.png`): sigue vacío, y el botón ahora dice "[Ampliar a 300 km]", que es lo que ya tengo puesto.
14. Volví al inicio para mirar el contador "El catálogo, en vivo" (`step-20.png`). Muestra 16.068 cartas cuando llegas a esa parte.

## 3. Dónde dudé

| Momento | Qué esperaba | Qué encontré |
|---|---|---|
| Resultados de "charizard" (step-03/04) | Ver de una vez cuánto vale cada Charizard para encontrar el más caro o el mío | Ningún precio en la lista. Tuve que abrir las cartas una por una. |
| Primer resultado (step-03) | La foto de la carta | Un recuadro vacío con "リザードン (Charizard), 30th CELEBRATION #137" |
| Primera pantalla del catálogo (step-03) | Los resultados apenas busco | Toda la pantalla ocupada por filtros; las cartas empiezan abajo |
| Buscar "charizard brillante" (step-10) | Que me mostrara los Charizard holo o con brillo | 0 resultados, y un mensaje que habla de "filtros" que yo no puse |
| Etiqueta de rareza (step-05, step-13) | Saber si mi carta es "de las buenas" | "Mega Hyper Rare", "Special illustration rare": inglés técnico, sin explicación |
| "Cómo se calcula" (step-06) | Un precio y ya | Euros, dólares, BCE, TRM, multiplicaciones. Ocupa media pantalla. |
| "Precio de referencia" (step-05) | Saber cuánto me darían a mí | No dice si es lo que pagan en Colombia, ni para qué estado de la carta. Cardmarket no me dice nada. |
| Historial de precios (step-09) | Ver si sube o baja | Un gráfico vacío con una sola rayita: parece roto |
| "Puedes agregarla a tu lista de deseos" (step-07) | Un botón para hacerlo | No hay ningún botón |
| ¿Quién me compra? (step-14/16) | Algo como "vende tu carta" o "tiendas que compran" | Solo "publicaciones" vacías. No entendí si alguien compra cartas. |
| "Ampliar a 300 km" estando ya en 300 km (step-16) | Que el botón ampliara la búsqueda | El botón repite lo que ya está puesto |

## 4. Textos confusos

| Texto actual | Por qué confunde a Sebastián | Propuesta |
|---|---|---|
| "Mega Hyper Rare", "Special illustration rare" | Está en inglés y no dice si es bueno | "Ilustración especial (muy buscada)" o "Dorada súper rara", con un "?" que explique |
| "Cardmarket (todos los idiomas)" | No sabe qué es Cardmarket | "Precio promedio en Cardmarket, una tienda europea grande" |
| "€436,83 × 1,0801 USD/EUR (BCE, 4 dic 2026)…", "TRM" | Jerga financiera | Esconderlo en un desplegable: "¿Cómo pasamos de euros a pesos?" |
| "Precio de referencia" | No queda claro si es lo que le pagarían | "Más o menos esto pagan por ella (en buen estado)" |
| "Sin tendencia" / "Sin precio al inicio del período" | Parece un error | "Aún no tenemos suficientes días de precios. Vuelve pronto para ver si sube o baja." |
| "Ninguna carta coincide con estos filtros" (búsqueda sin filtros) | Él no puso filtros | "No encontramos «charizard brillante». Prueba solo con el nombre: «charizard»." |
| "Ninguna publicación coincide con estos filtros dentro de 25 km" | No dice que el sitio todavía no tiene vendedores | "Todavía nadie publica cartas cerca de Cali. ¿Tienes cartas? Sé el primero." |
| "[Ampliar a 300 km]" (estando en 300 km) | Repite lo mismo | Ocultar el botón o cambiarlo por "Ver todo el país" |
| "Tipo: Todo / Cartas / Sellados" | "Sellados" no le dice nada | "Cartas sueltas / Sobres y cajas cerradas" |
| "Colección" (filtro con nombres en inglés y japonés) | No sabe de qué set es; la lista es enorme | "Expansión (si la sabes)", más una pista: "el símbolo pequeño abajo de la carta" |

## 5. Hallazgos

### CAS-01: La lista de resultados no muestra precios
- **Pantalla:** https://tezg-frontend.vercel.app/catalogo?q=charizard
- **Dispositivo y look:** phone-small, look por defecto (oscuro).
- **Severidad:** P2
- **Pasos:** Catálogo, buscar "charizard" y bajar.
- **Esperaba / pasó:** Esperaba ver cuánto vale cada Charizard en la lista. No aparece ningún precio, así que hay que abrir 60 cartas una por una. Una persona impaciente se va.
- **Captura:** `shots/persona-casual/step-04.png`
- **Sugerencia (UX + UI):** poner el precio de referencia en pesos debajo del nombre de cada tarjeta, en letra grande y clara, y ofrecer "Ordenar por: más caras primero".

### CAS-02: Buscar como habla la gente ("charizard brillante") da 0 resultados, y el mensaje habla de filtros
- **Pantalla:** https://tezg-frontend.vercel.app/catalogo?q=charizard+brillante
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Catálogo, escribir "charizard brillante" y Enter.
- **Esperaba / pasó:** Esperaba ver los Charizard holo o con brillo. Salen 0 resultados y el mensaje "Ninguna carta coincide con estos filtros", aunque no puse filtros. El botón "[Quitar filtros]" no le sirve.
- **Captura:** `step-10.png`
- **Sugerencia (UX):** si una palabra no está en ningún nombre, buscar con el resto y avisar ("Mostramos resultados para «charizard»"). A futuro, un filtro visual de acabado: normal, brillante (holo), dorada, ilustración completa. Que el mensaje vacío hable de la búsqueda y no de filtros cuando no hay ninguno.

### CAS-03: La rareza aparece en inglés técnico, sin explicación
- **Pantalla:** /c/echstkceb882y61dyjamtqdu (Mega-Charizard Y ex #294) y /c/x6ki5b0mlokhik6aqcrp33ma (Charizard ex #223)
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir cualquier carta rara.
- **Esperaba / pasó:** Esperaba saber si su carta es "de las buenas". Ve las etiquetas "Mega Hyper Rare" y "Special illustration rare", que no entiende.
- **Captura:** `step-05.png`, `step-13.png`
- **Sugerencia (UX + UI):** traducir la rareza y agregar un ícono "?" con una línea simple ("Ilustración especial: el dibujo ocupa toda la carta; son de las más buscadas"). Se puede usar color o estrellas para indicar lo rara que es.

### CAS-04: "Cómo se calcula" es jerga y ocupa media pantalla en un celular pequeño
- **Pantalla:** /c/x6ki5b0mlokhik6aqcrp33ma
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir una carta y bajar una pantalla.
- **Esperaba / pasó:** Esperaba un precio y listo. Encuentra "€78,80 × 1,0801 USD/EUR (BCE…)", "COP/USD (TRM…)" y un título duplicado ("PRECIO EN CADA PLATAFORMA" y justo debajo "Precio de Charizard ex #223 en cada plataforma").
- **Captura:** `step-06.png`, `step-13.png`
- **Sugerencia (UI):** dejar solo el precio en pesos y la fecha. Meter la fórmula en un desplegable "¿Cómo pasamos de euros a pesos?" y quitar el subtítulo repetido.

### CAS-05: El precio no explica qué significa para quien tiene la carta
- **Pantalla:** /c/x6ki5b0mlokhik6aqcrp33ma
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir una carta y leer "Precio de referencia".
- **Esperaba / pasó:** Sebastián quiere saber "¿cuánto me dan por la mía?". El sitio dice "$299.853 COP · Cardmarket (todos los idiomas)", sin decir que es un promedio europeo, para qué estado de la carta es, ni que en Colombia podría ser distinto. Él se queda con que "le pagan 300 mil".
- **Captura:** `step-13.png`
- **Sugerencia (UX):** una frase corta bajo el precio: "Promedio de lo que pagan en Europa por esta carta en buen estado. Si está rayada o doblada, vale menos."

### CAS-06: Historial de precios: el gráfico con un solo punto parece roto
- **Pantalla:** /c/echstkceb882y61dyjamtqdu
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir una carta y bajar a "Historial de precios".
- **Esperaba / pasó:** Esperaba ver si el precio sube o baja. Encuentra un gráfico vacío con una barra vertical pegada al borde derecho, más "Sin tendencia" y "Sin precio al inicio del período".
- **Captura:** `step-09.png`
- **Sugerencia (UX + UI):** con menos de 2 precios, no dibujar el gráfico. Mostrar en su lugar: "Empezamos a seguir este precio el 5 dic. En unos días verás si sube o baja."

### CAS-07: Invita a la "lista de deseos" pero no hay botón
- **Pantalla:** /c/echstkceb882y61dyjamtqdu (sección Publicaciones)
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir una carta y bajar hasta el final.
- **Esperaba / pasó:** Lee "Puedes agregarla a tu lista de deseos" y busca el botón. No hay ninguno en la página (sin cuenta).
- **Captura:** `step-07.png`
- **Sugerencia (UX):** poner el botón "Agregar a mi lista de deseos". Sin cuenta, que lleve a "Crea tu cuenta para guardarla". Agregar al lado "¿Tienes esta carta? Publícala".

### CAS-08: "Cerca de ti" vacío: no explica que aún no hay vendedores, y "Ampliar a 300 km" no hace nada
- **Pantalla:** https://tezg-frontend.vercel.app/cerca?ciudad=cali&radio=300
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Cerca de ti, Ciudad = Cali, Distancia = 300 km.
- **Esperaba / pasó:** Esperaba ver gente o tiendas que venden o compran. Encuentra "Ninguna publicación coincide con estos filtros dentro de 300 km" y un botón "[Ampliar a 300 km]" igual a lo que ya está puesto. Además, la ciudad por defecto era Bogotá, no Cali.
- **Captura:** `step-14.png`, `step-16.png`
- **Sugerencia (UX):** en el máximo, ocultar el botón o cambiarlo por "Ver en todo el país". Si no hay nada en ninguna parte, decirlo claro ("Todavía nadie ha publicado cartas") y ofrecer "Publica la tuya". Recordar o sugerir la ciudad según la ubicación.

### CAS-09: En "Cerca de ti", el subtítulo queda encima del mapa decorativo y se lee mal
- **Pantalla:** https://tezg-frontend.vercel.app/cerca?ciudad=cali
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Abrir Cerca de ti.
- **Esperaba / pasó:** Esperaba leer de qué se trata la página. Las líneas del mapa topográfico cruzan el texto morado "Publicaciones ordenadas por distancia desde Cali" y cuesta leerlo en pantalla chica.
- **Captura:** `step-15.png`
- **Sugerencia (UI):** poner un fondo sólido o semitransparente detrás del texto, o bajar la opacidad del mapa en esa zona, y aclarar el color del subtítulo.

### CAS-10: Una carta sin imagen aparece de primera en los resultados
- **Pantalla:** https://tezg-frontend.vercel.app/catalogo?q=charizard
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P2
- **Pasos:** Catálogo y buscar "charizard".
- **Esperaba / pasó:** Esperaba ver primero un Charizard que reconozca. El primer resultado es un recuadro punteado sin foto, con letras japonesas ("リザードン… 30th CELEBRATION #137"). En el catálogo sin búsqueda, las primeras cartas también son japonesas.
- **Captura:** `step-03.png`, `step-02.png`
- **Sugerencia (UX):** mandar al final las cartas sin imagen y mostrar primero las cartas en español y en inglés para usuarios de Colombia. En el recuadro vacío basta con una silueta de carta y "Sin foto".

### CAS-11: Los filtros ocupan toda la primera pantalla en un celular pequeño
- **Pantalla:** https://tezg-frontend.vercel.app/catalogo?q=charizard
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P3
- **Pasos:** Buscar cualquier cosa.
- **Esperaba / pasó:** Esperaba ver las cartas apenas busca. Tipo, Idioma y Colección llenan la pantalla, y los resultados empiezan abajo del todo.
- **Captura:** `step-03.png`
- **Sugerencia (UI):** dejar visible solo el buscador y un botón "Filtros (0)" que abra el resto.

### CAS-12: No hay un camino claro para "quiero vender o que me compren mi carta"
- **Pantalla:** /c/x6ki5b0mlokhik6aqcrp33ma y /cerca
- **Dispositivo y look:** phone-small, por defecto.
- **Severidad:** P3
- **Pasos:** Ver el precio de una carta y buscar cómo venderla.
- **Esperaba / pasó:** Tras ver que vale 300 mil, Sebastián busca "vender esta carta" en la página de la carta y no lo encuentra. "Cerca de ti" solo muestra publicaciones de otros. El "Publicar una carta" de la página de inicio queda muy abajo y no lo vio durante la tarea.
- **Captura:** `step-13.png`, `step-16.png`
- **Sugerencia (UX):** en la ficha de la carta, un botón "¿Tienes esta carta? Véndela o cámbiala", con una explicación corta de cómo funciona.

## 6. Lo que me gustó

- El buscador con "Ej.: Charizard": justo lo que yo iba a escribir.
- Las cartas se ven grandes y bonitas, y así reconocí la mía por la foto aunque no sé el set.
- En la ficha, el precio en pesos sale enorme y claro arriba. No tuve que convertir dólares.
- La fecha del precio da confianza.
- La página carga rápido en el celular.

## 7. Calificación general

**6/10** para esta tarea en un celular pequeño. Encontré mi Charizard y un precio en pesos en pocos toques gracias a las fotos. Pero no supe si de verdad me pagarían eso, no entendí las palabras de rareza ni la fórmula, el historial parecía roto y no hay nadie que compre o venda todavía.

> "Parce, ahí puedes buscar tu carta y te sale en pesos cuánto vale, pero nadie vende nada todavía y hay cosas en inglés que no se entienden. La mía vale como 300 lucas, no una fortuna."
