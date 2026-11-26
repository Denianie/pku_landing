# Pokémon UNITE roster: research notes

Access date for every source: **2026-11-26**. Companion data file: `roster.json`, 102 objects in official release order (the order of pokemonunite.jp).

## 1. Headline facts

- **Total: 102 playable Unite licenses** in the international (global) client.
- **The game is shutting down.** On 2026-10-26 the official site announced that service ends on **2027-03-23 at 00:00 UTC** on Switch and mobile. Aeos gem sales stopped on 2026-10-27. A final update on 2026-11-12 added a "Unite Coin Exchange" and a "Library" feature. That update added no new Pokémon. Game8 (updated 2026-10-18) also says "No Upcoming Pokemon". **The roster is effectively final at 102.**
  - https://unite.pokemon.com/en-us/news/unite-end-of-service/
  - https://unite.pokemon.com/en-us/news/unite-special-event-library-feature/
- **The newest licenses are Jolteon and Flareon (2026-10-13).**
- **unite.pokemon.com (TPCi, en-us/es-mx/es-es) is stale.** Its roster page lists only 79 pages and stops at Vaporeon (2025-11-20). It has no pages for Mega Gyarados, Mega Charizard Y or any 2026 Pokémon, and those URLs return 404.
  - The up-to-date official roster is **pokemonunite.jp**, run by The Pokémon Company in Japan, in Japanese, English and other languages. It lists all 102.

### Count cross-check

| Source | Count | Comment |
|---|---|---|
| pokemonunite.jp/ja + /en (official) | 102 | Mewtwo X and Y are separate; all 4 Mega licenses are separate |
| Serebii "Available Pokémon" | 102 | Same set |
| Bulbapedia (Wayback copy, 2026-11-12) | 102 | Text: "102 are playable in the international version … 97 unique species … four Mega Evolved Pokémon … one species with two licenses" |
| Game8 roster grid | 102 | Same set |
| unite-db.com `pokemon.json` | 103 | Splits Scizor and Scyther into two pages. They are one license: Scyther only evolves into Scizor if Bullet Punch is learned. |
| unite.pokemon.com/en-us/pokemon/ | 79 pages | Stale (see above). Mewtwo X and Y share one page. Mega Lucario and Mega Charizard X appear only as extra charts on the Lucario and Charizard pages. |

## 2. How variants are handled (one entry = one selectable Unite license)

- **Mewtwo X / Mewtwo Y:** two licenses, so two entries: `mewtwo-x` and `mewtwo-y`.
  - Names follow pokemonunite.jp/en ("Mewtwo X" / "Mewtwo Y"; Japanese ミュウツーX / ミュウツーY).
  - Game8 and unite-db call them "Mega Mewtwo X/Y"; Bulbapedia calls them "Mewtwo (X)/(Y)".
- **Mega Evolution licenses**: Mega Lucario, Mega Charizard X, Mega Gyarados and Mega Charizard Y each get their own entry. Per the official news https://unite.pokemon.com/en-us/news/mega-lucario-and-mega-charizard-x/ they are "Mega Evolution Unite licenses—which are distinct from regular Unite licenses":
  - The base and Mega license can be on the same team.
  - Each has a fixed single moveset and two held-item slots (one is the Mega Stone).
- **Urshifu** is one license with two styles chosen in-match. It is one entry; the stats use Single Strike Style and the Rapid Strike values are in `notes`.
- **Scizor** is one license (it starts as Scyther). Aegislash, Hoopa and Morpeko are also one entry each; their alternate-form charts are in `notes`.
- **Regional forms** (Alolan Ninetales, Alolan Raichu, Galarian Rapidash) are ordinary single licenses.

## 3. Sources consulted (all accessed 2026-11-26)

