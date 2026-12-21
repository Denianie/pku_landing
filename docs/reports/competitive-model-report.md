# Competitive model report

Generated 2026-12-21 by `npm run build:model`. Do not edit by hand.

Pro data: 2975 games from 86 tournaments, 2022-01-23 → 2026-09-27 (Liquipedia). Per year: 2022: 208, 2023: 471, 2024: 963, 2025: 733, 2026: 600. No 2021 games have picks recorded on Liquipedia.

## Pro team compositions (functional roles J-T-S-C-B)

| Jungle | Tank | Support | Carry | Bruiser | Share of pro teams |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 1 | 91.0 % |
| 1 | 1 | 1 | 0 | 2 | 7.8 % |
| 1 | 2 | 1 | 1 | 0 | 0.6 % |
| 1 | 1 | 1 | 2 | 0 | 0.5 % |

Raw fit of real pro teams (likelihood ÷ best): p10 0.01698, p25 0.05122, median 0.1737. The app reports coherence as the percentile of a lineup's fit among these teams.

## Validation

_Skipped (--no-validate)._

## Every Pokémon: official role vs functional role

Membership in % (J jungle · T tank · S support · C carry/mage · B bruiser). "Pro games" is the time-decayed number of pro team-games (half-life 365 days). Pseudo = the official role promises a different job.

