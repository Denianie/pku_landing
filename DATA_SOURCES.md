# Fuentes de datos

Todas las consultas: **26 nov 2026**. Notas completas de investigación, conflictos y datos en bruto:
[`docs/research/roster-notes.md`](docs/research/roster-notes.md),
[`docs/research/competitive-notes.md`](docs/research/competitive-notes.md),
`docs/research/*.research.json`.

Política: ningún valor se inventa. Lo no verificable es `null`; los modos que dependen de datos
ausentes se desactivan y explican el motivo. Falta de datos ≠ cero selecciones.

## 1. Catálogo — `src/data/pokemon.json` (v2026.11.26, 102 licencias)

| Campo                                                                                               | Fuente                                                                                      | Tipo                                        | Fiabilidad                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roster, nombres EN/JA, rol                                                                          | pokemonunite.jp (TPC Japón, lista completa EN/JA) — https://www.pokemonunite.jp/en/pokemon/ | Oficial                                     | Muy alta                                                                                                                                                                                                              |
| Conteo (102)                                                                                        | pokemonunite.jp, Serebii, Bulbapedia (copia Wayback 12 nov 2026), Game8, unite-db           | Oficial + terceros (5 coinciden)            | Muy alta                                                                                                                                                                                                              |
| Nombres ES (80 de 102)                                                                              | unite.pokemon.com es-es / es-mx                                                             | Oficial                                     | Alta; 22 sin página oficial en español → se usa el nombre inglés                                                                                                                                                      |
| Valoración de 5 ejes (Ataque, Resistencia, Movilidad, Anotación, Apoyo), escala 0–5 en pasos de 0,5 | Voto mayoritario: unite.pokemon.com, PokéWiki (0–10 ÷ 2), Game8, Serebii (0–10 ÷ 2)         | Oficial + terceros; ≥ 2 fuentes por gráfico | Alta; el sitio oficial tiene errores de copia documentados (Latias, Comfey, Duraludon, Gyarados, Charizard, Greedent). Los 20 Pokémon ausentes del sitio oficial (desactualizado desde nov 2025) dependen de terceros |
| Alcance (Melee/Ranged), dificultad                                                                  | Sitio oficial + Serebii + unite-db + Bulbapedia                                             | Oficial + terceros                          | Media en dificultad (23 conflictos, etiquetas de lanzamiento)                                                                                                                                                         |
| Tipo de ataque (físico/especial)                                                                    | Serebii, unite-db, Bulbapedia, Game8                                                        | Terceros (no oficial)                       | Media                                                                                                                                                                                                                 |
| Fechas de lanzamiento                                                                               | Notas oficiales + Game8 + Bulbapedia                                                        | Oficial + terceros                          | Alta                                                                                                                                                                                                                  |
| Carriles recomendados                                                                               | Game8 «Best Lanes» (guía comunitaria)                                                       | Terceros                                    | Baja–media; solo forma parte del _prior_ de jungla del modelo de roles funcionales (§ 4 bis)                                                                                                                          |
| Nº de Pokédex                                                                                       | Serebii (nombres de sprites)                                                                | Terceros                                    | Alta                                                                                                                                                                                                                  |

Versión del juego del catálogo: _Echoes of Aeos_ (12 nov 2026; Ver. 1.25.1.1 según un tercero, las notas oficiales no dan número).
Las valoraciones de 5 ejes son orientativas, no reflejan parches de balance y varias licencias
comparten gráfico idéntico: se usan solo para comparar la **forma** de los equipos.

## 2. Clasificatorias — `src/data/meta/2026-10/ranked-uniteapi-2026-11-02.json`

|                  |                                                                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Fuente           | UNITE API — https://uniteapi.dev/en/meta (agregador no oficial)                                                                                |
| Periodo cubierto | **2–9 nov 2026** (no octubre: no existe captura de octubre; Wayback sin capturas sep–nov)                                                      |
| Versión          | _Vortex of Astral Thunder_ (activa 13 oct – 12 nov 2026, la misma de la segunda mitad de octubre)                                              |
| Muestra          | 83 055 partidas · 102 Pokémon con pick/win/ban                                                                                                 |
| Metodología      | Pick rate = % de partidas en que aparece (suma ≈ 1000 %); win rate = % ganado; ban rate (suma 272 %, denominador no documentado)               |
| Limitaciones     | Rango/región/colas no indicados; captura con ~17 días de antigüedad; datos de terceros                                                         |
| Uso              | Meta / Anti-Meta (presencia = pick + ban, top/bottom 20), Meta vs Anti-Meta, criterio «rendimiento» del equilibrio (win rate, tolerancia 4 pp) |

## 3. Torneos — `src/data/tournaments/`

