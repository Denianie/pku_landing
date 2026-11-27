# Cómo juega cada Pokémon (investigación)

Generado el 2026-11-27 por `npm run build:model` a partir de tres fuentes; no editar a mano.

- **Juega de** y los porcentajes J/T/S/C/B (jungla, tanque, apoyo, tirador/mago, luchador): aprendidos de las partidas profesionales registradas en Liquipedia (ver `docs/reports/competitive-model-report.md`). Es cómo lo usan los equipos de verdad, no lo que dice su etiqueta.
- **Pico de poder** (nivel de la primera mejora de movimiento), **evoluciones** y **desplazamientos** (opciones de mejora de tipo Dash): unite-db.
- **Inicio de partida**, **dependencia del farmeo**, movilidad y estilo: paráfrasis de guías comunitarias (Game8, GameWith JP) actualizadas entre el 21 sep y el 13 oct 2026, es decir, **antes** del parche del 12 nov 2026. Son opiniones de guía, no datos oficiales.

**Pseudo-roles detectados: 20** de 102 (su rol oficial promete un trabajo distinto del que hacen en partidas profesionales). Aparecen primero.

## Azumarill — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 58 · T 2 · S 1 · C 0 · B 39; 6.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: a great initial moveset makes it a strong jungler; strong in 1v1 fights thanks to Huge Power.
- Dependencia del farmeo (guías): media — Game8: taking the jungle guarantees Lv5, so it gets its first move upgrade earlier from the extra EXP; but it is already strong with its starting moves.
- Picos (guías): Evolves Lv4 (Marill -> Azumarill). Game8 says the jungle route guarantees Lv5 for an earlier first upgrade; fast Unite recharge.
- Movilidad (guías): No reliable mobility (listed weakness) and no Unstoppable, so it is weak to crowd control; Play Rough lunges to targets, Water Pulse lets it roll away.
- Estilo (guías): Single-target duelist (Huge Power crits only when hitting one target) that picks off isolated enemies and solos objectives, avoiding big clashes.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label but Game8 rates jungle 5 stars and calls it a great jungler; it competes with other junglers for farm.
- Torneos (ponderado, semivida 180 días): 2 partidas · victoria — % · presencia 0.5 % · fuerza (percentil) 0.273
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/374847

## Ceruledge — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 72 · T 0 · S 0 · C 0 · B 28; 143.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Guide says it doesn't do much before Lv5 and should focus on leveling before getting aggressive.
- Dependencia del farmeo (guías): alta — Guide says to reach Lv5 first, farming with Lava Plume, Take Down and Flame Body, or to start in the jungle to level safely and fast.
- Picos (guías): Lv5: becomes a threat once it learns its first upgraded move.
- Movilidad (guías): High (listed strength): Weak Armor gives movement speed when hit by Attack damage; Flame Charge has two charges, moves through walls and boosts attack speed; Unite Move initiates.
- Estilo (guías): High-skill melee bruiser that stacks burn from Weak Armor, sustains with Bitter Blade or pierces shields with true-damage Phantom Force.
- ¿El rol oficial engaña? (guías) No — All-Rounder rated equally in Jungle and Bottom (5 stars each), but it is farm-hungry before Lv5, like a jungler.
- Torneos (ponderado, semivida 180 días): 57.1 partidas · victoria 50.2 % · presencia 20.2 % · fuerza (percentil) 0.6
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/457527

## Dhelmise — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Tanque** (J 8 · T 45 · S 6 · C 0 · B 42; 34.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8: its starting moves Payback and Bulldoze are notably strong early and should be used to build an early lane lead. GameWith says it is fairly strong from the start and best in top.
- Dependencia del farmeo (guías): baja — GameWith says it could jungle to reach Lv5 quickly, but its combat power is lacking there, so it should cede the jungle. Game8 rates jungle 3 stars.
- Picos (guías): Strong starting moveset. GameWith lists jumps at Lv5, Lv7 and Lv9 (Unite).
- Movilidad (guías): Low movement speed and mobility (a Game8 weakness). Engagement comes from the Anchor Shot hook (pulls a target), Whirlpool's third cast (pulls nearby enemies) and the long-range, sure-hit Unite Seaweed Snare that charges in.
- Estilo (guías): Lane catcher and bruiser: hooks a target with Anchor Shot for teammates, stacks Steelworker shields, and brings heavy CC (Power Whip, Heavy Slam, Whirlpool) to teamfights.
- ¿El rol oficial engaña? (guías) No — Frontline control bruiser as the All-Rounder label implies.
- Torneos (ponderado, semivida 180 días): 22.5 partidas · victoria 54.7 % · presencia 10.4 % · fuerza (percentil) 0.743
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/565010 · https://gamewith.jp/pokemon-unite/article/show/514060

## Dragapult — pseudo-atacante