| # | Source | URL | What it gave | Reliability |
|---|---|---|---|---|
| 1 | pokemonunite.jp (TPC Japan), roster in ja + en | https://www.pokemonunite.jp/ja/pokemon/ , https://www.pokemonunite.jp/en/pokemon/ | The complete 102-license list in release order, English and Japanese names, and the role of every license (card CSS class attack/balance/defense/support/speed). Detail pages are images only, with no stats. | **Highest** for membership, names and role |
| 2 | unite.pokemon.com (TPCi) en-us, es-mx, es-es Pokémon pages | https://unite.pokemon.com/en-us/pokemon/ (+ `<slug>/`; same paths under `/es-mx/` and `/es-es/`) | Role, Melee/Ranged and difficulty pills, plus the 5-axis star chart (0–5 in 0.5 steps) for 79 pages / 82 charts, and Spanish names | Official but **stale (≈Nov 2025)** and with **demonstrable copy-paste errors**. Its charts match the final consensus on 73 of 82. |
| 3 | unite.pokemon.com news | `/en-us/news/unite-end-of-service/`, `/unite-special-event-library-feature/`, `/unite-championship-series-update/`, `/mega-lucario-and-mega-charizard-x/` | End-of-service dates, how Mega licenses work, official dates for Mega Lucario (2025-09-28) and Mega Charizard X (2025-10-24) | High |
| 4 | Wayback Machine snapshots of unite.pokemon.com | e.g. https://web.archive.org/web/20211028135458/https://unite.pokemon.com/en-us/pokemon/charizard/ ; Greedent and Tsareena snapshots | Proof that the official Charizard chart was 3.5/3/2.5/3/0.5 from 2021 until at least 2025-08 (then overwritten). Greedent's odd official chart has been unchanged since 2021. | High (archived official) |
| 5 | Serebii UNITE | https://www.serebii.net/pokemonunite/pokemon.shtml + 102 detail pages | Difficulty, style, role and attack type for 102; "Viability Stats" on a 0–10 integer scale (= official stars × 2); National Dex numbers via sprite filenames | Medium. Its charts match official on 59 of 79 pages and the final consensus on 86 of 99. No stats for Articuno, Zapdos or Blaziken. Some wrong roles and ranges (Aegislash, Articuno, Moltres, Solgaleo). |
| 6 | PokéWiki (German) UNITE pages | https://www.pokewiki.de/Pok%C3%A9mon_UNITE + 102 pages such as https://www.pokewiki.de/Palkia_(Pok%C3%A9mon_UNITE) | A "Bewertung" 5-axis chart for all 102, as half-star images (`UNITE_Stern_N`, N = 0–10) | Medium-high. Matches official on 73 of 82 charts and never dissents from the final consensus. |
| 7 | Game8 Pokémon UNITE | https://game8.co/games/Pokemon-UNITE/archives/337932 (release history); per-Pokémon "Release Date and Time" pages; 102 "Best Builds" pages (roster grid IDs) | Release dates (UTC) for every post-launch Pokémon; a 5-axis star chart on 39 release pages; role, range, damage type and difficulty on release pages; **"Best Lanes" Top/Jungle/Bottom star ratings for all 102** | Medium. 38 of 39 charts match consensus. Has copy errors (the Mewtwo Y page carries Mewtwo X data; typos such as "Ocotber"). |
| 8 | unite-db.com | https://unite-db.com/pokemon.json | Role, range, difficulty and damage type for all; build lane labels (Path/Center/Anywhere) | Medium (community) |
| 9 | Bulbapedia, via Wayback copy dated 2026-11-12 | https://web.archive.org/web/20261112010355/https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_in_Pok%C3%A9mon_UNITE | Count statement; difficulty, battle style and damage type; **international and China release dates** for all 102 | Medium-high for dates |
| 10 | Press coverage via web search (Nintendo Life, VGC, GamingOnPhone, Gematsu) | e.g. https://www.videogameschronicle.com/news/four-new-pokemon-confirmed-for-pokemon-unite-as-zeta-division-wins-final-championship/ , https://gematsu.com/2026/10/pokemon-unite-to-end-service-on-march-23-2027 | Context only: the 2026 Worlds announcement of Morpeko, Toxtricity, Jolteon and Flareon, and end-of-service press coverage | Context only; not used for field values |

**Not accessible:**
- Live Bulbapedia, Liquipedia and the Japanese Pokémon Wiki (wiki.pokemonwiki.com) are behind Cloudflare / "verify you are human" checks. These were not bypassed. Bulbapedia was read through its public Wayback Machine snapshot instead.
- dittobase returned 404 for the page tried.

## 4. How each field was decided

- **slug**: kebab-case ASCII. It uses the unite.pokemon.com slug where one exists; otherwise it is derived from the English name (`mewtwo-x`, `mega-charizard-y`, `sirfetchd`, …).
- **name**: as shown on pokemonunite.jp/en. Deviations are recorded in `notes`:
  - "Ho-Oh": unite.pokemon.com writes "Ho-oh".
  - "Ceruledge": unite.pokemon.com has it in lowercase.
  - "Sirfetch'd": ASCII apostrophe.
