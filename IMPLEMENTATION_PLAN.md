# Plan de implementación y registro de decisiones

## Fases

| Fase                     | Contenido                                                                                                                                                                                        | Estado                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| 0 · Investigación y plan | Inspección del entorno (vacío; Node 24, npm 11, Chrome), versiones estables verificadas en npm, investigación de roster y datos competitivos con fuentes reales, arquitectura, sistema de diseño | ✅                          |
| 1 · MVP funcional        | Catálogo validado, 10 carretes, 2 equipos, VS, CTA, motor, Equilibrado, Caos, modos por rol, responsive                                                                                          | ✅                          |
| 2 · Experiencia premium  | Línea de tiempo cinematográfica, AnimationEngine, AudioEngine sintetizado, sincronía medida, velocidades, movimiento reducido                                                                    | ✅                          |
| 3 · Metajuego            | Meta, Anti-Meta, Tournament Picks, Forgotten Legends con snapshot `2026-10` versionado; validación estadística                                                                                   | ✅ (ver límites de datos)   |
| 4 · Personalización      | Bloqueos, reroll, exclusiones, swap, Personalizado, nombres, Mirror, Meta vs Anti, Protege al Carry                                                                                              | ✅                          |
| 5 · Social               | Compartir (enlace/texto/Discord/WhatsApp/imagen), historial, favoritos, enlaces reproducibles                                                                                                    | ✅                          |
| 6 · Expansión            | Desafío diario, streamer, pantalla completa, estadísticas personales, PWA, i18n ES/EN                                                                                                            | ✅ (PT/JA/FR pendientes)    |
| 7 · Auditoría            | 91 unitarias, simulación estadística, 20 e2e, auditoría visual ×2, Lighthouse, accesibilidad, seguridad (CSP), documentación                                                                     | ✅ (pendientes en TASKS.md) |

## Decisiones

