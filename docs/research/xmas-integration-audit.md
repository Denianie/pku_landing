# Auditoría: cómo se integra un elemento navideño con naturalidad (18 dic 2026)

Pedido del propietario: el árbol del escenario no le gusta (diseño, posición y cómo se ve junto al
resto de la página). Antes de rediseñarlo se auditó cómo lo hacen el código abierto y sitios
profesionales de **EE. UU., China y Japón**, más la plantilla que aportó
(`TL122022/Christmas-Website-Template`), solo como referencia de análisis.

Método: cuatro investigaciones en paralelo con búsqueda web y lectura de páginas, código y datos de
repositorios. No se descargó ni ejecutó nada de terceros, ni se copió código ni imágenes. Lo marcado
**(NV)** no se pudo comprobar en la fuente primaria (página bloqueada, solo imágenes o solo el
resumen del buscador).

## 1. Fuentes principales

**Plantilla del propietario** — `github.com/TL122022/Christmas-Website-Template` (Codingstar).
Sin licencia (todos los derechos reservados) y con el código vacío: `index.html`, `style.css` y
`main.js` solo tienen comentarios de sección; el código completo es de pago. Se analizó su captura
y su imagen del árbol: un PNG plano de dos verdes, pisos festoneados con nieve, pocas bolas, sobre
una mancha clara propia y una elipse de suelo nevado; el árbol ocupa un tercio del ancho y equilibra
el titular. Falla al mezclar ese árbol plano con renders 3D de plastilina en otras secciones.

**Código abierto**
- Codrops, «The Making of The Aviator» (three.js): canvas transparente sobre el fondo CSS, niebla
  del mismo color que el fondo, una sola paleta de 6 colores, luz hemisférica + direccional cálida.
- Bruno Simon, folio-2019 (MIT): matcaps; el suelo tiñe la parte baja de los objetos («indirect
  color»); sombras como planos de un tono oscuro del suelo, nunca negras.
- three.js `webgl_shadow_contact` y drei `ContactShadows` (MIT): sombra de contacto suave y teñible,
  calculada una vez.
- `cconsta1/christmas-scene` (MIT): un solo modelo de luz para todo, brillos como sprites, sin bloom.
- Antiejemplos: árboles de partículas con mezcla aditiva y bloom (solo funcionan en fondo oscuro;
  juejin.cn) y árboles PBR con ambiente alto y bolas metálicas sin entorno (qiita.com): se ven pegados.
- Nieve: `hcodes/snowflakes` y `react-snowfall` (MIT): copos con el color por variable, tamaños y
  opacidades variados, pocos copos.

**EE. UU.**
- Pokémon UNITE, Holiday Festivities 2021–2024 (unite.pokemon.com, serebii.net): el invierno cae
  sobre el mapa que ya existe (Remoat nevado, fauna de hielo), los personajes llevan Holowear con
  gorro, los derrotados son muñecos de nieve; el árbol del lobby está al fondo y se ilumina jugando.
- Pokémon GO Winter Holiday 2026 y Pokémon Center 2025: Pokémon disfrazados; un Pikachu «vestido
  de árbol»: el personaje es el adorno.
- Google Doodles: se viste el logotipo (bolas en lugar de las «o», luces enrolladas en las letras).
- Starbucks (vasos 2025), Apple (fiestas, paleta propia en vez de rojo y verde), Disney (luces sobre
  la silueta del castillo), Overwatch y League of Legends (mapas y cajas existentes, mismas texturas).

**China**
- Bilibili, banner de invierno: las mascotas viven en la escena nevada en su estilo de siempre;
  unas 8 capas con paralaje y árboles de fondo desenfocados; vuelve al reposo al quitar el cursor.
- Tmall Navidad 2025: el logotipo intacto, envuelto por una cinta; blanco, oro y un solo acento rojo.
- JD «冬天来京东»: mascota y logotipos en versión peluche: cambio de material, no objeto nuevo.
- Juegos (宝可梦大集结, Genshin, 决战!平安京): skins de temporada de personajes existentes **(NV)**.

**Japón**
- Pokémon UNITE Japón, eventos Holiday (4gamer.net): mismos patrones que en EE. UU.
- Pokémon Center «Holiday Blessings» 2025 (famitsu.com): Sudowoodo con jersey, guirnalda estilo
  Minior: los Pokémon hacen de adornos.