| Pokémon | Official role | Plays as | Pseudo | J | T | S | C | B | Pro games | Spike Lv | Dash options |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Azumarill | Equilibrado | Jungla | **pseudo-equilibrado** | 58 | 2 | 1 | 0 | 39 | 6.5 | 4 | 0 |
| Ceruledge | Equilibrado | Jungla | **pseudo-equilibrado** | 72 | 1 | 0 | 0 | 28 | 137.2 | 5 | 2 |
| Dhelmise | Equilibrado | Tanque | **pseudo-equilibrado** | 8 | 44 | 6 | 0 | 42 | 33.1 | 5 | 1 |
| Dragapult | Atacante | Jungla | **pseudo-atacante** | 68 | 1 | 1 | 31 | 0 | 5.6 | 5 | 1 |
| Dragonite | Equilibrado | Jungla | **pseudo-equilibrado** | 57 | 2 | 0 | 17 | 24 | 44.8 | 5 | 1 |
| Glaceon | Atacante | Jungla | **pseudo-atacante** | 51 | 1 | 0 | 49 | 0 | 83.7 | 4 | 1 |
| Greedent | Defensivo | Luchador | **pseudo-defensivo** | 12 | 28 | 4 | 0 | 56 | 22.6 | 5 | 0 |
| Greninja | Atacante | Jungla | **pseudo-atacante** | 59 | 1 | 0 | 40 | 0 | 59.3 | 5 | 1 |
| Mega Charizard X | Equilibrado | Jungla | **pseudo-equilibrado** | 54 | 2 | 0 | 0 | 44 | 47.9 | 5 | 0 |
| Mega Charizard Y | Equilibrado | Jungla | **pseudo-equilibrado** | 60 | 3 | 0 | 0 | 37 | 39.8 | 5 | 0 |
| Mimikyu | Equilibrado | Jungla | **pseudo-equilibrado** | 61 | 1 | 0 | 0 | 39 | 203.9 | 5 | 1 |
| Mr. Mime | Apoyo | Tanque | **pseudo-apoyo** | 1 | 50 | 43 | 0 | 7 | 63.8 | 4 | 0 |
| Pawmot | Equilibrado | Jungla | **pseudo-equilibrado** | 77 | 1 | 1 | 0 | 22 | 42.2 | 5 | 2 |
| Reshiram | Atacante | Jungla | **pseudo-atacante** | 65 | 1 | 1 | 33 | 0 | 0 | 5 | 1 |
| Scizor | Equilibrado | Jungla | **pseudo-equilibrado** | 82 | 0 | 0 | 0 | 17 | 97.7 | 5 | 1 |
| Solgaleo | Equilibrado | Jungla | **pseudo-equilibrado** | 61 | 3 | 1 | 0 | 35 | 0 | 7 | 1 |
| Suicune | Equilibrado | Apoyo | **pseudo-equilibrado** | 1 | 37 | 40 | 11 | 11 | 106.7 | 5 | 0 |
| Urshifu | Equilibrado | Jungla | **pseudo-equilibrado** | 75 | 0 | 0 | 0 | 24 | 208.6 | 5 | 1 |
| Vaporeon | Defensivo | Apoyo | **pseudo-defensivo** | 1 | 30 | 68 | 1 | 0 | 100.8 | 4 | 0 |
| Wigglytuff | Apoyo | Tanque | **pseudo-apoyo** | 10 | 48 | 39 | 0 | 3 | 18.4 | 4 | 0 |
| Absol | Ágil | Jungla |  | 80 | 1 | 0 | 0 | 18 | 50.6 | 5 | 2 |
| Aegislash | Equilibrado | Luchador |  | 34 | 1 | 2 | 0 | 64 | 63.6 | 5 | 1 |
| Alcremie | Apoyo | Apoyo |  | 1 | 2 | 95 | 2 | 0 | 66.2 | 4 | 0 |
| Alolan Ninetales | Atacante | Tirador/Mago |  | 6 | 1 | 2 | 91 | 0 | 38.4 | 4 | 0 |
| Alolan Raichu | Atacante | Tirador/Mago |  | 21 | 1 | 0 | 78 | 0 | 70.6 | 5 | 0 |
| Armarouge | Atacante | Tirador/Mago |  | 27 | 2 | 1 | 71 | 0 | 52.5 | 5 | 1 |
| Articuno | Defensivo | Tanque |  | 2 | 88 | 6 | 4 | 0 | 5.1 | 5 | 0 |
| Blastoise | Defensivo | Tanque |  | 24 | 66 | 2 | 8 | 0 | 307.4 | 5 | 1 |
| Blaziken | Equilibrado | Luchador |  | 49 | 0 | 0 | 0 | 51 | 259.3 | 5 | 1 |
| Blissey | Apoyo | Apoyo |  | 1 | 4 | 95 | 0 | 0 | 308.3 | 4 | 0 |
| Buzzwole | Equilibrado | Luchador |  | 1 | 1 | 0 | 0 | 98 | 181.6 | 5 | 0 |
| Chandelure | Atacante | Tirador/Mago |  | 15 | 1 | 2 | 82 | 0 | 19 | 5 | 0 |
| Charizard | Equilibrado | Luchador |  | 33 | 2 | 5 | 0 | 60 | 53.5 | 5 | 0 |
| Cinderace | Atacante | Tirador/Mago |  | 48 | 2 | 0 | 50 | 0 | 38.4 | 7 | 1 |
| Clefable | Apoyo | Apoyo |  | 0 | 2 | 96 | 0 | 2 | 147.4 | 4 | 0 |
| Comfey | Apoyo | Apoyo |  | 0 | 3 | 96 | 1 | 0 | 70.3 | 4 | 0 |
| Cramorant | Atacante | Tirador/Mago |  | 10 | 1 | 0 | 89 | 0 | 49.4 | 4 | 1 |
| Crustle | Defensivo | Tanque |  | 1 | 91 | 5 | 0 | 4 | 206.7 | 4 | 0 |
| Darkrai | Ágil | Jungla |  | 58 | 0 | 4 | 0 | 37 | 82.1 | 5 | 1 |
| Decidueye | Atacante | Tirador/Mago |  | 40 | 2 | 3 | 56 | 0 | 29.9 | 7 | 0 |
| Delphox | Atacante | Tirador/Mago |  | 24 | 1 | 0 | 74 | 0 | 31.6 | 6 | 1 |
| Dodrio | Ágil | Jungla |  | 56 | 1 | 0 | 0 | 43 | 116 | 5 | 1 |
| Duraludon | Atacante | Tirador/Mago |  | 37 | 3 | 2 | 58 | 0 | 6.3 | 5 | 0 |
| Eldegoss | Apoyo | Apoyo |  | 0 | 0 | 99 | 0 | 0 | 361.3 | 4 | 0 |
| Empoleon | Equilibrado | Luchador |  | 29 | 2 | 1 | 0 | 68 | 20.5 | 5 | 2 |
| Espeon | Atacante | Tirador/Mago |  | 5 | 0 | 1 | 94 | 0 | 165.4 | 4 | 0 |
| Falinks | Equilibrado | Luchador |  | 26 | 6 | 2 | 0 | 67 | 3.6 | 4 | 3 |
| Feraligatr | Equilibrado | Luchador |  | 30 | 13 | 1 | 0 | 56 | 22.9 | 5 | 1 |
| Flareon | Equilibrado | Luchador |  | 28 | 5 | 2 | 0 | 65 | 0 | 4 | 1 |
| Galarian Rapidash | Ágil | Jungla |  | 40 | 3 | 9 | 36 | 11 | 45.3 | 5 | 0 |
| Garchomp | Equilibrado | Luchador |  | 14 | 0 | 0 | 0 | 86 | 129.4 | 5 | 2 |
| Gardevoir | Atacante | Tirador/Mago |  | 43 | 1 | 1 | 55 | 0 | 31.3 | 5 | 0 |
| Gengar | Ágil | Jungla |  | 79 | 1 | 0 | 0 | 20 | 20 | 5 | 2 |
| Goodra | Defensivo | Tanque |  | 13 | 64 | 4 | 0 | 20 | 5.6 | 5 | 0 |
| Gyarados | Equilibrado | Luchador |  | 1 | 1 | 0 | 0 | 98 | 74.5 | 7 | 2 |
| Ho-Oh | Defensivo | Tanque |  | 3 | 67 | 23 | 8 | 0 | 46.2 | 5 | 2 |
| Hoopa | Apoyo | Apoyo |  | 0 | 1 | 98 | 1 | 0 | 310 | 4 | 1 |
| Inteleon | Atacante | Tirador/Mago |  | 7 | 0 | 0 | 93 | 0 | 184.6 | 5 | 2 |
| Jolteon | Ágil | Jungla |  | 69 | 2 | 1 | 0 | 28 | 0 | 4 | 1 |
| Lapras | Defensivo | Tanque |  | 14 | 72 | 7 | 8 | 0 | 62.3 | 5 | 0 |
| Latias | Apoyo | Apoyo |  | 16 | 7 | 63 | 14 | 0 | 39.4 | 4 | 0 |
| Latios | Atacante | Tirador/Mago |  | 19 | 1 | 1 | 80 | 0 | 31.9 | 5 | 1 |
| Leafeon | Ágil | Jungla |  | 69 | 1 | 0 | 0 | 30 | 195.8 | 4 | 2 |
| Lucario | Equilibrado | Luchador |  | 2 | 3 | 1 | 0 | 94 | 100.5 | 5 | 2 |
| Machamp | Equilibrado | Luchador |  | 15 | 5 | 0 | 0 | 79 | 130.5 | 5 | 0 |
| Mamoswine | Defensivo | Tanque |  | 2 | 92 | 3 | 0 | 4 | 182.2 | 5 | 2 |
| Mega Gyarados | Equilibrado | Luchador |  | 4 | 2 | 1 | 0 | 94 | 62.2 | 7 | 1 |
| Mega Lucario | Equilibrado | Luchador |  | 7 | 1 | 0 | 0 | 92 | 112.7 | 5 | 0 |
| Meganium | Apoyo | Apoyo |  | 2 | 8 | 87 | 0 | 3 | 7.3 | 5 | 0 |
| Meowscarada | Ágil | Jungla |  | 53 | 3 | 2 | 0 | 42 | 12.2 | 6 | 1 |
| Meowth | Ágil | Jungla |  | 60 | 1 | 2 | 0 | 37 | 13.3 | 5 | 1 |
| Metagross | Equilibrado | Luchador |  | 39 | 5 | 0 | 0 | 56 | 61.9 | 5 | 1 |
| Mew | Atacante | Tirador/Mago |  | 0 | 1 | 8 | 91 | 0 | 307.5 | 1 | 1 |
| Mewtwo X | Equilibrado | Luchador |  | 22 | 18 | 7 | 0 | 53 | 31.2 | 5 | 1 |
| Mewtwo Y | Atacante | Tirador/Mago |  | 3 | 0 | 1 | 96 | 0 | 198.9 | 5 | 1 |
| Miraidon | Atacante | Tirador/Mago |  | 3 | 0 | 0 | 97 | 0 | 261.8 | 5 | 1 |
| Moltres | Equilibrado | Luchador |  | 29 | 5 | 1 | 0 | 65 | 25.6 | 5 | 1 |
| Morpeko | Ágil | Jungla |  | 69 | 2 | 1 | 0 | 28 | 0 | 5 | 1 |
| Palkia | Equilibrado | Luchador |  | 18 | 9 | 18 | 0 | 55 | 7.2 | 5 | 1 |
| Pikachu | Atacante | Tirador/Mago |  | 10 | 1 | 4 | 86 | 0 | 64.1 | 4 | 0 |
| Psyduck | Apoyo | Apoyo |  | 0 | 27 | 71 | 2 | 0 | 235.6 | 4 | 0 |
| Quaquaval | Equilibrado | Luchador |  | 16 | 2 | 1 | 0 | 81 | 18.5 | 5 | 1 |
| Sableye | Apoyo | Apoyo |  | 3 | 7 | 87 | 0 | 3 | 20.8 | 4 | 0 |
| Sirfetch'd | Equilibrado | Luchador |  | 20 | 7 | 3 | 0 | 70 | 66.4 | 5 | 0 |
| Skeledirge | Atacante | Tirador/Mago |  | 23 | 2 | 2 | 74 | 0 | 4 | 5 | 0 |
| Slowbro | Defensivo | Tanque |  | 1 | 93 | 5 | 2 | 0 | 169.9 | 4 | 0 |
| Snorlax | Defensivo | Tanque |  | 0 | 97 | 1 | 0 | 2 | 347.3 | 5 | 1 |
| Sylveon | Atacante | Tirador/Mago |  | 24 | 1 | 3 | 72 | 0 | 48.1 | 4 | 1 |
| Talonflame | Ágil | Jungla |  | 83 | 0 | 2 | 0 | 15 | 100.6 | 5 | 4 |
| Tinkaton | Equilibrado | Luchador |  | 20 | 4 | 1 | 0 | 75 | 3.7 | 5 | 1 |
| Toxtricity | Atacante | Tirador/Mago |  | 32 | 3 | 2 | 63 | 0 | 0 | 5 | 0 |
| Trevenant | Defensivo | Tanque |  | 1 | 83 | 4 | 0 | 11 | 161.3 | 5 | 1 |
| Tsareena | Equilibrado | Luchador |  | 22 | 8 | 0 | 0 | 70 | 106.8 | 5 | 3 |
| Typhlosion | Atacante | Tirador/Mago |  | 47 | 2 | 1 | 50 | 0 | 12.4 | 5 | 1 |
| Tyranitar | Equilibrado | Luchador |  | 34 | 12 | 4 | 0 | 50 | 19.9 | 5 | 0 |
| Umbreon | Defensivo | Tanque |  | 0 | 67 | 28 | 0 | 6 | 364.2 | 4 | 1 |
| Venusaur | Atacante | Tirador/Mago |  | 40 | 2 | 0 | 57 | 0 | 73.4 | 5 | 0 |
| Yveltal | Atacante | Tirador/Mago |  | 10 | 8 | 8 | 74 | 0 | 16.1 | 5 | 0 |
| Zacian | Equilibrado | Luchador |  | 17 | 0 | 0 | 0 | 83 | 241.9 | 5 | 3 |
| Zapdos | Atacante | Tirador/Mago |  | 4 | 1 | 9 | 86 | 0 | 30 | 5 | 0 |
| Zeraora | Ágil | Jungla |  | 68 | 1 | 0 | 0 | 31 | 31.6 | 5 | 2 |
| Zoroark | Ágil | Jungla |  | 70 | 0 | 0 | 0 | 30 | 82.6 | 5 | 4 |
