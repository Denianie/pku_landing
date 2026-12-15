# Rig de personajes — Pokémon con vida propia (14 dic 2026)

Petición del propietario: dar a los personajes movimientos naturales, expresivos y sincronizados
con la máquina, con _Drunken Goddess Reflux_ como referencia de principios de animación. El
análisis del juego está en [`docs/research/drunken-goddess-motion.md`](../research/drunken-goddess-motion.md).

## 1. Diagnóstico de la arquitectura de partida

- **Pila**: React 19 + TypeScript estricto, Vite 8, Tailwind 4, zustand. No hay Canvas, WebGL,
  Three.js, PixiJS ni Phaser: todo es DOM + CSS.
- **Máquina**:
  - `AnimationEngine` tiene un único bucle rAF y un reloj maestro.
  - Recorre una **línea de tiempo** calculada antes de empezar (`timeline.ts`), con los eventos
    `spin:start`, `reel:accelerate`, `reel:decelerate`, `reel:stop`, `pokemon:reveal`,
    `pokemon:accent`, `team:complete` y `spin:complete`.
  - El sonido (`AudioEngine`) se programa desde la misma línea de tiempo.
- **Rodillos** (`PokemonReel.tsx`): 3 celdas DOM recicladas, movidas solo con `transform`.
- **Personajes**: **una ilustración plana por Pokémon** (WebP recortado, `assets-src/pokemon`). No
  hay partes separadas, esqueleto, spritesheets ni cuadros alternativos.
  - En el escenario, el Pokémon central flota con una animación CSS y paralaje del puntero.
  - En las tarjetas, el Pokémon queda fijo; al revelarse solo hay un rebote de escala de la tarjeta.
- **Restricciones del proyecto**:
  - Animar solo `transform` y `opacity`; nada de React por cuadro.
  - Prioridad 1: el botón GENERAR. El rig no puede frenar la máquina.
  - Los tirones del primer giro ya estaban medidos (`docs/reports/`).
  - Respetar el movimiento reducido.
  - El HTML se prerenderiza e hidrata: el primer render del cliente no puede cambiar.
  - Los datos nunca se inventan.

## 2. Técnicas evaluadas

| Técnica                     | Decisión     | Motivo                                                                                                                          |
| --------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Esqueleto / huesos 2D       | Descartada   | Exige recortar cada ilustración en partes: 102 Pokémon con arte oficial sin licencia de modificación                            |
| **Deformación de malla**    | **Elegida**  | Se aplica a cualquier imagen. Implementada con teselas DOM y una homografía `matrix3d` por tesela, solo con `transform`         |
| WebGL (malla en GPU)        | Descartada   | Abre un contexto nuevo, compila shaders en el primer uso (tirones ya medidos) y no encaja dentro de las tarjetas DOM recortadas |
| Sprites / cuadro a cuadro   | Imposible    | No hay cuadros alternativos de los Pokémon                                                                                      |
| Animación procedural        | **Elegida**  | Respiración, deriva de postura, micromovimientos y mirada calculados al vuelo                                                   |
| Muelles (spring physics)    | **Elegida**  | Dinámica de segundo orden (f, ζ, r) por parte del cuerpo; independiente de los FPS                                              |
| IK                          | Simplificada | Los pies quedan plantados por pesos de altura («tobillo»), sin resolver cadenas                                                 |
| Máquina de estados + mezcla | **Elegida**  | Estados como conjuntos de parámetros con fundido de 0,4 s; nunca hay saltos de pose                                             |
| Animación por eventos       | **Elegida**  | Los eventos reales de la línea de tiempo disparan las reacciones                                                                |
| Paralaje                    | Ya existía   | Se mantiene en el escenario                                                                                                     |

## 3. Arquitectura

```
AnimationEngine (máquina, reloj maestro)          rAF de la máquina — intacto
  └─ eventos de la línea de tiempo
       └─ spinStore.onSpinEvent()  ─────────────┐   canal nuevo, solo lectura
                                                ▼
reelRig.ts (máquina)   heroRig.ts (escenario)   LabPage (laboratorio)
  └─ ReelChoreographer: eventos → estados, reacciones, mirada   (sin DOM)
       └─ CharacterRig (uno por personaje): capas → muelles → Pose
            └─ RigDirector: UN rAF para todos, dt, pausa, sueño, pestaña oculta
                 └─ MeshActor: malla cols × filas → transform matrix3d por tesela
```

