# Mega Arena

[Play Mega Arena](https://zombiecowboyog.github.io/Mega-Arena/)

Mega Arena is an unofficial, noncommercial, single-player Pokémon battle game focused on collecting and using Mega Evolutions and Primal forms. Build teams, challenge AI trainers across nine regional leagues and compete in varied battle formats.

## Getting started

You begin with 36 Pokémon and six Megas, including a ready-to-use starter team. Start with a Practice battle, edit your team in Collection, or draft a Regional Nuzlocke to earn collection rewards.

- **Play:** Practice, Regional Nuzlocke, Battle Frontier, Z-A Royale, World Masters, Multi Battles, Battle Royal and Legendary Boss Battles.
- **Collection:** Build and save Singles and Doubles teams, draft new lineups, claim unlocks and explore your Pokédex.
- **Progress:** Review battle records, acquisition history, achievements, daily challenges and the Hall of Fame.

Mega Evolution and Primal Reversion share one team slot. Rewards unlock additional Pokémon and eligible Megas as you progress. Each mode describes its specific team restrictions and reward rules.

## Saving your game

Your progress is stored locally in your browser; no account is required. Use **Collection → Teams → Save & transfer → Game save backup** to export a full save or restore a compatible backup on another device. Restoring replaces your current save. Team collections and battle replays also support separate exports. 

## Development

Requires Node 22+. Install with `npm install`, run `npm test`, and start the development server with `npm run dev`. Use `npm run build` to create the static production build. GitHub Actions runs the unit tests and production browser smoke tests before deploying to GitHub Pages.

The automated battle-testing lab is separate from the player interface. Open the development build or [the lab-enabled site](https://zombiecowboyog.github.io/Mega-Arena/?lab=1) and choose Progress → Lab. Its simulations do not award player progression or contribute to player records.

[Archived development history and balance notes](docs/development-history.md)

## Credits & licenses

Pokémon and its associated artwork belong to their respective rights holders. Mega Arena is an unofficial fan project and is not affiliated with the Pokémon Company. The battle engine uses Pokémon Showdown / @pkmn/sim (MIT). Sprite and portrait attribution is provided in the game's Credits & licenses section.
