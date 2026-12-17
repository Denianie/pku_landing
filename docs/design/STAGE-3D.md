# Decorado 3D del escenario (15 dic 2026)

Petición del propietario: implementar el punto 3 de la propuesta de personajes (decorado 3D con los
Pokémon como láminas 2D dentro). Lo argumentó así: el 3D de personajes se puede reutilizar después
del cierre de Pokémon UNITE. Por eso esto queda como un motor reutilizable, y no como un adorno
atado al juego.

## Qué es

Detrás de cada modo hay una maqueta 3D original, generada por código con primitivas de three.js:

- no usa modelos descargados ni texturas;
- no tiene nada que licenciar aparte de la propia librería (MIT);
- los Pokémon siguen siendo el arte 2D con su rig, delante del decorado («2.5D»).

| Pieza           | Qué es                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Podio**       | Un disco fino bajo el Pokémon central, del color del modo, con borde blanco y la cara inferior más oscura. Su centro superior coincide con la sombra del Pokémon (`STAND` = 720, 690 en el marco de diseño). |
| **Equilibrado** | Pares de esferas, cápsulas y cubos colocados en espejo, que flotan a la vez.                                                                                                                                 |
| **Caos total**  | Sólidos variados (tetraedro, octaedro, toro, cono…) que dan vueltas, cada uno a su ritmo.                                                                                                                    |
| **Meta**        | Cinco columnas hexagonales con los colores de los roles, de la más alta a la más baja (una por rol, como una clasificación), más cubos.                                                                      |

Sombreado _toon_ de tres tonos para que case con las placas planas en pastel. Las figuras se colocan
por encima y por debajo de la franja de la palabra gigante (que se dibuja encima del lienzo), nunca
dentro de la caja del Pokémon central (lo comprueba `tests/unit/stage3d.test.ts`).

## Cómo encaja en la página

- **Una capa nueva** en cada placa (`[data-layer="scene"]`, primera hija de `.stage-slide`): por
  encima del color plano y por debajo de la palabra, las sombras y los Pokémon. React la deja vacía;
  el módulo mete ahí un único lienzo WebGL.
- **Cámara alineada con el marco** (`fitCamera`, `layout.ts`): las unidades del mundo son los píxeles
  de diseño (1440 × 900). Una cámara en perspectiva, de frente, hace coincidir el plano z = 0 con el
  marco en cualquier tamaño de ventana. Así el podio cae exactamente bajo los pies del Pokémon y el
  decorado se extiende hasta los bordes del escenario.
- **Paralaje real**: la cámara se desplaza con el puntero exactamente lo que se mueve la capa del
  Pokémon central (16 px de diseño). El podio acompaña al Pokémon y las figuras lejanas se mueven
  menos.
- **Cambio de modo con el barrido**: la placa saliente se queda con una copia fija de su decorado
  (`snapshot`, un lienzo 2D) y el lienzo vivo pasa a la placa entrante. Allí su decorado entra
  escalonado (podio que sube y aterriza con un aplastamiento, figuras con rebote) cuando llega la
  placa, al 45 % del barrido.
- **Tocar al Pokémon central** hace rebotar el podio.

## Fuera del hilo principal: worker y OffscreenCanvas

La primera versión dibujaba en el hilo principal y Lighthouse de escritorio lo penalizó. En 3
rondas alternadas, la puntuación de rendimiento fue 88, 73 y 90 con 3D, frente a 99, 98 y 87 sin
él; el tiempo de bloqueo fue de 218–580 ms con 3D, frente a 16–261 ms sin él.

Las tareas largas eran tres: evaluar three.js, crear el primer contexto WebGL de la página y
compilar los shaders. El contexto cuesta 100–400 ms una sola vez mientras arranca el proceso de la
GPU, incluso con la GPU real (ANGLE sobre Direct3D 11, Intel UHD 620).

Ahora todo el 3D vive en un worker (`stage3d.worker.ts`) que dibuja en un `OffscreenCanvas`. En la
página queda solo el `<canvas>`, que muestra los cuadros del worker, y un módulo de 2,3 KB gzip.

**El worker hace**:

- evaluar three.js;
- crear el contexto;
- compilar los shaders (`compileAsync`);
- dibujar cada cuadro;
- su propio regulador de cuadros.

