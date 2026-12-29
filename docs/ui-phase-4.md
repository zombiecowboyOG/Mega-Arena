# Mega Arena interface overhaul — Phase 4: Battle Royal

Scope: the four-trainer free-for-all, not the Z-A Royale ladder or cooperative Multi. The arena uses four stable, separately colored trainer identities; the player is marked You and all three rivals are explicitly designated Rival. Existing sprites, HP/status display and trainer portraits remain in use. Each combatant displays points and surviving party count. The full scoreboard presents the engine-provided standings in their original order and marks actual winners only when scoring concludes. Forfeits are labeled separately; no invented rank/tie decisions.

- Hide redundant setup/records during active play, retain the explicit confirmed forfeit control and keep the arena hidden until the battle begins.
- Reuse the shared tactical lead, switch, move, Mega and reference controls. Targeted Royal moves display legal opponent choices with trainer identity, sprite, HP and a matching field outline. Back and Info never submit commands; target confirmation submits the exact original multiChoices command. Non-targeted moves submit directly.
- Compact responsive stadium on phones and a split arena/control layout on desktop. All legal controls remain scrollable on short screens. Final score breakdown and logs remain accessible after a match.
- Presentation-only changes: no changes to scoring, battle engine, AI, team rules, unlocks, rewards, sprite files, save schema, storage keys or suspended-battle journal.

## Review gate

GitHub's PR-only workflow builds the production bundle, runs the unit suite and Phase 1–4 browser tests, and runs the full Nuzlocke/gameplay regression. Phase 4 tests use isolated saves at 320×568, 390×844, 430×932, 844×390, 768×1024 and 1440×900; they check setup gating, all four participants, move/target/Info, touch sizes, Mega selection, journal advancement, reload, forfeit, scoring conclusion, records, replay and Multi isolation. PNG captures are uploaded for visual inspection. Do not merge or deploy until owner approval following successful verification.
