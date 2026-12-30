# Mega Arena — development Sprite Lab

Run `npm run dev` and open **/sprite-lab.html** on the local development server. The extra HTML entry is intentionally not part of the default Vite production build. This lab does not import gameplay, invoke battle actions, or use localStorage/cloud data.

- Read-only custom sprites follow the existing exact registry and per-Mega display scales.
- Compare normal front, normal rear, shiny front, shiny rear against the base and an official-design or approved custom benchmark.
- Fixed display-size presets correspond to the desktop/mobile singles and doubles/Battle Royal battle image boxes; integer modes remove individual scale and CSS shadow for native inspection. These are calibration previews, not a live battle session.
- Local candidate images use object URLs; adding them does not edit the project or publish anything.
- Native dimensions, foreground palette count, partial alpha, visible bounds and normal/shiny alpha differences are computed from loaded images. More than 41 colors is an audit flag, not an automatic rejection.
- Review queues document findings as of the 2026-12-30 asset audit, not automatic quality judgments. Reassess after asset corrections.

## Audit baseline

All 37 dedicated custom Megas (148 PNGs) were measured on main `62f634bd` and compared with the last confirmed successful deployment `4182bbb9`. Main excludes two severe export outliers from the otherwise 14–35 visible-color range: Clawitzer and Golem. The previously deployed eight additional high-color quartets have corrected assets on main, pending verification of the successful build. Preserve approved artwork while repairing exports. The lab does not alter those assets.