- **Independencia**:
  - La máquina no sabe que existen los personajes.
  - Los personajes solo escuchan eventos; no pueden bloquear la máquina.
  - Un fallo en un oyente se captura y no rompe el giro (`spinStore`).
- **Tiempo**:
  - Todo usa `dt` en segundos, recortado a 0,1 s.
  - Los muelles se integran en pasos fijos de 1/120 s, así que dan el mismo resultado a 20, 60 o
    144 fps (cubierto por las pruebas).
- **Energía**:
  - Tras 14 s sin señales del visitante (`AWAKE`), los personajes pasan a una pose quieta y el
    bucle se detiene.
  - Lo despiertan el puntero, las teclas, un giro o el desplazamiento.
  - El bucle se para con la pestaña oculta, y los personajes fuera de pantalla o tapados por el
    vaso no se calculan.
  - Una pose que apenas cambió (< 0,1 px en una tarjeta) no se vuelve a escribir.
  - Los personajes que solo respiran o miran se actualizan a 30 Hz, alternando cuadros pares e
    impares. Los que reaccionan van a 60 Hz.
- **La máquina primero (regulador)**:
  - Se juzga por la **mediana** de los últimos 30 cuadros, no por la media, y nunca en los 5
    primeros segundos de la página: un tirón suelto no apaga a nadie.
  - Si la mediana pasa de 26 ms durante 1,5 s con personajes en pantalla, el rig baja a 30
    actualizaciones por segundo.
  - Si sigue por encima de 34 ms otros 1,5 s, se aparta hasta recargar la página y vuelve la
    imagen fija.
  - También se mira la mediana de los cuadros de la propia máquina, en tres momentos: al arrancar
    el rig (los del giro anterior), en la primera parada de cada giro y al final de cada giro. Si
    pasa de 26 / 34 ms, el rig baja a medio ritmo o se aparta.
  - En móviles y equipos de pocos núcleos (`lowPower`):
    - El rig de la máquina arranca al terminar el primer giro (antes no hay personajes que mostrar).
    - El del escenario espera a que la página quede libre, como mucho 6 s.
    - Así su puesta en marcha no coincide con un primer giro rápido. Medido en el informe.
  - El laboratorio desactiva el regulador.
  - Con `?debug`, `window.__RIG__` expone el director (estadísticas y presupuesto).
- **Primer giro**:
  - En reposo, cada personaje se dibuja una vez casi invisible (opacidad 0,4 %, solo escritorio,
    como `prewarmGpu`).
  - En cada giro, el personaje aparece bajo el vaso cuando su rodillo se detiene. Así el primer
    rasterizado de sus teselas cae en la cascada de paradas y no en la ventana de revelado, que es
    la más cargada.
- **Movimiento reducido** (ajuste o sistema): el rig no arranca. `?rig=0` lo apaga para medir o
  para comparar.

### Archivos

| Nuevo                                                                                                                                                     | Qué hace                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `src/features/character-rig/dynamics.ts`                                                                                                                  | Muelle de segundo orden (f, ζ, r), integración estable por subpasos |
| `src/features/character-rig/pose.ts`                                                                                                                      | Canales de la pose, límites                                         |
| `src/features/character-rig/lattice.ts`                                                                                                                   | Deformación de la malla (pesos por altura, tobillo)                 |
| `src/features/character-rig/homography.ts`                                                                                                                | Rectángulo → cuadrilátero (Heckbert) y cadena `matrix3d`            |
| `src/features/character-rig/moves.ts`                                                                                                                     | Reacciones como poses clave con _ease_ y _hold_                     |
| `src/features/character-rig/states.ts`                                                                                                                    | Estados y fundido de parámetros                                     |
| `src/features/character-rig/rig.ts`                                                                                                                       | `CharacterRig`: capas, mirada, pestañeo, muelles, inercia           |
| `src/features/character-rig/director.ts`                                                                                                                  | `RigDirector`: bucle único, sueño, estadísticas                     |
| `src/features/character-rig/choreography.ts`                                                                                                              | `ReelChoreographer`: eventos de la máquina → comportamiento         |
| `src/features/character-rig/MeshActor.ts`                                                                                                                 | Renderizador DOM (teselas recortadas)                               |
| `src/features/character-rig/flags.ts`                                                                                                                     | `?rig=0`                                                            |
| `src/components/roulette/reelRig.ts`                                                                                                                      | Personajes de los 10 rodillos                                       |
| `src/components/hero/heroRig.ts`                                                                                                                          | Pokémon central del escenario                                       |
| `src/pages/lab/LabPage.tsx`, `simMachine.ts`, `src/pages/lab-main.tsx`, `laboratorio/index.html`, `src/styles/lab.css`, `src/i18n/locales/lab.{es,en}.ts` | Laboratorio                                                         |
| `tests/unit/character-rig.test.ts`                                                                                                                        | 17 pruebas                                                          |