- **nameJa**: pokemonunite.jp/ja (official). Filled for 102 of 102.
- **nameEs**: filled for 80 of 102. Source is the h1 of the **official es-es page**; es-mx is used as a cross-check.
  - es-es and es-mx differ for Alolan Ninetales: es-es "Ninetales de Alola", es-mx left in English. Latias's es-mx page shows Dhelmise's title, which is a copy error.
  - Ho-Oh is recorded verbatim as "Ho-oh", as the Spanish site writes it.
  - Mega Lucario and Mega Charizard X use the chart labels on the official Spanish Lucario and Charizard pages ("Mega-Lucario", "Mega-Charizard X").
  - **null for 22**: Mewtwo X/Y (the official pages only label the Mega forms "Mega-Mewtwo X/Y"), Mega Gyarados, Mega Charizard Y and the 18 Pokémon from 2026. No official Spanish UNITE page exists for these.
  - Most are probably identical to English, but that is unverified.
- **Spanish UI terms** (verified on the official es pages, useful for a Spanish UI):
  - Roles: Ofensivo = Attacker, Equilibrado = All-Rounder, Defensivo = Defender, Auxiliar = Supporter, Ágil = Speedster.
  - Range: Corto alcance = Melee, Largo alcance = Ranged.
  - Difficulty: Baja / Media / Alta.
  - Stat axes: Ofensiva, Aguante, Agilidad, Anotación, Apoyo.
- **role**: from pokemonunite.jp, which is official and complete. Every other source agrees except 3 cases (§6).
- **range** (Melee/Ranged) and **difficulty**: majority vote across unite.pokemon.com en-us, Serebii, unite-db, Bulbapedia and Game8 release pages (when present). Ties go to unite.pokemon.com, then Bulbapedia.
  - Difficulty is the **least reliable field**: 12 of the 23 conflicts are 2-vs-2 ties (official + Serebii vs unite-db + Bulbapedia). In-game labels may have changed since release.
- **attackType** (Physical/Special): unite.pokemon.com does not publish it. Majority vote of Serebii, unite-db, Bulbapedia and Game8.
- **dexNumber**: National Pokédex number from Serebii sprite filenames (Mega and regional forms carry the base species number). Consistent with Bulbapedia's national-dex ordering.
- **releaseDateGlobal**: Bulbapedia's international release date, cross-checked against Game8's release-history table (UTC; releases are usually 07:00 UTC, which is the previous calendar day in US Pacific time).
  - They agree on every post-launch Pokémon except Sylveon: 2021-10-06 vs 2021-10-05.
  - The 20 launch Pokémon use 2021-07-21, the Switch launch. The official end-of-service notice confirms service started on that date.
  - Bulbapedia also lists China-client dates; they are not used.
- **recommendedLanes**: **community, not official.**
  - From Game8 "Best Lanes", which rates Top/Jungle/Bottom 1–5 stars. The field holds the highest-rated lane(s), ties included; the raw ratings are in `notes`.
  - unite-db's lane labels ("Path" = a side lane, "Center" = jungle, "Anywhere") are also copied into `notes`.
  - No official source publishes lanes.
- **statsSource** (an extra field, not in the requested schema): lists which sources agreed on the chosen stat chart. Safe to ignore or delete.

## 5. The 5-axis stat chart (Offense, Endurance, Mobility, Scoring, Support)

- **Official scale:** unite.pokemon.com draws 5 star icons per axis with half-star fills. The values are **0–5 in 0.5 steps**; the page's hidden accessible text gives the number, e.g. "Offense 4.5". The in-game pentagon chart shows the same ratings. Observed values range from 0.5 to 5.
- **Other scales:**
  - Serebii ("Viability Stats") and PokéWiki ("Bewertung") use **0–10 integers**, i.e. counts of half-stars.
  - Game8 uses 0–5 star images with half stars.
- **Conversion:** all values in `roster.json` are on the **0–5 official scale**; Serebii and PokéWiki values were divided by 2. The 2:1 mapping is confirmed by exact agreement with the official site on 59 of 79 pages (Serebii) and 73 of 82 charts (PokéWiki).
- **Coverage:** **102 of 102 have stats. Every chosen chart is backed by at least 2 independent sources.**
- **Method:** a majority vote over:
  - official unite.pokemon.com (current, plus the archived Charizard chart),
  - PokéWiki,
  - Game8 release pages,
  - Serebii.
  - Ties go to official, then PokéWiki, then Game8, then Serebii.
