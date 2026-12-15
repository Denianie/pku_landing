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

## Cómo añadir un personaje 3D más adelante

`scene.stand` es un grupo situado sobre el podio, en coordenadas de diseño. Un personaje 3D entraría
como hijo suyo. Requisitos para hacerlo bien:

1. **Origen y licencia.** Un modelo propio o con licencia registrada (como `licenses.json` para el
   arte). Nunca un modelo extraído del juego.
2. **Carga.** Un `GLTFLoader` en el mismo fragmento diferido, con el modelo en `public/` comprimido
   (Draco o Meshopt).
3. **Coste.** Mantener el presupuesto: medirlo con las mismas pruebas A/B de arriba.
4. **Animación.** Esqueleto y `AnimationMixer`, conectados a los mismos eventos de la línea de tiempo
   que usan el rig 2D y el anfitrión (`onSpinEvent`).

El motor (cámara alineada con el marco, pausas, sueño, regulador, barrido) no depende de Pokémon
UNITE: sirve para otro juego u otro producto.

## Limitaciones

- No se ha probado en un móvil real: en móviles queda desactivado por defecto.
- **Arranques fallidos, ya corregidos.** Algunos arranques del 3D no llegaban a ocurrir. La causa
  era otro efecto del escenario, el que trae al resto de los Pokémon: al limpiarse llamaba a
  `clearTimeout` con el identificador de un `requestIdleCallback`. Esos números coinciden a veces
  con los de un temporizador, y así cancelaba el temporizador de arranque del 3D. Se reprodujo 2 de
  cada 2 veces en una secuencia concreta de pruebas. Después de corregirlo, 12 de 12 arranques
  salieron bien.

- Las figuras son genéricas a propósito: no imitan objetos ni escenarios del juego.