**Modificados**:

- `spinStore.ts`: canal `onSpinEvent`; la lógica de eventos pasa a una función.
- `ReelSlot.tsx`: capa `.reel-actor`.
- `RouletteMachine.tsx`: arranca el rig de la máquina.
- `HeroStage.tsx`: arranca el rig del escenario cuando la página queda inactiva.
- `machine.css`, `stage.css`: estilos del rig.
- `vite.config.ts`: entrada del laboratorio.

**Recursos gráficos**: los mismos WebP de cada Pokémon que ya usaba el sitio. No se creó, recortó
ni modificó ninguna ilustración.

## 4. Cómo funciona un personaje

### La malla

La imagen se divide en una malla de `cols × filas` celdas:

| Dónde                           | Malla | Teselas |
| ------------------------------- | ----- | ------- |
| Tarjeta de rodillo              | 2 × 3 | 6       |
| Tarjeta en móvil o equipo lento | 2 × 2 | 4       |
| Héroe                           | 3 × 5 | 15      |
| Héroe en móvil o equipo lento   | 2 × 3 | 6       |

Cada tesela es una copia recortada del mismo `<img>` ya decodificado. Su `matrix3d` la lleva al
cuadrilátero deformado, y las teselas vecinas comparten esquinas, así que no se abren huecos. La
malla cubre el rectángulo real de la imagen (`object-fit: contain`), con los pies abajo en el
centro.

### Canales de la pose (`pose.ts`)

| Canal    | Qué hace en la imagen                                             | Límite                   |
| -------- | ----------------------------------------------------------------- | ------------------------ |
| `x`, `y` | Desliza o eleva todo el cuerpo (saltos)                           | 0,12 / 0,30 de la altura |
| `lean`   | Inclinación rígida sobre los pies (las plantas quedan planas)     | 0,35 rad                 |
| `squash` | + aplasta, − estira; conserva el área y la barriga se lleva más   | 0,32                     |
| `bend`   | Curva el torso: la parte alta se desplaza (cuadrático)            | 0,16                     |
| `lag`    | Inercia de la quinta parte superior (orejas, pelo, colas; cúbico) | 0,08                     |
| `turn`   | Pseudogiro: el interior se desliza dentro de la silueta           | ±1                       |
| `nod`    | Pseudocabeceo: la parte alta se acorta (mira abajo) o se alarga   | ±1                       |
| `breath` | El pecho se ensancha y los hombros suben                          | ±1                       |

### Capas, en orden (`rig.ts`)

1. **Pose base del estado** (con fundido).
2. **Respiración** asimétrica: inspira rápido, espira lento. El periodo varía un ±12 % por
   personaje para que no respiren a la vez.
3. **Deriva de postura**: el peso pasa de un pie a otro.
4. **Micromovimientos** con ruido suave, y temblor en tensión.
5. **Mirada**:
   - Hay un objetivo (el rodillo, el puntero o el botón) más vistazos al azar cada 1,4–5 s.
   - La cabeza (`turn`/`nod`, muelle rápido) va primero; el torso (`lean`/`bend`, muelle lento) la
     sigue.
6. **Pestañeo sustituto**: un cabeceo de 0,18 s cada 2,2–6 s, a veces doble.
7. **Reacciones** (`moves.ts`).
8. **Muelles por parte del cuerpo**:

   | Parte  | f    | ζ    | r   |
   | ------ | ---- | ---- | --- |
   | Cabeza | 3,1  | 0,72 | —   |
   | Torso  | 1,55 | 0,42 | —   |
   | Squash | 4,6  | 0,34 | 1   |
   | Pelo   | 2,3  | 0,2  | —   |

9. **Inercia**: `lag` se opone a la velocidad lateral de la parte alta (overlapping action).

### Estados (`states.ts`)

