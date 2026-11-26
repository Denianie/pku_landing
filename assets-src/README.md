# assets-src — artwork source folder

Source images for `npm run optimize:assets`. Contents are git-ignored (only this README is tracked).

Current state (2026-11-26): `pokemon/<slug>.png` holds the official Pokémon UNITE artwork for all
102 Pokémon, downloaded by `scripts/fetch-artwork.ts` from the sources selected in
`docs/research/artwork-sources.json` (WikiDex ×97, pokemonunite.jp ×5). The artwork is used
**without a redistribution license**, by the project owner's decision — see `ASSET_LICENSES.md`.

Re-create or replace:

1. `npx tsx --tsconfig tsconfig.node.json scripts/fetch-artwork.ts` (add `--only id1,id2 --force` to
   refresh specific files), or drop your own `pokemon/<slug>.png` (transparent PNG/WebP; slug =
   catalog id).
2. Every file needs an entry in `pokemon/licenses.json`:
   `{ "<slug>": { "source": "https://…", "license": "<rights / license notice>", "kind": "…" } }`.
3. `npm run optimize:assets` → `public/pokemon/<slug>.webp` (640 px) + `<slug>-thumb.webp` (384 px),
   updates `src/data/pokemon.json` and `docs/asset-manifest.json`.
4. `npm run validate:assets`.

Files without an entry in `licenses.json` are skipped and never published.
