# Mecánicas de movimientos (anotación del texto de unite-db)

`batch-1.json` … `batch-4.json` describen, movimiento a movimiento, qué hace cada movimiento de
los 102 Pokémon. Se anotaron el 28 nov 2026 a partir del texto de unite-db
(`assets-src/unitedb/pokemon.json`, caché local; el texto que se leyó se regenera en
`assets-src/unitedb/kit-text/`).

## Reglas

- **Solo lo que dice el texto.** Cada etiqueta lleva en `evidence` una cita literal del texto del
  movimiento. `npm run build:draft` la vuelve a buscar en el texto vigente de unite-db. Si no
  aparece (por ejemplo, porque unite-db cambió la descripción), la etiqueta se descarta y se lista
  en `docs/reports/draft-model-report.md`.
- **Control duro**: solo efectos sobre rivales. Tipos: stun, throw (lanzar o levantar), sleep, bind
  (atrapar o sujetar), trap (zona o muro del que no se puede salir), freeze, unable_to_act, shove,
  pull. Entrega:
  - targeted: se fija en un rival o es de tipo «Sure Hit»;
  - skillshot: dirección o punto, puede fallar;
  - area;
  - conditional: necesita cargas, un segundo golpe, una marca, etc.
- **No se etiquetan:**
  - los bonus genéricos de todos los Unite Move («Unite buffs»);
  - las embestidas del ataque básico;
  - la reducción de duración de obstáculos (no es imparable).
- **Sin tipo propio en el esquema:**
  - Miedo y provocación (Clefable Follow Me) quedan fuera.
  - La parálisis se registra como ralentización más reducción de velocidad de ataque.

## Correcciones tras revisión (28 nov 2026)

Contrastadas con el texto fuente:

- **Crustle, Rock Tomb**: se quita `trap`. El texto describe un muro curvo, pero no dice que
  bloquee a los rivales.
- **Machamp, Submission**: se quita `throw`. El texto solo dice que el objetivo cae detrás de
  Machamp.

## Decisiones discutibles registradas por los anotadores

- Varias duraciones variables se anotaron con su máximo:
  - Meowth Fury Swipes, 0,8 s;
  - Feraligatr Waterfall, 1 s;
  - Solgaleo Psyshock, 0,55 s;
  - Mimikyu Play With Me, 2,8 s.
- Slowbro Telekinesis es un lanzamiento de 2,3 s con entrega `skillshot` (un rayo que golpea al
  primer rival).
- Snorlax Block cuenta como `trap`: los rivales no pueden atravesar el muro desde detrás.
- Los «impervious» o «invincible» se registran como `untargetable`/`invincible`.

## Builds de unite-db (30 nov 2026)

unite-db escribe las dos mejoras de un build en cualquier orden. Se identifican por el movimiento al
que pertenecen; los builds con una sola mejora se expanden a todas las combinaciones y los de «solo
objetos» se aplican a cada combinación. Antes se perdían 62 de 269 builds (21 Pokémon).
