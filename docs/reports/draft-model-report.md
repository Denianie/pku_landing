# Draft model report

Generated 2026-12-11 by `npm run build:draft` (scripts/build-draft-data.ts).

## Data

- Pro games: 2975 (2022-01-23 → 2026-09-27), 86 tournaments, Liquipedia (CC-BY-SA 3.0). Recency half-life 240 days; tier weights 1 / 0.85 / 0.7.
- Liquipedia does not record pick order reliably, so draft priority is read from pick share and presence (pick + ban rate), not from "first pick" frequency.
- Kits: unite-db move text annotated move by move; every tag carries a verbatim quote that this script re-checks (0 tags dropped for a quote not found). Pokémon with kit tags: hard CC 95, anti-heal 3, unstoppable 78, shields 63, healing 74, execute 24.
- Without kit annotation: none.
- Prior borrowed from ranked pick rates (fewer than 3 pro games): azumarill, dragapult, goodra, falinks, tinkaton, reshiram, solgaleo, morpeko, toxtricity, flareon, jolteon.
- Latest patch Echoes of Aeos (2026-11-12) postdates every pro game; buffed Pokémon get ×1.15 on the prior and nerfed ones ×0.87 (heuristic, see ALGORITHMS.md).

## Backtest (train before the cut, test after)

Cut 2026-03-01; 382 test games.

| Task | Engine | Popularity only |
| --- | --- | --- |
| Hidden 5th pick of a pro team in the top 5 | 42.8 % | 18.7 % |
| Hidden 5th pick ranked first | 12.1 % | 3.8 % |
| Opposing picks predicted from one side's 5 (precision@5) | 17.6 % | 16.4 % |

Winner accuracy of pro win-rate signals on the same split (50 % = chance):

- Sum of individual win rates: 51.8 %
- Pair (same-team) win-rate residuals: 57.1 %
- Matchup (A vs B) win-rate residuals: 49 %

Matchup win rates do not predict winners with this sample, so the engine does not use them.
Roles are re-learned from the training games only and the weights were chosen on an earlier
validation window (scripts/tune-draft-weights.ts), so the numbers above are not tuned on the test.
Predicting the opponent’s answer barely beats popularity: treat it as possibilities.
Counters come from kit mechanics and from how pros actually respond to a pick (association,
not win rate). The kit rules cannot be validated against results with public data; they are
shown with the move and the unite-db sentence that justify them.

## Team finder (docs/ALGORITHMS.md § 8)

Real pro teams ≥ 2026-03-01 (764) against 60 random role-valid teams each; weights chosen on an earlier window.

| Negatives drawn | Finder percentile | Popularity percentile |
| --- | --- | --- |
| by popularity (50 = chance) | 58.6 | 52.3 |
| uniformly | 83.4 | 89.7 |

Winner accuracy of the score difference: 48.2 % (50 = chance). The finder recognises pro-like teams modestly; it does not predict winners.
