# Tareas

Actualizado: 30 dic 2026.

## Completadas

- [x] Investigación: roster (102, 5 fuentes), valoraciones oficiales, datos de clasificatorias (UNITE API) y torneos (Liquipedia), reglas de customs, términos de uso del arte, fin de servicio.
- [x] Proyecto React 19 + TS 6 + Vite 8 + Tailwind 4; ESLint, Prettier, Vitest, Playwright (Chrome local).
- [x] Catálogo versionado + validación + scripts de importación/validación (catálogo, stats, assets).
- [x] Motor de generación (20 modos), validador de restricciones, balanceScore con explicación.
- [x] AnimationEngine (máquina de estados, reloj maestro, omitir/cancelar/pestaña oculta) y línea de tiempo cinematográfica.
- [x] AudioEngine sintetizado y sincronizado; volumen, silencio, limitador.
- [x] UI completa (header, hero, modos, máquina, VS, CTA + CTA anclado, acciones, pie) y paneles (modos, ajustes, exclusiones, historial, favoritos, compartir, info, estadísticas, equilibrio, acciones de tarjeta).
- [x] Compartir: enlace con IDs, texto, Discord, WhatsApp, Web Share, PNG 1:1 y 1200×630.
- [x] i18n ES/EN, SEO (meta, OG, Twitter, JSON-LD, robots, sitemap con SITE_URL), prerender + hidratación, PWA, cabeceras de seguridad (Cloudflare/Netlify/Vercel).
- [x] Pruebas: 91 unitarias, simulación estadística (19 modos × 2 000), 20 e2e (flujo, persistencia, almacenamiento corrupto, idioma, movimiento reducido, desbordes, auditoría visual, sincronía A/V).
- [x] Auditoría visual ×2 (320/390/768/960/1440) con correcciones: contraste, objetivos táctiles, nombres largos, desborde del modal de compartir, CTA bajo el pliegue, etiqueta de equilibrio truncada.
- [x] Rendimiento: tirones del primer giro diagnosticados con trazas y resueltos (precalentamiento GPU); móvil 66 → 88.
- [x] Artwork de los 102 Pokémon (WikiDex 97 + pokemonunite.jp 5, banner recortado), WebP 640/384 px, precarga acotada con emblema de respaldo, imagen para compartir con arte, avisos de derechos (por decisión del propietario).
- [x] Corrección: «Omitir» pulsado durante la preparación ahora resuelve la tirada al instante.
- [x] **Equilibrio por roles funcionales** (26 nov 2026): histórico completo de torneos (2 975 partidas, 2022–2026, Liquipedia), roles reales aprendidos con EM y validados fuera de muestra (2026), 20 pseudo-roles detectados (Urshifu, Scizor, Pawmot… juegan de jungla; Vaporeon de apoyo; Mr. Mime y Wigglytuff de tanque; Greedent de luchador). Equilibrado usa jungla/tanque/apoyo/tirador/luchador reales; regla de composición (nunca dos junglas ni ninguna) con guarda durante el relleno; balanceScore con coherencia de composición, fuerza (clasificatorias + torneos), inicio de partida y tope a 45 si solo un equipo tiene un conflicto crítico; panel «Cómo juega cada equipo».
- [x] Investigación por Pokémon (102): inicio de partida, farmeo, picos, movilidad, si el rol engaña — `docs/research/pokemon-playstyle.md`.
- [x] **Rediseño de la landing** (27 nov 2026, skills F.R.A.M.E. + MotionSites, referencia «Smoothie Slider»): escenario de modos a pantalla completa (color pastel por modo, palabra gigante, elenco elegido por datos), cortina medida de 970 ms con paralaje, paralaje de puntero, flotación, barajado en reposo, «boop», sonidos `swipe`/`pop`; página clara con tinta (contraste ≥ 5,4:1 probado) y máquina oscura como objeto; barra de modo sobre la máquina; CTA de tinta. `docs/design/FRAME.md`.
- [x] Actualización diaria: `npm run update:daily` + workflow de GitHub Actions (inactivo hasta que exista el repositorio).

## Pendientes

