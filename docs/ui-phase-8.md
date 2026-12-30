# Phase 8 — Regression testing and final release

## Baseline

Phase 7 was verified by [full UI review 52758713377](https://github.com/zombiecowboyOG/Mega-Arena/actions/runs/52758713377) and published successfully in [production deployment 52773571864](https://github.com/zombiecowboyOG/Mega-Arena/actions/runs/52773571864). The Phase 8 branch starts from that merged release, including the latest approved Mega Golem quartet. No UI, engine, save-schema, progression, or sprite modifications are needed for this release-testing phase.

## Release gates

| Area | Verification |
| --- | --- |
| Foundation, collections and progression | Existing Phase 1, 5, 6 and progression browser checks at six viewport sizes |
| Single, double, Multi and Battle Royal combat | Existing Phase 2, 3, 4 browser checks, plus cross-release restart and continuation |
| Save integrity | Existing gameplay, save import/export, Nuzlocke replacement, replay and journal tests; cross-release named-team and collection compatibility |
| App polish and installation | Existing Phase 7 manifest/icon, scoped-worker, offline reconnect, keyboard, reduced-motion and six-viewport checks |
| Final production publishing | Unit suite, production build, full gameplay/save regression, installation smoke test, release restart smoke across all four battle formats |

The new release test serves a previous *deployed* build and then the candidate under the same /Mega-Arena/ origin/subpath in a disposable profile. It saves a named team, starts each combat format and records lead-selection commands, closes the page without forfeiting, switches the served assets, reopens the game and verifies the same journal ID, seed, configuration, player commands, prior opponent commands, saved teams, progression, ownership/shiny preferences and Royal scores. It issues a subsequent command, ends the battle explicitly and confirms the named team remains available. The review covers each format at 390×844 and 1440×900 and retains pre/post screenshots. Existing six-viewport checks cover 320×568, 390×844, 430×932, 844×390, 768×1024 and 1440×900.

The Phase 8 PR requires a prior successful Pages artifact. Prefer the actual Phase 6 deployment (52757563435) to check the installation-support transition; fall back to a recent successful production artifact if the preferred artifact expires. On later releases without an available artifact, CI explicitly reports same-build restart only, rather than claiming cross-version testing. Production runs the four-format quick matrix.

## Release checklist

- [ ] Review workflow passes; inspect before/after screenshots and confirm baseline provenance in logs.
- [ ] User approves merge.
- [ ] Production workflow passes and GitHub Pages deploy job succeeds.
- [ ] Confirm public deployment and note any remaining device-specific follow-up.

Chromium emulation does not establish native Safari/iOS installation behavior or all real-device combinations. No offline gameplay, storage reset, or new mechanics are implied by this phase. A real-device smoke test is recommended before declaring exhaustive device compatibility.