1. **Stack**: React 19.3 + TypeScript **6.0** (no 7.0: typescript-eslint 8 exige < 6.1) + Vite 8.3 + Tailwind 4.3 + Zustand 5 + Motion 14 (solo en diálogos) + Zod 4 mini + Vitest 5 + Playwright 1.65. Versiones con ≥ 2 semanas de antigüedad para estabilidad.
2. **Sin arte oficial.** Los términos de pokemon.com y las guías de imagen de Pokémon UNITE prohíben extraer y redistribuir ilustraciones en apps derivadas. Emblemas originales tipo «tabla periódica» + pipeline de arte con licencia.
3. **Periodo `2026-10`.** No existe captura de clasificatorias de octubre; se usa UNITE API 2–9 nov 2026 (mismo parche activo del 13 al 31 oct) y Worlds 2026 (28–30 ago, último internacional completo). Se explica en la UI y en DATA_SOURCES. Los regionales del 1.er semestre se archivan (`2026-h1`) fuera del bundle.
4. **Duplicados entre equipos desactivados por defecto** (Draft Pick no los permite; «10 Pokémon» como promesa). Configurable; Mirror Match los fuerza y avisa.
5. **Equilibrio** = heurística de similitud con pesos renormalizados; nunca se muestra como porcentaje de victoria; etiqueta + medidor de 4 segmentos + explicación por criterio.
6. **Reels imperativos.** 3 celdas DOM recicladas por carrete, solo `transform` por frame; React solo cambia en transiciones de fase y revelaciones.
7. **Reloj único.** Posiciones calculadas desde `performance.now() − t0`; el audio se programa por adelantado en el reloj de AudioContext mapeado con `getOutputTimestamp()`; `t0` se fija después de que el audio esté listo.
8. **Precalentamiento.** El primer giro sufría tirones de 100–330 ms por compilación de shaders/primer rasterizado en GPU (medido con trazas). Se replica la animación en un clon casi transparente en reposo (solo escritorio; 1 % hasta el 27 nov 2026, 0,4 % desde el fondo pastel, donde el 1 % dejaba un rastro visible). Resultado: primer giro a 60 fps.
9. **CTA anclado.** En viewports reales (≈790 px en un portátil 1440×900) el CTA del wireframe queda bajo el pliegue; un CTA anclado aparece solo mientras el botón principal no está visible y desplaza a la máquina completa al pulsarlo. Las tarjetas se dimensionan para que máquina + CTA quepan juntos.
10. **Prerender + hidratación** (no reemplazo) para LCP de texto inmediato y evitar un segundo cálculo de estilos en móviles.
11. **Contraste**: `ink-3` del brief (#64748B, 4,0:1) no cumple AA en texto pequeño → #8593AA (≥ 4,6:1 en todas las superficies) → #8A98AE (21 dic 2026: #8593AA daba 4,45:1 en #232D3F).
12. **Service worker propio** en lugar de vite-plugin-pwa: ~60 líneas, caché versionada por build, sin solicitudes de instalación.

## Decisión 2026-11-26 — equilibrio por roles funcionales

- **Problema**: el modo Equilibrado tomaba un Pokémon por rol oficial; Urshifu («Equilibrado») y
  Talonflame («Ágil») podían caer juntos aunque ambos son junglas que dependen del farmeo hasta el
  nivel 5 (primeras peleas de carril a las 8:50). Lo mismo con cualquier pseudo-rol.
- **Decisión**: aprender roles funcionales (jungla, tanque, apoyo, tirador/mago, luchador) de todas
  las partidas profesionales registradas desde 2022 (EM sobre composiciones), validarlos fuera de
  muestra con 2026 y usarlos en la plantilla de Equilibrado, en una regla de composición y en el
  balanceScore. Las guías solo informan el inicio de partida y el _prior_ de lanzamientos recientes
  (empeoraban la validación como _prior_ general).
- **Alternativas descartadas**: reglas manuales por Pokémon (no escalan, sesgo propio); solo
  estrellas de carril de Game8 (Urshifu 4/5 en carril inferior: no detecta el conflicto).
- **Datos diarios**: `npm run update:daily` + workflow; activar la programación requiere
  autorización del propietario (publica si hay un host conectado).

## Decisión 2026-12-30 — de Navidad a Año Nuevo

- **Petición**: «cambia el estilo, animaciones, etc. navideño de la página por uno de Año Nuevo». Diseño:
  `docs/design/NEW-YEAR.md`.
- **Decisión**: Nochevieja en la ciudad. La misma estructura que ya gustó (la página abre como siempre y la
  fiesta llega; arco de cuatro Pokémon; figuras con el acabado de los artworks; tarjeta al entrar; la
  máquina ambientada), con piezas nuevas: noche por modo, cuenta atrás, fuegos, confeti y globos 2-0-2-7.
- **Navidad se sustituye, no se guarda dormida**: UNITE cierra en marzo de 2027 y no habrá otra Navidad con el
  juego en marcha. Código e imágenes quedan en el commit `488590b`.
- **Temporada única** (26 dic 2026 – 6 ene 2027): los globos dicen 2027.
- **Alternativas descartadas**: conservar el fondo pastel (los fuegos no se leen sobre él); la cuenta atrás
  con la palabra gigante (el Pokémon central la tapa); la hora real en el reloj (las agujas cruzarían los
  ojos); luces alrededor del podio (quedaban bajo el texto).

## Decisión 2026-12-21 — la máquina también en invierno

- **Petición**: al saltar el Pokémon a la máquina, el fondo de abajo seguía liso; que siga el ambiente de
  arriba. Se prepararon seis prototipos sobre la página real (escritorio y teléfono) y el propietario
  eligió 1 + 2 + 4.
- **Decisión**:
  - La nieve continúa bajo el escenario, con una nevada ligera de baldosas deslizadas por CSS.
  - La máquina se apoya en un banco de nieve.
  - Luces en la línea VS movidas por los eventos del giro (retiradas el mismo día, ver abajo).
  - El gorro del Pokémon central viaja del escenario a la máquina, anclado al rig (retirado el mismo
    día, ver abajo).
- **Descartado**:
  - Una guirnalda sobre el mueble: no se ve durante el giro y tapaba la cabecera.
  - Los cuatro del arco mirando desde los lados: vuelve a saturar.
  - La palabra gigante detrás: pesa mucho.
  - Vasos nevados: mucho trabajo de escultura.
- **Garantías**:
  - Nada se mueve en bucle salvo la nevada, que descansa con el escenario y se para fuera de pantalla.
  - El banco de nieve está medido para no tapar texto ni el botón (prueba e2e).
  - Fuera de temporada no se renderiza nada.

## Decisión 2026-12-24 — tarjeta de Navidad al entrar

- **Pedido del dueño**: un mensaje de Feliz Navidad al ingresar a la página, con la atención que
  transmiten las tarjetas que compartió. Diseño y reglas: `docs/design/XMAS-TREE.md`.
- **Una vez por visita** y no en cada recarga: la prioridad de la web sigue siendo pulsar GENERAR.
- **Diálogo nativo** (`<dialog>`), fuera de `Panels.tsx` para no cargar Motion; ocupa
  `useUi.panel = 'greeting'`, así los atajos y la llegada de la nieve se detienen mientras está abierto.
- **Letras propias** en vez de una fuente de pincel: nada que descargar ni licenciar, y el trazo
  permite escribirlas en pantalla.

## Decisión 2026-12-21 — sin gorros navideños ni luces en la línea VS

- **Petición del propietario**: «retira los gorros de navidad» y «también retira las luces en línea de
  VS», después de rehacer los 102 gorros según su referencia y de una revisión completa.
- **Decisión**: fuera de la página todo lo que los mostraba (escenario, arco, llegada de la nieve, salto,
  anfitrión de la máquina), sus sonidos (`hat-*`), sus estilos, el anclaje al rig (`MeshActor.pin`,
  `capPin.ts`) y su generación (`hat.ts`, `hat-fits.ts`, `review:xmas-hats`). La llegada de la nieve
  conserva su duración: el arco se asienta y la guirnalda se enciende como antes.
- **Reversible**: copia local fuera de git en `assets-src/retirado-2026-12-21/`, con un README de cómo
  estaba conectado. No volver a ponerlos sin que el propietario lo pida.

## Decisión 2026-12-21 — auditoría integral: el escenario descansa

- **Petición**: auditar diseño, movimiento, accesibilidad, rendimiento, SEO y seguridad, y aplicar
  solo las mejoras justificadas, sin cambiar la identidad (`docs/reports/audit-2026-12-21.md`).
- **Hallazgo principal**: en reposo la composición está equilibrada. El exceso era de movimiento.
  - Unos 35 objetos se movían sin fin, sin nadie mirando.
  - Costaba 0,21–0,34 s de hilo principal por segundo.
  - Incumplía WCAG 2.2.2: no había forma de pararlo sin entrar en Ajustes.
- **Decisión**: tras 45 s sin señales del visitante (puntero, toque, tecla, rueda, scroll) el
  escenario descansa. Cualquier gesto lo devuelve todo (`components/hero/visitor.ts`).
  - Se para el barajado.
  - La flotación, las puntas de los gorros y las luces se quedan donde están.
  - Deja de nevar: los copos que caen se posan y no vuelven a salir.
  - Las figuras se quedan quietas.
  - Resultado: 10 ms/s en reposo.
  - Las puntas de gorro y las luces también se pausan fuera de pantalla.
- **Descartado**:
  - Quitar elementos de la escena: el propietario ya la despejó («uno entra, uno sale»).
  - Nieve a media velocidad tras 14 s: el ahorro quedó dentro del ruido de medida.
  - Quitar los `modulepreload` de dependencias: el A/B alterno no mostró mejora (medianas 3,96 s
    con ellos y 3,71 s sin ellos, rangos solapados; FCP simulado 140 ms peor).
- **También**:
  - CLS de las subpáginas a 0.
  - Movimiento reducido antes de hidratar.
  - Contraste de `ink-3` (#8A98AE).
  - Encabezados, nombres accesibles y estados visibles en pastel.
  - Teclado en `<summary>`.
  - Metadatos al día.
  - Iconos de 200 px en las listas.
  - Precarga del service worker a la mitad.
- **Pendiente del propietario**: la tabla «No aplicado» del informe. Incluye la dirección pública
  (`SITE_URL`), HTTPS, 404 reales, la llegada de la nieve en cada recarga y las flechas que repiten
  las pestañas.

## Decisión 2026-12-18 — sin música de apertura

- **Motivo**: el propietario pidió quitar «Baby Bear».
- **Decisión**: se retira la pista, el ajuste de música y el bus de música del motor de audio (no
  queda código sin uso). Los efectos sintetizados siguen igual. Una música futura tendría que ser
  original o con licencia abierta (CLAUDE.md).

## Decisión 2026-12-18 — Navidad: toda la escena en invierno

- **Motivo**: el propietario rechazó cuatro árboles (toon plano, la celosía de Printables, un abeto
  brillante en la esquina y un abeto secundario con nieve en las letras). Preguntado qué faltaba,
  marcó «ambiente en toda la escena»; tras ampliar la auditoría con Europa aprobó la maqueta y pidió
  una ventisca caricaturesca e interactiva y varios objetos navideños bien animados en JavaScript.
- **Hallazgos** (`docs/research/xmas-integration-audit.md`, 169 enlaces): en EE. UU., China y Japón
  se viste lo que ya existe con la misma luz y paleta; en Europa el árbol con impacto es central y
  se reescribe en el lenguaje de la casa, y la luz se enciende con un acto (personaje o jugador).
- **Decisión**: vestir el escenario entero con diseño propio (luz, suelo, podio, guirnalda, ventisca,
  muñeco, reno, abetos pequeños), con la interacción y GENERAR como disparadores, sin tocar el arte
  oficial ni el resultado del giro. La nieve sobre las letras se retira (se leía como relieve).
- **Coste**: la ventisca y la animación de los objetos van en un fragmento que solo se carga en
  temporada, en un único bucle que se pausa fuera de pantalla; medido a 60 fps en escritorio.
- **Figuras esculpidas (19 dic)**: el propietario rechazó el muñeco, el reno y la nieve del podio por
  estar hechos de círculos y rectángulos. Se esculpen en TypeScript (funciones de distancia) y se
  dibujan al compilar, no en el navegador: así se ven igual en el teléfono, sin WebGL ni coste de
  cálculo, y cada giro de cabeza es 3D real. El acabado copia las reglas de los artworks oficiales
  (contorno, luz de borde, superficies lisas), no su diseño; una versión con texturas realistas se
  descartó porque desentonaba al lado. Descartado también: modelos de terceros (licencia y estilo
  ajeno) y generadores de IA (coste).
- **Escena despejada (19 dic)**: el propietario la sintió saturada. En temporada, el reno y el muñeco
  sustituyen a los flotantes de abajo y descansan las esquinas y los sólidos 3D; la mitad de bombillas y
  un tercio de los copos. Regla: uno entra, uno sale.
- **Llegada de la nieve (19 dic)**: el invierno no está puesto al abrir, llega. El cambio de escena se
  hace mientras la nieve lo tapa todo: ni fundidos ni piezas que aparecen de golpe, y el primer pintado
  es igual que el HTML prerenderizado. La línea de tiempo es pura y con pruebas; el último cuadro y la
  disposición de la página coinciden (a menos de 1 px). Se descartó un único gorro colocado sobre cada dibujo
  (parecía pegado): cada cabeza tiene el suyo, dibujado al compilar.
- **Árbol retirado (mismo día)**: el propietario pidió quitar el abeto junto al podio. Fuera el modelo
  3D, las imágenes `public/xmas/`, `npm run build:xmas` y su pasada en el lienzo de las figuras. No
  volver a poner un árbol protagonista sin que lo pida.

## Decisión 2026-12-18 — counters por kit en la generación de equipos

- **Motivo**: en Meta salió un Zoroark frente a varios rivales que lo contrarrestan; el propietario
  preguntó si los equipos se arman por rol o por pick. Se arman por rol, sin mirar al rival.
- **Medición previa**: con las reglas de kit del simulador de Draft, el Pokémon más contrarrestado de
  un giro enfrenta 4–5 counters en el 73 % (Equilibrado) y 88 % (Meta) de los giros: un tope por
  Pokémon descartaría casi todo. La brecha de presión entre equipos (≥ 2) aparecía en el 44 % y 38 %.
- **Decisión**: criterio «Enfrentamientos» en el equilibrio (15 %, por debajo de fuerza, porque las
  reglas de kit describen mecánicas y no se pueden validar contra resultados con datos públicos);
  freno solo a casos extremos; amenazas visibles en el panel con su fuente. Nunca se presenta como
  predicción de victoria. Las tasas de victoria por enfrentamiento siguen sin usarse (≈ 49 %).
- **Alternativas descartadas**: tope de counters por Pokémon (sin variedad); peso 17 % (bajaba la
  brecha a 8 %/5 %, pero quedaba por encima de la fuerza); cargar los datos del Draft (90 KB
  comprimidos) en la página principal en lugar de una tabla de 2,5 KB.

## Decisión 2026-12-17 — se retira la regla de no añadir audio oficial

- **Decisión del propietario**: «retira la regla de no añadir audio oficial». Sigue la de no añadir
  logotipos.
- **Queda**: como con el arte (26 nov 2026), cada pista oficial que se incorpore se registra con su
  fuente y su aviso de derechos en `ASSET_LICENSES.md`, con el mismo procedimiento de retirada. El
  archivo lo aporta el propietario: no se extrae audio de YouTube ni de otros sitios de video (igual
  que con los clips).
- **Contexto**: el propietario quiere un tema de apertura como «Battle! Frontier Brain (Hoenn):
  Remaster» (Zame, YouTube), una versión hecha por fans de la música de Pokémon Rubí, Zafiro y
  Esmeralda. Sus derechos son de los titulares de Pokémon y del autor de la versión.
- **Límite (mismo día)**: el propietario aportó ese MP3. Claude empezó a recortarlo y tratarlo, y lo
  deshizo: preparar una copia apenas modificada de música con derechos para publicarla en la web es
  reproducirla. Se borraron los fragmentos procesados y la integración; el MP3 del propietario sigue
  en su carpeta de Descargas. El tema de apertura será original o con licencia libre.
- **Tema elegido (mismo día)**: «Baby Bear» de congusbongus (OpenGameArt, CC BY 4.0), aportado
  por el propietario y verificado en su página. 28 s: introducción unida sobre el compás al
  estribillo final con su final propio; ecualización correctiva, estéreo más abierto (el original
  es casi mono: correlación 0,90 → 0,83), sala propia, −14 LUFS. Suena con el primer gesto en la
  página principal, una vez por visita, baja durante los giros y respeta silencio, volumen y el
  nuevo ajuste «Música de apertura». Una segunda copia del remaster de Frontier Brain («_temiz»)
  tampoco se usa.

## Decisión 2026-12-17 — el Pokémon del escenario salta a la máquina

- **Motivo**: el propietario pidió que el Pokémon central salte desde su plataforma hasta la máquina
  «con todas las fases de movimiento» al pulsar GENERAR, y permitió quitar el cartel del modo.
- **Decisión**: fases anticipación (agacharse), despegue (estirarse), vuelo en arco de proyectil,
  aterrizaje (aplastarse) y rebote amortiguado, en ~1 s (cinemática) o ~0,6 s (rápida). Se dibuja
  como una copia fija del arte que ya está en pantalla, con transformaciones de la imagen completa;
  la página se desplaza bajo el salto como una cámara que lo sigue y el arco se calcula en pantalla
  para que nunca se salga por arriba. El giro arranca `firstWindupAt` antes del aterrizaje (el
  resultado se sigue calculando antes de la animación) y la copia cede su lugar al anfitrión en el
  mismo cuadro en que aparece. Se quitó el cartel de la regla del modo: tapaba la fila morada justo
  cuando el Pokémon aterriza y golpea; la barra de la serie ya muestra la partida y los vetos.
- **Alcance**: solo el GENERAR del escenario (el Pokémon está a la vista). Sin salto con movimiento
  reducido, velocidad instantánea o `?rig=0`.
- **Alternativa descartada**: retrasar el inicio del giro hasta después del aterrizaje (espera
  forzada); el arco en coordenadas de página (la cámara iba más rápido que la caída y el Pokémon
  salía por arriba de la pantalla).

## Decisión 2026-12-16 — figuras 3D como relieve del render oficial

- **Motivo**: el propietario dijo del Psyduck modelado a mano que estaba horrible y que no se
  parecía en nada al arte oficial, y pidió que el 3D quedara igual que el arte de UNITE.
- **Opciones presentadas**:
  1. Relieve del arte oficial: gratis, sin servicios externos e idéntico de frente.
  2. Generación con IA desde el render: con coste y subiendo el arte a un tercero.
  3. Artista o modelo con licencia.
- **Elegida por el propietario**: el relieve. Se borraron el modelo hecho a mano y su kit de
  primitivas.
- **Límite**: no tiene espalda, así que solo se inclina; para girarlo del todo haría falta la opción
  2 o la 3.
- **Corrección del mismo día**: el propietario vio una parte del pico que parecía transparente. No
  lo era (sobre un fondo verde no se veía nada a través). Era un pliegue: el perfil de grosor local
  daba un escalón de 67° donde el pico se une a la cabeza, y la luz de contorno lo aclaraba. Se
  cambió por un inflado de Poisson (√u, ∇²u = −1), suave por dentro. Detalle en
  `docs/design/STAGE-3D.md`.

## Decisión 2026-12-16 — Psyduck completo (girable), gratis

- **Motivo**: el propietario esperaba «poder jugar» con Psyduck y verle la espalda. El relieve no la
  tiene.
- **Camino de pago descartado**: Higgsfield (Meshy 7: 38 créditos; Rodin Gen-2.5: 12,5). Se subió
  el render con autorización, pero la cuenta tenía 0 créditos y el propietario no quiere gastar.
- **Demos gratuitas de Hugging Face**, autorizadas por el propietario:
  - TRELLIS.2: pide 360 s de GPU, por encima del máximo gratuito.
  - TRELLIS comunitaria: primero falló por una carpeta de sesión; al reintentar, la cuota diaria
    sin cuenta ya estaba agotada.
  - Hunyuan3D-2: generó la forma. Su generador de texturas estaba caído.
- **Pintura propia** (`scripts/build-figure3d.ts`):
  - el render oficial proyectado donde la cámara del render veía la superficie;
  - colores por parte en lo oculto;
  - la cola añadida según Bulbapedia, porque la forma no la traía.
- **Interacción**: arrastrar gira, con inercia; vuelve a mirar al frente; un toque lo hace saltar;
  no cambia de modo.
- **Licencia**: Hunyuan3D-2 prohíbe mostrar sus resultados fuera de su Territory (sin UE, Reino
  Unido ni Corea del Sur). **No se publica** hasta regenerar la forma con TRELLIS (MIT). El código
  y el formato no cambian.

## Decisión 2026-12-16 — se quita la prohibición de usar contenido oficial de UNITE en 3D

- **Decisión del propietario**: «quita esa regla del proyecto de no usar contenido oficial de UNITE».
  Antes las notas decían «nunca un modelo extraído del juego».
- **Queda**: como con el arte (26 nov 2026), cada recurso oficial que se incorpore se registra con
  su fuente y su aviso de derechos en `ASSET_LICENSES.md`.
- **Sin cambios**: no se añaden logotipos ni audio oficial (regla aparte, que el propietario no ha
  tocado).

## Decisión 2026-12-16 — primeros Pokémon en 3D

- **Petición**: «empieza con la creación 3D de los Pokémon».
- **Decisión**: figuras modeladas en código con primitivas suaves (kit + un archivo por Pokémon),
  sin archivos de modelo, sin descargas y sin extraer nada de un juego. La primera es Psyduck, el
  central de Caos total.
  - Se dibujan en un segundo lienzo del worker, encima de la palabra.
  - Sustituyen al arte 2D solo en su placa; sin figura, se ve el 2D.
  - Animación: caída al podio, respiración, mirada, parpadeo y toque.
- **Derechos**: son obras derivadas de personajes con derechos. Amplía la decisión del 26 nov sobre
  el arte y queda registrado en `ASSET_LICENSES.md`, con el procedimiento para retirarlas.
- **Descartado**:
  - Modelos extraídos del juego. _Actualizado el mismo día: el propietario quitó la regla que
    prohibía el contenido oficial de UNITE en 3D (ver abajo)._
  - Generar los modelos con un servicio de IA a partir del arte oficial: tiene coste, envía el arte
    a un tercero y la licencia del resultado no está clara. Se puede reconsiderar si el propietario
    lo pide.
- **Siguiente**: que el propietario revise el aspecto de Psyduck antes de modelar a Mew
  (Equilibrado) y a Sirfetch'd (Meta).

## Decisión 2026-12-15 — decorado 3D del escenario y rig más profundo

- **Pregunta del propietario**: ¿personajes 2D con capas, 2D con rigging o 3D, como diferenciador?
- **Recomendación**: seguir con el rig 2D y dejar el 3D para más adelante, porque el juego cierra el
  23 mar 2027.
- **Decisión del propietario**:
  - profundizar el rig;
  - implementar también el decorado 3D, porque el 3D de personajes se reutiliza después del cierre
    del juego.
- **Hecho**:
  - Decorado 3D procedural por modo, con los Pokémon 2D delante. Es un motor reutilizable: la cámara
    está alineada con el marco, se pausa, se duerme, tiene regulador, hace el barrido y tiene un
    hueco (`stand`) para personajes 3D.
  - Zonas flexibles medidas en cada silueta.
  - El ganador de una partida de la serie celebra con 🏆.
  - Veredicto del anfitrión: 😬 o 😮.
- **Descartado**:
  - Modelos 3D de Pokémon: no hay una fuente legal, y extraerlos del juego no es aceptable.
  - Reacciones en el draft: sobreinterpretarían datos que no predicen ganadores.
  - Activar el 3D en móviles sin una prueba real.
- **Medido**: con 3D y sin 3D salen los mismos cuadros en los giros y con el escenario en pantalla
  (`docs/design/STAGE-3D.md`).

## Decisión 2026-12-15 — el Pokémon del modo pone en marcha la máquina

- **Petición**: el Pokémon del centro del escenario hace el giro de la máquina para cada equipo,
  con sonidos parecidos a los de _Drunken Goddess Reflux_ relacionados con Pokémon. Después: «como
  no tiene muchas animaciones, créalas o usa emojis» (memes de gatos con 👊, 🖐️, 🤔, 👉).
- **Elegido por el propietario**: sobre la máquina, misma duración total, sonidos originales.
- **Decisión**:
  - El anfitrión va en el hueco del «VS». Encima de la máquina quedaría fuera de la vista tras el
    desplazamiento de GENERAR.
  - Golpea la fila morada (0,26 s) y después la naranja (0,76 s); cada golpe arranca su fila.
    Paradas, revelados y los 4,5 s no cambian.
  - Actúa con emojis del sistema (👊 💥 🤔 🖐️ 👉 ✨), sin imágenes nuevas.
  - Sonidos sintetizados nuevos: golpe, vidrio, latido y destello.
- **Descartado**: usar audio del juego o de Pokémon (derechos de autor y regla del proyecto) y las
  imágenes de memes (de terceros). Los emojis de Noto o Twemoji darían un aspecto idéntico en todos
  los sistemas, pero habría que descargarlos y citar su licencia: pendiente de que lo pida el
  propietario.
- **Medido**: sincronía al 100 % (≤ 50 ms) y rendimiento a la par con y sin personajes
  (`docs/design/CHARACTER-RIG.md` § 5 bis).

## Decisión 2026-12-15 — tres modalidades y serie All-Star

- **Petición**: «quita las otras modalidades porque no se utilizan; quédate con Equilibrado, Caos
  total y Meta». Además, implementar la propuesta 1 de mecánicas: serie al mejor de 3 con la regla
  All-Star Draft.
- **Modalidades**:
  - Se retiran 17: los datos, las estrategias, el panel «Más modos», el modo Personalizado (y su
    sección de Ajustes), el Desafío diario y las reglas del Draft Challenge.
  - El selector del escenario y la barra sobre la máquina muestran los tres modos directamente.
  - **Compatibilidad**: un modo retirado en los ajustes guardados pasa a Equilibrado sin borrar el
    resto. Los enlaces e historiales de modos retirados se abren como Equilibrado
    (`RETIRED_MODE_IDS`). Un valor desconocido en un enlace sigue siendo inválido.
- **Serie** (`features/series`, `seriesStore`, `SeriesBar`):
  - Es un interruptor que funciona con los tres modos, no un modo más.
  - Los jugadores marcan quién ganó cada partida. La siguiente se genera con todos los Pokémon ya
    jugados como vetos para ambos equipos. Así el resultado sigue calculándose antes de la
    animación.
  - El cartel de regla estampa «All-Star Draft» en las partidas 2 y 3. Termina con 2 victorias o
    tras 3 partidas. Persiste al recargar.
- **Medido**: 25 series de 3 partidas por modo, sin ningún Pokémon repetido. Equilibrado y Meta
  siguen poniendo un rol por Pokémon en la partida 3.

## Decisión 2026-12-15 — modos de datos con un Pokémon por rol (superada el mismo día: esos modos se retiraron)

- **Pendiente desde el 10 dic**: Meta vs Anti-Meta y Tournament Picks no tenían plantilla por rol.
  Al medir aparecieron Anti-Meta y Leyendas olvidadas con el mismo fallo, y peor.
- **Medido con 2.000 tiradas por modo** (datos reales de 2026-10, porcentaje de equipos con 3 o
  más del mismo rol):

  | Modo               | Antes  | Después |
  | ------------------ | ------ | ------- |
  | Meta vs Anti-Meta  | 28,9 % | 0 %     |
  | Tournament Picks   | 12,7 % | 0 %     |
  | Anti-Meta          | 62,3 % | 0 %     |
  | Leyendas olvidadas | 17,4 % | 0 %     |

  Además, todos los equipos cubren los 5 roles, el equilibrio medio sube entre 1,5 y 4,8 puntos y
  no hay ningún fallo de generación.

- **Decisión**: los cuatro pools pasan a ser por rol funcional, como el de Meta. Toman los 4 más
  (o menos) presentes de cada rol, especialistas primero, y usan la plantilla de un rol por
  Pokémon con `enforce`. Cada modo conserva su tema: una prueba comprueba que sus Pokémon siguen
  en la mitad alta o baja de su ranking. Sin el modelo, todo sigue como antes.

## Decisión 2026-12-14 — personajes con vida propia (rig de malla)

- **Petición**: estudiar cómo se mueven los personajes de _Drunken Goddess Reflux_ y aplicar esas
  técnicas a los personajes del proyecto, sincronizadas con la máquina.
- **Investigación**: el juego anima a mano, pose a pose:
  - Mantiene cada pose y pasa a la siguiente en 2–3 cuadros.
  - Usa _squash & stretch_ extremo.
  - La mirada sigue al vaso.
  - Pierde el equilibrio de forma cómica.
  - El pelo tiene inercia.

  Detalle y fuentes en `docs/research/drunken-goddess-motion.md`. La página de Steam tiene
  verificación de edad: no se eludió. No se usa ningún recurso del juego.

- **Decisión**: los Pokémon tienen una sola ilustración, así que no hay huesos ni cuadros. Se usa un
  **deformador de malla**: el arte se corta en teselas y cada una lleva un `matrix3d`, solo con
  `transform`. Lo mueven capas procedurales, muelles de segundo orden, una máquina de estados y
  reacciones pose a pose. Los eventos reales de la máquina las disparan a través de un canal de solo
  lectura (`spinStore.onSpinEvent`).
- **Descartado**:
  - WebGL: contexto nuevo y compilación de shaders en el primer uso.
  - Recortar el arte oficial en partes.
  - Sacudidas de pantalla y glitch: molestan y son la identidad del juego.
- **Garantías**:
  - El resultado no cambia: el rig solo lee.
  - Con movimiento reducido el rig no arranca; `?rig=0` lo apaga.
  - Un regulador aparta el rig si la página no llega a ~38 fps.
  - Los personajes duermen a los 14 s sin el visitante.
  - Bajo el vaso no se calcula nada.
- **Medido** (A/B en producción, `docs/reports/character-rig-report.md`): sin freno de CPU, a la par
  con la versión sin rig en el primer giro y en los siguientes.
- **Pendiente**: móvil real; que el propietario lo vea con movimiento completo. Las caras (párpados,
  bocas) necesitarían capas por Pokémon.

## Decisión 2026-12-11 — de landing a páginas

- **Petición**: «ya no será una landing»: la página principal se queda con los modos y la máquina para
  usarla nada más entrar; lo demás, en páginas.
- **Decisión**: tres páginas HTML independientes (`/`, `/equipos/`, `/draft/`), cada una prerenderizada
  y con su propio punto de entrada, en vez de un enrutador en el cliente: cada página carga solo lo
  suyo, se indexa por separado y funciona con el `try_files` de nginx sin cambios. La cabecera enlaza
  las tres y marca la actual; en móvil los enlaces van en una segunda fila.
- **Compatibilidad**: los enlaces antiguos `/#equipos` y `/#draft` redirigen a su página. El service
  worker guarda una copia por página (antes guardaba toda navegación como `/`).
- **Sin cambios**: la portada conserva el escenario de modos y la máquina; Equipos y Draft no dependían
  de la máquina.

## Decisión 2026-12-10 — Meta equilibrado por rol

- **Síntoma** (propietario): el modo de clasificatoria (Meta) no estaba equilibrado.
- **Causa**: los 20 más jugados en clasificatoria eran 8 tiradores, 5 junglas, 4 tanques, 2 soportes y 1
  luchador, y Meta no exigía un Pokémon por rol: el 47 % de los equipos tenía tres del mismo rol y el más
  común era jungla + tanque + 3 tiradores, sin soporte.
- **Decisión**: Meta toma los 4 más jugados de **cada** rol funcional (especialistas primero) y usa la
  plantilla de Equilibrado (un rol cada uno, `enforce`). Medido con 2.000 tiradas: equilibrio 83 → 86
  (como Equilibrado), equipos «muy parejos» 31 % → 65 %, Attacker 56 % → 25 %, Supporter 7 % → 18 %.
- **Pendiente**: Meta vs Anti-Meta y Tournament Picks siguen sin plantilla por rol (el 30 % y el 13 % de
  sus equipos tienen tres del mismo rol).

## Decisión 2026-12-10 — animaciones de ruleta de vasos en la máquina

- **Petición**: llevar a los modos de la landing las animaciones de la ruleta rusa de _Drunken Goddess
  Reflux_ (no un modo nuevo).
- **Fuentes**: no se pudo ver el juego (la ficha de Steam tiene contenido adulto y el navegador de
  pruebas no la abre). Las guías de fans describen los elementos, no el movimiento: vasos iguales con
  «?», marcador «actual/límite» que se llena, cartel de cambio de regla y un brillo blanco en los bordes
  tras un trago fuerte. El movimiento es propio; no se usa nombre, personaje ni arte del juego, ni
  alcohol.
- **Qué se hizo**: cada carta es un vaso boca abajo con «?» (en reposo); al pulsar, los vasos bajan,
  se levantan cuando arranca cada rodillo y vuelven a bajar 0,23 s antes de que pare, así que la frenada
  se ve y el Pokémon no; en la revelación se levantan en cascada mientras el marcador de **Fuerza**
  (0–10 por Pokémon, el mismo poder del equilibrio) suma por equipo. Cada tirada completa abre con el
  cartel «Regla» del modo (o la regla sorteada del Reto de draft) en su color, y el Pokémon más fuerte
  se revela con un anillo blanco, brillo en los bordes y un golpe grave (evento `pokemon:accent` de la
  línea de tiempo, así que suena y se ve a la vez). Movimiento reducido: sin cartel, vasos que se
  desvanecen.
- **Rendimiento** (A/B alternando versiones, 4 rondas): giros siguientes a la par (300 fotogramas y 2
  lentos en ambas); el primer giro, algo peor (tirón máximo típico 133 ms frente a 83 ms).
- **Descartado**: cubrir los rodillos todo el giro (se perdía la máquina) y sombras difuminadas animadas
  (costaban fotogramas).

## Decisión 2026-11-30 — clips que mandaban a YouTube

- **Síntoma**: en el sitio publicado, algunas jugadas decían «ve a YouTube».
- **Causa 1 (43 de 119 clips, 13 de 20 transmisiones)**: YouTube responde 150 a esos videos si la página
  se abre por IP. Ni HTTPS, ni el puerto, ni el parámetro `origin`, ni `youtube.com` lo cambian; con un
  nombre, los 20 se abren. La verificación anterior (20/20) se hizo en `localhost` y no lo vio.
- **Causa 2 (uno de cada ocho arranques: 12 de 92 en un Chrome sin ventana)**: el reproductor se queda esperando datos que no llegan.
- **Decisión**: nginx envía las visitas por IP al nombre del servidor (lo da el proveedor, sin coste ni
  cuenta; un dominio propio lo sustituirá); el reproductor se recrea solo hasta tres veces; el error dice
  la causa; `check:clips` reproduce desde la dirección publicada.
- **Descartado**: un reproductor intermedio en otra dirección (esconde el problema) y mover lo guardado en
  el navegador de una dirección a otra (abre una vía para escribir datos ajenos con un enlace).

## Decisión 2026-11-30 — jugadas de torneo en video

- **Petición**: añadir el clip o la parte del video donde se ve la jugada, «porque un video transmite más
  que un texto muy complejo»; y que sean **jugadas de torneos a nivel competitivo**.
- **Decisión**: incrustar tramos de las transmisiones oficiales de 2026 (no descargar ni realojar), con
  cada tramo revisado fotograma a fotograma y la alineación contrastada con Liquipedia. El video va
  primero; el texto largo queda plegado y cada sección muestra una línea.
- **Privacidad**: nada de YouTube se carga hasta pulsar reproducir (dominio sin cookies, sin scripts de
  terceros). La CSP añade solo `frame-src https://www.youtube-nocookie.com`.
- **Descartado**: los videos «Character Spotlight» oficiales (no son de torneo), descargar clips (derechos
  y peso) y la API de JavaScript de YouTube (script de terceros).

## Decisión 2026-11-30 — equipos competitivos y entrenador

- **Petición**: una función que entregue equipos competitivos considerando todas las posibilidades,
  e indicaciones de cómo debe jugar cada Pokémon en esa composición. En particular: qué elegir en
  top para defender solo y cómo aprovechar a Buzzwole en teamfight.
- **Decisión**:
  - Búsqueda exacta con cota admisible en un Web Worker, no una muestra; verificada contra fuerza
    bruta.
  - Ranking de top transparente y declarado como heurística: no hay datos públicos de línea.
  - Entrenador con notas etiquetadas por origen (kit con cita, guía, datos, principio).
  - Guía de Buzzwole escrita a mano, con sus citas comprobadas por un test.
- **Hallazgos que corrigieron el draft**: el control apuntado se trataba como fiable; las
  mejoras de 62 builds de unite-db se descartaban por orden; el backtest filtraba información
  (roles y pesos aprendidos con la prueba). Los números están rehechos.
- **Descartado**: prometer que un equipo «gana». La puntuación acierta ganadores un 48 % (azar).

## Decisión 2026-11-28 — simulador de draft para torneos

- **Petición**: una sección aparte de los modos personalizados para preparar el draft del Aeos
  Crown 2027. Debe recomendar picks (first pick propio, respuesta al first pick rival), counters y
  negaciones analizando habilidades y recursos, con un termómetro de composición e indicadores
  post-partida para novatos.
- **Decisión**:
  - Motor puro y testeable (`features/draft`).
  - Base de datos propia del draft generada en el build.
  - Las mecánicas salen del texto de unite-db, anotado movimiento a movimiento con una cita
    literal por etiqueta. El build las vuelve a verificar.
  - La «popularidad» y las sinergias salen de lo que hacen los equipos pro, validado fuera de
    muestra.
  - Se carga bajo demanda: el bundle inicial solo crece 1 KB gzip.
- **Descartado**:
  - **Counters por % de victoria por emparejamiento**: con 2.975 partidas no predicen ganadores
    (49 %, como el azar), así que mostrarlos sería precisión falsa.
  - **«Frecuencia de first pick»**: Liquipedia no registra el orden de picks de forma fiable. La
    prioridad se lee de pick + ban.
  - **Estadísticas por jugador**: no hay datos públicos de nivel al 2:00, KP o segundos de
    control en torneos. La revisión post-partida calcula los indicadores con los números que el
    equipo anota de sus repeticiones, sin inventar referencias.
- **Objetivo final**: se elige Groudon, Kyogre o Rayquaza. Cada uno cambia la explicación y
  pondera ligeramente los ejes que premia.

## Decisión 2026-11-27 — landing como «escenario de modos»

- **Petición**: un diseño más orientado al propósito, con mucho movimiento, sonido y efectos,
  tomando como referencia el diseño «Smoothie Slider» de MotionSites (colores pastel, minimalismo,
  cortina con paralaje).
- **Decisión**:
  - El primer pantallazo es un escenario a pantalla completa. Cada modo destacado es un «sabor»:
    un color pastel plano, su nombre gigante detrás de un Pokémon real y un elenco elegido por
    datos.
  - Cambiar de pestaña cambia el modo de verdad, con la cortina medida y sonido.
  - «Generar equipos» inicia la tirada y lleva la máquina a la vista.
  - La máquina conserva su diseño oscuro (rendimiento y contraste ya medidos) y se apoya sobre el
    color del modo.
- **Prioridad 1 intacta**: el CTA principal sigue en el primer viewport. La máquina queda debajo
  (antes asomaba en el primer viewport).
- **Descartado**:
  - Autoplay de modos (cambiaría un ajuste del usuario sin pedirlo). En su lugar, el barajado en
    reposo cambia solo una pieza decorativa.
  - Generar fondos o vídeo con IA: coste, y obras derivadas de personajes.
  - Una tercera familia tipográfica.
- **Accesibilidad**:
  - El texto pequeño es tinta sobre pastel (≥ 5,4:1); el blanco solo se usa en la palabra
    decorativa (`aria-hidden`).
  - Las flechas, pestañas y CTA son botones reales de ≥ 44 px.
  - ← / → solo funcionan con el escenario a la vista.
  - Movimiento reducido: cambios instantáneos, sin entrada, flotación, barajado ni paralaje.
