# Pokémon UNITE competitive data: research notes

- Accessed: 2026-11-26 (all sources below)
- Reference period requested: October 2026, kept as a historical snapshot
- Data file: `competitive.json`, in the same folder as this file

## Bottom line: what the numbers cover

**No dataset covers October 2026 exactly.** The closest data available:

| Dataset | Period actually covered | Sample | Game version at the time | In Oct 2026? |
|---|---|---|---|---|
| UniteAPI ranked meta | 2026-11-02 to 2026-11-09 (weekly snapshot) | 83,055 games | Vortex of Astral Thunder (live 2026-10-13 to 2026-11-12) | No. One week after October, but on the same patch that was live from Oct 13 to Oct 31. |
| Worlds 2026 (Liquipedia) | 2026-08-28 to 2026-08-30 | 84 games | Aeos Summer Rush (inferred) | No (late August) |
| Asian Games 2026 (Liquipedia) | 2026-09-25 to 2026-09-27 | **only 4 games recorded** | Drive to Victory (inferred) | No (late September). Partial data. |
| UCS 2026 Final Stretch (Liquipedia) | 2026-06-12 to 2026-06-14 | 38 games | not determined | No (fallback) |
| UCS 2026 Thailand (Liquipedia) | 2026-05-02 to 2026-05-03 | 34 games (bans incomplete) | not determined | No (fallback) |
| UCS 2026 Europe League (Liquipedia) | 2026-01-17 to 2026-04-26 | 89 games | not determined | No (fallback) |

Patches live during October 2026: **Drive to Victory** (Oct 1 to Oct 13) and **Vortex of Astral Thunder** (Oct 13 to Oct 31).

## Sources

### 1. UNITE API: Pokémon Meta Statistics
- URL: https://uniteapi.dev/en/meta (also https://uniteapi.dev/meta)
- Accessed: 2026-11-26
- Period: "Data from Nov 2, 2026 to Nov 9, 2026 (83,055 games analyzed)", as shown on the page. The site gives no way to pick another period.
- Methodology: UniteAPI is an unofficial, fan-run aggregator. The site describes a "weekly meta analysis" whose values "refresh every week when the next snapshot is generated". It does not say which ranks, regions or queues it includes.
  - Pick rates sum to 999.7%. That fits pick rate = % of analyzed games in which the Pokémon was picked (10 picks per game).
  - Ban rates sum to 272.2%, about 2.7 bans per game. How bans are counted (draft games only?) is not documented.
- How it was captured: the table is rendered on the client side, so a plain HTTP fetch returns no rows. I opened the public page in a browser and read the rendered table: 102 rows, role filter "All".
  - The page also shows week-over-week deltas. These were not saved in the JSON.
  - I did not call the site's undocumented backend API.
- Limitations:
  - Not October.
  - Rank tier is not stated, so `rankTier` is set to "not stated". The assumption that this is Master rank is **unverified**.
  - The snapshot was about 17 days old when accessed, so the weekly refresh may have stopped.
  - Jolteon and Flareon were released on 2026-10-13, so their numbers come from right after their launch.
- October snapshot attempt (Wayback Machine):
  - The CDX query `url=uniteapi.dev/meta&from=202609&to=202611` returned **no captures**.
  - The latest captures of /meta are from 2026-04-15. Several 2024–2026 captures are 403 error pages.
  - A broader CDX query hit "Internet Archive: Temporarily Offline".
  - The April 2026 capture does not include table rows either, because the table loads on the client side.
- Reliability: **Medium.** Large sample, but undocumented methodology and an unofficial source.

### 2. Liquipedia Pokémon wiki: tournament hero statistics
- Base: https://liquipedia.net/pokemon/
- Access method:
  - The HTML site served a "Verify you are human" (403) page to automated clients and the browser. I did not bypass it.
  - All data came through Liquipedia's public MediaWiki API (`https://liquipedia.net/pokemon/api.php`):
    - `action=parse` of the existing Statistics pages;
    - for events without a Statistics subpage, `action=parse` of the same `{{HeroStats|tournament=...}}` template those pages use;
    - `action=query` for wikitext and infobox dates.
  - Requests used a descriptive User-Agent and respected the rate limits.
- Methodology: HeroStats aggregates Liquipedia's recorded match data (LPDB) into per-Pokémon tables:
  - picks with W/L and %T;
  - Orange/Purple side splits;
  - bans and %T;
  - picks plus bans.

  "N games played" comes from the table footer. Pokémon with zero picks and zero bans are **not listed**. `meta.derived.rosterPokemonWithZeroPicksAndBans` lists them by comparing against the 102-Pokémon UniteAPI roster.
- Name aliases on Liquipedia:
  - "Mewtwo X" = Mega Mewtwo X
  - "Mewtwo Y" = Mega Mewtwo Y
  - "Vapereon" (sic) = Vaporeon

  The names in `rows` are kept exactly as Liquipedia shows them.
- Reliability: **High** for Worlds 2026, Final Stretch and Europe (complete pick counts that check out: picks = 10 × games). **Low** for the Asian Games (4 games only) and for Thailand's bans (18 bans across 34 games).

