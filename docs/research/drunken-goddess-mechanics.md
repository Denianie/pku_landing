# Mecánicas de *Drunken Goddess Reflux* que podría adoptar UNITE Spin (15 dic 2026)

Petición del propietario: revisar partidas del juego y sugerir mecánicas para la página.
**Implementada la 1** (serie al mejor de 3 con All-Star Draft, 15 dic 2026: `docs/ALGORITHMS.md`
§ 10). Las demás siguen siendo propuestas. Se toman ideas de diseño, no contenido; el tema del
alcohol no pasa a un sitio de Pokémon para todas las edades.

## Fuentes

- **Partidas en vídeo**, revisadas con hojas de cuadros:
  - «99 Showdowns in Hell: Round 99» (Rinju Channel, `youtube.com/watch?v=inMVjErCkp0`), partida completa.
  - «"Darling" animations (and Drunken Deceptions)» (Annie Mood, `youtube.com/watch?v=Kq__rwEwQac`).
  - «Todos los finales» (PhillPlays, `youtube.com/watch?v=pYra1uznHv8`).
- **Fichas de fans**:
  - meowdb: [reglas](https://meowdb.com/db/drunken-goddess-reflux/rules), [bebidas](https://meowdb.com/db/drunken-goddess-reflux/drinks) y [almas](https://meowdb.com/db/drunken-goddess-reflux/souls/gluttonous-soul-i).
  - [Guía de cartas](https://www.whisperofthehouse.com/drunken-goddess-reflux/cards).
  - [Astaquila](https://tposegaming.com/drunken-goddess-reflux-astaquila/).
  - [Logros, en ruso](https://cubiq.ru/gayd-pukey-goddess-shot-trick-kak-poluchit-vse-35-dostizheniy-i-proyti-na-100/).
- La página de Steam tiene verificación de edad y no se eludió.

## Cómo se juega (lo observado)

- **Ronda**:
  - Tres vasos boca abajo con «?» encima.
  - Antes de elegir se juegan cartas.
  - Con el botón «Pick a Shot!» se elige un vaso y se bebe.
  - Lo que contiene cada vaso suma a la embriaguez; el agua resta 3.
- **Marcador** FEMME / YOU: embriaguez actual y máxima de cada lado, una barra vertical y números
  «−3» que saltan al recibir un trago.
- **Mano de cartas** en abanico bajo la pantalla, con un tope de cartas en la mano («Hand Size Limit
  Exceeded»: hay que descartar una). Algunos ejemplos:
  - *Check* destapa un vaso.
  - *Double-Fist* hace que el jugador se lleve dos vasos.
  - *Cool Off* baja la embriaguez a cambio de bajar el máximo.
  - *Heaven or Hell* es una moneda al aire que convierte un vaso en agua o en el más fuerte.
- **Reglas de engaño**: Femme impone una regla que cambia la partida (Double, Triple, Last Call,
  Limit…). Aparece en un panel y va cambiando según avanza la partida.
- **Entre rondas**, un menú con cuatro opciones: seguir, explorar, charlar o cambiar el ambiente.
- **Progresión**:
  - Monedas con «+20» al ganar, almas que se compran para desbloquear bebidas y cartas.
  - Velas como vidas extra, llaves que amplían la mano.
  - 35 logros, 11 finales y el modo «99 Showdowns».

## Propuestas para UNITE Spin

Ordenadas por valor para quien organiza partidas personalizadas. Todas respetan que **el resultado
se calcula antes de la animación**.

| # | Del juego | En UNITE Spin | Para qué sirve | Esfuerzo |
|---|---|---|---|---|
| 1 | Reglas de engaño que cambian a lo largo de la partida | **Serie al mejor de 3 con regla de la casa.** La partida 1 es normal. En la 2 y la 3, la máquina estampa una regla. Una opción es la regla real del Aeos Crown LATAM, «All-Star Draft» (los 10 Pokémon de la partida anterior quedan vetados para ambos el resto de la serie); otra, una de las reglas del Draft Challenge. Lleva un marcador de serie (1-0, 1-1). | Organizar una serie completa sin repetir Pokémon y entrenar el formato real del torneo | Medio |
| 2 | «Pick a Shot!»: el jugador elige qué vaso levanta | **Revelado a mano (opcional).** Al detenerse los rodillos, los vasos se quedan bajados y cada capitán toca cuál levantar. Al terminar el tiempo o pulsar «Omitir», se levantan solos. | Suspense y protagonismo en directo (streams, lobbies con amigos) | Medio |
| 3 | Carta *Check* (destapar un vaso) | **Vistazo:** durante el giro, cada equipo puede tocar una carta tapada y levantar ese vaso antes. Solo es presentación. | Interacción sin coste; combina con la 2 | Bajo |
| 4 | *Heaven or Hell* (moneda al aire) | **Moneda de lado:** al final, una moneda decide qué equipo elige lado o primer pick. | Resuelve una discusión real de las partidas personalizadas | Bajo |
| 5 | Mano de cartas limitada | **Comodines por equipo en la serie:** cada equipo tiene, por ejemplo, 2 re-rolls y 1 intercambio, visibles como cartas bajo su cabecera. Hoy los re-rolls son ilimitados. | Que nadie repita tiradas hasta conseguir el equipo que quiere | Medio-alto |
| 6 | Femme comenta lo que pasa | **Comentarios de la casa:** frases cortas basadas en los datos («Sin doble jungla», «El más fuerte: Zeraora», «Equipos muy parejos»), dichas por el Pokémon del escenario o junto a la máquina | Personalidad y explicación del equilibrio, sin inventar nada | Bajo |
| 7 | Marcador actual / máximo | **Segunda barra en la cabecera:** cobertura de roles (5/5) junto a la fuerza | Leer el equilibrio de un vistazo | Bajo |

**Recomendación**: la **1** (serie con All-Star Draft) por su utilidad real, y la **4** y la **6**
por su poco coste. La 2 y la 3 dan más espectáculo, pero añaden espera: si se hacen, que sean
siempre opcionales y que se puedan omitir.

## Lo que no conviene adoptar

| Del juego | Motivo |
|---|---|
| Monedas, tienda, almas y desbloqueos | Bucles de retención que CLAUDE.md descarta (rachas, escasez, casino). Además, no hay cuentas ni servidor |
| Velas (vidas extra) y finales por logros | No hay partida que ganar o perder en un generador de equipos |
| Embriaguez, vómito y bebidas | Tema adulto; Pokémon es para todas las edades |
| Sacudidas de pantalla y transiciones con glitch | Accesibilidad (movimiento reducido) y coste de GPU |
