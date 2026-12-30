# Phase 5 — Game modes and progression (original roadmap)

The prior collection workspace implementation corresponds to original Phase 6 and remains deployed. This separate branch completes original Phase 5.

- Consistent, responsive mode setup, progression surfaces, accessible action controls and result status presentation for Regional Nuzlocke, Frontier, Z-A Royale, World Masters and Legendary Boss Battles.
- Read-only progress meters based on existing saved rank clears, tournament rounds, defeated trainer count, owned boss forms and Frontier Symbols. Preserve the text and gating rules; no new persistence or reward calculations.
- Existing Nuzlocke draft, routes, permanent fainting and replacement run flow remain unchanged; direct rewards navigation is added.
- Distinct clear/current/locked rank rows, tournament stages and earned Frontier Symbols, using existing state. Daily challenges, achievements, Hall of Fame and Battle Records share the same visual language.
- Collection wallet displays existing pending Pokémon and Mega credits; redemption and save logic remain unchanged.
- No changes to battle engine, custom sprites, save keys, journal, progression formulas, difficulty or reward eligibility.

Verification: build, complete existing unit suite, previous browser smoke checks plus new six-viewport progression review (seeded Royale ranks, mode switching, boss form count, symbol meter, daily objectives, reward wallet, read-only saved progression). Capture screenshots for review; no merging or deployment until verified and approved.
