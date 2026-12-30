# Mega Arena — Batch 01 native-pixel review
Source: December 29 batch 01, commit c8815cdfa958f108dfcc6f983bcb9ae7666d105d.
Scope: five newly batch-produced custom Mega forms, 20 native 96×96 PNGs; older installed custom PNGs are unchanged.
Method: local existing-palette pixel substitutions only, no resize, AI redraw, blur or new colors; alpha masks, geometry and silhouettes are identical. Exact same source-coordinate substitutions carry into shiny art.
An isolated-pixel score is a diagnostic signal, not a quality grade. Intentionally isolated accents, boundary pixels, and diagonal traces are protected. This is a conservative algorithmic cleanup, not a hand-redrawn sprite or a recreation of lost HD detail.

| View | Normal coordinates adjusted | Original isolated % | Repaired isolated % |
|---|---:|---:|---:|
| butterfree-mega | 211 | 39.76 | 30.05 |
| butterfree-mega-back | 251 | 38.16 | 27.2 |
| raticate-mega | 104 | 20.65 | 15.48 |
| raticate-mega-back | 46 | 13.38 | 11.15 |
| raticate-alola-mega | 228 | 27.03 | 19.45 |
| raticate-alola-mega-back | 300 | 27.26 | 16.87 |
| fearow-mega | 85 | 29.47 | 23.73 |
| fearow-mega-back | 110 | 26.15 | 20.56 |
| arbok-mega | 145 | 21.21 | 17.45 |
| arbok-mega-back | 26 | 10.78 | 10.01 |

140 exact 3× exports represent all 35 currently registered custom Megas. 20 previews use repaired candidates; 120 are unmodified older native artworks. Default 96×96 -> 288×288; Galarian Weezing 112×112 -> 336×336. Every 3× output was round-trip verified against exact source pixel replication. No new details are invented.
No changes are approved or deployed yet. The 3× previews are separate from native battle assets; use actual native candidates for stage review. See JSON manifests for exact SHA-256 and coordinate changes.