- Splatoon 3 FrostyFest: nieve acumulada sobre las plazas que el jugador conoce.
- Starbucks Japón 2025: tres colores y texturas blandas sobre los productos de siempre.
- LUMINE 2024: el lazo navideño se construye con la luz y la arquitectura de la escena, sin árbol.

**Europa** (añadida el 18 dic 2026 a pedido del propietario)
- Galeries Lafayette Haussmann (París): el árbol es el protagonista bajo la cúpula (16 m en 2025),
  rediseñado cada año por un artista en su propio lenguaje; un espectáculo de luz lo transforma.
- V&A (Londres), encargo anual: la silueta de árbol se construye con materiales del lugar y su luz
  se derrama sobre los muros (Miss Sohee, Anna Lomax, Es Devlin, McQueen y Boontje).
- Selfridges × Disney 2025: el polvo de hadas de un personaje «enciende» el edificio cada 15 min.
- El Corte Inglés, Cortylandia: los personajes son los actores de la fachada **(NV)**.
- WILD, «The Vienna Christmas Tree» (Awwwards SOTD 2017): árbol WebGL protagonista, dos colores,
  un adorno nuevo cada día con iconografía de Viena (el sitio ya no existe).
- AQuest, «XmasTree Game» (Awwwards SOTD 2019): árbol 3D que se decora arrastrando adornos.
- OHZI, Wishfultree (la referencia del propietario): el árbol vive dentro de una sala completa.
- Supercell: «Clashmas tree» de Clash Royale con una estrella comunitaria; Brawlidays de Brawl Stars
  con un árbol de cinco pisos como misiones **(NV)**.
- Hello Monday, UNIT9, AKQA, digitalists: el impacto viene de la interacción y de la luz.

Patrón europeo: cuando el árbol impacta, está en el eje central y a gran escala, reescrito en el
lenguaje de la casa, y la luz se enciende por un acto (un personaje, un jugador).

## 2. Patrones que se repiten en los tres mercados

1. **Vestir lo que ya existe** (logotipo, personajes, escenario) en lugar de añadir un objeto
   suelto. Un árbol aislado en una esquina es justo lo que ninguno hace.
2. **Mismo material y misma luz que el arte base.** Nadie mezcla un estilo de render distinto.
3. **Paleta derivada de la casa**, tono sobre tono, con **un solo acento cálido**.
4. **Si hay árbol, pertenece al suelo del escenario**: mismo plano, misma sombra, más pequeño que el
   protagonista y entretejido con las capas (tapado en parte por la palabra o un personaje).
5. **Los personajes son los adornos** o cambian de vestuario; nunca se pinta encima del arte oficial.
6. **Nieve escasa del mismo blanco que la marca**, en varias capas de profundidad.
7. **Movimiento ligado a la interacción** que vuelve al reposo (la ola de luz de GENERAR encaja).

## 3. Diagnóstico del árbol actual

| Problema | Por qué se ve pegado |
| --- | --- |
| En la esquina inferior izquierda, del alto de la escena | Compite con el Pokémon central y se pisa con un Pokémon flotante (x 236–418) |
| Oro espejo, barniz y reflejos de una habitación | Ningún otro elemento del escenario refleja nada: luz de otro mundo |
| Verde saturado y rojo/oro de catálogo | No sale del pastel del modo; ignora la paleta del escenario |
| Medallones, regalos, anillo, bolas, orbes, luces | Demasiados acentos; los medallones duplican a los Pokémon flotantes |
| Sombras grises | Las del escenario están teñidas del color del modo |

## 4. Decisiones

- Fuera: esquina, oro espejo, barniz, reflejos de entorno, medallones, regalos, anillo y halo
  aditivo.
- Dentro: la luz del decorado del escenario (su sol y una hemisférica con suelo del color del modo),
  material mate satinado, sombras teñidas, sombra de contacto como la de los Pokémon, un solo acento
  cálido (luces pequeñas y estrella satinada), nieve del blanco de la palabra.
