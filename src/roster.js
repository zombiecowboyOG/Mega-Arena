// Initial entries use Master Megas - Kanto Layout 09.pdf, pages 1–28, with Jolteon retained.
// For new custom Megas covered there, use Visual Pokedex - Through Staraptor - Moves Complete.pdf for base stats.
// Mega Stone names are provisional. Custom species stats, abilities and moves are source-derived.
import {makeCustomAbilities, makeCustomMoves} from './abilities.js';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
import {makeLateAbilities,makeLateMoves,makeLateConditions,finishLateForms,silvallyMemory} from './late-mega-mechanics.js';
import {arenaRestrictedMove} from './arena-judging.js';
import {summonLunarField,lunarResidual} from './legendary-mechanics.js';
const entries=[
 [
  "Butterfree",
  "Butterfrite",
  "Bug/Psychic",
  "Magic Guard",
  [
   60,
   45,
   65,
   125,
   90,
   110
  ],
  5
 ],
 [
  "Raticate",
  "Raticatite",
  "Normal/Dark",
  "Strong Jaw",
  [
   55,
   136,
   75,
   40,
   75,
   132
  ],
  8,
  [
   "Psychic Fangs",
   "Fire Fang",
   "Ice Fang",
   "Thunder Fang",
   "Jaw Lock"
  ]
 ],
 [
  "Fearow",
  "Fearowite",
  "Normal/Flying",
  "Spearhead",
  [
   65,
   120,
   80,
   61,
   71,
   145
  ],
  9
 ],
 [
  "Arbok",
  "Arbokite",
  "Poison/Dark",
  "Dread Pattern",
  [
   60,
   135,
   89,
   55,
   99,
   110
  ],
  10
 ],
 [
  "Sandslash",
  "Sandslashite",
  "Ground/Steel",
  "Iron Curl",
  [
   75,
   140,
   150,
   45,
   85,
   55
  ],
  11,
  [
   "Body Press"
  ]
 ],
 [
  "Nidoqueen",
  "Nidoquenite",
  "Poison/Ground",
  "Friend Guard",
  [
   90,
   112,
   117,
   100,
   105,
   81
  ],
  12
 ],
 [
  "Nidoking",
  "Nidokinite",
  "Poison/Ground",
  "Mold Breaker",
  [
   81,
   112,
   92,
   135,
   85,
   100
  ],
  13
 ],
 [
  "Ninetales",
  "Ninetalite",
  "Fire/Ghost",
  "Prankster",
  [
   73,
   76,
   95,
   116,
   125,
   120
  ],
  14,
  [
   "Moonlight"
  ]
 ],
 [
  "Wigglytuff",
  "Wigglytuffite",
  "Normal/Fairy",
  "Fluffy",
  [
   140,
   85,
   80,
   115,
   70,
   45
  ],
  15,
  [
   "Recover"
  ]
 ],
 [
  "Vileplume",
  "Vileplumite",
  "Grass/Poison",
  "Triage",
  [
   75,
   90,
   110,
   140,
   115,
   60
  ],
  16
 ],
 [
  "Parasect",
  "Parasectite",
  "Bug/Ghost",
  "Dead Host",
  [
   60,
   125,
   115,
   70,
   105,
   30
  ],
  17,
  [
   "Strength Sap",
   "Poltergeist"
  ]
 ],
 [
  "Venomoth",
  "Venomothite",
  "Bug/Poison",
  "Tinted Lens",
  [
   70,
   70,
   75,
   125,
   90,
   120
  ],
  18
 ],
 [
  "Dugtrio",
  "Dugtrionite",
  "Ground",
  "Mold Breaker",
  [
   35,
   135,
   65,
   50,
   85,
   155
  ],
  19
 ],
 [
  "Persian",
  "Persianite",
  "Normal",
  "Ambush",
  [
   65,
   120,
   70,
   65,
   80,
   140
  ],
  20
 ],
 [
  "Golduck",
  "Golduckite",
  "Water/Psychic",
  "Psychic Surge",
  [
   80,
   82,
   93,
   125,
   100,
   120
  ],
  21
 ],
 [
  "Arcanine",
  "Arcaninite",
  "Fire",
  "Guard Dog",
  [
   90,
   145,
   105,
   100,
   105,
   110
  ],
  22
 ],
 [
  "Poliwrath",
  "Poliwrathite",
  "Water/Fighting",
  "Pure Power",
  [
   90,
   85,
   155,
   70,
   165,
   45
  ],
  23
 ],
 [
  "Machamp",
  "Machampite",
  "Fighting",
  "Four-Armed",
  [
   90,
   165,
   105,
   70,
   105,
   70
  ],
  25,
  [],
  [
   "Power-Up Punch"
  ]
 ],
 [
  "Tentacruel",
  "Tentacruelite",
  "Water/Poison",
  "Neurotoxin",
  [
   80,
   80,
   90,
   105,
   145,
   115
  ],
  27
 ],
 [
  "Golem",
  "Golemite",
  "Rock/Ground",
  "Solid Rock",
  [
   80,
   145,
   160,
   65,
   90,
   55
  ],
  28
 ],
 [
  "Jolteon",
  "Jolteonite",
  "Electric",
  "Electromorphosis",
  [
   65,
   70,
   85,
   140,
   110,
   155
  ],
  56
 ],
 [
  "Rapidash",
  "Rapidashite",
  "Fire/Fairy",
  "Magic Guard",
  [65,130,80,100,95,130],
  null
 ],
 [
  "Farfetch’d",
  "Farfetch'dite",
  "Normal/Flying",
  "Sharpness",
  [52,135,65,58,67,100],
  null,
  ["Sacred Sword","Mighty Cleave","Bitter Blade"]
 ],
 [
  "Dodrio",
  "Dodrionite",
  "Normal/Flying",
  "Triple Threat",
  [60,140,85,70,75,140],
  null
 ],
 [
  "Dewgong",
  "Dewgongite",
  "Water/Ice",
  "Snow Warning",
  [90,90,110,100,125,60],
  null,
  ["Aurora Veil"]
 ],
 [
  "Muk",
  "Mukite",
  "Poison",
  "Stamina",
  [105,130,100,75,125,65],
  null
 ],
 [
  "Cloyster",
  "Cloysterite",
  "Ice/Steel",
  "Skill Link",
  [50,130,215,105,70,55],
  null
 ],
 [
  "Hypno",
  "Hypnoite",
  "Psychic/Dark",
  "Unaware",
  [85,83,90,108,135,82],
  null,
  ["Recover"]
 ],
 ["Kingler","Kinglerite","Water","Tough Claws",[55,165,155,50,90,60],null],
 ["Electrode","Electrodite","Electric","Galvanize",[60,60,80,120,90,180],null],
 ["Exeggutor","Exeggutorite","Grass/Psychic","Grassy Surge",[95,115,115,160,105,40],null],
 ["Marowak","Marowakite","Ground/Ghost","Bone Mastery",[60,125,140,60,100,40],null,["Gravebone"]],
 ["Hitmonlee","Hitmonleite","Fighting","Reckless",[50,150,78,35,125,117],null],
 ["Hitmonchan","Hitmonchanite","Fighting","Heavyweight",[50,135,109,35,125,101],null],
 ["Weezing","Weezingite","Poison/Fire","Levitate",[65,95,150,125,100,55],null],
 ["Seaking","Seakingite","Water","Motor Drive",[80,137,85,65,95,88],null],
 ["Mr. Mime","Mimeite","Psychic/Fairy","Magic Bounce",[40,35,95,130,150,110],null,["Recover"]],
 ["Jynx","Jynxite","Ice/Psychic","Queenly Majesty",[65,60,55,145,115,115],null],
 ["Tauros","Taurosite","Normal/Fighting","Rock Head",[75,135,115,50,85,130],null,["Head Smash"]],
 ["Lapras","Laprasite","Water/Ice","Ice Scales",[130,105,105,120,120,55],null],
 ["Ditto","Dittoite","Normal","Facsimile",[48,68,68,68,68,68],null],
 ["Vaporeon","Vaporeonite","Water","Regenerator",[130,65,105,135,115,75],null],
 ["Flareon","Flareonite","Fire","Fur Coat",[65,160,80,115,125,80],null],
 ["Omastar","Omastarite","Rock/Water","Filter",[70,65,155,145,105,55],null],
 ["Kabutops","Kabutopsite","Rock/Water","Sharpness",[60,145,125,65,85,115],null,["Stone Axe"]],
 ["Snorlax","Snorlaxite","Normal","Comatose",[160,140,105,75,135,25],null],
 ["Articuno","Articunite","Ice/Flying","Magic Guard",[90,90,120,125,145,110],null],
 ["Zapdos","Zapdosite","Electric/Flying","Wind Power",[90,100,110,145,110,125],null],
 ["Moltres","Moltresite","Fire/Flying","Regenerator",[90,110,105,150,105,120],null],
 ["Mew","Mewite","Psychic","Protean",[100,120,115,120,115,130],null],
 ["Typhlosion","Typhlosionite","Fire/Ground","White Smoke",[78,94,88,149,95,130],null],
 ["Furret","Furretite","Normal","Stakeout",[85,116,84,45,75,110],null],
 ["Noctowl","Noctowlite","Normal/Flying","Tinted Lens",[100,50,75,121,116,90],null,["Boomburst"]],
 ["Ledian","Ledianite","Bug/Fighting","Huge Power",[55,85,70,55,110,115],null,["Bullet Punch","Double Hit"]],
 ["Ariados","Ariadosite","Bug/Poison","Arena Trap",[70,135,100,60,100,35],null,["First Impression"]],
 ["Crobat","Crobatite","Poison/Flying","Merciless",[85,120,105,85,100,140],null],
 ["Lanturn","Lanturnite","Water/Electric","Regenerator",[125,68,88,106,106,67],null],
 ["Xatu","Xatuite","Psychic/Flying","Premonition",[65,75,90,130,105,105],null],
 ["Bellossom","Bellossomite","Grass/Fairy","Dancer",[75,70,115,120,125,85],null],
 ["Azumarill","Azumarillite","Water/Fairy","Water Bubble",[100,70,110,70,110,60],null],
 ["Sudowoodo","Sudowoodite","Rock/Grass","Petrified Wood",[70,130,155,30,95,30],null,["Horn Leech"]],
 ["Politoed","Politoedite","Water/Normal","Drizzle",[90,80,105,115,130,80],null],
 ["Jumpluff","Jumpluffite","Grass/Flying","Wind Rider",[75,95,80,55,105,150],null],
 ["Sunflora","Sunflorite","Grass/Fire","Solar Power",[75,75,85,155,115,20],null],
 ["Quagsire","Quagsirite","Water/Ground","Sap Sipper",[95,105,125,75,95,35],null],
 ["Espeon","Espeonite","Psychic","Magic Bounce",[65,65,80,160,115,140],null],
 ["Umbreon","Umbreonite","Dark","Multiscale",[95,95,135,60,155,85],null],
 ["Slowking","Slowkingite","Water/Psychic","Aroma Veil",[95,65,90,135,155,50],null],
 ["Unown","Unownite","Psychic","Collective Mind",[48,32,68,162,68,58],null],
 ["Wobbuffet","Wobbuffetite","Psychic","Shadow Tag",[190,33,108,33,108,33],null],
 ["Forretress","Forretressite","Bug/Steel","Filter",[75,115,180,60,90,45],null],
 ["Granbull","Granbullite","Fairy/Fighting","Intimidate",[90,155,110,60,80,55],null],
 ["Qwilfish","Qwilfishite","Water/Poison","Inflatable",[65,125,130,55,75,90],null],
 ["Shuckle","Shucklite","Bug/Rock","Fermentation",[20,20,270,20,270,5],97,["Body Press"]],
 ["Magcargo","Magcargonite","Fire/Rock","Desolate Land",[60,50,150,130,110,30],99,[]],
 ["Corsola","Corsolite","Water/Rock","Sap Sipper",[65,55,130,85,130,45],100,[]],
 ["Octillery","Octillerite","Water","Mega Launcher",[75,120,95,145,95,50],101,["Aura Sphere","Dragon Pulse","Origin Pulse"]],
 ["Delibird","Delibirdite","Ice/Flying","Special Delivery",[45,125,45,45,55,115],102,["U-turn"]],
 ["Mantine","Mantinite","Water/Flying","Volt Absorb",[85,40,105,105,160,90],103,[]],
 ["Kingdra","Kingdrite","Water/Dragon","Mega Launcher",[75,105,110,135,110,105],106,[]],
 ["Donphan","Donphanite","Ground/Steel","Rolling Force",[90,150,160,50,90,60],107,[]],
 ["Smeargle","Smearglite","Normal","Magic Bounce",[55,30,55,30,65,115],108,[]],
 ["Hitmontop","Hitmontopite","Fighting","Scrappy",[50,125,120,35,125,100],109,[]],
 ["Miltank","Miltankite","Normal","Fur Coat",[95,110,135,40,90,120],110,[]],
 ["Blissey","Blissite","Normal/Fairy","Friend Guard",[255,30,50,95,145,65],111,[]],
 ["Raikou","Raikouite","Electric","Transistor",[90,85,90,150,115,150],112,[]],
 ["Entei","Enteite","Fire","Volcanic",[115,150,110,100,100,105],113,[]],
 ["Suicune","Suicunite","Water","Purifying Water",[100,75,145,125,145,90],114,[]],
 ["Lugia","Lugianite","Psychic/Water","Multiscale",[106,110,150,120,174,120],116,[]],
 ["Ho-Oh","Hoohnite","Fire/Flying","Magic Guard",[106,165,115,125,169,100],117,[]],
 ["Celebi","Celebite","Psychic/Grass","Triage",[100,105,115,125,115,140],118,[]],
 ["Mightyena","Mightyenite","Dark","Strong Jaw",[70,135,85,40,80,110],122,[]],
 ["Linoone","Linoonite","Normal","Straightaway",[78,115,76,40,76,135],123,[]],
 ["Beautifly","Beautiflite","Bug/Fairy","Bloodsucker",[60,50,85,110,85,105],124,["Draining Kiss"]],
 ["Dustox","Dustoxite","Bug/Poison","Toxic Dust",[60,50,100,80,140,55],125,["Spore","Rage Powder","Pollen Puff"]],
 ["Ludicolo","Ludicolite","Water/Grass","Rain Rhythm",[80,80,90,120,120,90],126,[]],
 ["Shiftry","Shiftrite","Grass/Dark","Gale Fan",[90,140,80,100,80,90],127,[]],
 ["Swellow","Swellowite","Normal/Flying","Aerilate",[60,125,70,95,65,140],128,[]],
 ["Pelipper","Pelipperite","Water/Flying","Storm Front",[60,60,130,125,100,65],129,[]],
 ["Masquerain","Masquerainite","Bug/Flying","Startle",[70,60,92,140,102,90],131,[]],
 ["Breloom","Breloomite","Grass/Fighting","Grassy Surge",[60,155,100,60,80,105],132,[]],
 ["Slaking","Slakite","Normal","Defeatist",[150,200,125,125,100,70],133,[]],
 ["Ninjask","Ninjaskite","Bug/Flying","Tinted Lens",[61,120,65,50,70,190],134,[]],
 ["Shedinja","Shedinjite","Bug/Ghost","Wonder Guard",[1,140,45,30,30,90],135,[]],
 ["Exploud","Exploudite","Normal","Punk Rock",[104,91,83,131,83,98],136,[]],
 ["Hariyama","Hariyamite","Fighting","Stamina",[144,160,100,40,100,30],137,[]],
 ["Delcatty","Delcattite","Normal","Normalize",[70,65,65,125,65,110],138,["Boomburst"]],
 ["Plusle","Pluslite","Electric","Positive Charge",[60,50,80,125,95,95],144,[]],
 ["Minun","Minunite","Electric","Negative Charge",[60,40,90,105,115,95],145,[]],
 ["Volbeat","Volbeatite","Bug/Electric","Prankster",[65,53,135,97,105,75],146,[]],
 ["Illumise","Illumisite","Bug","Dance Master",[65,47,95,103,115,105],147,["Quiver Dance"]],
 ["Swalot","Swalotite","Poison","Bottomless Stomach",[100,103,113,103,113,35],148,["Jaw Lock"]],
 ["Wailord","Wailordite","Water","Water Bubble",[170,100,85,100,85,60],150,[]],
 ["Torkoal","Torkoalite","Fire/Steel","White Smoke",[70,95,180,110,95,20],152,[]],
 ["Grumpig","Grumpigite","Psychic/Dark","Psychic Surge",[80,45,85,125,140,95],153,[]],
 ["Spinda","Spindite","Normal/Fighting","Contrary",[60,110,75,60,75,80],154,["Superpower"]],
 ["Flygon","Flygonite","Ground/Dragon","Sand Song",[80,130,90,100,90,130],155,[]],
 ["Cacturne","Cacturnite","Grass/Ghost","Stakeout",[70,155,110,60,130,50],156,[]],
 ["Zangoose","Zangoosite","Normal/Fighting","Tough Claws",[73,155,80,60,70,120],158,[]],
 ["Seviper","Seviperite","Poison","Toxic Chain",[73,60,95,140,95,95],159,[]],
 ["Lunatone","Lunatonite","Rock/Psychic","Lunar Phase",[90,35,125,145,105,60],160,[]],
 ["Solrock","Solrockite","Rock/Fire","Solar Cycle",[90,155,105,55,95,60],161,[]],
 ["Whiscash","Whiscashite","Water/Ground","Tremor Sense",[110,118,103,96,101,40],162,[]],
 ["Crawdaunt","Crawdauntite","Water/Dark","Tough Claws",[63,160,105,90,85,65],163,[]],
 ["Claydol","Claydolite","Ground/Psychic","Earth Eater",[60,70,150,135,145,40],164,[]],
 ["Cradily","Cradilite","Rock/Grass","Holdfast",[86,81,137,111,137,43],165,[]],
 ["Armaldo","Armaldite","Rock/Bug","Ancient Hunter",[75,155,115,45,115,90],166,[]],
 ["Milotic","Milotite","Water/Fairy","Marvel Scale",[95,90,99,115,140,101],167,[]],
 ["Castform","Castformite","Normal","Weatherlock",[70,40,95,140,95,80],168,[]],
 ["Kecleon","Kecleonite","Normal","Chromatophore",[60,120,90,70,140,60],169,[]],
 ["Tropius","Tropiusite","Grass/Dragon","Verdant Bounty",[99,98,113,92,117,41],171,[]],
 ["Walrein","Walreinite","Ice/Water","Snow Warning",[110,120,130,115,115,40],176,[]],
 ["Huntail","Huntailite","Water/Dark","Strong Jaw",[55,164,140,94,105,27],177,["Fishious Rend"]],
 ["Gorebyss","Gorebyssite","Water/Psychic","Mesmerize",[55,74,140,164,115,37],178,["Psychic Noise"]],
 ["Relicanth","Relicanthite","Water/Rock","Rock Head",[100,130,160,45,95,55],179,[]],
 ["Luvdisc","Luvdiscite","Water/Fairy","Soulmate",[43,20,145,30,145,47],180,[]],
 ["Regirock","Regirockite","Rock","Solid Rock",[80,140,250,50,120,40],183,[]],
 ["Regice","Regicite","Ice","Permafrost",[80,50,130,140,250,30],184,[]],
 ["Registeel","Registeelite","Steel","Perfect Alloy",[80,100,190,100,190,20],185,[]],
 ["Jirachi","Jirachite","Steel/Psychic","Prankster",[100,110,110,140,110,130],191,[]],
 ["Deoxys","Deoxysite","Psychic","DNA Shift",[50,175,75,175,75,150],192,[]],
 ["Deoxys-Attack","Deoxysite","Psychic","DNA Shift",[50,190,50,190,50,170],192,[]],
 ["Deoxys-Defense","Deoxysite","Psychic","DNA Shift",[50,70,210,70,210,90],192,[]],
 ["Deoxys-Speed","Deoxysite","Psychic","DNA Shift",[50,105,100,105,100,240],192,[]],
 ["Torterra","Torterrite","Grass/Ground","Living Continent",[95,139,135,75,105,76],null,[]],
 ["Infernape","Infernapite","Fire/Fighting","Fighting Spirit",[76,134,91,134,91,108],null,[]],
 ["Empoleon","Empoleonite","Water/Steel","Lightning Rod",[84,96,108,141,121,80],null,[]],
 ["Bibarel","Bibarelite","Water/Ground","Simple",[79,105,95,65,95,71],null,[]],
 ["Kricketune","Kricketunite","Bug/Normal","Punk Rock",[77,55,61,115,61,115],null,["Boomburst"]],
 ["Luxray","Luxrayite","Electric/Dark","X-Ray Vision",[80,155,99,105,99,85],null,[]],
 ["Roserade","Roseradite","Grass/Poison","Technician",[60,70,85,155,125,120],null,[]],
 ["Rampardos","Rampardosite","Rock","Headlong",[97,185,85,65,95,68],null,[]],
 ["Bastiodon","Bastiodonite","Rock/Steel","Bulwark",[60,67,203,62,183,20],null,[]],
 ["Wormadam","Wormadamite","Bug/Grass","Triage",[60,49,130,114,125,46],null,[]],
 ["Wormadam-Sandy","Wormadamite","Bug/Ground","Sand Spit",[60,119,125,69,105,46],null,["Shore Up"]],
 ["Wormadam-Trash","Wormadamite","Bug/Steel","Filter",[60,79,140,79,130,36],null,["Body Press"]],
 ["Mothim","Mothimite","Bug/Flying","Dancer",[70,104,65,129,60,96],null,[]],
 ["Vespiquen","Vespiquenite","Bug/Flying","Royal Orders",[70,115,137,80,132,40],null,["Heal Order"]],
 ["Pachirisu","Pachirisuite","Electric","Fur Coat",[60,45,125,45,145,85],null,[]],
 ["Floatzel","Floatzelite","Water","Propeller Tail",[85,140,80,85,65,140],null,[]],
 ["Cherrim","Cherrimite","Grass/Fairy","Solar Bloom",[70,100,100,87,108,85],null,["Play Rough"]],
 ["Gastrodon","Gastrodonite","Water/Ground","Regenerator",[111,93,103,117,107,44],null,[]],
 ["Ambipom","Ambipomite","Normal/Fighting","Skill Link",[75,130,86,60,91,140],null,["Tail Slap","Arm Thrust"]],
 ["Drifblim","Drifblimite","Ghost/Flying","Last Breath",[150,80,84,120,84,80],null,[]],
 ["Mismagius","Mismagiusite","Ghost","Perish Body",[60,60,85,145,125,120],null,[]],
 ["Honchkrow","Honchkrowite","Dark/Flying","Perfect Luck",[100,150,77,110,77,91],null,[]],
 ["Purugly","Puruglyite","Normal/Dark","Defiant",[71,132,84,64,79,122],217,[]],
 ["Skuntank","Skuntankite","Poison/Dark","Corrosion",[103,123,102,81,96,74],218,[]],
 ["Bronzong","Bronzongite","Steel/Psychic","Well-Baked Body",[67,109,156,89,156,23],219,[]],
 ["Chatot","Chatotite","Normal/Flying","Echo",[76,65,65,142,62,101],220,[]],
 ["Spiritomb","Spiritombite","Ghost/Dark","Cursed Body",[50,112,128,132,128,35],221,["Recover"]],
 ["Hippowdon","Hippowdonite","Ground","Sand Spit",[108,142,158,68,102,47],226,[]],
 ["Drapion","Drapionite","Poison/Dark","Precision Strike",[70,145,120,50,95,120],227,["Focus Energy"]],
 ["Toxicroak","Toxicroakite","Poison/Fighting","Toxic Debris",[83,136,95,96,85,95],228,[]],
 ["Carnivine","Carnivinite","Grass","Analytic",[74,135,105,100,100,40],229,["Strength Sap"]],
 ["Lumineon","Lumineonite","Water/Fairy","Dazzling",[69,79,96,109,116,91],230,["Moonblast"]],
 ["Weavile","Weavilite","Dark/Ice","Infiltrator",[70,150,85,45,105,155],232,[]],
 ["Magnezone","Magnezonite","Electric/Steel","Levitate",[70,80,145,160,110,70],233,[]],
 ["Lickilicky","Lickilickite","Normal","Thick Fat",[110,120,120,85,125,55],234,["Wish"]],
 ["Rhyperior","Rhyperiorite","Ground/Rock","Bulletproof",[115,170,165,55,95,35],235,[]],
 ["Tangrowth","Tangrowthite","Grass","Grassy Surge",[100,110,150,125,100,50],236,[]],
 ["Electivire","Electivirite","Electric/Fighting","Motor Drive",[75,153,102,95,105,110],237,[]],
 ["Magmortar","Magmortarite","Fire","No Guard",[75,100,100,170,110,85],238,[]],
 ["Togekiss","Togekissite","Fairy/Flying","Pixilate",[85,50,125,145,145,95],239,[]],
 ["Yanmega","Yanmegite","Bug/Flying","Compound Eyes",[86,86,106,156,76,105],240,["Hurricane"]],
 ["Leafeon","Leafeonite","Grass","Verdant Mantle",[65,140,150,65,110,95],241,[]],
 ["Glaceon","Glaceonite","Ice","Refrigerate",[65,60,140,160,120,80],242,[]],
 ["Gliscor","Gliscorite","Ground/Flying","Wind Rider",[75,125,155,45,115,95],243,[]],
 ["Mamoswine","Mamoswinite","Ice/Ground","Stamina",[110,155,120,70,95,80],244,[]],
 ["Porygon-Z","Porygonite Z","Normal","Overclock",[85,80,100,170,95,105],245,[]],
 ["Probopass","Probopassite","Rock/Steel","Levitate",[60,75,175,115,160,40],247,[]],
 ["Dusknoir","Dusknoirite","Ghost","Cursed Body",[45,135,155,65,160,65],248,["Recover"]],
 ["Rotom","Rotomite","Electric/Ghost","Transistor",[50,50,87,145,87,121],250,[]],
 ["Rotom-Heat","Rotomite","Electric/Fire","Levitate",[50,65,127,145,127,106],251,[]],
 ["Rotom-Wash","Rotomite","Electric/Water","Levitate",[50,65,127,145,127,106],252,[]],
 ["Rotom-Frost","Rotomite","Electric/Ice","Transistor",[50,65,127,145,127,106],253,[]],
 ["Rotom-Fan","Rotomite","Electric/Flying","Transistor",[50,65,127,145,127,106],254,[]],
 ["Rotom-Mow","Rotomite","Electric/Grass","Transistor",[50,65,127,145,127,106],255,[]],
 ["Uxie","Uxieite","Psychic","Prankster",[75,75,160,100,160,110],256,[]],
 ["Mesprit","Mespritite","Psychic/Fairy","Hospitality",[80,105,125,135,125,110],257,[]],
 ["Azelf","Azelfite","Psychic/Fighting","Mold Breaker",[75,160,85,145,85,130],258,[]],
 ["Regigigas","Regigigasite","Normal","Slow Start",[110,190,150,80,130,110],264,[]],
 ["Cresselia","Cresselite","Psychic/Fairy","Lunar Veil",[120,70,145,100,155,90],267,[]],
 ["Phione","Phionite","Water/Fairy","Hydration",[80,80,105,115,110,90],268,[]],
 ["Manaphy","Manaphite","Water/Fairy","Heartwater",[100,100,125,135,135,105],269,[]],
 ["Shaymin","Shayminite","Grass/Fairy","Natural Cure",[100,100,140,120,140,100],271,[]],
 ["Shaymin-Sky","Shayminite","Grass/Flying","Serene Grace",[100,123,95,140,115,127],272,[]],
 ["Dialga","Dialgite","Steel/Dragon","Temporal Bastion",[100,150,155,165,120,90],259,[]],
 ["Dialga-Origin","Dialgite","Steel/Dragon","Time Fracture",[100,110,135,175,145,115],260,[]],
 ["Palkia","Palkite","Water/Dragon","Sniper",[90,155,120,175,125,115],261,[]],
 ["Palkia-Origin","Palkite","Water/Dragon","Unbound Reach",[90,115,115,175,140,145],262,[]],
 ["Giratina","Giratinite","Ghost/Dragon","Entropy",[150,120,150,115,145,100],265,[]],
 ["Giratina-Origin","Giratinite","Ghost/Dragon","Rift Break",[150,140,110,155,110,115],266,[]],
 ["Arceus","Arceusite","Normal","Multitype",[120,140,140,150,140,130],273,[]],
 ["Victini","Victinite","Psychic/Fire","Victory Star",[100,140,110,120,110,120],274,[]],
 ["Serperior","Serperiorite","Grass/Dragon","Contrary",[75,95,115,110,110,123],275,[]],
 ["Samurott","Samurottite","Water/Steel","Sharpness",[95,140,115,118,90,70],277,[]],
 ["Watchog","Watchogite","Normal/Psychic","Lookout",[60,95,90,95,90,90],278,[]],
 ["Stoutland","Stoutlandite","Normal","Slush Rush",[85,140,110,45,120,100],279,[]],
 ["Liepard","Liepardite","Dark","Opportunist",[64,118,70,108,70,116],280,[]],
 ["Simisage","Simisagite","Grass/Fighting","Tough Claws",[75,138,93,98,83,111],281,[]],
 ["Simisear","Simisearite","Fire/Psychic","Berserk",[75,98,83,138,103,101],282,["Psychic","Psyshock"]],
 ["Simipour","Simipourite","Water","Storm Drain",[75,98,93,118,103,111],283,[]],
 ["Musharna","Musharnite","Psychic","Aroma Veil",[116,55,120,132,135,29],284,[]],
 ["Unfezant","Unfezantite","Normal/Flying","Intimidate",[80,135,105,65,85,118],285,[]],
 ["Zebstrika","Zebstrikite","Electric","Rock Head",[75,135,90,80,80,137],286,["Flare Blitz"]],
 ["Gigalith","Gigalithite","Rock","Power Spot",[85,155,175,70,105,25],287,[]],
 ["Swoobat","Swoobatite","Psychic/Flying","Simple",[67,57,75,117,75,134],288,[]],
 ["Conkeldurr","Conkeldurrite","Fighting","Overexertion",[105,165,140,55,105,35],291,[]],
 ["Seismitoad","Seismitoadite","Water/Ground","Liquid Voice",[105,110,100,125,105,64],292,["Boomburst"]],
 ["Throh","Throhite","Fighting","No Guard",[120,135,115,30,115,50],293,[]],
 ["Sawk","Sawkite","Fighting","Scrappy",[75,155,90,30,90,125],294,[]],
 ["Leavanny","Leavannite","Bug/Grass","Triage",[75,123,110,80,110,102],295,["Horn Leech"]],
 ["Whimsicott","Whimsicottite","Grass/Fairy","Cotton Down",[60,77,115,107,115,106],297,[]],
 ["Lilligant","Lilligantite","Grass","Queenly Majesty",[70,60,100,135,105,110],298,[]],
 ["Basculin","Basculinite","Water/Dark","Reckless",[70,152,80,80,70,108],299,[]],
 ["Basculin-Blue-Striped","Basculinite","Water/Rock","Rock Head",[70,132,95,85,75,103],300,[]],
 ["Krookodile","Krookodilite","Ground/Dark","Stakeout",[95,147,105,65,95,112],301,[]],
 ["Maractus","Maractite","Grass/Normal","Punk Rock",[75,86,87,136,97,80],304,["Boomburst"]],
 ["Crustle","Crustlite","Bug/Ground","Sturdy",[70,135,165,65,105,45],305,[]],
 ["Sigilyph","Sigilyphite","Psychic/Flying","Magic Bounce",[72,68,105,133,110,102],307,[]],
 ["Cofagrigus","Cofagrigusite","Ghost","Mummy",[58,70,175,125,125,30],308,[]],
 ["Carracosta","Carracostite","Water/Rock","Weak Armor",[74,138,158,93,85,47],309,[]],
 ["Archeops","Archeopsite","Rock/Flying","Falter",[75,165,90,137,85,115],310,[]],
 ["Darmanitan","Darmanitanite","Fire","Zen Mode",[105,170,85,40,75,105],302,[]],
 ["Darmanitan-Zen","Darmanitanite","Fire/Psychic","Zen Mode",[105,70,125,170,130,40],303,[]],
 ["Garbodor","Garbodorite","Poison","Toxic Debris",[80,125,115,75,115,64],311,[]],
 ["Zoroark","Zoroarkite","Dark","Illusion",[60,125,75,150,75,125],312,[]],
 ["Cinccino","Cinccinite","Normal","Fur Coat",[75,125,100,65,100,105],313,[]],
 ["Gothitelle","Gothitellite","Psychic","Stargaze",[70,55,115,130,140,80],314,[]],
 ["Reuniclus","Reuniclusite","Psychic","Regenerator",[110,65,110,145,120,40],315,[]],
 ["Swanna","Swannite","Water/Flying","Dancer",[75,97,88,122,88,103],316,[]],
 ["Vanilluxe","Vanilluxite","Ice","Refrigerate",[71,95,105,150,115,99],317,[]],
 ["Sawsbuck","Sawsbuckite","Normal/Grass","Sap Sipper",[80,135,95,60,95,110],318,[]],
 ["Sawsbuck-Summer","Sawsbuckite","Normal/Grass","Sap Sipper",[80,135,95,60,95,110],319,[]],
 ["Sawsbuck-Autumn","Sawsbuckite","Normal/Grass","Wind Rider",[80,135,95,60,95,110],320,[]],
 ["Sawsbuck-Winter","Sawsbuckite","Normal/Grass","Thick Fat",[80,135,95,60,95,110],321,[]],
 ["Escavalier","Escavalierite","Bug/Fighting","Stakeout",[70,150,80,60,85,150],323,[]],
 ["Amoonguss","Amoongussite","Grass/Poison","Effect Spore",[114,85,105,105,115,40],324,[]],
 ["Jellicent","Jellicentite","Water/Ghost","Purifying Salt",[100,60,105,115,145,55],325,[]],
 ["Alomomola","Alomomolite","Water/Fairy","Hospitality",[165,75,110,55,105,60],327,[]],
 ["Galvantula","Galvantulite","Bug/Electric","Electric Surge",[70,77,85,132,85,123],328,[]],
 ["Ferrothorn","Ferrothornite","Grass/Steel","Heatproof",[74,119,166,54,146,30],329,[]],
 ["Klinklang","Klinklangite","Steel","Levitate",[60,125,145,85,110,95],330,[]],
 ["Beheeyem","Beheeyemite","Psychic","Analytic",[75,75,105,155,125,50],332,[]],
 ["Haxorus","Haxorusite","Dragon/Steel","Mold Breaker",[76,177,135,60,110,82],334,[]],
 ["Beartic","Bearticite","Ice/Fighting","Thick Fat",[95,155,120,70,110,55],335,[]],
 ["Cryogonal","Cryogonalite","Ice","Snow Warning",[80,50,115,125,145,100],336,[]],
 ["Accelgor","Accelgorite","Bug/Steel","Shell Armor",[80,70,130,125,140,50],337,[]],
 ["Stunfisk","Stunfiskite","Ground/Electric","Storm Drain",[109,86,114,111,119,32],338,[]],
 ["Mienshao","Mienshaonite","Fighting","Whiplash",[65,140,85,95,90,135],339,[]],
 ["Druddigon","Druddigonite","Dragon/Rock","Rough Skin",[77,150,130,60,120,48],340,[]],
 ["Bouffalant","Bouffalantite","Normal","Rock Head",[95,145,125,40,115,70],342,[]],
 ["Braviary","Braviaryite","Fighting/Flying","Defiant",[100,148,105,57,90,110],343,[]],
 ["Mandibuzz","Mandibuzzite","Dark/Flying","Stamina",[110,105,110,65,140,80],344,[]],
 ["Heatmor","Heatmorite","Fire/Ground","Sheer Force",[85,112,96,145,86,60],345,["Earth Power"]],
 ["Durant","Durantite","Bug/Steel","Heatproof",[58,129,142,48,98,109],346,[]],
 ["Hydreigon","Hydreigonite","Dark/Dragon","Mega Launcher",[92,125,125,155,120,83],347,[]],
 ["Volcarona","Volcaronite","Bug/Fire","Flame Body",[85,60,95,160,135,115],348,[]],
 ["Cobalion","Cobalionite","Steel/Fighting","Friend Guard",[91,115,149,100,117,108],349,[]],
 ["Terrakion","Terrakionite","Rock/Fighting","Solid Rock",[91,159,130,72,100,128],350,[]],
 ["Virizion","Virizionite","Grass/Fighting","Grassy Surge",[91,100,92,120,149,128],351,[]],
 ["Tornadus","Tornadusite","Flying","Drizzle",[79,120,110,130,115,126],352,[]],
 ["Tornadus-Therian","Tornadusite","Flying","Wind Rider",[79,145,100,120,110,126],353,["Drill Peck"]],
 ["Thundurus","Thundurusite","Electric/Flying","Lightning Rod",[79,105,95,165,105,131],354,[]],
 ["Thundurus-Therian","Thundurusite","Electric/Flying","Volt Absorb",[79,115,95,170,110,111],355,[]],
 ["Landorus","Landorusite","Ground/Flying","Sand Stream",[89,150,110,145,100,106],358,[]],
 ["Landorus-Therian","Landorusite","Ground/Flying","Intimidate",[89,170,125,115,110,91],359,[]],
 ["Reshiram","Reshiramite","Dragon/Fire","Turboblaze",[100,120,115,185,145,115],356,[]],
 ["Zekrom","Zekromite","Dragon/Electric","Teravolt",[100,185,150,125,110,110],357,[]],
 ["Kyurem","Kyuremite","Dragon/Ice","Refrigerate",[125,140,120,140,120,115],360,[]],
 ["Kyurem-White","Kyuremite","Dragon/Ice","Turboblaze",[125,125,105,200,125,120],361,[]],
 ["Kyurem-Black","Kyuremite","Dragon/Ice","Teravolt",[125,200,125,125,105,120],362,[]],
 ["Keldeo","Keldeoite","Water/Fighting","Sharpness",[91,72,110,154,105,148],363,[]],
 ["Meloetta","Meloettite","Normal/Psychic","Punk Rock",[100,77,100,158,160,105],364,[]],
 ["Meloetta-Pirouette","Meloettite","Normal/Fighting","Scrappy",[100,158,115,77,95,155],365,[]],
 ["Genesect","Genesectite","Bug/Steel","Download",[71,145,120,145,110,109],366,[]],
 ["Diggersby","Diggersbyite","Normal/Ground","Huge Power",[85,86,107,60,97,88],370,[]],
 ["Talonflame","Talonflamite","Fire/Flying","Gale Wings",[78,121,91,84,89,136],371,[]],
 ["Vivillon","Vivillonite","Bug/Flying","Tinted Lens",[80,52,75,125,75,104],372,[]],
 ["Florges","Florgesite","Fairy/Grass","Flower Veil",[78,65,108,132,174,95],375,[]],
 ["Gogoat","Gogoatite","Grass/Rock","Rock Head",[123,135,102,97,106,68],376,["Head Smash"]],
 ["Pangoro","Pangoroite","Fighting/Dark","Tough Claws",[95,154,108,69,101,68],377,[]],
 ["Furfrou","Furfrouite","Normal","Fur Coat",[75,110,95,75,110,107],378,[]],
 ["Aegislash","Aegislashite","Steel/Ghost","Stance Change",[60,60,170,60,170,80],380,[]],
 ["Aegislash-Blade","Aegislashite","Steel/Ghost","Stance Change",[60,170,60,170,60,80],381,[]],
 ["Aromatisse","Aromatisseite","Fairy/Poison","Aroma Veil",[101,72,112,124,124,29],382,["Sludge Bomb"]],
 ["Slurpuff","Slurpuffite","Fairy","Well-Baked Body",[82,110,116,105,95,72],383,[]],
 ["Clawitzer","Clawitzerite","Water","Mega Launcher",[71,83,118,160,113,55],387,[]],
 ["Heliolisk","Helioliskite","Electric/Dragon","Solar Power",[62,65,82,139,104,129],388,[]],
 ["Tyrantrum","Tyrantrumite","Rock/Dragon","Strong Jaw",[82,151,139,69,89,91],389,[]],
 ["Aurorus","Aurorusite","Ice/Fairy","Snow Warning",[123,77,112,129,122,58],390,["Dazzling Gleam"]],
 ["Sylveon","Sylveonite","Fairy","Pixilate",[95,75,105,125,155,70],391,[]],
 ["Dedenne","Dedennite","Electric/Fairy","Battery",[67,68,87,111,87,111],393,[]],
 ["Carbink","Carbinkite","Rock/Fairy","Earth Eater",[50,65,180,75,180,50],394,[]],
 ["Goodra","Goodrite","Dragon/Poison","Gooey",[90,115,115,130,170,80],395,[]],
 ["Klefki","Klefkite","Steel/Fairy","Magic Bounce",[57,90,126,100,127,70],397,[]],
 ["Trevenant","Trevenantite","Ghost/Grass","Cursed Body",[85,140,111,75,112,51],398,[]],
 ["Avalugg","Avaluggite","Ice","Filter",[95,137,204,44,96,38],403,[]],
 ["Noivern","Noivernite","Flying/Dragon","Punk Rock",[85,80,110,127,105,128],405,[]],
 ["Gourgeist-Small","Gourgeistite","Ghost/Grass","Flash Fire",[55,100,142,88,100,109],399,[]],
 ["Gourgeist","Gourgeistite","Ghost/Grass","Flash Fire",[65,105,142,88,100,94],400,[]],
 ["Gourgeist-Large","Gourgeistite","Ghost/Grass","Flash Fire",[75,110,142,88,100,79],401,[]],
 ["Gourgeist-Super","Gourgeistite","Ghost/Grass","Flash Fire",[85,115,142,88,100,64],402,[]],
 ["Xerneas","Xerneasite","Fairy","Fairy Aura",[126,135,125,155,130,109],406,[]],
 ["Yveltal","Yveltalite","Dark/Flying","Dark Aura",[126,155,115,155,108,121],407,[]],
 ["Hoopa","Hoopaite","Psychic/Ghost","Infiltrator",[80,110,85,175,130,120],410,[]],
 ["Hoopa-Unbound","Hoopaite","Psychic/Dark","Mold Breaker",[80,190,100,200,130,80],411,[]],
 ["Volcanion","Volcanionite","Fire/Water","Water Absorb",[80,110,150,165,125,70],412,[]],
 ["Decidueye","Decidueyite","Grass/Ghost","Sniper",[78,142,90,110,115,95],424,[]],
 ["Incineroar","Incineroarite","Fire/Dark","Guard Dog",[95,145,115,90,115,70],425,[]],
 ["Primarina","Primarinite","Water/Fairy","Liquid Voice",[80,84,99,156,141,70],426,["Boomburst"]],
 ["Toucannon","Toucannonite","Rock/Flying","Skill Link",[80,155,95,85,100,70],427,["Tail Slap"]],
 ["Gumshoos","Gumshosite","Normal/Dark","Stakeout",[88,145,85,65,85,50],428,[]],
 ["Vikavolt","Vikavoltite","Bug/Electric","Analytic",[77,85,115,175,95,53],429,[]],
 ["Raticate-Alola","Raticatite","Dark/Poison","Scavenger",[75,111,90,50,100,87],414,["Poison Fang","Poison Jab"]],
 ["Raichu-Alola","Alolan Raichunite","Electric/Psychic","Surge Surfer",[60,95,75,135,105,115],415,[]],
 ["Sandslash-Alola","Sandslashite","Ice/Steel","Shard Scatter",[75,130,145,35,85,80],416,[]],
 ["Ninetales-Alola","Ninetalite","Ice/Ghost","Snow Warning",[73,77,95,111,125,124],417,["Shadow Ball"]],
 ["Dugtrio-Alola","Dugtrionite","Ground/Steel","Steelworker",[35,140,85,60,85,120],418,[]],
 ["Persian-Alola","Persianite","Dark/Psychic","Patronage",[65,85,80,105,90,115],419,["Psychic"]],
 ["Golem-Alola","Golemite","Electric/Steel","Galvanize",[80,150,150,65,95,55],420,[]],
 ["Muk-Alola","Mukite","Poison/Dark","Toxic Runoff",[105,135,100,80,120,60],421,[]],
 ["Exeggutor-Alola","Exeggutorite","Grass/Dragon","Drought",[95,125,105,155,95,55],422,[]],
 ["Marowak-Alola","Marowakite","Fire/Ghost","Huge Power",[60,105,135,60,105,60],423,[]],
 ["Rapidash-Galar","Rapidashite","Psychic/Fairy","Pixilate",[65,135,85,95,90,130],545,[]],
 ["Slowbro-Galar","Galarian Slowbronite","Poison/Psychic","Regenerator",[95,130,120,125,90,30],546,[]],
 ["Weezing-Galar","Weezingite","Poison/Fairy","Neutralizing Gas",[65,90,145,120,105,65],547,[]],
 ["Articuno-Galar","Articunite","Psychic/Flying","Magic Bounce",[90,85,105,155,125,120],548,[]],
 ["Zapdos-Galar","Zapdosite","Fighting/Flying","Scrappy",[90,155,115,85,105,130],549,[]],
 ["Moltres-Galar","Moltresite","Dark/Flying","Soul-Heart",[90,85,105,140,150,110],550,[]],
 ["Slowking-Galar","Slowkingite","Poison/Psychic","Poison Puppeteer",[95,65,110,145,145,30],551,[]],
 ["Darmanitan-Galar","Darmanitanite","Ice","Zen Mode",[105,155,85,45,75,115],552,[]],
 ["Darmanitan-Galar-Zen","Darmanitanite","Ice/Fire","Zen Mode",[105,175,85,45,75,155],553,[]],
 ["Stunfisk-Galar","Stunfiskite","Ground/Steel","Stakeout",[109,121,135,66,105,35],554,[]],
 ["Electrode-Hisui","Electrodite","Electric/Grass","Electromorphosis",[60,50,100,120,100,160],555,[]],
 ["Typhlosion-Hisui","Typhlosionite","Fire/Ghost","Serene Grace",[73,84,98,154,110,115],556,[]],
 ["Samurott-Hisui","Samurottite","Water/Dark","Sharpness",[90,143,110,100,85,100],557,[]],
 ["Lilligant-Hisui","Lilligantite","Grass/Fighting","Flower Veil",[70,145,95,50,95,125],558,[]],
 ["Zoroark-Hisui","Zoroarkite","Normal/Ghost","Illusion",[55,110,80,155,85,125],559,[]],
 ["Arcanine-Hisui","Arcaninite","Fire/Rock","Rock Head",[95,150,110,105,100,95],560,[]],
 ["Braviary-Hisui","Braviaryite","Psychic/Flying","Competitive",[110,83,95,152,95,75],561,[]],
 ["Goodra-Hisui","Goodrite","Steel/Dragon","Shield Dust",[80,110,145,140,165,60],562,[]],
 ["Avalugg-Hisui","Avaluggite","Ice/Rock","Rocky Payload",[95,157,204,34,76,48],563,[]],
 ["Decidueye-Hisui","Decidueyite","Grass/Fighting","Super Luck",[88,152,105,95,115,75],564,[]],
 ["Tauros-Paldea-Combat","Taurosite","Fighting","Scrappy",[75,145,125,30,90,125],575,[]],
 ["Tauros-Paldea-Blaze","Taurosite","Fighting/Fire","Reckless",[75,155,115,40,90,115],576,[]],
 ["Tauros-Paldea-Aqua","Taurosite","Fighting/Water","Water Compaction",[75,130,155,40,100,90],577,[]],
 ["Oricorio","Oricorite","Fire/Flying","Drought",[75,85,90,128,90,108],431,[]],
 ["Oricorio-Pom-Pom","Oricorite","Electric/Flying","Dancer",[75,85,90,128,90,108],432,[]],
 ["Oricorio-Pa'u","Oricorite","Psychic/Flying","Dancer",[75,85,90,128,90,108],433,[]],
 ["Oricorio-Sensu","Oricorite","Ghost/Flying","Dancer",[75,85,90,128,90,108],434,[]],
 ["Ribombee","Ribombeeite","Bug/Fairy","Tinted Lens",[60,65,80,125,90,144],435,[]],
 ["Lycanroc","Lycanrocite","Rock/Ground","Sand Rush",[75,140,95,65,85,127],436,[]],
 ["Lycanroc-Midnight","Lycanrocite","Rock/Dark","No Guard",[85,150,105,65,95,87],437,[]],
 ["Lycanroc-Dusk","Lycanrocite","Rock","Tough Claws",[75,147,90,65,85,125],438,[]]
];
entries.push(...remainingMegaEntries);
// Individually assigned Arena measurements (m and kg), based on the master Mega designs and base-form stat changes.
// Includes every implemented custom Mega, including battle-only transformations.
export const customMegaMeasurements={
 "Butterfree":{heightm:1.3,weightkg:39.0},
 "Raticate":{heightm:0.9,weightkg:30.0},
 "Raticate-Alola":{heightm:0.9,weightkg:41.8},
 "Fearow":{heightm:1.4,weightkg:42.0},
 "Arbok":{heightm:4.3,weightkg:89.6},
 "Raichu-Alola":{heightm:1.0,weightkg:27.4},
 "Sandslash":{heightm:1.2,weightkg:49.8},
 "Sandslash-Alola":{heightm:1.4,weightkg:71.3},
 "Nidoqueen":{heightm:1.6,weightkg:91.5},
 "Nidoking":{heightm:2.0,weightkg:120.0},
 "Ninetales":{heightm:1.3,weightkg:21.2},
 "Ninetales-Alola":{heightm:1.4,weightkg:16.8},
 "Wigglytuff":{heightm:1.3,weightkg:17.6},
 "Vileplume":{heightm:1.7,weightkg:35.0},
 "Parasect":{heightm:1.4,weightkg:42.3},
 "Venomoth":{heightm:1.8,weightkg:17.9},
 "Dugtrio":{heightm:0.9,weightkg:46.5},
 "Dugtrio-Alola":{heightm:1.1,weightkg:93.2},
 "Persian":{heightm:1.2,weightkg:41.6},
 "Persian-Alola":{heightm:1.3,weightkg:43.8},
 "Golduck":{heightm:1.9,weightkg:88.7},
 "Arcanine":{heightm:2.2,weightkg:190.0},
 "Arcanine-Hisui":{heightm:2.3,weightkg:249.6},
 "Poliwrath":{heightm:1.6,weightkg:84.0},
 "Machamp":{heightm:2.0,weightkg:185.0},
 "Tentacruel":{heightm:1.9,weightkg:72.1},
 "Golem":{heightm:1.6,weightkg:340.0},
 "Golem-Alola":{heightm:1.9,weightkg:372.8},
 "Rapidash":{heightm:1.9,weightkg:106.2},
 "Rapidash-Galar":{heightm:1.9,weightkg:90.4},
 "Slowbro-Galar":{heightm:1.9,weightkg:106.8},
 "Farfetch’d":{heightm:1.0,weightkg:20.7},
 "Dodrio":{heightm:2.2,weightkg:107.3},
 "Dewgong":{heightm:2.2,weightkg:174.5},
 "Muk":{heightm:1.8,weightkg:85.0},
 "Muk-Alola":{heightm:1.1,weightkg:89.3},
 "Cloyster":{heightm:1.8,weightkg:196.7},
 "Hypno":{heightm:1.8,weightkg:88.2},
 "Kingler":{heightm:1.6,weightkg:102.4},
 "Electrode":{heightm:1.4,weightkg:84.8},
 "Electrode-Hisui":{heightm:1.4,weightkg:92.6},
 "Exeggutor":{heightm:2.6,weightkg:211.4},
 "Exeggutor-Alola":{heightm:12.4,weightkg:662.8},
 "Marowak":{heightm:1.2,weightkg:65.7},
 "Marowak-Alola":{heightm:1.4,weightkg:58.2},
 "Hitmonlee":{heightm:1.9,weightkg:64.7},
 "Hitmonchan":{heightm:1.6,weightkg:79.4},
 "Weezing":{heightm:1.5,weightkg:16.7},
 "Weezing-Galar":{heightm:3.4,weightkg:23.5},
 "Seaking":{heightm:1.7,weightkg:55.9},
 "Mr. Mime":{heightm:1.5,weightkg:60.8},
 "Jynx":{heightm:1.7,weightkg:65.3},
 "Tauros":{heightm:1.7,weightkg:132.5},
 "Tauros-Paldea-Aqua":{heightm:1.3,weightkg:165.4},
 "Tauros-Paldea-Blaze":{heightm:1.8,weightkg:122.9},
 "Tauros-Paldea-Combat":{heightm:1.6,weightkg:157.6},
 "Lapras":{heightm:3.2,weightkg:380.0},
 "Ditto":{heightm:0.5,weightkg:6.8},
 "Vaporeon":{heightm:1.2,weightkg:39.6},
 "Jolteon":{heightm:0.9,weightkg:29.0},
 "Flareon":{heightm:1.1,weightkg:36.3},
 "Omastar":{heightm:1.5,weightkg:58.4},
 "Kabutops":{heightm:1.5,weightkg:49.2},
 "Snorlax":{heightm:2.5,weightkg:673.5},
 "Articuno":{heightm:1.8,weightkg:69.2},
 "Articuno-Galar":{heightm:1.7,weightkg:44.3},
 "Zapdos":{heightm:1.6,weightkg:63.7},
 "Zapdos-Galar":{heightm:2.1,weightkg:86.5},
 "Moltres":{heightm:2.0,weightkg:57.8},
 "Moltres-Galar":{heightm:2.4,weightkg:51.6},
 "Mew":{heightm:0.4,weightkg:4.1},
 "Typhlosion":{heightm:2.0,weightkg:95.3},
 "Typhlosion-Hisui":{heightm:1.9,weightkg:75.7},
 "Furret":{heightm:2.4,weightkg:45.1},
 "Noctowl":{heightm:1.9,weightkg:54.6},
 "Ledian":{heightm:1.6,weightkg:47.7},
 "Ariados":{heightm:1.5,weightkg:56.0},
 "Crobat":{heightm:2.1,weightkg:80.0},
 "Lanturn":{heightm:1.5,weightkg:35.7},
 "Xatu":{heightm:1.8,weightkg:24.0},
 "Bellossom":{heightm:0.6,weightkg:7.9},
 "Azumarill":{heightm:1.0,weightkg:42.7},
 "Sudowoodo":{heightm:1.6,weightkg:76.2},
 "Politoed":{heightm:1.3,weightkg:46.1},
 "Jumpluff":{heightm:1.1,weightkg:3.8},
 "Sunflora":{heightm:1.2,weightkg:16.2},
 "Quagsire":{heightm:1.4,weightkg:113.6},
 "Espeon":{heightm:1.1,weightkg:29.5},
 "Umbreon":{heightm:1.1,weightkg:34.1},
 "Slowking":{heightm:2.2,weightkg:104.9},
 "Slowking-Galar":{heightm:2.1,weightkg:96.4},
 "Unown":{heightm:0.8,weightkg:7.2},
 "Wobbuffet":{heightm:1.6,weightkg:44.5},
 "Forretress":{heightm:1.5,weightkg:183.7},
 "Granbull":{heightm:1.8,weightkg:77.9},
 "Qwilfish":{heightm:0.8,weightkg:6.3},
 "Shuckle":{heightm:0.8,weightkg:33.5},
 "Magcargo":{heightm:1.2,weightkg:91.8},
 "Corsola":{heightm:1.0,weightkg:12.7},
 "Octillery":{heightm:1.2,weightkg:43.9},
 "Delibird":{heightm:0.9,weightkg:25.2},
 "Mantine":{heightm:2.8,weightkg:315.7},
 "Kingdra":{heightm:2.3,weightkg:185.0},
 "Donphan":{heightm:1.4,weightkg:176.3},
 "Smeargle":{heightm:1.2,weightkg:65.1},
 "Hitmontop":{heightm:1.4,weightkg:58.9},
 "Miltank":{heightm:1.5,weightkg:110.0},
 "Blissey":{heightm:1.7,weightkg:63.5},
 "Raikou":{heightm:2.2,weightkg:201.8},
 "Entei":{heightm:2.5,weightkg:265.2},
 "Suicune":{heightm:2.3,weightkg:209.1},
 "Lugia":{heightm:6.0,weightkg:302.4},
 "Ho-Oh":{heightm:4.5,weightkg:237.9},
 "Celebi":{heightm:0.6,weightkg:5.7},
 "Mightyena":{heightm:1.2,weightkg:50.8},
 "Linoone":{heightm:0.5,weightkg:35.4},
 "Beautifly":{heightm:1.2,weightkg:35.0},
 "Dustox":{heightm:1.4,weightkg:46.3},
 "Ludicolo":{heightm:1.8,weightkg:68.4},
 "Shiftry":{heightm:1.6,weightkg:79.8},
 "Swellow":{heightm:0.7,weightkg:23.8},
 "Pelipper":{heightm:1.5,weightkg:46.7},
 "Masquerain":{heightm:1.2,weightkg:5.2},
 "Breloom":{heightm:1.5,weightkg:60.1},
 "Slaking":{heightm:2.6,weightkg:223.8},
 "Ninjask":{heightm:0.8,weightkg:14.3},
 "Shedinja":{heightm:1.0,weightkg:1.8},
 "Exploud":{heightm:1.9,weightkg:122.3},
 "Hariyama":{heightm:2.2,weightkg:354.6},
 "Delcatty":{heightm:1.1,weightkg:40.2},
 "Plusle":{heightm:0.5,weightkg:5.5},
 "Minun":{heightm:0.5,weightkg:6.1},
 "Volbeat":{heightm:0.9,weightkg:27.7},
 "Illumise":{heightm:0.7,weightkg:21.6},
 "Swalot":{heightm:2.0,weightkg:121.4},
 "Wailord":{heightm:17.6,weightkg:587.4},
 "Torkoal":{heightm:0.8,weightkg:136.4},
 "Grumpig":{heightm:1.2,weightkg:87.5},
 "Spinda":{heightm:1.3,weightkg:8.6},
 "Flygon":{heightm:2.4,weightkg:103.1},
 "Cacturne":{heightm:1.7,weightkg:92.8},
 "Zangoose":{heightm:1.6,weightkg:53.6},
 "Seviper":{heightm:3.4,weightkg:78.5},
 "Lunatone":{heightm:1.3,weightkg:213.9},
 "Solrock":{heightm:1.5,weightkg:197.2},
 "Whiscash":{heightm:1.3,weightkg:49.4},
 "Crawdaunt":{heightm:1.4,weightkg:55.7},
 "Claydol":{heightm:1.8,weightkg:156.7},
 "Cradily":{heightm:2.0,weightkg:115.5},
 "Armaldo":{heightm:1.4,weightkg:92.5},
 "Milotic":{heightm:7.2,weightkg:205.6},
 "Castform":{heightm:0.5,weightkg:1.1},
 "Kecleon":{heightm:1.2,weightkg:27.3},
 "Tropius":{heightm:2.6,weightkg:185.8},
 "Walrein":{heightm:1.8,weightkg:231.6},
 "Huntail":{heightm:2.3,weightkg:44.2},
 "Gorebyss":{heightm:2.4,weightkg:30.6},
 "Relicanth":{heightm:1.3,weightkg:41.1},
 "Luvdisc":{heightm:0.8,weightkg:17.8},
 "Regirock":{heightm:2.4,weightkg:392.6},
 "Regice":{heightm:2.3,weightkg:279.5},
 "Registeel":{heightm:2.3,weightkg:314.2},
 "Jirachi":{heightm:0.5,weightkg:1.6},
 "Deoxys":{heightm:1.9,weightkg:72.6},
 "Deoxys-Attack":{heightm:2.1,weightkg:74.9},
 "Deoxys-Defense":{heightm:1.8,weightkg:102.7},
 "Deoxys-Speed":{heightm:1.9,weightkg:62.4},
 "Torterra":{heightm:3.1,weightkg:542.5},
 "Infernape":{heightm:1.4,weightkg:66.9},
 "Empoleon":{heightm:2.1,weightkg:126.3},
 "Bibarel":{heightm:1.3,weightkg:57.1},
 "Kricketune":{heightm:1.3,weightkg:31.2},
 "Luxray":{heightm:1.7,weightkg:59.3},
 "Roserade":{heightm:1.1,weightkg:19.0},
 "Rampardos":{heightm:2.0,weightkg:165.7},
 "Bastiodon":{heightm:1.6,weightkg:232.8},
 "Wormadam":{heightm:0.8,weightkg:11.6},
 "Wormadam-Sandy":{heightm:0.7,weightkg:20.4},
 "Wormadam-Trash":{heightm:0.9,weightkg:24.7},
 "Mothim":{heightm:1.2,weightkg:29.8},
 "Vespiquen":{heightm:1.6,weightkg:70.8},
 "Pachirisu":{heightm:0.5,weightkg:5.8},
 "Floatzel":{heightm:1.4,weightkg:46.9},
 "Cherrim":{heightm:0.8,weightkg:15.1},
 "Gastrodon":{heightm:1.1,weightkg:47.2},
 "Ambipom":{heightm:1.5,weightkg:30.9},
 "Drifblim":{heightm:1.7,weightkg:21.4},
 "Mismagius":{heightm:1.3,weightkg:4.9},
 "Honchkrow":{heightm:1.2,weightkg:38.1},
 "Purugly":{heightm:1.3,weightkg:64.2},
 "Skuntank":{heightm:1.0,weightkg:57.3},
 "Bronzong":{heightm:1.9,weightkg:275.7},
 "Chatot":{heightm:0.7,weightkg:3.2},
 "Spiritomb":{heightm:1.5,weightkg:122.6},
 "Hippowdon":{heightm:1.9,weightkg:458.3},
 "Drapion":{heightm:1.4,weightkg:86.2},
 "Toxicroak":{heightm:1.6,weightkg:62.8},
 "Carnivine":{heightm:1.8,weightkg:44.8},
 "Lumineon":{heightm:1.5,weightkg:31.7},
 "Weavile":{heightm:1.3,weightkg:43.4},
 "Magnezone":{heightm:1.6,weightkg:249.2},
 "Lickilicky":{heightm:1.5,weightkg:205.9},
 "Rhyperior":{heightm:2.9,weightkg:438.7},
 "Tangrowth":{heightm:2.6,weightkg:210.5},
 "Electivire":{heightm:2.1,weightkg:195.2},
 "Magmortar":{heightm:1.9,weightkg:105.7},
 "Togekiss":{heightm:1.7,weightkg:50.6},
 "Yanmega":{heightm:2.4,weightkg:66.4},
 "Leafeon":{heightm:1.1,weightkg:33.2},
 "Glaceon":{heightm:1.1,weightkg:45.5},
 "Gliscor":{heightm:2.4,weightkg:62.3},
 "Mamoswine":{heightm:3.1,weightkg:492.7},
 "Porygon-Z":{heightm:1.2,weightkg:39.2},
 "Probopass":{heightm:1.8,weightkg:438.1},
 "Dusknoir":{heightm:2.6,weightkg:145.8},
 "Rotom":{heightm:0.4,weightkg:0.4},
 "Rotom-Fan":{heightm:0.8,weightkg:8.7},
 "Rotom-Frost":{heightm:1.1,weightkg:35.3},
 "Rotom-Heat":{heightm:0.8,weightkg:28.2},
 "Rotom-Mow":{heightm:0.6,weightkg:18.4},
 "Rotom-Wash":{heightm:0.9,weightkg:26.3},
 "Uxie":{heightm:0.5,weightkg:0.7},
 "Mesprit":{heightm:0.5,weightkg:0.6},
 "Azelf":{heightm:0.6,weightkg:0.5},
 "Dialga":{heightm:6.2,weightkg:882.5},
 "Dialga-Origin":{heightm:8.1,weightkg:910.3},
 "Palkia":{heightm:5.0,weightkg:455.2},
 "Palkia-Origin":{heightm:7.3,weightkg:741.7},
 "Regigigas":{heightm:5.3,weightkg:985.6},
 "Giratina":{heightm:5.4,weightkg:974.2},
 "Giratina-Origin":{heightm:8.0,weightkg:701.3},
 "Cresselia":{heightm:1.9,weightkg:116.7},
 "Phione":{heightm:0.6,weightkg:4.3},
 "Manaphy":{heightm:0.5,weightkg:2.9},
 "Shaymin":{heightm:0.5,weightkg:5.9},
 "Shaymin-Sky":{heightm:0.7,weightkg:8.3},
 "Arceus":{heightm:3.7,weightkg:393.4},
 "Victini":{heightm:0.6,weightkg:5.4},
 "Serperior":{heightm:4.1,weightkg:93.7},
 "Samurott":{heightm:1.7,weightkg:153.2},
 "Samurott-Hisui":{heightm:1.8,weightkg:93.8},
 "Watchog":{heightm:1.4,weightkg:35.6},
 "Stoutland":{heightm:1.4,weightkg:91.2},
 "Liepard":{heightm:1.3,weightkg:49.1},
 "Simisage":{heightm:1.5,weightkg:56.4},
 "Simisear":{heightm:1.3,weightkg:33.9},
 "Simipour":{heightm:1.4,weightkg:43.2},
 "Musharna":{heightm:1.5,weightkg:96.1},
 "Unfezant":{heightm:1.4,weightkg:39.9},
 "Zebstrika":{heightm:1.7,weightkg:113.4},
 "Gigalith":{heightm:2.3,weightkg:421.8},
 "Swoobat":{heightm:1.2,weightkg:14.8},
 "Conkeldurr":{heightm:1.8,weightkg:158.2},
 "Seismitoad":{heightm:1.7,weightkg:95.7},
 "Throh":{heightm:1.5,weightkg:83.7},
 "Sawk":{heightm:1.7,weightkg:65.8},
 "Leavanny":{heightm:1.5,weightkg:29.6},
 "Whimsicott":{heightm:1.0,weightkg:8.2},
 "Lilligant":{heightm:1.4,weightkg:24.3},
 "Lilligant-Hisui":{heightm:1.5,weightkg:25.4},
 "Basculin":{heightm:1.4,weightkg:28.9},
 "Basculin-Blue-Striped":{heightm:1.1,weightkg:34.6},
 "Krookodile":{heightm:1.4,weightkg:149.8},
 "Darmanitan":{heightm:1.6,weightkg:149.2},
 "Darmanitan-Galar":{heightm:2.1,weightkg:190.6},
 "Darmanitan-Galar-Zen":{heightm:2.3,weightkg:105.6},
 "Darmanitan-Zen":{heightm:1.1,weightkg:113.8},
 "Maractus":{heightm:1.4,weightkg:42.9},
 "Crustle":{heightm:2.1,weightkg:356.4},
 "Sigilyph":{heightm:1.8,weightkg:18.7},
 "Cofagrigus":{heightm:2.1,weightkg:125.6},
 "Carracosta":{heightm:1.5,weightkg:145.0},
 "Archeops":{heightm:1.8,weightkg:43.5},
 "Garbodor":{heightm:2.2,weightkg:171.8},
 "Zoroark":{heightm:1.7,weightkg:89.8},
 "Zoroark-Hisui":{heightm:2.0,weightkg:65.9},
 "Cinccino":{heightm:0.6,weightkg:10.2},
 "Gothitelle":{heightm:1.9,weightkg:61.9},
 "Reuniclus":{heightm:1.4,weightkg:42.1},
 "Swanna":{heightm:1.6,weightkg:32.8},
 "Vanilluxe":{heightm:1.7,weightkg:92.7},
 "Sawsbuck":{heightm:2.3,weightkg:116.5},
 "Sawsbuck-Autumn":{heightm:2.3,weightkg:124.1},
 "Sawsbuck-Summer":{heightm:2.4,weightkg:137.9},
 "Sawsbuck-Winter":{heightm:2.4,weightkg:119.6},
 "Emolga":{heightm:0.5,weightkg:7.5},
 "Escavalier":{heightm:1.2,weightkg:24.9},
 "Amoonguss":{heightm:0.9,weightkg:20.3},
 "Jellicent":{heightm:2.6,weightkg:198.6},
 "Alomomola":{heightm:1.6,weightkg:45.3},
 "Galvantula":{heightm:1.2,weightkg:23.6},
 "Ferrothorn":{heightm:1.4,weightkg:174.8},
 "Klinklang":{heightm:0.9,weightkg:126.9},
 "Beheeyem":{heightm:1.3,weightkg:48.7},
 "Haxorus":{heightm:2.1,weightkg:174.2},
 "Beartic":{heightm:2.4,weightkg:408.3},
 "Cryogonal":{heightm:1.5,weightkg:202.6},
 "Accelgor":{heightm:1.2,weightkg:76.9},
 "Stunfisk":{heightm:0.9,weightkg:18.1},
 "Stunfisk-Galar":{heightm:0.8,weightkg:34.8},
 "Mienshao":{heightm:1.7,weightkg:46.2},
 "Druddigon":{heightm:1.9,weightkg:219.5},
 "Bouffalant":{heightm:1.7,weightkg:185.0},
 "Braviary":{heightm:1.8,weightkg:54.9},
 "Braviary-Hisui":{heightm:2.0,weightkg:51.9},
 "Mandibuzz":{heightm:1.5,weightkg:56.8},
 "Heatmor":{heightm:1.7,weightkg:89.4},
 "Durant":{heightm:0.5,weightkg:58.6},
 "Hydreigon":{heightm:2.4,weightkg:257.3},
 "Volcarona":{heightm:2.1,weightkg:59.8},
 "Cobalion":{heightm:2.3,weightkg:312.8},
 "Terrakion":{heightm:1.8,weightkg:376.2},
 "Virizion":{heightm:2.3,weightkg:228.4},
 "Tornadus":{heightm:1.9,weightkg:86.1},
 "Tornadus-Therian":{heightm:1.8,weightkg:81.7},
 "Thundurus":{heightm:2.0,weightkg:94.6},
 "Thundurus-Therian":{heightm:3.5,weightkg:91.7},
 "Reshiram":{heightm:3.9,weightkg:429.8},
 "Zekrom":{heightm:3.5,weightkg:516.3},
 "Landorus":{heightm:2.0,weightkg:125.5},
 "Landorus-Therian":{heightm:1.6,weightkg:131.2},
 "Kyurem":{heightm:3.6,weightkg:421.3},
 "Kyurem-Black":{heightm:3.8,weightkg:492.5},
 "Kyurem-White":{heightm:4.3,weightkg:435.9},
 "Keldeo":{heightm:1.7,weightkg:54.1},
 "Meloetta":{heightm:0.9,weightkg:9.8},
 "Meloetta-Pirouette":{heightm:1.0,weightkg:10.6},
 "Genesect":{heightm:1.8,weightkg:144.4},
 "Diggersby":{heightm:0.9,weightkg:85.0},
 "Talonflame":{heightm:1.2,weightkg:33.1},
 "Vivillon":{heightm:1.6,weightkg:21.3},
 "Florges":{heightm:1.7,weightkg:22.8},
 "Gogoat":{heightm:2.0,weightkg:143.2},
 "Pangoro":{heightm:2.5,weightkg:182.9},
 "Furfrou":{heightm:1.4,weightkg:43.1},
 "Aegislash":{heightm:2.0,weightkg:91.1},
 "Aegislash-Blade":{heightm:2.3,weightkg:88.9},
 "Aromatisse":{heightm:1.1,weightkg:24.5},
 "Slurpuff":{heightm:1.2,weightkg:13.6},
 "Clawitzer":{heightm:1.7,weightkg:58.3},
 "Heliolisk":{heightm:1.3,weightkg:28.7},
 "Tyrantrum":{heightm:3.1,weightkg:418.9},
 "Aurorus":{heightm:3.6,weightkg:291.8},
 "Sylveon":{heightm:1.1,weightkg:31.4},
 "Dedenne":{heightm:0.3,weightkg:3.7},
 "Carbink":{heightm:0.5,weightkg:12.9},
 "Goodra":{heightm:2.5,weightkg:256.7},
 "Goodra-Hisui":{heightm:2.2,weightkg:515.8},
 "Klefki":{heightm:0.4,weightkg:7.1},
 "Trevenant":{heightm:2.1,weightkg:121.7},
 "Gourgeist":{heightm:1.3,weightkg:18.6},
 "Gourgeist-Large":{heightm:1.6,weightkg:24.1},
 "Gourgeist-Small":{heightm:1.0,weightkg:13.1},
 "Gourgeist-Super":{heightm:2.3,weightkg:65.6},
 "Avalugg":{heightm:2.5,weightkg:763.5},
 "Avalugg-Hisui":{heightm:1.9,weightkg:417.5},
 "Noivern":{heightm:1.6,weightkg:116.2},
 "Xerneas":{heightm:4.0,weightkg:304.5},
 "Yveltal":{heightm:6.7,weightkg:187.5},
 "Hoopa":{heightm:0.8,weightkg:12.2},
 "Hoopa-Unbound":{heightm:6.8,weightkg:689.2},
 "Volcanion":{heightm:2.2,weightkg:302.7},
 "Decidueye":{heightm:1.9,weightkg:49.5},
 "Decidueye-Hisui":{heightm:2.0,weightkg:54.3},
 "Incineroar":{heightm:2.2,weightkg:137.3},
 "Primarina":{heightm:2.1,weightkg:55.1},
 "Toucannon":{heightm:1.4,weightkg:44.7},
 "Gumshoos":{heightm:1.0,weightkg:25.6},
 "Vikavolt":{heightm:1.9,weightkg:72.8},
 "Oricorio":{heightm:0.8,weightkg:5.1},
 "Oricorio-Pa'u":{heightm:0.9,weightkg:4.8},
 "Oricorio-Pom-Pom":{heightm:0.8,weightkg:6.4},
 "Oricorio-Sensu":{heightm:0.9,weightkg:5.3},
 "Ribombee":{heightm:0.3,weightkg:0.9},
 "Lycanroc":{heightm:1.0,weightkg:37.2},
 "Lycanroc-Dusk":{heightm:1.1,weightkg:41.9},
 "Lycanroc-Midnight":{heightm:1.5,weightkg:48.9},
 "Wishiwashi":{heightm:0.2,weightkg:0.5},
 "Wishiwashi-School":{heightm:10.7,weightkg:136.8},
 "Toxapex":{heightm:1.0,weightkg:28.6},
 "Mudsdale":{heightm:3.0,weightkg:1264.8},
 "Araquanid":{heightm:2.3,weightkg:138.2},
 "Lurantis":{heightm:1.2,weightkg:30.1},
 "Shiinotic":{heightm:1.3,weightkg:16.9},
 "Salazzle":{heightm:1.6,weightkg:30.4},
 "Bewear":{heightm:2.6,weightkg:205.4},
 "Tsareena":{heightm:1.6,weightkg:38.3},
 "Comfey":{heightm:0.3,weightkg:0.8},
 "Oranguru":{heightm:1.7,weightkg:97.4},
 "Passimian":{heightm:2.2,weightkg:115.8},
 "Palossand":{heightm:2.2,weightkg:563.8},
 "Pyukumuku":{heightm:0.5,weightkg:2.4},
 "Silvally":{heightm:2.8,weightkg:145.3},
 "Minior":{heightm:0.5,weightkg:0.8},
 "Minior-Meteor":{heightm:0.5,weightkg:62.1},
 "Komala":{heightm:0.7,weightkg:43.6},
 "Turtonator":{heightm:2.4,weightkg:341.5},
 "Togedemaru":{heightm:0.5,weightkg:7.4},
 "Mimikyu":{heightm:0.5,weightkg:1.4},
 "Bruxish":{heightm:1.2,weightkg:31.8},
 "Dhelmise":{heightm:5.0,weightkg:358.4},
 "Kommo-o":{heightm:2.0,weightkg:124.6},
 "Tapu Koko":{heightm:2.2,weightkg:34.7},
 "Tapu Lele":{heightm:1.6,weightkg:27.8},
 "Tapu Bulu":{heightm:2.4,weightkg:84.6},
 "Tapu Fini":{heightm:1.7,weightkg:31.3},
 "Solgaleo":{heightm:4.1,weightkg:326.1},
 "Lunala":{heightm:4.8,weightkg:143.6},
 "Nihilego":{heightm:1.7,weightkg:81.6},
 "Buzzwole":{heightm:2.9,weightkg:493.8},
 "Pheromosa":{heightm:2.1,weightkg:28.1},
 "Xurkitree":{heightm:4.6,weightkg:161.4},
 "Celesteela":{heightm:11.3,weightkg:1432.6},
 "Kartana":{heightm:0.5,weightkg:0.2},
 "Guzzlord":{heightm:6.3,weightkg:1138.4},
 "Necrozma":{heightm:2.9,weightkg:315.2},
 "Necrozma-Dawn-Wings":{heightm:4.8,weightkg:430.4},
 "Necrozma-Dusk-Mane":{heightm:4.5,weightkg:642.7},
 "Marshadow":{heightm:1.1,weightkg:25.3},
 "Naganadel":{heightm:4.3,weightkg:216.4},
 "Stakataka":{heightm:6.7,weightkg:1125.7},
 "Blacephalon":{heightm:2.1,weightkg:18.3},
 "Melmetal":{heightm:3.2,weightkg:1255.2},
 "Rillaboom":{heightm:2.5,weightkg:153.6},
 "Cinderace":{heightm:1.7,weightkg:44.9},
 "Inteleon":{heightm:2.2,weightkg:52.7},
 "Greedent":{heightm:0.7,weightkg:14.7},
 "Corviknight":{heightm:2.7,weightkg:117.3},
 "Orbeetle":{heightm:0.7,weightkg:58.1},
 "Thievul":{heightm:1.5,weightkg:26.1},
 "Eldegoss":{heightm:0.8,weightkg:3.9},
 "Dubwool":{heightm:1.6,weightkg:73.7},
 "Drednaw":{heightm:1.4,weightkg:183.4},
 "Boltund":{heightm:1.0,weightkg:45.2},
 "Coalossal":{heightm:3.4,weightkg:508.6},
 "Flapple":{heightm:0.5,weightkg:2.3},
 "Appletun":{heightm:0.7,weightkg:23.2},
 "Sandaconda":{heightm:4.9,weightkg:106.7},
 "Cramorant":{heightm:0.9,weightkg:28.3},
 "Barraskewda":{heightm:1.7,weightkg:43.7},
 "Toxtricity":{heightm:1.9,weightkg:58.7},
 "Centiskorch":{heightm:3.9,weightkg:174.7},
 "Grapploct":{heightm:2.0,weightkg:65.2},
 "Polteageist":{heightm:0.5,weightkg:3.4},
 "Hatterene":{heightm:2.5,weightkg:7.8},
 "Grimmsnarl":{heightm:1.9,weightkg:104.2},
 "Obstagoon":{heightm:1.9,weightkg:67.3},
 "Perrserker":{heightm:1.1,weightkg:51.4},
 "Cursola":{heightm:1.4,weightkg:2.6},
 "Sirfetch’d":{heightm:1.0,weightkg:154.2},
 "Mr. Rime":{heightm:1.8,weightkg:61.7},
 "Runerigus":{heightm:2.1,weightkg:118.5},
 "Alcremie":{heightm:0.6,weightkg:2.8},
 "Pincurchin":{heightm:0.5,weightkg:3.6},
 "Frosmoth":{heightm:1.7,weightkg:58.5},
 "Stonjourner":{heightm:3.5,weightkg:902.8},
 "Eiscue":{heightm:1.8,weightkg:144.3},
 "Eiscue-Noice":{heightm:1.6,weightkg:101.2},
 "Indeedee":{heightm:1.2,weightkg:37.9},
 "Indeedee-F":{heightm:1.1,weightkg:39.4},
 "Morpeko":{heightm:0.5,weightkg:5.6},
 "Copperajah":{heightm:3.7,weightkg:1046.3},
 "Dracozolt":{heightm:2.2,weightkg:264.4},
 "Arctozolt":{heightm:2.6,weightkg:226.8},
 "Dracovish":{heightm:2.7,weightkg:301.9},
 "Arctovish":{heightm:2.4,weightkg:252.4},
 "Dragapult":{heightm:3.8,weightkg:72.9},
 "Zacian":{heightm:3.2,weightkg:134.2},
 "Zamazenta":{heightm:3.4,weightkg:326.8},
 "Eternatus":{heightm:23.5,weightkg:1186.4},
 "Urshifu":{heightm:1.9,weightkg:151.2},
 "Urshifu-Rapid-Strike":{heightm:2.3,weightkg:136.9},
 "Zarude":{heightm:2.2,weightkg:108.4},
 "Regieleki":{heightm:1.6,weightkg:132.7},
 "Regidrago":{heightm:2.8,weightkg:287.6},
 "Glastrier":{heightm:2.1,weightkg:1084.2},
 "Spectrier":{heightm:2.4,weightkg:37.1},
 "Calyrex":{heightm:1.6,weightkg:16.4},
 "Wyrdeer":{heightm:2.2,weightkg:132.9},
 "Kleavor":{heightm:2.0,weightkg:120.7},
 "Ursaluna":{heightm:3.0,weightkg:487.6},
 "Ursaluna-Bloodmoon":{heightm:3.3,weightkg:521.7},
 "Basculegion":{heightm:3.7,weightkg:141.3},
 "Basculegion-F":{heightm:3.5,weightkg:147.6},
 "Sneasler":{heightm:1.6,weightkg:57.6},
 "Overqwil":{heightm:3.0,weightkg:89.1},
 "Enamorus":{heightm:2.0,weightkg:64.5},
 "Enamorus-Therian":{heightm:2.1,weightkg:103.8},
 "Meowscarada":{heightm:1.5,weightkg:40.4},
 "Skeledirge":{heightm:2.1,weightkg:418.6},
 "Quaquaval":{heightm:2.2,weightkg:82.9},
 "Oinkologne":{heightm:1.1,weightkg:177.4},
 "Oinkologne-F":{heightm:1.1,weightkg:163.1},
 "Spidops":{heightm:1.4,weightkg:24.6},
 "Lokix":{heightm:1.5,weightkg:29.7},
 "Pawmot":{heightm:1.0,weightkg:54.4},
 "Maushold":{heightm:0.3,weightkg:4.6},
 "Dachsbun":{heightm:0.5,weightkg:21.7},
 "Arboliva":{heightm:2.0,weightkg:91.9},
 "Squawkabilly":{heightm:0.8,weightkg:3.1},
 "Garganacl":{heightm:3.0,weightkg:406.8},
 "Armarouge":{heightm:1.9,weightkg:132.1},
 "Ceruledge":{heightm:1.9,weightkg:76.5},
 "Bellibolt":{heightm:1.5,weightkg:162.9},
 "Kilowattrel":{heightm:1.8,weightkg:53.1},
 "Mabosstiff":{heightm:1.4,weightkg:93.5},
 "Grafaiai":{heightm:1.0,weightkg:38.6},
 "Brambleghast":{heightm:1.6,weightkg:9.3},
 "Toedscruel":{heightm:2.2,weightkg:86.3},
 "Klawf":{heightm:1.4,weightkg:132.6},
 "Rabsca":{heightm:0.5,weightkg:6.5},
 "Espathra":{heightm:2.3,weightkg:118.7},
 "Tinkaton":{heightm:1.0,weightkg:174.9},
 "Wugtrio":{heightm:1.6,weightkg:13.9},
 "Bombirdier":{heightm:1.9,weightkg:64.9},
 "Palafin":{heightm:1.4,weightkg:81.4},
 "Palafin-Hero":{heightm:2.1,weightkg:143.1},
 "Revavroom":{heightm:2.1,weightkg:167.9},
 "Cyclizar":{heightm:1.9,weightkg:86.7},
 "Orthworm":{heightm:3.2,weightkg:473.5},
 "Houndstone":{heightm:2.4,weightkg:42.5},
 "Flamigo":{heightm:1.9,weightkg:47.8},
 "Cetitan":{heightm:5.4,weightkg:957.8},
 "Veluza":{heightm:3.1,weightkg:105.9},
 "Dondozo":{heightm:14.3,weightkg:347.8},
 "Annihilape":{heightm:1.6,weightkg:62.9},
 "Clodsire":{heightm:2.2,weightkg:340.6},
 "Farigiraf":{heightm:3.9,weightkg:223.1},
 "Dudunsparce":{heightm:4.6,weightkg:60.5},
 "Kingambit":{heightm:2.4,weightkg:190.3},
 "Great Tusk":{heightm:2.7,weightkg:475.8},
 "Scream Tail":{heightm:1.5,weightkg:12.4},
 "Brute Bonnet":{heightm:1.6,weightkg:36.8},
 "Flutter Mane":{heightm:1.8,weightkg:4.4},
 "Slither Wing":{heightm:3.9,weightkg:139.6},
 "Sandy Shocks":{heightm:2.7,weightkg:110.6},
 "Iron Treads":{heightm:0.9,weightkg:362.5},
 "Iron Bundle":{heightm:0.8,weightkg:16.6},
 "Iron Hands":{heightm:2.1,weightkg:564.2},
 "Iron Jugulis":{heightm:1.5,weightkg:148.1},
 "Iron Moth":{heightm:1.4,weightkg:56.2},
 "Iron Thorns":{heightm:2.0,weightkg:476.8},
 "Gholdengo":{heightm:1.5,weightkg:63.4},
 "Wo-Chien":{heightm:2.1,weightkg:128.7},
 "Chien-Pao":{heightm:2.3,weightkg:201.4},
 "Ting-Lu":{heightm:3.4,weightkg:1087.6},
 "Chi-Yu":{heightm:0.6,weightkg:6.2},
 "Roaring Moon":{heightm:2.5,weightkg:478.6},
 "Iron Valiant":{heightm:1.7,weightkg:50.5},
 "Koraidon":{heightm:3.1,weightkg:416.4},
 "Miraidon":{heightm:4.2,weightkg:346.7},
 "Walking Wake":{heightm:4.2,weightkg:367.3},
 "Iron Leaves":{heightm:1.6,weightkg:172.5},
 "Sinistcha":{heightm:0.5,weightkg:8.4},
 "Okidogi":{heightm:2.3,weightkg:158.7},
 "Munkidori":{heightm:1.3,weightkg:22.4},
 "Fezandipiti":{heightm:1.8,weightkg:44.6},
 "Ogerpon":{heightm:1.6,weightkg:59.2},
 "Archaludon":{heightm:2.6,weightkg:99.7},
 "Hydrapple":{heightm:2.4,weightkg:162.6},
 "Gouging Fire":{heightm:4.2,weightkg:834.5},
 "Raging Bolt":{heightm:6.3,weightkg:638.5},
 "Iron Boulder":{heightm:1.8,weightkg:244.3},
 "Iron Crown":{heightm:2.0,weightkg:218.7},
 "Terapagos":{heightm:0.4,weightkg:10.9},
 "Terapagos-Terastal":{heightm:0.7,weightkg:37.6},
 "Pecharunt":{heightm:0.5,weightkg:1.3}
};
export const customMegas=entries.map(([base,stone,type,ability,stats,page,addedMoves=[],removedMoves=[]])=>({base,...customMegaMeasurements[base],name:base+'-Mega',stone,types:type.split('/'),ability,stats:Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((key,i)=>[key,stats[i]])),addedMoves,removedMoves,source:(remainingMegaEntries.some(row=>row[0]===base)?'Master Megas - Standardized Abilities, page '+page:null)||((page>=431&&page<=438)?"Master Megas - Standardized Abilities, page "+page:null)||((/-(Alola|Galar|Galar-Zen|Hisui|Paldea-(Combat|Blaze|Aqua))$/.test(base))?"Master Megas - Standardized Abilities, page "+page:null)||(["Decidueye","Incineroar","Primarina","Toucannon","Gumshoos","Vikavolt"].includes(base)?"Master Megas - Standardized Abilities, page "+page:null)||(["Torterra","Infernape","Empoleon","Bibarel","Kricketune","Luxray","Roserade","Rampardos","Bastiodon","Wormadam","Wormadam-Sandy","Wormadam-Trash","Mothim","Vespiquen","Pachirisu","Floatzel","Cherrim","Gastrodon","Ambipom","Drifblim","Mismagius","Honchkrow","Purugly","Skuntank","Bronzong","Chatot","Spiritomb","Hippowdon","Drapion","Toxicroak","Carnivine","Lumineon","Weavile","Magnezone","Lickilicky","Rhyperior","Tangrowth","Electivire","Magmortar","Togekiss","Yanmega","Leafeon","Glaceon","Gliscor","Mamoswine","Porygon-Z","Probopass","Dusknoir","Rotom","Rotom-Heat","Rotom-Wash","Rotom-Frost","Rotom-Fan","Rotom-Mow"].includes(base)?"Master Megas - Sinnoh Complete":null)||(base.startsWith("Deoxys")?"Master Megas - Arena Sync, page 192":null)||({"Walrein":"Master Megas - Arena Sync, page 176","Huntail":"Master Megas - Arena Sync, page 177","Gorebyss":"Master Megas - Arena Sync, page 178","Relicanth":"Master Megas - Arena Sync, page 179","Luvdisc":"Master Megas - Arena Sync, page 180","Regirock":"Master Megas - Arena Sync, page 183","Regice":"Master Megas - Arena Sync, page 184","Registeel":"Master Megas - Arena Sync, page 185","Jirachi":"Master Megas - Arena Sync, page 191"})[base]||({"Solrock":"Master Megas - Arena Sync, page 161","Whiscash":"Master Megas - Arena Sync, page 162","Crawdaunt":"Master Megas - Arena Sync, page 163","Claydol":"Master Megas - Arena Sync, page 164","Cradily":"Master Megas - Arena Sync, page 165","Armaldo":"Master Megas - Arena Sync, page 166","Milotic":"Master Megas - Arena Sync, page 167","Castform":"Master Megas - Arena Sync, page 168","Kecleon":"Master Megas - Arena Sync, page 169","Tropius":"Master Megas - Arena Sync, page 171"})[base]||({"Swalot":"Master Megas - Arena Sync, page 148","Wailord":"Master Megas - Arena Sync, page 150","Torkoal":"Master Megas - Arena Sync, page 152","Grumpig":"Master Megas - Arena Sync, page 153","Spinda":"Master Megas - Arena Sync, page 154","Flygon":"Master Megas - Arena Sync, page 155","Cacturne":"Master Megas - Arena Sync, page 156","Zangoose":"Master Megas - Arena Sync, page 158","Seviper":"Master Megas - Arena Sync, page 159","Lunatone":"Master Megas - Arena Sync, page 160"})[base]||({"Slaking":"Master Megas, page 133 / Visual Pokedex","Ninjask":"Master Megas, page 134 / Visual Pokedex","Shedinja":"Master Megas, page 135 / Visual Pokedex","Exploud":"Master Megas, page 136 / Visual Pokedex","Hariyama":"Master Megas, page 137 / Visual Pokedex","Delcatty":"Master Megas, page 138 / Visual Pokedex","Plusle":"Master Megas, page 144 / Visual Pokedex","Minun":"Master Megas, page 145 / Visual Pokedex","Volbeat":"Master Megas, page 146 / Visual Pokedex","Illumise":"Master Megas, page 147 / Visual Pokedex"})[base]||({"Mightyena":"Master Megas, page 122 / Visual Pokedex","Linoone":"Master Megas, page 123 / Visual Pokedex","Beautifly":"Master Megas, page 124 / Visual Pokedex","Dustox":"Master Megas, page 125 / Visual Pokedex","Ludicolo":"Master Megas, page 126 / Visual Pokedex","Shiftry":"Master Megas, page 127 / Visual Pokedex","Swellow":"Master Megas, page 128 / Visual Pokedex","Pelipper":"Master Megas, page 129 / Visual Pokedex","Masquerain":"Master Megas, page 131 / Visual Pokedex","Breloom":"Master Megas, page 132 / Visual Pokedex"})[base]||({"Miltank":"Master Megas, page 110 / Visual Pokedex","Blissey":"Master Megas, page 111 / Visual Pokedex","Raikou":"Master Megas, page 112 / Visual Pokedex","Entei":"Master Megas, page 113 / Visual Pokedex","Suicune":"Master Megas, page 114 / Visual Pokedex","Lugia":"Master Megas, page 116 / Visual Pokedex","Ho-Oh":"Master Megas, page 117 / Visual Pokedex","Celebi":"Master Megas, page 118 / Visual Pokedex"})[base]||({"Shuckle":"Master Megas, page 97 / Visual Pokedex","Magcargo":"Master Megas, page 99 / Visual Pokedex","Corsola":"Master Megas, page 100 / Visual Pokedex","Octillery":"Master Megas, page 101 / Visual Pokedex","Delibird":"Master Megas, page 102 / Visual Pokedex","Mantine":"Master Megas, page 103 / Visual Pokedex","Kingdra":"Master Megas, page 106 / Visual Pokedex","Donphan":"Master Megas, page 107 / Visual Pokedex","Smeargle":"Master Megas, page 108 / Visual Pokedex","Hitmontop":"Master Megas, page 109 / Visual Pokedex"})[base]||({"Sunflora":"Visual Pokedex - Johto, Mega Sunflora (Master Megas page 85)","Quagsire":"Visual Pokedex - Johto, Mega Quagsire (Master Megas page 86)","Espeon":"Visual Pokedex - Johto, Mega Espeon (Master Megas page 87)","Umbreon":"Visual Pokedex - Johto, Mega Umbreon (Master Megas page 88)","Slowking":"Visual Pokedex - Johto, Mega Slowking (Master Megas page 89)","Unown":"Visual Pokedex - Johto, Mega Unown (Master Megas page 90)","Wobbuffet":"Visual Pokedex - Johto, Mega Wobbuffet (Master Megas page 91)","Forretress":"Visual Pokedex - Johto, Mega Forretress (Master Megas page 92)","Granbull":"Visual Pokedex - Johto, Mega Granbull (Master Megas page 94)","Qwilfish":"Visual Pokedex - Johto, Mega Qwilfish (Master Megas page 95)"})[base]|| (base==='Jumpluff'?'Visual Pokedex - Artist Notes, Mega Jumpluff #0189':base==='Politoed'?'Visual Pokedex - Politoed Approved, Mega Politoed #0186':base==='Sudowoodo'?'Visual Pokedex - Artist Notes, Mega Sudowoodo #0185':base==='Azumarill'?'Visual Pokedex - Artist Notes, Mega Azumarill #0184':base==='Bellossom'?'Visual Pokedex - Reconciled Designs, page 80':base==='Xatu'?'Visual Pokedex - Through Staraptor - Moves Complete, page 78':base==='Lanturn'?'Visual Pokedex - Through Staraptor - Moves Complete, page 77':base==='Crobat'?'Visual Pokedex - Through Staraptor - Moves Complete, page 76':base==='Ariados'?'Visual Pokedex - Through Staraptor - Moves Complete, page 75':base==='Ledian'?'Visual Pokedex - Through Staraptor - Moves Complete, page 74':base==='Noctowl'?'Visual Pokedex - Through Staraptor - Moves Complete, page 73':base==='Furret'?'Visual Pokedex - Through Staraptor - Moves Complete, page 72':base==='Typhlosion'?'Visual Pokedex - Through Staraptor - Moves Complete, page 70':base==='Mew'?'Visual Pokedex - Through Staraptor - Moves Complete, page 68':base==='Moltres'?'Visual Pokedex - Through Staraptor - Moves Complete, page 64':base==='Zapdos'?'Visual Pokedex - Through Staraptor - Moves Complete, page 63':base==='Articuno'?'Visual Pokedex - Through Staraptor - Moves Complete, page 62':base==='Snorlax'?'Visual Pokedex - Through Staraptor - Moves Complete, page 61':base==='Kabutops'?'Visual Pokedex - Through Staraptor - Moves Complete, page 59':base==='Omastar'?'Visual Pokedex - Through Staraptor - Moves Complete, page 58':base==='Flareon'?'Visual Pokedex - Through Staraptor - Moves Complete, page 57':base==='Vaporeon'?'Visual Pokedex - Through Staraptor - Moves Complete, page 55':base==='Ditto'?'Visual Pokedex - Through Staraptor - Moves Complete, page 54':base==='Lapras'?'Visual Pokedex - Through Staraptor - Moves Complete, page 53':base==='Tauros'?'Visual Pokedex - Through Staraptor - Moves Complete, page 51':base==='Jynx'?'Visual Pokedex - Through Staraptor - Moves Complete, page 49':base==='Mr. Mime'?'Visual Pokedex - Through Staraptor - Moves Complete, page 48':base==='Seaking'?'Visual Pokedex - Through Staraptor - Moves Complete, page 46':base==='Weezing'?'Mega Evolution Reference Collection - 135 Pages, page 44':base==='Hitmonchan'?'Mega Evolution Reference Collection - 135 Pages, page 43':base==='Hitmonlee'?'Mega Evolution Reference Collection - 135 Pages, page 42':base==='Marowak'?'Mega Evolution Reference Collection - 135 Pages, page 41':base==='Exeggutor'?'Mega Evolution Reference Collection - 135 Pages, page 40':base==='Electrode'?'Mega Evolution Reference Collection - 135 Pages, page 39':base==='Kingler'?'Mega Evolution Reference Collection - 135 Pages, page 38':base==='Hypno'?'Master Megas - Artist Notes / Visual Pokedex - Artist Notes (2026-12-01)':base==='Cloyster'?'Mega Evolution Reference Collection - 130 Pages':base==='Muk'?'Visual Pokedex - Kanto Layout 02 / Master Megas - Kanto Layout 05':base==='Dewgong'?'Mega Evolution Reference Collection':base==='Dodrio'?'Master Megas - Reconciled Designs':base==="Farfetch’d"?'Visual Pokedex - Batch 18 / Master Megas - Artist Notes':base==='Rapidash'?'Master Megas - Reconciled Designs': 'Kanto Layout '+(base==='Jolteon'?'07':'09')+', printed page '+page)}));
export const id=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
// Approved species-scoped move bans apply to the base and its corresponding Mega only.
const speciesMoveBanEntries=customMegas.filter(m=>m.removedMoves?.length);
export function removedMovesForSpecies(species){const key=species?.id||id(species?.name||species);return [...new Set(speciesMoveBanEntries.filter(m=>id(m.base)===key||id(m.name)===key).flatMap(m=>m.removedMoves))];}
// Regular Sawsbuck seasons are cosmetic; their Mega unlocks remain independent.
export const regularUnlockId=species=>{const key=id(species);return /^sawsbuck(?:summer|autumn|winter)$/.test(key)?'sawsbuck':key;};
// Only these item-dependent unevolved species are eligible in ordinary Arena teams.
export const unevolvedItems=Object.freeze({"pikachu":"Light Ball","clamperl":"Deep Sea Tooth","chansey":"Eviolite","porygon2":"Eviolite","dusclops":"Eviolite","clefairy":"Eviolite","murkrow":"Eviolite","gligar":"Eviolite","rhydon":"Eviolite","bisharp":"Eviolite","duraludon":"Eviolite","corsolagalar":"Eviolite","tangela":"Eviolite","ferroseed":"Eviolite","gurdurr":"Eviolite","golbat":"Eviolite","scyther":"Eviolite","piloswine":"Eviolite","ursaring":"Eviolite","dipplin":"Eviolite","dunsparce":"Eviolite","girafarig":"Eviolite","misdreavus":"Eviolite","qwilfishhisui":"Eviolite","stantler":"Eviolite","vigoroth":"Eviolite","electabuzz":"Eviolite","magmar":"Eviolite"});
export const eligibleEvolution=s=>!s?.evos?.length||Object.hasOwn(unevolvedItems,s.id);
export const inRelease=s=>s?.num>=3&&s.num<=97||s?.id==='jolteonmega';
export function isPrimalEquivalent(s){return ['kyogreprimal','groudonprimal'].includes(s?.id||id(s?.name||''));}
export const primalTarget=item=>({redorb:'Groudon-Primal',blueorb:'Kyogre-Primal'}[item?.id]||null);
export const isMegaEquivalentItem=item=>!!(item?.megaStone||primalTarget(item));
export const isMegaForm=s=>!!(s?.isMega||/(?:^|-)Mega(?:-[XYZ])?$/.test(s?.forme||''));
export const megaBase=s=>typeof s.battleOnly==='string'?s.battleOnly:Array.isArray(s.battleOnly)?s.battleOnly[0]:s.baseSpecies;
export const rayquazaMegaSet=set=>id(set.species)==='rayquaza'&&(set.moves||[]).some(m=>id(m)==='dragonascent');
export const occupiesMegaSlot=(dex,set)=>isMegaEquivalentItem(dex.items.get(set.item||''))||rayquazaMegaSet(set);
// Temporarily unavailable: Z-A Mega forms with no released ability in Champions M-D.
export const deferredOfficialMegas=new Set(['darkraimega','zygardemega','magearnamega','zeraoramega','magearnaoriginalmega']);
export function officialMegas(Dex,{includeDeferred=false}={}){return Dex.species.all().filter(s=>(includeDeferred||!deferredOfficialMegas.has(s.id))&&s.num>0&&(isMegaForm(s)||isPrimalEquivalent(s))&&s.id!=='magearnaoriginalmega'&&(!s.isNonstandard||['Past','Unobtainable','Future'].includes(s.isNonstandard)));}
// Persistent regional and other ordinary forms remain valid. Totem and other generational gimmick forms do not.
export const isTotemForm=species=>!!(species?.isTotem||/(?:^|-)totem(?:-|$)/i.test(species?.name||'')||/(?:^|-)totem(?:-|$)/i.test(species?.forme||'')||/totem$/i.test(species?.id||''));
export function isOtherGimmickForm(species){
 if(isPrimalEquivalent(species))return false;
 return !!(isTotemForm(species)||species.isPrimal||species.isGigantamax||/(?:-gmax|-gigantamax|-dynamax|-eternamax|-primal|-ultra|-terastal|-stellar|-tera)$/i.test(species.name||''));
}
// Canonical display/selection forms. Keep distinct stats, typings, abilities and
// item-dependent forms, but remove palettes, costumes and patterns. Tatsugiri's
// appearance determines Order Up's boost while commanding Dondozo.
const statsKey=s=>['hp','atk','def','spa','spd','spe'].map(k=>s.baseStats?.[k]).join('/');
const battleFormKey=s=>JSON.stringify([statsKey(s),[...(s.types||[])].sort(),[...new Set(Object.values(s.abilities||{}))].sort(),s.requiredItem||'',(s.requiredItems||[]).slice().sort(),s.requiredMove||'']);
export function canonicalForm(Dex,s){
 if(!s?.exists)return s;
 if(s.id==='magearnaoriginalmega')return Dex.species.get('Magearna-Mega');
 if(isMegaForm(s)||isPrimalEquivalent(s)||isOtherGimmickForm(s))return s;
 const base=Dex.species.get(s.baseSpecies||s.name);
 if(!base.exists||s.id===base.id)return s;
 if(['tatsugiri','meowstic'].includes(base.id))return s;
 if(s.isCosmeticForme||base.cosmeticFormes?.some(n=>id(n)===s.id))return base;
 // Event hats, costumes and wing patterns are not separate Arena species.
 // A stat-distinct partner/starter form is not a cosmetic duplicate.
 if(['pikachu','vivillon'].includes(base.id)&&statsKey(s)===statsKey(base))return base;
 if(base.id==='tatsugiri'||['Alola','Galar','Hisui','Paldea'].includes(s.forme))return s;
 if(battleFormKey(s)===battleFormKey(base))return base;
 const key=battleFormKey(s);
 const alternatives=(base.otherFormes||[]).map(n=>Dex.species.get(n)).filter(f=>f.exists&&!isMegaForm(f)&&!isPrimalEquivalent(f)&&!isOtherGimmickForm(f)&&!f.battleOnly&&(!f.isNonstandard||f.isNonstandard==='Past')&&!['Alola','Galar','Hisui','Paldea'].includes(f.forme)&&battleFormKey(f)===key);
 return alternatives[0]||s;
}
export const isRedundantForm=(Dex,s)=>canonicalForm(Dex,s)?.id!==s?.id;
// Select a family first, then a distinct eligible form. Multiple forms never
// give a family extra lottery tickets.
export const presetFamily=p=>p.family||id(p.base||p.label||p.set?.species);
// Player-facing encounter rarity. Use the selected form's actual BST,
// never its calculated level/EV stats. Exactly 600 remains ordinary.
export const bstAppearanceWeight=p=>Number(p?.bst)>=601?1:4;
// Collection rarity follows the underlying species classification, never
// inflated Mega BST, and does not affect temporary draft/encounter rarity.
export const legendaryUnlockWeight=p=>p?.legendary||p?.mythical?1:4;
export function pickWeighted(pool,rng=Math.random,weight=bstAppearanceWeight){
 if(!pool.length)return undefined;
 const weights=pool.map(p=>weight(p)),total=weights.reduce((a,b)=>a+b,0);
 let roll=Math.max(0,Math.min(1-Number.EPSILON,rng()))*total;
 for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<0)return pool[i];}
 return pool[pool.length-1];
}
export function pickSpeciesFirst(pool,rng=Math.random,weight=null){
 const groups=new Map();
 for(const p of pool){const key=presetFamily(p),list=groups.get(key)||[];list.push(p);groups.set(key,list);}
 const choices=[...groups.values()];if(!choices.length)return undefined;
 // Average form weight, not its sum, so alternate forms cannot multiply
 // a family's encounter tickets. Conditional selection uses form weights.
 if(weight){const family=pickWeighted(choices,rng,forms=>forms.reduce((sum,p)=>sum+weight(p),0)/forms.length);return pickWeighted(family,rng,weight);}
 const pick=xs=>xs[Math.max(0,Math.min(xs.length-1,Math.floor(rng()*xs.length)))];
 return pick(pick(choices));
}
export function isOtherGimmickItem(item){
 if(isMegaEquivalentItem(item))return false;
 return !!(item.zMove||item.zMoveType||item.zMoveFrom||item.zMoveUser||item.onPrimal||item.primalOrb||['redorb','blueorb','ultranecroziumz'].includes(item.id)||/ Z$/.test(item.name||''));
}
export function isOtherGimmickMove(move){
 return !!(move.isZ||move.isMax||/^(?:G-Max |Max )/.test(move.name||''));
}
// Champions Regulation M-D (2026-12-02): official data newer than the pinned simulator.
export const officialAbilityUpdates={heatranmega:'Water Compaction',tatsugiricurlymega:'Special Order',tatsugiridroopymega:'Special Order',tatsugiristretchymega:'Special Order'};
export function releasedMegas(Dex,dex){
 const custom=customMegas.map(m=>({...m,num:dex.species.get(m.name).num,official:false}));
 const official=officialMegas(Dex).map(s=>dex.species.get(s.id)).map(s=>({num:s.num,base:megaBase(s),name:s.name,stone:s.requiredItem||s.requiredItems?.[0]||s.requiredMove,types:s.types,ability:s.abilities[0],stats:s.baseStats,addedMoves:[],removedMoves:[],source:'Official Mega Evolution',official:true}));
 return [...custom,...official].sort((a,b)=>a.num-b.num||a.name.localeCompare(b.name));
}
export function allowedMega(Dex,s){return customMegas.some(m=>id(m.name)===s.id)||officialMegas(Dex).some(m=>m.id===s.id);}
// A single unlock, with the selected elemental attunement encoded in a normal Showdown held-item field.
export const arceusTypes=Object.freeze(["Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison","Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel","Fairy"]);
export const arceusStoneFor=type=>type==='Normal'?'Arceusite':'Arceusite '+type;
export const arceusAttunement=item=>arceusTypes.find(type=>id(arceusStoneFor(type))===id(typeof item==='string'?item:item?.name||''))||null;
export const arceusMegaSet=set=>id(set?.species||'')==='arceus'&&!!arceusAttunement(set.item);
export function makeMod(Dex){
 const Pokedex={},Items={},Learnsets={};
 const Abilities={...makeCustomAbilities(Dex),...makeLateAbilities(Dex)},Moves={...makeCustomMoves(Dex),...makeLateMoves(Dex)};
 for(const [key,ability] of Object.entries(officialAbilityUpdates)){
  if(!Dex.species.get(key).exists)throw Error('Missing official Mega: '+key);
  Pokedex[key]={inherit:true,abilities:{0:ability}};
 }
 const stoneUsesMap=typeof Dex.items.get('Charizardite X').megaStone==='object';
 for(const [index,m] of customMegas.entries()){
  const seasonal=m.base.startsWith('Sawsbuck-');
  const base=Dex.species.get(seasonal?'Sawsbuck':m.base),key=id(m.name);
  if(!base.exists||m.stats.hp!==base.baseStats.hp||Object.values(m.stats).reduce((a,b)=>a+b,0)!==Object.values(base.baseStats).reduce((a,b)=>a+b,0)+100)throw Error('Roster stat validation failed: '+m.name);
  if(!Dex.abilities.get(m.ability).exists&&!Abilities[id(m.ability)])throw Error('Missing ability: '+m.ability);
  Pokedex[id(m.base)]={inherit:true,otherFormes:[...new Set([...(base.otherFormes||[]),m.name])],formeOrder:[...new Set([m.base,...(base.formeOrder||[]),m.name])]};
  Pokedex[key]={num:base.num,name:m.name,baseSpecies:m.base,forme:'Mega',types:m.types,baseStats:m.stats,abilities:{0:m.ability},heightm:m.heightm??base.heightm,weightkg:m.weightkg??base.weightkg,color:base.color,eggGroups:base.eggGroups,requiredItem:m.stone,battleOnly:m.base,changesFrom:m.base};
  Items[id(m.stone)]={name:m.stone,num:-1001-index,gen:9,megaStone:stoneUsesMap?{[m.base]:m.name}:m.name,megaEvolves:m.base,desc:'Allows '+m.base+' to Mega Evolve.',onTakeItem(item,pokemon,source){if(item.megaEvolves===pokemon.baseSpecies.baseSpecies||source&&item.megaEvolves===source.baseSpecies.baseSpecies)return false;return true;}};
  if(m.stone==='Arceusite'){
   for(const [i,type] of arceusTypes.entries()){
    const name=arceusStoneFor(type);
    Items[id(name)]={...Items.arceusite,name,num:-4001-i,onPlate:type,desc:'Allows Arceus to Mega Evolve with '+type+' attunement; Judgment becomes '+type+'. Does not grant a Plate damage boost.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===493))return false;return true;}};
   }
  }
  if(m.stone==='Cherrimite'&&stoneUsesMap)Items.cherrimite.megaStone={Cherrim:m.name,'Cherrim-Sunshine':m.name};
  if(m.stone==='Sawsbuckite'){
   Pokedex[key].gen=9;
   if(seasonal){
    const season=m.base.split('-')[1];
    Pokedex[id(m.base)]={...Dex.data.Pokedex.sawsbuck,name:m.base,baseSpecies:'Sawsbuck',forme:season,baseForme:undefined,isCosmeticForme:false,cosmeticFormes:undefined,otherFormes:[m.name],formeOrder:[m.base,m.name]};
   }else{
    Pokedex.sawsbuck={inherit:true,cosmeticFormes:[],otherFormes:['Sawsbuck-Summer','Sawsbuck-Autumn','Sawsbuck-Winter',m.name],formeOrder:['Sawsbuck','Sawsbuck-Summer','Sawsbuck-Autumn','Sawsbuck-Winter',m.name]};
   }
   if(!stoneUsesMap)throw Error('Sawsbuckite requires a multi-form Mega Stone map.');
   Items.sawsbuckite={...Items.sawsbuckite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Sawsbuckite').map(x=>[x.base,x.name])),megaEvolves:'Sawsbuck',desc:'Allows all four Sawsbuck seasons to Mega Evolve without changing season.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===586))return false;return true;}};
  }
  if(m.stone==='Darmanitanite'){
   Pokedex[key].gen=9;
   if(['Darmanitan-Zen','Darmanitan-Galar-Zen'].includes(m.base)){
    const standard=m.base==='Darmanitan-Zen'?'Darmanitan':'Darmanitan-Galar';
    // A battle-only alternate Mega state, not an independent starting form.
    Pokedex[key].baseSpecies=standard;
    Pokedex[key].battleOnly=standard+'-Mega';
    Pokedex[key].changesFrom=standard+'-Mega';
    Pokedex[key].requiredItem='Darmanitanite';
    delete Pokedex[id(m.base)];
   }
   if(!stoneUsesMap)throw Error('Darmanitanite requires a Mega Stone map.');
   Items.darmanitanite={...Items.darmanitanite,megaStone:{Darmanitan:'Darmanitan-Mega','Darmanitan-Galar':'Darmanitan-Galar-Mega'},megaEvolves:'Darmanitan',desc:'Allows Unovan and Galarian Darmanitan to Mega Evolve and retain Mega Evolution in Zen Mode.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===555))return false;return true;}};
  }
  if(m.stone==='Aegislashite'){
   Pokedex[key].gen=9;
   if(m.base==='Aegislash-Blade'){Pokedex[key].baseSpecies='Aegislash';Pokedex[key].battleOnly='Aegislash-Mega';Pokedex[key].changesFrom='Aegislash-Mega';delete Pokedex.aegislashblade;}
   if(!stoneUsesMap)throw Error('Aegislashite requires a Mega Stone map.');
   Items.aegislashite={...Items.aegislashite,megaStone:{Aegislash:'Aegislash-Mega','Aegislash-Blade':'Aegislash-Mega'},megaEvolves:'Aegislash',desc:'Allows Aegislash to Mega Evolve and retain Stance Change.',onTakeItem(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===681);}};
  }
  if(m.stone==='Meloettite'){
   Pokedex[key].gen=9;
   if(m.base==='Meloetta-Pirouette'){
    Pokedex[key].baseSpecies='Meloetta';Pokedex[key].battleOnly='Meloetta-Mega';Pokedex[key].changesFrom='Meloetta-Mega';delete Pokedex.meloettapirouette;
   }
   if(!stoneUsesMap)throw Error('Meloettite requires a Mega Stone map.');
   Items.meloettite={...Items.meloettite,megaStone:{Meloetta:'Meloetta-Mega','Meloetta-Pirouette':'Meloetta-Pirouette-Mega'},megaEvolves:'Meloetta',desc:'Allows Meloetta to Mega Evolve and retain its Relic Song transformation.',onTakeItem(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===648);}};
  }
  if(m.stone==='Basculinite'){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('Basculinite requires a multi-form Mega Stone map.');
   Items.basculinite={...Items.basculinite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Basculinite').map(x=>[x.base,x.name])),megaEvolves:'Basculin',desc:'Allows red- and blue-striped Basculin to Mega Evolve while retaining their stripe.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===550))return false;return true;}};
  }
  if(m.stone==='Wormadamite'){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('Wormadamite requires a multi-form Mega Stone map.');
   Items.wormadamite={...Items.wormadamite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Wormadamite').map(x=>[x.base,x.name])),megaEvolves:'Wormadam',desc:'Allows all Wormadam cloaks to Mega Evolve without changing cloak.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===413))return false;return true;}};
  }
  if((m.base.startsWith('Tauros-Paldea-')||m.base.endsWith('-Hisui')||m.base.endsWith('-Alola')||(m.base.endsWith('-Galar')&&m.stone!=='Darmanitanite'))||['Dialgite','Palkite','Giratinite','Tornadusite','Thundurusite','Landorusite','Kyuremite','Gourgeistite','Hoopaite','Oricorite','Lycanrocite','Necrozmite'].includes(m.stone)){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('Creation trio stones require a multi-form Mega Stone map.');
   const family=base.baseSpecies||m.base;
   Items[id(m.stone)]={...Items[id(m.stone)],megaStone:Object.fromEntries(customMegas.filter(x=>x.stone===m.stone).map(x=>[x.base,x.name])),megaEvolves:family,desc:'Allows '+family+' to Mega Evolve while retaining its starting forme.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===base.num))return false;return true;}};
  }
  if(m.stone==='Indeedeite'){
   Pokedex[key].gen=9;
   Pokedex[key].gender=m.base==='Indeedee-F'?'F':'M';
   if(!stoneUsesMap)throw Error('Indeedeite requires a multi-form Mega Stone map.');
   Items.indeedeite={...Items.indeedeite,megaStone:{Indeedee:'Indeedee-Mega','Indeedee-F':'Indeedee-F-Mega'},megaEvolves:'Indeedee',desc:'Allows both Indeedee forms to Mega Evolve while retaining their sex.',onTakeItem(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===876);}};
  }
  if(m.stone==='Shayminite'){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('Shayminite requires a multi-form Mega Stone map.');
   Items.shayminite={...Items.shayminite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Shayminite').map(x=>[x.base,x.name])),megaEvolves:'Shaymin',desc:'Allows Shaymin in Land or Sky Forme to Mega Evolve while retaining its forme.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===492))return false;return true;}};
  }
  if(m.stone==='Rotomite'){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('Rotomite requires a multi-form Mega Stone map.');
   Items.rotomite={...Items.rotomite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Rotomite').map(x=>[x.base,x.name])),megaEvolves:'Rotom',desc:'Allows all Rotom forms to Mega Evolve without changing appliances.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===479))return false;return true;}};
  }
  if(m.stone==='Deoxysite'){
   Pokedex[key].gen=9;
   if(!stoneUsesMap)throw Error('DNA Shift requires a multi-form Mega Stone map.');
   Items.deoxysite={...Items.deoxysite,megaStone:Object.fromEntries(customMegas.filter(x=>x.stone==='Deoxysite').map(x=>[x.base,x.name])),megaEvolves:'Deoxys',desc:'Allows all Deoxys Formes to Mega Evolve without changing Forme.',onTakeItem(item,pokemon,source){if([pokemon,source].some(p=>p&&p.species?.num===386))return false;return true;}};
  }
  if(m.base==='Raichu-Alola')Items[id(m.stone)].onTakeItem=function(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===26);};
  if(m.addedMoves.length){const raw=Dex.data?.Learnsets?.[id(m.base)];if(raw?.learnset)Learnsets[id(m.base)]={...raw,learnset:{...raw.learnset,...Object.fromEntries(m.addedMoves.map(move=>[id(move),['9M']]))}};}
 }
 for(const name of ['machop','machoke','machamp']){const raw=Dex.data?.Learnsets?.[name];if(raw?.learnset){const learnset={...raw.learnset};delete learnset.poweruppunch;Learnsets[name]={...raw,learnset};}}
 for(const m of speciesMoveBanEntries){const key=id(m.base),raw=Learnsets[key]||Dex.data?.Learnsets?.[key];if(raw?.learnset){const learnset={...raw.learnset};for(const move of m.removedMoves)delete learnset[id(move)];Learnsets[key]={...raw,learnset};}}
 finishLateForms(Dex,Pokedex,Items,customMegas,id,remainingMegaEntries);
 const shinyEntry={
 onModifySpecies(species,target){if(species?.id==='silvallymega'&&target)return {...species,types:[silvallyMemory(target.getItem())]};},
 onBegin(){this.megaArenaLoneSetup?.(this);this.megaArenaPikeSetup?.(this);this.megaArenaArcadeSetup?.(this);this.megaArenaPyramidSetup?.(this);this.megaArenaCastleSetup?.(this);this.megaArenaChallengeSetup?.(this);this.megaArenaJudgingSetup?.(this);},
 onBeforeTurn(){this.megaArenaJudge?.beforeTurn();this.megaArenaBossTurn?.();},
 onBeforeMovePriority:100,onBeforeMove(pokemon,target,move){this.megaArenaJudge?.attack(pokemon,move);this.megaArenaLegendary?.beforeMove(pokemon,target,move);},
 onDamagingHit(damage,target,source,move){this.megaArenaJudge?.hit(damage,target,source,move);this.megaArenaLegendary?.hit(damage,target,source,move);},
 onResidualOrder:100,onResidual(){this.megaArenaJudge?.residual();this.megaArenaLegendary?.residual();lunarResidual(this);},
 onTrapPokemon(pokemon){if(this.megaArenaJudge)pokemon.trapped=true;},
 onDisableMove(pokemon){if(this.megaArenaJudge)for(const slot of pokemon.moveSlots)if(arenaRestrictedMove(this.dex.moves.get(slot.id)))pokemon.disableMove(slot.id);this.megaArenaLegendary?.disable(pokemon);},
 onFaint(pokemon,source,effect){this.megaArenaChallengeFaint?.(pokemon);this.megaArenaRoyalFaint?.(pokemon,source,effect);this.megaArenaLegendary?.faint(pokemon,source,effect);},
 onTryMove(pokemon,target,move){if(this.megaArenaVacantSlot&&pokemon.side.id==='p1'&&move.id==='revivalblessing'||this.megaArenaJudge&&arenaRestrictedMove(move))return false;return this.megaArenaLegendary?.tryMove(pokemon,target,move);},
 onSwitchInPriority:100,onSwitchIn(pokemon){this.megaArenaBossSwitch?.(pokemon);this.megaArenaShinyEntry?.(pokemon);},
 onModifyMove(move,source,target){this.megaArenaLegendary?.modifyMove(move,source,target);},
 onBasePower(power,source,target,move){if(this.megaArenaLegendary)return this.megaArenaLegendary.basePower(power,source,target,move);if(this.megaArenaLunarField&&move.type==='Ghost')return this.chainModify(1.3);},
 onModifyDamage(damage,source,target,move){return this.megaArenaLegendary?.modifyDamage(damage,source,target,move);},
 onAfterMove(pokemon,target,move){this.megaArenaLegendary?.afterMove(pokemon,target,move);},
 onBoost(changes,target){this.megaArenaLegendary?.onBoost(changes,target);},
 onTryHeal(amount,target){return this.megaArenaLegendary?.onTryHeal(amount,target);},
 onSetStatus(status,target){return this.megaArenaLegendary?.onSetStatus(status,target);},
 onCriticalHit(target){return this.megaArenaLegendary?.critical(target);},
 onEffectiveness(mod,target,type,move){return this.megaArenaLegendary?.effectiveness(mod,target,type,move);}
 };
 return {Scripts:{inherit:'gen9',init(){
  // Recent Showdown builds resolve aliases through a shared base-Dex map,
  // not the mod's Aliases data table. Suppress only real seasonal species IDs
  // in this custom Dex; leave the global Dex and unrelated aliases untouched.
  const seasonalIds=new Set(['sawsbucksummer','sawsbuckautumn','sawsbuckwinter']);
  if(typeof this.getAlias==='function'){
   const inheritedAlias=this.getAlias;
   this.getAlias=function(key){return seasonalIds.has(key)?undefined:inheritedAlias.call(this,key);};
  }
  if(this.data.Aliases)for(const key of seasonalIds)delete this.data.Aliases[key];
  for(const key of seasonalIds)this.species.speciesCache?.delete(key);
  this.species.allCache=null;
 }},Aliases:{sawsbucksummer:null,sawsbuckautumn:null,sawsbuckwinter:null},Pokedex,Items,Abilities,Moves,Learnsets,Conditions:{...makeLateConditions(Dex),patronageheal:{name:'Patronage Heal',effectType:'Condition',onSwitchInPriority:-100,onSwitchIn(target){const source=this.effectState.source;target.side.removeSlotCondition(target,'patronageheal');if(target.hp&&source?.hp&&source!==target){this.add('-activate',source,'ability: Patronage');this.heal(target.baseMaxhp/4,target,source,this.dex.abilities.get('patronage'));}}}},Formats:[{...shinyEntry,name:'[Gen 9] Mega Arena',mod:'megaarena',gameType:'singles',ruleset:['NatDex Mod','Terastal Clause','Dynamax Clause','Team Preview','Cancel Mod','Max Team Size = 6','Max Level = 100'],debug:true},{...shinyEntry,name:'[Gen 9] Mega Arena Doubles',mod:'megaarena',gameType:'doubles',ruleset:['NatDex Mod','Terastal Clause','Dynamax Clause','Team Preview','Cancel Mod','Min Team Size = 2','Max Team Size = 6','Max Level = 100'],debug:true},{...shinyEntry,name:'[Gen 9] Mega Arena Multi',mod:'megaarena',gameType:'multi',ruleset:['NatDex Mod','Terastal Clause','Dynamax Clause','Team Preview','Cancel Mod','Min Team Size = 3','Max Team Size = 3','Max Level = 100'],debug:true},{...shinyEntry,name:'[Gen 9] Mega Arena Battle Royal',mod:'megaarena',gameType:'freeforall',ruleset:['NatDex Mod','Terastal Clause','Dynamax Clause','Team Preview','Cancel Mod','Min Team Size = 3','Max Team Size = 3','Max Level = 100'],debug:true}]};
}
export function checkReleaseSet(Dex,dex,set){
 const species=dex.species.get(set.species),item=dex.items.get(set.item||'');
 if(isTotemForm(species))throw Error('Totem Pokémon are not allowed. Use the ordinary or regional base form instead.');
 if(isOtherGimmickForm(species)||set.gigantamax)throw Error('Only Mega Evolution and Primal Reversion are enabled; this battle gimmick form is not allowed.');
 if(isOtherGimmickItem(item))throw Error(item.name+' is not allowed in Mega-only battles.');
 if((set.moves||[]).some(m=>isOtherGimmickMove(dex.moves.get(m))))throw Error('Z-Moves and Max Moves are not allowed in Mega-only battles.');
 if(isMegaForm(species)||isPrimalEquivalent(species))throw Error('Start with the base Pokémon and equip its Mega Stone or Primal Orb.');
 const targets=primalTarget(item)?[primalTarget(item)]:typeof item.megaStone==='string'?[item.megaStone]:Object.values(item.megaStone||{});
 if(targets.some(n=>deferredOfficialMegas.has(id(n))))throw Error(item.name+' is temporarily unavailable until its official Mega ability is released. The base Pokémon remains playable.');
 if(targets.length&&!targets.some(n=>allowedMega(Dex,dex.species.get(n))))throw Error(item.name+' is outside the current Mega playtest roster.');
 if(primalTarget(item)&&id(dex.species.get(primalTarget(item)).baseSpecies)!==species.id)throw Error(item.name+' must be held by its corresponding Pokémon.');
 if(species.evos?.length){const required=unevolvedItems[species.id];if(!required)throw Error(species.name+' is not an eligible unevolved Pokémon.');if(item.id!==id(required))throw Error(species.name+' must hold '+required+' to be eligible.');}
 if(['machop','machoke','machamp'].includes(species.id)&&set.moves.some(m=>id(m)==='poweruppunch'))throw Error('Power-Up Punch was removed from the Machop line.');
 for(const move of removedMovesForSpecies(species))if((set.moves||[]).some(m=>id(m)===id(move)))throw Error(move+' was removed from '+species.name+'.');
}
