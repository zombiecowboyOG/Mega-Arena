# Mega Arena interface overhaul — Phase 1
This branch establishes an application shell only. Singles, Doubles and Battle Royal battlefield geometry, commands, effects, scoring and sprites are unchanged.

- Three navigation hubs with original mode cards and consistent icons; mobile has three fixed bottom destinations, desktop has a compact category strip.
- Active battle screens hide global navigation. Standard battles have a Menu / Resume battle path without forfeiting. Four-trainer battles retain their existing navigation lock until completion. Reload uses the existing journal and automatically resumes combat.
- The new shell stylesheet contains the palette, shared controls, safe-area handling, responsive hub layouts, focus indication and reduced-motion settings. Obsolete navigation selectors were removed from the historical stylesheet; format-specific styles are intentionally retained until their own phases.
- Existing page IDs, mode routing and save keys remain intact. No migration, reset, game logic, asset or dependency changes.

## Review checklist
Run `npm test`, `npm run build`, `node scripts/phase1-browser-smoke.mjs`, and `node scripts/nuzlocke-browser-smoke.mjs` (Chromium/Playwright required). The Phase 1 smoke test uses six viewports, navigates hubs, checks overflow/touch targets, and verifies standard battle resume. The existing production smoke tests cover progression and four-player battle recovery. The PR workflow runs these tests without deployment.

Do not merge or deploy until the owner has approved Phase 1. Phase 2 begins only after separate approval.