- Tres propuestas probadas en el escenario real (capturas en la conversación del 18 dic):
  - **A. Escenario vestido**: nieve fina sobre las letras de la palabra gigante y una guirnalda de
    luces cálidas que cruza detrás del Pokémon central. Sin árbol.
  - **B. Árbol de fondo**: un abeto tono sobre tono detrás del Pokémon central y de la palabra.
  - **C. Árbol de escenario**: un abeto pequeño (≈ 60 % del Pokémon central) en el suelo junto al
    borde del podio, verde acercado al pastel, delante de la palabra y detrás de los Pokémon.
- **Elección del propietario: «C + nieve en las letras»** (árbol de escenario junto al podio y nieve
  sobre la palabra gigante). Implementación: `docs/design/XMAS-TREE.md`.
- **Revisión (18 dic 2026)**: el resultado no era lo esperado. Preguntado qué faltaba, el propietario
  marcó **«ambiente en toda la escena»**: que todo el escenario se sienta navideño (luz de invierno,
  nieve sobre el podio y el suelo, luces), no solo un objeto. Maqueta probada sobre el escenario real:
  nieve en el suelo y en el borde del podio, guirnalda de luces cálidas, luz de atardecer de
  invierno con el tono de cada modo, nieve en dos profundidades, el árbol y la nieve en las letras.
- **Aprobada e implementada (18 dic 2026)** con una ventisca caricaturesca e interactiva y un muñeco
  de nieve, un reno y abetos animados en JavaScript, a pedido del propietario; sin nieve en las
  letras. Detalle: `docs/design/XMAS-TREE.md`.
- **Árbol retirado (18 dic 2026)**, a pedido del propietario: queda el ambiente de toda la escena.

## 5. Enlaces revisados

Todas las páginas que las cinco investigaciones abrieron o intentaron abrir. **OK**: cargó (a veces
solo con texto, sin imágenes); **bloqueada**: 403, 404, 405, timeout o conexión rechazada; **resumen**:
solo se vio el resumen del buscador, sin abrir la página.

### Plantilla del propietario
- https://github.com/TL122022/Christmas-Website-Template — bloqueada
- https://api.github.com/repos/TL122022/Christmas-Website-Template — OK
- https://api.github.com/repos/TL122022/Christmas-Website-Template/git/trees/HEAD?recursive=1 — OK
- https://api.github.com/repos/TL122022/Christmas-Website-Template/commits?per_page=50 — OK
- https://api.github.com/repos/TL122022/Christmas-Website-Template/commits/e6015cd — OK
- https://api.github.com/repos/TL122022/Christmas-Website-Template/commits/9cbee31 — OK
- https://api.github.com/repos/TL122022/Christmas-Website-Template/contents/ — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/README.md — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/index.html — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/style.css — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/main.js — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/text.txt — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/website-preview.png — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/assets/christmas-tree.png — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/assets/snowman.png — OK
- https://raw.githubusercontent.com/TL122022/Christmas-Website-Template/main/assets/snowflake.jpg — OK

