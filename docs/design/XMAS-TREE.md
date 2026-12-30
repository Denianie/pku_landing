# Navidad en el escenario (18 dic 2026)

> **Retirada el 30 dic 2026**: la sustituye el Año Nuevo (`NEW-YEAR.md`). Todo lo descrito aquí, código e
> imágenes, está en el commit `488590b`; este documento queda como historial.

> **El árbol junto al podio se retiró el 18 dic 2026 a pedido del propietario** (modelo 3D, imágenes 2D
> y `npm run build:xmas`). Lo vigente son «La llegada de la nieve», «Figuras en el estilo de los artworks» y
> «Uno entra, uno sale»; lo demás es historial.

Pedido del propietario: un árbol con presencia, impacto navideño y temática de Pokémon UNITE en el
escenario de modos. Referencia mirada: wishfultree.com (árbol 3D donde se cuelgan deseos; su parte
social necesita servidor y cuentas, que UNITE Spin no tiene). El diseño es propio, no una copia.

## Prompt profesional

Escrito para generadores de imagen o de modelos 3D, pero pensado para este escenario: estilo toon de
colores planos, silueta legible en pequeño y la temática de UNITE sin logotipos ni personajes (los
Pokémon los pone la web en los medallones con su arte oficial).

```text
Single stylized 3D Christmas tree prop for a bright pastel web stage, cel-shaded with three flat
tone bands and a soft rim light. A chunky fir built from five stacked, slightly wavy branch tiers
with scalloped, rounded hems, each hem dusted with small clumps of snow; short warm-brown trunk on a
round wooden base. Decorations in a strict palette: glossy ornaments in deep violet (#8B5CF6) and
warm orange (#F59E0B) only, a spiral garland of warm white fairy lights, five small glowing gold
orbs, five round gold medallion frames with blank cream centres, and a bold five-point gold star
topper with a soft glow. A thin glowing ring on the floor around the base, half violet and half
orange. Three wrapped gift boxes at the base in violet, orange and white with gold ribbons and bows.
Clean, readable silhouette at small sizes. No text, no logos, no characters, no mascots. Single
object, full view from base to tip, front three-quarter view, isolated on a pure white background,
even lighting, game-ready topology under 30k triangles.
```

## Evaluación

| Criterio                | Cómo lo cubre                                                                                     | Riesgo                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Estilo del escenario    | «cel-shaded, three flat tone bands»: el mismo toon del decorado 3D                                | Los generadores tienden al render brillante si no se repite                      |
| Temática UNITE          | Morado y naranja de los dos equipos, orbes dorados como la energía, anillo como zona de anotación | Ninguno legal: sin nombres de marca en el prompt                                 |
| Sin logos ni personajes | Prohibido de forma explícita; medallones con centro vacío                                         | Si se nombra «Pokémon» o «UNITE», los generadores inventan logos o criaturas     |
| Paleta controlada       | Colores con código hexadecimal                                                                    | Muchos generadores ignoran los hex: revisar a ojo                                |
| Legibilidad             | Silueta limpia, pisos ondulados, estrella grande                                                  | Los regalos pueden recargar la base                                              |
| Uso en la web           | Un solo objeto, fondo blanco, < 30k triángulos                                                    | Un modelo generado pesa megas y no se anima por piezas (luces, ola de GENERAR)   |
| Licencia                | —                                                                                                 | Depende del servicio: hay que revisar los términos de cada uno antes de publicar |

**Decisión**: el prompt sirve como especificación, y el árbol se genera con código (three.js en el
worker del escenario y un SVG igual en 2D). Así cuesta 0, no se sube nada a terceros, la licencia es
del proyecto, pesa unos KB y cada pieza se anima (centelleo, ola de luz, destello de la estrella,
balanceo de los medallones). Un generador de IA sigue siendo posible con un servicio y presupuesto que
el propietario elija.

## La tarjeta de Navidad (24 dic 2026)

Pedido del dueño: «crea un mensaje de Feliz navidad cuando se ingrese a la pagina», con las palabras
unión, Navidad, Pokémon UNITE, disfrutar, fiestas, llenen e inolvidable, y cinco tarjetas de empresas
como referencia de lo que le llama la atención.

- **Qué se tomó de las referencias** (principios, ningún recurso): formato vertical, una imagen
  protagonista arriba, el saludo en letra de pincel como lo más grande, texto corto y centrado, una
  banda de color para la frase clave, ramas con lazo que rompen el borde y una nieve que se convierte
  en el papel.