- [x] **Draft de torneo y counterpicks** (28 nov 2026): sección `#draft` con bans y picks
      1-2-2-2-2-1, escenarios A y B, respuesta segura, counter directo, negación, combo de doble pick,
      lectura del pick rival, termómetro, All-Star Draft, objetivos del mapa y revisión post-partida.
      Kits anotados con citas (1.608 etiquetas verificadas contra el texto fuente, 0 descartadas). Backtest: top 5 del 5.º pick 42,8 %
      frente a 18,7 % solo por popularidad.
- [x] **Equipos competitivos y entrenador** (30 nov 2026): sección `#equipos`. Buscador exacto en un
      Worker (≈ 12 M de equipos en ≈ 2 s; 0,2–1,6 s con un pick fijo), ranking de top en solitario, guion
      de teamfight, plan por Pokémon y guía de Buzzwole con citas. No predice ganadores (48 %).
- [x] **Jugadas de torneo en video** (30 nov 2026): 119 clips de 80 Pokémon en el entrenador, el top y la
      guía de Buzzwole (9), verificados fotograma a fotograma; cámara lenta, repetición y momentos. Texto
      largo plegado. Publicado el 30 nov 2026 (versión `20261130-175923`)
      con la CSP de nginx actualizada (`frame-src`).
- [x] **Páginas separadas** (11 dic 2026): `/` solo con los modos y la máquina; `/equipos/` y `/draft/`
      son páginas propias, prerenderizadas, con enlaces entre ellas y redirección de `/#equipos` y
      `/#draft`. Publicado el 11 dic 2026 (versión `20261211-152054`).
- [ ] Al publicar con dominio (`SITE_URL`): comprobar el sitemap con las tres páginas.
- [ ] `npm run check:clips` desde esta máquina: desde el 11 dic 2026 YouTube no arranca ningún video en el
      Chrome automático (también en localhost); en un navegador normal la página publicada los reproduce.
      Repetido el 15 dic 2026: sigue en 0/20 en el automático, y la jugada de Buzzwole arranca en el
      navegador integrado. Repetir desde otra red u otro equipo.
- [x] **Meta equilibrado por rol** (10 dic 2026): los 4 más jugados en clasificatoria de cada rol y un
      Pokémon por rol. Antes el 47 % de los equipos tenía tres del mismo rol (sobre todo tiradores).
- [x] **Animaciones de ruleta de vasos** (10 dic 2026): vasos con «?» que tapan cada carta, cartel de
      regla por modo, marcador de fuerza por equipo y brillo para el más fuerte. Publicado el 11 dic 2026 (versión `20261211-152054`).
- [ ] Ruleta: bajar el coste del primer giro (133 ms frente a 83 ms el 10 dic). Probado el 15 dic: se
      amplió el precalentamiento de GPU a la capa de vasos (vasos, cartel de regla, aro y brillo). En 12
      rondas A/B no mejoró (mixto la primera tanda, peor la segunda) y se revirtió. Falta una traza de
      rendimiento del primer revelado para encontrar la causa real.
- [x] **Personajes con vida propia** (14 dic 2026, referencia _Drunken Goddess Reflux_): rig de malla
      deformable sobre el arte de cada Pokémon (respiración, deriva de postura, mirada que sigue al
      puntero y a la máquina, pestañeo sustituto, inercia), sincronizado con los eventos reales de la
      máquina (sale de debajo del vaso, mareo, los vecinos reaccionan, el más fuerte salta, ola del
      equipo) y en el Pokémon del escenario. Laboratorio en `/laboratorio/`. A/B en
      `docs/reports/character-rig-report.md`. Publicado el 14 dic 2026 (versión `20261214-224329`):
      en vivo, 10 personajes tras un giro en escritorio y en móvil, sin errores de consola.
- [x] **Rig en móvil emulado** (15 dic 2026: Pixel 7, toques, CPU frenada 4×): a la par con y sin rig
      tras diferir su arranque a después del primer giro y juzgar los cuadros de la máquina.
