# Año Nuevo en la portada

30 dic 2026. Pedido del propietario: «cambia el estilo, animaciones, etc. navideño de la página por uno
de Año Nuevo». Sustituye a toda la escena de Navidad (`XMAS-TREE.md`, código en el commit `488590b`).

## Idea

Es Nochevieja en la ciudad. La página abre como siempre; se hace de noche, corre la cuenta atrás y a
medianoche estallan los fuegos artificiales y los cuatro Pokémon de los lados suben colgados de globos
dorados: **2 · 0 · 2 · 7**, de izquierda a derecha.

- **Cuándo**: del 26 dic 2026 al 6 ene 2027 (`features/hero/newyear.ts`). Los globos dicen 2027, así que
  no vuelve sola el año siguiente. `?newyear=1|0` la fuerza o la quita.
- **Cada modo sigue siendo suyo**: los tres cielos parten de la misma medianoche y acaban en el color
  del modo, por lo que el texto de abajo sigue siendo tinta sobre pastel. La cabecera pasa a tinta
  clara. Contraste ≥ 4,5:1 en los tres (`tests/unit/newyear.test.ts`).
- **Entra una pieza, sale otra** (regla del 19 dic): fuera el quinto Pokémon flotante, las piezas
  borrosas de las esquinas y las formas 3D sueltas; cuatro objetos en el suelo en vez de cinco.

## Piezas

| Pieza | Dónde | Notas |
| --- | --- | --- |
| Cielo, estrellas, ciudad, noria y plaza | `NewYearScene.tsx`, `features/hero/city.ts` | Ciudad inventada, dibujada desde una semilla; valle detrás del podio |
| Fuegos artificiales | `features/hero/fireworks.ts` (modelo), `fireworksCanvas.ts` (dibujo) | Peonía, anillo, estrella y sauce; fórmula cerrada por edad, un trazo por color |
| Confeti | `features/hero/confetti.ts`, `scrapCanvas.ts` | Papel y serpentinas; el puntero lo arrastra |
| Reloj, cañón, volcán y maleta | `NewYearProps.tsx`, `partyPose.ts`, `partyCanvas.ts` | Esculpidos en `scripts/sculpt` con el acabado de los artworks |
| Globos 2-0-2-7 y 3-2-1 | `Balloon` en `NewYearScene.tsx`, `countdown.ts` | Dentro de la pieza de cada Pokémon: se quedan cuando el barajado lo cambia |
| Podio | `features/stage3d/scene.ts` `dressUp` | Borde dorado; las formas sueltas se encogen |
| Máquina | `NewYearMachine.tsx` | Papel cayendo detrás, la plaza bajo el mueble y un manojo de globos por equipo desde 1290 px |
| Tarjeta | `NewYearGreeting.tsx`, `NewYearCard.tsx`, `lettering.ts` | «¡Feliz Año Nuevo!», una vez por visita; la cuenta atrás espera a que se cierre |

La maleta amarilla es la costumbre latinoamericana de pasearla a medianoche para viajar en el año nuevo;
el amarillo es el color de la suerte de esa noche en el Perú.

## La cuenta atrás (`features/hero/countdown.ts`)

Unos siete segundos, línea de tiempo pura y probada; la reproduce `components/hero/countdown.ts`.

1. **0 s** anochece (`data-dusk`), sube la ciudad, se encienden las ventanas y aparecen los objetos.
2. **1,45 s** 3, 2, 1: un globo dorado por latido (0,9 s); la aguja del reloj salta y todos botan.
3. **4,15 s** medianoche: estallan cinco fuegos que ya venían subiendo, dispara el cañón y salta el
   Pokémon central.
4. **4,5 s** uno tras otro, se infla un globo sobre cada Pokémon y lo sube a su sitio.

Nunca estorba: los controles quedan encima, y GENERAR o cambiar de modo saltan al final. No se repite al
volver de otra página. `?countdown=0|1` la quita o la fuerza; `?debug` → `__COUNTDOWN__.seek(t)`.
Si la página está abierta en la medianoche real del 31 de diciembre, lo celebra.

## Interacción

- Un toque en el cielo lanza un fuego a ese punto; el cañón dispara; el reloj suena; el volcán echa
  chispas; la maleta salta. GENERAR lo dispara todo.
- Sonidos sintetizados propios: `dusk`, `count`, `midnight`, `inflate`, `lights`, `firework`, `popper`,
  `ring`, `fizz`. Los fuegos que salen solos no suenan.

## Accesibilidad y reposo

- Sin destellos: cada fuego ilumina el cielo una vez, suave y solo a su alrededor; los latidos van a
  0,9 s (WCAG 2.3.1).
- Movimiento reducido: la escena está puesta y quieta, con cinco fuegos abiertos.
- Tras 45 s sin señales del visitante todo se detiene (WCAG 2.2.2).
- Detrás de la cabecera no hay estrellas y los fuegos se atenúan.

## Rendimiento (medido el 30 dic 2026 en el equipo de desarrollo)

- **En reposo, PC 1440×900**: 60 fps, ningún fotograma por encima de 33 ms; 0,42 s/s de hilo principal
  frente a 0,34 s/s sin temporada.
- **Cuenta atrás, PC**: 60 fps salvo de los 4 a los 5,5 s (cinco fuegos y todo el confeti a la vez), unos 40.
- **Móvil 390×844 con la CPU dividida entre 4**: los Pokémon, los globos y los números van a 60 fps; los
  fuegos y el confeti, a unos 15.
- **Por qué así**: el movimiento de la cuenta atrás se convierte al empezar en animaciones que ejecuta el
  compositor; la noria tiene capa propia (girándola dentro de la ciudad se repintaba la pantalla
  entera); los trazos de los fuegos acaban rectos, no redondos.

## Pantallas verticales anchas

En tabletas el marco crece con la altura y los globos quedarían detrás de las pestañas. `archFit`
(`newyear.ts`) abre el arco hacia los lados, lo baja y aparta a los dos de dentro de la cara del Pokémon
central; `stage.css` hace la misma cuenta. Si cambia una,
cambia la otra: la prueba «nobody jumps» lo comprueba.

## Generar las imágenes

`npm run build:party` (unos seis minutos; `--only clock|cannon|volcano|suitcase|digits|bunches|floor|letters`,
`--draft`). Escribe `public/party/`, `src/data/party-props.json` y `src/data/card-lettering.json`.
