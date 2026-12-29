# Mega Arena interface overhaul — Phase 2: Singles

Phase 2 redesigns the active standard 1-v-1 battle interface across Practice and existing standard battle modes. It uses the Phase 1 palette, shell, navigation and existing sprite pipeline. Doubles, four-trainer Multi and Battle Royal retain their previous layouts; no copied commercial interface or external art is introduced.

- Full-width arena with original CSS stadium backdrop and platforms; existing front/rear sprite assets, identity, fallbacks, shiny selection and dimensions policy remain intact.
- Dark high-contrast identity/HP cards, visible stat boosts and field conditions, compact responsive team strips, accessible party details, and compact battle toolbar.
- Existing lead/switch commands receive sprite-labelled cards. Existing move buttons retain their type color, PP, availability, exact simulator command and Info reference. Mega selection remains the same checkbox and existing command suffix. Empty field conditions collapse to one row; actual hazards, weather, field effects and status remain visible. On narrow phones, party name text remains available via accessible name and Pokémon reference; scrolling is available for all commands.
- Battle log, battle speed, replays, damage calculator, active effects and facility-specific judging/modifiers are retained. Spectator and Palace behavior unchanged. No engine, AI, assets, progression, persistence, storage keys or journal changes.

## Verification
Run `npm test`, `npm run build`, `node scripts/phase1-browser-smoke.mjs`, `node scripts/phase2-browser-smoke.mjs`, and `node scripts/nuzlocke-browser-smoke.mjs`. Phase 2's isolated disposable browser profiles cover six viewport sizes, opening lead and move selection, touch targets, move information without command submission, switching, menu/resume, reload continuity and Doubles style isolation. The PR workflow does not deploy.

Do not merge or deploy Phase 2 before owner review; later format-specific redesigns remain out of scope.