| Snapshot                                                                                                                                | Periodo              | Partidas                 | Tipo                    | Uso                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------ | ----------------------- | ----------------------------------------------------------------------------- |
| Pokémon UNITE World Championship 2026 (San Francisco) — https://liquipedia.net/pokemon/Pokemon_UNITE_World_Championship/2026/Statistics | 28–30 ago 2026       | 84 (840 picks, 498 bans) | Internacional, Tier 1   | **Activo** (`2026-10`): Tournament Picks, Forgotten Legends, Draft «olvidado» |
| Asian Games 2026                                                                                                                        | 25–27 sep 2026       | 4                        | Internacional (parcial) | Archivo `2026-h2`, no se usa                                                  |
| UCS 2026 Final Stretch                                                                                                                  | 12–14 jun 2026       | 38                       | Internacional           | Archivo `2026-h1`                                                             |
| UCS 2026 Thailand                                                                                                                       | 2–3 may 2026         | 34 (bans incompletos)    | Regional                | Archivo `2026-h1`                                                             |
| UCS 2026 Europe League                                                                                                                  | 17 ene – 26 abr 2026 | 89                       | Regional                | Archivo `2026-h1`                                                             |

Obtenido vía API pública de Liquipedia (la web mostraba verificación humana; no se eludió).
Ningún regional de ago–oct 2026 tiene picks/bans en Liquipedia. Liquipedia omite los Pokémon
nunca elegidos ni vetados: los **elegibles** (lanzados antes del evento) cuentan como 0; los no
lanzados (Morpeko, Toxtricity, Jolteon, Flareon) se excluyen del denominador.
Umbral: ≥ 40 partidas de torneo en el periodo para habilitar los modos de torneo.

## 3 bis. Histórico completo de torneos — `src/data/history/tournament-games.json`

|              |                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fuente       | Liquipedia (wiki de Pokémon) — https://liquipedia.net/pokemon/ · contenido **CC-BY-SA 3.0** (atribución aquí y en «Info»)                                                         |
| Cobertura    | **2 975 partidas** con 5 + 5 picks de **86 torneos**, 23 ene 2022 → 27 sep 2026 (2022: 208 · 2023: 471 · 2024: 963 · 2025: 733 · 2026: 600). Liquipedia no registra picks de 2021 |
| Método       | API MediaWiki: todas las páginas que incrustan `{{Map}}` (una por partida) + la `{{Infobox league}}` del torneo (tier, fechas). ≤ 1 petición / 2,5 s, lotes de 50 páginas         |
| Descartes    | 4 partidas con picks incompletos, 61 duplicadas, 38 sin fecha; 64 con la fecha de fin del torneo (sin fecha de partida)                                                           |
| Uso          | Aprender los **roles funcionales** y la **fuerza en torneos** (`npm run build:model`); no se empaqueta en la app                                                                  |
| Limitaciones | Cobertura desigual por región y año; las partidas antiguas reflejan parches antiguos (por eso se ponderan por antigüedad: semivida 365 días para roles, 180 para fuerza)          |

## 3 ter. Datos del kit — unite-db

https://unite-db.com/pokemon.json (comunidad): niveles de evolución, nivel de cada mejora de
movimiento, tipo de movimiento (Dash, Sure Hit…), enfriamientos y etiquetas de build
(«Path Tank», «Center Damage»…). Caché local `assets-src/unitedb/` (no se publica). Se usan el
nivel de la primera mejora (pico de poder), las opciones de desplazamiento y las etiquetas de
build (en el _prior_ de roles).

## 3 ter bis. Mecánicas de cada movimiento — `docs/research/kits/`

Anotación movimiento a movimiento del texto de unite-db (28 nov 2026): control duro (tipo,
segundos, entrega apuntada/habilidad/área/condicional), ralentizaciones, anticuración,
movilidad, imparable, escudos, curas, limpieza, invulnerabilidad, remate y bonificación contra
salvajes. Cada etiqueta lleva una cita literal que `npm run build:draft` vuelve a comprobar contra
el texto vigente (las que no aparecen se descartan y se listan en
`docs/reports/draft-model-report.md`). Criterios y correcciones: `docs/research/kits/README.md`.

## 3 ter ter. Guías de Buzzwole y de top (30 nov 2026)

Leídas para la guía de Buzzwole (`src/i18n/locales/coach.*.ts`): unite-guide.com/pokemon/buzzwole
(avisa de que ya no se mantiene; sin fecha), hotspawn.com (28 feb 2026) y la nota oficial de
lanzamiento (unite.pokemon.com, sin fecha visible). Sobre el top en solitario no se encontró una
fuente actual: la de Stadium Gaming es de la era de Rotom y Zapdos (≈ 2021) y las de 2026 no
cubren el tema; por eso el ranking es una heurística declarada. Game8 no se usó aquí (rechaza la
lectura automática).

## 3 ter ter bis. Jugadas de torneo en video (30 nov 2026)