- **Qué es propio de la web**: la imagen es un equipo de cinco Pokémon juntos: Pikachu,
  Psyduck, Snorlax (en lugar de Mamoswine, a pedido del propietario), Azumarill y Morpeko (artworks oficiales ya
  incluidos, sin gorros ni logos); el cielo, la cinta y las dos bolas unen el morado y el naranja de
  los dos equipos: la unión del mensaje.
- **Piezas**: ramas, lazo, acebo y bolas esculpidos con el acabado de las demás figuras
  (`scripts/xmas-sculpt/garland.ts`); letras propias dibujadas trazo a trazo, sin ninguna fuente
  (`scripts/xmas-lettering.ts`). El propietario pidió el mismo día quitar las puntas que salían donde
  una letra se une con la siguiente: ahí todo es un solo trazo o un extremo redondo; la punta fina
  queda solo en la cola de la última letra de cada palabra. Todo sale de `npm run build:xmas-card`.
- **Cuándo**: al entrar en la portada, en temporada, una vez por visita (sesión de la pestaña):
  recargar o volver de otra página no la repite. `?card=1` la fuerza y `?card=0` la evita. No sale en
  modo streamer ni si el visitante ya empezó algo.
- **La llegada de la nieve espera** a que se cierre, para que se vea.
- **Cómo se cierra**: «¡A jugar!», la cruz, Esc o un toque fuera.
- **Movimiento**: el equipo asoma desde la nieve, medio desde cada lado, y un pincel escribe el
  saludo (~2,2 s); las bolas se balancean y se paran. Los copos descansan con el escenario. Con
  movimiento reducido está todo puesto desde el principio.

## La máquina en invierno (21 dic 2026)

El propietario notó que, al saltar el Pokémon central a la máquina, la página bajaba a un fondo liso, sin
nada del invierno de arriba. Vio seis prototipos sobre la página real y eligió tres: **1 + 2 + 4**.

Una restricción manda: GENERAR deja la máquina pegada al borde superior de la pantalla, así que durante el
giro solo se ve lo que está en los lados, la base, el fondo, el propio mueble o el Pokémon. Por eso se
descartó una guirnalda sobre el mueble (tapaba la cabecera del equipo morado).

| Propuesta                   | Qué hace                                                                                                                                                                                                                                                                                                                                                                                                    | Coste                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1 · La nieve sigue          | La nieve plana del suelo del escenario continúa bajo él y se funde con el color. Por detrás de la máquina cae una nevada ligera: dos baldosas dibujadas una vez con los copos esculpidos (`trailFlakes.ts`) que CSS desliza. La máquina se apoya en un banco de nieve, la misma tira del suelo (`ground.webp`), con la cresta medida para no tapar el texto (20 px libres en teléfono, 35 px desde 640 px). | Solo `transform`; descansa con el escenario; se para fuera de pantalla |
| 2 · Luces en la línea VS    | Las bombillas de la guirnalda, moradas y ámbar, en el cordón donde estaba la línea. Se encienden desde el centro hacia fuera cuando el Pokémon golpea su fila; al revelar el resultado parpadean juntas y quedan encendidas. Antes del primer giro, apagadas.                                                                                                                                               | Nada en bucle: solo cambian con los eventos del giro                   |
| 4 · El Pokémon con su gorro | El Pokémon central lleva su gorro ajustado (cae justo después de que se sacuda la nieve, con una nota más grave que los otros cuatro), lo lleva en el salto y el anfitrión lo conserva en la máquina. Está anclado a la cabeza deformada por el rig (`MeshActor.pin`, `capPin.ts`): respira, mira y golpea con él.                                                                                          | Un cálculo bilineal por cuadro mientras el rig dibuja                  |

- Todo es decorativo (`aria-hidden`), no aparece antes de que llegue la nieve ni fuera de temporada
  (`season.ts`), y con movimiento reducido queda quieto.
- La envoltura de la página se aísla (`isolation`) para que estas capas queden debajo del contenido. El
  mueble era un 92 % opaco: ahora pinta el color de la página debajo de su degradado, con el mismo
  aspecto, para que la nieve no se transparente.
- **Retiradas el mismo día (21 dic 2026)**: el propietario pidió quitar las luces de la línea VS (2) y los
  gorros (4). Queda la propuesta 1. Copia local, fuera de git: `assets-src/retirado-2026-12-21/`.

## La llegada de la nieve (19 dic 2026)

