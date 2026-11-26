# Design system

Source of truth: `src/styles/index.css` (`@theme`, Tailwind utilities) and `src/styles/tokens.css`
(semantic tokens, team scopes). Component CSS for the machine: `src/styles/machine.css`.

## Direction

Dark, cinematic esports "character select" — not a casino. Calm when idle (static lighting, no
looping motion), energetic only in response to the user. Pokémon (emblem / art) is the hero of
each card; chrome is minimal: one dominant CTA, quiet secondary actions.

## Color

| Token                     | Value                       | Use               |
| ------------------------- | --------------------------- | ----------------- |
| `bg`                      | #0B0F19                     | page              |
| `bg-2`                    | #131B2C                     | panels, cabinet   |
| `surface`                 | #1C2639                     | elevated controls |
| `line`                    | #263247                     | borders           |
| `primary`                 | #8B5CF6                     | accents, focus    |
| `cta` / hover             | #7C3AED / #6D28D9           | primary button    |
| `ink` / `ink-2` / `ink-3` | #F8FAFC / #94A3B8 / #8593AA | text              |
| success / warning / error | #22C55E / #F59E0B / #EF4444 | states            |

Team scopes (`[data-team]` → `--team`, `--team-hi`, `--team-bg`, `--team-card`, `--team-line`, `--team-glow`):
purple #8B5CF6 / #C4B5FD / #151124 / #26203B / #60439C · orange #F59E0B / #FCD34D / #201910 / #352819 / #8A5B23.

Role colors (always paired with an icon + text label, never color alone): Attacker #F87171, Defender
#4ADE80, All-Rounder #E879F9, Supporter #FACC15, Speedster #38BDF8.

Contrast (WCAG 2.x, computed with the relative-luminance formula; worst surface in brackets):
ink 18.3:1 (13.7), ink-2 7.5:1 (5.6), **ink-3 6.2:1 (4.6)**, purple-hi 10.4:1, orange-hi 13.3:1, role
colors ≥ 5.2:1 on every card surface, white on CTA #7C3AED 5.7:1. ink-3 was originally the brief's
#64748B (4.0:1 on bg, 3.0:1 on the orange card — fails AA for small text) and was lightened to #8593AA.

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

## Components

- **Cabinet** (`.machine`): bg-2, 1 px line border, top highlight; energised outline while spinning.
- **Team panel**: team background gradient, diamond team dot, name (uppercase), revealed counter n/5.
- **Reel card** (`.reel`): 3:4 window, team card bg, team border; idle = dashed border + "?" emblem; spinning = team border + glow + center pay-line light + masks; reveal = one soft flash (420 ms, peak 0.55, not a strobe) + spring settle; hover (fine pointer) = −3 px, ×1.02, bright border, quick actions.
- **Emblem** (placeholder art): periodic-table monogram, dex number, role glyph, regional/Mega qualifier, per-Pokémon hue ring. Container-query sized.
- **VS divider**: mode chip · hexagonal VS badge · balance meter (4 segments + label).
- **CTA**: 60 px, gradient violet, shuffle icon, press scale .97, pulse ring on activation, busy spinner, stays focusable (aria-disabled) while spinning; "Omitir animación" ghost button appears beside it.
- **Chips** (modes, filters): 44 px pill, aria-pressed state.
- **Dialogs**: bottom sheet on mobile, centered panel ≥ 640 px; focus trap, Esc, focus return.

## Iconography

Lucide (ISC) for UI; original role glyphs (`ROLE_ICON_PATHS`) shared by DOM sprite and canvas export.
Brand mark: original "two team arcs around a reel window" — no Pokémon logos.
