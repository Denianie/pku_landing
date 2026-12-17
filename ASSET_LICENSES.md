# Recursos y licencias

## Arte de Pokémon — incluido por decisión del propietario (sin licencia)

Desde el 26 nov 2026 la app muestra las ilustraciones oficiales de Pokémon UNITE de los 102
Pokémon. **No existe licencia de redistribución**: decisión tomada por el propietario del proyecto
tras revisar los términos (resumen abajo y en `docs/research/roster-notes.md §9`).

|                          |                                                                                                                                                                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fuentes                  | WikiDex — [Ilustraciones de Pokémon UNITE](https://www.wikidex.net/wiki/Categor%C3%ADa:Ilustraciones_de_Pok%C3%A9mon_UNITE) (97, miniatura de 800 px) · pokemonunite.jp `sp_en_<slug>.png` (oficial: Mewtwo X, Mewtwo Y, Toxtricity, Jolteon, Flareon; franja del nombre recortada automáticamente) |
| Titulares                | © Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company                                                                                                                                                                                                                                 |
| Registro por archivo     | `assets-src/pokemon/licenses.json` (fuente + aviso de derechos) → `src/data/pokemon.json` (`assetSource`, `assetLicense`) → `docs/asset-manifest.json`                                                                                                                                              |
| Selección y alternativas | `docs/research/artwork-sources.md` / `.json` (enlaces, dimensiones y tamaños de las 4 fuentes encontradas)                                                                                                                                                                                          |
| Proceso                  | `scripts/fetch-artwork.ts` (descarga educada, verificación PNG, recorte) → `npm run optimize:assets` (recorte de transparencia, WebP 640 px + miniatura 384 px) → `npm run validate:assets`                                                                                                         |
| Peso                     | 102 miniaturas: 2,2 MB en total (21 KB de media); imágenes grandes: 4,5 MB (no se cargan en la app actual)                                                                                                                                                                                          |
| Notas                    | Mewtwo X y Mewtwo Y comparten la ilustración de Mewtwo base (como en el sitio oficial y la licencia del juego). Morpeko usa su forma «saciada» (por defecto).                                                                                                                                       |

Avisos visibles: pie de página y «Información y créditos» indican titulares, uso no comercial,
ausencia de licencia y afiliación, y que el arte se retirará si el titular lo solicita.

**Términos revisados (no es asesoría legal):**

- Términos de uso de pokemon.com: solo uso personal no comercial; prohíben obras derivadas y la
  descarga masiva; política de rechazar el uso de sus marcas y derechos. Sin licencia para fans.
- Guías de imágenes de Pokémon UNITE: prohíben extraer y distribuir ilustraciones o crear
  «juegos, aplicaciones» derivados.
- WikiDex y Fandom alojan estas imágenes bajo su propio criterio; no conceden licencia.

**Cómo retirarlo** (si el titular lo pide o se decide volver a los emblemas): vaciar
`assets-src/pokemon/`, borrar `public/pokemon/*.webp`, poner `image`/`thumbnail`/`asset*` a `null`
en `src/data/pokemon.json` (o reimportar el roster) y restaurar el texto `footer.artNotice`. La app
vuelve sola a los emblemas originales: el contrato de arte es el mismo.

## Figuras 3D de Pokémon — relieves del arte oficial, por decisión del propietario (16 dic 2026)

Las figuras 3D (`src/features/stage3d/characters/`) son relieves de los mismos renders oficiales de
UNITE de la sección anterior (`public/pokemon/<id>.webp`). La silueta se infla en volumen y la
imagen se usa como superficie. No hay archivos de modelo ni se descargó nada nuevo: fuente,
titulares y aviso son los del arte. (Un primer Psyduck modelado a mano se descartó.)

**Representan personajes con derechos de sus titulares**: son obras derivadas, igual que el arte.
Los términos citados arriba prohíben las obras derivadas, así que esto amplía la decisión del
26 nov sobre el arte. Mismos titulares y mismos avisos.

**Contenido oficial de UNITE en 3D**: el 16 dic 2026 el propietario quitó la regla que lo prohibía.
Si se incorpora, se registra aquí como el arte: fuente, titulares y aviso.

**Cómo retirarlas**: dejar vacío `CHARACTER_IDS` en `src/features/stage3d/characters/ids.ts`.
El escenario vuelve solo al arte 2D, o a los emblemas si también se retira el arte.

### Figura completa de Psyduck (16 dic 2026) — **no publicar sin resolver la licencia de la forma**

El propietario quería poder girar a Psyduck y ver su espalda. La figura completa
(`public/pokemon/3d/psyduck.fig`) se hizo así:

- **Forma** (`assets-src/pokemon/3d/psyduck.glb`, 844 802 triángulos, solo geometría): generada
  el 16 dic 2026 por **Hunyuan3D-2** de Tencent, en su demo gratuita de Hugging Face
  (`tencent/Hunyuan3D-2`), a partir del render oficial `assets-src/pokemon/psyduck.png`. El
  propietario autorizó subir ese render a la demo. Su generador de texturas estaba caído, así que
  solo se usó la forma.
- **Color**: lo pone `scripts/build-figure3d.ts` en local. Proyecta el mismo render oficial y pinta
  lo oculto con los colores de cada parte, sacados del render. La cola corta se añadió a mano, según
  la descripción de Bulbapedia.
- **Licencia de la forma**: Tencent Hunyuan 3D 2.0 Community License
  (https://huggingface.co/tencent/Hunyuan3D-2/blob/main/LICENSE.txt).
  - Tencent no reclama derechos sobre los resultados (§ 5.d).
  - El § 5.c prohíbe usar, distribuir o **mostrar** los resultados fuera de su «Territory», que
    **excluye la Unión Europea, el Reino Unido y Corea del Sur**.
  - Una web pública también se ve desde allí. Por eso **esta forma no debe publicarse tal cual**.
  - Salida limpia: regenerar la forma con un modelo de licencia MIT y volver a ejecutar
    `npm run build:figure3d -- --id psyduck`, que acepta cualquier GLB:
    - **TRELLIS**, demo comunitaria `trellis-community/TRELLIS`, pesos de Microsoft con licencia
      MIT. El 16 dic agotó la cuota gratuita del día.
    - o **TRELLIS.2**, que pide más GPU de la gratuita.
- **Personaje**: además, es una obra derivada del personaje y del render oficial, con los mismos
  titulares y avisos que el arte.
- **Subidas a terceros** (16 dic 2026), todas autorizadas por el propietario:
  - el render, a **Higgsfield** (sin generar nada, porque no había créditos);
  - el render preparado, a **TRELLIS.2** (rechazó el trabajo);
  - el render, a la demo comunitaria **TRELLIS** (agotó la cuota);
  - el render, a **Hunyuan3D-2** (de ahí salió la forma).
- **Cómo retirarla**: vaciar `TURNING_IDS` (ids.ts) y `MODELS` (characters/index.ts). Psyduck
  vuelve a ser el relieve.
- **Protecciones**:
  - `public/pokemon/3d/` está fuera de git, y la forma y la guía viven en `assets-src/`, también
    fuera de git.
  - La cabecera del `.fig` lleva `licence` y `restricted`, y `scripts/deploy-vps.sh` se niega a
    publicar figuras restringidas.
- **Guía para modelar a mano** (`assets-src/pokemon/3d/psyduck-guide.glb`, `tools/blender/`):
  - Es la misma forma de Hunyuan3D-2, así que solo se usa como referencia local, en el Territory.
  - Un modelo hecho a mano en Blender con ella como guía de proporciones es obra del propietario.
    No debe copiar su malla.
  - Psyduck sigue siendo un personaje de sus titulares.

## Recursos propios y de terceros incluidos

| Recurso                                                      | Origen                                                | Licencia                  |
| ------------------------------------------------------------ | ----------------------------------------------------- | ------------------------- |
| Emblemas de respaldo (monograma, Pokédex, glifo de rol)      | Originales (`asset-manager/emblem.ts`)                | Del proyecto              |
| Marca UNITE Spin (`favicon.svg`, iconos PWA, `og-image.png`) | Original (`scripts/generate-brand-assets.ts`)         | Del proyecto              |
| Glifos de rol (`ROLE_ICON_PATHS`)                            | Originales                                            | Del proyecto              |
| Efectos de sonido                                            | Sintetizados en tiempo real (Web Audio), sin muestras | Del proyecto              |
| Música de apertura (`public/audio/opening.{webm,m4a}`)       | «Baby Bear», congusbongus (OpenGameArt), adaptada      | CC BY 4.0 (y OGA-BY 4.0)  |
| Space Grotesk Variable, Inter Variable                       | Fontsource 5.3.0, autohospedadas                      | SIL Open Font License 1.1 |
| Iconos de interfaz                                           | Lucide (lucide-react 1.72.0)                          | ISC                       |
| Datos                                                        | Ver DATA_SOURCES.md                                   | —                         |

«Pokémon», «Pokémon UNITE» y los nombres de Pokémon son marcas de sus titulares; se usan de forma
nominativa. Proyecto no oficial, sin afiliación ni monetización.

### Música de apertura (17 dic 2026)

- **Obra**: «Baby Bear», de **congusbongus**, publicada el 13 dic 2026 en
  <https://opengameart.org/content/baby-bear> («A chill electropop chiptune made with
  wavetracker»). Licencias de la página: **OGA-BY 4.0** y **CC BY 4.0**; se usa con CC BY 4.0
  (<https://creativecommons.org/licenses/by/4.0/>). Verificada en la página el 17 dic 2026; el
  archivo que aportó el propietario (`baby_bear.ogg`, 5 702 508 bytes) es el mismo de la página.
- **Cambios** (la licencia pide indicarlos): 28 s formados por la introducción (0:00–0:10) unida
  sobre el compás al estribillo final con su final propio (3:06–3:24); corte de graves bajo 28 Hz,
  −2,5 dB en 250 Hz, −1 dB en 120 Hz y −1 dB sobre 10 kHz; lado estéreo +6 dB sobre 250 Hz
  (graves en mono); sala sintetizada propia a −16 dB; nivel −14 LUFS con limitador
  (pico real −1,3 dBTP en Opus, −1,9 dBTP en AAC); entrada de 5 ms y salida de 0,5 s.
  Codificada en Opus 128 kbit/s (WebM, 441 KB) y AAC 160 kbit/s (M4A, 568 KB).
- **Crédito**: en Información y créditos (`info.creditsBody`, es/en) con título, autor, enlace,
  licencia y cambios. El original queda fuera de git en `assets-src/audio/baby-bear.ogg`.
- **No se usa**: «Battle! Frontier Brain (Hoenn): Remaster» (Zame), versión de música de Pokémon
  con derechos de terceros. Claude no la recorta ni la trata para publicarla, tampoco con un
  archivo aportado por el propietario (ver IMPLEMENTATION_PLAN.md, 17 dic).

## Videos de torneos

Los clips del entrenador son transmisiones oficiales de Pokémon UNITE y Play! Pokémon reproducidas con el
reproductor incrustado de YouTube. No se copia ningún video, fotograma ni miniatura: solo se guardan el
identificador, los segundos y un texto propio. Cada clip muestra el canal y enlaza a la partida completa. Si
el titular retira el video o desactiva la incrustación, `npm run build:clips` quita sus clips.