- [ ] Rig: probarlo en un móvil real.
- [ ] e2e intermitente «history and favorites persist across reloads»: 1 fallo en la batería y 1 de 4
      repeticiones; 0 de 12 al repetirlo con y sin rig. El Escape no cerró el diálogo del historial (¿llega
      antes de que el diálogo termine de abrirse?). Investigar.
- [ ] e2e intermitente «opens the player again when YouTube gets stuck» (clips): 2 fallos en 4
      ejecuciones el 15 dic 2026 (espera «otra vez» 9 s). Ningún archivo de clips cambió salvo los datos
      de la actualización diaria; parece de tiempos bajo carga. Investigar.
- [ ] Rig: caras (párpados, bocas) requerirían capas por Pokémon a partir del arte oficial: decisión del
      propietario.
- [x] **Solo tres modalidades** (15 dic 2026, decisión del propietario): Equilibrado, Caos total y Meta.
      Se retiraron las otras 17 (y el panel «Más modos», el modo Personalizado y el Desafío diario). El
      historial y los enlaces antiguos se abren como Equilibrado; los ajustes guardados se conservan.
      (Antes, ese mismo día, se había corregido el reparto por rol de cuatro de ellas.)
- [x] **Psyduck en 3D como relieve de su render oficial** (16 dic 2026): de frente es idéntico al
      arte de UNITE, con volumen, luz y paralaje; cae al podio de Caos total, respira, se inclina
      hacia el puntero y salta al tocarlo. El modelo hecho a mano se descartó a petición del
      propietario. El mismo día, el propietario vio una parte del pico que parecía transparente: era
      un pliegue del relieve. Se arregló inflando la silueta con Poisson (sin pliegues). Luego vio
      bordes pixelados: el contorno se cortaba con un umbral de alfa; ahora se mezcla como la imagen
      2D. Publicado el 17 dic 2026 (versión `20261217-175620`).
- [x] **Psyduck completo, se gira y se le ve la espalda** (16 dic 2026): forma generada gratis con
      Hunyuan3D-2 (demo de Hugging Face) desde el render oficial, pintada en local con el render y
      los colores de cada parte, y con la cola que le faltaba. Arrastrarlo lo gira y vuelve solo a
      mirar al frente; un toque lo hace saltar. Diseño: `docs/design/STAGE-3D.md`. **Sin publicar.**
      Tras «no se parece a Psyduck de UNITE»:
      - en reposo muestra el relieve del render oficial (idéntico al arte);
      - la figura completa aparece solo al girarlo (~3°–25°), colocada en el ángulo del render.
- [x] **Figura completa apagada** (17 dic 2026): la licencia de Hunyuan3D-2 prohíbe mostrar sus
      resultados en la UE, el Reino Unido y Corea del Sur, así que `TURNING_IDS` y `MODELS` quedan
      vacíos y se publica Psyduck en relieve. La figura queda solo en local
      (`assets-src/pokemon/3d/psyduck-hunyuan.fig`, fuera de git y de la compilación). Claude no
      genera réplicas 3D de los personajes, así que no se regenerará con TRELLIS; el camino es un
      modelo hecho por el propietario en Blender.
- [ ] **Psyduck modelado a mano en Blender** (16 dic 2026, kit preparado): `tools/blender/README.md`.
      El propietario (o un artista) lo modela con la guía y la cámara del render oficial. Al
      recibir `assets-src/pokemon/3d/psyduck-blender.glb`, cargarlo en la web en lugar de la figura
      de la IA, con la misma mezcla con el render. Hace falta añadir la carga de GLB al worker.
      Blender 4.2.16 LTS instalado (16 dic, winget, desde blender.org). Kit probado en él:
      la escena se crea bien, la cámara coincide con el render al 97,1 % y la exportación
      funciona.
- [x] **Sirfetch'd más grande** (16 dic 2026): su puerro ocupaba la mitad de su recuadro y el cuerpo se
      veía chico como Pokémon central de Meta. `ART_SCALE` (`features/hero/stage.ts`) lo agranda
      ×1,3 con los pies en su sitio, en el escenario y en la máquina. Publicado el 17 dic 2026 (versión `20261217-175620`).