Pedido del propietario: al entrar, los Pokémon en su sitio normal y sin rastro de nieve; luego llega la
nieve, los cubre, y los cuatro de los costados suben formando un arco y se sacuden (los gorros que se
ponían se retiraron el 21 dic 2026).

| Momento (s) | Qué pasa                                                                                       |
| ----------- | ---------------------------------------------------------------------------------------------- |
| antes       | La página de siempre, quieta un instante (0,9 s con todo cargado y el decorado 3D en su sitio) |
| 0,0         | Cae la luz, primeros copos, todos se inclinan con el viento y tiembla el suelo                 |
| 0,95 – 1,6  | La avalancha entra por la izquierda y lo tapa todo; detrás, la escena cambia a invierno        |
| 1,9 – 2,9   | La nieve se asienta de arriba abajo y descubre a todos bajo un buen gorro de nieve             |
| 3,05        | Tras un silencio, se sacude el Pokémon central                                                 |
| 3,4 – 5,9   | Uno tras otro: sacudida, impulso y salto al arco                                               |
| 5,9 – 7,1   | Se enciende la guirnalda, que cuelga de los cuatro, y celebran el muñeco y el reno             |

- **Nunca estorba**: menú y botones quedan por encima; GENERAR o cambiar de modo saltan al final. No se
  repite al volver desde Equipos o Draft, ni con movimiento reducido (ahí el invierno ya está puesto).
- **El cambio se hace detrás del blanco**: lo que trae el invierno ya está en la página, oculto
  (`data-winter="before"`). El quinto flotante, las esquinas y los sólidos 3D se van ahí.
- **Nieve sobre cada Pokémon** (`snowCap.ts`): se busca en su silueta qué bordes miran hacia arriba y se
  posa un manto con la luz de las figuras. Sirve para cualquiera de los 102; se desprende en motas.
- **Avalancha**: masas esculpidas (`puffs.webp`, 8 KB) que ruedan por el frente, en dos planos.
- **Sonidos** propios sintetizados: retumbo, golpe sordo al asentarse, sacudidas, saltos y el arpegio
  de las luces. Solo suenan si el visitante ya ha interactuado (norma del navegador).
- **Coste** (19 dic, portátil con batería): 4 ms de media de JavaScript por cuadro y 6,4 ms en el
  percentil 95; 44–46 cuadros por segundo, lo mismo que la página en reposo en ese momento (45) y cerca
  de una página en blanco (51).

### Los gorros (retirados el 21 dic 2026)

Hubo un gorro esculpido para cada una de las 102 cabezas (`hat-fits.ts`), primero posado encima y luego,
con la referencia del propietario, hundido en la cabeza con un borde grueso de piel. Una revisión
completa corrigió 33 de 102 (sobre todo gorros que tapaban los ojos), y ese mismo día el propietario
pidió retirarlos: ya no hay gorros en el escenario, en la llegada de la nieve, en el salto ni en la
máquina, ni sus sonidos. El escultor, las medidas, las imágenes, las hojas de revisión y el informe se
guardan solo en local, fuera de git, en `assets-src/retirado-2026-12-21/` (su README dice cómo estaban
conectados). No volver a ponerlos sin que el propietario lo pida.

## Figuras en el estilo de los artworks y nieve del podio (19 dic 2026)

El propietario no quería un muñeco y un reno «hechos de círculos y rectángulos sólidos», ni esa nieve
en la base del Pokémon central. Una primera versión esculpida con texturas realistas (nieve con grano,
pelo hilado, punto de lana) tampoco: «el arte debe ser igual a los artwork de los pokemones». Se
compararon lado a lado con los artworks que usa la web (Blissey, Cinderace, Greedent, Espeon,
Snorlax, Mew, Eldegoss, Ninetales) y estas son las reglas que siguen las figuras:

| Rasgo de los artworks                                                          | Cómo se aplica                                                                                              |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Superficies lisas, sin grano; el pelaje son mechones grandes con punta         | `tuft` en `sdf.ts`: gorguera, cola, botas y puntas de nieve barridas por el viento                          |
| Contorno fino de color alrededor de toda la silueta: ocre arriba, marrón abajo | Lo prepara la página una vez por tamaño (`propsSheet.ts`); se pintan todos los contornos y luego las piezas |
| Luz de borde crema, ancha, por dentro del contorno                             | Término `rim` de `render.ts`, más fuerte arriba a la derecha                                                |
| Degradados amplios hacia una sombra fría y saturada, no gris                   | `SHADE`, `LIGHT` y `BOUNCE` de `render.ts`                                                                  |
| Cortes nítidos entre colores                                                   | Las formas se funden, los colores no (`blend` en `sdf.ts`)                                                  |
| Ojos y boca dibujados, planos, con un brillo grande                            | `buttonEye`, `animalEye`, `smile` en `materials.ts`                                                         |
| Pose con intención                                                             | El muñeco, un brazo arriba y otro abierto; el reno, una pata levantada, listo para trotar                   |

