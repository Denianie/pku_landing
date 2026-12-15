# Architecture

Static SPA (React 19 + TypeScript 6 + Vite 8 + Tailwind 4), prerendered at build time, no backend.
Every engine is framework-free TypeScript and testable without rendering.

```
                ┌──────────────────────── UI (React) ────────────────────────┐
 click/Space →  │ GenerateButton → spinStore.spin()                         │
                │   1. TeamGenerator.generate()  ← catalog + snapshots       │  result fixed
                │   2. buildTimeline(speed, reducedMotion, reels)            │  BEFORE motion
                │   3. AudioEngine.scheduleTimeline(timeline, t0)            │
                │   4. AnimationEngine.start(timeline, t0)  ── rAF loop ──┐  │
                │        ReelView.frame(pos, vel) ×10  (transform only)   │  │
                │        events → spinStore (reveal flags, phase)  ───────┘  │
                │   5. commit result → history/stats/analytics/announce      │
                └────────────────────────────────────────────────────────────┘
```

## Modules

| Module                    | Responsibility                                                                                                                                                                             | Key files                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| PokemonCatalogService     | Validated, versioned catalog; lookups, coverage metrics                                                                                                                                    | `features/pokemon-catalog/*`, `data/pokemon.json`                                       |
| CompetitiveDataService    | Period-scoped snapshots; ranked/tournament presence, eligibility, sample-size gates                                                                                                        | `features/competitive-data/*`, `data/meta/**`, `data/tournaments/**`                    |
| SeededRandomGenerator     | cyrb128 → sfc32 PRNG; unbiased ints, shuffle, weighted sampling w/o replacement (A-Res)                                                                                                    | `team-generator/SeededRandomGenerator.ts`                                               |
| Mode strategies           | 3 modes as data + `plan(env) → { pools, slot specs, weights, objective }`; availability                                                                                                    | `team-generator/modes.ts`, `data/game-modes.json`                                       |
| TeamGenerator             | Candidate construction (MRV slot filling), locks, required picks, scoring, top-K choice, reroll, swap                                                                                      | `team-generator/TeamGenerator.ts`                                                       |
| ConstraintValidator       | Independent re-check of all invariants (tests + stats suite)                                                                                                                               | `team-generator/ConstraintValidator.ts`                                                 |
| TeamBalancer              | balanceScore heuristic with renormalised weights                                                                                                                                           | `team-balancer/TeamBalancer.ts`                                                         |
| CompositionModel          | functional roles learned from 2,975 pro games; team coherence percentile, role assignment, critical issues (two junglers / none)                                                           | `team-balancer/CompositionModel.ts`, `src/data/competitive-model.json`                  |
| Mode stage (hero)         | full-screen pastel scene per mode (giant word, data-chosen cast), measured panel wipe, parallax, idle shuffle; drives `--page`                                                             | `components/hero/HeroStage.tsx`, `features/hero/{stage,cast}.ts`, `styles/stage.css`    |
| AnimationEngine           | State machine IDLE→PREPARING→SPINNING→DECELERATING→REVEALING→COMPLETED (+CANCELLED); one rAF loop; event dispatch; skip/cancel; background-tab handling                                    | `animation-engine/*`                                                                    |
| Character rig             | reel + stage Pokémon breathe, look and react to timeline events (read-only); lattice warp, one matrix3d per tile; own rAF; flexible zones from each silhouette                             | `character-rig/*`, `roulette/reelRig.ts`, `hero/heroRig.ts`, `data/rig-flex.json`       |
| 3D stage decor            | procedural toon diorama per mode behind the 2D stage (three.js in a worker on an OffscreenCanvas, lazy, desktop); camera mapped to the design frame; pauses during spins, sleeps, governor | `features/stage3d/*`, `hero/stage3d.ts`, `docs/design/STAGE-3D.md`                      |
| Series (All-Star)         | best-of-3, each game's 10 Pokémon banned for both teams afterwards; score, winner reports, persisted                                                                                       | `features/series/series.ts`, `stores/seriesStore.ts`, `components/series/SeriesBar.tsx` |
| AudioEngine               | Lazy AudioContext (gesture), limiter, per-spin bus, ahead-of-time scheduling, cancel/fade, UI sounds, volume/mute                                                                          | `audio-engine/*`                                                                        |
| AssetManager              | One art contract: licensed thumbnail or original emblem; imperative cell painting; decode-before-spin                                                                                      | `asset-manager/*`                                                                       |
| ShareService / ShareImage | Explicit-id share links (validated), text/Discord/WhatsApp, PNG export (canvas)                                                                                                            | `sharing/*`                                                                             |
| StorageService            | Versioned, validated localStorage; corruption-safe                                                                                                                                         | `storage/*`                                                                             |
| AnalyticsService          | Provider-agnostic event layer; no provider shipped                                                                                                                                         | `analytics/*`                                                                           |

