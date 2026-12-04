// Distinct main-series Champion parties, with Arena competitive movesets.
// Sources: Serebii FRLG Elite Four, LGPE Red, HGSS Elite Four, ORAS Elite Four,
// BDSP Elite Four, B2W2 Elite Four, USUM and SM Elite Four, SwSh Champion Cup;
// Bulbapedia Geeta (League Club Room). No extra lottery entries for identical parties.
const rows=[
 [
  "blue-venusaur",
  "Blue",
  "kanto",
  "Champion",
  "FireRed / LeafGreen — Venusaur",
  "Venusaur",
  "Pidgeot|Alakazam|Rhydon|Gyarados|Arcanine|Venusaur",
  "venusaurmega"
 ],
 [
  "blue-charizard",
  "Blue",
  "kanto",
  "Champion",
  "FireRed / LeafGreen — Charizard",
  "Charizard",
  "Pidgeot|Alakazam|Rhydon|Exeggutor|Gyarados|Charizard",
  "charizardmegay"
 ],
 [
  "blue-rematch-blastoise",
  "Blue",
  "kanto",
  "Champion",
  "FireRed / LeafGreen — rematch, Blastoise",
  "Blastoise",
  "Heracross|Alakazam|Tyranitar|Arcanine|Exeggutor|Blastoise",
  "blastoisemega"
 ],
 [
  "blue-rematch-venusaur",
  "Blue",
  "kanto",
  "Champion",
  "FireRed / LeafGreen — rematch, Venusaur",
  "Venusaur",
  "Heracross|Alakazam|Tyranitar|Gyarados|Arcanine|Venusaur",
  "venusaurmega"
 ],
 [
  "blue-rematch-charizard",
  "Blue",
  "kanto",
  "Champion",
  "FireRed / LeafGreen — rematch, Charizard",
  "Charizard",
  "Heracross|Alakazam|Tyranitar|Exeggutor|Gyarados|Charizard",
  "charizardmegay"
 ],
 [
  "red-gsc",
  "Red",
  "kanto",
  "Champion",
  "Gold / Silver / Crystal — Mt. Silver",
  "Venusaur",
  "Pikachu|Espeon|Snorlax|Venusaur|Charizard|Blastoise",
  "venusaurmega"
 ],
 [
  "red-lgpe",
  "Red",
  "kanto",
  "Champion",
  "Let's Go Pikachu / Eevee — challenge",
  "Venusaur",
  "Pikachu|Machamp|Arcanine|Lapras|Snorlax|Venusaur",
  "venusaurmega"
 ],
 [
  "johto-lance-first",
  "Lance",
  "johto",
  "Champion",
  "HeartGold / SoulSilver — first League, species-clause adaptation",
  "Dragonite",
  "Gyarados|Aerodactyl|Charizard|Kingdra|Salamence|Dragonite",
  null,
  true
 ],
 [
  "hoenn-steven-rematch",
  "Steven Stone",
  "hoenn",
  "Champion",
  "Omega Ruby / Alpha Sapphire — rematch",
  "Metagross",
  "Skarmory|Claydol|Carbink|Aerodactyl|Aggron|Metagross",
  "metagrossmega"
 ],
 [
  "sinnoh-cynthia-rematch",
  "Cynthia",
  "sinnoh",
  "Champion",
  "Brilliant Diamond / Shining Pearl — first rematch",
  "Garchomp",
  "Spiritomb|Roserade|Togekiss|Lucario|Milotic|Garchomp",
  "garchompmega"
 ],
 [
  "sinnoh-cynthia-final",
  "Cynthia",
  "sinnoh",
  "Champion",
  "Brilliant Diamond / Shining Pearl — second rematch",
  "Garchomp",
  "Spiritomb|Porygon-Z|Togekiss|Lucario|Milotic|Garchomp",
  "garchompmega"
 ],
 [
  "unova-iris-challenge",
  "Iris",
  "unova",
  "Champion",
  "Black 2 / White 2 — Challenge Mode rematch",
  "Haxorus",
  "Hydreigon|Salamence|Archeops|Aggron|Lapras|Haxorus"
 ],
 [
  "alola-hau-decidueye",
  "Hau",
  "alola",
  "Final challenger",
  "Ultra Sun / Ultra Moon — Decidueye",
  "Decidueye",
  "Raichu-Alola|Vaporeon|Tauros|Noivern|Crabominable|Decidueye"
 ],
 [
  "alola-hau-incineroar",
  "Hau",
  "alola",
  "Final challenger",
  "Ultra Sun / Ultra Moon — Incineroar",
  "Incineroar",
  "Raichu-Alola|Leafeon|Tauros|Noivern|Crabominable|Incineroar"
 ],
 [
  "alola-kukui-incineroar",
  "Professor Kukui",
  "alola",
  "Final challenger",
  "Sun / Moon — Incineroar",
  "Incineroar",
  "Lycanroc|Ninetales-Alola|Braviary|Magnezone|Snorlax|Incineroar"
 ],
 [
  "alola-kukui-primarina",
  "Professor Kukui",
  "alola",
  "Final challenger",
  "Sun / Moon — Primarina",
  "Primarina",
  "Lycanroc|Ninetales-Alola|Braviary|Magnezone|Snorlax|Primarina"
 ],
 [
  "galar-leon-cinderace",
  "Leon",
  "galar",
  "Champion",
  "Sword / Shield — Cinderace",
  "Charizard",
  "Aegislash|Dragapult|Haxorus|Seismitoad|Cinderace|Charizard",
  "charizardmegax"
 ],
 [
  "galar-leon-rillaboom",
  "Leon",
  "galar",
  "Champion",
  "Sword / Shield — Rillaboom",
  "Charizard",
  "Aegislash|Dragapult|Haxorus|Rhyperior|Rillaboom|Charizard",
  "charizardmegax"
 ],
 [
  "paldea-geeta-rematch",
  "Geeta",
  "paldea",
  "Champion",
  "Scarlet / Violet — Indigo Disk rematch",
  "Kingambit",
  "Glimmora|Espathra|Chesnaught|Avalugg|Dragapult|Kingambit"
 ]
];
export const championVariants=rows.map(([key,name,region,role,version,ace,party,preferredMega,adapted])=>({key,name,region,role:region+' '+role,version,ace,party:party.split('|'),preferredMega,adapted:!!adapted,optional:true}));