### Código abierto
- https://tympanus.net/codrops/hub/tag/christmas/ — OK
- https://tympanus.net/codrops/2021/12/27/three-js-animation-with-k-d-christmas-tree-algorithm — OK
- https://tympanus.net/codrops/2016/04/26/the-aviator-animating-basic-3d-scene-threejs — OK
- https://tympanus.net/codrops/demos/?author=ksenia — resumen
- https://codepen.io/ksenia-k/pen/yyBYVyd — bloqueada
- https://codepen.io/ricardoolivaalonso/pen/ZYzXVWJ — bloqueada
- https://codepen.io/carrot-e/pen/WGZJBe — resumen
- https://discourse.threejs.org/t/festive-3d-christmas-scene/77065 — OK
- https://github.com/anvaka/atree — OK
- https://github.com/hcodes/snowflakes — OK
- https://npmjs.com/package/magic-snowflakes — resumen
- https://github.com/cconsta1/christmas-scene — OK
- https://raw.githubusercontent.com/cconsta1/christmas-scene/main/README.md — bloqueada (404)
- https://api.github.com/repos/cconsta1/christmas-scene/readme — OK
- https://github.com/brunosimon/folio-2019 — bloqueada
- https://api.github.com/repos/brunosimon/folio-2019 — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/readme.md — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/package.json — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/LICENSE — bloqueada (404)
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/src/javascript/World/Shadows.js — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/src/javascript/World/Floor.js — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/src/javascript/Materials.js — bloqueada (404)
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/src/javascript/Materials/Matcap.js — OK
- https://raw.githubusercontent.com/brunosimon/folio-2019/master/src/shaders/matcap/fragment.glsl — OK
- https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_shadow_contact.html — OK
- https://threejs.org/manual/en/fog — bloqueada (404)
- https://threejs.org/manual/en/fog.html — bloqueada (404)
- https://drei.docs.pmnd.rs/staging/contact-shadows — OK
- https://drei.docs.pmnd.rs/staging/accumulative-shadows — OK
- https://80.lv/articles/artist-shares-real-time-snowfall-system-built-with-three-js-webgl — OK
- https://github.com/achrefelouafi/SnowSystemThreeJS — bloqueada
- https://github.com/google/santa-tracker-web — bloqueada
- https://github.com/cahilfoley/react-snowfall — bloqueada
- https://raw.githubusercontent.com/cahilfoley/react-snowfall/master/README.md — OK
- https://api.github.com/repos/cahilfoley/react-snowfall — OK
- https://juejin.cn/post/7452649985668005897 — OK
- https://api.github.com/repos/licwits/Threejs-ChristmasTree — OK
- https://api.github.com/repos/yakudoo/TheAviator — OK
- https://qiita.com/hiranuma/items/ee6aa11b4153b8b44e0f — OK
- https://qiita.com/zono0013/items/f1d0f873be5527f429a4 — resumen
- https://awesome.ecosyste.ms/projects/github.com%2Fax-sh%2Fchristmas-tree-app — resumen
- https://helpx.adobe.com/dimension/using/photorealistic-virtual-photography-in-dimension.html — bloqueada

### Estados Unidos y Pokémon UNITE
- https://unite.pokemon.com/en-us/news/ — OK
- https://unite.pokemon.com/en-us/news/unite-holiday-event/ — OK
- https://www.serebii.net/pokemonunite/events/holidays2024.shtml — OK
- https://www.pokemon.com/uk/pokemon-news/pokemon-unite-holiday-festivities-introduce-tsareena-and-dragonite — OK
- https://www.pockettactics.com/pokemon-unite/holiday-event-dragonite — OK
- https://9to5mac.com/2021/12/08/pokemon-unite-announces-holiday-event-adds-dragonite-more-outfits-new-gameplay/ — OK
- https://www.gamedeveloper.com/press-release/feel-the-festive-cheer-with-new-characters-and-game-modes-in-pokemon-unite — OK (sin el artículo)
- https://game8.co/games/Pokemon-UNITE/archives/352312 — bloqueada
- https://bulbapedia.bulbagarden.net/wiki/Holowear — bloqueada
- https://cms.upcomer.com/?p=103804 — bloqueada
- https://www.sportskeeda.com/pokemon/news-pokemon-unite-season-12-battle-pass-leak-hints-gengar-gardevoir-getting-special-holiday-holowear — bloqueada
- https://afkgaming.com/mobileesports/news/pokemon-unite-patch-1812-new-items-events-and-winter-holiday-content — bloqueada
- https://www.gamerbraves.com/?p=102174 — bloqueada
- https://pokemongo.com/news/winter-holiday-2026 — OK
- https://press.pokemon.com/en/MEDIA-ALERT-Pokemon-Center-Launches-2025-Holiday-Collection-Inspired-b — OK
- https://www.creativebloq.com/deals/from-a-cuddly-pikachu-tree-to-soft-winter-blankets-the-pokemon-center-holiday-collection-is-too-cute — OK
- https://creativebloq.com/design/logos-icons/the-best-christmas-logos-what-happened-when-brands-got-festive — OK
- https://doodles.google/doodle/holidays-2018-day-1 — OK
- https://doodles.google/doodle/seasonal-holidays-2025/ — bloqueada
- https://9to5google.com/2019/12/23/google-doodle-happy-holidays-2019/ — OK
- https://www.seroundtable.com/google-doodle-seasonal-holidays-2025-40526.html — OK
- https://csmonitor.com/Technology/Horizons/2011/1224/Happy-Holidays-Six-symbols-of-Christmas-Google-style — resumen
- https://www.macrumors.com/2026/11/10/apple-hoilday-gift-guide/ — OK
- https://appleinsider.com/articles/25/11/13/christmas-starts-early-online-and-at-apple-stores-worldwide — bloqueada
- https://about.starbucks.com/stories/2025/its-holiday-cup-season-see-starbucks-new-festive-designs/ — bloqueada
- https://www.nbcchicago.com/holidays/starbucks-holiday-cups-2025-designs/3847895/ — resumen
- https://www.aol.com/articles/starbucks-releases-highly-anticipated-holiday-152801090.html — resumen
- https://www.livedesignonline.com/installations/icing-castle — bloqueada
- https://wdwnt.com/2022/10/cinderella-castle-dream-lights-wont-return-2022 — resumen
- https://wdwnt.com/2026/06/cinderella-castle-dream-lights-will-not-return-for-2026-holiday-season-at-magic-kingdom/ — resumen
- https://www.disneyfoodblog.com/2023/05/11/could-the-castle-dream-lights-come-back-now-that-the-disney-world-50th-anniversary-is-over/ — resumen
- https://overwatch.blizzard.com/en-us/blog/20393880 — OK
- https://www.leagueoflegends.com/en-us/news/dev/ask-riot-winter-on-the-rift/ — OK
- https://nexus.leagueoflegends.com/en-us/2017/01/melting-barriers-bringing-snow-back-to-the-rift/ — bloqueada
- https://www.fortnite.com/news/fortnite-winterfest-2025-get-in-the-spirit?lang=en-US — bloqueada
- https://www.gamesradar.com/fortnite-cozy-lodge — resumen
- https://jeremypage.artstation.com/projects/k4PK9A — resumen