- **Diseños propios**: muñeco con gorro largo caído a un lado, bufanda y mitones en los colores de los
  dos equipos (su base, 21 dic 2026: el propietario pidió que se viera unida a la nieve del suelo; las
  puntas de nieve barrida, con su contorno, parecían una pieza aparte. Ahora la bola se hunde en un
  montículo bajo y redondo que no proyecta sombra, y en la página el contorno se desvanece en los
  últimos 30 px y la figura en su pie, `sinks` en `propsSheet.ts`); reno joven con manta morada de ribete naranja, cascabel dorado, astas que aclaran a
  dorado y nariz oscura; tres abetos con cinco pisos de ramas y su nieve.
- **Esculpidos en TypeScript** (`scripts/xmas-sculpt`): volúmenes que se funden entre sí (funciones de
  distancia). `npm run build:xmas-props` dibuja un atlas por figura (`public/xmas`) con los giros de
  cabeza en 3D real (21), los ojos cerrados de cada giro, la bajada del reno a olfatear (14) y las
  piezas que se mueven solas (brazos, bufanda, pompón, orejas, cola, sombra).
- **Animación en JavaScript**: `features/hero/propsPose.ts` (puro, con pruebas) decide la pose:
  miran alrededor, al Pokémon central, al visitante y al puntero; parpadean al girar; el muñeco saluda
  y levanta los dos brazos con GENERAR; el reno olfatea, mueve orejas y cola y echa vaho; un toque los
  hace saltar con los ojos cerrados. `propsCanvas.ts` la dibuja en un lienzo por figura: la bufanda y
  los abetos se doblan por franjas con el viento de la ventisca. La mirada siempre reposa en un giro
  con imagen propia (entre dos, la cara saldría doble).
- **La nieve lleva el mismo acabado** (pedido del propietario: «la nieve también debe tener el mismo
  arte que los Pokémon»):
  - **Suelo** (`scripts/xmas-sculpt/ground.ts` → `public/xmas/ground.webp`): una tira de dunas redondas
    que se repite a los lados, con contorno ocre, luz crema en la cresta y sombra periwinkle en los
    huecos; debajo, nieve lisa. Se probó esculpirlo en 3D (quedaba plano y lavado) y con crestas que se
    enroscan (parecían olas).
  - **Copos** (`flakes.ts` → `snow.webp`): motas y cristales de seis brazos con volumen y contorno frío
    (en ocre, a ese tamaño parecían palomitas). Los lejanos son puntos. No pasan por detrás del menú.
  - **Podio** (`features/stage3d/snow-rim.ts`): un manto continuo con la misma fórmula de luz que las
    figuras y el contorno por fuera, que se funde delante, donde está el texto del modo.
  - **Guirnalda**: 20 bombillas dibujadas con contorno y brillo (antes 45 círculos).

### Uno entra, uno sale

El propietario preguntó si era buena práctica una escena tan saturada. No lo es, y lo estaba: la
auditoría ya decía que se viste lo que existe, no que se apile encima. Desde el 19 dic, en temporada:

| Elemento                      | Antes     | Ahora   | Motivo                                                     |
| ----------------------------- | --------- | ------- | ---------------------------------------------------------- |
| Pokémon flotantes             | 5         | 4       | En arco sobre el central; el reno y el muñeco, en el suelo |
| Pokémon borrosos en esquinas  | 2         | 0       | Tapaban un abeto y la guirnalda                            |
| Sólidos 3D sueltos            | 8         | 0       | La nieve ya es el decorado                                 |
| Bombillas                     | 45        | 20      | Cuelgan de los cuatro del arco                             |
| Copos (escritorio / teléfono) | 240 / 110 | 90 / 46 | Los de delante no deben tapar a los Pokémon                |

Fuera de temporada vuelve el reparto completo. Regla para lo que venga: si algo entra en la escena,
algo del mismo peso sale (`ARCH` en `features/hero/xmas.ts`). Los flotantes pasaron de 2 a 4 ese mismo
día, a pedido del propietario, ordenados en arco y con menos bombillas.