**La página hace**:

- leer las medidas sin forzar la maquetación (con un `IntersectionObserver`);
- enviar el paralaje del puntero (los mismos `--mx` y `--my` que usan las capas 2D);
- enviar el modo;
- decidir cuándo dibujar o pausar;
- mover el lienzo en el barrido.

En el barrido, el lienzo vivo espera en la placa saliente hasta que el worker manda una copia fija
(un `ImageBitmap`), como mucho 150 ms. Entonces la placa saliente se queda con la copia y el lienzo
pasa a la placa entrante.

Sin `OffscreenCanvas`, workers de módulo o WebGL2, el escenario se queda en 2D.

## Cuándo se carga, se pausa y se aparta

| Situación                                             | Comportamiento                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carga                                                 | El worker (`stage3d.worker-*.js`, 549 KB, ~138 KB gzip) y un módulo de 4,8 KB (2,3 KB gzip), nunca en la carga inicial. Se piden cuando la página ha cargado y está ociosa (`load` + 1,2 s + `requestIdleCallback`), y nunca durante un giro: si hay uno, esperan a que termine. |
| Giro de la máquina                                    | Pausa: no dibuja ni un cuadro (prioridad 1).                                                                                                                                                                                                                                     |
| Escenario fuera de pantalla o pestaña oculta          | Pausa.                                                                                                                                                                                                                                                                           |
| 14 s sin actividad del visitante                      | Se duerme en su último cuadro, como el rig.                                                                                                                                                                                                                                      |
| Cuadros lentos                                        | Regulador: mediana > 26 ms durante 1,5 s → baja a resolución 1×; si sigue lento, se apaga para la visita con un fundido. El escenario 2D está completo sin él.                                                                                                                   |
| Movimiento reducido, móviles y equipos de ≤ 4 núcleos | No se carga (`scene3dAllowed`). `?3d=1` lo fuerza, `?3d=0` lo quita (comparaciones A/B, informes de fallos).                                                                                                                                                                     |
| Sin WebGL2                                            | No se crea; queda el 2D.                                                                                                                                                                                                                                                         |

Estado visible para pruebas: `.stage[data-scene]` = `live` · `paused` · `asleep` · `off`. Con
`?debug`, `window.__STAGE3D__` expone `state`, `frames`, `ratio`, `mode` y
`window.__STAGE3D_BOOT__` el rastro del arranque (incluidos los ms de contexto y compilación del
worker).

## Archivos

- `src/features/stage3d/layout.ts`: motivos por modo, cámara, colores y curvas. Sin three.js; con
  pruebas unitarias.
- `src/features/stage3d/scene.ts`: la escena three.js (podio, figuras, luces, rampa toon,
  `drawNow`, `stand`). No usa el DOM.
- `src/features/stage3d/stage3d.worker.ts`: el worker (contexto, compilación, bucle de dibujo,
  regulador, copias fijas para el barrido).
- `src/features/stage3d/flags.ts`: si se permite cargar. Va en el paquete principal, sin three.js.
- `src/components/hero/stage3d.ts`: conexión con la página (lienzo, medidas sin forzar la
  maquetación, puntero, cuándo dibujar, barrido). No importa three.js.
- `src/components/hero/HeroStage.tsx`: capa `scene`, arranque diferido y avisos de barrido y montaje.

## Medido (15 dic 2026, build de producción, Chrome headless con GPU real Intel UHD 620)

- **Arranque, versión con worker**: en el hilo principal ya no hay tareas largas al arrancar el 3D.
  En el worker, el contexto cuesta 177–474 ms y la compilación 67–697 ms. La versión anterior, en el
  hilo principal, dejaba tareas de 275–362 ms.
- **Giros** (3 rondas alternadas, con `?3d=0` como control; el 3D en pausa durante los giros):

  |                                    | Con 3D | Sin 3D |
  | ---------------------------------- | ------ | ------ |
  | Primer giro (a los 3,5 s): cuadros | 238    | 242    |
  | Primer giro: p95                   | 21 ms  | 26 ms  |
  | Segundo giro: cuadros              | 272    | 271    |

- **Escenario en pantalla** (5 s moviendo el puntero): mediana de 16,7 ms entre cuadros en ambos
  casos, p95 de 17,0 ms con 3D, 0 tareas largas. A los 16 s sin actividad pasa a `asleep` y dibuja
  0 cuadros.
