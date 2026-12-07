# Mega Arena — v0.1 source prototype

**[Play Mega Arena](https://zombiecowboyog.github.io/Mega-Arena/)**

Unofficial single-player browser battle sandbox using @pkmn/sim 0.11.0, a modular Pokémon Showdown engine. Static Gen V-style sprites, no move animations. The engine is separated from the interface for future multiplayer.

## Start locally
Install Node 22+, then run npm install, npm test, and npm run dev. For static hosting npm run build creates dist/. Set GitHub Pages source to GitHub Actions.

## Current playtest scope
Venusaur through Golem (National Dex #003–076), plus Mega Jolteon. Later Mega Stones and unreleased Primal Orbs are rejected in team imports. Custom entries follow Kanto Layout 09; names of custom Mega Stones and the exact Spearhead move list are provisional. Custom abilities are implemented but require battle-specific playtesting. The sandbox does not enforce every official learnset restriction; added moves are documented and Power-Up Punch is prohibited for Machop's line.

## Scope and verification
- Singles sandbox; import up to six Pokémon per side via Showdown team text; sample teams include Jolteon and Charizard.
- Mega Jolteon: Kanto Layout 07, printed page 56: Electric, Electromorphosis, 65/70/85/140/110/155. Jolteonite is a provisional item name. Base sprite is a placeholder.
- Official forms are supplied by the pinned simulator; coverage and engine behavior remain to be tested.
- RandomPlayerAI is a baseline opponent. Doubles, multiplayer, competitive legality, generated teams and advanced AI are not implemented.
- Unit tests cover protocol helpers and roster construction only. Dependency installation, browser build, full battle integration and deployment remain unverified. This is not yet a finished playable release.

## Next acceptance tests
Install/build; verify custom Dex and format registration; test both Mega Evolutions, one Mega per side, moves, switching, ability activation, team saving, and mobile layout. Then import source-verified Kanto and Johto entries and test custom abilities.

## Attribution
Pokémon and sprites belong to their respective rights holders. Pokémon Showdown / @pkmn/sim are MIT-licensed; preserve upstream notices. Unofficial fan prototype, not affiliated with Pokémon or Showdown.

## v0.3
Mega Evolution and Primal Reversion only: Terastal and Dynamax clauses apply, and team imports reject Z-Crystals, Gigantamax flags/forms, and other gimmick moves/forms. Primal Groudon and Primal Kyogre count as Mega equivalents, with their Red Orb and Blue Orb subject to the same staged release restrictions. Neither is selectable until the Hoenn release. Regular regional forms remain available. The Mega roster and team picker are sorted by National Dex number. Select any released Mega build and use Random team with this Mega to replace your team with the chosen Mega and five random regular final-stage species.

## v0.4
Battle settings include Easy (random legal moves), Normal (type-aware move scoring with some randomness), and Hard (heuristic move selection, switching, setup, recovery and hazards). AI is not a full competitive search engine. Fast, Normal and Slow presentation speeds pace battle messages without changing engine outcomes. The arena message panel displays one event at a time; new choices are held until playback finishes.

## v0.5
Player vs AI or AI vs AI, with separate difficulty controls in spectator mode. Select either random teams, your team, or the initial 17 official trainer party variants. Trainer parties preserve the indicated game-version species (including unevolved members); moves, items, levels and EVs are Arena presets. AI trainer teams equip only the version-specific ace's released Mega, if available. Player-controlled trainer teams can select any released team member as Mega, or none, and load the party into the builder. Raichu X/Y preferences are provisional when the source game has no actual Mega form. Sources: Serebii Let's Go gym/Elite Four rematches, HGSS rematches, Bulbapedia Red Mt. Silver party.

## v0.10 — Random Battles presets
Official builds prefer role-specific sampled data from [pkmn/randbats](https://github.com/pkmn/randbats) (Gen 9, Gen 8, Gen 7; source blob hashes in the vendored modules). The generator selects a legal, coherent four-move combination, ability and item from a single role; Arena keeps level 100 and role-based EVs/natures rather than Randbats level scaling. Dedicated historical Mega roles take priority, then compatible base-form Randbats adaptations for newer Megas. If no compatible role exists the UI labels the Arena fallback. Tera and Z-dependent roles are excluded, and known move/item dependencies are checked. Custom Mega movesets are retained. This is not an exact replay of Showdown's full random-team generator.

## v0.12 — Regional Nuzlocke
Draft six Pokémon from three options per round, then lock one Mega and the exact six builds. Kanto currently has eight Gym Leaders (Brock through Giovanni), four Indigo Elite Four members, and Blue as Champion (FireRed/LeafGreen Blastoise lineup; Mega Blastoise is the designated ace), using the existing competitive trainer adaptations. Every victory starts a new battle with the same original team, restoring HP, PP, status, consumed items and fainted members. Losing, drawing or forfeiting ends the run. Refreshing mid-battle is a forfeit; technical engine errors may retry the same stage. Browser localStorage preserves the draft, progress and regional crest records (including best difficulty and number of clears). Crests are associated with individual Mega forms, visible in the Mega roster and build preview. Other regions remain locked until their trainer routes are implemented.

Regional route policy: prioritize the iconic main-series League lineup rather than forcing a single game version across all trainers. Giovanni remains Kanto's eighth Gym Leader, Blue its Champion, and Trace and Red remain optional opponents. Future regional routes will use Steven for Hoenn, Cynthia for Sinnoh, and Iris for Unova. Existing regional crest records are preserved; unfinished Kanto runs use Blue for their final stage.

## v0.14 — Doubles
Choose Singles or Doubles under Battle Setup. Doubles needs at least two team members per side and uses the same custom Dex, National Dex rules, one Mega slot and no other gimmicks. Choose two leads, then choose a move/target or switch for each active Pokémon and confirm the combined action. The AI evaluates both enemy positions and penalizes damage to its ally from spread attacks. Teams has a separate Singles/Doubles build selector. Regular doubles presets use Gen 9 Random Doubles Battles role data when available, newer Mega and unsupported species are labeled adaptations; saved teams and singles presets are unchanged. AI and trainer-generated teams adapt to the selected format. Regional Nuzlocke and automated playtesting remain singles in this version.

## v0.16 — Cosmetic form consolidation
Cosmetic patterns, trims, hats, palettes and equivalent forms are removed from selectable catalogs. Mechanical differences in stats, typing, abilities, required items, and Tatsugiri's Order Up interaction remain. Mega Magearna's redundant Original palette is represented by standard Mega Magearna. Random teams and drafts sample species families before their eligible forms, and complementary teams rank at most one best form per family. Existing saved teams and locked runs remain intact; unfinished drafts map available cosmetic aliases to retained entries or report if a new draft is needed.

## v0.17 — Random regional champions
Each new run locks a randomly selected route: Kanto Blue/Red/Trace (Trace's two versions split his one-third chance), Hoenn Steven/Wallace (Juan replaces Wallace as Gym Leader if needed), Unova Alder/Iris, Alola Hau/Kukui. Other regions have their existing single champion. Alola's Elite Four remains unchanged. Wallace's Champion roster is his Emerald League party, ace Milotic. Existing runs retain their original routes and existing crests remain valid.

## v0.18 — Champion team variants
New runs select a named Champion uniformly, then select one of that Champion's distinct available parties uniformly. Blue (six FRLG initial/rematch teams), Red (three generations), Trace (two versions), Lance (initial species-clause adaptation/rematch), Steven (two ORAS League teams), Cynthia (three BDSP teams), Iris (standard/Challenge Mode rematch), Hau and Kukui (three starter-dependent teams each), Leon (three starter-dependent teams), and Geeta (initial/Indigo Disk) are supported. Wallace, Alder and Diantha retain their existing fixed League parties. Variants are stored as the final route key, preserving the selected opponent across reloads. Juan substitution is unchanged. Mega-only rules and six distinct species remain enforced.

## v0.19 — Doubles challenges and playtesting
Both modes have a Singles/Doubles selector. Drafts and generated opponents use the selected format's presets, then lock the exact six-member team and randomized champion route. In Hoenn, Tate and Liza share one doubles battle. Regional crests are independent for singles and doubles; old region-keyed records remain singles. Existing locked runs remain unchanged. Headless tests use the real doubles simulator, 2/4/6 member randomized parties (six against trainers), and per-position Mega damage/activation metrics. JSON reports include battle format.

## v0.20 — Tactical AI
Easy still chooses random legal actions. Normal and Hard estimate speed order, direct damage and incoming threats from visible species, revealed moves/items, HP percentages, boosts and public field effects. Hard considers switching costs, entry hazards, safe setup, recovery and speed control. Doubles jointly ranks paired actions, rewarding coordinated Protect/spread attacks, Helping Hand, useful focus fire, and avoiding overkill, duplicated switches and redundant support. Estimates are heuristic, not exact damage calculations or a guaranteed optimal strategy. Opposing unrevealed moves, items, EVs and actual speed stats are not used.

## v0.21 — Game-title crests and ball ranks
Regional Singles and Doubles crests use original paired game titles and matching color accents. Each displays the best earned ball: Poké Ball (Easy), Great Ball (Normal), Ultra Ball (Hard), Master Ball (Hard with no player Pokémon fainting anywhere in the entire run). Player-side simulator faint events are tracked across all battles, including doubles, healing, revival and technical retries. Legacy Hard records without verified flawless history remain Ultra Ball. Repeated clears retain the highest rank and increment the clear count. Earlier untracked battles cannot qualify for Master Ball. Active runs show current faint count and possible ball rank.

### v0.21.1 — Locked-move target fix
Use the simulator's requested target field rather than falling back to ordinary move metadata. Meteor Beam and other locked/recharging actions do not accept another target on continuation. Required target positions remain valid even if a partner has fainted; the simulator decides the resulting failure or retargeting. Applies to automated playtesting, both AI sides, and manual doubles.

## v0.22 — Battle information
The battlefield now displays turn number, weather, terrain, rooms, both teams' side conditions (hazards with layer counts, screens, Tailwind), and compact active stat-stage indicators. Expand Active Pokémon effects for volatiles such as Substitute, confusion, Taunt, Encore, Leech Seed, Protect, charging and recharge. The display follows public simulator protocol events in playback order, handles field/side resets, switching, form changes, boost changes and swaps, and never reveals hidden opposing information. Timers are not guessed when exact remaining durations are unknown.

## v0.23 — Named team collections
Save any validated team under a name, independently for Singles and Doubles. Existing single-team local storage is migrated into the Singles collection without deleting its original key. Load, rename, overwrite, save as a new team, duplicate, delete, import Showdown text and export individual team text. JSON backups merge both collections without replacing existing entries; name conflicts receive suffixes. Saved teams are selectable on either side of a matching-format battle, including AI vs AI. Ordinary drafts and generated teams use the editor's selected format. Nuzlocke locked teams remain independent. Local browser storage is not cross-device sync; export backups before clearing browser data.

## v0.24 — Hall of Fame
Completed Nuzlockes save an independent snapshot in the same local progress record as the earned crest. Each entry retains its exact team, route, Champion variant, difficulty, format, actual run ball rank, faint count (when tracked), and completion date. Filter/search entries, export exact team text or all Hall records, or copy a winning team into the appropriate named team collection. The last retained legacy completed run can be recovered if its full team and route are available; older aggregate crest counts are preserved without inventing historical teams or dates.

## v0.25 — Persistent battle statistics
Track ordinary player battles, regional Nuzlocke battles, spectator sides and automated playtests independently. Aggregates are keyed by Mega, source, format, difficulty, opponent and team size (plus own AI difficulty when relevant). Record wins/losses/draws/forfeits, turns, actual transformation, survival, direct move damage and explicit Mega ability activations. Technical errors are excluded; unresolved headless tests remain visible but do not count toward win rate. Both spectator sides are recorded separately. Each finished playtest battle is saved immediately. Filter and export statistics through the Stats tab. Previous untracked battles cannot be reconstructed. Local aggregates are historical observations of Arena AI/builds, not universal competitive ratings.

## v0.26 — Competitive preset audit
Reviewed all 817 Singles and 817 Doubles presets for legal moves and actual competitive synergy. The first pass flagged 126 Singles and 136 Doubles presets for manual/heuristic review; all passed legality. The refinement layer preserves legal mixed coverage while correcting nature and Speed-investment conflicts, weak off-category attacks, unsupported charging moves, typed signature STAB, and low-priority doubles hazards. Pheromosa explicitly uses Naive, 252 Atk / 4 SpA / 252 Spe, Life Orb, Close Combat/U-turn/Ice Beam/Poison Jab in Singles or Protect in Doubles. Mega Poliwrath's unsupported Rest is replaced with a coherent coverage/support option; approved Mega stats, typings, abilities and move-access rules are unchanged. Existing saved and locked teams are not regenerated. Audit flags remain review suggestions, not blanket restrictions on custom builds. New presets apply to generated teams and playtests; previously collected statistics remain historical observations of the earlier builds.

### Official Mega availability (Regulation M-D, December 2, 2026)
Mega Darkrai, Mega Zygarde, Mega Magearna (including its cosmetic Original variant) and Mega Zeraora are deferred until official abilities are released. Their underlying data and base forms remain available; only the Mega forms and stones are excluded from playable selections and validated teams. Older confirmed Megas and approved customs remain enabled. The V2 benchmark opponent panel is pinned to the original 20 opponents for continuity.

## Role-aware performance tracking
The restored Mega Raticate uses Strong Jaw, 55/136/75/40/75/132 base stats and its original Singles/Doubles sets. Intended roles are explicitly recorded for the eight previously benchmarked Megas; other Megas remain unassigned until reviewed. Role telemetry version 1 is shared by automated tests and ordinary, regional and spectator battles. It tracks post-evolution direct damage, attack attempts, direct/priority/setup/revenge KOs, multi-KO games, active turns, switch-ins, physical/special damage received, self/ally healing, friendly damage, actual stat/status changes, protection events, pivot exits and attributable hazards. Revenge KOs are a conservative protocol proxy (enemy that directly KOed an ally before the Mega entered); setup KOs use observed offensive boosts; hazard damage is only credited when attribution is known. Protection events are not estimates of damage prevented. Passive abilities may lack explicit attribution. Old records are retained but excluded from new metric denominators, never filled with fabricated zeros. Role-aware league reports are separate from historical reports. Win rate remains contextual, not an automatic pass/fail rule.

### Shiny unlocks

In human-controlled singles, doubles and regional challenges, each starting Pokémon form receives one 1/256 cosmetic shiny roll on its first actual entry per battle. A success is saved immediately in browser-local storage, automatically enables its appearance, and remains unlocked after a defeat or a lost Nuzlocke run. Team slot toggles select normal or shiny appearance across teams; distinct starting forms are separate, and Mega forms share their starting form's unlock. Opponents and spectators do not earn unlocks. Shiny sprites use Showdown's Gen V shiny assets and the pinned PokéAPI Z-A shiny artwork (DoveKyle / MyMarshlands); Mega Butterfree uses the original licensed Dracoyan shiny battlers; other custom Megas use base-species sprites with the Mega marker in both normal and shiny palettes. Missing assets degrade to available sprites. Unlocks are specific to the browser/profile and can be lost if site data is cleared.

### Mega Farfetch'd release and Mega Slowbro revision

Mega Farfetch'd (Kanto): Normal/Flying, Sharpness, 52/135/65/58/67/100 (477 BST), added moves Sacred Sword, Mighty Cleave, Bitter Blade. Provisional stone name Farfetch'dite. Uses the marked normal/shiny base sprite pending dedicated artwork. Initial role presets prioritize slicing attacks. Mega Slowbro uses the approved Quiet doubles preset (252 HP / 252 SpA / 4 SpD, zero Attack and Speed IVs, Muddy Water / Psyshock / Trick Room / Protect); singles is unchanged.

### Mega Dodrio release

Mega Dodrio: Normal/Flying, Triple Threat (single-target damaging moves hit three times at 40% damage per hit; existing multi-hit and spread moves unchanged), 60/140/85/70/75/140 (570 BST), no added moves. Provisional stone: Dodrionite. Initial Jolly physical presets use Double-Edge, Drill Peck, Knock Off and Jump Kick (Singles) or Protect (Doubles). Uses marked normal/shiny base sprites pending dedicated artwork.

### Mega Dewgong release

Mega Dewgong: Water/Ice, Snow Warning, 90/90/110/100/125/60 (575 BST), added move Aurora Veil. Provisional stone: Dewgongite. Initial Calm special-wall presets use Ice Beam, Surf, Aurora Veil, Encore (Singles) or Blizzard, Hydro Pump, Aurora Veil, Protect (Doubles). Marked normal/shiny base sprites pending dedicated artwork.

### Showdown-style team editor

Sample Singles and Doubles sets remain the default when adding Pokémon. Edit any slot to select a sample or customize the held item, starting ability, nature, four moves, EVs, IVs, nickname, gender, level and happiness; the editor previews calculated base and Mega stats. Save keeps the existing browser-local team collections. Import / Export supports pasted Showdown text, text-file upload/download and clipboard copy. Imports and edits use the existing Arena legality rules (including custom stones, learnset changes, one Mega-equivalent slot and the EV cap). Shiny unlocks remain separate from imported sets. JSON collection backups are unchanged.

### Unique trainer aces

Every named trainer owns exclusive ace species across all regions, including optional opponents and Champion variants. Distinct official Mega forms can be assigned to different trainers (Red: Charizard X; Leon: Charizard Y; Lt. Surge: Raichu X; Trace: Raichu Y; Maylene: Lucario Z; Korrina: ordinary Mega Lucario). Rematches and alternate parties of the same person may reuse their own ace; the joint Tate & Liza battle may retain Tate's Solrock. Replacements come from existing party members, favoring the trainer's region. An assigned Mega form cannot silently fall back to another form. Regional readiness still requires the designated ace's Mega to be released. The audit is saved in reports/trainer-ace-audit.json.

### Editable regional drafts
After six draft picks, choose your Mega and edit each set using the visual team editor. Sample sets remain the baseline; drafted species/forms and the single chosen Mega are enforced. Edits persist with browser-local draft progress and are validated again before locking. Changing the Mega resets only the affected slots to their respective samples. No edits are allowed after locking, and general team presets and opponent builds remain unchanged.

### Personal defaults
Only in the regular teambuilder, check Save as Singles/Doubles default before applying. Regional draft edits are local to that run and cannot save or clear personal defaults. Personal defaults are stored locally by format and exact base/Mega form. Future player additions, drafts and generated teams use valid saved defaults; original samples, AI and benchmark catalogs are untouched. Restore original default removes the override without changing existing teams or locked runs. Invalid or obsolete defaults fall back to the original sample.

### Pre-battle trainer portraits
The opponent platform displays the selected named trainer before battle, and the regional challenge opens a pre-battle preview when choosing the next opponent. Portraits are sourced unchanged from Pokémon Showdown (https://play.pokemonshowdown.com/sprites/trainers/); artists are credited next to their sprite and in the generated trainer-sprites/credits.json file. Missing assets retain a named opponent without substituting an unrelated trainer. Pokémon sprites replace the portrait when battle starts.

### Practice battles are unrecorded
The main Battle page is for practice, including Player vs AI and AI vs AI. No result from this mode updates battle statistics. Only regional Nuzlocke battles are recorded in Stats. Automated playtests retain their separate live reports and JSON exports without writing to Stats. Historical practice, spectator and playtest rows are permanently removed from the browser statistics store on load; existing Nuzlocke records are retained. Separate benchmark reports and exported playtest files are unaffected. Existing shiny unlock behavior is unchanged.

### Full save backup and restore
In Teams → Full save backup & restore, export a versioned JSON snapshot of saved teams, personal defaults, shiny unlocks and toggles, regional progress (including editable drafts and locked teams), crests, Hall of Fame, Nuzlocke statistics and battle difficulty/speed preferences. Save unsaved team edits first. Restore validates the whole file, previews counts, then requires explicit confirmation to replace the existing save (no merging or duplicate counters). A failed write attempts to roll back every changed key. Active battles/playtests block backup and restore; in-progress battles cannot be resumed. Development benchmarks and independent exported reports are not included or modified. Backups are local files, not cloud sync.

### Optional damage calculator
The Battle page contains a closed-by-default damage calculator for move-selection turns in practice and regional challenges. It uses the player's individual stats and public field, status and boost information, with editable opposing HP/Defense/Sp. Defense EVs, nature and unrevealed ability assumptions. Revealed opponent items and abilities are used when known; private opponent sets are not read. It estimates conditional-on-hit damage ranges and KO probabilities, with base versus potential Mega stats when eligible. Standard and selected custom modifiers are modeled; complex variable-power, stateful and multihit interactions may be unsupported. Estimates exclude opponent actions, random critical hits, accuracy and most partner effects. No simulation, AI, statistics or crest rules are altered.

### Practice trainer unlocks
Named trainers on both sides of the Battle page are locked until that trainer has been defeated in a regional Nuzlocke, at any difficulty or format. A victory persists even if the rest of the run fails. Alternate parties for the same person unlock together; Tate and Liza require both individual victories or their joint doubles victory. Random teams, saved teams and automated playtests remain unrestricted. Prior regional wins are recovered from current history, Hall routes, recorded Nuzlocke wins and guaranteed opponents from older crests. Trainers not currently included in any Nuzlocke route remain locked until their encounters are added. Unlocks are stored in regional progress and included in full save backups.

### Recent battle replays
The Battle toolbar opens a separate replay viewer with automatic rolling storage of the five newest completed/forfeited interactive practice, spectator and regional battles. Automated playtest batches and technical failures never create replays. Recordings contain only presented messages and visible Pokémon states (species/form, HP percentage, status and shiny appearance), not private teams or simulator inputs. View with play/pause, previous/next, event slider and adjustable playback speed; export any replay as an independent JSON file, and open exported files without adding to the five-entry library. Recordings have a 400,000-character safety cap; unusually long battles are marked partial. Viewing does not run the battle engine, award unlocks or modify statistics. Full save backups include the bounded replay library; older backups without replay data restore an empty library. Separate development reports are untouched.

### Achievements
Hall of Fame contains a collapsible achievement collection with earned/locked and category filters, progress meters, and a dismissible notification for new milestones. The 37 achievements cover unique trainer victories, completed leagues, distinct Mega/Primal crests, Hard/flawless clears, format and regional milestones, and shiny discoveries. Progress is derived from existing durable regional records, trainer unlocks, and shiny unlocks; no extra counters or historical battle logs are stored. Older saves and full backups receive credit automatically without duplicating wins or Hall entries. Shiny discoveries from player practice still count as collection milestones; practice wins, spectators, replay viewing and automated playtests do not count as competitive progression. Achievements are cosmetic and never modify battle mechanics or rewards.

### Niche Battle Feats
The achievement collection now includes 25 additional one-time feats (62 total), such as Heracross defeating Pinsir, Plusle and Minun scoring a knockout together, and themed rivalry, partnership and tactical challenges. Player-controlled practice and Nuzlocke battles qualify for these cosmetic feats; statistics remain Nuzlocke-only. Direct lethal damage followed by a faint is required, excluding residual damage. Both partners must be alive and active when the lethal hit occurs. Regular and Mega forms count toward species-based feats; Mega Showdown specifically requires Mega Evolutions. Only earned feat IDs are stored (bounded by the catalog), included in full save backups. Previously played battles cannot retroactively award these specific feats because their source events were not retained. Replays, spectators and automated playtests cannot grant them.
