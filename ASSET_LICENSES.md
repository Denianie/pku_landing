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

## Recursos propios y de terceros incluidos

| Recurso                                                      | Origen                                                | Licencia                  |
| ------------------------------------------------------------ | ----------------------------------------------------- | ------------------------- |
| Emblemas de respaldo (monograma, Pokédex, glifo de rol)      | Originales (`asset-manager/emblem.ts`)                | Del proyecto              |
| Marca UNITE Spin (`favicon.svg`, iconos PWA, `og-image.png`) | Original (`scripts/generate-brand-assets.ts`)         | Del proyecto              |
| Glifos de rol (`ROLE_ICON_PATHS`)                            | Originales                                            | Del proyecto              |
| Efectos de sonido                                            | Sintetizados en tiempo real (Web Audio), sin muestras | Del proyecto              |
| Space Grotesk Variable, Inter Variable                       | Fontsource 5.3.0, autohospedadas                      | SIL Open Font License 1.1 |
| Iconos de interfaz                                           | Lucide (lucide-react 1.72.0)                          | ISC                       |
| Datos                                                        | Ver DATA_SOURCES.md                                   | —                         |

«Pokémon», «Pokémon UNITE» y los nombres de Pokémon son marcas de sus titulares; se usan de forma
nominativa. Proyecto no oficial, sin afiliación ni monetización.

## Videos de torneos

Los clips del entrenador son transmisiones oficiales de Pokémon UNITE y Play! Pokémon reproducidas con el
reproductor incrustado de YouTube. No se copia ningún video, fotograma ni miniatura: solo se guardan el
identificador, los segundos y un texto propio. Cada clip muestra el canal y enlaza a la partida completa. Si
el titular retira el video o desactiva la incrustación, `npm run build:clips` quita sus clips.