| Estado  | Cuándo                                           | Rasgos                                                               |
| ------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| `idle`  | Máquina en reposo                                | Respira cada 3,6 s, deriva, vistazos, pestañeos, mira el puntero     |
| `watch` | La máquina gira                                  | Respira más rápido (2,3 s), la mirada fija en el rodillo que importa |
| `hold`  | Frenan los últimos rodillos; o está bajo el vaso | Contiene el aire, se agacha un poco, tiembla (anticipación)          |
| `ready` | Puntero o foco en GENERAR (escenario)            | Agachado, mirando el botón                                           |
| `rest`  | Dormido (ahorro) o pruebas                       | Todo a cero                                                          |

### Reacciones (`moves.ts`)

| Reacción  | Duración | Uso                                                                                                   |
| --------- | -------- | ----------------------------------------------------------------------------------------------------- |
| `pop`     | 0,6 s    | Sale de debajo del vaso: aplastado → estirado mirando arriba → aterriza → se asienta                  |
| `tipsy`   | 2,2 s    | Mareo tras el vaso: vaivén circular que se apaga                                                      |
| `power`   | 1,7 s    | El más fuerte: se agacha (lo mantiene), gran salto, pecho fuera y mirada arriba (lo mantiene), suelta |
| `cheer`   | 0,6 s    | Equipo completo: saltito en ola a lo largo de la fila                                                 |
| `flinch`  | 1,1 s    | Se revela un vecino: la cabeza gira hacia él y el cuerpo retrocede                                    |
| `startle` | 0,8 s    | Arranca la máquina (o se revela el de arriba o abajo): sacudida hacia arriba                          |
| `boop`    | 0,5 s    | Toque en el héroe                                                                                     |
| `land`    | 0,5 s    | El héroe llega con un modo nuevo                                                                      |
| `hop`     | 0,8 s    | GENERAR desde el escenario                                                                            |
| `blink`   | 0,18 s   | Pestañeo sustituto                                                                                    |
| `stomp`   | 0,7 s    | Tanque, equipo completo: se planta, salto corto y aterrizaje que hace temblar                         |
| `pounce`  | 0,75 s   | Jungla: se agacha y se abalanza de lado, como al saltar a un campamento                               |
| `bounce`  | 0,62 s   | Soporte: dos saltitos ligeros                                                                         |
| `aim`     | 0,95 s   | Tirador o mago: postura de disparo sostenida y retroceso                                              |
| `flex`    | 0,95 s   | Luchador: saca pecho, se echa atrás y aguanta con un leve temblor                                     |

## 5. Sincronización con la máquina

Tiempos del giro cinemático (`timeline.ts`). Las reacciones las dispara el evento en el mismo cuadro
en que lo despacha el motor, con el mismo reloj que los rodillos y el sonido.

