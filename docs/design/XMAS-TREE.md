# Navidad en el escenario (18 dic 2026)

> **El árbol junto al podio se retiró el 18 dic 2026 a pedido del propietario** (modelo 3D, imágenes 2D
> y `npm run build:xmas`). Lo vigente es «Versión actual»; lo demás es historial.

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

## Versión actual: toda la escena en invierno (18 dic 2026)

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
- **Objetos en el suelo** (`XmasProps`, animados por `propsMotion.ts` en el mismo bucle y con el mismo
  viento): un **muñeco de nieve** (gorro naranja y bufanda morada, los colores de los equipos) que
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
