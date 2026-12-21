# Design system

Source of truth: `src/styles/index.css` (`@theme`, Tailwind utilities) and `src/styles/tokens.css`
(semantic tokens, team scopes). Component CSS for the machine: `src/styles/machine.css`; mode stage
and the light page: `src/styles/stage.css` (numbers in `src/features/hero/stage.ts`).

## Direction

Since 2026-11-27: a **pastel mode stage** (one flat colour per mode, giant white word behind a real
Pokémon, ink UI) and the **dark machine** resting on that colour as an object. Not a casino: the
idle motion is soft (bob, one floating Pokémon reshuffled every ~3 s, pointer parallax), the strong
motion answers the user (wipe, spin, reveal). Pokémon is the hero of each scene and card; chrome is
minimal: one dominant ink CTA, quiet secondary actions. Design record: `docs/design/FRAME.md`.

## Stage (hero) and light page

- **Colours** (`STAGE_COLORS`): lilac #C2B0DC (Equilibrado), pink #F2AFC0 (Caos), butter #F3DA8A
  (Meta), mint #B4D58A, sky #B3D2EC, peach #F5C4A1 (other modes by category). `--page` follows the
  active mode (body transition 970 ms).
- **Light surface** (`.surface-light`, everything outside the machine and dialogs): the ink tokens
  flip to `ink` #1B1530 / `ink-2` #332A4B / `ink-3` #42395A (≥ 8.8 / 6.7 / 5.4:1 on every stage
  colour, unit-tested); focus ring = ink. `.machine`, dialogs and toasts keep the dark tokens and
  `color-scheme: dark`. Logo accent on light: #4C1D95 (≥ 5.5:1).
- **Design frame** 1440 × 900, unit `--u = min(100cqw/1440, 100cqh/900)` (fit, never cover). Phones
  / portrait: `min(100cqw/600, (100cqh − 350px)/600)`, showing the centre of the frame.
- **Layers** (back → front): word · floor shadows · subject · five floaters · two blurred corners
  (blur 9u). Giant word: Space Grotesk 700, white, ≤ 445u, fitted to 1330u of ink (canvas-measured;
  92 % of the width on phones), `text-box: trim-both cap alphabetic`.
