# CLAUDE.md — UNITE Spin

Persistent instructions for future sessions. Read this first, then `TASKS.md`.

## What this is

UNITE Spin: an unofficial, community-made web app that generates two 5-Pokémon teams for
Pokémon UNITE custom matches through a 10-reel vertical slot machine. No accounts, no backend, no
forms. Spanish (default prerender) + English.

**Pages (2026-12-11, owner's request: "no longer a landing")**: `/` holds only the mode stage and the
machine, usable the moment it opens; `/equipos/` (competitive teams + coach + clips) and `/draft/`
(tournament draft) are pages of their own. Each is its own HTML + entry (`index.html`,
`equipos/index.html`, `draft/index.html` → `src/main.tsx`, `src/pages/*-main.tsx`), prerendered by
`scripts/prerender.ts`. Routes: `src/pages/routes.ts`; old `/#equipos` and `/#draft` links redirect.
Don't add sections below the machine: new tools get their own page (`SubPage` frame).
`/laboratorio/` is a developer test bench (character rig), built but never linked, noindex, not
prerendered.

## Priorities (in order)

1. UX of pressing **GENERAR EQUIPOS** (memorable, fluid, skippable) 2. correctness 3. visual
   quality 4. audiovisual fluency 5. performance 6. accessibility 7. maintainability 8. scalability
2. healthy retention 10. extras. Never trade the core interaction for a secondary feature.

## Non-negotiables

- **Never invent data.** Unknown ⇒ `null` + documented. Modes whose data is missing disable
  themselves (`modeAvailability`) and say why.
- **Official Pokémon UNITE artwork is included without a redistribution license, by the owner's
  explicit decision (2026-11-26).** Every image must have its source + rights notice recorded
  (`assets-src/pokemon/licenses.json` → catalog `assetSource/assetLicense`); keep the footer notice;
  never add logos. Removal procedure: `ASSET_LICENSES.md`. Emblems remain the
  fallback while artwork decodes. Pipeline: `scripts/fetch-artwork.ts` → `npm run optimize:assets`.
  **Official audio is allowed too, by the owner's decision (2026-12-17)**: record each track's
  source + rights notice in `ASSET_LICENSES.md`, as for the artwork; the owner supplies the file
  (never rip audio from YouTube or other video sites, as with the clips). Claude does not cut,
  remaster or publish third-party copyrighted tracks for the site (2026-12-17): the opening theme
  is to be original or openly licensed.
- The result is computed **before** the animation; the machine only reveals it. Same result at
  every speed / skip.
- Balance is about **functional roles** (how a Pokémon is actually played), not official labels:
  balanced modes never put two farm-hungry junglers (or none) on a team. Don't reintroduce
  official-role templates for balance.
- **Three modes only** (owner, 2026-12-15): Equilibrado, Caos total, Meta. The other 17 were removed
  because nobody used them; old history entries / share links open as Equilibrado
  (`RETIRED_MODE_IDS`, `toModeId`). Don't bring modes back without the owner asking.
- No dark patterns: no streaks, fake scarcity, near-miss signals, coin/casino sounds, forced waits.
- Don't claim a target is met without a measurement (reports live in `docs/reports/`).
- Snapshots in `src/data/meta|tournaments/` are historical: add new periods, never rewrite old ones.

## Commands

```
npm install            npm run dev            npm test            npm run test:stats
npm run build          npm run preview        npm run test:e2e    npm run audit:visual
npm run lint           npm run typecheck      npm run validate:catalog   npm run validate:assets
npm run update:catalog -- --from <roster.json> --version YYYY.MM.DD
npm run update:stats   -- --from <competitive.json> --period YYYY-MM
npm run optimize:assets
npm run update:daily   # Liquipedia + unite-db + UNITE API → history → model → draft → clips → validate → tests
npm run build:draft    # draft priors/synergies/kits → src/data/draft-data.json + draft-model-report.md
npm run build:counters # kit counters between Pokémon → src/data/counters.json (after build:draft)
npm run build:xmas-props # Christmas snowman/reindeer/fir/snow: sculpts and renders public/xmas + src/data/xmas-props.json (~25 min; --draft, --only <what>)
npm run build:xmas-card  # Christmas card: garland, baubles, lettering → public/xmas/card-*, src/data/xmas-lettering.json (~3 min; --draft, --only <what>)
npm run build:flex     # rig flexible zones from each artwork's silhouette → src/data/rig-flex.json
npm run build:clips    # tournament clips → src/data/clips.json + clips-report.md (checks every embed)
npm run check:clips -- --origin http://<name>:8080   # plays them from the published address (--all)
npm run fetch:tournaments | build:tournaments | fetch:unitedb | fetch:ranked | build:model
```

Scripts run with `tsx --tsconfig tsconfig.node.json` (path alias `@/` → `src/`).
Playwright uses the installed Google Chrome (`channel: 'chrome'`); run `npm run build` first.

## Architecture map (details in ARCHITECTURE.md)

- `src/features/team-generator` — seeded RNG, mode strategies (`modes.ts`), `TeamGenerator`
  (generate / reroll / swap / pools), `ConstraintValidator`. Pure TS, tested without a DOM.
- `src/features/team-balancer` — `TeamBalancer` (balanceScore 0–100, heuristic, renormalised) and
  `CompositionModel` (functional roles jungle/tank/support/carry/bruiser learned from every pro
  game; coherence percentile, per-team role assignment, critical issues such as two junglers).
  Data: `src/data/competitive-model.json`, rebuilt by `npm run build:model` from
  `src/data/history/tournament-games.json` (build-time only, never import it at runtime).
  **Matchups** (2026-12-18, owner's request): a «matchups» criterion (15 %) compares the kit-counter
  pressure each team takes, from the draft simulator's kit rules precomputed by
  `npm run build:counters` into `src/data/counters.json` (2.5 KB gzipped; `counters.ts`); the
  generator sets aside lineups whose jungler or carry is countered by all five with ≥ 2.8
  (`EXTREME_RECEIVED`); the balance panel lists each Pokémon's kit threats (`teams/threats.ts`, draft
  data loaded on open). Kit rules describe mechanics, not results: never present them as a win
  prediction. Measurements: docs/ALGORITHMS.md § 4.4, `tests/stats/counters.test.ts`.
- `src/features/animation-engine` — `timeline.ts` (shared timeline + reel kinematics) and
  `AnimationEngine` (state machine, single rAF loop, master clock, skip/cancel/visibility).
- `src/features/audio-engine` — `AudioEngine` + `voices.ts` (synthesised SFX scheduled on the
  AudioContext clock from the same timeline). No recorded music: the opening theme («Baby Bear»,
  CC BY 4.0) was removed at the owner's request (2026-12-18); the synthesised effects are the only
  sound.
- `src/stores` — zustand: `settingsStore` (persisted), `spinStore` (spin controller),
  `libraryStore` (history/favorites/stats), `uiStore` (panels/toasts), `seriesStore` (persisted).
- `src/features/series` + `components/series/SeriesBar.tsx` — best-of-3 **All-Star series**
  (2026-12-15): each game's 10 Pokémon are banned for both teams for the rest of the series (Aeos
  Crown LATAM rule); players report each winner; the next game's bans include every Pokémon played
  (`seriesExclusions` in `optionsFromSettings`). Toggle in the result actions; the series bar shows
  the game and how many Pokémon are banned. `docs/ALGORITHMS.md` § 10.