- **Breakdown by agreeing sources** (`statsSource`):
  - official+serebii+pokewiki 56
  - serebii+pokewiki+game8 21
  - official+pokewiki+game8 8
  - all four 5
  - official+pokewiki 4
  - pokewiki+game8 4
  - serebii+pokewiki 3
  - official-archive+serebii+pokewiki 1
- **The official site has copy-paste errors in its charts.** Three sources outvote the official chart in these cases:
  - Latias's official chart is Comfey's real chart.
  - Comfey's official chart equals Clefable's.
  - Duraludon's equals Garchomp's.
  - Gyarados's equals Blaziken's.
  - Charizard's current chart equals Mewtwo's base chart.
  - Greedent (official 4/1.5/2/1/1) is contradicted by Serebii, PokéWiki and Game8 (1.5/5/2/1/3.5).
  - The es-es/es-mx Tsareena page also shows Decidueye's chart (the en-us page is correct).
- **Which chart represents a license:**
  - Mega licenses (Mega Lucario/Charizard X/Y/Gyarados) and **Mewtwo X/Y use the Mega-form chart**. The pre-Mega Mewtwo chart is given in `notes`: X = 3/3/2.5/2/2, Y = 4/2/3/2/2.
  - The official page's "Mega Charizard X" chart is identical to Charizard's old chart, so the Serebii + PokéWiki value 4/3.5/2.5/3/0.5 was used instead. This is flagged.
- **Weakest stat entries** (only two sources agree, with a dissenter or no third source):
  - Mega Charizard X, Mega Charizard Y, Mega Gyarados: Serebii + PokéWiki only; no official page or Game8 release chart.
  - Articuno, Zapdos: PokéWiki + Game8; Serebii has no chart. A Japanese-wiki search snippet also gave Articuno 2/4/1/2/4.
  - Palkia, Sirfetch'd: PokéWiki + Game8 vs Serebii. The search snippet of the Japanese Pokémon Wiki also gave Palkia 4/3/3/2/1.
  - Gengar, Cramorant, Wigglytuff, Hoopa: official + PokéWiki vs Serebii.