- [x] **Salto del podio a la máquina** (17 dic 2026, pedido del propietario): al pulsar GENERAR en el
      escenario, el Pokémon central se agacha, salta, la página baja con él, cae en el lugar del VS
      (aplastamiento y rebote) y el giro arranca para que su primer golpe llegue al aterrizar.
      Sonidos `hop` y `land`. El podio queda vacío hasta que deja la máquina. Comprobado cuadro a
      cuadro en Chrome sin ventana a 1440×900 y 390×844 (a 1/8 de velocidad) y el relevo al
      anfitrión en el mismo cuadro. Se quitó el cartel del modo que tapaba la máquina al empezar.
      Publicado el 17 dic 2026 (versión `20261217-175620`); comprobado en la dirección publicada con Chrome sin ventana (salto, relevo, giro y
      vuelta al podio, sin errores). Pendiente: verlo en un móvil real y con sonido.
- [x] **Música de apertura** (17 dic 2026, pedido del propietario): «Baby Bear» de congusbongus
      (OpenGameArt, CC BY 4.0) recortada a 28 s y tratada (ecualización, estéreo, sala, −14 LUFS);
      suena con el primer gesto en la página principal, una vez por visita, baja durante los giros;
      ajuste «Música de apertura»; crédito en Información y créditos. 4 pruebas e2e nuevas (carga
      tras el primer gesto, una sola vez, silencio con sonido o música apagados, ajuste). Aprobada
      por el propietario («Me gusta»). Publicado el 17 dic 2026 (versión `20261217-213739`):
      comprobado en la dirección publicada (se pide solo tras el primer clic, 200, sin errores).
      Pendiente: escucharla en un móvil real y en Safari (usa el AAC).
      18 dic: el propietario la encontró muy fuerte. Medido (OfflineAudioContext, BS.1770, volumen
      por defecto): los efectos de un giro dan −23,7 LUFS y la música −20,7 LUFS (3 dB por encima).
      `MUSIC_LEVEL` 0,6 → 0,21: ahora −29,9 LUFS, 6 dB por debajo de los efectos y unos 14 dB
      durante el giro. Publicado el 18 dic 2026 (versión `20261218-152810`).
- [x] **Counters en la generación de equipos** (18 dic 2026, pedido del propietario tras un Zoroark
      con muchos counters en Meta): nuevo criterio «Enfrentamientos» (15 % del equilibrio) que compara
      la presión de counters por kit de cada equipo (reglas del simulador de Draft, tabla compacta
      `src/data/counters.json`, `npm run build:counters`, también en la actualización diaria); freno
      a enfrentamientos extremos (jungla o tirador con los 5 rivales como counters, ≥ 2,8); amenazas de
      cada Pokémon con su movimiento y la frase de unite-db en «Cómo juega cada equipo». Medido: giros
      con brecha de presión ≥ 2, Equilibrado 44 % → 12 %, Meta 36 % → 7 %; extremos → 0; misma
      variedad. La etiqueta «muy equilibrado» baja de ~65 % a ~36 % porque ahora cuentan los counters.
      El ejemplo del propietario (Zoroark: 4 counters, 1,45) no lo habría cambiado: en conjunto los dos
      equipos recibían presión parecida. Publicado el 18 dic 2026 (versión `20261218-152810`): comprobado en la dirección publicada (criterio
      «Enfrentamientos» y amenazas de los 10 Pokémon en el panel, sin errores).
- [x] **Música de apertura retirada** (18 dic 2026, pedido del propietario): fuera «Baby Bear», el
      ajuste «Música de apertura», el bus de música del motor de audio y sus pruebas; quedan solo los
      efectos sintetizados. Publicado el 18 dic 2026 (versión `20261218-230401`).