### China
- https://cloud.tencent.com/developer/article/1771162 — OK
- https://juejin.cn/post/7288331623992688680 — OK
- https://github.com/palxiao/bilibili-banner — OK
- https://www.digitaling.com/articles/1300746.html — OK
- https://www.digitaling.com/projects/323273.html — OK
- https://www.digitaling.com/articles/1301481.html — bloqueada (se usó el resumen)
- https://www.digitaling.com/projects/332513.html — bloqueada (no se usó)
- https://wiki.biligame.com/ys/%E3%80%8C%E5%8D%83%E2%80%9C%E9%9B%AA%E2%80%9D%E5%BA%A6%E5%81%87%E6%9D%91%EF%BC%8C%E6%B4%BE%E5%AF%B9%E8%81%9A%E5%A5%87%E5%9F%9F%EF%BC%81%E3%80%8D — OK (solo fechas)
- https://game.xiaomi.com/viewpoint/1107738110_1669175871080_16 — OK (otro juego; no se usó)
- https://game.xiaomi.com/viewpoint/1296017294_1671597903113_16 — resumen
- https://finance.eastmoney.com/a/202610283911688317.html — resumen
- https://www.bilibili.com — no se abrió (citada como sitio del banner)

### Japón
- https://serebii.net/pokemonunite/events/holidayfestivities.shtml — OK
- https://www.4gamer.net/games/516/G051615/20221130016/ — OK
- https://wiki.pokemonwiki.com/wiki/%E3%83%A6%E3%83%8A%E3%82%A4%E3%83%88%E3%83%9B%E3%83%AA%E3%83%87%E3%83%BC%E3%82%A4%E3%83%99%E3%83%B3%E3%83%88_(2024%E5%B9%B4) — resumen
- https://www.pokemoncenter-online.com/feature/holiday2025.html — OK (solo estructura)
- https://www.famitsu.com/article/202510/55507 — OK
- https://www.famitsu.com/news/202311/29325872.html — OK
- https://www.wwdjapan.com/articles/2250705 — OK
- https://www.wwdjapan.com/?p=2252407 — resumen
- https://www.advertimes.com/?p=480269 — OK
- https://game8.jp/pokemonsleep/580801 — OK
- https://pokemongo-raku.com/post133792 — resumen
- https://www.mistore.jp/shopping/feature/shops_f2/christmas_wonderous_sp — bloqueada