- Rol oficial: **Atacante** · juega de: **Jungla** (J 68 · T 1 · S 1 · C 31 · B 0; 5.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 lists 'struggles in early game' as a weakness and says to play safe until Lv5.
- Dependencia del farmeo (guías): alta — Guide says to focus on reaching Lv5 quickly; clearing every first-wave jungle camp guarantees Lv5. It is framed as the team's carry, and Phantom Force stacks Attack from KOs.
- Picos (guías): Lv5 (Phantom Force or Dragon Dance), then the Unite Move; the Phantom Force moveset is called a formidable late-game carry.
- Movilidad (guías): Quick Attack dash early and Phantom Force stealth; listed weaknesses are slow movement speed and low durability.
- Estilo (guías): Ranged hyper-carry jungler built around a sustained Boosted Attack gauge; hunts squishy targets with stealth Phantom Force or kites with Dragon Dance.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label, but Game8 rates Jungle 5 stars and treats it as a farm-dependent jungle carry rather than a laning backliner.
- Torneos (ponderado, semivida 180 días): 2.1 partidas · victoria — % · presencia 0.5 % · fuerza (percentil) 0.451
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/401654

## Dragonite — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 58 · T 1 · S 0 · C 17 · B 24; 46.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 8 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 weakness: its moves upgrade late; rush Lv8. Early engagements rely on a boosted attack + Dragon Breath combo.
- Dependencia del farmeo (guías): alta — Game8: get to Lv8 as early as possible to snowball; the jungle is the safest, most efficient way to get there.
- Picos (guías): Dragonair Lv5 (two dash moves available), Dragonite Lv8 (Multiscale + primary damage move: offence and defence spike).
- Movilidad (guías): From Lv5: Extreme Speed (initiating dash with stun) and Dragon Dance (dash + attack/move speed). Unite Draco Impact covers about half the map (chase, rotate, emergency escape). Struggles vs crowd control.
- Estilo (guías): Late-spiking skirmisher that farms to Lv8, then kites with Dragon Dance + Hyper Beam or brawls with Extreme Speed + Outrage; secures bosses with Hyper Beam.
- ¿El rol oficial engaña? (guías) No — All-Rounder label is acceptable (bottom lane rated 5 stars), but it is a farm-hungry Lv8 spiker that Game8 routes through the jungle when possible.
- Torneos (ponderado, semivida 180 días): 17.8 partidas · victoria 45.9 % · presencia 5.3 % · fuerza (percentil) 0.383
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/352950 · https://www.dittobase.com/unite/patch-notes/echoes-of-aeos-patch-notes

## Glaceon — pseudo-atacante

- Rol oficial: **Atacante** · juega de: **Jungla** (J 51 · T 1 · S 0 · C 49 · B 0; 87.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide says its starting moveset lacks damage, hurting its ability to secure objectives early; it leans on Boosted Attacks for Ice Crystals.
- Dependencia del farmeo (guías): alta — Guide says to secure every wild spawn possible to evolve and reach upgrades early, and recommends the jungle for fastest EXP.
- Picos (guías): Power spike at Lv6 when it learns its Ice Crystal-generating move (Freeze-Dry or Ice Shard); listed weakness is slower damage scaling than other Eeveelutions.
- Movilidad (guías): Icy Wind option is a dash that jumps small walls and chases; otherwise a squishy backliner. Snow Cloak passive negates one crowd-control effect per cooldown.
- Estilo (guías): Ranged burst attacker that stacks Ice Crystals then fires Icicle Spear or Icy Wind; meant to stay in the back line and avoid divers.
- ¿El rol oficial engaña? (guías) No — Ranged Attacker profile fits, but the guide's lane advice is mixed: Bottom rated 5 stars while the how-to-play text recommends jungling for EXP.
- Torneos (ponderado, semivida 180 días): 28.1 partidas · victoria 47.1 % · presencia 10.9 % · fuerza (percentil) 0.256
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/382859

## Greedent — pseudo-defensivo

- Rol oficial: **Defensivo** · juega de: **Luchador** (J 11 · T 28 · S 4 · C 0 · B 57; 23.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: use Tackle and Defense Curl early to take and win engagements, steal wild Pokemon and sneak goals.
- Dependencia del farmeo (guías): baja — Inferred from Game8: a durable lane Defender built around berries and scoring; evolves Lv5 and the guide gives no farm-priority advice.
- Picos (guías): Evolves Lv5 (Skwovet -> Greedent).
- Movilidad (guías): Tackle doubles as dash in/out of goal zones (cooldown cut by stored berries); Stuff Cheeks / Covet let it roam quickly to score.
- Estilo (guías): Berry-managing tank-scorer that roams to score points, kites with Bullet Seed and stuns in circles with Covet.
- ¿El rol oficial engaña? (guías) No — Defender label fits, but Game8 stresses burst damage and scoring as much as tanking.
- Torneos (ponderado, semivida 180 días): 7 partidas · victoria 52.8 % · presencia 1.9 % · fuerza (percentil) 0.571
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/346813

## Greninja — pseudo-atacante

- Rol oficial: **Atacante** · juega de: **Jungla** (J 59 · T 1 · S 0 · C 40 · B 0; 62.1 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 weakness: takes a long time to reach its power spike; advises farming safely and avoiding early teamfights until Lv7.
- Dependencia del farmeo (guías): alta — Game8: the jungle is the safest, most efficient way to get levels; as the team's carry it should also steal enemy jungle farm.
- Picos (guías): Frogadier Lv5, Greninja Lv7; Game8: peak offence at Lv7 with Surf or Water Shuriken.
- Movilidad (guías): Double Team and Smokescreen are dashes that briefly grant Unstoppable; Smokescreen adds stealth. Game8 calls its mobility Speedster-like. Very fragile.
- Estilo (guías): Fragile ranged/melee carry that farms the jungle, then hunts 1v1s, secures/steals objectives and sets the game's tempo.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label (suggests a side-lane ranged carry) but Game8 calls its mobility Speedster-like and rates jungle 5 stars; it is a farm-hungry jungle carry.
- Torneos (ponderado, semivida 180 días): 31.1 partidas · victoria 45.8 % · presencia 9.1 % · fuerza (percentil) 0.413
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335468

## Mega Charizard X — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 55 · T 2 · S 0 · C 0 · B 44; 50.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8 lists a slow early game and says to play safe until Lv9. GameWith calls its early performance low and rates early 2/3.
- Dependencia del farmeo (guías): alta — Game8: rush Lv9, since each delay means fewer Mega Evolutions. GameWith assigns it to the jungle because it levels fastest there while avoiding early fights (Game8 rates jungle only 2 stars).
- Picos (guías): Charmeleon at Lv5, Charizard at Lv7. Lv9 Seismic Slam triggers Mega X (Defense/Sp. Def rise while Mega; Tough Claws boost counters guarantee crits). GameWith suggests using the Unite 3-4 times per match.
- Movilidad (guías): Gap-closing via Flare Blitz (throws, grants a shield) and Fire Punch (shoves). GameWith says its mobility is low and it has no Unstoppable, so it is very vulnerable to disables.
- Estilo (guías): All-in melee burner: dives with Flare Blitz and Fire Punch, sustains through Solar Power by hitting burned foes (not inside grass), and must secure the kill once committed.
- ¿El rol oficial engaña? (guías) No — Melee All-Rounder as labelled, but it behaves like a farm-dependent carry; the guides disagree on lane (Game8 bottom, GameWith jungle).
- Torneos (ponderado, semivida 180 días): 30.8 partidas · victoria 45.7 % · presencia 28.3 % · fuerza (percentil) 0.478
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/559532 · https://gamewith.jp/pokemon-unite/article/show/525266

## Mega Charizard Y — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 61 · T 3 · S 0 · C 0 · B 36; 41.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8 lists a slow early game and advises safe play until Lv9. GameWith rates early 1/3.
- Dependencia del farmeo (guías): alta — Game8: reach Lv9 quickly or lose Mega uptime. GameWith assigns it to the jungle to level fastest and avoid early fights.
- Picos (guías): Charmeleon at Lv5, Charizard at Lv7. Lv9 Seismic Slam triggers Mega Y: the Drought sun zone boosts damage, basic attacks heal on hit, and Flamethrower's speed buff and Fire Blast's area are enhanced.
- Movilidad (guías): Flamethrower gives a speed buff, and after Seismic Slam it briefly flies over obstacles. No other dash is noted. GameWith rates hindrance resistance 3/5.
- Estilo (guías): Ranged burner after Mega: fights inside Drought's sunny area with its locked Flamethrower/Fire Blast. GameWith says it can attack safely from range and use its Unite to grab Attackers that lack movement moves from behind.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but both guides describe its locked kit burning targets from range rather than brawling up front, and its value hinges on reaching Lv9.
- Torneos (ponderado, semivida 180 días): 26.6 partidas · victoria 52.2 % · presencia 62.5 % · fuerza (percentil) 0.873
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/572027 · https://gamewith.jp/pokemon-unite/article/show/534744

## Mimikyu — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 61 · T 1 · S 0 · C 0 · B 39; 213.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): sin dato
- Movilidad (guías): Highly mobile (listed strength): Shadow Sneak extends along walls and grass and teleports to the target with cooldown reset; Disguise gives speed toward a marked foe. Susceptible to disables.
- Estilo (guías): 1v1 duelist bruiser that punishes whoever breaks its Disguise and locks a target with Play with Me; the Shadow Sneak build plays more like an assassin.
- ¿El rol oficial engaña? (guías) No — Lane All-Rounder duelist (Top 5 stars); Shadow Sneak variant leans assassin.
- Torneos (ponderado, semivida 180 días): 92.7 partidas · victoria 54.9 % · presencia 42.5 % · fuerza (percentil) 0.814
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/430325

## Mr. Mime — pseudo-apoyo

- Rol oficial: **Apoyo** · juega de: **Tanque** (J 1 · T 50 · S 42 · C 0 · B 7; 66.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: early on, Light Screen walls deny lane wild Pokemon and trap overextending opponents for easy knockdowns; turns aggressive once both primary moves are learned at Lv6.
- Dependencia del farmeo (guías): baja — Game8 weakness: its strength stagnates in the late game, i.e. it does not scale with farm; it peaks from the mid game on its Lv6 moveset.
- Picos (guías): Does not evolve. Game8: Lv6 (both primary moves) is when to start pressuring.
- Movilidad (guías): No dashes described; relies on walls (Light Screen / Barrier), Confusion shoves and the Unite area stun. Filter gives it solid defence.
- Estilo (guías): Damage/disable Supporter that controls space with walls, tethers allies or enemies with Power Swap and initiates teamfights with a wide stun.
- ¿El rol oficial engaña? (guías) No — Supporter label fits, though Game8 stresses it mixes damage with support and is fairly durable.
- Torneos (ponderado, semivida 180 días): 29 partidas · victoria 48.5 % · presencia 7 % · fuerza (percentil) 0.331
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335473

## Pawmot — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 78 · T 1 · S 1 · C 0 · B 21; 44.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — GameWith rates early impact 1/3 and says its early performance is low, which is why it should jungle. Game8 says its spike only starts with Thunder Punch or Supercell Slam.
- Dependencia del farmeo (guías): alta — Game8's first tip is to reach Lv5 as fast as possible (jungle 5 stars). GameWith rates jungle 3/3 and top 2/3 specifically because it is weak before Lv5.
- Picos (guías): Lv5 Thunder Punch or Supercell Slam (main spike); evolves to Pawmot at Lv7; Lv9 Unite Zip Zap Full-Charge Spark enters Fighter Mode and only recharges by landing hits, not over time.
- Movilidad (guías): High: multiple dashes, Volt Switch to close in, and Mach Punch's cooldown drops with each hit so it can be chained. GameWith notes Unstoppable while charging Supercell Slam.
- Estilo (guías): Burst brawler that weaves moves and Iron Fist-boosted basic attacks for damage and healing. GameWith says it is best against Speedsters and Attackers it can combo down, and weaker into tanky targets.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but both guides treat it as a jungler that must rush its Lv5 spike: the same farm-hungry pattern as Urshifu.
- Torneos (ponderado, semivida 180 días): 24.7 partidas · victoria 47.5 % · presencia 10.7 % · fuerza (percentil) 0.353
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/548761 · https://gamewith.jp/pokemon-unite/article/show/510964

## Reshiram — pseudo-atacante

- Rol oficial: **Atacante** · juega de: **Jungla** (J 65 · T 1 · S 1 · C 33 · B 0; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 lists a weak early game and says it can do little before Lv9. GameWith's notes agree its early power is not high, despite an early 3/3 star rating.
- Dependencia del farmeo (guías): alta — Game8 says to reach Lv9 as fast as possible, after which its power grows exponentially, and rates jungle 5 stars. GameWith instead assigns it to bottom lane.
- Picos (guías): Lv9 Unite Flames That Bring Lightning is the main spike (Game8). GameWith lists Lv5, Lv7 and Lv9.
- Movilidad (guías): Dragon Dance gives mobility plus a Sp. Atk buff and can dodge attacks (GameWith calls it a movement move), and it can generate a shield. Low durability.
- Estilo (guías): Ranged Sp. Atk carry: leads with Dragon Dance, weaves boosted attacks after moves, uses its active ability Turboblaze to strip shields, and pre-stacks the Unite counter to open with Zekrom's stun.
- ¿El rol oficial engaña? (guías) No — Attacker as labelled, but Game8 treats it as a jungle carry that must rush Lv9; GameWith keeps it in bottom lane.
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.558
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/613911 · https://gamewith.jp/pokemon-unite/article/show/571104

## Scizor — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 82 · T 0 · S 0 · C 0 · B 17; 102.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — Guide says Scyther has no problem early, but its power spike only starts at Lv5.
- Dependencia del farmeo (guías): media — Guide says to reach Lv5 as fast as possible and that the jungle is the fastest route; jungle play is recommended for the Scyther path only.
- Picos (guías): Lv5 choice: Dual Wingbeat keeps it as Scyther (more damage, less durability) or Bullet Punch evolves it to Scizor (more durable, less damage).
- Movilidad (guías): Scyther path: Dual Wingbeat's second stage is a dash and Double Hit jumps between targets with cooldown resets on KOs. Struggles against crowd control.
- Estilo (guías): Two builds: Scyther is a burst assassin that relies on mobility; Scizor is a sturdier bruiser that sustains with Bullet Punch.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but the Scyther path plays as a jungle assassin (Speedster-like); only the Scizor path is a classic bruiser.
- Torneos (ponderado, semivida 180 días): 52 partidas · victoria 46.7 % · presencia 22.2 % · fuerza (percentil) 0.484
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/391565

## Solgaleo — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 61 · T 3 · S 1 · C 0 · B 35; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 7 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8: notably weak early, with only Teleport and basic attacks until Lv5. GameWith: low performance until Lv7 (early 2/3).
- Dependencia del farmeo (guías): alta — Game8 tells it to take the jungler role: the first jungle wave guarantees Lv5, and the second wave plus center camps secures Lv7. GameWith rates jungle 3/3 and warns against contested lanes.
- Picos (guías): Lv7: full moveset, main ability and Unite all at once (both guides). Game8's tier list says this lets it dominate the game early (OP tier).
- Movilidad (guías): Psyshock's charge gives speed, damage reduction and hindrance resistance, and Shining Meteor Crush is a sure-hit leap. GameWith nevertheless rates its mobility low and says it cannot chase.
- Estilo (guías): Combo frontliner: Psyshock stun, Iron Head shove and leap, and Shining Meteor Crush to initiate with Defense/shield penetration. It sticks with allies to charge its Unite.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but Game8 explicitly says to take the jungler role to rush Lv7: a farm-hungry jungle carry like Urshifu.
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.564
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/616293 · https://gamewith.jp/pokemon-unite/article/show/572750 · https://game8.co/games/Pokemon-UNITE/archives/335997

## Suicune — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Apoyo** (J 1 · T 38 · S 40 · C 11 · B 11; 111.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: once it has both starting moves, Avalanche plus Water Pulse make it very strong early, and it should play aggressively. GameWith says it wins early wild-Pokemon contests from range.
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says its Lv5 power is unremarkable, so the jungle should go to someone else.
- Picos (guías): Strong from the starting moves (Avalanche/Water Pulse). GameWith lists further jumps at Lv5, Lv7 and Lv9 (Unite).
- Movilidad (guías): Essentially none. Game8 says it lacks mobility compared to other All-Rounders, and GameWith notes no dash or speed boost, making it very weak to Speedsters. Endless Ice Spikes can be cast while stunned to clear status effects.
- Estilo (guías): Ranged lane controller that drenches then freezes targets, shields itself on hits, and executes frozen low-HP enemies. GameWith says it is poor at initiating and should punish enemies who come to it.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but both guides play it as an immobile ranged control piece behind frontliners. Game8 ranks it C in its All-Rounder (frontline brawler) list, and GameWith scores it with its support-style criteria.
- Torneos (ponderado, semivida 180 días): 54.7 partidas · victoria 53.6 % · presencia 34.4 % · fuerza (percentil) 0.683
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/500680 · https://gamewith.jp/pokemon-unite/article/show/484216 · https://game8.co/games/Pokemon-UNITE/archives/335997

## Urshifu — pseudo-equilibrado

- Rol oficial: **Equilibrado** · juega de: **Jungla** (J 75 · T 0 · S 0 · C 0 · B 24; 218.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide says it only becomes a threat once it reaches Lv5 and learns Wicked Blow or Surging Strikes.
- Dependencia del farmeo (guías): alta — Guide says to focus on leveling early and reach Lv5 as fast as possible; the jungle guide notes it needs only Lv5 for its spike.
- Picos (guías): Lv5: evolves into Single Strike (Wicked Blow) or Rapid Strike (Surging Strikes) style; that is its single big spike.
- Movilidad (guías): Game8 lists low mobility as a weakness; the jungle guide calls Headbutt/Throat Chop decent mobility. Rapid Strike's Surging Strikes is a 3-use dash.
- Estilo (guías): Melee burst bruiser: Single Strike bursts and stuns with uninterruptible charged Wicked Blow on the front line; Rapid Strike is a sustained combo skirmisher.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but Game8 rates Jungle 5 stars and stresses rushing Lv5, so it competes for jungle farm like a Speedster.
- Torneos (ponderado, semivida 180 días): 89.1 partidas · victoria 49.8 % · presencia 27.6 % · fuerza (percentil) 0.633
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/398542 · https://game8.co/games/Pokemon-UNITE/archives/336449

## Vaporeon — pseudo-defensivo

- Rol oficial: **Defensivo** · juega de: **Apoyo** (J 1 · T 30 · S 68 · C 1 · B 0; 105.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Game8 says to reach Lv4 quickly so its first primary move gives it an early lead. GameWith rates early 2/3 and mid/late 3/3.
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says this support-oriented Defender should leave the jungle to damage dealers and go top or bottom.
- Picos (guías): GameWith: Lv4 (evolves, first move), Lv6 (second move), Lv8 (Unite), Lv12 (Aqua Ring upgrade).
- Movilidad (guías): Flip Turn lets it dash in to land Muddy Water; the Unite Aquamarine Splash pulls enemies in and then throws them. GameWith rates engage 1/5 and disengage 5/5: it waits for divers rather than chasing.
- Estilo (guías): Peel-focused tank: a Water Absorb shield (cooldown cut by its hits) and constant stuns and shoves from Hydro Pump or Muddy Water. With Aqua Ring it becomes a Defender-Supporter hybrid healer.
- ¿El rol oficial engaña? (guías) No — Defender, but it can flex into a healer with Aqua Ring (Game8).
- Torneos (ponderado, semivida 180 días): 64.4 partidas · victoria 49.4 % · presencia 40.6 % · fuerza (percentil) 0.481
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/566943 · https://gamewith.jp/pokemon-unite/article/show/514061

## Wigglytuff — pseudo-apoyo

- Rol oficial: **Apoyo** · juega de: **Tanque** (J 9 · T 48 · S 39 · C 0 · B 3; 19.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Game8: early on, help allies farm and avoid overextending (long Defense Curl cooldown), but spam Sing to build an early lead; listed weakness is a weak late game.
- Dependencia del farmeo (guías): baja — Game8: its early job is helping allies farm and reach high levels (Pound to secure last hits), not farming for itself.
- Picos (guías): Evolves Lv4 (Jigglypuff -> Wigglytuff). Fast Unite recharge.
- Movilidad (guías): Rollout gives mobility, shields and brief Unstoppable (can disengage); Sing grants movement speed.
- Estilo (guías): Offensive disable Supporter (no heals) that sets up knockdowns with Sing, Rollout and Double Slap/Dazzling Gleam; Unite shields and cleanses the team.
- ¿El rol oficial engaña? (guías) No — Supporter label fits, but it supports through disables and damage rather than heals.
- Torneos (ponderado, semivida 180 días): 5.6 partidas · victoria 50.7 % · presencia 1.3 % · fuerza (percentil) 0.462
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335477

## Absol

- Rol oficial: **Ágil** · juega de: **Jungla** (J 80 · T 1 · S 0 · C 0 · B 18; 52.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 2
- Inicio de partida (guías): fuerte — Game8: Absol is already strong early thanks to high crit rate and damage; advises playing aggressively early to put enemies on the back foot.
- Dependencia del farmeo (guías): alta — Game8: best played as jungler to level faster and get its primary moves; the sooner it has both moves, the better the team's mid/late transition. Snowballs by hunting.
- Picos (guías): Does not evolve. Game8 says its strength comes from getting both primary moves as fast as possible (jungle EXP); Unite Midnight Slash adds burst + untargetability.
- Movilidad (guías): Many dash moves; flanks from side/behind/grass. Unite (Midnight Slash) grants untargetability and doubles as an emergency escape. Must disengage when moves miss (low endurance).
- Estilo (guías): Crit-based jungle assassin that dives isolated backliners from flanks and sets the tempo by repeatedly hunting targets.
- ¿El rol oficial engaña? (guías) No — Speedster label matches: jungle-first burst assassin that wants uncontested jungle EXP.
- Torneos (ponderado, semivida 180 días): 17.6 partidas · victoria 49.7 % · presencia 5.5 % · fuerza (percentil) 0.441
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335475

## Aegislash

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 34 · T 1 · S 2 · C 0 · B 64; 66.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 weakness: slow early to mid game; avoid fights early and level as fast as possible.
- Dependencia del farmeo (guías): alta — Game8: taking the jungle is highly recommended, as Aegislash benefits greatly from solo farm; rush to Lv7.
- Picos (guías): Doublade Lv5, Aegislash Lv7; Game8: spike at Lv7 with both primary moves.
- Movilidad (guías): Blade Forme raises movement speed for engages; no dedicated escape described; stuns punish its aggression. Shield Forme gives defence and healing instead.
- Estilo (guías): Stance-switching bruiser: Blade Forme to engage and shred with max-HP boosted attacks, Shield Forme to survive and reset cooldowns; finishes with Coup de Grace.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label (suggests a side-lane bruiser) but Game8 strongly recommends the jungle because it needs solo farm to hit Lv7.
- Torneos (ponderado, semivida 180 días): 23 partidas · victoria 49.1 % · presencia 6.1 % · fuerza (percentil) 0.323
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/356538

## Alcremie

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 1 · T 2 · S 95 · C 2 · B 0; 69.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — GameWith rates early impact 1/3 and says it is weak until Lv6, so a lane partner who can hold the early game is advised. Game8 notes its Sweet gauge only unlocks at Lv4.
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says to cede the jungle and focus on supporting allies.
- Picos (guías): GameWith: Lv4 (evolves, first move upgrade, Sweet gauge), Lv6 (second move upgrade) and Lv8 (Unite).
- Movilidad (guías): No dash noted. GameWith rates engage 1/5 and disengage 5/5 (Dazzling Gleam stuns, Sweet Scent slows). Game8 lists low durability.
- Estilo (guías): Stay-with-allies healer and buffer: places Recover heals and shields, Aroma Veil cleanses hindrances on allies it buffs or shields, and Dazzling Gleam locks down several enemies. Its Unite heals and raises allies' max HP.
- ¿El rol oficial engaña? (guías) No — Pure Supporter play pattern in both guides.
- Torneos (ponderado, semivida 180 días): 38.9 partidas · victoria 48.3 % · presencia 12.7 % · fuerza (percentil) 0.274
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/522774 · https://gamewith.jp/pokemon-unite/article/show/486276

## Alolan Ninetales

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 6 · T 1 · S 2 · C 91 · B 0; 40.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8 lists a strong early-to-mid game as a strength; once both starting moves (Powder Snow + Icy Wind) are learned it should pressure the lane.
- Dependencia del farmeo (guías): baja — Inferred from Game8: lane Attacker (jungle 1 star) whose strength window is early-to-mid; leveling guide has it learn moves at Lv4 and Lv6 from lane farm. No farm-priority warning.
- Picos (guías): Evolves Lv4 (Alolan Vulpix -> Alolan Ninetales). Game8: pressure the lane as soon as both starting moves are learned; strongest early-to-mid game.
- Movilidad (guías): Lacks mobility moves (listed weakness), so it is easy to burst down. Aurora Veil gives a small leap to keep distance.
- Estilo (guías): Fragile backline mage that stacks freeze marks; either bursts with Avalanche + Blizzard or kites with Aurora Veil boosted attacks + Dazzling Gleam.
- ¿El rol oficial engaña? (guías) No — Attacker label matches: ranged backline damage from a side lane.
- Torneos (ponderado, semivida 180 días): 9 partidas · victoria 51.7 % · presencia 2.3 % · fuerza (percentil) 0.377
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335478

## Alolan Raichu

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 21 · T 1 · S 0 · C 78 · B 0; 73.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8: it starts as Pikachu with only basic moves and does little until it evolves at Lv5. GameWith's lane notes also call its early performance low, although its phase table rates early 3/3.
- Dependencia del farmeo (guías): alta — Game8's first tip is to reach Lv5 as fast as possible. GameWith rates jungle and the high-XP bottom lane 3/3 and top 1/3.
- Picos (guías): Evolves at Lv5, gaining Surge Surfer and its basic-attack effects. GameWith also lists Lv7 and Lv9 (Unite).
- Movilidad (guías): High for an Attacker: Surge Surfer lets it attack while moving and auto-dash whenever it uses a move or boosted attack (Game8 warns this can put it out of position). Psychic's slow helps it back off.
- Estilo (guías): Ranged mage that either kites with Stored Power or plants Electro Ball orbs in grass and chokepoints, then detonates them with Thunderbolt. The Thunderstorm Aerial zone slows enemies and enables boosted attacks.
- ¿El rol oficial engaña? (guías) No — Ranged damage dealer as labelled, but it needs fast levels (jungle or bottom) before it matters.
- Torneos (ponderado, semivida 180 días): 42.4 partidas · victoria 52.3 % · presencia 13.8 % · fuerza (percentil) 0.495
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/507028 · https://gamewith.jp/pokemon-unite/article/show/486275

## Armarouge

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 27 · T 2 · S 1 · C 71 · B 0; 55 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide calls it frail and says it does little early, becoming a threat at Lv5, though Incinerate and Will-O-Wisp can harass in lane.
- Dependencia del farmeo (guías): media — Guide says to play safe and level up as fast as possible to Lv5; the Flame Charge/Fire Spin build is best used as a jungler.
- Picos (guías): Lv5: first damage move (Armor Cannon or Fire Spin path).
- Movilidad (guías): Flame Charge dash that also shields (in the Fire Spin build); Unite Move Psykaboom initiates. Low durability.
- Estilo (guías): Ranged burst and crowd-control caster (Psyshock into Armor Cannon) from the back line, or a closer-range Flame Charge and Fire Spin variant.
- ¿El rol oficial engaña? (guías) No — Ranged Attacker, Bottom 5 stars; one build is jungle-oriented.
- Torneos (ponderado, semivida 180 días): 18.4 partidas · victoria 52.3 % · presencia 5.4 % · fuerza (percentil) 0.507
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/471865

## Articuno

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 2 · T 88 · S 6 · C 4 · B 0; 5.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: its early lane fights are strong; being durable with disables, it can trade aggressively from the start (its phase table rates early 2/3).
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says it is not a Pokemon that should get priority levels, so leave the jungle to others.
- Movilidad (guías): Low movement speed (Game8) and low mobility (GameWith). It cannot move during its Unite. Slows on every attack help allies land skillshots.
- Estilo (guías): Frontline control tank: Snow Cloak damage reduction after moves, and freeze counters that Ice Shard or Ice Beam turn into instant freezes. Its Unite can encase an allied goal in ice to block scoring.
- ¿El rol oficial engaña? (guías) No — Durable lane Defender with heavy CC.
- Torneos (ponderado, semivida 180 días): 4.1 partidas · victoria 48 % · presencia 6.9 % · fuerza (percentil) 0.267
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/590356 · https://gamewith.jp/pokemon-unite/article/show/552826

## Blastoise

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 24 · T 66 · S 2 · C 8 · B 0; 321.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 lists a weak early game; avoid aggression and only fight with an advantage, though Skull Bash + Water Gun can set up early knockouts.
- Dependencia del farmeo (guías): alta — Game8: reach Lv7 as soon as possible for the full moveset; focus on defending, farming and scoring until then.
- Picos (guías): Wartortle Lv5, Blastoise Lv7 (full moveset per Game8).
- Movilidad (guías): Skull Bash dashes behind targets early; Rapid Spin build is mobile AoE damage; Surf / Hydro Pump displace enemies.
- Estilo (guías): Either a crowd-control tank (Surf / Hydro Pump) or an AoE Sp. Atk damage dealer (Rapid Spin / Water Spout); its Unite is a top-tier teamfight stun.
- ¿El rol oficial engaña? (guías) No — Defender label fits the tank build; the Rapid Spin build plays as a damage dealer, and it is a late bloomer for a Defender.
- Torneos (ponderado, semivida 180 días): 160.2 partidas · victoria 49.5 % · presencia 60.7 % · fuerza (percentil) 0.649
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/336791

## Blaziken

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 49 · T 0 · S 0 · C 0 · B 51; 271.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide calls it fairly weak in the early game and advises avoiding fights unless it has the upper hand.
- Dependencia del farmeo (guías): alta — Guide says it only unlocks its full strength at Lv8 and to focus on leveling there as fast as possible.
- Picos (guías): Lv8: knows all its moves (full strength); Unite Move switches between punch and kick stances.
- Movilidad (guías): Aerial Ace for chasing or escaping early; Game8 lists a good balance of damage, mobility and sustain. Susceptible to disables.
- Estilo (guías): High-skill melee combo bruiser that stacks Blaze fragments for burst and healing and swaps punch or kick movesets through its Unite Move.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but Game8 rates Jungle 5 stars and it needs Lv8 to function, making it a farm-hungry jungle carry.
- Torneos (ponderado, semivida 180 días): 114.8 partidas · victoria 53.2 % · presencia 33.6 % · fuerza (percentil) 0.817
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/425697 · https://game8.co/games/Pokemon-UNITE/archives/336449

## Blissey

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 1 · T 4 · S 95 · C 0 · B 0; 322.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Game8: time-based boosted attacks plus Pound give decent early damage to trade or secure/steal wild Pokemon, with self-healing; it lacks moves to clear jungle camps.
- Dependencia del farmeo (guías): baja — Game8: a lane Supporter whose value is sustaining high-damage allies; cannot clear central camps quickly, so it stays top or bottom.
- Picos (guías): Evolves Lv4 (Chansey -> Blissey).
- Movilidad (guías): No dashes described; Helping Hand boosts team movement and attack speed; Unite knocks back enemies on the way to its target ally.
- Estilo (guías): Heal/buff Supporter with huge HP that pockets the strongest ally (Soft-Boiled, Helping Hand, Bliss Assistance) and lobs Egg Bomb stuns.
- ¿El rol oficial engaña? (guías) No — Supporter label matches.
- Torneos (ponderado, semivida 180 días): 110.5 partidas · victoria 49.1 % · presencia 54.5 % · fuerza (percentil) 0.53
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/340261

## Buzzwole

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 1 · T 1 · S 0 · C 0 · B 98; 190.1 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): sin dato — Guide lists 'great scaling' as a strength but does not describe farm needs.
- Movilidad (guías): Moves have short range and it must get close; guide suggests Eject Button for positioning. Beast Boost passive adds move/attack speed after KOs or assists.
- Estilo (guías): Melee brawler that fills its Muscle Gauge, then isolates and displaces a target with Superpower or pins it with Leech Life; Unite Move gives brief invulnerability and seeks low-HP foes.
- ¿El rol oficial engaña? (guías) No — Lane brawler All-Rounder; Top and Bottom 5 stars, Jungle 1 star.
- Torneos (ponderado, semivida 180 días): 82.3 partidas · victoria 42.1 % · presencia 23.7 % · fuerza (percentil) 0.278
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/384073

## Chandelure

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 15 · T 1 · S 2 · C 82 · B 0; 19.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Guide says it can squeeze out early damage with Ember (burn and slow) and should farm quickly toward Lv5.
- Dependencia del farmeo (guías): media — Guide says to use Night Shade and Ember to farm wild Pokemon and reach Lv5 quickly.
- Picos (guías): Lv5 Flamethrower or Overheat; Lv7 hindrance move (Poltergeist or Imprison).
- Movilidad (guías): Game8: no mobility options outside of items; poor endurance.
- Estilo (guías): Long-range burst and burn-damage caster that shreds Sp. Def. via Infiltrator and secures objectives from a distance.
- ¿El rol oficial engaña? (guías) No — Classic immobile ranged Attacker; Bottom 5 stars.
- Torneos (ponderado, semivida 180 días): 4.3 partidas · victoria 49.8 % · presencia 1 % · fuerza (percentil) 0.303
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/410270

## Charizard

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 33 · T 2 · S 5 · C 0 · B 60; 56 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8 lists a slow early game as a weakness and says to play as safe as possible early, focusing on farming wild Pokemon.
- Dependencia del farmeo (guías): alta — Game8: has both primary moves at Lv7 but the real power spike is Lv9 (Unite), so early game should be spent farming and leveling. Its top-ranked build is a jungle build.
- Picos (guías): Charmeleon Lv5, Charizard Lv7 (both primary moves); Game8 says the true spike is Lv9 with the Unite move.
- Movilidad (guías): Fire Punch / Flare Blitz close gaps; Flamethrower gives move speed on hit; Seismic Slam lets it fly freely over obstacles. Can move while attacking.
- Estilo (guías): Late-blooming melee bruiser with multi-hit fire attacks; farms safely, then brawls/initiates from Lv9.
- ¿El rol oficial engaña? (guías) No — All-Rounder bruiser, but a farm-hungry late bloomer with low endurance for its class; its top build is played in the jungle.
- Torneos (ponderado, semivida 180 días): 18.2 partidas · victoria 49.8 % · presencia 7.7 % · fuerza (percentil) 0.471
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335465

## Cinderace

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 48 · T 2 · S 0 · C 50 · B 0; 40.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 7 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 lists a very weak early game; calls it a late bloomer and says to keep distance in fights until Lv7.
- Dependencia del farmeo (guías): alta — Game8: prioritise farming before the first spike; taking the jungle is the best way to reach Lv7 safely with all camp EXP. Suggests pairing with a sturdy Defender early.
- Picos (guías): Raboot Lv5, Cinderace Lv7; Game8: first move upgrade and first real spike at Lv7.
- Movilidad (guías): Highly mobile; dash moves used to reposition or escape. Relies on range and mobility to offset low endurance.
- Estilo (guías): Ranged auto-attack hyper-carry that farms (ideally jungle) to Lv7, then deals sustained DPS and secures bosses quickly.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label (suggests a side-lane ranged carry), but Game8 rates jungle 5 stars and treats it as a farm-hungry jungle carry, so it competes with other junglers for farm.
- Torneos (ponderado, semivida 180 días): 21.2 partidas · victoria 54 % · presencia 6.3 % · fuerza (percentil) 0.492
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335482

## Clefable

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 0 · T 2 · S 96 · C 0 · B 2; 154.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8 lists 'early evolutions and move upgrades' as a strength; early on, Disarming Voice's sure-hit AoE steals wild Pokemon.
- Dependencia del farmeo (guías): baja — Guide tells it to support and avoid seeking KOs; it accepts that Moonlight lowers farming efficiency in a pure-support role.
- Picos (guías): Early evolutions and upgrades per Game8; healing scales with Sp. Atk.
- Movilidad (guías): Guide describes no dash or escape tool; it advises staying near allies.
- Estilo (guías): Passive healer and disruptor (Moonlight or Draining Kiss) that should be present for teamfights and objectives rather than fight alone.
- ¿El rol oficial engaña? (guías) No — Healer Supporter; Bottom 5 stars, Jungle 1 star.
- Torneos (ponderado, semivida 180 días): 66.2 partidas · victoria 47.3 % · presencia 20 % · fuerza (percentil) 0.349
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/393362

## Comfey

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 0 · T 3 · S 96 · C 1 · B 0; 73.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Guide says its standard attack is its only offense until Vine Whip, and it gives decent support only once Floral Healing or Sweet Kiss arrive.
- Dependencia del farmeo (guías): baja — With Exp. Share it can level passively while attached to an ally; guide still advises getting upgrades early.
- Picos (guías): Becomes a real support once it learns Floral Healing or Sweet Kiss (guide mentions reaching Lv6).
- Movilidad (guías): Very low mobility and durability (listed weakness); it is untargetable while attached to an ally.
- Estilo (guías): Attaches to one hard-hitting ally (e.g. Urshifu, Dodrio) and heals, shields and buffs it; it cannot stand on its own.
- ¿El rol oficial engaña? (guías) No — Pure attach-healer Supporter, heavily dependent on its ally's performance.
- Torneos (ponderado, semivida 180 días): 29 partidas · victoria 45.8 % · presencia 19.4 % · fuerza (percentil) 0.242
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/403757

## Cramorant

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 10 · T 1 · S 0 · C 89 · B 0; 51.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 lists a strong early game; Whirlpool from Lv1 lets it farm and pressure opponents from range.
- Dependencia del farmeo (guías): media — Game8: farm wild Pokemon to reach Lv6 as fast as possible for its primary moves, then turn aggressive.
- Picos (guías): Does not evolve. Game8: Lv6 is the key point (both primary moves), after which it should play aggressively.
- Movilidad (guías): Depends on build: Dive + Air Slash gives strong in/out mobility; Hurricane + Surf has none and must stay behind allies. Very fragile.
- Estilo (guías): Burst mage that pokes with Whirlpool/Surf and triggers Gulp Missile; its Unite is a stationary barrage used from safety.
- ¿El rol oficial engaña? (guías) No — Attacker label matches a side-lane burst mage.
- Torneos (ponderado, semivida 180 días): 22.4 partidas · victoria 49.6 % · presencia 5.5 % · fuerza (percentil) 0.44
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335479

## Crustle

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 1 · T 91 · S 5 · C 0 · B 4; 216.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8 says Crustle has a strong initial moveset (Rock Slide, Fury Cutter) to gain an early advantage, secure wild Pokemon and defend goals.
- Dependencia del farmeo (guías): baja — Inferred from Game8: lane frontliner whose job is tanking for the team; evolves at Lv4 and the guide gives no farm-priority advice.
- Picos (guías): Evolves Lv4 (Dwebble -> Crustle). Game8 stresses using its strong initial moveset early; Sturdy stacks scale its defences during fights.
- Movilidad (guías): Game8 credits Shell Smash with high mobility; otherwise its tools are control (Rock Tomb walls/slow, X-Scissor shoves, Stealth Rock zoning), not escapes.
- Estilo (guías): Frontline Defender that stacks Sturdy defence while tanking, traps with Rock Tomb and shoves with X-Scissor; Shell Smash converts defence into damage.
- ¿El rol oficial engaña? (guías) No — Defender label matches: frontline tank/disruptor in a side lane.
- Torneos (ponderado, semivida 180 días): 109.1 partidas · victoria 51.9 % · presencia 29.4 % · fuerza (percentil) 0.75
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335467

## Darkrai

- Rol oficial: **Ágil** · juega de: **Jungla** (J 58 · T 0 · S 5 · C 0 · B 37; 85.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide says it does little in the early game until it learns both primary moves.
- Dependencia del farmeo (guías): alta — Guide says to reach Lv7 as fast as possible by starting in the jungle.
- Picos (guías): Lv7: both primary moves learned.
- Movilidad (guías): High mobility (listed strength); Dark Pulse shadows let it strike while hidden. Low durability.
- Estilo (guías): Sleep-based jungle assassin: puts targets to sleep with Dark Void, Shadow Claw or Worst Nightmare to trigger Bad Dreams damage, saving its Unite Move for the enemy carry.
- ¿El rol oficial engaña? (guías) No — Speedster jungle assassin (Jungle 5 stars).
- Torneos (ponderado, semivida 180 días): 40 partidas · victoria 48.8 % · presencia 25.9 % · fuerza (percentil) 0.653
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/479620

## Decidueye

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 39 · T 2 · S 3 · C 56 · B 0; 31.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 7 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8: stuck with initial moves for most of the early game; use them defensively, stay near a bodyguard and allied goal, avoid early deaths.
- Dependencia del farmeo (guías): alta — Game8: get as much EXP from farming as possible to reach its Lv7 spike; Razor Leaf build plays as a Cinderace-like carry.
- Picos (guías): Dartrix Lv5, Decidueye Lv7; Game8: spike at Lv7 with Razor Leaf or Spirit Shackle.
- Movilidad (guías): Lacks dash moves (listed weakness); uses Leaf Storm to push divers away and battle items to reposition.
- Estilo (guías): Fragile long-range carry that kites from behind tanks, shreds bosses with Razor Leaf or bursts with Spirit Shackle.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label (suggests side-lane ranged carry) but Game8 rates jungle 5 stars; it is a farm-hungry carry that competes for jungle farm.
- Torneos (ponderado, semivida 180 días): 15 partidas · victoria 48.7 % · presencia 3.6 % · fuerza (percentil) 0.278
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/350365

## Delphox

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 24 · T 1 · S 0 · C 74 · B 0; 33.1 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 6 · evoluciones: Nv 4, Nv 6 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 lists 'weak early game' as a weakness; early on it should use long-range Will-O-Wisp to steal and secure wild Pokemon.
- Dependencia del farmeo (guías): media — Guide says securing early wild Pokemon keeps its EXP on pace to hit Lv7 before the first objectives.
- Picos (guías): Wants Lv7 before first objectives; Mystical Fire+ at Lv11 adds cooldown reduction on hit, enabling constant bombardment.
- Movilidad (guías): Optional Flame Charge dash and Eject Button for repositioning; low durability and short standard-attack range.
- Estilo (guías): Ranged AoE mage that zones and stuns groups with seeking Fire Spin and debuffs/anti-heals with its Unite Move; strong in teamfights and at denying goal defense.
- ¿El rol oficial engaña? (guías) No — Ranged AoE Attacker; Game8 rates Top 5 stars, Bottom 4, Jungle 3.
- Torneos (ponderado, semivida 180 días): 9.8 partidas · victoria 52.1 % · presencia 2.5 % · fuerza (percentil) 0.497
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/379004

## Dodrio

- Rol oficial: **Ágil** · juega de: **Jungla** (J 56 · T 1 · S 0 · C 0 · B 43; 121.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Guide says it has both early moves by Lv2, which greatly speeds up clearing wild camps, and its speed makes jungle rotations efficient.
- Dependencia del farmeo (guías): media — Guide recommends jungling to get ahead in EXP and for uncontested farm.
- Movilidad (guías): Extremely high: Sprint gauge for movement speed, Jump Kick jumps small walls, Agility gives speed and cleanses debuffs. Very weak to crowd control and slows, which drain Sprint.
- Estilo (guías): Hit-and-run jungler that keeps moving to fill Sprint, then bursts with enhanced Tri Attack (ranged) or Drill Peck (displace); scores quickly with its triple-deposit mechanic.
- ¿El rol oficial engaña? (guías) No — Classic mobile Speedster jungler (Jungle 5 stars).
- Torneos (ponderado, semivida 180 días): 45.8 partidas · victoria 51.7 % · presencia 15.4 % · fuerza (percentil) 0.613
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/388961 · https://game8.co/games/Pokemon-UNITE/archives/336449

## Duraludon

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 38 · T 3 · S 2 · C 57 · B 0; 6.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): sin dato
- Picos (guías): Does not evolve. Guide names no level spike.
- Movilidad (guías): Lacks proper mobility moves (listed weakness); Dragon Tail creates distance with a stun; Flash Cannon roots it in place. Low defences.
- Estilo (guías): Long-range backline marksman that marks targets for Dragon Pulse chains, zones with invisible Stealth Rocks and channels Flash Cannon from behind allies.
- ¿El rol oficial engaña? (guías) No — Attacker label matches a fragile ranged lane carry.
- Torneos (ponderado, semivida 180 días): 3.2 partidas · victoria 50.2 % · presencia 0.8 % · fuerza (percentil) 0.527
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/370674

## Eldegoss

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 0 · T 0 · S 99 · C 0 · B 0; 378.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): baja — Game8: at the start, leave lane wild Pokemon to the lane partner (especially with Exp. Share); Eldegoss still gains EXP passively.
- Picos (guías): Evolves Lv4 (Gossifleur -> Eldegoss). Guide names no specific spike.
- Movilidad (guías): No real dash. Speed comes from Leaf Tornado (team speed buff), Cotton Spore (self speed) and Cotton Down (heal + speed when hit); Unite grants invincibility while floating.
- Estilo (guías): Heal/shield Supporter that stays behind allies, gives speed buffs and slows with cotton-fluff boosted attacks.
- ¿El rol oficial engaña? (guías) No — Supporter label matches: low-farm sustain support.
- Torneos (ponderado, semivida 180 días): 157.3 partidas · victoria 52.5 % · presencia 39.7 % · fuerza (percentil) 0.708
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335469

## Empoleon

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 29 · T 2 · S 1 · C 0 · B 68; 21.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 2
- Inicio de partida (guías): fuerte — GameWith: strong from the start despite being a two-stage evolution (early 3/3), with high Water Gun damage and strong last-hitting.
- Dependencia del farmeo (guías): baja — GameWith rates top and jungle 3/3 and bottom 2/3 because it can contest wild Pokemon early. Game8 rates all lanes 4-5 stars. Its key resource is the Torrent gauge, filled by attacking (faster on enemy Pokemon), not by levels.
- Picos (guías): Evolves at Lv5 (Prinplup) and Lv7 (Empoleon). Moves gain bonus effects at 50 Torrent gauge (Game8).
- Movilidad (guías): High: Aqua Jet dash with an attack-speed buff. The Unite Sovereign Slide is a very long dash that throws on impact but stops at walls.
- Estilo (guías): Durable melee brawler that fills Torrent to empower its moves, sustains with Whirlpool/Hydro Cannon healing and initiates with Sovereign Slide. Strong against melee opponents.
- ¿El rol oficial engaña? (guías) No — Classic flexible All-Rounder; good in any lane per both guides.
- Torneos (ponderado, semivida 180 días): 11.5 partidas · victoria 45.3 % · presencia 4.5 % · fuerza (percentil) 0.371
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/550737 · https://gamewith.jp/pokemon-unite/article/show/514057

## Espeon

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 5 · T 0 · S 1 · C 94 · B 0; 173.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8 lists 'great early and late game scaling' among its strengths, and it gets its Unite Move unusually early (Lv8).
- Dependencia del farmeo (guías): sin dato — Guide gives no explicit farm requirement; it says to roam and take fights once the early Lv8 Unite Move is online.
- Picos (guías): Unite Move Psychic Solare at Lv8 (earlier than most); guide says to turn aggressive and roam for teamfights at that point.
- Movilidad (guías): Listed weakness: lacks proper mobility moves; relies on range and an Eject Button to reposition. Vulnerable to high-mobility divers like Gengar.
- Estilo (guías): Ranged backline burst and crowd-control caster that stays behind durable teammates; it needs teammates to set it up.
- ¿El rol oficial engaña? (guías) No — Plays as a classic squishy ranged Attacker; Bottom rated 5 stars, Jungle only 4.
- Torneos (ponderado, semivida 180 días): 78.9 partidas · victoria 46 % · presencia 23.6 % · fuerza (percentil) 0.318
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/377102

## Falinks

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 25 · T 6 · S 2 · C 0 · B 67; 3.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 3
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): sin dato — Game8 lists 'great scaling and leveling' as a strength but gives no farm requirement.
- Movilidad (guías): Megahorn and Iron Head dash in; Column Formation is the mobile stance, while No Retreat trades mobility for damage reduction (X Speed suggested).
- Estilo (guías): High-skill formation bruiser that holds the front line with No Retreat's shove and damage reduction, resists crits, and carries 60 Aeos energy for big scores.
- ¿El rol oficial engaña? (guías) No — Lane All-Rounder (Top and Bottom 5 stars, Jungle 4).
- Torneos (ponderado, semivida 180 días): 1.9 partidas · victoria — % · presencia 0.5 % · fuerza (percentil) 0.494
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/451488

## Feraligatr

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 30 · T 13 · S 1 · C 0 · B 56; 23.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — GameWith: fairly strong from the start and very strong once it has its Lv5 move (early 3/3); good in both top and jungle.
- Dependencia del farmeo (guías): baja — It is strong without priority farm. GameWith rates top and jungle 3/3 and bottom 1/3; Game8 rates all lanes 3-5 stars.
- Picos (guías): Croconaw at Lv5 (combat power jumps), Feraligatr at Lv7. Game8's jungle route targets the Lv9 Unite Big Jaw Bite (cooldown reduction) by about 7 minutes.
- Movilidad (guías): Waterfall dash to engage: grants a shield, stuns or throws depending on distance travelled, and stops on walls or opponents. The Unite's second cast charges at the target.
- Estilo (guías): Basic-attack melee brawler that rotates Crunch effects (heal, Defense shred, slow) and stacks them before Big Jaw Bite's second activation.
- ¿El rol oficial engaña? (guías) No — Melee bruiser All-Rounder, flexible between top and jungle.
- Torneos (ponderado, semivida 180 días): 19.1 partidas · victoria 51.5 % · presencia 80.3 % · fuerza (percentil) 0.803
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/598402 · https://gamewith.jp/pokemon-unite/article/show/560234

## Flareon

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 28 · T 5 · S 2 · C 0 · B 65; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — GameWith says it is weak before Lv5 and rates early 2/3. Game8's tier note calls its early-game scaling strong, and its lane guide starts aggression at Lv6.
- Dependencia del farmeo (guías): media — GameWith assigns it to the jungle to reach Lv5 quickly (wild-clear speed 4/5). Game8 instead rates bottom 5 stars and top/jungle 3.
- Picos (guías): Evolves at Lv4 and is strong from Lv5 (GameWith). Its damage depends on a full heat gauge, which takes time to build and maintain (Game8).
- Movilidad (guías): Flare Blitz dash, with a second activation to disengage; boosted attacks and Garnet Ignition leap to targets. GameWith rates hindrance resistance 1/5.
- Estilo (guías): Sticky melee brawler that keeps its heat gauge up to boost Attack, healing and aura flames. It hits burned targets to build heat faster, then dumps the heat with Garnet Ignition.
- ¿El rol oficial engaña? (guías) No — Melee frontline All-Rounder; the guides disagree on bottom lane vs jungle.
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.353
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/630671 · https://gamewith.jp/pokemon-unite/article/show/579347 · https://game8.co/games/Pokemon-UNITE/archives/335997

## Galarian Rapidash

- Rol oficial: **Ágil** · juega de: **Jungla** (J 40 · T 3 · S 10 · C 36 · B 11; 47.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — GameWith calls it fairly strong from the start (early 3/3). Game8 says its power spike only begins at Lv7, so early on it should focus on levelling while using Confusion and Tackle to secure wild Pokemon and opportunistic KOs.
- Dependencia del farmeo (guías): alta — Game8's first tip is to reach Lv7 as fast as possible, and it rates jungle 5 stars. GameWith notes jungle levels fastest but rates its wild-Pokemon clear speed only 1/5.
- Picos (guías): Evolves at Lv5. Game8 puts the real spike at Lv7, when both primary moves are learned. GameWith lists Lv5, Lv7 and Lv9 (Unite).
- Movilidad (guías): Top-tier: high base speed, Agility, Smart Strike pounce and the Triad Blitz dash. Running stacks Pastel Veil for a shield and hindrance resistance, and its move damage scales with movement speed.
- Estilo (guías): Hit-and-run Speedster: keeps moving to stack Pastel Veil, weaves Dazzling Gleam or Fairy Wind in and out of fights, and uses Triad Blitz to trap a key target (carry or healer) for teammates.
- ¿El rol oficial engaña? (guías) No — A genuinely mobility-based Speedster that wants jungle levels to reach Lv7.
- Torneos (ponderado, semivida 180 días): 26.7 partidas · victoria 51.5 % · presencia 14.3 % · fuerza (percentil) 0.735
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/494885 · https://gamewith.jp/pokemon-unite/article/show/480711

## Garchomp

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 14 · T 0 · S 0 · C 0 · B 86; 135.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Game8 lists a very slow early game as a weakness; recommends Sand Attack early to speed up farming.
- Dependencia del farmeo (guías): alta — Inferred from Game8: very slow early game, jungle rated 5 stars vs 3/2 for lanes, final evolution only at Lv9; guide focuses on speeding up early farming.
- Picos (guías): Gabite Lv5, Garchomp Lv9.
- Movilidad (guías): Dragon Rush (chase or getaway) and Dig knock-up engage; Unite dashes can chase. Otherwise a melee brawler.
- Estilo (guías): Sustained-damage bruiser whose every-5th boosted attack heals; wins long duels and can solo Regieleki.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label (suggests a side-lane bruiser) but Game8 rates jungle far above lanes; it plays as a slow-starting, farm-hungry jungler.
- Torneos (ponderado, semivida 180 días): 58.5 partidas · victoria 51 % · presencia 18.6 % · fuerza (percentil) 0.682
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335481

## Gardevoir

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 43 · T 1 · S 1 · C 55 · B 0; 32.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8: an extremely weak early game; stay away from enemies and only poke with Confusion until Lv5, farming near goals or in grass.
- Dependencia del farmeo (guías): alta — Game8: reaches its potential mid-to-late game (compared to Cinderace) and must farm safely early.
- Picos (guías): Kirlia Lv5, Gardevoir Lv7; Game8 says play safe until Lv5.
- Movilidad (guías): No mobility moves (listed weakness); relies on stuns/slows and long range; Teleport can be used defensively.
- Estilo (guías): Long-range AoE mage that pokes from behind tanks, steals bosses with Psyshock/Future Sight and sets up fights with Fairy Singularity.
- ¿El rol oficial engaña? (guías) No — Attacker label fits; note Game8 also rates jungle 4 stars and it is a farm-hungry late bloomer.
- Torneos (ponderado, semivida 180 días): 9.3 partidas · victoria 47.8 % · presencia 2.2 % · fuerza (percentil) 0.229
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/338308

## Gengar

- Rol oficial: **Ágil** · juega de: **Jungla** (J 79 · T 1 · S 0 · C 0 · B 20; 20.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Game8 weakness: only shines mid to late game; early on it should focus on farming for its stronger moves (Lick is the early tool).
- Dependencia del farmeo (guías): alta — Game8: crucial to farm early; Lv5 is enough with a coordinated team, Lv7 when solo (Hex/Shadow Ball). Jungle recommended for uncontested full EXP; all listed builds are jungle builds.
- Picos (guías): Haunter Lv5, Gengar Lv9; Game8 names Lv5 (coordinated) / Lv7 (solo, Hex or Shadow Ball) as the points it can start fighting.
- Movilidad (guías): Dash moves for engage/disengage; Hex teleports with brief invincibility; Unite Phantom Ambush gives invisibility + speed for roaming and objective steals.
- Estilo (guías): Burst assassin jungler that picks off squishy targets with cooldown-reset combos and steals objectives.
- ¿El rol oficial engaña? (guías) No — Speedster label matches: farm-dependent jungle assassin.
- Torneos (ponderado, semivida 180 días): 10.2 partidas · victoria 46.2 % · presencia 8.1 % · fuerza (percentil) 0.471
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335480

## Goodra

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 13 · T 64 · S 4 · C 0 · B 20; 5.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 8 · opciones de desplazamiento: 0
- Inicio de partida (guías): sin dato — Guide says to farm with Tackle to reach Lv5 and to use Bubble/Tackle plus Gooey slows to push lanes early, without calling its early game strong or weak.
- Dependencia del farmeo (guías): media — Listed weakness: slow scaling; guide says to farm wild Pokemon quickly to reach Lv5, and notes Exp. Share helps it and its lane partner level.
- Picos (guías): Lv5 upgraded damaging move (Muddy Water or Dragon Pulse).
- Movilidad (guías): Tackle is a dash; otherwise very susceptible to crowd control. Gooey heals it in tall grass.
- Estilo (guías): Sustain tank that soaks damage on the front line, slows passively and applies damage-down or heals with Dragon Pulse; pairs well with healers like Comfey.
- ¿El rol oficial engaña? (guías) No — Frontline sustain Defender; Top and Bottom 5 stars, Jungle 1 star.
- Torneos (ponderado, semivida 180 días): 1.3 partidas · victoria — % · presencia 0.3 % · fuerza (percentil) 0.193
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/408002

## Gyarados

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 1 · T 1 · S 0 · C 0 · B 98; 78 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 7 · evoluciones: Nv 7 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Game8 lists it as extremely frail while still Magikarp, whose Splash is practically useless.
- Dependencia del farmeo (guías): media — It must fill the Effort gauge (attacks, scoring, KOs or assists, not wild KOs) or hit Lv7 to evolve; guide suggests the jungle or a lane partner with a strong early game.
- Picos (guías): Evolution to Gyarados (Effort gauge full, or forced at Lv7) unlocks both primary moves at once; guide stresses evolving as early as possible.
- Movilidad (guías): Good mobility once evolved (listed strength); Unite Move grants invincibility; Moxie reduces cooldowns. Susceptible to disables.
- Estilo (guías): Helpless Magikarp early that must be protected or jungled to evolve, then an aggressive AoE bruiser.
- ¿El rol oficial engaña? (guías) No — Lane All-Rounder once evolved (Top and Bottom 5 stars), but its early game depends on a partner; guide text also floats jungling despite Jungle 1 star.
- Torneos (ponderado, semivida 180 días): 29.8 partidas · victoria 48.7 % · presencia 7.9 % · fuerza (percentil) 0.491
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/440248

## Ho-Oh

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 3 · T 67 · S 23 · C 8 · B 0; 48.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 2
- Inicio de partida (guías): fuerte — Guide says its strong initial moveset (Safeguard, Tailwind) lets it dominate a lane early.
- Dependencia del farmeo (guías): sin dato — Not stated; Regenerator lets it heal in lane instead of recalling.
- Movilidad (guías): Sacred Fire flight for escapes, faster travel and unobstructed pathing; Safeguard and Tailwind give speed; Sky Attack charges forward.
- Estilo (guías): Durable lane frontliner with strong DPS that pokes with Sacred Fire or Flamethrower, zones with Sky Attack, and revives a key ally with its Unite Move.
- ¿El rol oficial engaña? (guías) No — Durable Defender (Bottom 5 stars), though the guide stresses strong DPS and burst, more damage than a typical tank.
- Torneos (ponderado, semivida 180 días): 16.5 partidas · victoria 52.4 % · presencia 7.9 % · fuerza (percentil) 0.658
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/461986

## Hoopa

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 0 · T 1 · S 99 · C 1 · B 0; 324.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 strength: strong lane presence; long-range Astonish and Confusion get early knockouts and secure wild Pokemon safely.
- Dependencia del farmeo (guías): baja — Inferred from Game8: a utility Supporter with very low damage outside its Unite; jungle 1 star and no farm-priority advice.
- Picos (guías): Does not evolve (Unite turns it into Hoopa Unbound, an Attacker form). Guide names no level spike.
- Movilidad (guías): Team mobility rather than self-escape: Phantom Force snaps Hoopa and a Trick-linked ally back; Hyperspace Hole teleports allies between goal zones or to base; Unite lets allies warp to Hoopa.
- Estilo (guías): Utility Supporter that steals enemy berries with Magician, links an ally with Trick and rotates/rescues the team through portals.
- ¿El rol oficial engaña? (guías) No — Supporter label matches; Game8 notes it needs a well-coordinated team.
- Torneos (ponderado, semivida 180 días): 128.9 partidas · victoria 48.9 % · presencia 54.4 % · fuerza (percentil) 0.549
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/368852

## Inteleon

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 7 · T 0 · S 0 · C 93 · B 0; 193.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Guide says it has little to offer early because of low durability and mobility, and only becomes a threat at Lv7.
- Dependencia del farmeo (guías): alta — Guide says to play safe and reach Lv7 as fast as possible; listed strength is strong late-game damage.
- Picos (guías): Lv7: Liquidation or Snipe Shot, its primary damage tool; scales into strong late-game crit damage via Sniper.
- Movilidad (guías): Low: listed weaknesses include slow movement speed and very low durability. Camouflages near walls (untargetable until hit); Acrobatics glide also builds crit stacks.
- Estilo (guías): High-skill ranged sniper carry that stacks guaranteed crits from walls and moves, then deletes targets with x2.5 crit shots.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label, but Game8 rates Jungle 5 stars (Top 2) and it is a late-scaling, farm-hungry jungle carry.
- Torneos (ponderado, semivida 180 días): 79.2 partidas · victoria 53.3 % · presencia 22.8 % · fuerza (percentil) 0.587
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/417092

## Jolteon

- Rol oficial: **Ágil** · juega de: **Jungla** (J 69 · T 2 · S 1 · C 0 · B 28; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 lists an early power spike (it evolves at Lv4). GameWith says it is strong from the start because it jungles and can hunt KOs early (early 3/3).
- Dependencia del farmeo (guías): alta — Both guides want it in the jungle (Game8 5 stars; GameWith 3/3). GameWith says it is weak before Lv5 and should avoid contested lanes.
- Picos (guías): Evolves at Lv4; strong from Lv5 (GameWith). Game8 lists the second move at Lv6 and the Unite Plasma Quintupulse at Lv8.
- Movilidad (guías): High: Quick Feet speeds it toward jolted targets, Volt Switch has multiple activations and makes it hard to target (hit-and-run), and Plasma Quintupulse is five dashes with untargetability. Paralysis-immune. GameWith rates hindrance resistance 1/5.
- Estilo (guías): Hit-and-run Sp. Atk Speedster that stacks 5 jolt counters (Pin Missile adds 3 at once) to trigger lightning strikes. It picks off squishy targets and chips tanks while kiting.
- ¿El rol oficial engaña? (guías) No — Classic jungle Speedster (Game8 tier list).
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.581
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/630470 · https://gamewith.jp/pokemon-unite/article/show/579337 · https://game8.co/games/Pokemon-UNITE/archives/335997

## Lapras

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 14 · T 72 · S 6 · C 8 · B 0; 65.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Guide has it assist allies and defend lanes early, using Whirlpool for early teamfights and farm and soaking damage until Lv5.
- Dependencia del farmeo (guías): baja — Guide says to take the blue buff only if no one else is farming the jungle; listed strength: great scaling.
- Picos (guías): Lv5 choice between Perish Song (aggressive, spammable) and Water Pulse (slowing AoE).
- Movilidad (guías): Game8: no mobility outside its Unite Move, Lapras Express.
- Estilo (guías): Ranged, durable Defender that holds lanes, soaks burst with Shell Armor and contributes AoE damage, slows and freezes in teamfights.
- ¿El rol oficial engaña? (guías) No — Durable lane Defender; Top and Bottom 5 stars, Jungle 1 star.
- Torneos (ponderado, semivida 180 días): 21.9 partidas · victoria 45 % · presencia 5.6 % · fuerza (percentil) 0.24
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/409651

## Latias

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 16 · T 7 · S 63 · C 14 · B 0; 41.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8: it does little early and should farm wild Pokemon to reach Lv5 before getting aggressive. GameWith rates early 2/3.
- Dependencia del farmeo (guías): media — Game8 ties its damage to Eon Power from wild-Pokemon KOs and hits. GameWith says that, as a supporter, it rarely takes wild Pokemon, so it should build Eon Power by joining fights; it assigns it top or bottom.
- Picos (guías): GameWith: Lv4 (second move upgrade), Lv6 (first move upgrade), Lv8 (Unite Mist Blast, which resets cooldowns).
- Movilidad (guías): Levitate flight to an allied Latios (out of combat only) plus bonus speed near him. Without Latios this is lost (a Game8 weakness). GameWith rates engage 1/5 and disengage 2/5.
- Estilo (guías): Flexible support: Dragon Cheer on allies plus Dragon Breath/Mist Ball debuffs, or a damage build using infinitely scaling Dragon Pulse/Dragon Breath. Mist Blast stacks with Latios' Eon Blast on the same target.
- ¿El rol oficial engaña? (guías) No — Supporter by label; Game8 notes it can also be built as a damage dealer, while Dragon Cheer makes it a dedicated support.
- Torneos (ponderado, semivida 180 días): 23.1 partidas · victoria 54.2 % · presencia 9 % · fuerza (percentil) 0.708
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/536859 · https://gamewith.jp/pokemon-unite/article/show/510966

## Latios

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 19 · T 1 · S 1 · C 80 · B 0; 33.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8: it does little early and should farm wild Pokemon to Lv5 before getting aggressive. GameWith: early damage is lacking (early 2/3) and it gets stronger toward the late game (3/3).
- Dependencia del farmeo (guías): alta — Draco Meteor/Dragon Pulse scale without cap through Eon Power, gained by defeating wild Pokemon or hitting enemies. GameWith targets 125 stacks by the Groudon fight and assigns it to jungle or bottom.
- Picos (guías): Lv5 (first upgraded move; Eon Power stacking starts), Lv7, Lv9 Unite Eon Blast (resets cooldowns). Damage keeps rising every 25 Eon Power stacks (GameWith).
- Movilidad (guías): Good: Levitate flies it to an allied Latias when out of combat and gives speed near her. GameWith calls Dragon Pulse a valuable movement move for keeping distance. Low durability.
- Estilo (guías): Scaling ranged carry that stacks Eon Power, sets up with Telekinesis or Luster Purge, and uses Eon Blast to open on or finish a target. Best paired with Latias.
- ¿El rol oficial engaña? (guías) No — Attacker as labelled, but it behaves like a farm-scaling carry.
- Torneos (ponderado, semivida 180 días): 18.4 partidas · victoria 49.8 % · presencia 9.1 % · fuerza (percentil) 0.439
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/534323 · https://gamewith.jp/pokemon-unite/article/show/502699

## Leafeon

- Rol oficial: **Ágil** · juega de: **Jungla** (J 69 · T 1 · S 0 · C 0 · B 30; 205 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Guide says, like all Eeveelutions, it is extremely vulnerable and does little before Lv4.
- Dependencia del farmeo (guías): media — Guide says to rush Lv4 by farming quickly with Quick Attack and Swift, especially as jungler; listed strength: great scaling.
- Picos (guías): Lv4 first primary move (Razor Leaf or Solar Blade); Lv6 complementary upgrade.
- Movilidad (guías): High (listed strength): Quick Attack dash, and a full Chlorophyll gauge boosts movement speed. Susceptible to disables and burst.
- Estilo (guías): High-skill burst assassin that manages its Chlorophyll gauge for Solar Blade or Razor Leaf combos and picks off targets.
- ¿El rol oficial engaña? (guías) No — Speedster jungle assassin (Jungle 5 stars).
- Torneos (ponderado, semivida 180 días): 79.9 partidas · victoria 49.4 % · presencia 28.4 % · fuerza (percentil) 0.393
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/414584

## Lucario

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 2 · T 3 · S 1 · C 0 · B 94; 105.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 2
- Inicio de partida (guías): fuerte — Game8: use the initial moveset to control and dominate the lane early; Steadfast shields make it hard to take down early.
- Dependencia del farmeo (guías): baja — Inferred from Game8: a lane bruiser built around early lane control; jungle rated 2 stars and no farm-priority advice.
- Picos (guías): Does not evolve. Game8 focuses on its strong initial moveset (Quick Attack, Meteor Mash) for early lane control; later power comes from move resets.
- Movilidad (guías): Excellent mobility (listed strength): long Quick Attack dash early, Extreme Speed resets when hitting marked targets.
- Estilo (guías): Combo-driven lane bruiser that chains move resets (Extreme Speed, Power-Up Punch) in teamfights.
- ¿El rol oficial engaña? (guías) No — All-Rounder label matches a side-lane bruiser.
- Torneos (ponderado, semivida 180 días): 41.9 partidas · victoria 46.8 % · presencia 11.4 % · fuerza (percentil) 0.23
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335471

## Machamp

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 15 · T 5 · S 0 · C 0 · B 79; 136.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Game8 is internally inconsistent: the how-to says Machamp already has considerable early damage (Karate Chop + Bulk Up) and should force early fights, but its weakness list says it gets strong quite late.
- Dependencia del farmeo (guías): media — Inferred from Game8: listed as getting strong late and only fully evolves at Lv9, yet it is mainly a lane pick (bottom 5 stars) with usable early damage.
- Picos (guías): Machoke Lv5, Machamp Lv9.
- Movilidad (guías): 'Highly mobile' (strength): Cross Chop + Dynamic Punch give strong dive mobility; Submission grants Unstoppable while closing in to grab. Not as durable as Defenders, so it flanks from grass.
- Estilo (guías): Buff-stacking melee bruiser that ignores hindrances, flanks and either locks down a target (Submission + Close Combat) or dives with attack-speed buffs.
- ¿El rol oficial engaña? (guías) No — All-Rounder label matches a side-lane bruiser.
- Torneos (ponderado, semivida 180 días): 74.4 partidas · victoria 50.2 % · presencia 31.6 % · fuerza (percentil) 0.61
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335476

## Mamoswine

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 2 · T 92 · S 3 · C 0 · B 4; 190.7 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Game8 weakness: takes time to get strong; early on its role is disrupting enemies (e.g. Attack Weight stacking) and sniping wild Pokemon with Ice Shard.
- Dependencia del farmeo (guías): media — Inferred from Game8: takes time to get strong and fully evolves only at Lv9, but is a lane Defender (top/bottom 4 stars) with no farm-priority advice.
- Picos (guías): Piloswine Lv5, Mamoswine Lv9.
- Movilidad (guías): Engage moves (Earthquake, High Horsepower) and Ice Fang to pull targets; Unite gives speed and Unstoppable for pushing. No escape tools described.
- Estilo (guías): Crowd-control initiator that zones enemies off objectives and slows enemy scoring on allied goals via Thick Fat.
- ¿El rol oficial engaña? (guías) No — Defender label matches an initiating CC tank.
- Torneos (ponderado, semivida 180 días): 83.8 partidas · victoria 48.2 % · presencia 20.8 % · fuerza (percentil) 0.343
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/342790

## Mega Gyarados

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 4 · T 2 · S 1 · C 0 · B 94; 65.1 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 7 · evoluciones: Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8: extremely frail as Magikarp, and Splash is practically useless. GameWith: weak early and slow to evolve, so it needs help from lane allies.
- Dependencia del farmeo (guías): alta — It must fill its Effort gauge (wild Pokemon, scoring, KOs/assists) or reach Lv7 to become Gyarados, then rush Lv9 to Mega. GameWith says it cannot clear the jungle fast enough, so it farms in top lane with an ally covering it.
- Picos (guías): Becomes Gyarados when the Effort gauge fills or at Lv7 (Dragon Breath + Waterfall). Lv9 Dragon Current triggers Mega Gyarados (Mold Breaker ignores part of the target's Defense).
- Movilidad (guías): Once evolved: lunging basic attacks stick to targets, Waterfall's cooldown drops on hits, and the Unite grants invincibility. Game8 notes it is susceptible to disables.
- Estilo (guías): Late-blooming frontline brawler: survives the Magikarp phase, then shreds key targets with Dragon Breath lunges and spams Waterfall while Mega.
- ¿El rol oficial engaña? (guías) No — Fits All-Rounder once evolved. Its farm need is lane-based (the Effort gauge), not jungle.
- Torneos (ponderado, semivida 180 días): 37.7 partidas · victoria 51.6 % · presencia 29.9 % · fuerza (percentil) 0.734
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/569475 · https://gamewith.jp/pokemon-unite/article/show/533570

## Mega Lucario

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 7 · T 1 · S 0 · C 0 · B 92; 117.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: very strong in early lane fights (early 3/3), and its base kit is the same as regular Lucario. Game8 is more cautious and advises slightly safer play until Lv9.
- Dependencia del farmeo (guías): media — It can lane early, but Game8 says the later it reaches Lv9 the fewer Mega windows it gets. GameWith notes the jungle gets Power-Up Punch at Lv5 fastest, yet still prefers top or bottom.
- Picos (guías): Lv5 Power-Up Punch. Lv9 Aura Cannon triggers Mega Evolution for 20 s (GameWith); its moveset is locked to Close Combat plus Power-Up Punch and it can hold only two held items.
- Movilidad (guías): Game8 calls its mobility excellent (charged Power-Up Punch closes gaps; full charge knocks up). GameWith rates its hindrance resistance 5/5, but Game8 lists struggling against crowd control as a weakness.
- Estilo (guías): Lane duelist that sets up Close Combat with Power-Up Punch and saves Aura Cannon (its Mega trigger) for objective fights. While Mega, landing moves cuts its cooldowns.
- ¿El rol oficial engaña? (guías) No — Melee bruiser-duelist as the label suggests; the Mega form adds a Lv9 timing dependency.
- Torneos (ponderado, semivida 180 días): 70.3 partidas · victoria 49.6 % · presencia 60.3 % · fuerza (percentil) 0.606
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/553661 · https://gamewith.jp/pokemon-unite/article/show/520937

## Meganium

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 2 · T 8 · S 87 · C 0 · B 3; 7.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: a support that is strong from the start, with high early last-hit power and healing. Game8 calls getting its second move and Unite at Lv7 an early power spike.
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says to leave the jungle to others and go top. Game8 notes its Exp. Share item helps it and allies level early.
- Picos (guías): Lv7: second move plus Unite Full Bloom Aroma (it charges when Meganium's moves hit; about 34 s cooldown per GameWith).
- Movilidad (guías): Low. GameWith warns it not to step too far forward and rates disengage 4/5. It peels with Grass Knot's spreading immobilise and Petal Blizzard's slow.
- Estilo (guías): Frontline-adjacent healer and disabler: Petal Blizzard heals allies while slowing foes, Grass Knot spreads an immobilise, and its frequent Unite cuts enemy damage around it.
- ¿El rol oficial engaña? (guías) No — Healing/disabling Supporter that also deals decent damage (Game8).
- Torneos (ponderado, semivida 180 días): 6.4 partidas · victoria 48.8 % · presencia 10.3 % · fuerza (percentil) 0.429
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/599255 · https://gamewith.jp/pokemon-unite/article/show/560968

## Meowscarada

- Rol oficial: **Ágil** · juega de: **Jungla** (J 52 · T 3 · S 2 · C 0 · B 43; 12.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 6 · evoluciones: Nv 4, Nv 6 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Guide says it does little in the early game and should play safe; Game8 lists getting its first primary move only at Lv6 as a weakness.
- Dependencia del farmeo (guías): alta — Guide says it must level up quickly to Lv6 before it can make an impact, using Leafage and Hone Claw to farm.
- Picos (guías): Lv6: first primary move.
- Movilidad (guías): Highly mobile: Hone Claw dash, Boosted Attacks lunge, Overgrow grants invisibility and speed. Susceptible to disables and burst.
- Estilo (guías): Jungle assassin that uses Overgrow's stealth, damage boost and healing to pick off isolated targets with AoE burst.
- ¿El rol oficial engaña? (guías) No — Speedster jungle assassin (Jungle 5 stars).
- Torneos (ponderado, semivida 180 días): 5.2 partidas · victoria 49.7 % · presencia 1.4 % · fuerza (percentil) 0.335
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/435733

## Meowth

- Rol oficial: **Ágil** · juega de: **Jungla** (J 60 · T 1 · S 2 · C 0 · B 37; 13.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — GameWith's route note says its combat power lets it shape the match from early on, but its phase table rates early only 2/3 (mid/late 3/3). Game8 gives no early-game verdict.
- Dependencia del farmeo (guías): media — Both guides put it in the jungle (Game8 5 stars; GameWith 3/3 as the fastest-levelling, least-contested route), but neither says it is weak without farm.
- Picos (guías): No evolution. Game8's jungle route aims for the Lv9 Unite Gold Coin Barrage when possible.
- Movilidad (guías): High: picking up the coins Pay Day and Feint Attack drop grants speed, making it hard to catch, and it can move while firing Gold Coin Barrage. Low durability.
- Estilo (guías): Ambushing jungle skirmisher that steals battle items, chains Fury Swipes into double-damage Assurance, and kites with coin speed boosts. GameWith says it is very strong against Speedsters and Attackers.
- ¿El rol oficial engaña? (guías) No — Mobile jungle burst Speedster as labelled.
- Torneos (ponderado, semivida 180 días): 8.7 partidas · victoria 50.8 % · presencia 4.6 % · fuerza (percentil) 0.38
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/572849 · https://gamewith.jp/pokemon-unite/article/show/538120

## Metagross

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 39 · T 5 · S 0 · C 0 · B 56; 64.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Guide says its starting moves give strong early mobility, defense and damage to pressure foes and give the team a strong start.
- Dependencia del farmeo (guías): sin dato
- Movilidad (guías): Highly mobile (listed strength): very long-range Tackle dash from the start (it needs a target in line), plus Magnet Rise.
- Estilo (guías): Frontline AoE bruiser whose Meteor Mash, Gyro Ball and Unite Move shields grow with targets hit; it tanks for its team while dealing damage.
- ¿El rol oficial engaña? (guías) No — Frontline lane All-Rounder (Top 5 stars, Jungle 1).
- Torneos (ponderado, semivida 180 días): 26.3 partidas · victoria 49.2 % · presencia 6.7 % · fuerza (percentil) 0.426
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/437811

## Mew

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 0 · T 1 · S 8 · C 91 · B 0; 321.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 1 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — Guide says to farm wild Pokemon early instead of chasing KOs (unless foes overextend) and recommends Electro Ball + Agility as a flexible start.
- Dependencia del farmeo (guías): media — Guide says to race to Lv5 and suggests the jungle path for fast EXP, despite rating Jungle 1 star.
- Picos (guías): Lv5: power spike and access to Move Reset, letting it swap movesets mid-fight.
- Movilidad (guías): Agility is a quick dash; Synchronize gives Mew and nearby allies a movement-speed boost whenever it uses a move.
- Estilo (guías): Flexible ranged caster that swaps between damage, disruption (Surf) and support (Coaching) movesets; should stay near allies like a squishy Attacker.
- ¿El rol oficial engaña? (guías) No — Ranged Attacker, though a support build exists; guide notes its damage is weaker than other Attackers. Lane advice is contradictory (Jungle 1 star vs. 'go jungle for EXP').
- Torneos (ponderado, semivida 180 días): 155.8 partidas · victoria 47.6 % · presencia 54.3 % · fuerza (percentil) 0.487
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/387579

## Mewtwo X

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 22 · T 19 · S 7 · C 0 · B 53; 32.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Guide says it is already strong at the start; Confusion and Barrier secure wild Pokemon and start or escape fights early.
- Dependencia del farmeo (guías): media — Guide says to focus on farming to Lv5 to unlock Mega Evolution and to hold at least 25 Aeos energy instead of scoring.
- Picos (guías): Lv5: can Mega Evolve once the Pressure gauge fills from standard attacks; Mega form boosts Attack, defenses and speed for 10-15 s.
- Movilidad (guías): Barrier for engage or escape; the Teleport build closes gaps; Mega form gains movement speed and lunging attacks. Susceptible to disables.
- Estilo (guías): Durable melee brawler that builds its gauge with standard attacks, then Mega Evolves to dominate fights, keeping targets disabled with Future Sight or Psystrike.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but Game8 rates Jungle 5 stars (lanes 4) and it hoards Aeos energy and levels, so it competes for jungle resources.
- Torneos (ponderado, semivida 180 días): 17.6 partidas · victoria 47.9 % · presencia 6 % · fuerza (percentil) 0.503
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/418658

## Mewtwo Y

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 3 · T 0 · S 1 · C 96 · B 0; 208.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — Mixed: Game8 lists early-game attack damage as a weakness, while the how-to-play text says it is already strong at the start but peaks at Lv5.
- Dependencia del farmeo (guías): alta — Guide says to farm to Lv5, hold 25+ Aeos energy for Mega Evolution, and take the orange buff; listed strength: excels in the late game.
- Picos (guías): Lv5: Mega Evolution available (Sp. Atk, attack speed, AoE slowing attacks while Mega); late-game scaling.
- Movilidad (guías): Barrier to engage or escape, plus extra movement speed while Mega. Low durability.
- Estilo (guías): Ranged hyper-carry that ramps attack speed with standard attacks and Mega Evolves to shred groups with splash attacks.
- ¿El rol oficial engaña? (guías) Sí — Attacker by label, but Game8 rates Jungle 5 stars and wants farm, Aeos energy and the orange buff, like a jungle carry.
- Torneos (ponderado, semivida 180 días): 94.4 partidas · victoria 51.1 % · presencia 29.3 % · fuerza (percentil) 0.65
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/421807

## Miraidon

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 3 · T 0 · S 0 · C 97 · B 0; 274 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 lists a strong initial moveset; guide says to get aggressive early with long-range Thunder Shock and Thunder Wave.
- Dependencia del farmeo (guías): sin dato — Not stated; Electric Terrain needs 10-40 held Aeos energy to expand.
- Movilidad (guías): Some mobility via Electro Drift (two charges to dash in and out); low durability.
- Estilo (guías): Long-range burst caster (Charge Beam + Thunder) from the back line, or a dash-in Electro Drift build that plays like a Speedster; Electric Terrain buffs allies' damage.
- ¿El rol oficial engaña? (guías) No — Ranged Attacker in the Charge Beam build; the Electro Drift build is said to be best in the jungle and Speedster-like.
- Torneos (ponderado, semivida 180 días): 121.1 partidas · victoria 51.7 % · presencia 40.8 % · fuerza (percentil) 0.813
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/445983

## Moltres

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 28 · T 5 · S 1 · C 0 · B 65; 26.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — GameWith rates early 3/3 and calls it fairly strong from the start in any lane, though its very first levels are modest until Heat Wave at Lv5. Game8 gives no early verdict.
- Dependencia del farmeo (guías): media — Both guides rate jungle highest (Game8 5 stars; GameWith calls it the top pick so it reaches Lv5 fast), but GameWith also rates both lanes 3/3 and its wild-clear speed 4/5.
- Picos (guías): Lv5 Heat Wave sharply raises its damage and durability (GameWith).
- Movilidad (guías): Very slow movement speed (a Game8 weakness). Sky Attack is its dive/initiation tool and raises its defences per enemy hit, and boosted-attack hits instantly refresh a move. Susceptible to disables.
- Estilo (guías): Melee diver that cycles boosted attacks to reset moves, fills burn counters before Incinerate/Heat Wave, and opens fights with Firebird Inferno.
- ¿El rol oficial engaña? (guías) No — Plays as a diving All-Rounder; the guides lean jungle but it is lane-flexible.
- Torneos (ponderado, semivida 180 días): 18.2 partidas · victoria 58.7 % · presencia 35.2 % · fuerza (percentil) 0.617
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/585933 · https://gamewith.jp/pokemon-unite/article/show/548107

## Morpeko

- Rol oficial: **Ágil** · juega de: **Jungla** (J 69 · T 2 · S 1 · C 0 · B 28; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — GameWith rates early 3/3 but says it is weak until Lv5, so it should avoid contested lanes. Game8's lane guide waits until Lv7 to get aggressive.
- Dependencia del farmeo (guías): alta — Both guides want it in the jungle (Game8 5 stars; GameWith 3/3) so it reaches its Lv5 move upgrade fast.
- Picos (guías): GameWith: Lv5, Lv7 and Lv9 (Unite); at Lv13 the attack after Assurance always crits.
- Movilidad (guías): High: Spark's follow-up leap (can also be used off wild Pokemon to escape), Hangry Mode speed, and form switches reset cooldowns. It has no Unstoppable except its Unite, which passes through walls.
- Estilo (guías): Explosive jungle assassin that juggles Full Belly and Hangry forms for cooldown resets; Spark into Assurance combos burst squishy targets. GameWith notes a 10/13 nerf to Spark and Assurance.
- ¿El rol oficial engaña? (guías) No — Jungle burst Speedster as labelled.
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.333
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/618271 · https://gamewith.jp/pokemon-unite/article/show/574624

## Palkia

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 17 · T 10 · S 19 · C 0 · B 55; 7.6 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — GameWith: its early lane fights are strong; boosted-attack stuns and healing let it look for KOs early, depending on its lane partner (early 3/3).
- Dependencia del farmeo (guías): baja — GameWith says to cede the jungle because it mostly fills support/defender duties. Game8 rates jungle 3 stars.
- Picos (guías): The Unite Multi Dimensional Rend (Lv9 per Game8's jungle note) grants Invincible and resets other cooldowns at 4 stacks. GameWith gives it about a 30 s Unite cooldown.
- Movilidad (guías): Slow base movement speed (a Game8 weakness). The Unite's invincibility lets it reposition; no dash is noted.
- Estilo (guías): Durable but clunky combo fighter that stacks Pressure and Aura Sphere marks for bonus damage and healing. GameWith says it rarely carries alone and is mostly used to soak enemy cooldowns and enable teammates.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but GameWith says it is mostly picked for a support role and Game8 calls its damage underwhelming: it plays as a durable utility frontliner, not a carry.
- Torneos (ponderado, semivida 180 días): 6.3 partidas · victoria 46 % · presencia 12.4 % · fuerza (percentil) 0.522
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/611242 · https://gamewith.jp/pokemon-unite/article/show/567932

## Pikachu

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 10 · T 1 · S 4 · C 86 · B 0; 67 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: one of the best early-game kits thanks to stuns and quick damage; can get easy knockouts, though it should still farm first.
- Dependencia del farmeo (guías): baja — Inferred from Game8: picks its damage move at Lv4 and is strong early; no warning about needing farm. Fast Unite recharge.
- Picos (guías): Does not evolve. Game8: chooses Thunder or Electro Ball at Lv4; fast Unite (Thunderstorm) recharge.
- Movilidad (guías): No mobility moves (listed weakness); kites from long range and relies on stuns (Electroweb, Volt Tackle/Thunderbolt). Volt Tackle charges in but exposes it; Unite gives a brief invulnerable escape window.
- Estilo (guías): Long-range burst mage that stuns and pokes from max range in a side lane.
- ¿El rol oficial engaña? (guías) No — Attacker label matches a fragile, immobile ranged lane carry.
- Torneos (ponderado, semivida 180 días): 18.9 partidas · victoria 48.9 % · presencia 5.4 % · fuerza (percentil) 0.288
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335464

## Psyduck

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 0 · T 27 · S 71 · C 2 · B 0; 246.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8 lists early scaling as a strength: primary moves at Lv4 and Lv6 let it pressure a lane early, even at Lv4. GameWith rates its early impact 2/3.
- Dependencia del farmeo (guías): baja — Game8 rates jungle 1 star. GameWith says this low-damage support should leave the jungle to Pokemon that need levels and go top or bottom.
- Picos (guías): First primary move at Lv4, second at Lv6 (Game8: rush Lv6). A full Headache gauge empowers its moves and shoves nearby enemies.
- Movilidad (guías): No dash in either guide. It peels with crowd control (Headache shove, Psychic tether-pull, Disable). GameWith rates engage 2/5 and disengage 5/5. Game8 warns it can only move once the Headache effect ends, so it is exposed then.
- Estilo (guías): Bottom-lane disruptor support: sets up Surf with Psychic, tags enemies with Bubble Beam so allies' hits burst them, delays enemy cooldowns with Disable, and uses its Unite to cut enemy damage in objective fights. GameWith adds that it should provide map vision between fights.
- ¿El rol oficial engaña? (guías) No — Plays as a crowd-control Supporter in a lane; neither guide uses it as a damage carry.
- Torneos (ponderado, semivida 180 días): 137.9 partidas · victoria 55.2 % · presencia 64.4 % · fuerza (percentil) 0.843
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/483949 · https://gamewith.jp/pokemon-unite/article/show/460725

## Quaquaval

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 16 · T 2 · S 1 · C 0 · B 82; 19.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — GameWith: its early game is excellent for a two-stage evolution thanks to an early shield move and good damage (early 3/3), but it falls short from mid game onward.
- Dependencia del farmeo (guías): baja — GameWith rates top 3/3 and jungle 2/3; Game8 rates all lanes 4-5 stars. Neither guide ties it to farm.
- Picos (guías): Quaxwell at Lv5, Quaquaval at Lv7, Unite at Lv9 (GameWith). GameWith notes its damage falls off from mid to late game.
- Movilidad (guías): High: Liquidation is a two-charge dash (engage, escape, shield/heal), and the Unite Carnival Splash pulls in and stuns. Prone to disables.
- Estilo (guías): Mobile melee bruiser that fills its vibe gauge to trigger Spinning Edge (damage or shield depending on which move maxed it) and starts fights with Carnival Splash.
- ¿El rol oficial engaña? (guías) No — Mobile melee All-Rounder that peaks early.
- Torneos (ponderado, semivida 180 días): 16.3 partidas · victoria 47.2 % · presencia 27.2 % · fuerza (percentil) 0.46
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/605742 · https://gamewith.jp/pokemon-unite/article/show/563579

## Sableye

- Rol oficial: **Apoyo** · juega de: **Apoyo** (J 3 · T 7 · S 87 · C 0 · B 3; 21.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Guide says its initial moveset (Thief, Astonish) is disruptive enough to stifle the opponent's early game.
- Dependencia del farmeo (guías): baja — Its disruptive tools come from the starting kit; guide notes it may play passively and help teammates farm early.
- Movilidad (guías): High only while in stealth (Shadow Sneak gives speed and instant invisibility); Knock Off is a dash. Poor HP and out-of-combat speed when revealed.
- Estilo (guías): Stealth disruptor: scouts and gives vision, steals Aeos energy with Thief, slows and stuns, and baits enemies; it has no heals or shields.
- ¿El rol oficial engaña? (guías) No — Supporter as a disruptor and scout, not a healer (Game8 notes it has no heals or shields).
- Torneos (ponderado, semivida 180 días): 7.7 partidas · victoria 49.2 % · presencia 3.6 % · fuerza (percentil) 0.199
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/396577

## Sirfetch'd

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 20 · T 7 · S 3 · C 0 · B 70; 69.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — Game8: its starting moves are great for early fights, and Dual Wingbeat farms well and pressures lanes early. GameWith: fairly strong from the start, best in top.
- Dependencia del farmeo (guías): baja — GameWith says the jungle would level it fast but its combat power is not enough there, so it should leave it to others. Game8 rates jungle 3 stars.
- Picos (guías): Evolves at Lv5. Game8's jungle note targets the Lv9 Unite by about 7 minutes. Steadfast crit stacks build during fights.
- Movilidad (guías): High via dash moves (Game8): Quick Attack dash with a shield, Detect parry then dash, Brutal Swing teleport-to-shield, and a dashing Unite. GameWith notes Detect's brief invulnerability.
- Estilo (guías): Crit-based frontline duelist: opens with Detect or Brutal Swing to activate the Steadfast shield, then bursts with Leaf Blade or Fury Cutter. The Unite dash initiates fights.
- ¿El rol oficial engaña? (guías) No — Melee brawler-initiator consistent with All-Rounder.
- Torneos (ponderado, semivida 180 días): 50.7 partidas · victoria 55.2 % · presencia 67.2 % · fuerza (percentil) 0.953
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/576652 · https://gamewith.jp/pokemon-unite/article/show/541336

## Skeledirge

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 23 · T 2 · S 2 · C 74 · B 0; 4.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: fairly strong from the start despite being a two-stage evolution, so it levels steadily early (early 3/3); it wins early wild-Pokemon contests in bottom lane.
- Dependencia del farmeo (guías): baja — GameWith says it lacks the power to drive the game from the jungle. Game8 rates jungle 3 stars vs 5 for both lanes.
- Picos (guías): Crocalor at Lv5, Skeledirge at Lv7. Game8's jungle note aims for the Lv9 Unite Rousing Symphony (global range) by about 7 minutes.
- Movilidad (guías): None outside battle items (Game8). Snarl's fear is its self-peel.
- Estilo (guías): Backline artillery: long-range Hyper Voice pokes, Snarl to escape divers, and a global-range Unite that buffs allies and can snipe low-HP foes or objectives such as Rayquaza.
- ¿El rol oficial engaña? (guías) No — Immobile ranged Attacker.
- Torneos (ponderado, semivida 180 días): 3.5 partidas · victoria 51.5 % · presencia 10.2 % · fuerza (percentil) 0.45
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/603364 · https://gamewith.jp/pokemon-unite/article/show/562301

## Slowbro

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 1 · T 93 · S 5 · C 2 · B 0; 177.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 0
- Inicio de partida (guías): normal — Game8: use the initial moveset (charged Water Gun to secure/steal wild Pokemon, Slack Off) to get the upper hand in lane; listed weaknesses are low damage and low HP for a Defender.
- Dependencia del farmeo (guías): baja — Inferred from Game8: its job is protecting the team's damage dealers rather than farming; evolves early (Lv4) and the guide gives no farm-priority advice.
- Picos (guías): Evolves Lv4 (Slowpoke -> Slowbro). Unite Slowbeam locks down a carry even through Unstoppable.
- Movilidad (guías): No dashes; low mobility. Game8 suggests Eject Button to get in range for Slowbeam.
- Estilo (guías): Peel-oriented Defender that stays next to carries, disables divers with Surf/Telekinesis and Slowbeam, and sustains with Amnesia.
- ¿El rol oficial engaña? (guías) No — Defender label fits, but it is a peel/support tank with low HP and damage rather than an engage tank.
- Torneos (ponderado, semivida 180 días): 59.5 partidas · victoria 50.4 % · presencia 20.4 % · fuerza (percentil) 0.694
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335474 · https://www.dittobase.com/unite/patch-notes/echoes-of-aeos-patch-notes

## Snorlax

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 0 · T 97 · S 1 · C 0 · B 2; 363.5 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 lists a strong early-game presence; advises using Tackle for early knockouts and its slowing boosted attacks while other Pokemon are still frail.
- Dependencia del farmeo (guías): baja — Inferred from Game8: its job all game is escorting damage dealers and tanking; it does not evolve and the guide gives no farm-priority advice.
- Picos (guías): Does not evolve. Strong from the start per Game8.
- Movilidad (guías): Low mobility (listed weakness). Heavy Slam can leap walls or escape; Gluttony gives movement speed (e.g. to steal berries).
- Estilo (guías): Frontline crowd-control tank that zones with Block, slams onto targets and soaks damage for its carries.
- ¿El rol oficial engaña? (guías) No — Defender label matches.
- Torneos (ponderado, semivida 180 días): 170.6 partidas · victoria 45.9 % · presencia 53.1 % · fuerza (percentil) 0.496
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335466

## Sylveon

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 24 · T 1 · S 3 · C 72 · B 0; 50.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 1
- Inicio de partida (guías): fuerte — Game8 strength: great early and late game scaling; Lv4 first move is an early power spike set up with Baby-Doll Eyes.
- Dependencia del farmeo (guías): media — Game8: focus on farming at the start to hit Lv4 as soon as possible; scales into the late game.
- Picos (guías): Evolves Lv4 (Eevee -> Sylveon) and gets its first move then (Game8 calls it an early spike).
- Movilidad (guías): Mystical Fire is the mobility pick for roaming; Unite Fairy Frolic has an invulnerability window and can leap walls to flank or escape.
- Estilo (guías): Pixilate-stacking mage that either roams with Mystical Fire or deals consistent teamfight damage with Hyper Voice.
- ¿El rol oficial engaña? (guías) No — Attacker label fits a side-lane mage.
- Torneos (ponderado, semivida 180 días): 11.5 partidas · victoria 50.8 % · presencia 2.8 % · fuerza (percentil) 0.322
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/342821

## Talonflame

- Rol oficial: **Ágil** · juega de: **Jungla** (J 83 · T 0 · S 2 · C 0 · B 15; 105.3 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 4
- Inicio de partida (guías): débil — Game8: play safe until Lv7, when Brave Bird or Fly makes it truly shine; Acrobatics + Peck is only a modest early gank combo.
- Dependencia del farmeo (guías): alta — Game8: reach Lv7 as fast as possible; take the jungle for uncontested farming. Its main (Burst) build is jungle-only; a Scorer build for side lanes is listed as secondary.
- Picos (guías): Fletchinder Lv5, Talonflame Lv7; Game8 says Lv7 (Brave Bird / Fly) is the spike.
- Movilidad (guías): Very high: an arsenal of dashes (Acrobatics, Flame Charge, Aerial Ace), Fly as both burst and escape over walls, Brave Bird for long-distance dives. Extremely fragile and gets punished when moves miss.
- Estilo (guías): Fragile diving assassin that farms the jungle to Lv7, then dives backlines to pick off targets; can also sneak goals with scoring items.
- ¿El rol oficial engaña? (guías) No — Speedster label matches: a farm-hungry jungle assassin.
- Torneos (ponderado, semivida 180 días): 54.3 partidas · victoria 50.7 % · presencia 15.1 % · fuerza (percentil) 0.448
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335470

## Tinkaton

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 19 · T 4 · S 1 · C 0 · B 75; 3.9 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — GameWith rates early impact 1/3 (late game 3/3) and says its early performance is not high. Game8 advises poking with Fairy Wind/Rock Smash before Lv5 without overextending so it does not fall behind in levels.
- Dependencia del farmeo (guías): media — Its scaling comes from Mold Breaker stacks (up to 60) earned by hitting enemy Pokemon, not from camps. GameWith says jungle can rush its Lv5 move and Unite but assigns it to top lane.
- Picos (guías): GameWith: big jumps at Lv5 (second move upgrade), Lv7 (first move upgrade) and Lv9 (Unite). Game8: Rock Smash, Gigaton Hammer and Smack Down improve at 20/40/60 Mold Breaker stacks.
- Movilidad (guías): Limited (GameWith: mobility not high). Gigaton Hammer gives Unstoppable while charging. At max stacks Smack Down gets very long range. The Unite Kiss Bliss Kaboom is a sure-hit stun to engage.
- Estilo (guías): Durable top-lane bruiser that builds Mold Breaker stacks off enemies, heals through boosted attacks, debuffs with Ice Hammer or Thief and opens fights with its Unite stun. It is strongest late.
- ¿El rol oficial engaña? (guías) No — Frontline damage-and-disruption kit matches All-Rounder; it is a slow-scaling one.
- Torneos (ponderado, semivida 180 días): 1.6 partidas · victoria — % · presencia 0.5 % · fuerza (percentil) 0.467
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/486311 · https://gamewith.jp/pokemon-unite/article/show/474881

## Toxtricity

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 32 · T 3 · S 2 · C 63 · B 0; 0 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: strong early damage trades from range (early 3/3), best in bottom lane. Game8 lists fast attack speed and high Sp. Atk damage as strengths.
- Dependencia del farmeo (guías): baja — GameWith says its combat power at Lv5 is not high, which lowers its jungle suitability, and assigns it to bottom (though it rates its wild-clear speed 5/5).
- Picos (guías): GameWith: Lv5, Lv7 and Lv9 (Unite Venom Distortion).
- Movilidad (guías): Low mobility and fragile (Game8). Electric-timbre Shift Gear gives a burst of speed, and Overdrive's stun is its self-defence.
- Estilo (guías): Ranged basic-attack DPS that swaps timbres: Poison for attack speed and stacking poison in duels, Electric for range, speed and kiting. Shift Gear resets Overdrive's cooldown.
- ¿El rol oficial engaña? (guías) No — Ranged Attacker; Game8 rates top lane highest, GameWith bottom.
- Torneos (ponderado, semivida 180 días): 0 partidas · victoria — % · presencia — % · fuerza (percentil) 0.667
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/624955 · https://gamewith.jp/pokemon-unite/article/show/577395

## Trevenant

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 1 · T 83 · S 4 · C 0 · B 11; 168.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 1
- Inicio de partida (guías): débil — Game8 weakness: low damage in the early game; Branch Poke is its early tool for flanking, retreating and healing on groups.
- Dependencia del farmeo (guías): baja — Inferred from Game8: a lane Defender (jungle 2 stars) that wins through sustain; next damage upgrades arrive at Lv7 but the guide gives no farm-priority advice.
- Picos (guías): Evolves Lv5 (Phantump -> Trevenant). Game8 mentions its damaging move upgrades at Lv7.
- Movilidad (guías): Low mobility (listed weakness); Branch Poke gives some mobility early and gap-closing later; Horn Leech shoves/stuns slippery targets.
- Estilo (guías): Self-sustaining frontline tank-bruiser that initiates without a supporter, trading HP (Curse, Wood Hammer recoil) and healing it back.
- ¿El rol oficial engaña? (guías) No — Defender label fits; Game8 says it plays more like a self-healing bruiser that initiates fights.
- Torneos (ponderado, semivida 180 días): 59.4 partidas · victoria 51.7 % · presencia 15.3 % · fuerza (percentil) 0.632
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/354161

## Tsareena

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 22 · T 8 · S 0 · C 0 · B 70; 111.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 4, Nv 6 · opciones de desplazamiento: 3
- Inicio de partida (guías): débil — Game8: avoid fights early and focus on leveling, since Queenly Majesty and the primary moveset only come online at Lv6.
- Dependencia del farmeo (guías): alta — Game8: go straight to the jungle at the start to level up safely and quickly to its power spike.
- Picos (guías): Steenee Lv4, Tsareena Lv6; Game8: aggressive from Lv6, even more threatening at Lv9 with its Unite. (The guide also mentions Lv5 for primary damage moves, so it is slightly inconsistent.)
- Movilidad (guías): Not detailed; Grassy Glide repositions targets and Trop Kick slows. Weak to crowd control and less durable than other All-Rounders; Unite is a strong single-target disable for initiating.
- Estilo (guías): Self-healing melee skirmisher that chains Queenly Majesty extra activations (Stomp or Triple Axel) to sustain while bursting targets.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label but Game8 rates jungle 5 stars and says to go straight to the jungle; it plays as a farm-hungry jungler.
- Torneos (ponderado, semivida 180 días): 44.5 partidas · victoria 53.1 % · presencia 20.1 % · fuerza (percentil) 0.806
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/351769

## Typhlosion

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 47 · T 2 · S 1 · C 50 · B 0; 13 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — GameWith's route notes say it is weak until Lv5 (hence jungle), yet its phase table rates early 3/3. Game8 gives no early verdict.
- Dependencia del farmeo (guías): media — GameWith assigns it to the jungle to reach its Lv5 move quickly. Game8 instead rates top and bottom 5 stars and jungle 4.
- Picos (guías): Quilava at Lv5 (second move upgrade per GameWith), Typhlosion at Lv7. Game8's jungle route targets the Lv9 Unite by about 7 minutes. Peak Rage empowers every move.
- Movilidad (guías): Flame Wheel is a mobility and survival tool (leap, shield, slow/stun). The Unite Explosive Heat Haze knocks enemies back and makes it untargetable from outside the flames, so it doubles as a disengage.
- Estilo (guías): Mid-range fire DPS that builds to peak Rage before using moves, breathes boosted-attack flame lines through groups, and scatters enemies with Eruption. GameWith calls it a sustained fighter with shields.
- ¿El rol oficial engaña? (guías) No — Attacker as labelled, but it fights closer with shields than a typical backliner, and the guides disagree on jungle vs lanes.
- Torneos (ponderado, semivida 180 días): 10.5 partidas · victoria 52.3 % · presencia 13.7 % · fuerza (percentil) 0.535
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/595445 · https://gamewith.jp/pokemon-unite/article/show/556618

## Tyranitar

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 34 · T 12 · S 4 · C 0 · B 50; 20.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 9 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8 lists slow scaling through the early-to-mid game as its weakness; jungle guide says it 'starts off slow'.
- Dependencia del farmeo (guías): alta — Guide calls it a late-game Pokemon, says to farm every wild Pokemon early, take the jungle, and make reaching Lv9 the main priority.
- Picos (guías): Final evolution at Lv9 brings Sand Stream and its next move upgrades; guide says it relies on Rock Polish through the early-mid game.
- Movilidad (guías): Limited early; later Sand Tomb jumps to a target area, Dark Pulse can be steered, Ancient Power charge adds speed and hindrance resistance.
- Estilo (guías): Late-scaling frontline bruiser that rushes Lv9 in the jungle, then fights head-on with AoE sand damage, executes and stuns.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but the guide treats it as a farm-hungry late-game jungle carry, not a lane bruiser.
- Torneos (ponderado, semivida 180 días): 6.8 partidas · victoria 50 % · presencia 1.9 % · fuerza (percentil) 0.526
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/384983 · https://game8.co/games/Pokemon-UNITE/archives/336449

## Umbreon

- Rol oficial: **Defensivo** · juega de: **Tanque** (J 0 · T 67 · S 28 · C 0 · B 6; 381.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 4 · evoluciones: Nv 4 · opciones de desplazamiento: 1
- Inicio de partida (guías): normal — Guide says it does little at the start and becomes a threat at Lv4; after that, Swift's Boosted Attack reset helps it win early fights.
- Dependencia del farmeo (guías): baja — Its first primary move comes at Lv4, and the guide's build uses Exp. Share to level itself and its lane partner early.
- Picos (guías): Lv4 first primary move (Swift / Fake Tears); listed strength: great scaling.
- Movilidad (guías): Foul Play is a dash that also slows and shoves; Inner Focus grants hindrance immunity and defenses when disabled.
- Estilo (guías): Frontline Defender that heals through Boosted Attacks, traps targets with Mean Look, peels with Foul Play and supports with Wish.
- ¿El rol oficial engaña? (guías) No — Frontline Defender with support tools, though Game8 notes lower durability than other Defenders.
- Torneos (ponderado, semivida 180 días): 148.9 partidas · victoria 50.8 % · presencia 58.7 % · fuerza (percentil) 0.553
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/413312

## Venusaur

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 40 · T 2 · S 0 · C 57 · B 0; 76.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5, Nv 7 · opciones de desplazamiento: 0
- Inicio de partida (guías): débil — Game8 lists a tedious early game as a weakness; advises playing safe and focusing on leveling until Lv7 (Razor Leaf is its early tool).
- Dependencia del farmeo (guías): alta — Game8: power spike only at Lv7 when both primary moves are learned. Giga Drain/Petal Dance builds can jungle to reach Lv7 quickly; Sludge Bomb/Solar Beam builds should take a lane.
- Picos (guías): Ivysaur Lv5, Venusaur Lv7; Game8: spike at Lv7.
- Movilidad (guías): No escapes described; low durability. Boosted attacks pull and briefly stun; the Unite (Verdant Anger) is an initiation tool.
- Estilo (guías): Two styles: backline long-range poke (Solar Beam + Sludge Bomb) or frontline sustain brawler (Giga Drain + Petal Dance).
- ¿El rol oficial engaña? (guías) No — Attacker label fits the ranged build; the Giga Drain build plays more like a brawler.
- Torneos (ponderado, semivida 180 días): 24.9 partidas · victoria 45.9 % · presencia 6.2 % · fuerza (percentil) 0.167
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/335472

## Yveltal

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 10 · T 8 · S 8 · C 74 · B 0; 16.8 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: strong from the start, with disables and big damage, and very strong in early lane fights (early 3/3).
- Dependencia del farmeo (guías): baja — GameWith says it cannot drive the game from the jungle and assigns it to bottom. Game8 rates jungle 3 stars.
- Picos (guías): GameWith: Lv5, Lv7 and Lv9 (Unite Lumiere of Demise).
- Movilidad (guías): Low mobility and durability (Game8), and no movement moves (GameWith). Its escape tools are Dark Pulse and its Unite's hindrance resistance; Oblivion Wing heals and shields.
- Estilo (guías): Long-range backline nuker that stacks Dark Aura destruction counters to execute low-HP targets and heal. It maxes counters before Lumiere of Demise in teamfights.
- ¿El rol oficial engaña? (guías) No — Ranged backline Attacker.
- Torneos (ponderado, semivida 180 días): 14.1 partidas · victoria 56.2 % · presencia 35.1 % · fuerza (percentil) 0.636
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/607331 · https://gamewith.jp/pokemon-unite/article/show/565725

## Zacian

- Rol oficial: **Equilibrado** · juega de: **Luchador** (J 17 · T 0 · S 0 · C 0 · B 83; 253.2 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 3
- Inicio de partida (guías): sin dato
- Dependencia del farmeo (guías): media — Strength comes from spending 10 Aeos energy on Intrepid Sword, so it hoards energy rather than scoring; its Metal Claw build is best in the jungle to level quickly. Listed strength: great scaling.
- Movilidad (guías): Agility is an initiation and mobility dash; several moves are Dash type, and X Speed is suggested for extra mobility.
- Estilo (guías): High-damage teamfight carry that boosts one move per Intrepid Sword charge, using separate cooldowns to double-cast; hunts KOs for extra Aeos energy.
- ¿El rol oficial engaña? (guías) Sí — All-Rounder by label, but Game8 rates Jungle 5 stars and it needs Aeos energy and levels, so it competes for jungle resources.
- Torneos (ponderado, semivida 180 días): 119.8 partidas · victoria 50.8 % · presencia 54.7 % · fuerza (percentil) 0.737
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/406091

## Zapdos

- Rol oficial: **Atacante** · juega de: **Tirador/Mago** (J 4 · T 1 · S 9 · C 87 · B 0; 31.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 0
- Inicio de partida (guías): fuerte — GameWith: strong and stable from the start, able to take wild Pokemon and threaten KOs (early 3/3); its bottom-lane note says it wins early wild-Pokemon contests.
- Dependencia del farmeo (guías): baja — Game8 rates top and bottom 5 stars and jungle 3. GameWith assigns it to bottom lane.
- Picos (guías): No evolution and no spike levels given by either guide. Its Unite High-Voltage Siege can break enemy goals, useful before the final 2 minutes (Game8).
- Movilidad (guías): Low mobility and durability (Game8); it must stay behind allies. It can move and attack freely during its Unite.
- Estilo (guías): Backline area-damage dealer: lays electric fields with Static and Thunderbolt, pokes with Zap Cannon fired through those fields, and zones objectives. Its Unite shreds groups and breaks goals.
- ¿El rol oficial engaña? (guías) No — Ranged backline Attacker.
- Torneos (ponderado, semivida 180 días): 21.9 partidas · victoria 45.5 % · presencia 20.3 % · fuerza (percentil) 0.38
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/582262 · https://gamewith.jp/pokemon-unite/article/show/545923

## Zeraora

- Rol oficial: **Ágil** · juega de: **Jungla** (J 68 · T 1 · S 0 · C 0 · B 31; 33.1 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: ninguna · opciones de desplazamiento: 2
- Inicio de partida (guías): débil — Game8 weaknesses: needs to scale into the mid game and its moves take long to learn; avoid direct fights while farming, though early Slash ganks punish overextended laners.
- Dependencia del farmeo (guías): alta — Game8: the jungler role is essential so it can farm uncontested and reach its strong moves fast; its builds are jungle-only.
- Picos (guías): Does not evolve. Game8's how-to says the big spike comes when its damaging moves (Spark / Discharge) arrive at Lv8; note its templated leveling table says Lv5/Lv7, so check unite-db levels.
- Movilidad (guías): Excellent dash combination (Agility, Volt Switch, Spark charges); very hard to catch once it has Spark. Gets picked off if its momentum is stopped.
- Estilo (guías): Mobile jungle diver that farms to its spike, invades the enemy jungle, initiates objectives and bursts squishies (Spark + Wild Charge) or brawls with Discharge.
- ¿El rol oficial engaña? (guías) No — Speedster label matches: jungle-only, farm-dependent diver.
- Torneos (ponderado, semivida 180 días): 12.9 partidas · victoria 47.8 % · presencia 5.3 % · fuerza (percentil) 0.2
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/337594

## Zoroark

- Rol oficial: **Ágil** · juega de: **Jungla** (J 70 · T 0 · S 0 · C 0 · B 30; 86.4 partidas-equipo profesionales ponderadas)
- Pico de poder: nivel 5 · evoluciones: Nv 5 · opciones de desplazamiento: 4
- Inicio de partida (guías): normal — Guide says its starting kit has decent mobility and damage, but low early defenses mean it should farm rather than hunt KOs unless foes overextend.
- Dependencia del farmeo (guías): alta — Guide calls gathering as much EXP as possible early crucial and highly recommends the jungle for uncontested farm.
- Picos (guías): Lv7: power spike with better dash moves and damage.
- Movilidad (guías): Very high: many dashes (Feint Attack resets its other move, Night Slash chains, Shadow Claw/Cut dash mid-air); Illusion disguise grants brief Unstoppable. Otherwise weak to crowd control.
- Estilo (guías): Combo-reliant jungle assassin that uses Illusion to approach unseen and bursts squishy targets, finishing with its Unite Move.
- ¿El rol oficial engaña? (guías) No — Classic Speedster assassin jungler (Jungle 5 stars).
- Torneos (ponderado, semivida 180 días): 31.8 partidas · victoria 51.6 % · presencia 10.9 % · fuerza (percentil) 0.54
- Fuentes: https://game8.co/games/Pokemon-UNITE/archives/394421
