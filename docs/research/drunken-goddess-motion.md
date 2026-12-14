# Movimiento de personajes en *Drunken Goddess Reflux* — análisis (14 dic 2026)

Referencia pedida por el propietario para dar vida a los Pokémon de UNITE Spin. Se estudian
**principios y técnicas** de movimiento; no se copia ni se descarga nada del juego (personajes,
dibujos, cuadros, código ni audio).

## Fuentes y límites

| Fuente | Qué aportó |
|---|---|
| Tráiler de presentación oficial, canal de Alliance Arts en YouTube (`youtube.com/watch?v=SRFDW2Pm9nk`, 1:15) | Plano y cámara, ritmo del montaje, transiciones, créditos («3D Environment», arte de fondo) |
| Recopilación de las animaciones de Femme bebiendo (`youtube.com/watch?v=klgRSFMFaHQ`, 3:41, subida por un fan; acredita las animaciones a odyk) | Estados y reacciones del personaje durante la partida |
| TechRadar, nota de prensa en Gamespress, ficha de fans en meowdb | Perspectiva en primera persona, «nivel de embriaguez», reglas que cambian cada 3 vasos, diseño y animación de odyk |
| Página de Steam (app 4150720) | **No consultada**: tiene verificación de edad y no se eludió |

Método: cuadros de los dos vídeos dibujados en un lienzo con el reproductor en pausa (hojas de
contacto de 9 cuadros, saltos de 0,3 s a 3,8 s), revisados a mano. Los vídeos se ven a 480p: los
detalles finos de la cara (pestañeos, respiración) **no se pueden confirmar** a esa resolución y
se marcan como no verificados. Las fuentes escritas no describen la animación.

## Lo observado

### Técnica de render

- **Personaje 2D dibujado a mano, cuadro a cuadro**, sobre un **bar en 3D** (los créditos citan
  un equipo de «3D Environment»). Es un 2,5D: la cámara apenas se mueve y el personaje es plano.
- Animación **limitada, pose a pose**: el personaje se queda **quieto en una pose** (0,5–1 s) y
  salta a la siguiente en **2–3 cuadros**. No hay interpolación suave de malla tipo Live2D. Lo
  «vivo» sale del contraste entre poses mantenidas y cambios bruscos.
  - Ejemplo: a 95,5–96,4 s, Femme está desplomada sobre la barra (pose mantenida). A 96,7 s se
    incorpora de golpe con el pelo abierto, y a 97,0–97,9 s cae hacia atrás pataleando.

### Cuerpo

- **Inclinación de cabeza alternada** en reposo: de un lado con los ojos muy abiertos, del otro con
  los ojos cerrados y sonriendo (0,3 s frente a 1,5 s).
- **Squash & stretch extremo** en los golpes: se deforma en una masa redonda (50 s), se estira a lo
  ancho de la barra (122 s) y se «derrite» en un charco (170 s).
- **Pérdida de equilibrio cómica**: se desploma sobre la barra o cae hacia atrás con las piernas
  por encima del mostrador.
- **Inercia (follow-through) del pelo**: al incorporarse, el pelo se abre y llega después que el
  cuerpo.
- **Las manos actúan**: sujeta el vaso con las dos manos y bebe inclinada hacia atrás.

### Cara

- **La mirada sigue al objeto importante**: los ojos van al vaso que le ofrece la mano del jugador
  (0,3–1,8 s).
- **Cambios de expresión instantáneos**: ojos abiertos ↔ cerrados, sonrisa ↔ mueca. Son dibujos
  distintos, no una transición.
- **Al recibir el golpe del trago**: cara girada y ojos apretados, con un número «−3» que salta
  (24,6–25,0 s).
- Pestañeo y respiración: **no verificados** a esta resolución.

### Cámara y escena

- **Primera persona** al otro lado de la barra; Femme en plano medio, centrada; marcador a la
  derecha (FEMME / YOU).
- La **mano del jugador** entra en cuadro con el vaso y da profundidad: el vaso en primer plano
  aparece enorme.
- En los impactos: **acercamientos** y **sacudidas con inclinación** de cámara. En el montaje:
  transiciones con **glitch / datamosh** y marcos tipo pantalla CRT.
- Los tres vasos con «?» encima: el azar está siempre a la vista.

### Estados que aparecen de verdad

Aparecen: reposo con alternancia de poses, mirada al objeto, beber, recibir el trago (golpe),
mareo o desplome, recuperación brusca y caída hacia atrás. **No** se vieron como estados propios:
respiración visible, enfado sostenido ni cansancio.

## Técnicas identificadas → cómo se usan en UNITE Spin

| En el juego | En UNITE Spin (rig de personajes) | Por qué así |
|---|---|---|
| Poses mantenidas + cambios en 2–3 cuadros | Reacciones escritas como poses clave con *hold* y transiciones de 60–120 ms (`moves.ts`); opción «a dos» a 12 poses/s en el laboratorio | El arte de UNITE es una sola imagen por Pokémon: no hay dibujos alternativos, así que se reproduce el *ritmo*, no los dibujos |
| Squash & stretch extremo | Malla deformable con conservación del área (`lattice.ts`), con un muelle elástico encima | Funciona con cualquiera de los 102 Pokémon sin tocar su arte |
| Mareo y pérdida de equilibrio | Reacción «tipsy»: vaivén circular que se apaga, al salir de debajo del vaso | Enlaza con la ruleta de vasos que ya tiene la máquina |
| Inercia del pelo | Canal `lag`: la parte alta se retrasa respecto a la velocidad del cuerpo (muelle poco amortiguado) | Orejas, colas y llamas de los Pokémon hacen de pelo |
| La mirada sigue al objeto | Mirada: los Pokémon miran el rodillo que frena, el siguiente que se revela o el puntero. La cabeza va primero y el torso la sigue | Une a los personajes con lo que pasa en la máquina |
| Golpe del trago (cara girada) | «flinch»: al revelarse un vecino, la cabeza gira hacia él y el cuerpo retrocede | Reacción a un acontecimiento, no un bucle |
| Cámara: acercamiento y sacudida | Se mantiene lo que ya existía: rebote de la tarjeta al revelar y brillo de la máquina con el más fuerte. Sin sacudida de pantalla | La pantalla es una herramienta: sacudirla molesta y empeora la accesibilidad |
| Glitch / datamosh | **No se usa** | Coste de GPU, y es un rasgo de identidad del juego |
| Dibujos alternativos de la cara | **No es posible**: el arte no tiene párpados ni bocas separados. El pestañeo se sustituye por un cabeceo breve a intervalos variables | No se redibujan ni se recortan las ilustraciones oficiales |

## Qué no se hizo y por qué

- No se usó ningún recurso del juego: ni el personaje, ni sus dibujos, ni cuadros, ni su música.
- No se eludió la verificación de edad de Steam.
- No se recortaron los Pokémon en partes (ojos, brazos). Haría falta separar a mano 102
  ilustraciones oficiales: es un trabajo enorme y supone alterar arte con licencia ajena. El rig
  deforma la imagen entera con pesos por altura, como un deformador de malla de Live2D.
