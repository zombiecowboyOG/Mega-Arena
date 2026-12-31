# Mega Arena sprite production standard v1.1

> **Current user-approved workflow (Mega Clawitzer, December 29, 2026):** Match *visual pixel clustering* to approved Mega Arcanine, Roserade, Golem, Slurpuff and the species' actual base front/back. Do not shrink art to 96×96, upscale it again, or show low-resolution conversions as artwork approval candidates. Generate and polish full-resolution artwork with deliberately placed, consistent square color clusters, hard stepped edges, selective colored contours, and no smooth illustration gradients. Approve the full-resolution front, back, and shiny quartet first. Retain approved high-resolution masters unmodified. At implementation only, follow the successful Slurpuff import: direct single nearest-neighbor/point sample into the existing site's transparent native canvas, no averaged interpolation or repeated resampling. Compare actual in-game rendering; if quality is lost do not silently redesign. Use the existing resolver, naming, test and deployment pipeline. This rule supersedes any older native-first or native-preview approval language below.

Approved stages 1–10. Applies to every custom Mega remake in National Dex order. Keep legacy assets live until each replacement is approved. Review height and weight; revise written designs only for significant visual problems.

## Visual identity and anatomy
Strict Generation V battle art; new poses emphasizing Mega design; match base outline style; extra detail only as needed; effects only if specified. Preserve unchanged anatomy exactly; interpret unspecified details using official Mega conventions. Determine proportions individually. Minor anatomical asymmetry and visually appealing stylized connections allowed. Prioritize readability when design conflicts; document deviations. Lock unrelated features during corrections.

## Perspectives and scale
Standard front and rear three-quarter battle perspectives, full body, similar poses with minor readability adjustments. Natural occlusion; preserve anatomical left/right placement. Rear details follow written design and base rear anatomy. Approve front before generating back. Choose size by height, anatomy and readability; Mega may be smaller. Default canvas 96×96, larger when necessary; large Pokémon practical, small ones comparable to official examples. Same native scale across views. Ground contact on battle baseline; appropriate floating elevation. Plan dimensions with height and weight.

## Pixel standards
Match official Gen V native density and base lighting. Preserve base colors unless design changes them. No fixed color cap; disciplined palette, deliberate pixel clusters, simplified textures, distinct reflective highlights, sparse appropriate dithering, crisp edges with selective internal anti-aliasing. Reconstruct native pixel grid and polish. Transparent lossless PNG, no blurred exterior edges. Preview at integer nearest-neighbor scales.

## Shinies
Adapt base shiny palette; inherited features match official shiny, new features complementary; subtle shinies individually assessed. Identical geometry and alpha to normal. Preserve shading placement, adapt ramps, same color mappings across views. Effects follow official shiny conventions where available. Plan palette before generation; deterministic recoloring and localized color polish.

## References
Use Mega Arena base normal/shiny front/back assets. For post-Gen V use best available Gen V-style sprites and official artwork. One to three relevant official Mega benchmarks by anatomy/material/design. Use official Pokémon and approved Mega Arena customs as style benchmarks. Supply labeled individual images and combined reference sheet. Written design overrides visual references and legacy custom sprites. Appropriately licensed third-party assets with attribution; distinguish fan sprites from official assets.

## Production
Choose new front generation or base modification individually; one prepared concept. Generate back from approved front and official rear references. Polish full-resolution pixel clusters before each approval; export native files only for installation. Choose precise correction method; major edits by severity. Reject unrelated changes and restore previous version. Change methods after repeated failures; defer persistent failures. Mandatory normal pixel polish before shinies. Retain original and accepted revisions. Select image model individually.

## Approval
AI inspection first; user reviews front, back, completed shinies. Score ten categories out of ten: Gen V authenticity, design fidelity, recognizability, anatomy, front/back consistency, pixel placement/outlines, palette/shading, size/positioning, pose/silhouette, shiny consistency. Final minimum 90/100 and each >=8; critical errors fail regardless. Intermediate stages assess applicable categories only. Scores are visual judgments, not objective measurements. Verify PNG dimensions, transparency, shiny alpha/geometry and alignment programmatically where possible. Inspect full-resolution artwork for approval; verify actual native site files after approval, comparing base and approved customs on checkerboard/light/dark. Test battle presentation before deployment. Update master reference after each approval; record dimensions, palettes, alignment, sources and revision history.

## Per-Pokémon preflight
Dex number/name; verified approved design and source; base normal/shiny front/back asset paths; 1–3 official benchmarks and reasons; unchanged/changed/new anatomy; front pose and rear blueprint; normal/shiny color mappings; height/weight; canvas and visible bounds; baseline/elevation; generation model/method; explicit exclusions. Stop if required references or approved design are missing. Do not generate until preflight is ready.

## Generator instruction
Create one authentic Generation V normal front battle sprite using the labeled references and approved design. Preserve unchanged anatomy, use the planned new pose and scale, match base outlines and lighting, deliberate crisp pixel clusters and disciplined palette. No unauthorized features or effects, no text or background. Follow the per-Pokémon blueprint. Produce rear only after front approval; derive shinies by recoloring final normal sprites.