| Evento (tiempo)                 | Personajes                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spin:start` (0 s)              | Los visibles (bloqueados) dan un respingo y pasan a `watch`                                                                                         |
| `reel:accelerate` (0,14–0,26 s) | Ese personaje desaparece en el cuadro en que su rodillo arranca                                                                                     |
| `reel:decelerate`               | Las miradas van al rodillo que frena                                                                                                                |
| Último `reel:decelerate`        | Todos a `hold`: contienen el aire hasta el primer resultado                                                                                         |
| `reel:stop` (2,08–3,30 s)       | El personaje aparece **bajo el vaso** (dibujado una vez, sin simular hasta el revelado)                                                             |
| `pokemon:reveal` (3,32–3,97 s)  | Tras 0,16 s (lo que tarda el vaso en despejar) hace `pop` y luego `tipsy`. Los vecinos hacen `flinch` o `startle`, y las miradas pasan al siguiente |
| `pokemon:accent`                | El más fuerte cambia `pop` por `power`                                                                                                              |
| `team:complete`                 | Ola de celebraciones de ese equipo, cada una según el rol que juega en su alineación (`ROLE_CHEER`); el más fuerte no participa                     |
| `spin:complete`                 | Todos a `idle` y vuelven a mirar el puntero, salvo el más fuerte y el más fuerte del rival, que se sostienen la mirada 1,8 s                        |
| `spin:skip`, `spin:cancel`      | Todos a `idle` sin reacciones                                                                                                                       |

Velocidad instantánea: sin reacciones.

**Re-roll de un rodillo**: los otros 9 lo miran, contienen el aire mientras frena, los vecinos
reaccionan al revelarse y el equipo celebra.

**Héroe**: salta y mira hacia la máquina al pulsar GENERAR; da un respingo con el más fuerte y
celebra al terminar.

## 5 bis. El anfitrión: el Pokémon del modo pone en marcha la máquina (15 dic 2026)

Idea del propietario: el Pokémon del centro del escenario (el que cambia con cada modo) hace el
giro de la máquina, equipo por equipo, con sonidos inspirados en _Drunken Goddess Reflux_ y, como
el arte de UNITE no trae animaciones, con emojis.

- **Dónde**: en el hueco del «VS», entre las dos filas (`MachineHost.tsx`, dentro de
  `VersusDivider`). No va encima de la máquina, porque el botón GENERAR desplaza la página hasta
  dejar el borde superior de la máquina arriba del todo: ahí no se vería. El cartel de regla subió
  sobre la fila morada para no taparlo.
- **Línea de tiempo** (`timeline.ts`, solo giros completos):
  - `team:windup` → `team:launch`: golpe a la fila morada a 0,26 s y a la naranja a 0,76 s.
  - Los rodillos de cada equipo arrancan 0,02 s después de su golpe. Paradas, revelados y
    duración (4,5 s) no cambian; el arranque se acorta si llegaría a la frenada.
  - `reel:cover`: el vaso baja (mismo instante que la imagen, `coverTime`).
  - `spin:heartbeat`: entre la última frenada y el primer revelado.
- **Cuerpo** (rig, solo escritorio): reacciones nuevas en `moves.ts`.
  - `strikeUp`: salta hacia la fila de arriba. `strike`: pisa la de abajo. Las dos caen a los
    0,12 s, igual que `STRIKE_WINDUP`.
  - `think`, en la tensión, y `point`, para señalar al más fuerte.
  - Además mira la fila que golpea, cada rodillo que frena y cada revelado.
  - En móviles, o si el regulador apartó el rig, el golpe y la celebración se hacen con keyframes
    CSS sobre la imagen.
- **Emojis** (`PROPS` en `MachineHost.tsx`, animaciones en `machine.css`):

  | Emoji   | Cuándo                            |
  | ------- | --------------------------------- |
  | 👊      | Sale hacia la fila que arranca    |
  | 💥      | Donde cae el golpe                |
  | 🤔      | En la tensión final               |
  | 🖐️ 🖐️   | Aparece el más fuerte             |
  | 👉 / 👈 | Al terminar, señala al más fuerte |
  | ✨      | Al terminar                       |

  Son emojis del sistema: sin imágenes ni licencias, aunque su aspecto cambia según el sistema
  operativo. Se animan con CSS (solo transform y opacity) y funcionan también en móviles.

- **Sonidos** (`voices.ts`, síntesis original; nada del juego ni audio oficial de Pokémon):
  - `strike`: carga ascendente, golpe grave, chasquido y anillo; el morado más grave que el naranja.
  - `clink`: vidrio al bajar cada vaso.
  - `heartbeat`: un latido doble que crece.
  - Un destello sobre cada revelado.
  - Un sonido de arranque por equipo.
- **Medido**:
  - Sincronía audio/vídeo: 100 % de sonidos a ≤ 50 ms de su imagen, media de 8,7 ms
    (`docs/reports/av-sync-report.md`).
  - Rendimiento con y sin personajes, en el giro posterior: 266 frente a 267 cuadros y p95 de 19
    frente a 17 ms. Primer giro: 210 frente a 216 cuadros.

### Golpe más fuerte (15 dic 2026, pedido dos veces por el propietario)

- **Cuerpo del anfitrión:** más aplastamiento (hasta el límite de la pose), más hundimiento o
  salto y un cabeceo de 0,92 hacia abajo o 0,95 hacia arriba (antes 0,55 y 0,6).
- **Emojis:** el 👊 llega a 2,1× y el 💥 a 3,2×.
- **Panel golpeado:** sale empujado en la dirección del golpe (el morado hacia arriba, el naranja
  hacia abajo) 15 px, con un rebote amortiguado. El destello sale del borde donde pega.
- **Resto de la máquina:** el otro panel y el VS se sacuden 4 px. El contenedor de la máquina no se
  mueve, porque su sombra grande se repintaría justo cuando arrancan los rodillos.
- **Sonido:** retumbo más grave y largo, un sub-grave para auriculares, un cuerpo medio para
  altavoces de portátil y un chasquido más seco. Medido a través de la cadena real del motor
  (volumen por defecto y limitador) con un `OfflineAudioContext`:

  | Versión          | Pico     | Energía (150 ms) |
  | ---------------- | -------- | ---------------- |
  | Original         | −11,1 dB | −24,4 dB         |
  | Primer refuerzo  | −8,9 dB  | −21,3 dB         |
  | Segundo refuerzo | −5,6 dB  | −18,6 dB         |

  En total, +5,5 dB de pico y +5,8 dB de energía. Sigue siendo el sonido más fuerte de la máquina,
  por debajo de 0 dB.

- **Coste:** comparación A/B de la sacudida en la misma tanda, con la sacudida y sin ella. Primer
  giro: 214 frente a 221 cuadros. Segundo giro: 261 frente a 260. Sin diferencia medible.

## 5 ter. Zonas flexibles, celebración de la serie y veredicto (15 dic 2026)

El propietario pidió profundizar el rig.

### Zonas flexibles: colas, alas, orejas largas

- **Qué hace.** El arte es una sola imagen, así que el rig no sabía dónde hay una cola.
  `npm run build:flex` (`scripts/build-rig-flex.ts`) mide la silueta de cada Pokémon y encuentra
  sus salientes finos. Son partes lejos del núcleo grueso del cuerpo, medido a lo largo de la
  silueta, y delgadas en comparación con él. Guarda raíz, punta y grosor en
  `src/data/rig-flex.json`.
- **Cobertura.** 95 de los 102 Pokémon tienen zonas; los otros 7 son compactos. Ejemplos: la cola de
  Mew, la cola y las orejas de Pikachu, el puerro de Sirfetch'd. Las zonas que terminan en el 12 %
  inferior se descartan: patas y pies siguen apoyados.
- **Cómo se mueven** (`flex.ts`). Cada zona gira alrededor de su raíz con el retraso del cuerpo.
  Hay dos canales de pose nuevos:
  - `fy`: retraso vertical en saltos y aplastamientos;
  - `wag`: un vaivén lento que depende de lo vivo que esté el estado, y es cero en reposo.

  Solo mueven los vértices cercanos al eje de la zona; la fila de los pies nunca.

- **Dónde.** En el Pokémon del escenario, con una malla más fina (4 × 6) cuando tiene zonas. Los
  rodillos (2 × 3) y el anfitrión son demasiado pequeños para que se note. Sin zonas, la malla se
  deforma exactamente igual que antes (comprobado en las pruebas).

### Celebración de la serie y veredicto del anfitrión

- **Serie.** Cuando el visitante anota quién ganó una partida de la serie:
  - el equipo ganador celebra en ola, cada uno según su rol;
  - el otro equipo se gira a mirarlo;
  - sale un 🏆 sobre la fila ganadora (`ReelChoreographer.celebrate`, `reelRig.ts`).
- **Veredicto del anfitrión.** Tras señalar al más fuerte, el anfitrión opina sobre el equilibrio
  del resultado: 😬 si es «muy equilibrado» y 😮 si es «asimétrico». Usa la etiqueta de
  `TeamBalancer` de la alineación nueva (`pending`: al terminar el giro, `result` todavía es la
  anterior).

### Lo que no se hizo: reacciones en `/draft/`

Las elecciones del draft son iconos de 44 px: un rig apenas se notaría. Además, los datos solo dicen
qué suelen elegir los profesionales contra cada Pokémon, no quién gana: según el historial, las
victorias por enfrentamiento aciertan al ganador un 49 % de las veces. Un gesto de miedo o de
ventaja insinuaría algo que los datos no sostienen.

## 6. Cómo ajustar los movimientos

**Herramienta**: `/laboratorio/` (`npm run dev` → `http://localhost:5173/laboratorio/`). Tiene:

