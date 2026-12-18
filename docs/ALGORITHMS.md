# Algorithms

## 1. Random source

`SeededRandom` (`team-generator/SeededRandomGenerator.ts`): cyrb128 hash of the seed string →
sfc32 (32-bit, platform-independent), 12 warm-up draws. Integers by rejection sampling (no modulo
bias); Fisher–Yates shuffle; weighted sampling without replacement by Efraimidis–Spirakis A-Res
(`key = ln(u)/w`). Generation seed = `"<mode>:<seed>"`; reroll/swap derive independent streams
(`…:reroll:<team>:<slot>:<n>`). Seeds are 8 chars from an unambiguous alphabet (crypto source).

## 2. Mode strategies (`team-generator/modes.ts`)

Three modes since 2026-12-15 (owner's decision: the other 17 — Anti-Meta, Tournament Picks,
Forgotten Legends, Meta vs Anti-Meta, Solo <rol> ×5, Fuerza ofensiva, Fortaleza, Velocidad extrema,
Mirror, Protege al Carry, Desafío diario, Draft Challenge, Personalizado — were not used and were
removed; history entries and share links of those modes still open, as Equilibrado). Each mode
returns a **plan**: per-team pool, 5 slot specs (official `roles`, a `functional` role, or
wildcard), optional weight function, objective (`balance` | `random`), candidate count / top-K, a
composition rule (`enforce` | `prefer` | none, see §4) and context.

| Mode        | Pool                                                                                 | Slots                                                      | Objective                    |
| ----------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------- | ---------------------------- |
| Equilibrado | all                                                                                  | **functional**: jungle, tank, support, carry/mage, bruiser | balance 32 / top 4 · enforce |
| Caos total  | all                                                                                  | any                                                        | random                       |
| Meta        | top 4 ranked presence of each functional role (20; top-20 overall without the model) | **functional**, weight √presence + 0.5                     | balance 32 / top 4 · enforce |

The pool is always what is left after the user's bans **and**, during an All-Star series, every
Pokémon of the games already played (§ 10): Meta's ranking is computed on that remaining pool, so
the next favourites of each role step in.

Availability: Meta needs ranked data (≥ 30 rows); every mode needs a feasible pool (≥ 10 distinct,
or ≥ 5 per team with cross-team duplicates).

Composition rule: **enforce** — Equilibrado and Meta; **none** (on purpose) — Caos total. Without
the competitive model (unit-test fixtures) Equilibrado falls back to the official
one-of-each-role template and Meta to `prefer`.

## 3. Candidate construction (`TeamGenerator.buildCandidate`)

1. Place locks at their slots; assign each locked member the most
   specific matching slot spec.
2. Repeatedly fill the open slot with the **fewest legal options** (minimum-remaining-values),
   ties by slot order — scarce roles are never starved by earlier picks.
3. Options = team pool ∩ spec (official roles, or Pokémon that **play** the functional role: primary
   role or membership ≥ 0.4) − own team − (other team unless duplicates allowed). The admitted
   pool per (pool, spec) is memoised. If empty, relax the spec (warning `role-template-relaxed`);
   if still empty → `insufficient-pool` with suggestions.
4. With a composition rule, a **jungle guard** filters the options while filling: a team that
   already has a farm-hungry jungler (jungle membership ≥ 0.5) gets no second one, and a team's last
   open slot goes to someone who can jungle (≥ 0.25) if nobody can yet. It never empties the
   options.
5. Weighted or uniform pick.
   For `balance` objectives, N candidates are scored by the balancer, sorted (stable), and one of the
   top-K is chosen at random: quality without always returning the same teams. Attempt counts are
   fixed per mode (seed-determinism); a 250 ms guard stops pathological cases with a warning.
   With a composition rule, only **acceptable** candidates are ranked (no critical issue; in
   `enforce` also a fit ≥ the 10th percentile of real pro teams). The search continues past N
   (up to 6×N for enforce, 3×N for prefer) only while fewer than top-K acceptable candidates
   exist; if none is found the best candidate is kept with warning `composition-relaxed`.