Tournaments:

| Event | URL | Tier | Dates | Games | Picks / bans recorded | Notes |
|---|---|---|---|---|---|---|
| Pokémon UNITE World Championship 2026 | https://liquipedia.net/pokemon/Pokemon_UNITE_World_Championship/2026/Statistics | 1 (international) | 2026-08-28 to 2026-08-30 | 84 | 840 / 498 (5.93 bans per game) | Group Stage plus Playoffs. Winner ZETA DIVISION, runner-up KOMAÏ. San Francisco. |
| 2026 Asian Games (UNITE medal event) | https://liquipedia.net/pokemon/Asian_Games/2026 | 2 (international, Asia) | 2026-09-25 to 2026-09-27 | 4 | 40 / 24 | **Partial data.** No Statistics subpage exists, so the table was generated with HeroStats. Mew, Snorlax, Zacian and Hoopa were banned in all 4 recorded games. |
| UCS 2026 Final Stretch | https://liquipedia.net/pokemon/Pokemon_UNITE_Championship_Series/2026/Final_Stretch | 1 (international championship) | 2026-06-12 to 2026-06-14 | 38 | 380 / 228 | Fallback, outside the window. New Orleans. |
| UCS 2026 Thailand | https://liquipedia.net/pokemon/Pokemon_UNITE_Championship_Series/2026/Thailand/Statistics | 2 (regional) | 2026-05-02 to 2026-05-03 | 34 | 340 / 18 | Fallback. Bans incomplete. |
| UCS 2026 Europe League | https://liquipedia.net/pokemon/Pokemon_UNITE_Championship_Series/2026/Europe/Statistics | 2 (regional) | 2026-01-17 to 2026-04-26 | 89 | 890 / 491 | Fallback. Online league. |

What I could not get:
- **No regional or major event held in August–October 2026 has pick/ban data on Liquipedia.** I searched Liquipedia for events whose start or end date falls in 2026-08, 2026-09 or 2026-10. The only UNITE events found were Worlds 2026, the Asian Games 2026 and the Unity Clash European League 2026 (tier 3, 2026-07-04 to 2026-09-05). HeroStats for the European League returns **0 games**, so it has no hero data.
- Later regionals had no hero data either:
  - Japan Championship 2026-06-06: 0 games
  - Malaysia & Singapore 2026-06-06/07: 0 games
- **This is why older 2026 regionals are included as clearly labelled fallbacks** (`meta.inReferencePeriod: false`).
- The Aeos Crown 2027 regional qualifiers start 2026-12-05, after the reference period.

### 3. Game versions and patch notes
Official patch notes are posted on the official Pokémon Community forums (community.pokemon.com). unite.pokemon.com/en-us/news lists **no patch notes after 2022**. Its only items from August–November 2026 are the end-of-service notice and a special event notice, both dated 2026-10-26.

| Patch | Date (UTC) | Version no. | Official notes | Live in Oct 2026? |
|---|---|---|---|---|
| Aeos Summer Rush | 2026-08-06 07:00 | not stated | https://community.pokemon.com/en-us/discussion/25338/aeos-summer-rush-patch-notes (URL via Dittobase) | No. Live during Worlds 2026. |
| Drive to Victory | 2026-09-03 04:00 | Ver. 1.24.1.1 per Perfectly Nintendo only; the official post states no number | https://community.pokemon.com/en-us/discussion/25774/drive-to-victory-patch-notes (opened, verified) | **Yes, Oct 1 to Oct 13** |
| Vortex of Astral Thunder (official spelling "Vortext") | 2026-10-13 07:00 | not stated ("???" on Perfectly Nintendo) | https://community.pokemon.com/en-us/discussion/26460/vortext-of-astral-thunder-patch-notes (opened, verified) | **Yes, Oct 13 to Oct 31** |
| Echoes of Aeos | 2026-11-12 04:00 | Ver. 1.25.1.1 per Perfectly Nintendo | https://community.pokemon.com/en-us/discussion/26869/echoes-of-aeos-patch-notes (URL via Dittobase) | No (context only) |

What changed in Vortex of Astral Thunder (from the official notes):
- New Pokémon: Jolteon and Flareon.
- Buffs: Solgaleo, Slowbro, Ho-Oh, Inteleon, Miraidon.
- Nerfs: Morpeko, Cinderace, Dragapult, Latios, Latias.