- Máquina simulada con la línea de tiempo real, pausa, reinicio y cámara lenta (0,1–2×).
- Disparo manual de reacciones, estados y eventos.
- Intensidad, alcance, capas una a una y los cuatro muelles en vivo.
- Malla visible, inspector de canales, coste por cuadro.
- Comparación «antes / ahora».

Cuando un valor convenza en el laboratorio, cópialo al código:

| Quiero cambiar…                                                   | Dónde                                                                                                                         |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| La intensidad general                                             | `defaultSettings().intensity` (`rig.ts`)                                                                                      |
| Lo rápido o elástico que reacciona cada parte                     | `defaultSettings().springs` (`rig.ts`): `f` = rapidez, `ζ` = amortiguación (<1 rebota), `r` = respuesta inicial (<0 anticipa) |
| La respiración, la deriva, los vistazos o el temblor de un estado | `STATES` (`states.ts`)                                                                                                        |
| Una reacción (tiempos, amplitud, _hold_)                          | `MOVES` (`moves.ts`). Claves `[tiempo, valor, ease]`; `hold` mantiene la pose anterior hasta la clave                         |
| Cuánto deforma cada canal                                         | `DEFORM` (`lattice.ts`); límites duros en `LIMITS` (`pose.ts`)                                                                |
| Lo que sube un Pokémon dentro de su tarjeta                       | `REACH` (`reelRig.ts`, 0,55); el héroe usa 1                                                                                  |
| Cuándo sale de debajo del vaso                                    | `GLASS` (`choreography.ts`, 0,16 s). Va ligado al levantamiento del vaso (300 ms, `machine.css`)                              |
| Qué evento provoca qué                                            | `ReelChoreographer.onEvent` (`choreography.ts`)                                                                               |
| Cuánto siguen vivos sin el visitante                              | `AWAKE` (`director.ts`, 14 s)                                                                                                 |
| La resolución de la malla                                         | `LATTICE` en `reelRig.ts` y `heroRig.ts` (más celdas, curvas más suaves y más capas)                                          |

