# Phase 6 — Collection interfaces

- Team Builder: owned-build search and existing form filters feed a keyboard-accessible, paginated card grid (12 per page), with selection state and larger front-sprite previews. The existing selected build state remains the single source of truth. Team members have larger front sprites and type chips. Team name spans the saved-team panel.
- Drafts: starter, regional and replacement drafts share the responsive front-sprite cards, visible abilities and type chips, and compact selected-Pokémon sprite summaries. All draft pools, selection and eligibility rules remain unchanged.
- Pokédex: front sprite enlargement and one shiny control per detail view. Unknown and encountered visibility rules stay unchanged.
- Moveset editor: section shortcuts, search result counts, more usable touch targets, and live EV-budget gauge. Legal item/move pools, stats calculations, validation and persistence are unchanged.
- No new storage keys, sprite files, dependencies or battle changes. Existing asset bytes remain untouched.
- Phase 6 browser smoke test covers search/pagination, selection, add/remove, editor, active draft and detail zoom at 320×568, 390×844, 430×932, 844×390, 768×1024 and 1440×900. Existing regression steps remain enabled. Screenshots are uploaded to the no-deployment UI review workflow.
- Review and verify before merge. No Phase 7 work.