- **Coste**: 60 cuadros por segundo en escritorio con toda la escena, medido. Calcular el contorno en
  cada cuadro con lienzos intermedios lo bajaba a 45–54: no volver a hacerlo así.
- En el teléfono sigue el muñeco; con movimiento reducido, las figuras quedan quietas.
- Copias locales, fuera de git, de lo descartado: `assets-src/xmas/` (abeto del podio, figuras con
  textura).

## Versión del 18 dic 2026: toda la escena en invierno

El propietario dijo que el árbol con nieve en las letras «no es el resultado que esperaba»; lo que
faltaba era **ambiente en toda la escena**. Tras ampliar la auditoría con Europa, aprobó la maqueta y
pidió que la nieve fuera «ventisca pero caricaturesca, con un poco de realismo e interactiva», con
varios objetos navideños bien animados en JavaScript. Todo es diseño propio:

- **Luz de atardecer de invierno** desde arriba, con el tono profundo de cada modo, y **suelo
  nevado** (montículos suaves de punta a punta) bajo el decorado 3D (`XmasGround`, capa `ground`).
- **Nieve en el borde del podio** en 3D: cojines de blanco toon con tamaños irregulares y huecos,
  llevados por el podio (`scene.ts`, solo en temporada).
- **Guirnalda de luces cálidas** que cruza la escena detrás de la palabra (`XmasGarland`): centellea
  y la ola de GENERAR la recorre.
- **Ventisca** (`features/hero/blizzard.ts`, modelo puro con pruebas; `components/hero/blizzard.ts`,
  dibujo): tres profundidades, viento con ráfagas que la arrastran en diagonal, inercia, vaivén y
  giro, copos que se posan en el suelo y se desvanecen; copos redondos y algunos cristales de seis
  brazos redondeados con un borde del tono del modo. Dos lienzos: los copos lejanos dentro de la
  diapositiva, detrás de la palabra; los cercanos delante de los Pokémon (debajo de la cabecera y los
  botones). Interactiva: el puntero arrastra la nieve, un toque la sopla hacia fuera y GENERAR levanta
  una ventisca corta. Se pausa fuera de pantalla o con la pestaña oculta; con movimiento reducido,
  un fotograma quieto. Va en su propio fragmento y solo se carga en temporada.
- **Objetos en el suelo** (dibujados entonces con formas planas; ver la sección anterior): un **muñeco de nieve** (gorro naranja y bufanda morada, los colores de los equipos) que
  respira, parpadea, saluda con su rama, sigue al puntero con la mirada y la cabeza, y su bufanda y
  pompón se mueven con el viento; un **reno** de caricatura (nariz oscura, cascabel dorado) que baja
  la cabeza a olfatear la nieve, mueve la oreja y la cola y mira al puntero; tres **abetos** pequeños
  que se inclinan con las ráfagas. Un toque los hace saltar (con estirar y aplastar) o sacudirse;
  GENERAR los hace celebrar. En el teléfono solo cabe el muñeco.
- **Fuera**: la nieve sobre las letras de la palabra (el propietario preguntó por qué tenían relieve:
  era su sombra), la nieve CSS y la nieve del worker 3D (la ventisca sirve a 2D y 3D).
- **Fuera también el abeto nevado junto al podio** (retirado después, a pedido del propietario). Los
  tres abetos pequeños del suelo, que se mueven con el viento, se mantienen.

## Versión anterior: árbol de escenario y nieve en la palabra (18 dic 2026)

Tras ver el abeto brillante en la esquina, el propietario dijo que no le gustaba su diseño, su
posición ni cómo encajaba con la página, y pidió una auditoría de cómo lo hacen sitios de EE. UU.,
China y Japón y el código abierto (`docs/research/xmas-integration-audit.md`). Conclusión común: se
viste lo que ya existe, con la misma luz y paleta, y si hay árbol pertenece al suelo y es secundario.
De tres propuestas probadas sobre el escenario real eligió **«C + nieve en las letras»**:

- **Árbol de escenario**: el mismo abeto de cinco pisos a escala 0,54 (≈ 60 % del Pokémon central),
  de pie en el suelo junto al borde trasero izquierdo del podio (x 500, y 704), delante de la palabra
  gigante y detrás de los Pokémon; un Pokémon flotante y la cola del central lo tapan en parte, como
  en las escenas por capas auditadas. El borde del podio pasa por delante (una copia invisible del
  podio en la escena del árbol).