## Data flow & state

- `settingsStore` — persisted preferences (language, sound, speed, motion, rules, bans, custom mode, team names, streamer).
- `spinStore` — `result` (committed lineup), `pending` (being revealed), per-slot `revealed/spinning/fresh`, `locks`, errors, link notices. Engine hooks update it on phase changes and reveal events only (≤ ~15 updates per spin).
- `libraryStore` — history (50), favorites (100), personal stats; validated on load.
- `uiStore` — which panel/sheet is open, toasts.

## Animation & audio timing

- `buildTimeline()` returns absolute timestamps for every event (stops, reveals, ticks, team complete, spin complete) and each reel's kinematics (ease-in accel → cruise → easeOutBack decel). Distances are integers solved so each reel lands exactly on its target cell.
- The AnimationEngine computes positions from `performance.now() − t0`, so dropped frames never desynchronise reels. Events are dispatched in the frame where they become due.
- The AudioEngine schedules every sound at `t0 + at` on the AudioContext clock, mapped through `getOutputTimestamp()` (output-latency aware) plus one frame of display latency. Nothing is triggered by timers.
- Skip → engine settles all reels and flushes reveal events (silently); audio fades pending sounds and plays a short finale. Hidden tab during a spin → automatic skip. Cancel → fade + reset.

## Reel rendering

Virtual infinite strip: cell _i_ at `y = (position − i) × H`. Three DOM cells are recycled (`i mod 3`) and repainted only when their index changes. Per frame: one `translate3d` per cell + a quantised blur level on the strip (changes ~6×/spin; capped on coarse-pointer/low-core devices). Filler content is deterministic per (reel, index) and drawn from the mode's pool.

## Rendering strategy

- Pages: `/` (generator: mode stage + machine), `/equipos/` and `/draft/`, one HTML + entry each (`vite.config.ts` inputs; `src/pages/routes.ts`; shared frame `components/layout/SubPage.tsx`, shared effects `hooks/usePageEffects.ts`). The service worker keeps one cached copy per page.
- `scripts/prerender.ts` SSR-renders each page as it first looks (Spanish, default settings) into its HTML; the client **hydrates** it (`hydrateRoot`, only when real markup exists) and applies saved state/language in effects. The stage's entrance is pure CSS, so it plays on the prerendered HTML before JS.
- Dialogs are code-split (`components/Panels.tsx`) and load on idle or first open; Motion features load lazily (`LazyMotion`).

## Extensibility

- New mode: add an entry to `data/game-modes.json`, a strategy in `STRATEGIES`, and strings in both locales.
- New data period: `npm run update:stats -- --from … --period YYYY-MM`, then set `activePeriod` in `data/meta/index.json`.
- New locale: add `i18n/locales/<code>.ts` typed as `Messages` and register it in `i18n/index.ts`.
- Backend/auth later: storage and analytics are behind service interfaces (`StorageService`, `AnalyticsProvider`).