Transmisiones oficiales de la temporada 2026 en los canales de YouTube Pokémon UNITE y Play Pokémon
(Mundial, NAIC, EUIC, PUACL, LAIC, playoffs y ligas regionales). Se enlazan por identificador y
segundos, y se reproducen con el reproductor incrustado de YouTube; no se copia ningún video ni
fotograma. Las alineaciones se contrastan con Liquipedia. Lista de videos y cobertura:
`docs/reports/clips-report.md`; método: `docs/research/clips/README.md`.

## 3 ter ter ter. Reglas y mapa del Aeos Crown 2027

- Reglas LATAM Sur (consultado 28 nov 2026):
  https://www.start.gg/tournament/pok-mon-unite-aeos-crown-2027-regional-qualifier-latin-america-south/details
  — 5 dic Draft Pick con 3 bans, Bo3 (gran final Bo5); 12–13 dic «Modo Veto con Descarte»;
  lado: mejor cabeza de serie en la partida 1, luego el perdedor. Manual UCS 2026 (rev. 21 may 2026).
- All-Star Draft: notas del parche del 16 abr 2026 — https://www.pokemonunite.jp/en/topics/battle/20260415-1/
- Último parche: Echoes of Aeos (12 nov 2026) — https://www.pokemonunite.jp/en/topics/update/20261112-1/
- Objetivos de Theia Sky Ruins (Rayquaza, Groudon, Kyogre a las 2:00; Regis a las 7:00, Regidrago a
  las 8:00): guías de Game8 (https://game8.co/games/Pokemon-UNITE/archives/386218, …/549139,
  …/598508) y foro oficial (https://community.pokemon.com/en-us/discussion/19885). Que la
  clasificatoria use el mapa de Groudon solo lo dice la cobertura de Alerta Geek (23 nov 2026):
  la UI pide confirmarlo.

## 3 quater. Investigación de guías — `docs/research/playstyle.research.json`

Tres pasadas de investigación sobre las guías de Game8 de cada Pokémon (actualizadas del 21 sep
al 13 oct 2026, **antes** del parche del 12 nov 2026) y GameWith JP donde Game8 no dice nada:
fuerza al inicio de partida, dependencia del farmeo, picos, movilidad, estilo y si el rol oficial
engaña, con URL. Son **opiniones de guía parafraseadas**, no datos oficiales; `null` cuando la
guía no lo dice; algunos valores «bajo» de farmeo en apoyos están marcados como inferidos. Uso:
criterio «inicio de partida» del equilibrio y, solo para Pokémon con pocas partidas
profesionales, el carril recomendado. Resumen legible: `docs/research/pokemon-playstyle.md`.

## 4 bis. Modelo competitivo — `src/data/competitive-model.json`

Generado por `npm run build:model` (detalles y validación en `docs/ALGORITHMS.md` § 4 y
`docs/reports/competitive-model-report.md`): pertenencia de cada Pokémon a los 5 roles
funcionales aprendida de las partidas profesionales, composiciones que usan los equipos
profesionales, percentiles de coherencia, pico de poder, desplazamientos, datos de guías y fuerza
(percentiles de win rate en clasificatorias, win rate y presencia en torneos).

## 4. Reglas de partidas personalizadas

Fuentes: Game8, Bulbapedia. En selección normal el mismo Pokémon puede estar en ambos equipos
(no dos veces en uno); en **Draft Pick** no se repite entre equipos y los vetos afectan a ambos.
Por eso los duplicados entre equipos están desactivados por defecto (configurables).

## 5. Estado del juego

Aviso oficial (26 oct 2026): fin de servicio el **23 mar 2027 00:00 UTC** —
https://unite.pokemon.com/en-us/news/unite-end-of-service/ (en `src/data/meta/index.json`).

## Actualizar

Diario (automatizable, ver `docs/DEPLOYMENT.md` § Datos diarios):

```bash
npm run update:daily            # Liquipedia (incremental) + unite-db + UNITE API (si hay semana nueva)
                                # → histórico → modelo → validación → tests unitarios
```

- UNITE API publica **una semana** de clasificatorias cada vez y a día de hoy lleva 17 días sin
  publicar: la comprobación es diaria, pero los datos de clasificatorias cambian cuando la fuente
  publica. Cada semana nueva se importa como periodo `AAAA-MM`; con `autoAdvance: true` en
  `src/data/meta/index.json` pasa a ser el periodo activo de clasificatorias y las semanas
  anteriores se mueven a `src/data/meta/archive/` (se conservan, fuera del bundle). El periodo de
  referencia (octubre 2026) y el de torneos (`tournamentPeriod`) no se tocan.
- Cada ejecución añade una línea a `docs/reports/data-updates.md`.

Manual:

```bash
npm run update:catalog -- --from docs/research/roster.research.json --version AAAA.MM.DD
npm run update:stats   -- --from nuevo-competitive.json --period AAAA-MM
npm run fetch:tournaments && npm run build:tournaments && npm run build:model
```

Los snapshots existentes nunca se sobrescriben (salvo `--force`).
