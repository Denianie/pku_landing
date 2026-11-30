# Jugadas de torneo (clips)

`batch-0.json` … `batch-5.json` describen tramos de 8 a 30 s de transmisiones **oficiales** de torneos
de la temporada 2026 (Mundial, NAIC, EUIC, PUACL, LAIC, playoffs regionales y ligas). Se anotaron el
30 nov 2026. `npm run build:clips` los valida y genera `src/data/clips.json` y
`docs/reports/clips-report.md`.

No se descarga ni se aloja ningún video: solo se guardan el identificador de YouTube, el segundo de
inicio, el de fin y una descripción propia. La página los reproduce con el reproductor incrustado de
YouTube (`youtube-nocookie.com`), y solo cuando alguien pulsa reproducir.

## Cómo se hicieron

1. **Dónde buscar.** Liquipedia da las alineaciones de cada partida y, en varias ligas, el segundo
   exacto de la transmisión. Las transcripciones automáticas de YouTube sirvieron para ubicar las
   jugadas que narran los comentaristas.
2. **Verificación.** Cada tramo se reprodujo incrustado y se revisó fotograma a fotograma (uno cada
   0,8–1,6 s). Solo entra si el Pokémon se ve y se ve la jugada. Que un comentarista lo nombre no basta.
3. **Anotación.** `batch-0` (Buzzwole y top) se anotó a mano; `batch-1` a `batch-5` los anotaron cinco
   agentes con las mismas reglas. Después se volvió a ver una muestra al azar de 6 clips de los agentes:
   los 6 coincidían con su descripción.

## Campos

- `kind`: la misión que se ve (engage, front, damage, peel, secure), `lane` (en línea) o `mistake`
  (error a evitar).
- `team` / `color`: equipo del Pokémon y color de sus barras en pantalla.
- `moments`: segundos absolutos con lo que pasa; `see`: qué mirar, en una frase.
- `evidence`: qué se vio y en qué segundos (no se publica).
- `confidence`: `high` = Pokémon y jugada vistos; `medium` = Pokémon visto, movimiento exacto deducido
  del efecto o de la narración (la página lo dice).
- `topics` (solo Buzzwole): secciones de su guía que ilustra.

## Comprobaciones de `build:clips`

- Formato, duración, textos en los dos idiomas y momentos dentro del clip.
- **Alineación contra Liquipedia**: si la partida está y el Pokémon no figura en ese equipo, el clip se
  descarta. Si la partida no está en Liquipedia, queda marcado como «visto en la transmisión».
- **Incrustación**: el oEmbed de YouTube confirma que el video sigue público e incrustable. Corre también
  en `update:daily`; si un video desaparece, sus clips salen solos.

- **Reproducción real**: el oEmbed no sabe desde dónde se abre la página, y YouTube rechaza muchas
  transmisiones en direcciones numéricas. `npm run check:clips -- --origin <dirección publicada>` las
  reproduce como un visitante. Hay que correrlo al publicar o al añadir videos.

## Límites conocidos

- Todas las partidas son anteriores al parche del 12 nov 2026 (Echoes of Aeos). La página lo avisa.
- Las transmisiones enfocan sobre todo los teamfights: hay pocas jugadas de top en solitario.
- 22 Pokémon no tienen clip, la mayoría sin partidas profesionales en 2026.
- La final del LAIC 2026 se jugó en noviembre de 2025 (es de la temporada 2026).
