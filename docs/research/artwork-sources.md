# Fuentes de artwork por Pokémon (sondeo del 26 nov 2026)

Manifiesto completo por Pokémon (URL principal + alternativas, dimensiones y tamaño):
[`artwork-sources.json`](artwork-sources.json). No se descargó ninguna imagen: solo se
consultaron APIs públicas de MediaWiki y cabeceras HTTP (primeros 32 bytes para leer dimensiones).

## Fuentes encontradas

| Fuente | Qué ofrece | Cobertura (de 102) | Notas |
|---|---|---:|---|
| **WikiDex** — [Categoría:Ilustraciones de Pokémon UNITE](https://www.wikidex.net/wiki/Categor%C3%ADa:Ilustraciones_de_Pok%C3%A9mon_UNITE) | `Artwork <Nombre> UNITE.png`: render oficial transparente, sin texto, 560–4 963 px (más 500+ holoatuendos) | **97** | La mejor base. Se piden miniaturas de 800 px vía API (los originales llegan a 19 MB). Morpeko solo en forma «saciada» (su forma por defecto) |
| **pokemonunite.jp** (oficial, TPC Japón) — `wp-content/uploads/sp_en_<slug>.png` | Render transparente 750×889 con la **franja del nombre** abajo (hay que recortarla) | 98 | Falta con ese patrón: Ceruledge, Armarouge, Darkrai, Psyduck. Mewtwo usa `sp_en_mewtwo_x/_y.png` |
| pokemonunite.jp — `wp-content/uploads/en_<slug>.png` | Versión 1440×602 (nombre a la izquierda, Pokémon a la derecha) | ~98 | Útil como alternativa recortando la mitad derecha |
| pokemonunite.jp — [lista del roster](https://www.pokemonunite.jp/en/pokemon/) | Icono 260×260 por Pokémon | **102** | Baja resolución para tarjetas, válida para miniaturas |
| **Pokémon UNITE Wiki (Fandom)** — [Category:Pokémon images](https://pokemonunite.fandom.com/wiki/Category:Pok%C3%A9mon_images) e imagen principal de cada página de Pokémon | `<Nombre> art.png` (448–896 px) y retratos 256–300 px | 62 (categoría) / 89 (páginas) | Sin los lanzamientos más recientes |
| **Bulbagarden Archives** — `UNITE_<Nombre>_License_Card.png` | Carta de licencia 181×239 (proporción 3:4) | ~100 | Baja resolución; la web de Bulbapedia pide verificación humana, el CDN de imágenes responde |
| unite.pokemon.com (oficial, TPCi) | Imágenes en las fichas | 79 | Desactualizado desde nov 2025 |

## Selección propuesta
- Principal: **WikiDex** para 97 (renders limpios, mismo estilo) + **pokemonunite.jp `sp_en_`** para
  Mewtwo X, Mewtwo Y, Toxtricity, Jolteon y Flareon (recortando la franja del nombre).
- **102 archivos, 34,1 MB** desde `images.wikidexcdn.net` (97) y `www.pokemonunite.jp` (5).
- Tras `npm run optimize:assets`: WebP 640 px + miniatura 280 px por Pokémon (≈ 5–6 MB en
  `public/pokemon/`; cada giro solo carga las miniaturas que muestra).

## Licencia (no es asesoría legal)
Todas estas imágenes son **© Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company**.
Ni los wikis ni el sitio oficial conceden licencia de redistribución; los wikis las alojan bajo su
propio criterio de uso razonable. Los términos de pokemon.com y las guías de imágenes de Pokémon
UNITE prohíben extraer y distribuir sus ilustraciones en aplicaciones derivadas (ver
`ASSET_LICENSES.md`). Usarlas es una decisión del propietario del proyecto; si se hace, conviene
mantenerlo no comercial, con el aviso de no afiliación y la atribución, y retirar el arte si el
titular lo pide.