- **UI**: logo top-left · mode tabs centred with a 2 px ink underline that glides (600 ms,
  `cubic-bezier(.65,0,.35,1)`) · sound/language/settings top-right · H1 bottom-left · description +
  CTA bottom-centre · `01 / 03` + 52 px arrows bottom-right. Phones: tabs on a second row ("Más
  modos" becomes a + icon < 420 px), bottom stack centred, arrows flank the CTA.
- **CTA**: solid ink pill (white 17.6:1), layered soft shadow, −1 px lift and one shine sweep on
  hover, ink pulse ring on press. Same style for the machine CTA and the docked CTA.
- **No grain / no blur on shadows**: an SVG fractal-noise grain and filtered shadows were tried and
  removed (main-thread raster cost at load on slow phones); shadows are soft radial gradients.
- **Load order**: only the subject is in the prerendered HTML (the LCP image: preloaded first,
  `fetchpriority=high`, decoded with the first paint); floaters and corners pop in after load/idle
  (or on first interaction), at low fetch priority; other modes' art is fetched only after the
  visitor interacts. The app module runs one frame after the first paint (`assets/boot-*.js`).

## Color

| Token                     | Value                       | Use               |
| ------------------------- | --------------------------- | ----------------- |
| `bg`                      | #0B0F19                     | page              |
| `bg-2`                    | #131B2C                     | panels, cabinet   |
| `surface`                 | #1C2639                     | elevated controls |
| `line`                    | #263247                     | borders           |
| `primary`                 | #8B5CF6                     | accents, focus    |
| `cta` / hover             | #7C3AED / #6D28D9           | primary button    |
| `ink` / `ink-2` / `ink-3` | #F8FAFC / #94A3B8 / #8A98AE | text              |
| success / warning / error | #22C55E / #F59E0B / #EF4444 | states            |

Team scopes (`[data-team]` → `--team`, `--team-hi`, `--team-bg`, `--team-card`, `--team-line`, `--team-glow`):
purple #8B5CF6 / #C4B5FD / #151124 / #26203B / #60439C · orange #F59E0B / #FCD34D / #201910 / #352819 / #8A5B23.

Role colors (always paired with an icon + text label, never color alone): Attacker #F87171, Defender
#4ADE80, All-Rounder #E879F9, Supporter #FACC15, Speedster #38BDF8.

Contrast (WCAG 2.x, computed with the relative-luminance formula; worst surface in brackets):
ink 18.3:1 (13.7), ink-2 7.5:1 (5.6), **ink-3 6.2:1 (4.6)**, purple-hi 10.4:1, orange-hi 13.3:1, role
colors ≥ 5.2:1 on every card surface, white on CTA #7C3AED 5.7:1. ink-3 was originally the brief's
#64748B (4.0:1 on bg, 3.0:1 on the orange card — fails AA for small text) and was lightened to #8593AA,
then to #8A98AE (2026-12-21 audit: #8593AA gave 4.45:1 on the lighter dark surface #232D3F of /equipos/).

## Typography

- Display: **Space Grotesk Variable** (headlines, names, CTA, counters). Body: **Inter Variable**.
- Self-hosted via Fontsource (OFL), only the `wght` axis; Latin subsets preloaded.
- Scale: hero 30–52 px (clamp) / 20–30 px; section labels 12–14 px uppercase +0.12 em; body 14–15 px; captions 11–15 px responsive.

## Spacing & radii

Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px (`--space-1…8`). Radii 6 / 10 / 14 / 20 px
(`--radius-sm…xl`). Container 960 px (streamer 1240 px), gutter 16 px.

## Motion

| Token                                                                                                      | Value                       | Use               |
| ---------------------------------------------------------------------------------------------------------- | --------------------------- | ----------------- |
| `--dur-press`                                                                                              | 100 ms                      | press feedback    |
| `--dur-hover`                                                                                              | 180 ms                      | hover             |
| `--dur-standard`                                                                                           | 250 ms                      | state transitions |
| `--dur-panel`                                                                                              | 300 ms (modal enter 280 ms) | dialogs           |
| `--ease-out`                                                                                               | cubic-bezier(.22,1,.36,1)   | default           |
| `--ease-spring`                                                                                            | cubic-bezier(.34,1.4,.64,1) | settle, VS pulse  |
| Spin choreography: see `src/features/animation-engine/timeline.ts` (4.5 s cinematic, 1.8 s fast, instant). |
| Reduced motion: no reel travel, no hover lift/scale, no flash/settle/pulse; opacity fades only.            |

Stage motion (all disabled by reduced motion, which swaps modes instantly):

| Motion                                  | Values                                                                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Entrance (CSS, on the prerendered HTML) | layers slide in from +travel × frame (word .40, shadow .30, subject .15, floaters .55, corners .75), 900 ms `cubic-bezier(.22,.8,.3,1)`; UI rises 14 px + fades, 0–570 ms stagger                                                    |
| Mode wipe                               | 970 ms; outgoing slide clipped from its leading edge with the measured coverage curve (`cover()`), its content drifts 14 % of the frame; incoming layers arrive with the same travel factors from t = .5 (`arrive()`, ease-out quad) |
| Pointer parallax                        | fine pointers only; layer depth 8/12/16/30/46 design px; lerp .08                                                                                                                                                                    |
| Bob                                     | floaters ±7u and ±3°, 3.2–5 s alternate, deterministic per piece; subject ±5u over 5.6 s; paused off-screen                                                                                                                          |
| Idle shuffle                            | every 2.9 s (visible, idle, not spinning) one floater swaps for another of the same pool: out 240 ms (scale .3, −28°) → in 620 ms spring                                                                                             |
| Boop                                    | tap/click a floater: jump −30u with squash and stretch, 640 ms spring + `pop` sound                                                                                                                                                  |

Stage sounds (synthesised, `voices.ts`): `swipe` / `swipe-back` (band-pass air sweep following the
wipe direction + triangle glide, then a soft landing thump and a pentatonic chime at +0.6 s), `pop`
(rubbery upward blip). Never on autonomous motion; always behind the user's mute and gesture unlock.

## Components

- **Cabinet** (`.machine`): bg-2, 1 px line border, top highlight; energised outline while spinning.
- **Team panel**: team background gradient, diamond team dot, name (uppercase), revealed counter n/5.
- **Reel card** (`.reel`): 3:4 window, team card bg, team border; idle = dashed border + "?" emblem; spinning = team border + glow + center pay-line light + masks; reveal = one soft flash (420 ms, peak 0.55, not a strobe) + spring settle; hover (fine pointer) = −3 px, ×1.02, bright border, quick actions.
- **Emblem** (placeholder art): periodic-table monogram, dex number, role glyph, regional/Mega qualifier, per-Pokémon hue ring. Container-query sized.
- **VS divider**: mode chip · hexagonal VS badge · balance meter (4 segments + label).
- **CTA**: 60 px ink pill (stage: ≥ 300 px wide), shuffle icon, press scale .97, pulse ring on activation, busy spinner, stays focusable (aria-disabled) while spinning; "Omitir animación" ghost button appears beside it.
- **Mode bar** (`ModeBar`): above the machine, translucent white pill: mode icon · name · short description · "Cambiar modo".
- **Chips** (modes in streamer mode, filters): 44 px pill, aria-pressed state (ink fill on the light page).
- **Dialogs**: bottom sheet on mobile, centered panel ≥ 640 px; focus trap, Esc, focus return.

## Iconography

Lucide (ISC) for UI; original role glyphs (`ROLE_ICON_PATHS`) shared by DOM sprite and canvas export.
Brand mark: original "two team arcs around a reel window" — no Pokémon logos.