### Europa
- https://www.awwwards.com/sites/the-vienna-christmas-tree — OK
- https://www.awwwards.com/inspiration/the-vienna-christmas-tree-loading-page — OK
- https://xmas.wien.info/en/tree — bloqueada
- https://www.wien.info/de/gewinnspiele/winter-in-wien — bloqueada
- https://www.awwwards.com/sites/one-last-christmas-glow — OK
- https://glow.digitalists.at/ — OK
- https://www.awwwards.com/sites/xmastree-game — OK
- https://www.awwwards.com/sites/telekom-magic-advent-calendar — OK
- https://www.awwwards.com/sites/steer-the-deer — OK
- https://www.awwwards.com/sites/christmas-experiments-1 — OK
- https://www.awwwards.com/inspiration/a-webgl-christmas-card-microsite — OK
- https://www.awwwards.com/websites/christmas/ — OK
- https://www.awwwards.com/sites/take-me-to-christmas-2024 — OK
- https://www.awwwards.com/sites/magical-christmas — OK
- https://www.awwwards.com/sites/gnomes-christmas-party — OK
- https://www.awwwards.com/sites/merry-christmas-from-d3pth-lab — OK
- https://d3pth.store/christmas2026.html — OK
- https://christmas.agota.studio/ — OK
- https://speckyboy.com/festive-websites-christmas.md — OK
- https://akqa.com/work/akqa/winterlands — OK
- https://web.dev/case-studies/merry-pixmas?hl=en — OK
- https://owt.swiss/en/cases/showcasing-latest-technologies-swisscoms-christmas-card — OK
- https://wishfultree.com/ — OK
- https://ohzi.io/ — OK
- https://www.trendhunter.com/trends/wishfultree — resumen
- https://thejoai.com/ai-tools/wishfultree — resumen
- https://haussmann.galerieslafayette.com/en/sapin-vitrines-noel/ — OK
- https://www.lebonbon.fr/paris/loisirs/sapin-noel-geant-galeries-lafayette-2025/ — OK
- https://www.sortiraparis.com/en/news/christmas-and-holidays/articles/263642-the-galeries-lafayette-christmas-tree-the-story-of-a-giant — OK (en parte)
- https://ulysse.com/news/on-ne-dirait-meme-pas-un-sapin-de-noel-les-galeries-lafayette-bousculent-les-traditions-avec-leur-decor-de-noel-2026 — resumen
- https://www.vam.ac.uk/articles/christmas-tree-installations — OK
- https://thewaltdisneycompany.com/news/selfridges-most-magical-christmas/ — OK
- https://www.retailgazette.co.uk/blog/2026/10/selfridges-unveils-city-inspired-christmas-campaign-across-uk-stores/ — resumen
- https://retailtimes.co.uk/harrods-unveils-christmas-2026-with-where-the-stars-align-celebrating-craftmanship-gifting-and-festive-experiences/ — resumen
- https://www.elcorteingles.es/entradas/blog/cortylandia/ — bloqueada
- https://www.timeout.es/madrid/es/que-hacer/cortylandia — resumen
- https://www.hola.com/al-dia/20251118868115/cortylandia-2025-madrid-fechas-horarios/ — resumen
- https://www.lego.com/en-ae/aboutus/news/2026/november/the-lego-group-unveils-its-2026-holiday-ad — OK (sin árbol)
- https://www.lego.com/en-us/aboutus/news/2025/november/the-lego-group-invites-you-to-rediscover-the-magic-of-play — resumen
- https://strategyonline.ca/2025/11/13/ikea-christmas-english-french/ — resumen
- https://www.designrush.com/best-designs/websites/take-me-to-christmas-website-design — resumen
- https://medium.com/14islands/how-we-crafted-a-playful-digital-christmas-card-in-3d-on-the-web-47fb6bfdfc21 — bloqueada
- https://medium.com/14islands/sneaky-santa-behind-the-scenes-8d4ea106043e — bloqueada
- https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-fight-the-holiday-spirit/ — OK
- https://supercell.com/en/games/brawlstars/blog/release-notes/happy-brawlidays — OK (sin descripción visual)
- https://sportskeeda.com/mobile-games/brawl-stars-brawlidays-event-details-mega-tree-gifts-and-more — bloqueada
- https://esports.gg/guides/mobile/brawl-stars-brawlidays-2026-skins-events/ — bloqueada
- https://egw.news/gaming/news/38930/brawl-stars-kicks-off-brawlidays-2026-with-new-bra-aYmJ3HDHy — bloqueada
- https://pocketgamer.com/clash-royale/holiday-season-2026 — resumen
- https://www.pocketgamer.com/pokemon-unite/christmas-holiday-update-tsareena-dragonite-aeos — resumen