Secondary sources and reliability:
- Dittobase (https://www.dittobase.com/unite/patch-notes/): summaries plus the official URLs. **Medium-high.**
- Perfectly Nintendo version history (https://www.perfectly-nintendo.com/pokemon-unite-switch-mobile-software-updates/): Switch version numbers. **Medium**: third-party, and has "???" placeholders for some patches.
- Official community.pokemon.com posts: **High.**

Context (official, unite.pokemon.com/en-us/news/unite-end-of-service/, posted 2026-10-26):
- Service ends **2027-03-23 00:00 UTC**.
- Aeos gem sales were suspended on 2026-10-27.
- A library feature arrived with the 2026-11-12 update.
- Aeos Crown 2027 Tokyo qualifiers start 2026-12-05.

### 4. Custom match and draft rules

| Question | Answer | Source | Reliability |
|---|---|---|---|
| Same Pokémon on both teams with standard (non-draft) rules? | **Yes.** Opposing teams can have the same Pokémon. The same Pokémon cannot be used twice on one team. | Game8, "Can Players Use the Same Pokémon?" https://game8.co/games/Pokemon-UNITE/archives/341896 | Medium. The page describes normal matches. That custom lobbies with regular rules behave the same way is an inference, but it agrees with Game8's draft guide ("Unlike in normal matches…"). |
| In Draft Pick, can a Pokémon picked by one team be picked by the other? | **No** ("No Duplicate Picks"). Banned Pokémon are unavailable to both teams. | Game8 Draft Pick Guide https://game8.co/games/Pokemon-UNITE/archives/398618; Bulbapedia Unite Battle https://bulbapedia.bulbagarden.net/wiki/Unite_Battle ("All Pokémon can only be picked once, meaning that both teams may not have the same Pokémon") | High |
| Where is Draft Pick available? | Custom Battle and Tournament Mode, as well as ranked Master draft | Game8 Draft Pick Guide; Bulbapedia | High |
| Pick order | 1-2-2-2-2-1 alternating; players can request to swap pick positions | Bulbapedia; Game8 | High |
| Bans | Ranked: 2 per team from Season 18; 3 per team by team vote from Season 30. Tournaments in 2026 average about 6 bans per game on Liquipedia (Worlds 5.93, Final Stretch 6.0). | Bulbapedia; Liquipedia data | High for ranked; the tournament figure is inferred from data |
| Tournament Mode | Custom Battle plus optional Custom Rules: all held items and licenses at max, server choice. Theia Sky Ruins only, with regular or draft rules. All-Star Draft Pick (since v1.22.2.10) blocks Pokémon used in earlier games of a set ("fearless") and allows a manually adjusted ban list. | Bulbapedia | High |
| Example of tournament rules | The 2026 Japan Championship used "full fearless draft" for all matches | Liquipedia https://liquipedia.net/pokemon/Pokemon_Championships/National/Japan/2026/UNITE | High |
| Custom Battle features | Any stage from Casual, Ranked or Quick; friends or CPUs; teams of any size; team swaps; up to 5 spectating admins; does not count toward win rate or missions | Bulbapedia | High |

Access notes:
- Bulbapedia and Game8 returned 403 to WebFetch.
- Bulbapedia was read through its `action=raw` wikitext endpoint.
- Game8 was read in a normal browser page view.

## Top 10 most-picked

- UniteAPI (Nov 2–9, 2026, pick %):
  - Toxtricity 36.4
  - Decidueye 32.2
  - Jolteon 26.8
  - Espeon 26.5
  - Pikachu 25.5
  - Greninja 25.0
  - Blastoise 22.9
  - Cinderace 21.6
  - Slowbro 21.3
  - Snorlax 20.5
- Worlds 2026 (picks out of 84 games):
  - Blastoise 48
  - Mew 44
  - Psyduck 44
  - Snorlax 42
  - Zacian 38
  - Sirfetch'd 36
  - Espeon 32
  - Eldegoss 31
  - Urshifu 29
  - Quaquaval 22
- Final Stretch 2026 (out of 38 games):
  - Psyduck 22
  - Espeon 19
  - Mew 18
  - Snorlax 17
  - Mega Lucario 15
  - Hoopa 13
  - Moltres 13
  - Feraligatr 12
  - Garchomp 12
  - Mamoswine 12
- Thailand 2026 (out of 34 games):
  - Blastoise 18
  - Vaporeon 16
  - Sirfetch'd 14
  - Mew 13
  - Snorlax 13
  - Zapdos 13
  - Psyduck 12
  - Crustle 11
  - Machamp 11
  - Zacian 11
- Europe League 2026 (out of 89 games):
  - Hoopa 41
  - Mew 39
  - Crustle 37
  - Umbreon 37
  - Blastoise 36
  - Psyduck 35
  - Snorlax 35
  - Mega Lucario 28
  - Talonflame 28
  - Blaziken 26
- Asian Games 2026: 40 different Pokémon picked once each in 4 games. No meaningful ranking.

## Using the data in the app
- "Meta" and "Anti-Meta": UniteAPI pickRate / banRate (Nov 2–9 snapshot, same patch as the second half of October). Label it as "Nov 2–9, 2026", not October.
- "Tournament Picks": Worlds 2026 (84 games) is the strongest dataset. Weight the others lower or label them by date.
- "Forgotten Legends": use `meta.derived.rosterPokemonWithZeroPicksAndBans` plus the lowest-pick rows of Worlds 2026. Watch for Pokémon not yet released at event time:
  - Jolteon and Flareon: released 2026-10-13.
  - Morpeko: "coming soon" as of 2026-09-03.
  - Toxtricity and others: release dates not verified.