- **Heuristic caveat:** these are coarse marketing ratings (e.g. Sirfetch'd, Palkia, Morpeko and Flareon all share the identical chart 4/3/3/2/1). They also do not reflect balance patches. They work for broad team-shape checks, not for power balancing.

## 6. Every conflict between sources and how it was resolved

Source keys:
- `official` / `en-official` = unite.pokemon.com en-us (current)
- `official-archive` = Wayback copy of the same page
- `pokewiki` = pokewiki.de
- `game8` = Game8 release page (stats, role, range, difficulty) or release table (dates)
- `bulbapedia` = Wayback copy of the 2026-11-12 list
- `unite-db` = unite-db.com/pokemon.json

### Stat chart (0-5 scale, order offense/endurance/mobility/scoring/support) (23)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Charizard | 3.5/3/2.5/3/0.5 | official-archive+serebii+pokewiki | official=3/3/2.5/2/2 |
| Gengar | 3.5/2/4/3/0.5 | official+pokewiki | serebii=3.5/2/4/1.5/0.5 |
| Cramorant | 4/3/3/1.5/1 | official+pokewiki | serebii=4/3/3/1.5/0.5 |
| Wigglytuff | 1/2.5/2.5/2/4.5 | official+pokewiki | serebii=1/2.5/2.5/1/4.5 |
| Blastoise | 2/3.5/2/2/3 | official+pokewiki+game8 | serebii=1/3.5/2/2/3 |
| Greedent | 1.5/5/2/1/3.5 | serebii+pokewiki+game8 | official=4/1.5/2/1/1 |
| Tsareena | 3.5/3/3/1.5/0.5 | official+pokewiki+game8 | serebii=3.5/3/3/3/1.5 |
| Hoopa | 3/2/3/2/3.5 | official+pokewiki | serebii=3/2/3/2/2.5 |
| Duraludon | 4.5/2/2.5/2.5/1.5 | serebii+pokewiki+game8 | official=3.5/3.5/2.5/2.5/0.5 |
| Scizor | 4.5/2.5/4/2/1 | serebii+pokewiki+game8 | official=4.5/2.5/4.5/2.5/1 |
| Zoroark | 3.5/1.5/4/2/0.5 | official+pokewiki+game8 | serebii=3.5/1.5/4/2/3.5 |
| Sableye | 1/2.5/2.5/3.5/3.5 | official+pokewiki+game8 | serebii=1/2.5/2.5/2/2.5 |
| Dragapult | 4/1.5/4/2.5/0.5 | serebii+pokewiki+game8 | official=4/2.5/4/1.5/0.5 |
| Comfey | 2/2.5/3.5/2.5/5 | serebii+pokewiki+game8 | official=2/3/1.5/1.5/4.5 |
| Inteleon | 4.5/1.5/3.5/1.5/0.5 | official+pokewiki+game8 | serebii=3.5/1.5/2.5/1.5/0.5 |
| Mewtwo Y | 5/3/3.5/2/2 | official+serebii+pokewiki | game8=4/4/3/2/2 |
| Gyarados | 4/3/2.5/2/1 | serebii+pokewiki+game8 | official=4/2.5/4/1/0.5 |
| Falinks | 3.5/4.5/2.5/2/1 | official+pokewiki+game8 | serebii=3/3/3/1/1 |
| Latias | 3.5/2.5/4/2.5/3 | serebii+pokewiki+game8 | official=2/2.5/3.5/2.5/5 |
| Mega Charizard X | 4/3.5/2.5/3/0.5 | serebii+pokewiki | official=3.5/3/2.5/3/0.5 |
| Vaporeon | 2/4/3/2/4 | official+pokewiki+game8 | serebii=3/4/3/2/4 |
| Sirfetch'd | 4/3/3/2/1 | pokewiki+game8 | serebii=4/3/3/1/0.5 |
| Palkia | 4/3/3/2/1 | pokewiki+game8 | serebii=2/4/2/2.5/2.5 |

### Role (3)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Aegislash | All-Rounder | resolved to official pokemonunite.jp | serebii=Attacker |
| Mewtwo Y | Attacker | resolved to official pokemonunite.jp | game8=All-Rounder |
| Articuno | Defender | resolved to official pokemonunite.jp | serebii=Attacker |

### Range (7)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Wigglytuff | Melee | serebii+unite-db+bulbapedia | en-official=Ranged |
| Dragonite | Ranged | serebii+unite-db+bulbapedia | en-official=Melee |
| Goodra | Melee | en-official+unite-db+bulbapedia | serebii=Ranged |
| Mewtwo Y | Ranged | en-official+serebii+unite-db+bulbapedia | game8=Melee |
| Galarian Rapidash | Ranged | en-official+unite-db+bulbapedia+game8 | serebii=Melee |
| Moltres | Melee | unite-db+bulbapedia+game8 | serebii=Ranged |
| Solgaleo | Melee | unite-db+bulbapedia+game8 | serebii=Ranged |

### Attack type (2)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Mewtwo Y | Special | serebii+unite-db+bulbapedia | game8=Physical |
| Ho-Oh | Physical | unite-db+bulbapedia+game8 | serebii=Special |

### Difficulty (23)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Crustle | Novice | en-official+serebii | unite-db=Intermediate; bulbapedia=Intermediate |
| Venusaur | Intermediate | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Talonflame | Novice | en-official+serebii | unite-db=Intermediate; bulbapedia=Intermediate |
| Zeraora | Expert | en-official+serebii | unite-db=Intermediate; bulbapedia=Intermediate |
| Alolan Ninetales | Intermediate | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Slowbro | Intermediate | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Blissey | Novice | en-official+serebii | unite-db=Intermediate; bulbapedia=Intermediate |
| Blastoise | Intermediate | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Sylveon | Intermediate | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Dragonite | Novice | en-official+serebii | unite-db=Intermediate; bulbapedia=Intermediate |
| Azumarill | Novice | en-official+unite-db+bulbapedia | serebii=Intermediate |
| Espeon | Intermediate | serebii+unite-db+bulbapedia | en-official=Novice |
| Delphox | Intermediate | serebii+unite-db+bulbapedia | en-official=Novice |
| Mew | Novice | en-official+serebii | unite-db=Expert; bulbapedia=Expert |
| Dragapult | Intermediate | serebii+unite-db+bulbapedia | en-official=Expert; game8=Expert |
| Blaziken | Expert | en-official+unite-db+bulbapedia+game8 | serebii=Novice |
| Miraidon | Expert | en-official+serebii | unite-db=Novice; bulbapedia=Novice |
| Alcremie | Novice | en-official+unite-db+bulbapedia | serebii=Intermediate |
| Vaporeon | Intermediate | en-official+unite-db+bulbapedia+game8 | serebii=Novice |
| Sirfetch'd | Expert | unite-db+bulbapedia+game8 | serebii=Intermediate |
| Moltres | Intermediate | unite-db+bulbapedia+game8 | serebii=Novice |
| Typhlosion | Intermediate | unite-db+bulbapedia+game8 | serebii=Novice |
| Meganium | Novice | unite-db+bulbapedia+game8 | serebii=Intermediate |

### Release date (1)

| Pokémon | Chosen | Agreeing sources | Dissenting |
|---|---|---|---|
| Sylveon | 2021-10-06 | Bulbapedia | game8=2021-10-05 |

### Other inconsistencies found (not field conflicts)

- unite.pokemon.com Pawmot page labels its 4th axis "Mobility" a second time; by position it is Scoring.
- unite.pokemon.com Mewtwo page shows a single Attacker/Ranged pill for both licenses. Mewtwo X is All-Rounder/Melee on every other source.
- unite.pokemon.com es-mx Latias page has Dhelmise's title and pills (copy error). The es-es Latias page is fine.
- The Game8 "Mewtwo Y Release Date" page carries Mewtwo X's role, range, damage type and stat chart (copy error).
- Serebii lists Toxtricity's style as "Ranger" (typo for Ranged) and Latias's difficulty as "Beginner" (normalised to Novice).

## 7. Fields that could not be fully verified

- **nameEs** is null for 22 licenses: Mewtwo X, Mewtwo Y, Mega Gyarados, Mega Charizard Y and the 18 Pokémon from 2026. There is no official Spanish UNITE page for them, because the TPCi site stopped updating around Nov 2025.
- **stats** for the 20 licenses without a unite.pokemon.com chart come from community sources only (PokéWiki + Serebii and/or Game8), and none is official. The weakest are listed in §5.
- **difficulty**: 23 cross-source conflicts. 12 are 2-vs-2 ties broken toward the official site, whose labels date from each Pokémon's release and may no longer match the in-game label.
- **range**: the official site is outvoted for Wigglytuff (official Ranged → Melee) and Dragonite (official Melee → Ranged).
- **recommendedLanes** come from a community guide (Game8), not an official source. They are opinion and change with the meta.
- **releaseDateGlobal** is the international date. Releases happen around 07:00 UTC, so US time zones see the previous calendar day. Sylveon is 2021-10-06 (Bulbapedia) vs 2021-10-05 (Game8).
- In-game data (the current in-client chart, difficulty and so on) could not be inspected directly.

## 8. Most recent additions (2025–2026)

Dates are international release dates (UTC). For 2026 they come from Bulbapedia and Game8, which agree. Mega Lucario and Mega Charizard X are additionally confirmed by official news. The ten most recent are rows 1–10.

| # | Date (UTC) | Pokémon | Role | Notes |
|---|---|---|---|---|
| 1 | 2026-10-13 | Jolteon | Speedster |  |
| 2 | 2026-10-13 | Flareon | All-Rounder |  |
| 3 | 2026-09-24 | Toxtricity | Attacker |  |
| 4 | 2026-09-04 | Morpeko | Speedster |  |
| 5 | 2026-08-21 | Solgaleo | All-Rounder |  |
| 6 | 2026-08-07 | Reshiram | Attacker |  |
| 7 | 2026-07-17 | Palkia | All-Rounder |  |
| 8 | 2026-07-03 | Yveltal | Attacker |  |
| 9 | 2026-06-19 | Quaquaval | All-Rounder |  |
| 10 | 2026-06-04 | Skeledirge | Attacker |  |
| 11 | 2026-05-22 | Meganium | Supporter |  |
| 12 | 2026-05-08 | Feraligatr | All-Rounder |  |
| 13 | 2026-04-24 | Typhlosion | Attacker |  |
| 14 | 2026-04-10 | Articuno | Defender |  |
| 15 | 2026-03-13 | Moltres | All-Rounder |  |
| 16 | 2026-02-27 | Zapdos | Attacker |  |
| 17 | 2026-01-30 | Sirfetch'd | All-Rounder |  |
| 18 | 2026-01-09 | Meowth | Speedster |  |
| 19 | 2025-12-19 | Mega Charizard Y | All-Rounder | Mega Evolution license |
| 20 | 2025-12-05 | Mega Gyarados | All-Rounder | Mega Evolution license |
| 21 | 2025-11-20 | Vaporeon | Defender |  |
| 22 | 2025-11-14 | Dhelmise | All-Rounder |  |
| 23 | 2025-10-24 | Mega Charizard X | All-Rounder | Mega Evolution license |
| 24 | 2025-09-28 | Mega Lucario | All-Rounder | Mega Evolution license |
| 25 | 2025-09-19 | Empoleon | All-Rounder |  |
| 26 | 2025-09-04 | Pawmot | All-Rounder |  |
| 27 | 2025-08-08 | Latias | Supporter |  |
| 28 | 2025-07-18 | Latios | Attacker |  |
| 29 | 2025-06-12 | Alcremie | Supporter |  |
| 30 | 2025-04-17 | Alolan Raichu | Attacker |  |
| 31 | 2025-03-01 | Suicune | All-Rounder |  |
| 32 | 2025-01-23 | Galarian Rapidash | Speedster |  |

- The 18 Pokémon from 2026 (Meowth → Flareon) were never added to unite.pokemon.com.
- Per press reports (VGC, Nintendo Life), Morpeko, Toxtricity, Jolteon and Flareon were announced at the Pokémon UNITE finals of the 2026 World Championships.
- No Pokémon were added after 2026-10-13. The end of service was announced on 2026-10-26.

## 9. Terms of use, fan content and press kits (summary, not legal advice)

1. **pokemon.com Terms of Use** (TPCi; linked from the unite.pokemon.com footer; last updated 2023-06-15): https://www.pokemon.com/us/terms-of-use/
   - Section 3: all content, "including articles, artwork, screen shots, graphics, logos", is TPCi property. On requests to use it: "our policy is to decline use of our trademarks and copyrights."
   - Section 5 permits only "personal, noncommercial home use". It forbids:
     - modifying content or creating derivative works,
     - downloading "quantities of content to a database for any reason",
     - any use suggesting association or causing confusion,
     - commercial use, including ads or sponsorships.
   - **There is no fan-content or fan-site license.**
   - Note: bulk-copying official artwork or data into your app is exactly what clause 5(v) prohibits. This research downloaded pages only to read them.
2. **"Guidelines in Regards to the Use of Video and Images from Pokémon UNITE"** (The Pokémon Company, pokemonunite.jp; established 2021-07-21): https://www.pokemonunite.jp/en/guideline/ (Japanese: https://www.pokemonunite.jp/ja/guideline/)
   - **Allowed:** non-profit posting of gameplay screenshots and videos on social and video-sharing sites.
   - **Explicitly prohibited:** "Extraction and distribution of Pokémon UNITE contents (illustrations, music, etc.) or production of derivitive work (games, applictions. etc.) other than recorded videos and images" (the official text's own spelling).
   - Also prohibited: implying official sponsorship.
   - A fan web app that ships UNITE artwork or icons falls outside what this permits.
   - The end-of-service notice says that after 2027-03-23 the "Pokémon UNITE Game Content Guidelines for Online Platforms" will no longer be published or maintained, and TPC will stop providing support on the use of UNITE video and images. That is no grant of permission.
3. **TPCi press site — Media Usage Guidelines**: https://pokemon.gamespress.com/Media-Usage-Guidelines
   - Assets are licensed "solely for informational or editorial purposes" (news and blogs), non-commercial and revocable.
   - Brand material may not be used "in the name of your business, product, service, app, domain name…", nor in a way implying endorsement.
   - Downloading needs a press-site login. This is a press kit for journalists, **not a fan-app license**.
4. **Practical implication for the randomizer.** These are observations, not legal advice:
   - No official license covers reusing UNITE artwork, icons or logos in a fan app.
   - Lowest-risk approach: text-only data (names, roles and the like are facts), your own original icons or placeholders, no TPC or UNITE logos, a clear "unofficial fan project, not affiliated with The Pokémon Company / Nintendo / Tencent" disclaimer, no monetisation, and links to the official pages instead of re-hosting images.
   - Pokémon names are trademarks; nominative/descriptive use in a non-commercial fan tool is common, but that is a judgment call.