- **Lighthouse de escritorio**: 4 rondas alternadas, movimiento completo forzado.

  |                   | Con 3D (worker)     | Sin 3D               |
  | ----------------- | ------------------- | -------------------- |
  | Rendimiento       | 69, 72, 98, 98      | 94, 78, 98, 94       |
  | Tiempo de bloqueo | 961, 614, 26, 15 ms | 163, 445, 85, 181 ms |

  En las dos primeras rondas con 3D, el 3D no llegó a cargarse dentro de la medición: esas cifras
  son ruido de la máquina, que también se ve en las rondas sin 3D. En las dos en que sí se cargó, el
  bloqueo fue de 26 y 15 ms. La versión anterior, en el hilo principal, daba 88, 73 y 90 con 3D
  (bloqueo de 218–580 ms), frente a 99, 98 y 87 sin él.

## Figuras 3D de Pokémon: relieves del render oficial (16 dic 2026)

El propietario pidió los Pokémon en 3D. Un primer Psyduck modelado a mano con primitivas no se
parecía al arte, y el propietario lo rechazó. Entonces eligió el **relieve del arte oficial**:

- **Qué es** (`characters/relief.ts`): el render oficial de UNITE (`public/pokemon/<id>.webp`) se
  infla a partir de su silueta como un globo: la altura es √u, donde u resuelve la ecuación de
  Poisson ∇²u = −1 dentro de la silueta, con u = 0 fuera.
  - La sección es redonda: un disco de radio R da una media esfera de altura R/2 y una tira de
    medio ancho a, un medio cilindro de altura a/√2. La barriga es una cúpula y las partes finas
    (brazos, pelo, cola) siguen finas.
  - Donde se unen dos partes (el pico y la cabeza de Psyduck) la altura cambia sin escalones.
  - **Por qué Poisson** (16 dic 2026): el primer perfil usaba el grosor local (√(d·(2T − d)), con T
    el radio del círculo más grande que cabe en la silueta). T saltaba donde se tocaban los
    círculos de dos partes, y ese salto era una pared de 67° a lo largo del pico. La luz de
    contorno la aclaraba y la inclinación comprimía la textura: el propietario la veía como una
    parte transparente del pico. Con Poisson no queda ninguna pendiente interior de más de 65°
    (antes, 227 celdas). Lo vigila una prueba unitaria (cabeza con pico ancho, sin pliegue).
  - La propia imagen es su superficie. De frente es exactamente el arte oficial; gana profundidad,
    luz y paralaje.
  - **Bordes** (16 dic 2026): el borde suave del arte (rampa de 2–3 px) se mezcla con
    transparencia, como la imagen 2D. Antes se cortaba con un umbral (alphaTest 0,04 con
    alpha-to-coverage) y el contorno salía dentado: el propietario lo vio pixelado. El color del
    borde se extiende 8 px hacia los píxeles vacíos (`bleed`) para que el filtrado no traiga un
    reborde negro. La malla conserva toda celda a una celda del arte, para no recortar puntas
    finas (pelo, dedos) en escalera.
  - No tiene espalda, así que nunca gira más de ~0,32 rad.
- **Tamaño**: el mismo que la pieza 2D central (`CENTER.w`, 460 px de diseño, arte contenido). El
  podio lo lleva en cada cuadro (`stand`).
- **Luz**: el render ya trae su luz. Brilla por sí mismo al 0,8 y las luces de la figura (cielo,
  principal y contorno) añaden el ~0,2 restante en lo que mira al visitante. De frente coincide con
  el arte; al inclinarse, los lados se oscurecen un poco y aparece un contorno suave.
- **Dónde se dibuja**: en un segundo lienzo del worker (`.stage-figure-canvas`), en la capa
  `figure` del marco, por encima de la palabra gigante. La placa recibe `data-char3d` y oculta su
  arte 2D, que sigue en su sitio para la sombra y para recibir los toques. En el barrido, la placa
  saliente conserva una copia fija.
- **Animación** (`characters/puppet.ts`):
  - cae sobre el podio y se aplasta al aterrizar;
  - respira y se balancea;
  - se inclina hacia el puntero (±0,32 rad de giro, ±0,12 de cabeceo);
  - al tocarlo se aplasta y da un saltito.