Reroll keeps the slot's role in templated modes — in functional templates, the functional role
the member plays **in its team** — and, with a composition rule, prefers replacements that leave
the team acceptable. It redraws from the same pool (mirror rerolls both teams). Swap exchanges a
column only if each Pokémon is legal in the destination team's pool.

## 4. Functional roles, composition and balanceScore

### 4.1 Why official roles are not enough

Official labels describe kits, not jobs. Urshifu is an _All-Rounder_ and Talonflame a
_Speedster_, so the old one-of-each-role template happily put both in one team — but both are
farm-hungry junglers that need the jungle to hit their level-5 spike before the first lane
objectives (Altaria/Swablu at 8:50 on Theia Sky Ruins). One of them is starved and the team
snowballs behind. The same happens with every **pseudo-role**: Defenders that play support
(Vaporeon), Supporters that are the team's frontline (Mr. Mime, Wigglytuff), Attackers and
All-Rounders that jungle (Greninja, Glaceon, Scizor, Pawmot, Mimikyu, Ceruledge…). The full list,
with every Pokémon's numbers, is generated in `docs/reports/competitive-model-report.md` and
`docs/research/pokemon-playstyle.md`.

### 4.2 Learning functional roles from every pro game (`scripts/build-competitive-model.ts`)

- **Data**: every Liquipedia game with 5+5 picks since launch — 2,975 games from 86 tournaments,
  2022-01-23 → 2026-09-27 (Liquipedia has no 2021 picks). Each game weighs `0.5^(age/365 days)`.
- **Roles**: jungle (J), tank (T), support (S), carry/mage (C), bruiser (B). Each Pokémon has a
  membership vector θ (sums to 1).
- **Model**: a pro team is a mixture over role compositions π (counts per role, e.g. 1-1-1-1-1);
  P(team) = Σ_compositions π(c) · Σ_assignments consistent with c · Π θ_member(role). EM learns θ
  and π jointly (60 iterations). Learned π: **1-1-1-1-1 in 91.0 %** of pro teams, 1-1-1-0-2 in
  7.8 %, the rest < 1 %.
- **Prior** (8 pseudo-team-games, keeps Pokémon with few pro games sensible): official role (0.4),
  unite-db build labels (0.4: Tank / Support·Protector·Utility·Disrupter / Damage, split by range),
  official stat chart (0.2) for the lane roles; jungle share from Game8 lane stars (J² / ΣL²), and,
  only while pro evidence is thin (fading to 0 at 20 team-games), the guides' recommended lane.
- **Validation** (train ≤ 2025, test = the 600 games of 2026): mean log-likelihood per team
  **−2.340** with learned roles vs −2.655 kit prior only vs −2.668 official roles. Pros avoid
  combining two Pokémon of the same learned role (same-team lift **0.39**) more than two of the
  same official role (0.47). Feeding guide lanes into the prior of well-documented Pokémon made the
  test fit worse (−2.375), which is why guides only count for new releases.

### 4.3 Team composition (`team-balancer/CompositionModel.ts`)

For a 5-Pokémon lineup the model returns:

- **fit** = P(team) / max π (0..1) and **coherence** = percentile of that fit among the 5,950 real
  pro team-games (stored as 41 quantiles) — "more coherent than X % of pro teams";
- the most likely **assignment** (which functional role each member plays _in this team_: a
  jungle/bruiser flex next to a real jungler plays bruiser);
- **issues**: `jungle-conflict` (≥ 2 members with jungle membership ≥ 0.5, critical), `no-jungler`
  (best jungle membership < 0.25, critical), `duplicate-role` (expected count ≥ 1.75 of a lane role),
  `missing-role` (no tank or no support, expected count < 0.3).

### 4.4 balanceScore (`team-balancer/TeamBalancer.ts`)

Similarity heuristic in 0–100, **not a win probability**.