- `src/components/roulette/PokemonReel.tsx` — imperative reel view: 3 recycled DOM cells,
  transforms only, never React state per frame. `reelEffects.ts` — blur levels + idle GPU
  pre-warm (desktop only; fixes first-spin shader-compile hitches — see performance report).
  Shot-glass layer (2026-12-10, `machine.css`): each card has a face-down glass (`.reel-cap`) that
  PokemonReel lifts when the reel starts and drops just before it lands (imperative, no React
  state); it lifts at the reveal. The mode's rule banner over the machine was removed (owner,
  2026-12-17): the stage's jump opens the spin instead. The team header shows a strength scoreboard (model power, 0–10 each); the strongest pick fires the
  timeline event `pokemon:accent` (edge glow + low hit). Animate transform/opacity only.
- `src/features/character-rig` — **character rig** (2026-12-14, `docs/design/CHARACTER-RIG.md`):
  the Pokémon on the reels and the stage's centre Pokémon breathe, look around, follow the pointer
  and react to the machine's real timeline events (pop out from under the glass, tipsy wobble,
  neighbours flinch, the strongest jumps, team cheers in a wave). One flat image per Pokémon, so it is
  a warp deformer: the image cut into a lattice of tiles, each mapped with one `matrix3d` (transform
  only, no WebGL). `rig.ts` (layers + second-order springs), `moves.ts` (key-pose reactions),
  `states.ts`, `choreography.ts` (events → behaviour, no DOM), `director.ts` (one rAF for all,
  sleeps after 14 s without the visitor, budget governor that steps aside on slow devices),
  `MeshActor.ts` (DOM). Wiring: `components/roulette/reelRig.ts` (via `spinStore.onSpinEvent`) and
  `components/hero/heroRig.ts`. **Host** (2026-12-15): the mode's stage Pokémon takes the VS spot
  during full spins (`MachineHost.tsx` + `hostRig.ts`) and starts each row — timeline
  `team:windup`/`team:launch` (purple 0.26 s, orange 0.76 s; stops/reveals unchanged) — acting with
  system-emoji props (👊 💥 🤔 🖐️ 👉 ✨, CSS keyframes); original synthesized sounds `strike`,
  `clink` (`reel:cover`), `heartbeat` (`spin:heartbeat`), reveal sparkle. Off with reduced motion or `?rig=0`.
  **Jump** (2026-12-17, owner's request): the stage's GENERAR makes the centre Pokémon jump from its
  podium into the VS spot — crouch, take-off, arc, landing squash, settle (`features/hero/jump.ts`,
  pure) — as a fixed copy of the artwork (`components/hero/stageJump.ts`) while the page scrolls under
  it; it hands over to the host in the frame the host appears (`data-landed`: no pop-in, no second
  landing). The spin starts `firstWindupAt(speed)` before it lands, so the first strike meets it.
  Sounds `hop` / `land`. The podium stays empty until the host leaves. Not with reduced motion,
  instant speed or `?rig=0`; the machine's own GENERAR keeps the pop-in. Per-artwork optical size:
  `ART_SCALE` in `features/hero/stage.ts` (Sirfetch'd 1.3, stage and host).
  **Flexible zones** (tails, wings, ears) measured on each silhouette by `npm run build:flex` →
  `src/data/rig-flex.json`, swung by `flex.ts` (stage Pokémon only). Series win → winners cheer + 🏆;
  host verdict 😬 / 😮 from the result's balance label.
- `src/features/stage3d` + `src/components/hero/stage3d.ts` — **3D stage decor** (2026-12-15,
  `docs/design/STAGE-3D.md`): procedural toon diorama per mode (podium under the centre Pokémon +
  mode shapes) in one canvas in each slide's `scene` layer, under the word and the 2D Pokémon. All
  3D work (three.js MIT, WebGL context, shaders, frames) runs in `stage3d.worker.ts` on an
  OffscreenCanvas: the main thread never blocks on it (the first WebGL context costs 100–400 ms). Lazy chunk after load + idle, never during a spin; pauses while spinning /
  off-screen, sleeps after 14 s, governor steps aside. Desktop only (`lowPower` and reduced motion
  keep 2D); `?3d=0` off, `?3d=1` forced. **3D Pokémon figures** (2026-12-16, owner's request;
  derivative works recorded in `ASSET_LICENSES.md`): **reliefs of the official UNITE render** —
  the silhouette inflated as a Poisson balloon (√u, ∇²u = −1; a local-thickness profile left a
  crease that looked see-through on the bill), the render as its surface (`stage3d/characters/`:
  `relief.ts`, `RELIEFS` in `index.ts`, `puppet.ts`; a hand-modelled Psyduck was rejected by the
  owner as not looking like the art). Drawn on a second worker
  canvas in the frame's `figure` layer (above the word), carried by the podium's `stand`; the slide
  gets `data-char3d` and hides its 2D centre. First: Psyduck. **Full figures** (`model.ts`,
  `figure-format.ts`, `public/pokemon/3d/<id>.fig` from `npm run build:figure3d`): an AI-generated
  shape painted with the official render + part colours; dragging turns it (`data-char3d="turn"`,
  HeroStage skips the swipe), it returns to face the visitor. At rest the relief (exact render)
  shows; the full figure fades in only while turned. **Switched off (2026-12-17): `MODELS` and
  `TURNING_IDS` are empty**, so the published Psyduck is the relief. Its only full shape came from
  Hunyuan3D-2, whose licence forbids showing it in the EU/UK/South Korea: never publish it (kept
  locally as `assets-src/pokemon/3d/psyduck-hunyuan.fig`; ASSET_LICENSES.md). Claude does not
  generate 3D replicas of the characters (TRELLIS was dropped); a shape the owner models in Blender
  can be added. The .fig header carries `restricted` and `scripts/deploy-vps.sh` refuses
  restricted figures; `public/pokemon/3d/` is not in git. **Hand modelling
  kit**: `tools/blender/` (README in Spanish; setup + export scripts; guide GLB + fitted render
  camera written by build:figure3d into assets-src). The owner lifted the ban on official UNITE 3D content (2026-12-16): record each
  asset's source and rights notice in `ASSET_LICENSES.md`, as for the artwork. Tune in `/laboratorio/`;
  re-measure with the A/B in `docs/reports/character-rig-report.md` before adding cost. Reference
  analysis: `docs/research/drunken-goddess-motion.md` (principles only, no assets of that game).
- **Christmas** (2026-12-18, owner's requests after an audit of US/China/Japan/Europe sites and
  open-source code, `docs/research/xmas-integration-audit.md`; `docs/design/XMAS-TREE.md`): Dec 1 –
  Jan 6 (`?xmas=1|0`). The whole scene dresses for winter, all original designs: evening light +
  snowy floor under the 3D decor (`XmasGround`), snow on the podium rim (one
  modelled 3D mantle, `stage3d/snow-rim.ts`), a garland behind the word (`XmasGarland`), a snowman (its
  base sinks into the floor's snow: a low drift with no shadow of its own, edge and outline fading
  out, `sinks` in `propsSheet.ts`; owner, 2026-12-21), a reindeer and small firs on the floor in the
  **finish of the official
  UNITE artwork** (2026-12-19, owner: «igual a los artwork de los pokemones»; they rejected flat
  circles and rectangles, and then realistic textures): smooth surfaces with no grain, fur and snow as
  big pointed tufts, crisp colour areas, cool saturated shade, a wide cream rim light, drawn eyes and a
  thin ochre-to-brown outline around the whole figure. Compare any new figure side by side with the
  artworks in `public/pokemon`. Sculpted as signed distance functions in `scripts/xmas-sculpt`,
  rendered by `npm run build:xmas-props` into one atlas each with true 3D head turns, blinks and the
  reindeer's sniff; `XmasProps` places a canvas per prop,
  `features/hero/propsPose.ts` (pure, tested) decides the motion (looking around and at the pointer,
  waving, wind on the scarf, hops on a tap, cheering on GENERAR) and `propsCanvas.ts` draws it (outlines prepared once per
  size in `propsSheet.ts`; computing them per frame cost 60 → 45 fps) —, the
  interactive cartoon blizzard (`features/hero/
  blizzard.ts` pure model + `components/hero/blizzard.ts` two canvases, lazy chunk, one rAF shared
  with the props, paused off-screen, still frame with reduced motion). Ground and garland:
  `XmasScene.tsx`. The snow has the figures'
  finish too: floor strip (`ground.webp`), sculpted flakes (`snow.webp`), podium mantle. **The winter
  arrives** (2026-12-19, owner's request): the page opens as always, without a trace of snow
  (`data-winter="before"`: what the winter brings is in the DOM, hidden); once calm, an avalanche covers
  the stage, settles, everyone is under snow, and the four Pokémon of the sides shake it off, leap into an
  **arch** over the subject; the garland hung from them lights up (~7 s).
  `features/hero/winterArrival.ts` (pure timeline, tested), `components/hero/winterArrival.ts` (canvas +
  pieces), `snowCap.ts` (snow found on each silhouette). GENERAR or a mode change jump to its end;
  reduced motion, `?arrival=0` or coming back from another page open with the winter there
  (`?arrival=1` forces it; `?debug` → `__ARRIVAL__.seek(t)`). **No Christmas caps** (owner,
  2026-12-21): a cap sculpted for each of the 102 heads, worn on the stage, in the jump and by the host,
  was removed after a full review; the sources are kept locally, out of git, in
  `assets-src/retirado-2026-12-21/` (README there). Don't bring caps back without the owner asking.
  **The machine in winter**
  (2026-12-21, owner's pick of six prototypes: 1 + 2 + 4): the stage's snow goes on down the page
  and a light snowfall (two tiles of the sculpted flakes, `trailFlakes.ts`, slid by CSS) drifts
  behind the machine, which stands on a snow bank sized to its bottom margin (`XmasMachine.tsx`;
  `.surface-light` is isolated so these sit under the content at z-index -1). The Christmas lights
  on the VS line were removed by the owner the same day (in the local archive too); don't bring them
  back without the owner asking. Out of season none of it renders (`season.ts`, hydration-safe). **Christmas card** (2026-12-24, owner's request: a
  «Feliz Navidad» message on entering): `XmasGreeting.tsx` (gate) → `XmasCard.tsx`, a native modal
  `<dialog>` in a chunk of its own, once per visit (`greeting.ts`, sessionStorage; `?card=1|0`), UI state
  `panel: 'greeting'`; the winter's arrival waits until it closes. Pieces and hand-drawn lettering from
  `npm run build:xmas-card`. Browser tests import `test` from `tests/e2e/helpers.ts`, which opens pages
  as already greeted. **One in, one
  out** (2026-12-19, the owner found the scene saturated): in season the stage shows its subject and the
  4 Pokémon of the arch (`ARCH`), no corner pieces, no loose 3D shapes, 20 bulbs, 90 flakes; never
  add a piece without removing one of the same weight. **No featured tree**: the owner rejected every version (toon flat tree, the
  Printables lattice, a glossy fir with gold medallions in the corner) and had the last one, a small
  snowy fir by the podium, removed the same day; also rejected, snow on the giant word (it read as
  relief). Don't bring either back without the owner asking. Look up the
  slide's main frame with `:scope > .stage-frame` (the ground layer has its own frame box).
- `src/components/hero/HeroStage.tsx` — the landing's first screen: full-screen pastel "mode
  stage" (one flat colour per mode, giant white word behind a real Pokémon, data-chosen cast from
  `features/hero/cast.ts`), measured 970 ms panel wipe + parallax (`features/hero/stage.ts`),
  idle shuffle, synced `swipe`/`pop` sounds. Its tabs/arrows/keys/swipes change the real mode; its
  CTA spins and scrolls to the machine. **Rest** (2026-12-21 audit): after 45 s without a sign of the
  visitor (`components/hero/visitor.ts`) the ambient motion stops (shuffle, bobs, lights,
  snow, figures; idle main thread 0.2–0.35 s/s → 0.01 s/s) and any gesture brings it back; new
  ambient motion must rest with it (`.stage[data-rest]`, `onVisitorRest`). Styles: `src/styles/stage.css`. Design record:
  `docs/design/FRAME.md`.
- `src/features/draft` + `src/components/draft` — tournament draft / counterpick simulator (section
  `#draft`, below the machine). Pure engine (`engine.ts`: pick order 1-2-2-2-2-1, scores, safe /
  counter / deny, reading of an enemy pick, bans, thermometer); data built by
  `scripts/build-draft-data.ts` from pro history + competitive model + unite-db kit text annotated
  with verbatim quotes (`docs/research/kits/`, re-checked every build). The section shell is in the
  main bundle; the simulator, its data and its strings (`i18n/locales/draft.{es,en}.ts`) load
  lazily. Method and backtest: `docs/ALGORITHMS.md` § 7, `docs/reports/draft-model-report.md`.
- `src/features/teams` + `src/components/teams/{TeamsLab,TopRanking,BuzzwoleGuide,Playbook}.tsx` —
  competitive teams and coach (section `#equipos`): exact exhaustive team finder in a Web Worker
  (`finder.ts` + `finder.worker.ts`), solo-top ranking (`top.ts`), missions / fight script /
  playbooks (`coach.ts`). Strings: `i18n/locales/coach.{es,en}.ts` (lazy). Every note carries its
  source (kit quote / guide / data / principle); never blur them. `docs/ALGORITHMS.md` § 8.
- `src/features/clips` + `src/components/clips` — tournament clips inside the coach (playbooks, top
  ranking, Buzzwole guide): stretches of official 2026 broadcasts embedded from youtube-nocookie on
  click. Source: `docs/research/clips/*.json` → `npm run build:clips` → `src/data/clips.json`. The
  owner wants **competitive tournament plays only** (no spotlights, ranked or streamer clips), each
  checked frame by frame: never add a timestamp nobody watched, never download video. Clip texts
  live in the data (es + en). Video first, long text collapsed. `docs/ALGORITHMS.md` § 9.
- Light page: `.surface-light` flips the ink tokens to dark ink on the pastel `--page`; the machine,
  dialogs and toasts keep the dark tokens. Small text on pastel is always ink (≥ 4.5:1); white is
  only for the decorative giant word.
- `src/components/Panels.tsx` — all dialogs, lazy (mounted on first open; Motion lives only here).
  `DockedCta` shows a bottom CTA while the in-flow CTA is below the fold.
- Catalog validation (zod) is build/test-only: `features/pokemon-catalog/catalog-validation.ts`.
  Don't import zod schemas into runtime paths (startup cost on phones).
- Data: `src/data/pokemon.json` (catalog), `src/data/meta/**`, `src/data/tournaments/**`,
  `src/data/meta/index.json` (active period, labels, end-of-service date).

## Conventions

- All UI text lives in `src/i18n/locales/{es,en}.ts` (typed by `Messages`). No literals in components.
- Design tokens: `src/styles/index.css` (@theme) + `tokens.css`; documented in `DESIGN_SYSTEM.md`.
- Keep `TASKS.md` updated (done / pending / blocked) and record decisions in `IMPLEMENTATION_PLAN.md`.
- Don't publish or deploy without the user's explicit authorisation.

## Performance guardrails

- Production HTML is prerendered and **hydrated**: the first client render must equal the server
  render (Spanish, default settings). Apply saved state/language in effects only.
- The page shells ship without `data-motion`, so the OS reduced-motion media rules apply before
  hydration (2026-12-21). Dropping Vite's dependency `modulepreload`s was tried the same day and
  showed no gain in an alternating A/B (real 4G throttling: medians 3.96 s with, 3.71 s without,
  overlapping ranges; simulated FCP 140 ms worse): they stay.
- Keep `formatDate` free of `Intl` for date-only styles; avoid work at module top level.
- Re-measure with `npx playwright test tests/e2e/av-sync.spec.ts` and Lighthouse (see docs/reports).

## Known context (2026-11-26)

- Pro history: 2,975 Liquipedia games, 2022-01 → 2026-09 (no 2021 picks exist). 91 % of pro teams
  field exactly one jungler, tank, support, carry and bruiser. Theia Sky Ruins: first Altaria /
  Swablu lane camps at 8:50; junglers reach ~Lv5 around 9:00.
- Guide research (Game8/GameWith) predates the 2026-11-12 patch; UNITE API is weekly (stale since
  Nov 9 on 2026-11-26).
- A Windows scheduled task «UNITE Spin - actualizacion diaria» runs `scripts/daily-update.cmd`
  every day at 08:00 (update:daily + build, log in `logs/daily-update.log`). It never commits or
  deploys. Expect `src/data/*` and `docs/reports/*` to change between sessions because of it.

- Deployed (2026-11-27) to the owner's VPS: nginx, **port 8080, plain HTTP** (port 80 belongs to
  another site of theirs — never touch it). Redeploy: `npm run build` then
  `DEPLOY_HOST=root@<server> bash scripts/deploy-vps.sh` (SSH key `~/.ssh/id_ed25519_unitespin`,
  never passwords). Config: `deploy/nginx/unite-spin.conf`, installed with `scripts/deploy-nginx.sh`;
  details in `docs/DEPLOYMENT.md`. YouTube refuses many clips (error 150) on a bare IP address and plays
  them on a name: verify clips from the published address, never from localhost. Keep the server's IP
  and name out of the repository.
- Aeos Crown 2027 (last UNITE championship): LATAM qualifiers online Dec 5–6 and 12–13, 2026.
  LATAM South: Dec 5 Draft Pick with 3 bans per team, Bo3; Dec 12–13 All-Star Draft ("Modo Veto
  con Descarte": each game's 10 Pokémon locked for both teams for the rest of the series). Theia Sky
  Ruins final objective at 2:00 can be Rayquaza, Groudon or Kyogre (Regis 7:00, Regidrago 8:00).
  Latest balance patch: Echoes of Aeos (2026-11-12), after every pro game in the history.
- Pro win rates per matchup do not predict winners (backtest ≈ 49 %): never use them as "counters".
- The team finder does not predict winners either (48 %); it recognises pro-like teams modestly
  (58.6 percentile, 50 = chance). Don't claim otherwise in the UI.
- Backtests must not leak: roles re-learned from training games (`learnRoles`), weights tuned on an
  earlier validation window only (`scripts/tune-draft-weights.ts`).
- Roster: 102 licenses, final — official end of service **2027-03-23** (announced 2026-10-26).
- No exact October-2026 ranked capture exists; period `2026-10` uses UniteAPI Nov 2–9 (same patch
  as Oct 13–31) + Worlds 2026. Explained in UI and `DATA_SOURCES.md`.
- The development machine has OS-level "reduce motion" on: the app honours it (fade mode, and the
  stage swaps modes instantly with no entrance, bob, shuffle or parallax). Set Ajustes →
  Movimiento reducido → Desactivado to see the full reel and stage choreography.