- **Carga**: el worker descarga el render y calcula el relieve (malla de 112 columnas) en el arranque
  o al cambiar de modo, sin tocar el hilo principal. Resolver Poisson en esa malla tarda ~46 ms
  (medido en Node), una vez por figura.
- **Medido** (16 dic 2026, máquina cargada):
  - Escenario de Caos total en pantalla, 3 rondas alternadas: con 3D, 239, 271 y 265 cuadros; sin
    3D, 257, 238 y 280. 0 tareas largas en todas.
  - Una primera ronda suelta con 3D dio 133 cuadros y 10 tareas largas, y no se repitió.
  - Worker: contextos en 725–1227 ms y compilación en 215–262 ms, fuera del hilo principal.

**Para añadir otro Pokémon**:

1. Añadir su id a `characters/ids.ts` (`CHARACTER_IDS`) y su especificación a `characters/index.ts`
   (`RELIEFS`: `box: CENTER.w` y `depth`, el abombamiento como fracción del ancho).
2. Compararlo de cerca con su render 2D, como se hizo con Psyduck.

El método sirve para cualquier imagen con transparencia. Un personaje propio, original y
reutilizable fuera de Pokémon, entraría igual: con su ilustración o con un modelo glTF bajo
`stand`, registrando su licencia.

## Figura completa: Psyduck se gira y se le ve la espalda (16 dic 2026)

El propietario esperaba poder jugar con Psyduck y verle la espalda; el relieve no la tiene. Sin
presupuesto (Higgsfield pedía créditos), se hizo con una demo gratuita de Hugging Face y pintura
propia.

- **Forma**: la generó Hunyuan3D-2 desde el render oficial. Solo la forma: su generador de texturas
  estaba caído. Las otras demos gratuitas no sirvieron:
  - TRELLIS.2 pide 360 s de GPU, más de lo que permite el plan gratuito;
  - TRELLIS comunitaria agotó la cuota diaria.
- **Licencia**: ver `ASSET_LICENSES.md`. La licencia de Hunyuan3D-2 prohíbe mostrar sus resultados
  en la UE, el Reino Unido y Corea del Sur, así que **no se publica** hasta regenerar la forma con
  un modelo MIT.
- **Pintura** (`scripts/build-figure3d.ts`, `npm run build:figure3d -- --id psyduck`):
  1. Simplifica la forma de 844 802 a 24 000 triángulos (meshoptimizer).
  2. Busca la cámara del render: giro, inclinación y campo de visión cuya silueta encaja mejor con
     la del render. IoU 0,973 con un z-buffer en CPU.
  3. Proyecta el render sobre lo que esa cámara veía. Cada vértice guarda dónde cae en
     `psyduck.webp` y cuánto arte lleva. El arte se apaga de cara al borde, cerca del contorno y en
     la frontera entre pico y cuerpo, para que un desajuste de pocos píxeles no pinte una parte
     sobre otra.
  4. Nombra las partes con el color del render: cuerpo amarillo, pico y patas crema, pelo negro.
     Las extiende a lo oculto: cada zona oculta toma el color de la mayor parte de su borde. El negro
     va solo en los mechones (partes finas, medidas con rayos). El crema, solo en el pico (su mayor
     grupo) y en las patas. Donde se tocan amarillo y crema, se mezclan sin escalones.
  5. Añade la cola corta y rechoncha que faltaba ([Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Psyduck_(Pok%C3%A9mon))).
  6. Lo deja mirando al visitante como en el render, con los pies en y = 0 y altura 1.
- **Archivo**: `public/pokemon/3d/psyduck.fig`, 312 KB, 24 520 triángulos. Formato en
  `characters/figure-format.ts`. La textura es el mismo `psyduck.webp` del escenario 2D: no se
  descarga dos veces. Si el archivo falla, Psyduck vuelve a ser el relieve.
- **Material** (`characters/model.ts`): mezcla el color de la parte y el render según el peso de
  arte de cada vértice. El render brilla por sí mismo a 0,8, como los relieves, y el color liso a
  0,62. Las luces de la figura modelan los lados y la espalda.