| Component   | Weight | Similarity (0–1)                                                             | Data                              |
| ----------- | -----: | ---------------------------------------------------------------------------- | --------------------------------- |
| Composition |   0.21 | 1 − \|coherence A − coherence B\|                                            | pro compositions (model)          |
| Roles       |   0.13 | 1 − L1(expected functional-role counts)/10 (official labels without a model) | functional roles (model)          |
| Strength    |   0.17 | 1 − min(1, \|mean power A − B\| / 0.30); ranked WR (4 pp) without a model    | ranked WR + pro WR + pro presence |
| Tempo       |   0.09 | 1 − min(1, \|mean early power A − B\| / 0.25)                                | guides + unite-db unlock levels   |
| Matchups    |   0.15 | 1 − min(1, \|counter pressure on A − on B\| / 5)                             | kit rules (counters.json)         |
| Offense     |   0.07 | 1 − min(1, \|Σa − Σb\| / 7.5) on the official Offense rating                 | official chart                    |
| Defense     |   0.06 | same on Endurance                                                            | official chart                    |
| Utility     |   0.06 | same on Support                                                              | official chart                    |
| Mobility    |   0.06 | same on Mobility                                                             | official chart                    |

- **Power** (per Pokémon, 0..1): mean of three percentiles — current ranked win rate (UNITE API),
  pro win rate (half-life 180 days, shrunk to 50 % with 20 pseudo-games, ≥ 3 games) and pro
  presence (picks + bans over games played ≥ 30 days after release, ≥ 30 such games). A missing
  metric counts as the median (0.5).
- **Early power** (per member): guides' early game (strong 0.85 · average 0.6 · weak 0.35), else the
  first move-upgrade level (≤ 3: 0.75, 4: 0.65, 5: 0.55, 6: 0.45, ≥ 7: 0.4). A member with jungle
  membership ≥ 0.5 that this lineup does **not** assign to the jungle is farm-starved: × 0.55
  (high farm dependency, the default), 0.7 (medium) or 0.8 (low). These mappings are heuristics.