- [x] **Navidad en el escenario** (18 dic 2026, pedidos del propietario; referencia wishfultree.com):
      del 1 dic al 6 ene (`?xmas=1|0`). Tras cuatro árboles rechazados y una auditoría de EE. UU.,
      China, Japón, Europa y código abierto (169 enlaces, `docs/research/xmas-integration-audit.md`),
      el propietario pidió «ambiente en toda la escena»: luz de atardecer de invierno y suelo nevado,
      nieve 3D en el borde del podio, guirnalda de luces, ventisca caricaturesca e interactiva (puntero,
      toques, GENERAR), un muñeco de nieve, un reno y abetos pequeños animados en JavaScript. Todo
      diseño propio. Sin nieve sobre las letras (se leía como relieve) y sin el árbol junto al podio
      (retirado el mismo día a pedido del propietario).
      `docs/design/XMAS-TREE.md`. Publicado el 18 dic 2026 (versión `20261218-230401`): en vivo, la
      escena completa en escritorio y teléfono y un giro, sin errores de consola.
- [x] **Muñeco, reno y nieve del podio en el estilo de los artworks** (19 dic 2026, pedidos del
      propietario: «no me agrada que esté hecho de círculos y rectángulos sólidos»; «debe ser igual a
      los artwork de los pokemones»): figuras propias con superficies lisas, contorno dorado, luz de
      borde, mechones y ojos dibujados (`scripts/xmas-sculpt`, `npm run build:xmas-props`), animadas en
      JavaScript con giros de cabeza en 3D; los tres abetos igual. La nieve del suelo, los copos y el podio
      con el mismo acabado, y la escena despejada («uno entra, uno sale»: sin esquinas borrosas ni sólidos
      3D, 90 copos en vez de 240).
      `docs/design/XMAS-TREE.md`. Publicado el 21 dic 2026 (versión `20261221-225349`).
- [x] **La llegada de la nieve** (19 dic 2026, pedido del propietario): la página abre sin rastro de nieve;
      una avalancha lo cubre todo y se asienta; los cuatro Pokémon de los costados se sacuden, suben
      formando un arco y se enciende la guirnalda que cuelga de ellos (los gorros que recibían se
      retiraron antes de publicar). `docs/design/XMAS-TREE.md`. Publicado el 21 dic 2026 (versión `20261221-225349`). Pendiente: verla en un
      teléfono real y en Safari.
- [x] **Auditoría integral** (21 dic 2026): `docs/reports/audit-2026-12-21.md`. El escenario descansa
      tras 45 s sin el visitante (hilo principal en reposo 0,21–0,34 → 0,01 s/s). Además:
      - CLS de `/draft/` y `/equipos/` 0,18–0,79 → 0;
      - accesibilidad 95/98 → 100 en las tres páginas: contraste, encabezados, nombres accesibles,
        estados de favorito y serie, pantalla y aviso de error, Enter en `<summary>`, botón de sonido,
        doble anuncio y movimiento reducido antes de hidratar;
      - metadatos y manifiesto en español;
      - iconos de 200 px en las listas;
      - precarga del service worker 689 → 343 KB.

      Publicado el 21 dic 2026 (versión `20261221-225349`).
- [x] **La máquina en invierno** (21 dic 2026, el propietario eligió 3 de 6 prototipos: 1 + 2 + 4):
      la nieve del escenario sigue hasta la máquina, con nevada ligera y banco de nieve (las luces VS y
      el gorro del Pokémon central se retiraron el mismo día). `docs/design/XMAS-TREE.md`.
      Publicado el 21 dic 2026 (versión `20261221-225349`). Pendiente: verlo en un teléfono real.
- [x] **Gorros navideños y luces de la línea VS retirados** (21 dic 2026, a pedido del propietario,
      tras rehacer los 102 gorros con su referencia y revisarlos todos): fuera del escenario, la llegada
      de la nieve, el salto y la máquina, con sus sonidos y su generador. La copia local está en
      `assets-src/retirado-2026-12-21/` (fuera de git). Publicado el 21 dic 2026 (versión `20261221-225349`).
- [x] **Base del muñeco de nieve unida al suelo** (21 dic 2026, pedido del propietario): sin las puntas
      de nieve barrida; la bola se hunde en un montículo bajo sin sombra propia y su borde y su contorno
      se desvanecen en la nieve del suelo. `docs/design/XMAS-TREE.md`. Publicado el 21 dic 2026 (versión `20261221-225349`): en vivo,
      escenario, salto y máquina en escritorio y teléfono, sin gorros ni luces VS y sin errores de
      consola.