- **Jugar**:
  - Arrastrar a Psyduck lo gira: unos 0,6° por píxel, media vuelta con 300 px.
  - Al soltarlo sigue girando un poco por inercia.
  - A los 2,2 s sin tocarlo vuelve solo a mirar al visitante, por el camino corto.
  - Un toque sin arrastre lo hace saltar.
  - Arrastrarlo no cambia de modo: HeroStage ignora el deslizamiento que empieza sobre una figura
    que gira (`data-char3d="turn"`). Fuera de Psyduck, el deslizamiento funciona igual.
- **Comprobado** (16 dic 2026, Chrome sin interfaz, Caos total):
  - 150 px de arrastre lo giran 1,57 rad y 300 px, 3,15 rad;
  - el modo sigue en Caos total y no hay errores;
  - a los 5 s vuelve a mirar al frente y un toque lo hace saltar;
  - se ve de frente, de lado, de espaldas y desde arriba.
- **«No se parece a Psyduck de UNITE»** (propietario, 16 dic 2026). Comparados lado a lado, había
  dos causas:
  1. **El ángulo**: el render mira desde arriba (14°) y un poco de lado; en el escenario estaba de
     pie y de frente, así que se le veía la parte inferior del pico y el arte proyectado se
     estiraba. Ahora se coloca en el ángulo de la cámara del render (`pitch`, `roll` en el
     archivo) y gira sobre su propio eje, como en un plato giratorio.
  2. **La forma de la IA no es la del modelo oficial**: solo existe una imagen oficial, así que
     cualquier figura completa es una aproximación (más rechoncha y con el arte algo corrido).
     Solución:
     - **En reposo se ve el relieve del render, idéntico al arte oficial.**
     - **Al girarlo, de ~3° a ~25°, aparece la figura completa.** La figura se dibuja sólida y el
       relieve se desvanece encima como una capa, sin dejar ver el fondo.
     - Al volver de frente, regresa el render.
     - Las dos piezas se alinean con el punto del render donde cae el origen del modelo
       (`anchor` en el archivo). Queda un breve doble contorno entre 3° y 25°.
- **Kit para modelarlo a mano** (`tools/blender/`, 16 dic 2026). `build:figure3d` escribe en
  `assets-src/pokemon/3d/`:
  - **la guía**: la figura en color, de pie y mirando al frente, en GLB;
  - **la cámara del render oficial**: posición, campo de visión y desplazamiento de lente obtenidos
    del ajuste. A través de ella, la guía coincide con el render al 97,1 %, comprobado en three.js.

  `psyduck_setup.py` monta la escena con la guía, la cámara con el render de fondo y los materiales.
  `psyduck_export.py` saca la colección «Modelo» a GLB.
- **Detalles pendientes**:
  - bajo el pico queda una transición crema-amarillo algo difusa;
  - la punta de algún mechón sale amarilla;
  - en el brazo izquierdo se ve una línea clara del contorno del render.

## Limitaciones

- No se ha probado en un móvil real: en móviles queda desactivado por defecto.
- **Arranques fallidos, ya corregidos.** Algunos arranques del 3D no llegaban a ocurrir. La causa
  era otro efecto del escenario, el que trae al resto de los Pokémon: al limpiarse llamaba a
  `clearTimeout` con el identificador de un `requestIdleCallback`. Esos números coinciden a veces
  con los de un temporizador, y así cancelaba el temporizador de arranque del 3D. Se reprodujo 2 de
  cada 2 veces en una secuencia concreta de pruebas. Después de corregirlo, 12 de 12 arranques
  salieron bien.

- Las figuras del decorado son genéricas a propósito: no imitan objetos ni escenarios del juego.
- **El relieve no tiene espalda**: es el render oficial con volumen, no un modelo completo. Por eso
  solo se inclina un poco. Psyduck ya tiene figura completa (sección anterior), pero está pendiente
  de la licencia de su forma.
- **La espalda de la figura completa la inventa la IA**: no hay un render oficial de espaldas. Se
  revisó contra la descripción de Bulbapedia: espalda amarilla, cola corta, tres mechones negros.
- **La figura no reacciona al giro**: el escenario está fuera de pantalla y el 3D en pausa mientras
  gira la máquina. En el escenario no se agacha ante el botón como lo hace el rig 2D.
