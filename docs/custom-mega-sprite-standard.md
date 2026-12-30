# Custom Mega sprite standard

> **Current user-approved workflow (Mega Clawitzer, December 29, 2026):** Match *visual pixel clustering* to approved Mega Arcanine, Roserade, Golem, Slurpuff and the species' actual base front/back. Do not shrink art to 96×96, upscale it again, or show low-resolution conversions as artwork approval candidates. Generate and polish full-resolution artwork with deliberately placed, consistent square color clusters, hard stepped edges, selective colored contours, and no smooth illustration gradients. Approve the full-resolution front, back, and shiny quartet first. Retain approved high-resolution masters unmodified. At implementation only, follow the successful Slurpuff import: direct single nearest-neighbor/point sample into the existing site's transparent native canvas, no averaged interpolation or repeated resampling. Compare actual in-game rendering; if quality is lost do not silently redesign. Use the existing resolver, naming, test and deployment pipeline. This rule supersedes any older native-first or native-preview approval language below.

Apply to every custom Mega. The user selected the original approved Mega Roserade and Mega Arcanine sprites as the gold-standard visual benchmarks. Golem remains a useful benchmark for hard surfaces and layered rock. Consult the current approved sprite reference sheet alongside the base sprite and master design. Preserve already approved designs, and do not replace artwork solely to force identical pixel density.

1. Consult the latest master Mega design reference and the base species' actual site sprite. Keep recognizable anatomy, characteristic features, and silhouette while making the Mega distinctive.
2. Compare at native resolution and at the same displayed scale against the base sprite and two or three relevant official Mega forms as represented on the site. Golem's calibration references were Mega Pidgeot, Mega Blastoise, and Mega Ampharos. Choose useful analogues for each species.
3. Refine pixel clusters, selective dark outlines, controlled palettes, meaningful highlights and shadow planes. Use visible, consistent square pixels, no smoothing or gradients, no excessive texture or isolated noise. The goal is cohesive Gen V-style battle artwork, not simply maximizing or minimizing pixelation.
4. Make a four-view set: regular front, anatomically consistent regular rear, shiny front, shiny rear. The rear is a true opposite-facing view, not a mirrored front; match limb count, claws, hide/markings, attachment points, occlusion, body proportions, and silhouette. The shiny is a palette variation of the same geometry. Inspect the full-resolution artwork before approval, then confirm in-game rendering after implementation.
5. Keep each species' appropriate physical size rather than imposing a universal scale ratio. Propose and approve height/weight per Mega, record them in customMegaMeasurements, and consider the effect of weight on battle mechanics. Compare the actual visible bounds against the base and other Megas in the site layout; only adjust display scale when justified.
6. After full-resolution quartet approval, export all four sprites as transparent PNGs on the site's 96×96 canvas using one direct nearest-neighbor sample and consistent alignment. Confirm native pixel clarity, margins, grounding/floating pose, and shiny correspondence. Keep the same palette-specific file naming scheme in public/sprites.
7. Show the proposed artwork and refinements for approval before replacing earlier approved art. For retrospective passes, do not change an approved design merely for stylistic consistency; target only issues identified in comparison.
8. Add the resolver entry, validate all four paths and the marked base fallback, update measurements and tests, run the build/test workflow, and verify deployment before declaring the change live.

## Current review guidance

- Arcanine and Roserade: retain approved gold-standard artwork.
- Butterfree: retain original approval; earlier refinement attempts were reverted.
- Miltank and Carracosta: approved finer-pixel refinements address their former coarse appearance.
- Golem: retain approved rock shading and crystal detailing.
- Jolteon: if reviewed, assess electrical accents, neck-ruff shape, limb readability and controlled highlights at game size.
- Fearow: retain approved pixelation; consider selective feather contrast only if comparison identifies an issue.
- Plusle: preserve compact size and simple, readable features; do not add detail solely to match larger Megas.

Use the benchmarks to judge rendering, not as a universal template for size, palette, anatomy or complexity. Each proposed revision requires approval.