- **Lenguaje del escenario**: verde abeto acercado al pastel del modo (un juego de colores por modo,
  `treeColors`), material mate, la luz del decorado (su sol y un cielo cuyo rebote del suelo toma el
  tono del modo, así la sombra nunca es gris), sombra de contacto teñida como las del escenario, un
  solo acento cálido: luces pequeñas (32) con halos de mezcla normal y una estrella dorada satinada.
  Fuera: oro espejo, barniz, reflejos, tone mapping propio, medallones, regalos, anillo y orbes.
- **Nieve en la palabra gigante** (`WordSnow`): una copia decorativa de la palabra con un filtro SVG
  que deja solo los bordes de arriba de cada letra, los redondea en cojines y les pone debajo una
  sombra fina del tono del modo; blanco sobre blanco, se lee por su contorno.
- **2D**: una imagen del mismo modelo por color de modo (`public/xmas/tree-{lilac,pink,butter}.webp`,
  ~18 KB cada una) con las luces y el brillo de la estrella encima.
- El Pokémon borroso de la esquina inferior izquierda vuelve a su sitio (ya no lo tapa el árbol).

## Versión descartada: abeto brillante en la esquina (18 dic 2026)

El propietario encontró el árbol «muy plano y básico» y lejos del estilo del arte de los Pokémon de
UNITE. El problema era el sombreado toon de tres bandas: el arte oficial son renders 3D con
**degradados suaves, sombra clara con tinte frío, un borde de luz cálida en toda la silueta, brillo
especular y oro espejado** (calibrado mirando el arte de Snorlax, Mew, Charizard y Hoopa). Se hicieron
pruebas de aspecto en Chrome sin interfaz con tres candidatos —la celosía del set de Printables que
aportó el propietario con acabado de jade, un abeto de ramas redondeadas (descartado: parecía un
montón de bultos) y un abeto de pisos plisados— y el propietario eligió el **abeto nevado**. La
celosía deja de usarse (su STL queda local en `assets-src/xmas/`, fuera de git).

- **Forma** (`skirtPoint` en `features/hero/xmas.ts`, función pura): cinco pisos; cada uno es una
  falda algo convexa desde su ápice con pliegues suaves que se ahondan hacia el borde, lóbulos que
  cuelgan un poco y un borde enrollado hacia dentro. La nieve es un cojín pintado y levantado sobre
  la cresta de cada lóbulo, cerca del borde.
- **Aspecto** (`features/stage3d/xmas-model.ts`): `MeshPhysicalMaterial` con barniz (_clearcoat_),
  degradado por vértice (verde profundo junto al ápice → verde vivo en el borde; crestas más claras,
  valles más oscuros), término de borde de luz (fresnel) inyectado en el shader, luz de cielo violeta,
  luz principal cálida arriba a la izquierda, contraluz cálido y reflejos de un `RoomEnvironment`
  (sin archivos externos). Bolas de vidrio barnizado, oro espejado con brillo propio, regalos de caja
  redondeada y cinta satinada, sombra de contacto suave. Tone mapping `Neutral` solo en la pasada del
  árbol: el resto del escenario conserva su aspecto.
- **3D** (`features/stage3d/xmas.ts`, worker): añade lo que se mueve: centelleo y ola de GENERAR en
  la guirnalda, halos de los orbes, giro y destello de la estrella, los Pokémon del modo en los
  medallones, nieve sobre todo el escenario.
- **2D** (`components/hero/XmasTree.tsx`): una imagen del mismo modelo vista con la misma cámara que el
  escenario (`npm run build:xmas` → `public/xmas/tree.webp`, 638 × 870, 38 KB) y encima, proyectado
  con esa cámara (`stageProject`), lo que se mueve o cambia: luces, halos, brillo de la estrella y
  arte de los medallones. Se ve mientras arranca el 3D y se funde cuando el 3D dibuja.

## Qué se generó (primera versión, pisos)

`features/hero/xmas.ts` (diseño compartido), `features/stage3d/xmas.ts` (3D) y
`components/hero/XmasTree.tsx` (2D): cinco pisos con el borde ondulado y nieve en cada borde,
tronco sobre base de madera, guirnalda en espiral, esferas moradas y naranjas, orbes dorados,
medallones con los Pokémon flotantes del modo, estrella dorada con halo, anillo de luz y tres regalos.
Nieve sobre todo el escenario. Del 1 de diciembre al 6 de enero (`?xmas=1` / `?xmas=0` para forzarlo).