- **Matchups** (2026-12-18, owner's request after a Zoroark that faced a wall of counters): the
  draft simulator's kit rules (§ 7: reliable lockdown vs mobile picks, aimed holds, anti-heal vs
  healing, dive vs immobile ranged carries, unstoppable vs heavy CC, poke, lane bullies, peel,
  cleanse; each backed by a verbatim unite-db sentence) precomputed for every pair on default
  builds by `npm run build:counters` into `src/data/counters.json` (102 × 102 bytes, 2.5 KB
  gzipped). Pressure on a team = Σ over its members of how much each opponent counters them;
  the criterion compares both. The leader is the less-countered team. Weight kept under strength
  because the rules describe mechanics and cannot be validated against results with public data.
  Weights tried (2 × 400 spins per mode, tolerance 5): 13 % → share of spins with a pressure gap
  ≥ 2 Balanced 14–15 %, Meta 9 %; **15 % → 11 % and 7 %**; 17 % → 8 % and 5 %. Before: 44–46 %
  and 38 %. Variety (distinct Pokémon, most frequent one's share) and the share of «muy
  equilibrado» labels did not change between the three; the labels did drop from ~65 % to ~36 %
  against the old score, because counter gaps that were invisible before now count.
- **Brake on extreme matchups** (`TeamGenerator.extremeMatchup`): a candidate whose jungler or
  carry is countered by all five opponents with ≥ 2.8 in total (the worst ~5 % of Balanced
  spins before, ~20 % in Meta, whose pool is the 20 most played) is set aside when the search
  found others. With the criterion on, none are left in 300 spins per mode
  (`tests/stats/counters.test.ts`). Chaos total stays random.
- **Threats in the result**: the balance panel's «Cómo juega cada equipo» lists, for each member,
  how many opponents counter it by kit and the two strongest, worded and sourced like the draft
  simulator (move + unite-db sentence). The draft data loads only when the panel opens.
- **Critical cap**: if exactly one team has a critical issue (two junglers, or none), the score is
  capped at **45** (asymmetric challenge) and the UI says why. Symmetric issues are not capped (the
  matchup is still even).

Team axis sums use per-member means × 5, and a component counts only if ≥ 4 members per team have
data. Missing components are **dropped and weights renormalised** (missing data never penalises).
Labels: ≥ 85 muy equilibrado · ≥ 70 equilibrado · ≥ 50 moderado · < 50 desafío asimétrico. The UI
shows the label, per-criterion levels and a «Cómo juega cada equipo» section (role each member
plays, coherence percentile, issues). Results per mode: `docs/reports/statistical-report.md`.

## 5. Spin choreography (`animation-engine/timeline.ts`)

Cinematic (4.5 s): reels start 0.14–0.26 s (activation 0–0.3 s); accelerate 0.5 s (ease-in quad);
cruise ~15 cells/s; stops at 2.08 + 0.27·column (+0.11 for orange) → 2.08–3.27 s, never two within
60 ms; deceleration 0.95 s with easeOutBack (c1 = 0.8 → ≤ 0.15-cell mechanical overshoot); reveals
3.32–3.97 s (purple row sweep, then orange); team chords; `spin:complete` at 4.02 s; controls at
4.5 s. Fast: 1.8 s. Instant: 0 s. Reduced motion: fades 0.45–1.4 s, no travel. Reroll: one reel,
fast profile (~1 s).
Per reel, `distance` (integer cells) is solved from the profile so the reel lands exactly on its
target cell: `V = D / (accel/3 + cruise + decel/(c1+3))`; velocity is continuous at every joint
(unit-tested). Ticks = integer-cell crossings of the longest-running reel, ≥ 55 ms apart, so the
pulse slows naturally while decelerating.

## 6. Audio scheduling (`audio-engine/AudioEngine.ts`)

After a gesture unlocks the AudioContext, `t0` is fixed and the whole timeline is scheduled at once:
`when = perfToContext(t0 + at + visualLatency)`, where `perfToContext` uses
`getOutputTimestamp()` (output-latency aware) and `visualLatency` ≈ one frame. Master chain:
gain → DynamicsCompressor (limiter). Each spin has its own bus so skip/cancel/mute fade it in
40 ms and stop every pending source. Tonal material is D-major pentatonic so overlapping stops and
reveals never clash. Measured offset: `docs/reports/av-sync-report.md`.

## 7. Tournament draft and counterpicks (`features/draft/engine.ts`)

Data: `scripts/build-draft-data.ts` → `src/data/draft-data.json` (report:
`docs/reports/draft-model-report.md`). Order: ban phase (3 per team in the Aeos Crown 2027
qualifiers), then Draft Pick 1-2-2-2-2-1; All-Star Draft locks the 10 Pokémon of every game for
both teams for the rest of the series.

**Score of a candidate for a side** (sum of log-scale terms):

| Term      | Source                                                         | Formula                                                                                                                                      |
| --------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| prior     | Liquipedia picks, half-life 240 d, tier weights 1 / 0.85 / 0.7 | ln(pick share among post-release pro teams, shrunk with 20 pseudo team-games towards 5/102); ×1.15 buffed / ×0.87 nerfed in the latest patch |
| contest   | Liquipedia ban rate                                            | (1, .6, .6, .3, .3, 0…)[pick number] · ln(1 + 3·ban rate): early picks secure contested Pokémon                                              |
| role      | competitive model (functional roles)                           | 2 · ln(membership in the best still-open role); × 0.35 for a second jungler                                                                  |
| syn       | same-team lift, stratified by half-year, smoothed (K = 3)      | 1 · Σ ln lift(ally, candidate)                                                                                                               |
| answer    | opposite-team lift ("pros field B against A")                  | 0.75 · Σ ln lift(enemy → candidate)                                                                                                          |
| kit       | unite-db move text, annotated with quotes                      | 0.9 · Σ rule values (below)                                                                                                                  |
| objective | thermometer axes of the chosen moveset                         | 0.15 · mean of the axes the 2:00 legendary rewards                                                                                           |

Kit rules (candidate vs each opposing pick; the move and its unite-db sentence travel with the
reason): reliable lockdown (**targeted** CC ≥ 0.5 s from an upgrade) vs a mobile pick, and a weaker rule for strong holds that must be aimed (binds, traps, sleeps, freezes or ≥ 1 s CC);
anti-heal vs ally/self healing; dive (mobility + offense ≥ 3.5) vs an immobile ranged carry;
self-unstoppable vs a high-CC kit; ranged poke vs an immobile melee; early-strong vs a late scaler
(lane denial); ally shields/heals vs a mobile burst threat; ally cleanse vs heavy CC.

**Categories**: _safe_ = best of the top 8 by total − 0.6 · exposure (strength of the other side's
two best answers after the pick); _counter_ = kit + answer + 0.35 · (prior + role) — before the
opponent has picked it becomes _flex_: total + 0.4 · (flexibility − 2); _deny_ = the other side's
2 · syn + 0.5 · (prior + role + contest), among picks that also fit us (role fit ≥ 0.25). The
double-pick combo is greedy (counter first, then the best pick with it added). _Likely answers_ =
the other side's top 15 re-ranked by total + answer + kit.

**Flexibility** = roles with membership ≥ 0.15 + 1.5 · largest L1 distance between the moveset
profiles + 0.5 · (lane kinds − 1).

**Thermometer**: per moveset, roster-normalised to the 90th percentile — burst (official offense +
execute), sustain (endurance + self/ally shields, heals, unstoppable, cleanse), CC (Σ seconds ×
delivery weight × cooldown factor + slows), mobility (official mobility + dashes), securing
(offense + execute/wild bonus + jungle membership). A full team is read as a percentile of pro
teams since June 2025.

**Validation.** Roles are re-learned from the training games only (`learnRoles`), and the weights were
chosen on an earlier validation window (2025-09 → 2026-02, `scripts/tune-draft-weights.ts`), never on
the test window (≥ 2026-03-01, 382 games). On the test the engine ranks a pro team's hidden 5th pick
in its top 5 **42.8 %** of the time vs 18.7 % for popularity alone. Predicting the opponent's answer
barely beats popularity (17.6 % vs 16.4 % per pick): the UI presents it as possibilities. Matchup win
rates reach 49 % winner accuracy (chance), so they are not used. The kit rules can't be tested against
results with public data. An early version of this section reported 42.8 % with roles learned from all
games (a leak) and weights picked on the test; the clean protocol is the one above.

## 8. Competitive teams and coach (`features/teams`)

**Finder** (`finder.ts`, in a Web Worker). Every role-valid team is considered: for each composition
real pro teams use (1-1-1-1-1 in 91 % of them, plus 1-1-1-0-2 and a few rare ones), every assignment of
Pokémon to slots with membership ≥ 0.2 (locked picks: ≥ 0.02). The additive score is

`2 · Σ ln role + 0.25 · Σ ln prior + 2.5 · Σ ln pair lift + ln composition share + style + objective + answers to the opponent`

and an **admissible branch-and-bound** discards only subtrees that cannot beat the 3,000 best kept, so
the result is exact for that score (unit-tested against brute force, with and without locked picks).
Typical size: ≈ 59 million slot assignments, 12 million complete teams scored one by one in ≈ 2 s;
with one locked pick, 0.2–1.6 s. A second pass re-ranks the best 3,000 by what is not additive:
weak axes (percentile < 25 vs pro teams), one damage type, and the solo-top score of the top laner.
Shown teams differ in at least two members.

Weights role / prior / syn were chosen on 2025-09 → 2026-02 only. **Test (≥ 2026-03-01, 764 pro
teams):** a real team ranks in the **58.6** percentile among 60 random role-valid teams drawn by
popularity (50 = chance; popularity alone 52.3). Against uniformly random teams it ranks 83.4 —
**below** popularity's 89.7. Winner accuracy of the score difference: 48.2 % (chance). So the score
recognises pro-like teams modestly, and **does not predict who wins**. Style, objective, balance and
solo-top nudges are not validated. The percentile of the score itself is not shown (a search maximises
it, so every result sits at the top).

**Solo top** (`top.ts`): Game8 Top stars, official endurance + self-sustain, escapes, hard CC, early
game; two profiles (hold / pressure), scaled by tank + bruiser membership (guides warn against a lone
carry). A transparent heuristic: no public data says which lane each pro Pokémon played, so it is not
validated.

**Coach** (`coach.ts`). Missions (engage, front, damage, peel, secure) are assigned to the five members
by brute force over kit and role features. The fight script orders them; the playbook gives each
member's job, lane, entry, targets, Unite, avoid and duo notes. Every note carries its origin: kit
(the unite-db sentence), guide (pre-patch research), data (pro games) or principle (general
reasoning, not a sourced fact). The Buzzwole guide is curated; its kit quotes are tested verbatim
against unite-db.

**Data fix found while building this**: unite-db lists the two upgrades of a build in either order;
the builder used to require Move 1 first and silently dropped 62 of 269 builds (21 Pokémon), giving
them generic movesets and losing their items. It now identifies each upgrade by its slot, expands
single-upgrade builds and uses "items only" builds for every combination.

## 9. Tournament clips (`features/clips`)

The coach shows real plays instead of long text. A clip is a video id, two marks and our own description
of a stretch of an official 2026 broadcast (`docs/research/clips`, method and limits in its README);
nothing is downloaded or re-hosted.

- **Build** (`scripts/build-clips.ts`): validates the format, checks the line-up of each game against
  Liquipedia (a contradiction drops the clip; a game that is not listed is kept as "seen in the
  broadcast") and asks YouTube's oEmbed whether each video is still public and embeddable.
- **Selection** (`select.ts`, pure): the clips of a Pokémon ordered by closeness to the wanted mission,
  then confidence, then event level (Worlds first); mistakes always last. For the lone top, lane clips
  come right after the mission. A Pokémon without clips shows somebody else doing the same mission,
  labelled as such.
- **Player** (`components/clips`): a still poster until it is pressed (no third-party request before
  that), then a `youtube-nocookie.com` frame driven with the player's postMessage protocol, without
  loading any third-party script. It keeps playback inside the stretch (loop or stop), with 0.25× / 0.5×
  speed and jumps to each described moment. Only one clip plays at a time.
- **Starting**: about one start in eight gets stuck on YouTube's side (12 of 92 in a windowless Chrome; the player
  polls for media that never comes, for over a minute). A new player fixes it, so a try that has not
  started in 6 s is opened again (then 8 s and 10 s); after three tries the page offers to retry. In the
  six stalls studied, the first new player started five and the second the other one.
- **Refusals**: the error says what happened: the page's address is numeric (YouTube refuses many
  broadcasts there, error 150), the broadcast cannot be embedded, or the video is gone.

## 10. Best-of-3 series with the All-Star Draft rule (`features/series`, 2026-12-15)

Rule of the Aeos Crown 2027 LATAM South qualifiers (Dec 12–13, 2026): every game's 10 Pokémon
become unavailable to **both** teams for the rest of the series. The site cannot know who won a
custom match, so the players report it (`¿Quién ganó la partida N?`); the lineup on screen at that
moment is recorded. The next game's generation adds every recorded Pokémon to the bans
(`seriesExclusions` → `optionsFromSettings`), so the result is still computed before the
animation and the machine only reveals it. The series ends at 2 wins or after 3 games; a new spin
after that opens a new series. Locks are cleared when a game is recorded. State is persisted
(`unitespin:v1:series`) and hydrated in an effect. Inspired by the rules that change during a
match in _Drunken Goddess Reflux_ (docs/research/drunken-goddess-mechanics.md, proposal 1).

Tested (tests/unit/series.test.ts): 25 three-game series per mode on the real catalog — no
Pokémon repeated anywhere in a series, and Equilibrado / Meta still field one jungler, tank,
support, carry and bruiser per team in game 3 (30 of 102 Pokémon used by then).