- [x] **Tarjeta de Navidad al entrar** (24 dic 2026, pedido del propietario): «¡Feliz Navidad!» con un
      equipo de cinco Pokémon, letras de pincel propias, ramas con lazo y el mensaje de unión. Sale una vez
      por visita en temporada y la nieve llega al cerrarla. `docs/design/XMAS-TREE.md`. Publicado el
      24 dic 2026 (versión `20261224-185806`): en vivo, tarjeta, cierre, llegada de la nieve y giro en
      escritorio y teléfono, sin errores de consola. Pendiente: verla en un teléfono real y en Safari.
- [x] **Año Nuevo en lugar de Navidad** (30 dic 2026, pedido del propietario): noche con ciudad en cada
      modo, cuenta atrás 3-2-1, fuegos artificiales y confeti, los cuatro Pokémon colgados de globos
      dorados 2-0-2-7, reloj, cañón, volcán y maleta con el acabado de los artworks, la máquina en la
      plaza con globos de cada equipo y la tarjeta «¡Feliz Año Nuevo!». Retirado todo lo navideño (commit
      `488590b`). `docs/design/NEW-YEAR.md`. Publicado el 30 dic 2026 (versión
      `20261230-225104`): en vivo, tarjeta, cuenta atrás, globos 2027 y giro en escritorio y teléfono
      simulado, sin errores de consola. Pendiente: verlo en un teléfono real y en Safari.
- [x] **La cabecera cabe entera en teléfonos** (30 dic 2026, pedido del propietario): por debajo de unos
      430 px el botón de Ajustes quedaba fuera de la pantalla. Ahora marca y cinco controles comparten la fila
      hasta 320 px (el idioma muestra solo su código; bajo 360 px, solo el símbolo de la marca). A 1024 px
      los enlaces ya no se montan sobre la pestaña «Meta». Prueba en 13 anchos y las tres páginas. Publicado
      el 30 dic 2026 (versión `20261230-230001`): en vivo, Ajustes abre de 320 a 1440 px. Pendiente: verlo
      en un teléfono real.
- [ ] Decisiones de la auditoría (tabla «No aplicado» del informe):
  - `SITE_URL` o dominio, para `canonical`, `sitemap` y `og:image` absoluta;
  - 404 reales en nginx;
  - conservar `/assets` de la versión anterior al desplegar;
  - la cuenta atrás en cada recarga, como antes la nieve (¿una vez por sesión o por día?);
  - flechas y contador que repiten las pestañas;
  - texto de 8–11 px en los carretes;
  - refactor de tokens del sistema de diseño;
  - CSS de `/draft/` fuera de la portada;
  - tarea larga de la llegada (TBT/INP);
  - coste del escenario despierto (~0,2 s/s con la nieve de Navidad).
- [ ] Pulido de la figura completa: transición bajo el pico, puntas de los mechones, línea clara en
      el brazo izquierdo. Opcional: `application/octet-stream` en `gzip_types` de nginx (312 KB sin
      comprimir; cambiarlo requiere autorización).
- [x] Camino de pago descartado (16 dic 2026): el render se subió a Higgsfield con autorización
      (Rodin Gen-2.5: 12,5 créditos; Meshy 7: 38), pero la cuenta tiene 0 créditos y el propietario
      no quiere gastar. El PC (Intel UHD 620, 8 GB) no puede generar el modelo en local.
- [ ] Figuras 3D: revisión de Psyduck por el propietario; después, si le gusta, Mew (Equilibrado)
      y Sirfetch'd (Meta), que solo necesitan añadirse a `CHARACTER_IDS` y `RELIEFS`.
- [x] **Decorado 3D del escenario** (15 dic 2026, decisión del propietario): maqueta original por
      modo detrás del escenario 2D (podio bajo el Pokémon central + figuras del modo), three.js en
      un fragmento diferido, solo escritorio; pausa en los giros, se duerme a los 14 s, regulador.
      Todo el 3D se dibuja en un worker con `OffscreenCanvas` (cero tareas largas en el hilo
      principal). `docs/design/STAGE-3D.md`. Publicado el 15 dic 2026 (versión `20261215-224900`):
      en vivo arranca en el worker (contexto 52–56 ms, compilación 56–93 ms) y se pausa en los giros.
