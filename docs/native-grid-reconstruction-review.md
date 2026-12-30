# Native-grid reconstruction review (draft — not approved)
 
The Dec 25–26 and Dec 29 five-form batches share the exact same file resolver across battle, Pokédex, builder, and other sprite displays. This proposal changes only those existing native PNGs and their asset integrity test, not layout, measurements or game logic. All older customs and official assets are unchanged.

The original pre-downscale normal artwork was recovered and used as a guide. The approved native positions and silhouette are the source of truth because raw archive renders omit some localized post-conversion corrections. For each interior native pixel, source samples vote for an existing approved palette entry, in aligned locally matching regions. Small low-contrast color speckles are consolidated into neighboring clusters where supported. No smoothing, new colors, scaling, or alpha changes are introduced. Normal-to-shiny changes use the corresponding existing approved palette. More aggressive candidates with visible color drift were rejected.

All 40 candidate PNGs have exactly the original canvas (96×96, except Galarian Weezing at 112×112), per-pixel alpha masks, and existing palette membership. All normal and shiny pairs have identical alpha masks; filename routing is unchanged. Original files remain on main until approval.

This is a **first-pass reconstruction**, not a fully hand-placed redrawing. Butterfree wing facets and body, Fearow feather separations/beak, both Raticate fur/limb detail, Hitmonchan gloves, both Weezing surface textures and seams, and Seaking fin/horn edges deserve individual review. Do not merge until approved; metrics are a texture review signal, not proof of artistic quality.

The related rendering-only change is tracked separately; no preview-only HD source is required. Keep one native image per view and palette.
