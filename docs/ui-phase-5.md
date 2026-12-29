# Phase 5 — Team Builder and Collection workspace

Scope selected for this phase: improve team editing, collection discovery and reward navigation after the battle UI phases. The exact earlier Phase 5 brief was unavailable.

- Shortcuts focus the real Saved teams, Your team, Add Pokémon and Draft headings without changing editor state.
- Six-slot capacity indicator, differentiated save status and mobile-friendly team controls.
- Responsive Pokédex cards, collection progress tiles, reset filters, and readable entry dialog. Front-only pixel art is enlarged up to 192 CSS pixels on cards and 256 in owned entries, with narrow-phone single-column layout. Original sprite files and shiny preferences are unchanged. No interpolated or reconstructed detail is introduced.
- Correct final Multi Battle and Battle Royal party HP from the simulator's final snapshot captured before stream shutdown rather than its last request. Presentation errors must not prevent result persistence.
- No changes to gameplay rules, teams, progression calculations, save keys, journal serialization or sprite assets.

Verification: production-build smoke covers six viewports, focus, save/reload, hidden undiscovered identities, filters, entry and rewards navigation. Phase 4 smoke additionally compares final party survivors to standings. Existing test suite and all prior smoke checks remain in CI. Local browser installation is unavailable; GitHub CI captures visual evidence for review.

Approval required before merging or deploying.