- [x] **Rig más profundo** (15 dic 2026): zonas flexibles medidas en cada silueta (colas, alas,
      orejas; 95 de 102 Pokémon) en el Pokémon del escenario; el equipo que gana una partida de la
      serie celebra con 🏆; el anfitrión opina 😬 / 😮 según el equilibrio; golpe más fuerte (+5,8 dB,
      sacudida de la máquina). Publicado el 15 dic 2026 (versión `20261215-224900`).
- [ ] Draft: reacciones de los Pokémon elegidos — **descartado por ahora**: iconos de 44 px y los
      datos no dicen quién gana un enfrentamiento (`CHARACTER-RIG.md` § 5 ter).
- [ ] Decorado 3D: probarlo en un móvil potente con `?3d=1` antes de activarlo en móviles.
- [x] Decorado 3D: algunos arranques no ocurrían. Causa: el efecto que trae al resto de los Pokémon
      cancelaba temporizadores ajenos con `clearTimeout(id de requestIdleCallback)`. Corregido el
      15 dic 2026; 12 de 12 arranques correctos después.
- [x] **El Pokémon del modo pone en marcha la máquina** (15 dic 2026): aparece en el hueco del
      «VS», golpea la fila morada y después la naranja (cada golpe arranca su fila) y actúa con emojis
      (👊 💥 🤔 🖐️ 👉 ✨); sonidos originales de golpe, vidrio, latido y destello. Misma duración.
      Corregido el mismo día: solo salía en el primer giro (el separador «VS» entero se recreaba en
      cada resultado; ahora solo se recrea la insignia) y cada fila tiene su propio 👊/💥 para que a
      velocidad rápida no se pisen. La prueba e2e exige dos giros seguidos. Publicado el 15 dic 2026
      (versión `20261215-185722`): en vivo, el anfitrión sale también en el segundo giro.
- [x] **Serie al mejor de 3 con la regla All-Star Draft** (15 dic 2026): los 10 Pokémon de cada partida
      quedan vetados para ambos equipos el resto de la serie; marcador, «¿Quién ganó?», cartel de regla
      y lista de vetados; persiste al recargar. Publicado el 15 dic 2026 (versión `20261215-185722`).
- [x] **Rig: celebración por rol y duelo de miradas** (15 dic 2026): al completar el equipo, cada
      Pokémon celebra según el rol que juega en su alineación; al terminar, el más fuerte y el más
      fuerte del rival se sostienen la mirada.
- [x] **Propuesta de mecánicas** a partir de partidas de _Drunken Goddess Reflux_:
      `docs/research/drunken-goddess-mechanics.md`. Sin implementar: la elección es del propietario.
- [x] **Clips que no se abrían** (30 nov 2026): 43 de 119 daban error 150 porque la página se abría por
      IP. Redirección al nombre del servidor en nginx, reintento automático de los arranques atascados,
      mensajes según la causa y `npm run check:clips`. Publicado el 30 nov 2026
      (versión `20261130-211034` y nginx): entrando por la IP, 20 de 20 transmisiones se reproducen.
- [ ] Clips: más jugadas de top en solitario (las transmisiones casi no lo enfocan) y los 22 Pokémon
      sin clip; revisar los 17 de confianza media; añadir clips del Aeos Crown cuando se juegue.
- [ ] Equipos: validar con jugadores el ranking de top y las misiones del entrenador.
- [ ] Equipos: curar guías como la de Buzzwole para los Pokémon más usados en top.
- [ ] Draft: confirmar en el Discord del torneo qué legendario usa la clasificatoria (la cobertura
      dice Groudon) y si hay bans globales («por determinar» en start.gg).
- [ ] Draft: añadir las partidas del Aeos Crown 2027 en cuanto Liquipedia las publique
      (`npm run update:daily` ya las recoge); el parche Echoes of Aeos aún no tiene partidas pro.
