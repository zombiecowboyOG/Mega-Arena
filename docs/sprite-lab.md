# Mega Arena — development Sprite Lab

Run `npm run dev` and open **/sprite-lab.html** on the local development server. The extra HTML entry is intentionally not part of the default Vite production build. This lab does not import gameplay, invoke battle actions, or use localStorage/cloud data.

- Read-only custom sprites follow the existing exact registry and per-Mega display scales.
- Compare normal front, normal rear, shiny front, shiny rear against the base and an official-design or approved custom benchmark.
- Fixed display-size presets correspond to the desktop/mobile singles and doubles/Battle Royal battle image boxes; integer modes remove individual scale and CSS shadow for native inspection. These are calibration previews, not a live battle session.
- Local candidate images use object URLs; adding them does not edit the project or publish anything.
- Native dimensions, foreground palette count, partial alpha, visible bounds and normal/shiny alpha differences are computed from loaded images. More than 41 colors is an audit flag, not an automatic rejection.
- Review queues document findings as of the 2026-12-30 asset audit, not automatic quality judgments. Reassess after asset corrections.

## Audit baseline

All 37 dedicated custom Megas (148 PNGs) were measured on main `62f634bd` and compared with the last confirmed successful deployment `4182bbb9`. Main excludes two severe export outliers from the otherwise 14–35 visible-color range: Clawitzer and Golem. The previously deployed eight additional high-color quartets have corrected assets on main, served by successful deployment run 52844962395. The corrected palettes did not solve the visual issue: the approved-reference PDF and gameplay screenshots show the same weak pixel structure. Preserve approved design and pose while repairing exports. The lab does not alter those assets.

## Pixel-cluster and display diagnostic

A limited palette does not guarantee deliberate pixel art. The lab measures isolated interior color pixels (no same-color cardinal neighbor; only pixels with all four neighbors opaque) and interior color transitions. Both are indicators, not hard pass/fail rules. Compare them against anatomy-appropriate approved examples. The integer-device-pixel option removes the fractional scale transform and drop shadow for an A/B preview, adjusting size to the nearest physical-pixel multiple where the available width permits. It does not change the actual game renderer or sprite bytes.

Reference measurement: the 96 official-design normal front sprites had a median isolated interior color rate of 8.2% (3.6–15.2% range). Corrected Butterfree (43.0%), Espeon (32.4%), Carracosta (23.3%) remain outliers. Do not treat color reduction alone as a sprite repair. Verify the exact approved source revision before converting, and compare the candidate visually at native and gameplay sizes before replacing any production sprite.

## Front and rear art pilot

Espeon and Carracosta show a second, development-only front candidate when selected. Neither replaces production art. Both fronts and rears are approved; palette-only shiny candidates now await visual approval. The 96×96 exports have hard alpha, 17 and 17 foreground colors, and isolated interior rates of 24.5% and 16.1%, respectively (current 32.4% and 23.3%). Compare at the battle-size presets, and review silhouette changes: Espeon overall visible bounds 85×84 vs 88×84; Carracosta 82×62 vs 89×62. The native metrics are not visual approval. Both fronts approved by the user.

The richer Espeon front reinstates volumetric shading after the flat 9.0% isolated pixel pass was rejected for visual simplicity. Its 20.4% score is still an improvement on 32.4%, but remains above the official reference range; visual judgment is necessary.

Symmetry revision: matching ear height, width, motifs and three tassels each; the tail remains separate. Native isolated interior rate is 24.5%, so the richer shading remains a visual-quality tradeoff.

Rear candidates: Carracosta 82×62 foreground (matches front), 16 colors, 13.7% isolated interior colors. Espeon 81×84 foreground vs front 85×84, 17 colors, 22.2% isolated interior colors. Both 96×96 and hard alpha with matched foot baselines. No production sprites replaced.

Shiny candidates use deterministic color substitutions on the exact approved 96×96 raster, matching the existing yellow-green/teal Espeon and turquoise/olive Carracosta palette families. All four normal/shiny alpha comparisons are exactly zero. Espeon front preserves the red jewel while remapping the shared source shade elsewhere on the body to olive, resulting in 18 foreground colors. No normal asset or production sprite changed.

## Butterfree fresh-art gameplay conversion

New front/rear source artwork approved before conversion; exact palette-only high-resolution shinies retain the same alpha. The 96×96 native export is staged for visual review, not deployed. Nearest sampling, hard alpha, same 88px foreground width and hovering center, no dither. Front/rear bounds 88×75 and 88×72; normal colors 30/31, shiny colors 38/40; alpha differences zero. Isolated color rates 37.7/40.2% on normal front/rear and 36.4/39.7% shiny. Prismatic membranes remain more noisy than Ariados; do not treat this export as a final quality pass. Existing display scale 80% preserved.