**Reglas para no romper nada**:

- Toda reacción debe terminar en 0 en todos sus canales (lo comprueba una prueba).
- No animes nada fuera de `transform`.
- Mide de nuevo con el A/B (sección 7) si sube la resolución de la malla o el número de
  personajes.

## 7. Validación (14 dic 2026)

- **Pruebas unitarias** (17):
  - Los muelles convergen igual a 20, 60 y 144 fps, anticipan con `r < 0` y aguantan un tirón de
    0,5 s.
  - La homografía lleva las esquinas exactas; la pose de reposo es la malla regular; los pies
    quedan planos; _squash_ y _stretch_ conservan el área (±10 %).
  - Las reacciones terminan en reposo; el rig es determinista por semilla y no sale de sus límites.
  - Con la línea de tiempo real: `hold` antes del resultado, `pop`, `power` y ola de `cheer`. Sin
    reacciones al saltar o en modo instantáneo. En un re-roll los vecinos miran el rodillo.
  - La batería completa (171) pasa, igual que lint, typecheck y compilación.
- **Visual**, en Chrome automático aislado con movimiento completo:
  - El héroe toma el relevo sin errores en consola, sigue el puntero y se agacha mirando GENERAR.
  - En un giro, los 10 rodillos acaban con su personaje.
  - En las capturas del revelado se ven el salto, la ola del equipo y las posturas distintas.
  - Las secuencias a cámara lenta en el laboratorio muestran `power`, `pop`, `flinch` y `tipsy`
    cuadro a cuadro.
- **Rendimiento**: A/B en la compilación de producción, rig activado frente a `?rig=0`.
  Alternando, 4 rondas por lado, navegador nuevo por ronda, 1440 × 900, sin GPU (headless). Ver
  `docs/reports/character-rig-report.md`.

## 8. Limitaciones y mejoras futuras

- **Sin cara**: sin párpados, bocas ni pupilas, porque el arte es una sola imagen. Para eso harían
  falta capas por Pokémon (ojos o boca separados). Exige una decisión del propietario sobre el arte
  oficial y trabajo manual por ilustración.
- **No se ha probado en móviles reales**: el rig se activa en móviles con mallas más pequeñas. La
  medición se hizo en escritorio, con la CPU sin frenar y frenada 4×.
- **No lo ha visto ninguna persona con movimiento y sonido completos**: este equipo tiene el
  movimiento reducido activado.
- Hechas el 15 dic 2026:
  - Celebración según el rol funcional que cada Pokémon juega en su alineación.
  - Al terminar, el más fuerte y el más fuerte del rival se sostienen la mirada 1,8 s (`STARE`); ni
    el puntero ni los vistazos se la roban.
- Posibles mejoras:
  - Una mirada que siga al vaso mientras se levanta.
  - Un temblor de cámara opcional para el más fuerte (hoy no lo hay a propósito; ver el análisis).