- [ ] Draft: revisar con jugadores de la escena las reglas de kit (p. ej. el umbral de movilidad
      3,5) y los casos dudosos de `docs/research/kits/README.md`.

- [x] Optimización del arte en giro (variante de 200 px, celdas ocultas al aterrizar, sombra sin filtro): giros 2–5 con 0–2 frames > 25 ms (antes 1–6).
- [ ] Primer giro tras cargar: 7–13 frames > 25 ms en la fase de revelado (rasterizado de GPU; causa exacta sin aislar).
- [ ] **Retirar el arte** si el titular lo solicita (procedimiento en ASSET_LICENSES.md); idealmente, normalizar el tamaño visual por Pokémon (`--art-scale`).
- [ ] **Revisar nombre y dominio** («UNITE» es parte de una marca registrada) antes de publicar.
- [x] **Despliegue** (27 nov 2026, autorizado por el propietario): VPS propio con nginx, puerto 8080, HTTP (`deploy/nginx/unite-spin.conf`, `scripts/deploy-vps.sh`, `docs/DEPLOYMENT.md` § VPS propio). Comprobado desde fuera: tirada completa en escritorio y móvil, sin errores de consola, gzip y caché correctos.
- [ ] Dominio + HTTPS para el despliegue (certbot) y recuperar HSTS, `upgrade-insecure-requests` y COOP; compilar con `SITE_URL`.
- [ ] Pruebas manuales con NVDA / VoiceOver / TalkBack.
- [ ] Pruebas en móviles físicos de gama media; INP de campo (RUM) si se activa analítica.
- [ ] Verificación acústica de la sincronía (micrófono + cámara rápida).
- [ ] Rendimiento móvil simulado ≥ 90 de forma estable (antes del rediseño, mediana 88). Con el escenario el LCP móvil simulado es la imagen central, ~3,0 s: probar una variante de ~480 px para el sujeto y medir en dispositivos reales (A/B en `docs/reports/performance-report.md`). También: prerender por idioma (`/en/` con hreflang) y aligerar la hidratación.
- [ ] Traducciones PT / JA / FR (la arquitectura las admite; los nombres JA del catálogo ya existen).
- [ ] Proveedor de analítica con consentimiento (la capa de eventos ya está instrumentada).
- [ ] Nuevos snapshots competitivos cuando se publiquen (UNITE API semanal; Aeos Crown 2027 desde el 5 dic 2026) — ahora automático con `npm run update:daily` una vez programado.
- [x] **Actualización diaria programada** (26 nov 2026): tarea local de Windows «UNITE Spin - actualizacion diaria», 08:00 cada día (`scripts/daily-update.cmd`, log en `logs/daily-update.log`). Solo actualiza y compila en local.
- [ ] Publicar los datos diarios en la web: ya hay despliegue manual (`scripts/deploy-vps.sh`); automatizarlo (p. ej., que la tarea diaria despliegue tras compilar) es decisión del propietario.
- [ ] Las guías usadas (Game8, GameWith) son anteriores al parche del 12 nov 2026: repetir la investigación de guías cuando se actualicen (`docs/research/playstyle.research.json`).
- [ ] Revisar a mano los Pokémon con pocas partidas profesionales (Reshiram, Solgaleo, Morpeko, Toxtricity, Flareon, Jolteon): su rol funcional depende del _prior_ (kit + guías).

- [ ] Imagen OG y PNG para compartir siguen con el estilo oscuro anterior: valorar versión pastel.
- [ ] Escuchar los sonidos nuevos (`swipe`, `pop`) en altavoces reales y móviles; ajustar niveles si hace falta.

## Bloqueadas

- [ ] Captura de clasificatorias de **octubre exacto 2026**: no existe en UNITE API ni en Wayback (se usa 2–9 nov, mismo parche).
- [ ] Datos de regionales ago–oct 2026: Liquipedia no tiene picks/bans registrados.
- [ ] Licencia del arte oficial: no existe; se usa sin licencia por decisión del propietario (ver ASSET_LICENSES.md).
