// Official species use Randbats role-based builds first. Custom Mega builds remain curated.
// Uncovered forms are clearly labeled Arena adaptations or fallback builds.
import {customMegas,officialMegas,id,isMegaForm,megaBase,rayquazaMegaSet,isPrimalEquivalent,isMegaEquivalentItem,isOtherGimmickForm,isOtherGimmickItem,isOtherGimmickMove,isRedundantForm,pickSpeciesFirst,bstAppearanceWeight,eligibleEvolution,unevolvedItems,removedMovesForSpecies} from './roster.js';
import {randbatsBuild,coherentMoves} from './randbats.js';
import {lateBattleStates} from './late-mega-mechanics.js';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
const pendingBalance=new Set(remainingMegaEntries.map(([base])=>base).filter(base=>!['Wishiwashi','Araquanid','Mudsdale','Lurantis','Shiinotic','Emolga','Toxapex','Passimian','Bewear','Comfey','Salazzle','Tsareena','Oranguru','Palossand','Pyukumuku','Silvally','Minior','Minior-Meteor','Komala','Turtonator','Mimikyu','Togedemaru','Bruxish','Dhelmise','Kommo-o','Tapu Bulu','Tapu Fini','Tapu Koko','Tapu Lele','Solgaleo','Lunala','Nihilego','Xurkitree','Buzzwole','Pheromosa','Celesteela','Kartana','Guzzlord','Necrozma','Marshadow','Naganadel','Necrozma-Dusk-Mane','Necrozma-Dawn-Wings','Stakataka','Blacephalon','Melmetal','Rillaboom','Cinderace','Inteleon','Corviknight','Orbeetle','Greedent','Eldegoss','Drednaw','Dubwool','Coalossal','Thievul','Boltund','Appletun','Barraskewda','Toxtricity','Cramorant','Flapple','Sandaconda','Centiskorch','Hatterene','Grimmsnarl','Grapploct','Alcremie','Polteageist','Eiscue','Eiscue-Noice','Indeedee','Morpeko','Pincurchin','Frosmoth','Stonjourner','Indeedee-F','Sirfetch’d','Mr. Rime','Runerigus','Obstagoon','Perrserker','Cursola','Dracozolt','Dracovish','Arctovish','Dragapult','Arctozolt','Copperajah','Zacian','Urshifu','Urshifu-Rapid-Strike','Zarude','Zamazenta','Eternatus','Regieleki','Regidrago','Glastrier','Spectrier','Calyrex','Wyrdeer','Ursaluna','Basculegion','Basculegion-F','Kleavor','Sneasler','Overqwil','Enamorus-Therian','Ursaluna-Bloodmoon','Enamorus','Skeledirge','Quaquaval','Oinkologne-F','Meowscarada','Oinkologne','Maushold','Dachsbun','Lokix','Pawmot','Spidops','Squawkabilly','Ceruledge','Arboliva','Garganacl','Armarouge','Mabosstiff','Bellibolt','Kilowattrel','Brambleghast','Grafaiai','Toedscruel','Klawf','Rabsca','Tinkaton','Espathra','Bombirdier','Palafin','Palafin-Hero','Revavroom','Wugtrio','Cyclizar','Orthworm','Houndstone','Flamigo','Cetitan','Veluza','Annihilape','Clodsire','Dondozo','Farigiraf','Dudunsparce','Kingambit','Great Tusk','Brute Bonnet','Flutter Mane','Scream Tail','Iron Treads','Slither Wing','Sandy Shocks','Iron Bundle','Iron Hands','Iron Jugulis','Iron Moth','Iron Thorns','Gholdengo','Wo-Chien','Ting-Lu','Chi-Yu','Roaring Moon','Chien-Pao','Iron Valiant','Koraidon','Walking Wake','Iron Leaves','Sinistcha','Miraidon','Okidogi','Fezandipiti','Ogerpon','Archaludon','Munkidori','Hydrapple','Gouging Fire','Iron Boulder','Iron Crown','Raging Bolt','Wishiwashi-School','Terapagos','Terapagos-Terastal','Pecharunt'].includes(base)));
import {refinePreset,johtoBatchPresets} from './preset-review.js';
import {marowakRoomTeam} from './marowak-room.js';
import {reviewedSingles,reviewedDoubles} from './league-reviewed-presets.js';
import {protectedDoubles} from './doubles-role-score.js';
import {reviewDoublesFallback,finalizeDoublesReview} from './doubles-review.js';
const rows=[["Venusaur","Chlorophyll","Life Orb","Timid","special","Giga Drain|Sludge Bomb|Earth Power|Growth"],["Venusaur-Mega","Chlorophyll","","Bold","physicalwall","Giga Drain|Sludge Bomb|Synthesis|Leech Seed"],["Charizard","Solar Power","Heavy-Duty Boots","Timid","special","Fire Blast|Hurricane|Focus Blast|Roost"],["Charizard-Mega-X","Blaze","","Jolly","physical","Dragon Dance|Flare Blitz|Dragon Claw|Earthquake"],["Charizard-Mega-Y","Blaze","","Timid","special","Fire Blast|Solar Beam|Focus Blast|Roost"],["Blastoise","Torrent","White Herb","Modest","special","Shell Smash|Hydro Pump|Ice Beam|Dark Pulse"],["Blastoise-Mega","Torrent","","Modest","special","Shell Smash|Water Pulse|Dark Pulse|Aura Sphere"],["Butterfree","Compound Eyes","Focus Sash","Timid","special","Sleep Powder|Quiver Dance|Hurricane|Bug Buzz"],["Butterfree-Mega","Compound Eyes","","Timid","special","Quiver Dance|Bug Buzz|Psychic|Sleep Powder"],["Beedrill","Swarm","Choice Band","Jolly","physical","U-turn|Poison Jab|Drill Run|Knock Off"],["Beedrill-Mega","Swarm","","Jolly","physical","U-turn|Poison Jab|Drill Run|Knock Off"],["Pidgeot","Tangled Feet","Heavy-Duty Boots","Jolly","physical","Brave Bird|U-turn|Quick Attack|Roost"],["Pidgeot-Mega","Tangled Feet","","Timid","special","Hurricane|Heat Wave|U-turn|Roost"],["Raticate","Guts","Flame Orb","Jolly","physical","Facade|Sucker Punch|Crunch|Protect"],["Raticate-Mega","Guts","","Jolly","physical","Crunch|Psychic Fangs|Fire Fang|Ice Fang"],["Fearow","Sniper","Choice Band","Jolly","physical","Brave Bird|Drill Run|U-turn|Double-Edge"],["Fearow-Mega","Sniper","","Jolly","physical","Drill Peck|Drill Run|U-turn|Quick Attack"],["Arbok","Intimidate","Black Sludge","Jolly","physical","Coil|Gunk Shot|Earthquake|Sucker Punch"],["Arbok-Mega","Intimidate","","Jolly","physical","Gunk Shot|Crunch|Earthquake|Glare"],["Raichu","Lightning Rod","Life Orb","Timid","special","Nasty Plot|Thunderbolt|Focus Blast|Grass Knot"],["Raichu-Mega-X","Lightning Rod","","Jolly","physical","Volt Tackle|Knock Off|Brick Break|Fake Out"],["Raichu-Mega-Y","Lightning Rod","","Timid","special","Thunder|Focus Blast|Nasty Plot|Grass Knot"],["Sandslash","Sand Rush","Life Orb","Jolly","physical","Swords Dance|Earthquake|Stone Edge|Knock Off"],["Sandslash-Mega","Sand Rush","","Impish","physicalwall","Earthquake|Body Press|Rapid Spin|Stealth Rock"],["Nidoqueen","Sheer Force","Life Orb","Modest","bulkySpecial","Earth Power|Sludge Wave|Ice Beam|Stealth Rock"],["Nidoqueen-Mega","Sheer Force","","Bold","physicalwall","Earth Power|Sludge Wave|Stealth Rock|Toxic Spikes"],["Nidoking","Sheer Force","Life Orb","Timid","special","Earth Power|Sludge Wave|Ice Beam|Flamethrower"],["Nidoking-Mega","Sheer Force","","Timid","special","Earth Power|Sludge Wave|Ice Beam|Flamethrower"],["Clefable","Magic Guard","Leftovers","Bold","physicalwall","Moonblast|Soft-Boiled|Calm Mind|Flamethrower"],["Clefable-Mega","Magic Guard","","Bold","physicalwall","Moonblast|Moonlight|Calm Mind|Flamethrower"],["Ninetales","Drought","Heat Rock","Timid","special","Flamethrower|Solar Beam|Will-O-Wisp|Encore"],["Ninetales-Mega","Drought","","Timid","special","Flamethrower|Hex|Will-O-Wisp|Moonlight"],["Wigglytuff","Competitive","Leftovers","Modest","bulkySpecial","Hyper Voice|Dazzling Gleam|Flamethrower|Stealth Rock"],["Wigglytuff-Mega","Competitive","","Bold","physicalwall","Hyper Voice|Dazzling Gleam|Recover|Flamethrower"],["Vileplume","Effect Spore","Black Sludge","Bold","physicalwall","Giga Drain|Sludge Bomb|Strength Sap|Sleep Powder"],["Vileplume-Mega","Effect Spore","","Modest","bulkySpecial","Giga Drain|Sludge Bomb|Strength Sap|Growth"],["Parasect","Dry Skin","Leftovers","Careful","specialwall","Spore|Leech Seed|Knock Off|X-Scissor"],["Parasect-Mega","Dry Skin","","Brave","bulkyPhysical","Spore|Poltergeist|Leech Life|Strength Sap"],["Venomoth","Tinted Lens","Focus Sash","Timid","special","Quiver Dance|Sleep Powder|Bug Buzz|Sludge Bomb"],["Venomoth-Mega","Tinted Lens","","Timid","special","Quiver Dance|Sleep Powder|Bug Buzz|Sludge Bomb"],["Dugtrio","Arena Trap","Focus Sash","Jolly","physical","Earthquake|Stone Edge|Reversal|Stealth Rock"],["Dugtrio-Mega","Arena Trap","","Jolly","physical","Earthquake|Stone Edge|Sucker Punch|Memento"],["Persian","Technician","Life Orb","Jolly","physical","Fake Out|Double-Edge|Knock Off|U-turn"],["Persian-Mega","Technician","","Jolly","physical","Double-Edge|Knock Off|U-turn|Fake Out"],["Golduck","Swift Swim","Life Orb","Modest","special","Hydro Pump|Ice Beam|Focus Blast|Psychic"],["Golduck-Mega","Cloud Nine","","Timid","special","Surf|Psychic|Ice Beam|Calm Mind"],["Arcanine","Intimidate","Heavy-Duty Boots","Impish","physicalwall","Flare Blitz|Extreme Speed|Will-O-Wisp|Morning Sun"],["Arcanine-Mega","Intimidate","","Jolly","physical","Flare Blitz|Extreme Speed|Crunch|Morning Sun"],["Poliwrath","Swift Swim","Life Orb","Adamant","physical","Liquidation|Close Combat|Ice Punch|Bulk Up"],["Poliwrath-Mega","Water Absorb","","Careful","specialwall","Drain Punch|Liquidation|Bulk Up|Rest"],["Alakazam","Magic Guard","Focus Sash","Timid","special","Psychic|Focus Blast|Shadow Ball|Nasty Plot"],["Alakazam-Mega","Magic Guard","","Timid","special","Psychic|Focus Blast|Shadow Ball|Nasty Plot"],["Machamp","Guts","Flame Orb","Adamant","bulkyPhysical","Close Combat|Facade|Knock Off|Bullet Punch"],["Machamp-Mega","Guts","","Adamant","bulkyPhysical","Drain Punch|Knock Off|Ice Punch|Bullet Punch"],["Victreebel","Chlorophyll","Life Orb","Modest","special","Growth|Giga Drain|Sludge Bomb|Weather Ball"],["Victreebel-Mega","Chlorophyll","","Modest","bulkySpecial","Giga Drain|Sludge Bomb|Sleep Powder|Knock Off"],["Tentacruel","Liquid Ooze","Black Sludge","Timid","fastSupport","Scald|Rapid Spin|Knock Off|Toxic Spikes"],["Tentacruel-Mega","Liquid Ooze","","Timid","fastSupport","Scald|Sludge Bomb|Rapid Spin|Toxic"],["Golem","Sturdy","Custap Berry","Adamant","bulkyPhysical","Earthquake|Stone Edge|Stealth Rock|Explosion"],["Golem-Mega","Sturdy","","Adamant","bulkyPhysical","Stone Edge|Earthquake|Heavy Slam|Stealth Rock"],["Jolteon","Volt Absorb","Choice Specs","Timid","special","Thunderbolt|Volt Switch|Shadow Ball|Hidden Power Ice"],["Jolteon-Mega","Volt Absorb","","Timid","special","Thunderbolt|Volt Switch|Shadow Ball|Substitute"],["Ditto","Imposter","Choice Scarf","Relaxed","physicalwall","Transform"],["Unown","Levitate","Choice Specs","Modest","special","Hidden Power Psychic"],["Smeargle","Own Tempo","Focus Sash","Jolly","fastSupport","Spore|Sticky Web|Stealth Rock|Memento"],["Slaking","Truant","Choice Band","Adamant","physical","Double-Edge|Earthquake|Knock Off|Sucker Punch"],["Regigigas","Slow Start","Leftovers","Careful","specialwall","Body Slam|Knock Off|Protect|Thunder Wave"],["Shedinja","Wonder Guard","Heavy-Duty Boots","Adamant","physical","Shadow Sneak|Poltergeist|Will-O-Wisp|Protect"],["Wobbuffet","Shadow Tag","Leftovers","Bold","physicalwall","Counter|Mirror Coat|Encore|Destiny Bond"],["Toxapex","Regenerator","Black Sludge","Bold","physicalwall","Recover|Scald|Haze|Toxic Spikes"],["Landorus-Therian","Intimidate","Rocky Helmet","Impish","physicalwall","Earthquake|U-turn|Stealth Rock|Knock Off"],["Garchomp","Rough Skin","Rocky Helmet","Jolly","physical","Earthquake|Scale Shot|Swords Dance|Fire Fang"],["Dragonite","Multiscale","Heavy-Duty Boots","Adamant","physical","Dragon Dance|Extreme Speed|Earthquake|Ice Spinner"],["Kingambit","Supreme Overlord","Black Glasses","Adamant","bulkyPhysical","Swords Dance|Kowtow Cleave|Sucker Punch|Iron Head"],["Gholdengo","Good as Gold","Choice Scarf","Timid","special","Make It Rain|Shadow Ball|Focus Blast|Trick"],["Great Tusk","Protosynthesis","Heavy-Duty Boots","Jolly","physical","Headlong Rush|Close Combat|Rapid Spin|Ice Spinner"],["Corviknight","Pressure","Leftovers","Impish","physicalwall","Roost|U-turn|Defog|Body Press"],["Rotom-Wash","Levitate","Leftovers","Bold","physicalwall","Hydro Pump|Volt Switch|Will-O-Wisp|Pain Split"]];
rows.push(...[["Steelix","Sturdy","Leftovers","Impish","physicalwall","Earthquake|Heavy Slam|Stealth Rock|Roar"],["Kabutops","Swift Swim","Life Orb","Adamant","physical","Liquidation|Stone Edge|Aqua Jet|Swords Dance"],["Omastar","Weak Armor","White Herb","Modest","special","Shell Smash|Surf|Ice Beam|Earth Power"],["Aerodactyl","Unnerve","Focus Sash","Jolly","physical","Stone Edge|Earthquake|Stealth Rock|Taunt"],["Rampardos","Sheer Force","Life Orb","Jolly","physical","Rock Slide|Earthquake|Fire Punch|Ice Punch"],["Quagsire","Unaware","Leftovers","Impish","physicalwall","Earthquake|Scald|Recover|Toxic"],["Lapras","Water Absorb","Heavy-Duty Boots","Modest","bulkySpecial","Freeze-Dry|Surf|Thunderbolt|Ice Beam"],["Lanturn","Volt Absorb","Leftovers","Calm","specialwall","Scald|Volt Switch|Ice Beam|Heal Bell"],["Floatzel","Swift Swim","Choice Band","Jolly","physical","Wave Crash|Aqua Jet|Ice Spinner|Flip Turn"],["Milotic","Marvel Scale","Leftovers","Bold","physicalwall","Scald|Recover|Haze|Ice Beam"],["Starmie","Natural Cure","Heavy-Duty Boots","Timid","special","Hydro Pump|Psyshock|Ice Beam|Rapid Spin"],["Electrode","Aftermath","Focus Sash","Timid","fastSupport","Thunderbolt|Volt Switch|Taunt|Thunder Wave"],["Electivire","Motor Drive","Life Orb","Jolly","physical","Wild Charge|Ice Punch|Earthquake|Cross Chop"],["Magnezone","Magnet Pull","Choice Specs","Modest","bulkySpecial","Thunderbolt|Flash Cannon|Volt Switch|Hidden Power Fire"],["Luxray","Guts","Flame Orb","Adamant","bulkyPhysical","Wild Charge|Facade|Crunch|Ice Fang"],["Tangrowth","Regenerator","Rocky Helmet","Relaxed","physicalwall","Giga Drain|Knock Off|Earthquake|Sleep Powder"],["Exeggutor","Chlorophyll","Life Orb","Modest","special","Leaf Storm|Psychic|Sleep Powder|Giga Drain"],["Bellossom","Chlorophyll","Leftovers","Bold","physicalwall","Quiver Dance|Strength Sap|Giga Drain|Moonblast"],["Crobat","Infiltrator","Heavy-Duty Boots","Jolly","fastSupport","Brave Bird|U-turn|Roost|Defog"],["Weezing","Levitate","Black Sludge","Bold","physicalwall","Sludge Bomb|Will-O-Wisp|Pain Split|Haze"],["Ariados","Insomnia","Focus Sash","Adamant","bulkyPhysical","Sticky Web|Toxic Spikes|Poison Jab|Sucker Punch"],["Muk","Poison Touch","Black Sludge","Careful","specialwall","Poison Jab|Knock Off|Shadow Sneak|Drain Punch"],["Muk-Mega","Poison Touch","","Adamant","bulkyPhysical","Poison Jab|Knock Off|Drain Punch|Shadow Sneak"],["Toxicroak","Dry Skin","Life Orb","Jolly","physical","Swords Dance|Drain Punch|Gunk Shot|Sucker Punch"],["Drapion","Battle Armor","Black Sludge","Jolly","physical","Swords Dance|Knock Off|Poison Jab|Earthquake"],["Mr. Mime","Filter","Choice Scarf","Timid","special","Psychic|Dazzling Gleam|Focus Blast|Trick"],["Jynx","Dry Skin","Focus Sash","Timid","special","Lovely Kiss|Nasty Plot|Ice Beam|Psychic"],["Hypno","Insomnia","Leftovers","Calm","specialwall","Psychic|Wish|Protect|Thunder Wave"],["Hypno-Mega","Insomnia","","Calm","specialwall","Psychic|Dark Pulse|Recover|Thunder Wave"],["Slowbro","Regenerator","Rocky Helmet","Bold","physicalwall","Scald|Future Sight|Slack Off|Teleport"],["Espeon","Magic Bounce","Life Orb","Timid","special","Psychic|Dazzling Gleam|Shadow Ball|Calm Mind"],["Magmortar","Vital Spirit","Assault Vest","Modest","bulkySpecial","Flamethrower|Thunderbolt|Focus Blast|Psychic"],["Rapidash","Flash Fire","Heavy-Duty Boots","Jolly","physical","Flare Blitz|High Horsepower|Morning Sun|Wild Charge"],["Rapidash-Mega","Flash Fire","","Jolly","physical","Flare Blitz|Play Rough|Wild Charge|High Horsepower"],["Flareon","Guts","Toxic Orb","Adamant","bulkyPhysical","Flare Blitz|Facade|Quick Attack|Superpower"],["Houndoom","Flash Fire","Life Orb","Timid","special","Nasty Plot|Dark Pulse|Flamethrower|Sludge Bomb"],["Kangaskhan","Scrappy","Life Orb","Jolly","physical","Double-Edge|Earthquake|Fake Out|Sucker Punch"],["Rhydon","Rock Head","Eviolite","Adamant","bulkyPhysical","Earthquake|Stone Edge|Stealth Rock|Megahorn"],["Tauros","Sheer Force","Life Orb","Jolly","physical","Body Slam|Earthquake|Rock Slide|Zen Headbutt"],["Gyarados","Intimidate","Heavy-Duty Boots","Jolly","physical","Dragon Dance|Waterfall|Earthquake|Ice Fang"],["Dewgong","Thick Fat","Heavy-Duty Boots","Calm","specialwall","Freeze-Dry|Surf|Encore|Rest"],["Cloyster","Skill Link","White Herb","Jolly","physical","Shell Smash|Icicle Spear|Rock Blast|Liquidation"],["Cloyster-Mega","Skill Link","","Jolly","physical","Shell Smash|Icicle Spear|Rock Blast|Liquidation"],["Sandslash-Alola","Slush Rush","Life Orb","Jolly","physical","Swords Dance|Icicle Crash|Iron Head|Earthquake"],["Hitmonlee","Unburden","White Herb","Adamant","physical","Close Combat|Knock Off|Stone Edge|Mach Punch"],["Hitmonchan","Iron Fist","Assault Vest","Adamant","bulkyPhysical","Drain Punch|Mach Punch|Ice Punch|Thunder Punch"],["Gengar","Cursed Body","Life Orb","Timid","special","Shadow Ball|Sludge Wave|Focus Blast|Nasty Plot"],["Mismagius","Levitate","Life Orb","Timid","special","Nasty Plot|Shadow Ball|Dazzling Gleam|Mystical Fire"],["Marowak-Alola","Lightning Rod","Thick Club","Adamant","bulkyPhysical","Flare Blitz|Poltergeist|Bonemerang|Swords Dance"],["Kingdra","Swift Swim","Choice Specs","Modest","special","Hydro Pump|Draco Meteor|Hurricane|Flip Turn"],["Exeggutor-Alola","Frisk","Choice Specs","Modest","bulkySpecial","Draco Meteor|Leaf Storm|Flamethrower|Giga Drain"],["Marowak","Rock Head","Thick Club","Adamant","bulkyPhysical","Bonemerang|Stone Edge|Double-Edge|Swords Dance"],["Snorlax","Thick Fat","Leftovers","Careful","specialwall","Curse|Body Slam|Earthquake|Rest"]]);
rows.push(...[["Gengar-Mega","Cursed Body","","Timid","special","Shadow Ball|Sludge Wave|Focus Blast|Taunt"],["Slowbro-Mega","Regenerator","","Bold","physicalwall","Scald|Psyshock|Slack Off|Calm Mind"],["Kangaskhan-Mega","Scrappy","","Jolly","physical","Double-Edge|Sucker Punch|Power-Up Punch|Earthquake"],["Starmie-Mega","Natural Cure","","Jolly","physical","Liquidation|Zen Headbutt|Rapid Spin|Recover"],["Pinsir-Mega","Hyper Cutter","","Jolly","physical","Swords Dance|Return|Quick Attack|Close Combat"],["Gyarados-Mega","Intimidate","","Jolly","physical","Dragon Dance|Waterfall|Crunch|Earthquake"],["Aerodactyl-Mega","Unnerve","","Jolly","physical","Stone Edge|Dual Wingbeat|Earthquake|Roost"],["Dragonite-Mega","Multiscale","","Timid","special","Draco Meteor|Hurricane|Fire Blast|Roost"],["Mewtwo-Mega-X","Pressure","","Jolly","physical","Low Kick|Zen Headbutt|Ice Punch|Bulk Up"],["Mewtwo-Mega-Y","Pressure","","Timid","special","Psystrike|Ice Beam|Fire Blast|Nasty Plot"],["Scizor-Mega","Technician","","Impish","physicalwall","Bullet Punch|U-turn|Swords Dance|Roost"],["Heracross-Mega","Guts","","Adamant","bulkyPhysical","Pin Missile|Rock Blast|Close Combat|Bullet Seed"],["Tyranitar-Mega","Sand Stream","","Jolly","physical","Dragon Dance|Stone Edge|Crunch|Earthquake"],["Blaziken-Mega","Speed Boost","","Adamant","physical","Protect|Swords Dance|Flare Blitz|Close Combat"],["Swampert-Mega","Torrent","","Adamant","physical","Waterfall|Earthquake|Ice Punch|Stealth Rock"],["Gardevoir-Mega","Trace","","Timid","special","Hyper Voice|Psyshock|Focus Blast|Calm Mind"],["Mawile-Mega","Intimidate","","Adamant","bulkyPhysical","Play Rough|Sucker Punch|Swords Dance|Knock Off"],["Sableye-Mega","Prankster","","Careful","specialwall","Recover|Will-O-Wisp|Knock Off|Foul Play"],["Medicham-Mega","Pure Power","","Jolly","physical","High Jump Kick|Zen Headbutt|Fake Out|Ice Punch"],["Salamence-Mega","Intimidate","","Jolly","physical","Dragon Dance|Double-Edge|Earthquake|Roost"],["Metagross-Mega","Clear Body","","Jolly","physical","Meteor Mash|Zen Headbutt|Earthquake|Ice Punch"],["Lopunny-Mega","Limber","","Jolly","physical","High Jump Kick|Return|Fake Out|Ice Punch"],["Garchomp-Mega","Rough Skin","","Naive","physical","Earthquake|Draco Meteor|Fire Blast|Stone Edge"],["Lucario-Mega","Inner Focus","","Jolly","physical","Close Combat|Meteor Mash|Extreme Speed|Swords Dance"],["Kyogre-Primal","Drizzle","","Modest","bulkySpecial","Origin Pulse|Thunder|Ice Beam|Calm Mind"],["Groudon-Primal","Drought","","Adamant","bulkyPhysical","Precipice Blades|Fire Punch|Stone Edge|Stealth Rock"],["Rayquaza-Mega","Air Lock","Life Orb","Jolly","physical","Dragon Ascent|Extreme Speed|Earthquake|Dragon Dance"],["Zygarde-Mega","Aura Break","","Modest","bulkySpecial","Core Enforcer|Earth Power|Draco Meteor|Glare"]]);
rows.push(["Farfetch’d-Mega","Defiant","","Jolly","physical","Slash|Aerial Ace|Sacred Sword|Bitter Blade"]);
rows.push(["Dodrio-Mega","Early Bird","","Jolly","physical","Double-Edge|Drill Peck|Knock Off|Jump Kick"]);
rows.push(["Dewgong-Mega","Thick Fat","","Calm","specialwall","Ice Beam|Surf|Aurora Veil|Encore"]);
rows.push(['Kingler-Mega','Hyper Cutter','','Adamant','bulkyPhysical','Liquidation|Knock Off|High Horsepower|Swords Dance']);
rows.push(['Electrode-Mega','Static','','Modest','special','Thunderbolt|Volt Switch|Signal Beam|Taunt']);
rows.push(['Exeggutor-Mega','Chlorophyll','','Modest','bulkySpecial','Giga Drain|Psychic|Sludge Bomb|Sleep Powder']);
rows.push(['Marowak-Mega','Battle Armor','','Adamant','bulkyPhysical','Bonemerang|Gravebone|Fire Punch|Swords Dance']);
rows.push(['Hitmonlee-Mega','Reckless','','Jolly','physical','High Jump Kick|Knock Off|Stone Edge|Mach Punch']);
rows.push(['Hitmonchan-Mega','Iron Fist','','Jolly','physical','Drain Punch|Mach Punch|Ice Punch|Thunder Punch']);
rows.push(['Weezing-Mega','Levitate','','Modest','bulkySpecial','Sludge Bomb|Flamethrower|Will-O-Wisp|Pain Split']);
rows.push(['Seaking-Mega','Lightning Rod','','Jolly','physical','Waterfall|Knock Off|Megahorn|Swords Dance']);
rows.push(['Mr. Mime-Mega','Filter','','Timid','special','Psyshock|Dazzling Gleam|Shadow Ball|Recover']);
rows.push(['Jynx-Mega','Dry Skin','','Timid','special','Ice Beam|Psyshock|Focus Blast|Lovely Kiss']);
rows.push(['Tauros-Mega','Intimidate','','Jolly','physical','Double-Edge|Close Combat|Head Smash|Earthquake']);
rows.push(['Lapras-Mega','Water Absorb','','Modest','bulkySpecial','Surf|Freeze-Dry|Thunderbolt|Body Press']);
rows.push(['Ditto-Mega','Imposter','','Bold','physicalwall','Transform']);
rows.push(['Vaporeon-Mega','Water Absorb','','Modest','bulkySpecial','Scald|Ice Beam|Flip Turn|Wish']);
rows.push(['Flareon-Mega','Flash Fire','','Jolly','physical','Flare Blitz|Superpower|Trailblaze|Wish']);
rows.push(['Omastar-Mega','Shell Armor','','Timid','special','Surf|Ice Beam|Earth Power|Shell Smash']);
rows.push(['Kabutops-Mega','Battle Armor','','Jolly','physical','Liquidation|Stone Axe|X-Scissor|Swords Dance']);
rows.push(['Snorlax-Mega','Thick Fat','','Careful','bulkyPhysical','Body Slam|High Horsepower|Darkest Lariat|Curse']);
rows.push(['Articuno-Mega','Pressure','','Timid','special','Freeze-Dry|Air Slash|Roost|U-turn']);
rows.push(['Zapdos-Mega','Static','','Timid','special','Thunderbolt|Hurricane|Heat Wave|Roost']);
rows.push(['Moltres-Mega','Flame Body','','Timid','special','Flamethrower|Hurricane|Scorching Sands|Roost']);
rows.push(['Mew-Mega','Synchronize','','Jolly','physical','U-turn|Knock Off|Close Combat|Ice Spinner']);
rows.push(['Typhlosion-Mega','Flash Fire','','Timid','special','Eruption|Flamethrower|Scorching Sands|Focus Blast']);
rows.push(['Furret-Mega','Frisk','','Jolly','physical','Double-Edge|Knock Off|U-turn|Tidy Up']);
rows.push(['Noctowl-Mega','Tinted Lens','','Timid','special','Boomburst|Shadow Ball|Roost|Nasty Plot']);
rows.push(['Ledian-Mega','Iron Fist','','Jolly','physical','Drain Punch|U-turn|Knock Off|Bullet Punch']);
rows.push(['Ariados-Mega','Insomnia','','Adamant','bulkyPhysical','First Impression|Leech Life|Poison Jab|Sucker Punch']);
rows.push(['Crobat-Mega','Inner Focus','','Jolly','physical','Brave Bird|Cross Poison|U-turn|Roost']);
rows.push(['Lanturn-Mega','Volt Absorb','','Modest','bulkySpecial','Scald|Thunderbolt|Ice Beam|Volt Switch']);
rows.push(['Xatu-Mega','Magic Bounce','','Timid','special','Psychic|Heat Wave|U-turn|Roost']);
rows.push(['Bellossom-Mega','Chlorophyll','','Timid','special','Quiver Dance|Giga Drain|Moonblast|Strength Sap']);
rows.push(['Azumarill-Mega','Huge Power','','Adamant','bulkyPhysical','Liquidation|Play Rough|Aqua Jet|Knock Off']);
rows.push(['Sudowoodo-Mega','Sturdy','','Adamant','bulkyPhysical','Stone Edge|Horn Leech|Earthquake|Sucker Punch']);
rows.push(['Politoed-Mega','Drizzle','','Modest','bulkySpecial','Scald|Ice Beam|Encore|Toxic']);
rows.push(['Jumpluff-Mega','Infiltrator','','Adamant','physical','Seed Bomb|Aerial Ace|U-turn|Strength Sap']);
rows.push(["Sunflora-Mega","Chlorophyll","","Quiet","bulkySpecial","Giga Drain|Weather Ball|Sunny Day|Earth Power"]);
rows.push(["Quagsire-Mega","Unaware","","Impish","physicalwall","Earthquake|Liquidation|Recover|Toxic"]);
rows.push(["Espeon-Mega","Magic Bounce","","Timid","special","Psychic|Dazzling Gleam|Shadow Ball|Calm Mind"]);
rows.push(["Umbreon-Mega","Synchronize","","Bold","physicalwall","Foul Play|Wish|Protect|Toxic"]);
rows.push(["Slowking-Mega","Regenerator","","Quiet","bulkySpecial","Scald|Psyshock|Slack Off|Thunder Wave"]);
rows.push(["Unown-Mega","Levitate","","Modest","bulkySpecial","Hidden Power"]);
rows.push(["Wobbuffet-Mega","Shadow Tag","","Bold","physicalwall","Counter|Mirror Coat|Encore|Destiny Bond"]);
rows.push(["Forretress-Mega","Sturdy","","Relaxed","physicalwall","Gyro Ball|Body Press|Rapid Spin|Spikes"]);
rows.push(["Granbull-Mega","Intimidate","","Adamant","bulkyPhysical","Play Rough|Close Combat|Earthquake|Thunder Wave"]);
rows.push(["Qwilfish-Mega","Intimidate","","Adamant","bulkyPhysical","Liquidation|Poison Jab|Swords Dance|Aqua Jet"]);
rows.push(["Shuckle-Mega","Sturdy","","Careful","specialwall","Sticky Web|Stealth Rock|Encore|Toxic"]);
rows.push(["Magcargo-Mega","Flame Body","","Quiet","bulkySpecial","Flamethrower|Power Gem|Earth Power|Recover"]);
rows.push(["Corsola-Mega","Regenerator","","Bold","physicalwall","Scald|Power Gem|Recover|Toxic"]);
rows.push(["Octillery-Mega","Sniper","","Quiet","bulkySpecial","Origin Pulse|Aura Sphere|Dragon Pulse|Ice Beam"]);
rows.push(["Delibird-Mega","Vital Spirit","","Jolly","physical","Present|Brave Bird|Ice Shard|U-turn"]);
rows.push(["Mantine-Mega","Water Absorb","","Bold","physicalwall","Scald|Air Slash|Roost|Defog"]);
rows.push(["Kingdra-Mega","Sniper","","Timid","special","Water Pulse|Dragon Pulse|Ice Beam|Flash Cannon"]);
rows.push(["Donphan-Mega","Sturdy","","Adamant","bulkyPhysical","Earthquake|Heavy Slam|Ice Spinner|Rapid Spin"]);
rows.push(["Smeargle-Mega","Own Tempo","","Timid","fastSupport","Spore|Sticky Web|Stealth Rock|Memento"]);
rows.push(["Hitmontop-Mega","Intimidate","","Jolly","physical","Close Combat|Triple Axel|Fake Out|Rapid Spin"]);
rows.push(["Miltank-Mega","Thick Fat","","Jolly","bulkyPhysical","Body Slam|Earthquake|Milk Drink|Stealth Rock"]);
rows.push(["Blissey-Mega","Natural Cure","","Bold","physicalwall","Seismic Toss|Soft-Boiled|Toxic|Stealth Rock"]);
rows.push(["Raikou-Mega","Pressure","","Timid","special","Thunderbolt|Volt Switch|Aura Sphere|Calm Mind"]);
rows.push(["Entei-Mega","Pressure","","Jolly","physical","Sacred Fire|Extreme Speed|Stone Edge|Stomping Tantrum"]);
rows.push(["Suicune-Mega","Pressure","","Bold","physicalwall","Scald|Ice Beam|Calm Mind|Rest"]);
rows.push(["Lugia-Mega","Multiscale","","Bold","physicalwall","Surf|Psyshock|Roost|Calm Mind"]);
rows.push(["Ho-Oh-Mega","Regenerator","","Adamant","bulkyPhysical","Sacred Fire|Brave Bird|Earthquake|Recover"]);
rows.push(["Celebi-Mega","Natural Cure","","Timid","special","Psychic|Giga Drain|Nasty Plot|Recover"]);
rows.push(["Mightyena-Mega","Intimidate","","Jolly","physical","Crunch|Play Rough|Sucker Punch|Howl"]);
rows.push(["Linoone-Mega","Gluttony","","Adamant","physical","Extreme Speed|Double-Edge|Shadow Claw|Belly Drum"]);
rows.push(["Beautifly-Mega","Swarm","","Timid","special","Quiver Dance|Giga Drain|Bug Buzz|Draining Kiss"]);
rows.push(["Dustox-Mega","Shield Dust","","Bold","physicalwall","Spore|Sludge Bomb|Roost|Quiver Dance"]);
rows.push(["Ludicolo-Mega","Swift Swim","","Modest","bulkySpecial","Rain Dance|Surf|Giga Drain|Ice Beam"]);
rows.push(["Shiftry-Mega","Wind Rider","","Adamant","physical","Leaf Blade|Knock Off|Swords Dance|Sucker Punch"]);
rows.push(["Swellow-Mega","Guts","","Jolly","physical","Double-Edge|Quick Attack|U-turn|Facade"]);
rows.push(["Pelipper-Mega","Drizzle","","Bold","physicalwall","Hurricane|Surf|Roost|U-turn"]);
rows.push(["Masquerain-Mega","Intimidate","","Timid","special","Quiver Dance|Bug Buzz|Air Slash|Roost"]);
rows.push(["Breloom-Mega","Technician","","Jolly","physical","Spore|Seed Bomb|Close Combat|Swords Dance"]);
rows.push(["Slaking-Mega","Truant","","Adamant","bulkyPhysical","Double-Edge|Earthquake|Slack Off|Sucker Punch"]);
rows.push(["Ninjask-Mega","Speed Boost","","Adamant","physical","U-turn|Dual Wingbeat|Leech Life|Swords Dance"]);
rows.push(["Shedinja-Mega","Wonder Guard","","Adamant","physical","Poltergeist|X-Scissor|Shadow Sneak|Will-O-Wisp"]);
rows.push(["Exploud-Mega","Scrappy","","Timid","special","Boomburst|Flamethrower|Focus Blast|Shadow Ball"]);
rows.push(["Hariyama-Mega","Guts","","Brave","bulkyPhysical","Drain Punch|Knock Off|Heavy Slam|Bullet Punch"]);
rows.push(["Delcatty-Mega","Normalize","","Timid","special","Boomburst|Thunder Wave|Sing|Calm Mind"]);
rows.push(["Plusle-Mega","Lightning Rod","","Timid","special","Thunderbolt|Volt Switch|Grass Knot|Nasty Plot"]);
rows.push(["Minun-Mega","Volt Absorb","","Bold","bulkySpecial","Thunderbolt|Volt Switch|Encore|Thunder Wave"]);
rows.push(["Volbeat-Mega","Prankster","","Timid","special","Tail Glow|Bug Buzz|Thunderbolt|Roost"]);
rows.push(["Illumise-Mega","Prankster","","Modest","bulkySpecial","Quiver Dance|Bug Buzz|Thunderbolt|Roost"]);
rows.push(["Swalot-Mega","Liquid Ooze","","Modest","bulkySpecial","Sludge Bomb|Giga Drain|Jaw Lock|Pain Split"]);
rows.push(["Wailord-Mega","Water Veil","","Modest","bulkySpecial","Water Spout|Surf|Ice Beam|Protect"]);
rows.push(["Torkoal-Mega","Drought","","Bold","physicalwall","Lava Plume|Body Press|Rapid Spin|Stealth Rock"]);
rows.push(["Grumpig-Mega","Thick Fat","","Modest","bulkySpecial","Psychic|Snarl|Focus Blast|Calm Mind"]);
rows.push(["Spinda-Mega","Contrary","","Jolly","physical","Superpower|Return|Sucker Punch|Drain Punch"]);
rows.push(["Flygon-Mega","Levitate","","Naive","mixed","Earthquake|Boomburst|Dragon Claw|U-turn"]);
rows.push(["Cacturne-Mega","Water Absorb","","Brave","bulkyPhysical","Seed Bomb|Sucker Punch|Drain Punch|Shadow Ball"]);
rows.push(["Zangoose-Mega","Toxic Boost","","Jolly","physical","Double-Edge|Close Combat|Knock Off|Quick Attack"]);
rows.push(["Seviper-Mega","Infiltrator","","Quiet","bulkySpecial","Sludge Bomb|Flamethrower|Earthquake|Toxic"]);
rows.push(["Lunatone-Mega","Levitate","","Modest","bulkySpecial","Power Gem|Psychic|Moonlight|Calm Mind"]);
rows.push(["Solrock-Mega","Levitate","","Adamant","bulkyPhysical","Stone Edge|Flare Blitz|Earthquake|Morning Sun"]);
rows.push(["Whiscash-Mega","Oblivious","","Adamant","bulkyPhysical","Aqua Tail|Earthquake|Stone Edge|Dragon Dance"]);
rows.push(["Crawdaunt-Mega","Adaptability","","Adamant","bulkyPhysical","Crabhammer|Knock Off|Aqua Jet,Close Combat|Swords Dance"]);
rows.push(["Claydol-Mega","Levitate","","Modest","bulkySpecial","Earth Power|Psychic|Ice Beam|Rapid Spin"]);
rows.push(["Cradily-Mega","Storm Drain","","Bold","physicalwall","Giga Drain|Ancient Power|Recover,Rest|Toxic"]);
rows.push(["Armaldo-Mega","Battle Armor","","Adamant","bulkyPhysical","Stone Edge|X-Scissor|Aqua Jet,Earthquake|Knock Off"]);
rows.push(["Milotic-Mega","Competitive","","Modest","bulkySpecial","Scald|Alluring Voice,Draining Kiss,Disarming Voice|Recover|Ice Beam"]);
rows.push(["Castform-Mega","Forecast","","Modest","bulkySpecial","Rain Dance|Weather Ball|Thunder|Ice Beam"]);
rows.push(["Kecleon-Mega","Protean","","Adamant","bulkyPhysical","Knock Off|Drain Punch|Shadow Sneak|Recover"]);
rows.push(["Tropius-Mega","Harvest","","Modest","bulkySpecial","Giga Drain|Dragon Pulse|Leech Seed|Roost"]);
rows.push(["Walrein-Mega","Thick Fat","","Quiet","bulkySpecial","Surf,Scald|Blizzard|Earthquake|Rest"]);
rows.push(["Huntail-Mega","Swift Swim","","Brave","bulkyPhysical","Fishious Rend|Crunch|Ice Fang|Shell Smash"]);
rows.push(["Gorebyss-Mega","Swift Swim","","Quiet","bulkySpecial","Psychic Noise|Surf|Ice Beam|Shell Smash"]);
rows.push(["Relicanth-Mega","Rock Head","","Adamant","bulkyPhysical","Head Smash|Liquidation,Waterfall|Earthquake|Stealth Rock"]);
rows.push(["Luvdisc-Mega","Swift Swim","","Bold","physicalwall","Scald|Draining Kiss|Charm|Wish"]);
rows.push(["Regirock-Mega","Clear Body","","Brave","bulkyPhysical","Stone Edge|Body Press|Earthquake|Stealth Rock"]);
rows.push(["Regice-Mega","Clear Body","","Quiet","bulkySpecial","Ice Beam|Thunderbolt|Focus Blast|Rest"]);
rows.push(["Registeel-Mega","Clear Body","","Relaxed","physicalwall","Body Press|Iron Head|Stealth Rock|Rest"]);
rows.push(["Jirachi-Mega","Serene Grace","","Timid","special","Psychic|Flash Cannon|Calm Mind|Wish"]);
rows.push(["Deoxys-Mega","Pressure","","Timid","special","Psychic|Ice Beam|Recover|Nasty Plot"]);
rows.push(["Deoxys-Attack-Mega","Pressure","","Timid","special","Psychic|Ice Beam|Recover|Nasty Plot"]);
rows.push(["Deoxys-Defense-Mega","Pressure","","Timid","special","Psychic|Ice Beam|Recover|Nasty Plot"]);
rows.push(["Deoxys-Speed-Mega","Pressure","","Timid","special","Psychic|Ice Beam|Recover|Nasty Plot"]);
rows.push(["Torterra-Mega","Overgrow","","Adamant","bulkyPhysical","Wood Hammer|Earthquake|Synthesis|Shell Smash,Stealth Rock"]);
rows.push(["Infernape-Mega","Blaze","","Naive","special","Close Combat|Flamethrower|U-turn,Thunder Punch|Grass Knot,Mach Punch"]);
rows.push(["Empoleon-Mega","Torrent","","Modest","bulkySpecial","Surf|Flash Cannon|Ice Beam,Grass Knot|Roost,Stealth Rock"]);
rows.push(["Bibarel-Mega","Simple","","Adamant","bulkyPhysical","Swords Dance,Curse|Liquidation,Waterfall|Aqua Jet|Bulldoze"]);
rows.push(["Kricketune-Mega","Technician","","Timid","special","Boomburst|Bug Buzz|Sticky Web|Taunt"]);
rows.push(["Luxray-Mega","Intimidate","","Adamant","bulkyPhysical","Wild Charge,Thunder Fang|Crunch|Ice Fang,Psychic Fangs|Volt Switch,Superpower"]);
rows.push(["Roserade-Mega","Natural Cure","","Timid","special","Magical Leaf|Sludge Bomb|Hidden Power Fire,Weather Ball,Extrasensory|Sleep Powder,Spikes"]);
rows.push(["Rampardos-Mega","Mold Breaker","","Adamant","bulkyPhysical","Head Smash|Double-Edge|Earthquake,Earth Power|Fire Punch,Hammer Arm"]);
rows.push(["Bastiodon-Mega","Sturdy","","Relaxed","physicalwall","Body Press|Iron Defense|Stealth Rock|Metal Burst,Roar,Toxic"]);
rows.push(["Wormadam-Mega","Anticipation","","Bold","physicalwall","Giga Drain|Bug Buzz|Synthesis|Quiver Dance"]);
rows.push(["Wormadam-Sandy-Mega","Anticipation","","Adamant","bulkyPhysical","Earthquake|Bug Bite,Leech Life|Shore Up|Stealth Rock,Protect"]);
rows.push(["Wormadam-Trash-Mega","Anticipation","","Relaxed","physicalwall","Body Press|Iron Defense|Gyro Ball,Iron Head|Rest,Protect"]);
rows.push(["Mothim-Mega","Tinted Lens","","Timid","special","Quiver Dance|Bug Buzz|Air Slash,Hurricane|Giga Drain,Psychic"]);
rows.push(["Vespiquen-Mega","Pressure","","Impish","physicalwall","Attack Order|Defend Order|Heal Order|Toxic,Power Gem,Aerial Ace"]);
rows.push(["Pachirisu-Mega","Volt Absorb","","Careful","specialwall","Super Fang|Nuzzle|U-turn,Volt Switch|Toxic,Protect"]);
rows.push(["Floatzel-Mega","Swift Swim","","Jolly","physical","Wave Crash,Liquidation|Aqua Jet|Ice Spinner,Ice Punch|Crunch,Ice Fang"]);
rows.push(["Cherrim-Mega","Flower Gift","","Adamant","bulkyPhysical","Seed Bomb,Petal Blizzard,Bullet Seed|Play Rough|Sunny Day|Synthesis"]);
rows.push(["Gastrodon-Mega","Storm Drain","","Quiet","bulkySpecial","Earth Power|Surf,Scald|Recover|Ice Beam"]);
rows.push(["Ambipom-Mega","Technician","","Jolly","physical","Tail Slap|Arm Thrust|Knock Off|U-turn"]);
rows.push(["Drifblim-Mega","Unburden","","Modest","bulkySpecial","Shadow Ball|Air Slash,Hurricane|Will-O-Wisp,Strength Sap|Memento,Destiny Bond"]);
rows.push(["Mismagius-Mega","Levitate","","Timid","special","Shadow Ball|Nasty Plot|Mystical Fire,Dazzling Gleam|Taunt,Power Gem"]);
rows.push(["Honchkrow-Mega","Super Luck","","Adamant","bulkyPhysical","Night Slash|Brave Bird|Sucker Punch|Roost,Superpower"]);
rows.push(["Purugly-Mega","Thick Fat","","Jolly","physical","Body Slam,Double-Edge,Return|Knock Off|U-turn|Sucker Punch,Fake Out"]);
rows.push(["Skuntank-Mega","Aftermath","","Adamant","bulkyPhysical","Poison Jab|Crunch,Sucker Punch|Toxic|Taunt,Sucker Punch"]);
rows.push(["Bronzong-Mega","Levitate","","Relaxed","physicalwall","Gyro Ball|Body Press|Stealth Rock|Iron Defense,Trick Room"]);
rows.push(["Chatot-Mega","Tangled Feet","","Timid","special","Boomburst|Chatter|Heat Wave|Nasty Plot,Encore"]);
rows.push(["Spiritomb-Mega","Pressure","","Quiet","bulkySpecial","Shadow Ball|Dark Pulse|Recover|Will-O-Wisp,Calm Mind"]);
rows.push(["Hippowdon-Mega","Sand Stream","","Impish","physicalwall","Earthquake|Slack Off|Stealth Rock|Whirlwind,Stone Edge"]);
rows.push(["Drapion-Mega","Battle Armor","","Jolly","physical","Cross Poison|Night Slash|Earthquake|Ice Fang"]);
rows.push(["Toxicroak-Mega","Dry Skin","","Jolly","physical","Drain Punch|Poison Jab|Sucker Punch|Swords Dance"]);
rows.push(["Carnivine-Mega","Levitate","","Brave","bulkyPhysical","Power Whip,Seed Bomb|Strength Sap|Crunch|Knock Off,Sleep Powder"]);
rows.push(["Lumineon-Mega","Storm Drain","","Calm","bulkySpecial","Surf,Scald|Moonblast|U-turn,Flip Turn|Roost,Toxic,Ice Beam"]);
rows.push(["Weavile-Mega","Pressure","","Jolly","physical","Knock Off|Triple Axel,Icicle Crash|Ice Shard|Swords Dance"]);
rows.push(["Magnezone-Mega","Magnet Pull","","Modest","bulkySpecial","Thunderbolt|Flash Cannon|Volt Switch|Body Press,Iron Defense"]);
rows.push(["Lickilicky-Mega","Own Tempo","","Adamant","bulkyPhysical","Body Slam|Knock Off|Power Whip|Wish"]);
rows.push(["Rhyperior-Mega","Solid Rock","","Brave","bulkyPhysical","Earthquake|Stone Edge|Ice Punch,Megahorn|Stealth Rock,Swords Dance"]);
rows.push(["Tangrowth-Mega","Regenerator","","Modest","bulkySpecial","Giga Drain|Sludge Bomb,Focus Blast|Knock Off,Ancient Power|Sleep Powder,Synthesis"]);
rows.push(["Electivire-Mega","Motor Drive","","Jolly","physical","Wild Charge|Ice Punch|Earthquake|Cross Chop,Volt Switch"]);
rows.push(["Magmortar-Mega","Flame Body","","Modest","bulkySpecial","Fire Blast|Focus Blast|Thunderbolt|Psychic,Scorching Sands"]);
rows.push(["Togekiss-Mega","Serene Grace","","Modest","bulkySpecial","Air Slash|Hyper Voice|Thunder Wave,Nasty Plot|Roost"]);
rows.push(["Yanmega-Mega","Speed Boost","","Timid","special","Bug Buzz|Hurricane|Hypnosis|Giga Drain,Psychic"]);
rows.push(["Leafeon-Mega","Leaf Guard","","Adamant","bulkyPhysical","Leaf Blade|Swords Dance|Knock Off|Synthesis"]);
rows.push(["Glaceon-Mega","Ice Body","","Modest","bulkySpecial","Hyper Voice|Shadow Ball|Freeze-Dry,Water Pulse|Wish,Protect"]);
rows.push(["Gliscor-Mega","Hyper Cutter","","Adamant","bulkyPhysical","Earthquake|Knock Off|Swords Dance|Roost"]);
rows.push(["Mamoswine-Mega","Thick Fat","","Adamant","bulkyPhysical","Earthquake|Icicle Crash|Ice Shard|Knock Off,Stealth Rock"]);
rows.push(["Porygon-Z-Mega","Adaptability","","Timid","special","Tri Attack|Shadow Ball|Thunderbolt|Nasty Plot"]);
rows.push(["Probopass-Mega","Sturdy","","Quiet","bulkySpecial","Power Gem|Flash Cannon|Body Press|Stealth Rock,Volt Switch"]);
rows.push(["Dusknoir-Mega","Pressure","","Brave","bulkyPhysical","Poltergeist|Shadow Sneak|Earthquake|Recover"]);
rows.push(["Rotom-Mega","Levitate","","Timid","special","Thunderbolt|Shadow Ball|Volt Switch|Will-O-Wisp"]);
rows.push(["Rotom-Heat-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Overheat|Volt Switch|Will-O-Wisp,Pain Split"]);
rows.push(["Rotom-Wash-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Hydro Pump|Volt Switch|Will-O-Wisp,Pain Split"]);
rows.push(["Rotom-Frost-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Blizzard|Volt Switch|Will-O-Wisp,Pain Split"]);
rows.push(["Rotom-Fan-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Air Slash|Volt Switch|Will-O-Wisp,Pain Split"]);
rows.push(["Rotom-Mow-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Leaf Storm|Volt Switch|Will-O-Wisp,Pain Split"]);
rows.push(["Uxie-Mega","Levitate","","Bold","physicalwall","Psychic|Stealth Rock|Thunder Wave|U-turn,Memento"]);
rows.push(["Mesprit-Mega","Levitate","","Modest","bulkySpecial","Psychic|Dazzling Gleam|U-turn|Healing Wish,Thunder Wave"]);
rows.push(["Azelf-Mega","Levitate","","Jolly","physical","Zen Headbutt,Psycho Cut|Drain Punch,Brick Break|Knock Off|U-turn"]);
rows.push(["Regigigas-Mega","Slow Start","","Adamant","bulkyPhysical","Body Slam,Crush Grip|Drain Punch|Knock Off|Protect"]);
rows.push(["Cresselia-Mega","Levitate","","Bold","physicalwall","Psychic|Moonblast|Moonlight|Calm Mind"]);
rows.push(["Phione-Mega","Hydration","","Modest","bulkySpecial","Surf|Ice Beam,Dazzling Gleam|Rain Dance|Rest"]);
rows.push(["Manaphy-Mega","Hydration","","Modest","bulkySpecial","Surf|Dazzling Gleam,Alluring Voice|Tail Glow|Ice Beam"]);
rows.push(["Shaymin-Mega","Natural Cure","","Bold","physicalwall","Seed Flare|Dazzling Gleam,Earth Power|Synthesis,Rest|Leech Seed,Protect"]);
rows.push(["Shaymin-Sky-Mega","Serene Grace","","Timid","special","Seed Flare|Air Slash|Earth Power|Synthesis,Growth"]);
rows.push(["Dialga-Mega","Pressure","","Modest","bulkySpecial","Draco Meteor|Flash Cannon|Thunderbolt|Stealth Rock,Earth Power"]);
rows.push(["Dialga-Origin-Mega","Pressure","","Timid","special","Dragon Pulse|Flash Cannon|Earth Power|Stealth Rock"]);
rows.push(["Palkia-Mega","Pressure","","Timid","special","Spacial Rend|Hydro Pump|Thunderbolt|Earth Power"]);
rows.push(["Palkia-Origin-Mega","Pressure","","Timid","special","Spacial Rend|Hydro Pump|Thunderbolt|Earth Power"]);
rows.push(["Giratina-Mega","Pressure","","Impish","physicalwall","Poltergeist|Dragon Tail|Will-O-Wisp|Pain Split,Defog"]);
rows.push(["Giratina-Origin-Mega","Levitate","","Modest","bulkySpecial","Shadow Ball|Draco Meteor|Aura Sphere|Will-O-Wisp"]);
rows.push(["Arceus-Mega","Multitype","","Timid","special","Judgment|Earth Power|Calm Mind|Recover"]);
rows.push(["Victini-Mega","Victory Star","","Jolly","physical","V-create|Bolt Strike|Zen Headbutt|U-turn"]);
rows.push(["Serperior-Mega","Contrary","","Timid","special","Leaf Storm|Dragon Pulse|Glare|Substitute,Synthesis"]);
rows.push(["Samurott-Mega","Torrent","","Adamant","bulkyPhysical","Razor Shell,Aqua Cutter|Sacred Sword,Night Slash|Aqua Jet|Swords Dance"]);
rows.push(["Watchog-Mega","Analytic","","Careful","bulkyPhysical","Super Fang|Knock Off|Thunder Wave|Hypnosis,Protect"]);
rows.push(["Stoutland-Mega","Intimidate","","Adamant","physical","Double-Edge,Body Slam|Crunch|Superpower|Ice Fang,Play Rough"]);
rows.push(["Liepard-Mega","Prankster","","Naive","physical","Knock Off|Sucker Punch|U-turn|Play Rough"]);
rows.push(["Simisage-Mega","Overgrow","","Jolly","physical","Seed Bomb|Low Kick|Knock Off|Rock Slide,Gunk Shot,Shadow Claw,Taunt"]);
rows.push(["Simisear-Mega","Blaze","","Timid","special","Flamethrower|Psychic|Focus Blast|Nasty Plot"]);
rows.push(["Simipour-Mega","Torrent","","Timid","special","Surf|Ice Beam|Grass Knot|Nasty Plot"]);
rows.push(["Musharna-Mega","Synchronize","","Quiet","bulkySpecial","Psychic|Moonlight|Calm Mind|Dazzling Gleam"]);
rows.push(["Unfezant-Mega","Super Luck","","Jolly","physical","Brave Bird|U-turn|Roost,Quick Attack|Facade,Steel Wing,Taunt"]);
rows.push(["Zebstrika-Mega","Lightning Rod","","Jolly","physical","Wild Charge|Flare Blitz|Double-Edge,Facade|Low Kick,Quick Attack,Stomp,Volt Switch"]);
rows.push(["Gigalith-Mega","Sand Stream","","Brave","bulkyPhysical","Stone Edge|Earthquake|Stealth Rock|Heavy Slam,Iron Head"]);
rows.push(["Swoobat-Mega","Simple","","Timid","special","Stored Power|Calm Mind|Air Slash|Roost,Substitute"]);
rows.push(["Conkeldurr-Mega","Guts","","Brave","bulkyPhysical","Drain Punch|Mach Punch|Knock Off|Ice Punch,Stone Edge"]);
rows.push(["Seismitoad-Mega","Water Absorb","","Modest","bulkySpecial","Boomburst|Earth Power|Sludge Bomb,Sludge Wave|Stealth Rock,Knock Off"]);
rows.push(["Throh-Mega","Guts","","Adamant","bulkyPhysical","Circle Throw,Storm Throw|Knock Off|Stone Edge,Rock Slide|Bulk Up"]);
rows.push(["Sawk-Mega","Sturdy","","Jolly","physical","Close Combat|Knock Off|Ice Punch,Stone Edge|Poison Jab,Earthquake"]);
rows.push(["Leavanny-Mega","Swarm","","Adamant","physical","Horn Leech|X-Scissor|Swords Dance|Knock Off,Poison Jab,Shadow Claw"]);
rows.push(["Whimsicott-Mega","Prankster","","Timid","fastSupport","Moonblast|Giga Drain|Encore|Leech Seed"]);
rows.push(["Lilligant-Mega","Chlorophyll","","Timid","special","Giga Drain|Quiver Dance|Sleep Powder|Pollen Puff"]);
rows.push(["Basculin-Mega","Reckless","","Jolly","physical","Wave Crash|Crunch|Aqua Jet|Flip Turn"]);
rows.push(["Basculin-Blue-Striped-Mega","Rock Head","","Jolly","physical","Wave Crash|Head Smash|Aqua Jet|Crunch"]);
rows.push(["Krookodile-Mega","Moxie","","Jolly","physical","Earthquake|Knock Off|Stone Edge|Close Combat"]);
rows.push(["Maractus-Mega","Water Absorb","","Modest","bulkySpecial","Giga Drain|Boomburst|Synthesis|Spikes"]);
rows.push(["Crustle-Mega","Sturdy","","Adamant","bulkyPhysical","Shell Smash|Stone Edge|X-Scissor|Earthquake"]);
rows.push(["Sigilyph-Mega","Magic Guard","","Timid","special","Psychic|Air Slash|Calm Mind|Roost"]);
rows.push(["Cofagrigus-Mega","Mummy","","Quiet","bulkySpecial","Shadow Ball|Will-O-Wisp|Body Press|Pain Split"]);
rows.push(["Carracosta-Mega","Solid Rock","","Adamant","bulkyPhysical","Shell Smash|Liquidation|Stone Edge|Aqua Jet"]);
rows.push(["Archeops-Mega","Defeatist","","Naive","physical","Stone Edge|Dual Wingbeat|Earthquake|U-turn"]);
rows.push(["Darmanitan-Mega","Sheer Force","","Naive","physical","Flare Blitz|Flamethrower|Psychic|Earthquake"]);
rows.push(["Garbodor-Mega","Aftermath","","Adamant","bulkyPhysical","Gunk Shot|Drain Punch|Seed Bomb|Spikes"]);
rows.push(["Zoroark-Mega","Illusion","","Timid","special","Dark Pulse|Flamethrower|Focus Blast|Nasty Plot"]);
rows.push(["Cinccino-Mega","Skill Link","","Jolly","physical","Tail Slap|Knock Off|Triple Axel|U-turn"]);
rows.push(["Gothitelle-Mega","Competitive","","Modest","bulkySpecial","Future Sight|Psyshock|Thunderbolt|Calm Mind"]);
rows.push(["Reuniclus-Mega","Magic Guard","","Quiet","bulkySpecial","Psychic|Focus Blast|Calm Mind|Recover"]);
rows.push(["Swanna-Mega","Hydration","","Timid","special","Hurricane|Scald|Roost|Tailwind"]);
rows.push(["Vanilluxe-Mega","Snow Warning","","Timid","special","Hyper Voice|Freeze-Dry|Flash Cannon|Water Pulse"]);
rows.push(["Sawsbuck-Mega","Sap Sipper","","Jolly","physical","Horn Leech|Double-Edge|High Horsepower|Swords Dance"]);
rows.push(["Sawsbuck-Summer-Mega","Sap Sipper","","Jolly","physical","Horn Leech|Double-Edge|High Horsepower|Swords Dance"]);
rows.push(["Sawsbuck-Autumn-Mega","Sap Sipper","","Jolly","physical","Horn Leech|Double-Edge|High Horsepower|Swords Dance"]);
rows.push(["Sawsbuck-Winter-Mega","Sap Sipper","","Jolly","physical","Horn Leech|Double-Edge|High Horsepower|Swords Dance"]);
rows.push(["Escavalier-Mega","Swarm","","Jolly","physical","Megahorn|Close Combat|Knock Off|Drill Run"]);
rows.push(["Amoonguss-Mega","Regenerator","","Relaxed","physicalwall","Spore|Giga Drain|Sludge Bomb|Synthesis"]);
rows.push(["Jellicent-Mega","Water Absorb","","Calm","specialwall","Scald|Shadow Ball|Recover|Will-O-Wisp"]);
rows.push(["Alomomola-Mega","Regenerator","","Bold","physicalwall","Wish|Protect|Flip Turn|Scald"]);
rows.push(["Galvantula-Mega","Compound Eyes","","Timid","special","Thunderbolt|Bug Buzz|Volt Switch|Sticky Web"]);
rows.push(["Ferrothorn-Mega","Iron Barbs","","Relaxed","physicalwall","Power Whip|Gyro Ball|Leech Seed|Spikes"]);
rows.push(["Klinklang-Mega","Clear Body","","Adamant","physical","Shift Gear|Gear Grind|Wild Charge|Return"]);
rows.push(["Beheeyem-Mega","Analytic","","Quiet","bulkySpecial","Psychic|Shadow Ball|Thunderbolt|Recover"]);
rows.push(["Haxorus-Mega","Mold Breaker","","Adamant","bulkyPhysical","Dragon Claw|Iron Head|Earthquake|Dragon Dance"]);
rows.push(["Beartic-Mega","Slush Rush","","Adamant","bulkyPhysical","Icicle Crash|Close Combat|Aqua Jet|Swords Dance"]);
rows.push(["Cryogonal-Mega","Levitate","","Timid","special","Freeze-Dry|Recover|Rapid Spin|Ice Beam"]);
rows.push(["Accelgor-Mega","Sticky Hold","","Quiet","bulkySpecial","Bug Buzz|Focus Blast|Giga Drain|Spikes"]);
rows.push(["Stunfisk-Mega","Static","","Quiet","bulkySpecial","Earth Power|Discharge|Stealth Rock|Yawn"]);
rows.push(["Mienshao-Mega","Regenerator","","Jolly","physical","Close Combat|U-turn|Knock Off|Stone Edge"]);
rows.push(["Druddigon-Mega","Rough Skin","","Adamant","bulkyPhysical","Dragon Claw|Rock Slide|Glare|Stealth Rock"]);
rows.push(["Bouffalant-Mega","Reckless","","Adamant","bulkyPhysical","Head Charge|Earthquake|Wild Charge|Swords Dance"]);
rows.push(["Braviary-Mega","Defiant","","Jolly","physical","Brave Bird|Close Combat|U-turn|Roost"]);
rows.push(["Mandibuzz-Mega","Overcoat","","Careful","specialwall","Foul Play|Roost|Knock Off|Defog"]);
rows.push(["Heatmor-Mega","Flash Fire","","Quiet","bulkySpecial","Flamethrower|Earth Power|Giga Drain|Focus Blast"]);
rows.push(["Durant-Mega","Hustle","","Jolly","physical","Iron Head|X-Scissor|Crunch|Hone Claws"]);
rows.push(["Hydreigon-Mega","Levitate","","Modest","bulkySpecial","Dark Pulse|Dragon Pulse|Nasty Plot|Flash Cannon"]);
rows.push(["Volcarona-Mega","Flame Body","","Timid","special","Fiery Dance|Bug Buzz|Giga Drain|Quiver Dance"]);
rows.push(["Cobalion-Mega","Justified","","Jolly","bulkyPhysical","Iron Head|Close Combat|Stealth Rock|Volt Switch"]);
rows.push(["Terrakion-Mega","Justified","","Jolly","physical","Stone Edge|Close Combat|Earthquake|Swords Dance"]);
rows.push(["Virizion-Mega","Justified","","Timid","special","Giga Drain|Aura Sphere|Calm Mind|Air Slash"]);
rows.push(["Tornadus-Mega","Prankster","","Timid","special","Hurricane|Focus Blast|Taunt|U-turn"]);
rows.push(["Tornadus-Therian-Mega","Regenerator","","Jolly","physical","Drill Peck|Knock Off|U-turn|Superpower"]);
rows.push(["Thundurus-Mega","Prankster","","Timid","special","Thunderbolt|Focus Blast|Volt Switch|Nasty Plot"]);
rows.push(["Thundurus-Therian-Mega","Volt Absorb","","Timid","special","Thunderbolt|Focus Blast|Grass Knot|Nasty Plot"]);
rows.push(["Landorus-Mega","Sand Force","","Naive","special","Earth Power|Rock Slide|U-turn|Sludge Bomb"]);
rows.push(["Landorus-Therian-Mega","Intimidate","","Adamant","bulkyPhysical","Earthquake|Stone Edge|U-turn|Stealth Rock"]);
rows.push(["Reshiram-Mega","Turboblaze","","Timid","special","Blue Flare|Dragon Pulse|Earth Power|Roost"]);
rows.push(["Zekrom-Mega","Teravolt","","Jolly","physical","Bolt Strike|Dragon Claw|Dragon Dance|Crunch"]);
rows.push(["Kyurem-Mega","Pressure","","Timid","special","Ice Beam|Dragon Pulse|Earth Power|Hyper Voice"]);
rows.push(["Kyurem-White-Mega","Turboblaze","","Timid","special","Ice Beam|Draco Meteor|Fusion Flare|Earth Power"]);
rows.push(["Kyurem-Black-Mega","Teravolt","","Jolly","physical","Icicle Spear|Dragon Claw|Fusion Bolt|Dragon Dance"]);
rows.push(["Keldeo-Mega","Justified","","Timid","special","Secret Sword|Surf|Icy Wind|Calm Mind"]);
rows.push(["Meloetta-Mega","Serene Grace","","Naive","special","Relic Song|Psychic|Close Combat|U-turn"]);
rows.push(["Genesect-Mega","Download","","Naive","special","U-turn|Iron Head|Flamethrower|Ice Beam"]);
rows.push(["Diggersby-Mega","Huge Power","","Adamant","physical","Earthquake|Quick Attack|Hammer Arm|Swords Dance"]);
rows.push(["Talonflame-Mega","Gale Wings","","Jolly","physical","Brave Bird|Flare Blitz|Roost|U-turn"]);
rows.push(["Vivillon-Mega","Compound Eyes","","Timid","special","Hurricane|Bug Buzz|Sleep Powder|Quiver Dance"]);
rows.push(["Florges-Mega","Flower Veil","","Bold","physicalwall","Moonblast|Giga Drain|Synthesis|Calm Mind"]);
rows.push(["Gogoat-Mega","Sap Sipper","","Adamant","bulkyPhysical","Horn Leech|Head Smash|Milk Drink|Earthquake"]);
rows.push(["Pangoro-Mega","Iron Fist","","Adamant","bulkyPhysical","Drain Punch|Knock Off|Ice Punch|Parting Shot"]);
rows.push(["Furfrou-Mega","Fur Coat","","Careful","specialwall","Headbutt|Cotton Guard|Thunder Wave|U-turn"]);
rows.push(["Aegislash-Mega","Stance Change","","Brave","bulkyPhysical","King's Shield|Iron Head|Shadow Sneak|Sacred Sword"]);
rows.push(["Aromatisse-Mega","Aroma Veil","","Quiet","bulkySpecial","Moonblast|Sludge Bomb|Trick Room|Wish"]);
rows.push(["Slurpuff-Mega","Unburden","","Adamant","bulkyPhysical","Play Rough|Drain Punch|Belly Drum|Return"]);
rows.push(["Clawitzer-Mega","Mega Launcher","","Quiet","bulkySpecial","Water Pulse|Aura Sphere|Dark Pulse|Dragon Pulse"]);
rows.push(["Heliolisk-Mega","Dry Skin","","Timid","special","Thunderbolt|Hyper Voice|Dragon Pulse|Volt Switch"]);
rows.push(["Tyrantrum-Mega","Rock Head","","Jolly","physical","Head Smash|Dragon Claw|Crunch|Dragon Dance"]);
rows.push(["Aurorus-Mega","Snow Warning","","Modest","bulkySpecial","Blizzard|Freeze-Dry|Dazzling Gleam|Aurora Veil"]);
rows.push(["Sylveon-Mega","Pixilate","","Modest","bulkySpecial","Hyper Voice|Draining Kiss|Wish|Protect"]);
rows.push(["Dedenne-Mega","Cheek Pouch","","Timid","special","Thunderbolt|Dazzling Gleam|Nuzzle|Volt Switch"]);
rows.push(["Carbink-Mega","Clear Body","","Bold","physicalwall","Body Press|Moonblast|Stealth Rock|Iron Defense"]);
rows.push(["Goodra-Mega","Gooey","","Modest","bulkySpecial","Dragon Pulse|Sludge Bomb|Flamethrower|Thunderbolt"]);
rows.push(["Klefki-Mega","Prankster","","Bold","physicalwall","Foul Play|Spikes|Thunder Wave|Dazzling Gleam"]);
rows.push(["Trevenant-Mega","Harvest","","Brave","bulkyPhysical","Horn Leech|Shadow Claw|Will-O-Wisp|Leech Seed"]);
rows.push(["Avalugg-Mega","Sturdy","","Impish","physicalwall","Body Press|Avalanche|Recover|Rapid Spin"]);
rows.push(["Noivern-Mega","Infiltrator","","Timid","special","Boomburst|Dragon Pulse|Hurricane|Roost"]);
rows.push(["Gourgeist-Small-Mega","Frisk","","Impish","physicalwall","Seed Bomb|Will-O-Wisp|Leech Seed|Synthesis"]);
rows.push(["Gourgeist-Mega","Frisk","","Impish","physicalwall","Seed Bomb|Will-O-Wisp|Leech Seed|Synthesis"]);
rows.push(["Gourgeist-Large-Mega","Frisk","","Impish","physicalwall","Seed Bomb|Will-O-Wisp|Leech Seed|Synthesis"]);
rows.push(["Gourgeist-Super-Mega","Frisk","","Impish","physicalwall","Seed Bomb|Will-O-Wisp|Leech Seed|Synthesis"]);
rows.push(["Xerneas-Mega","Fairy Aura","","Timid","special","Moonblast|Thunderbolt|Focus Blast|Calm Mind"]);
rows.push(["Yveltal-Mega","Dark Aura","","Timid","special","Dark Pulse|Oblivion Wing|Heat Wave|Roost"]);
rows.push(["Hoopa-Mega","Magician","","Timid","special","Psychic|Shadow Ball|Focus Blast|Nasty Plot"]);
rows.push(["Hoopa-Unbound-Mega","Magician","","Quiet","bulkySpecial","Hyperspace Fury|Psychic|Drain Punch|Dark Pulse"]);
rows.push(["Volcanion-Mega","Water Absorb","","Modest","bulkySpecial","Steam Eruption|Flamethrower|Earth Power|Sludge Bomb"]);
rows.push(["Decidueye-Mega","Overgrow","","Jolly","physical","Leaf Blade|Spirit Shackle|Shadow Sneak|Swords Dance"]);
rows.push(["Incineroar-Mega","Intimidate","","Adamant","bulkyPhysical","Flare Blitz|Knock Off|Drain Punch|Parting Shot"]);
rows.push(["Primarina-Mega","Torrent","","Modest","bulkySpecial","Boomburst|Moonblast|Ice Beam|Calm Mind"]);
rows.push(["Toucannon-Mega","Skill Link","","Adamant","bulkyPhysical","Rock Blast|Beak Blast|Bullet Seed|Roost"]);
rows.push(["Gumshoos-Mega","Stakeout","","Adamant","bulkyPhysical","Double-Edge|Crunch|Earthquake|U-turn"]);
rows.push(["Vikavolt-Mega","Levitate","","Modest","bulkySpecial","Thunderbolt|Bug Buzz|Energy Ball|Volt Switch"]);
rows.push(["Raticate-Alola-Mega","Hustle","","Jolly","physical","Crunch|Poison Jab|Sucker Punch|Swords Dance"]);
rows.push(["Raichu-Alola-Mega","Surge Surfer","","Timid","special","Thunderbolt|Psychic|Focus Blast|Nasty Plot"]);
rows.push(["Sandslash-Alola-Mega","Slush Rush","","Adamant","bulkyPhysical","Icicle Crash|Iron Head|Rapid Spin|Earthquake"]);
rows.push(["Ninetales-Alola-Mega","Snow Warning","","Timid","special","Blizzard|Shadow Ball|Aurora Veil|Freeze-Dry"]);
rows.push(["Dugtrio-Alola-Mega","Tangling Hair","","Jolly","physical","Earthquake|Iron Head|Sucker Punch|Stone Edge"]);
rows.push(["Persian-Alola-Mega","Fur Coat","","Timid","fastSupport","Dark Pulse|Psychic|Parting Shot|Taunt"]);
rows.push(["Golem-Alola-Mega","Galvanize","","Adamant","bulkyPhysical","Double-Edge|Heavy Slam|Earthquake|Stealth Rock"]);
rows.push(["Muk-Alola-Mega","Poison Touch","","Adamant","bulkyPhysical","Poison Jab|Knock Off|Toxic Spikes|Drain Punch"]);
rows.push(["Exeggutor-Alola-Mega","Frisk","","Modest","bulkySpecial","Solar Beam|Dragon Pulse|Flamethrower|Synthesis"]);
rows.push(["Marowak-Alola-Mega","Lightning Rod","","Adamant","bulkyPhysical","Flare Blitz|Shadow Bone|Bonemerang|Swords Dance"]);
const curated=new Map(rows.map(r=>[id(r[0]),r]));
const EV={
 physical:{atk:252,spe:252,spd:4},special:{spa:252,spe:252,spd:4},
 bulkyPhysical:{hp:252,atk:252,spd:4},bulkySpecial:{hp:252,spa:252,spd:4},
 physicalwall:{hp:252,def:252,spd:4},specialwall:{hp:252,spd:252,def:4},fastSupport:{hp:252,spe:252,def:4}
};
const validSpecies=s=>s.exists&&s.num>0&&!isMegaForm(s)&&!isPrimalEquivalent(s)&&!isOtherGimmickForm(s)&&!s.battleOnly&&(!s.isNonstandard||s.isNonstandard==='Past')&&eligibleEvolution(s);
export function normalSpecies(Dex){return Dex.species.all().filter(s=>validSpecies(s)&&!isRedundantForm(Dex,s)).sort((a,b)=>a.num-b.num||a.name.localeCompare(b.name));}
export const moveId=name=>id(name).startsWith('hiddenpower')?'hiddenpower':id(name);
const additions=base=>customMegas.find(m=>id(m.base)===base.id)?.addedMoves||[];
export function poolFor(Dex,base){
 // Tatsugiri forms share the same learnset; Meowstic genders do not.
 const family=id(base.baseSpecies||base.name);
 if(family==='sawsbuck'||base.name?.startsWith('Sawsbuck-'))base=Dex.species.get('Sawsbuck');
 if(family==='tatsugiri')base=Dex.species.get('Tatsugiri');
 let pool;
 if(family==='meowstic'&&Dex.data?.Learnsets?.[base.id]?.learnset){
  pool=new Set([...Object.keys(Dex.data.Learnsets[base.id].learnset),...Object.keys(Dex.data.Learnsets.espurr?.learnset||{})]);
 }else try{pool=Dex.species.getMovePool(base.id,true)}catch{}
 if(!pool?.size){
  pool=new Set();let s=base;const seen=new Set();
  while(s?.exists&&!seen.has(s.id)){
   seen.add(s.id);const data=Dex.data?.Learnsets?.[s.id]?.learnset||{};
   for(const k of Object.keys(data))pool.add(k);
   s=s.prevo?Dex.species.get(s.prevo):s.baseSpecies!==s.name&&family!=='meowstic'?Dex.species.get(s.baseSpecies):null;
  }
 }
 for(const m of additions(base))pool.add(id(m));
 if(['machop','machoke','machamp'].includes(base.id))pool.delete('poweruppunch');
 for(const move of removedMovesForSpecies(base))pool.delete(id(move));
 if(base.id==='smeargle')for(const m of ['spore','stickyweb','stealthrock','memento','followme','fakeout','protect'])pool.add(m);
 return pool;
}
const recovery=['recover','roost','softboiled','slackoff','shoreup','strengthsap','milkdrink','synthesis','moonlight','morningsun','healorder','wish','rest'];
const utility=['stealthrock','spikes','toxicspikes','stickyweb','rapidspin','defog','knockoff','uturn','voltswitch','flipturn','partingshot','willowisp','thunderwave','toxic','haze','encore','taunt','leechseed','spore','sleeppowder'];
const setupPhys=['dragondance','swordsdance','bulkup','coil','shellsmash','bellydrum','curse'];
const setupSpec=['quiverdance','nastyplot','calmmind','shellsmash','tailglow','geomancy'];
const banned=new Set(['struggle','chatter','revivalblessing','metronome','assist','copycat','mimic','mirrormove','sketch','celebrate','holdhands','splash','happyhour','bestow','transform','selfdestruct','explosion','mistyexplosion','finalgambit','healingwish','lunardance','memento','teleport','bide','naturalgift','fling','lastresort','belch','snore','sleeptalk','dreameater','nightmare','terablast','focuspunch','storedpower','powertrip','solarbeam','solarblade','weatherball','auroraveil','synchronoise','present','spitup','swallow','stockpile','recycle','counter','mirrorcoat','metalburst']);
const supportAbilities=['Regenerator','Magic Guard','Unaware','Poison Heal','Magic Bounce','Intimidate','Prankster','Multiscale','Natural Cure','Rough Skin','Iron Barbs','Levitate','Water Absorb','Volt Absorb','Flash Fire','Thick Fat','Filter','Sturdy','Competitive','Defiant','Sheer Force','Adaptability','Technician','Huge Power','Pure Power','Guts','Tough Claws','Speed Boost','Moxie','Tinted Lens','Sharpness','Strong Jaw','Protean','Libero','Contrary','Reckless','Scrappy','Skill Link','Infiltrator'];
function pickAbility(base){const names=Object.values(base.abilities||{}).filter(Boolean);return supportAbilities.find(a=>names.includes(a))||names[0]||'';}
function rankMove(m,s,category){let power=m.basePower||(['lowkick','grassknot','electroball','gyroball','heavy slam','heavyslam','heatcrash','eruption','waterspout','foulplay','bodypress','storedpower'].includes(m.id)?75:0);if(!power)return -1;
 let n=power*(m.accuracy===true?1:(m.accuracy||100)/100);if(m.multihit)n*=Array.isArray(m.multihit)?3:Number(m.multihit);if(s.types.includes(m.type))n*=1.5;if(m.category!==category)n*=.68;if(m.recoil)n*=.88;if(m.flags?.charge||m.flags?.recharge)n*=.50;if(m.priority>0)n+=18;if(['knockoff','uturn','voltswitch','flipturn'].includes(m.id))n+=22;if(m.id==='facade'&&Object.values(s.abilities||{}).includes('Guts'))n+=70;if(m.id==='bodypress'&&s.baseStats.def>s.baseStats.atk+25)n+=45;return n;}
function candidateMoves(dex,pool){return Array.from(pool).map(k=>dex.moves.get(k)).filter(m=>m.exists&&!isOtherGimmickMove(m)&&(!m.isNonstandard||m.isNonstandard==='Past'));}
function generatedMoves(dex,form,pool,category,defensive,selected=[]){
 const all=candidateMoves(dex,pool), byId=new Map(all.map(m=>[m.id,m]));const chosen=[...selected];const used=()=>new Set(chosen.map(moveId));const add=mid=>{const m=byId.get(mid);if(m&&chosen.length<4&&!used().has(mid))chosen.push(m.name)};
 const ranked=all.filter(m=>m.category!=='Status'&&!banned.has(m.id)&&!m.ohko&&rankMove(m,form,category)>0).sort((a,b)=>rankMove(b,form,category)-rankMove(a,form,category));
 if(!chosen.length){for(const t of form.types){const m=ranked.find(m=>m.type===t&&!used().has(m.id));if(m)add(m.id);}
 if(defensive){const heal=recovery.find(m=>byId.has(m));if(heal)add(heal);const support=utility.find(m=>byId.has(m)&&!used().has(m));if(support)add(support);}
 else{const setup=(category==='Physical'?setupPhys:setupSpec).find(m=>byId.has(m));if(setup)add(setup);}}
 for(const m of ranked){if(chosen.length>=4)break;if(!chosen.some(n=>dex.moves.get(n).type===m.type))add(m.id);}
 for(const m of ranked)add(m.id);
 for(const m of [...recovery,...utility])add(m);
 for(const m of all)if(!banned.has(m.id))add(m.id);
 // Species with only one legal move (Ditto, Unown, etc.) retain that move.
 if(!chosen.length&&all.length)add(all[0].id);
 return chosen;
}
function createPreset(Dex,dex,base,form,stone='',mega=false){
 mega=mega||!!stone;
 const row=curated.get(form.id),s=form.baseStats;let pool=new Set(poolFor(Dex,base));
 if(base.id==='rayquaza'&&!mega)pool.delete('dragonascent');
 const category=['Huge Power','Pure Power'].includes(form.abilities?.[0])?'Physical':s.atk>s.spa?'Physical':'Special';const defensive=Math.max(s.def,s.spd)+s.hp*.65>Math.max(s.atk,s.spa)+s.spe*.45&&s.spe<95;
 const custom=customMegas.some(m=>id(m.name)===form.id);
 const rand=custom?null:randbatsBuild(dex,base,form,pool,{stone,mega,preferred:(row?.[5]||'').split('|').filter(Boolean)});
 const role=rand?.role||row?.[4]||(defensive?(s.def>=s.spd?'physicalwall':'specialwall'):category==='Physical'?(s.spe<65?'bulkyPhysical':'physical'):(s.spe<65?'bulkySpecial':'special'));
 const nature=(!rand&&row?.[3])||({physical:'Jolly',special:'Timid',bulkyPhysical:'Adamant',bulkySpecial:'Modest',physicalwall:'Bold',specialwall:'Careful',fastSupport:'Timid'}[role]);
 const ability=rand?.ability||(row&&Object.values(base.abilities||{}).includes(row[1])?row[1]:pickAbility(base));
 let item=stone||rand?.item||row?.[2]||(defensive?'Leftovers':role==='physical'||role==='special'?'Life Orb':'Assault Vest');
 if(!stone){const req=base.requiredItem||base.requiredItems?.[0];if(req)item=req;if(item==='Assault Vest'&&!row&&!rand)item='Leftovers';}
 if(!stone&&(isOtherGimmickItem(dex.items.get(item))||isMegaEquivalentItem(dex.items.get(item))))item='Leftovers';
 if(!dex.items.get(item).exists)item=stone||'Leftovers';
 const preferred=(row?.[5]||'').split('|').filter(Boolean).filter(m=>pool.has(moveId(m))&&dex.moves.get(m).exists&&!isOtherGimmickMove(dex.moves.get(m)));
 if(mega&&form.requiredMove&&pool.has(moveId(form.requiredMove))&&!preferred.includes(form.requiredMove))preferred.unshift(form.requiredMove);
 let moves=rand?.moves||generatedMoves(dex,form,pool,category,defensive,preferred);
 if(form.id==='persianmega'){
  const coverage=['Play Rough','Aerial Ace','Gunk Shot','Seed Bomb'].find(n=>pool.has(moveId(n))&&dex.moves.get(n).exists);
  if(!coverage)throw Error('No legal replacement for Mega Persian Fake Out');
  moves=['Double-Edge','Knock Off','U-turn',coverage];
 }
 if(!custom&&!rand){
  // Fallback for species with no suitable historical role. Never fill with orphaned combo moves.
  const effective=mega?form.abilities[0]:ability;
  const safe=names=>coherentMoves(dex,names,effective,item,form.types);
  if(!safe(moves)){
   const deps=new Set(['dreameater','nightmare','sleeptalk','snore','spitup','swallow','recycle','belch','naturalgift','fling','focuspunch','lastresort','storedpower','powertrip','auroraveil','solarbeam','solarblade','weatherball','rest','celebrate','holdhands','happyhour','terablast']);
   if(!stone&&(['Assault Vest','Choice Band','Choice Specs','Choice Scarf','Light Clay','Chesto Berry','Flame Orb','Toxic Orb'].includes(item)))item=defensive?'Leftovers':'Life Orb';
   let clean=moves.filter(m=>!deps.has(id(m)));
   const legalPool=new Set([...pool].filter(m=>!deps.has(m)));
   clean=generatedMoves(dex,form,legalPool,category,defensive,clean);
   if(clean.length&&safe(clean))moves=clean;
   else if(clean.length){const attacks=clean.filter(n=>dex.moves.get(n).category!=='Status');if(attacks.length)moves=generatedMoves(dex,form,new Set([...legalPool].filter(n=>dex.moves.get(n).category!=='Status')),category,false,attacks);else moves=clean;}
  }
 }
 if(item==='Assault Vest'){const attacks=moves.filter(m=>dex.moves.get(m).category!=='Status');if(attacks.length<4)item='Leftovers';else moves=attacks;}
 if(!moves.length||!ability)return null;
 const ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
 if(moves.every(m=>dex.moves.get(m).category!=='Physical'))ivs.atk=0;
 if(moves.some(m=>moveId(m)==='gyroball')||nature==='Brave'||nature==='Quiet')ivs.spe=0;
 // Hidden Power variants need legal IVs. Omit custom IV line and let the simulator derive them from the move.
 const set={species:base.name,item,ability,nature,evs:{...EV[role]},moves,level:100};
 if(id(base.baseSpecies||base.name)==='meowstic')set.gender=base.id==='meowsticf'?'F':'M';
 if(id(base.baseSpecies||base.name)==='indeedee')set.gender=base.id==='indeedeef'?'F':'M';
 if(!moves.some(m=>moveId(m)==='hiddenpower'))set.ivs=ivs;
 return refinePreset(dex,{id:form.id,num:form.num,label:form.name,base:base.name,family:id(base.baseSpecies||base.name),mega,megaAbility:mega?form.abilities[0]:null,curated:!!row||!!rand||!!johtoBatchPresets[form.id],source:custom?(pendingBalance.has(base.name)?'Approved design · competitive playtest pending':'Approved custom Mega build'):rand?.source|| (row?'Arena curated fallback':'Arena fallback (no compatible Randbats role)'),sourceRole:rand?.sourceRole||null,role,types:form.types,set},form,pool,'singles');
}
const unevolvedRows=new Map([["Pikachu","Light Ball","Lightning Rod","Jolly","physical",["Volt Tackle","Knock Off","Quick Attack","Fake Out"],["Volt Tackle","Fake Out","Nuzzle","Protect"]],["Clamperl","Deep Sea Tooth","Shell Armor","Modest","bulkySpecial",["Shell Smash","Surf","Ice Beam","Substitute"],["Shell Smash","Muddy Water","Ice Beam","Protect"]],["Chansey","Eviolite","Natural Cure","Bold","physicalwall",["Seismic Toss","Soft-Boiled","Thunder Wave","Stealth Rock"],["Seismic Toss","Soft-Boiled","Thunder Wave","Helping Hand"]],["Porygon2","Eviolite","Download","Relaxed","physicalwall",["Tri Attack","Ice Beam","Recover","Thunder Wave"],["Tri Attack","Ice Beam","Recover","Trick Room"]],["Dusclops","Eviolite","Pressure","Relaxed","physicalwall",["Night Shade","Will-O-Wisp","Pain Split","Haze"],["Night Shade","Will-O-Wisp","Pain Split","Trick Room"]],["Clefairy","Eviolite","Magic Guard","Bold","physicalwall",["Moonblast","Soft-Boiled","Knock Off","Thunder Wave"],["Moonblast","Follow Me","Helping Hand","Protect"],"Friend Guard"],["Murkrow","Eviolite","Prankster","Calm","specialwall",["Foul Play","Roost","Thunder Wave","Taunt"],["Foul Play","Tailwind","Haze","Taunt"]],["Gligar","Eviolite","Immunity","Impish","physicalwall",["Earthquake","Roost","Knock Off","U-turn"],["Earthquake","Knock Off","Tailwind","Protect"]],["Rhydon","Eviolite","Lightning Rod","Adamant","bulkyPhysical",["Earthquake","Stone Edge","Megahorn","Stealth Rock"],["High Horsepower","Rock Slide","Megahorn","Protect"]],["Bisharp","Eviolite","Defiant","Adamant","bulkyPhysical",["Iron Head","Knock Off","Sucker Punch","Swords Dance"],["Iron Head","Knock Off","Sucker Punch","Protect"]],["Duraludon","Eviolite","Light Metal","Bold","physicalwall",["Flash Cannon","Draco Meteor","Body Press","Stealth Rock"],["Flash Cannon","Draco Meteor","Body Press","Protect"],"Stalwart"],["Corsola-Galar","Eviolite","Cursed Body","Bold","physicalwall",["Night Shade","Strength Sap","Will-O-Wisp","Stealth Rock"],["Night Shade","Strength Sap","Will-O-Wisp","Protect"]],["Tangela","Eviolite","Regenerator","Bold","physicalwall",["Giga Drain","Knock Off","Sleep Powder","Synthesis"],["Giga Drain","Rage Powder","Sleep Powder","Protect"]],["Ferroseed","Eviolite","Iron Barbs","Relaxed","physicalwall",["Gyro Ball","Leech Seed","Knock Off","Spikes"],["Gyro Ball","Leech Seed","Knock Off","Protect"]],["Gurdurr","Eviolite","Guts","Adamant","bulkyPhysical",["Drain Punch","Mach Punch","Knock Off","Bulk Up"],["Drain Punch","Mach Punch","Knock Off","Protect"]],["Golbat","Eviolite","Infiltrator","Impish","physicalwall",["Brave Bird","Roost","U-turn","Toxic"],["Brave Bird","Roost","Tailwind","Protect"]],["Scyther","Eviolite","Technician","Jolly","physical",["Dual Wingbeat","U-turn","Knock Off","Roost"],["Dual Wingbeat","U-turn","Knock Off","Protect"]],["Piloswine","Eviolite","Thick Fat","Adamant","bulkyPhysical",["Earthquake","Icicle Crash","Ice Shard","Stealth Rock"],["High Horsepower","Icicle Crash","Ice Shard","Protect"]],["Ursaring","Eviolite","Guts","Careful","specialwall",["Bulk Up","Body Slam","Earthquake","Crunch"],["Bulk Up","Body Slam","High Horsepower","Protect"]],["Dipplin","Eviolite","Sticky Hold","Bold","physicalwall",["Dragon Pulse","Giga Drain","Recover","Dragon Tail"],["Dragon Pulse","Pollen Puff","Recover","Syrup Bomb"]],["Dunsparce","Eviolite","Serene Grace","Careful","specialwall",["Body Slam","Coil","Earthquake","Roost"],["Body Slam","Coil","High Horsepower","Protect"]],["Girafarig","Eviolite","Sap Sipper","Timid","special",["Hyper Voice","Nasty Plot","Psyshock","Thunderbolt"],["Hyper Voice","Nasty Plot","Psyshock","Protect"]],["Misdreavus","Eviolite","Levitate","Bold","physicalwall",["Calm Mind","Draining Kiss","Shadow Ball","Will-O-Wisp"],["Calm Mind","Shadow Ball","Will-O-Wisp","Protect"]],["Qwilfish-Hisui","Eviolite","Intimidate","Impish","physicalwall",["Crunch","Gunk Shot","Spikes","Taunt"],["Crunch","Gunk Shot","Icy Wind","Protect"]],["Stantler","Eviolite","Intimidate","Adamant","bulkyPhysical",["Body Slam","Earthquake","Throat Chop","Thunder Wave"],["Body Slam","High Horsepower","Thunder Wave","Protect"]],["Vigoroth","Eviolite","Vital Spirit","Careful","specialwall",["Body Slam","Bulk Up","Knock Off","Slack Off"],["Body Slam","Encore","Icy Wind","Knock Off"]],["Electabuzz","Eviolite","Static","Calm","specialwall",["Thunderbolt","Volt Switch","Thunder Wave","Taunt"],["Electroweb","Follow Me","Thunderbolt","Protect"]],["Magmar","Eviolite","Flame Body","Calm","specialwall",["Flamethrower","Focus Blast","Will-O-Wisp","Taunt"],["Follow Me","Heat Wave","Will-O-Wisp","Protect"]]].map(row=>[id(row[0]),row]));
function unevolvedPreset(Dex,dex,base,format='singles'){
 const row=unevolvedRows.get(base.id);if(!row)return null;
 const [,item,ability,nature,role,singles,doubles,doubleAbility]=row;
 const selectedAbility=format==='doubles'&&doubleAbility?doubleAbility:ability;
 const pool=poolFor(Dex,base);
 const preferred=(format==='doubles'?doubles:singles).filter(n=>pool.has(moveId(n))&&dex.moves.get(n).exists&&!isOtherGimmickMove(dex.moves.get(n)));
 const category=role==='physical'||role==='bulkyPhysical'?'Physical':'Special';
 const moves=generatedMoves(dex,base,pool,category,role.endsWith('wall'),preferred);
 if(!dex.items.get(item).exists||!Object.values(base.abilities||{}).includes(selectedAbility)||moves.length!==4)throw Error('Invalid item-dependent build: '+base.name);
 const ivs={hp:31,atk:moves.some(n=>dex.moves.get(n).category==='Physical')?31:0,def:31,spa:31,spd:31,spe:moves.some(n=>['gyroball','trickroom'].includes(id(n)))||nature==='Relaxed'?0:31};
 return {id:base.id,num:base.num,label:base.name,base:base.name,family:id(base.baseSpecies||base.name),mega:false,megaAbility:null,curated:true,source:'Arena item-dependent competitive exception',role,types:base.types,set:{species:base.name,item,ability:selectedAbility,nature,evs:base.id==='ursaring'?{hp:252,spd:252,atk:4}:{...EV[role]},moves,level:100,ivs}};
}
export function buildCatalog(Dex,dex){
 const list=[];
 for(const s of normalSpecies(Dex)){const p=s.evos?.length?unevolvedPreset(Dex,dex,s):createPreset(Dex,dex,s,s);if(p)list.push(p);}
 for(const m of customMegas){if(['Darmanitan-Zen','Darmanitan-Galar-Zen','Meloetta-Pirouette','Aegislash-Blade'].includes(m.base)||lateBattleStates.has(m.base))continue;const p=createPreset(Dex,dex,m.base.startsWith('Sawsbuck-')?dex.species.get(m.base):Dex.species.get(m.base),dex.species.get(m.name),m.stone);if(p)list.push(p);}
 for(const upstream of officialMegas(Dex)){const s=dex.species.get(upstream.id);const p=createPreset(Dex,dex,Dex.species.get(megaBase(s)),s,s.requiredItem||s.requiredItems?.[0]||'',true);if(p)list.push(p);}
 return list.map(p=>({...applyReviewedSet(p,reviewedSingles),bst:Object.values(dex.species.get(p.label).baseStats).reduce((sum,n)=>sum+n,0),restrictedLegendary:(Dex.species.get(p.family).tags||[]).includes('Restricted Legendary'),legendary:(Dex.species.get(p.family).tags||[]).some(t=>t==='Restricted Legendary'||t==='Sub-Legendary'||t==='Legendary'),mythical:(Dex.species.get(p.family).tags||[]).includes('Mythical')})).sort((a,b)=>a.num-b.num||Number(a.mega)-Number(b.mega)||a.label.localeCompare(b.label));
}
export function randomTeam(catalog,size=6,rng=Math.random,selectedMegaId=null,{rarityWeighted=false}={}){
 const pick=xs=>pickSpeciesFirst(xs,rng,rarityWeighted?bstAppearanceWeight:null);
 const megas=catalog.filter(p=>p.mega),mega=selectedMegaId===null?pick(megas):megas.find(p=>p.id===selectedMegaId);
 if(!mega)throw Error('Choose an available Mega Evolution.');
 if(!Number.isInteger(size)||size<1||size>6)throw Error('Team size must be 1–6.');
 const used=new Set([mega.family||id(mega.base)]),team=[mega.set];
 // Do not repeat species or add a second Mega Stone. Keep initial Mega lead to ensure it can be tested.
 const regular=catalog.filter(p=>!p.mega&&!used.has(p.family||id(p.base)));
 while(team.length<size){const candidates=regular.filter(p=>!used.has(p.family||id(p.base)));if(!candidates.length)throw Error('Insufficient regular Pokémon');const p=pick(candidates);team.push(p.set);used.add(p.family||id(p.base));}
 return team.map(s=>({...s,moves:[...s.moves],evs:{...s.evs},...(s.ivs?{ivs:{...s.ivs}}:{})}));
}

// Focused playtests use the approved setup partnership. Preserve the other
// random teammates and one-Mega constraint; Amoonguss always starts in slot B.
export function focusedTestTeam(catalog,size,rng,megaId,format='singles'){
 if(format==='doubles'&&megaId==='marowakmega'&&size===6){
  const focus=catalog.find(p=>p.mega&&p.id===megaId);
  if(!focus)throw Error('Choose an available Mega Evolution.');
  return marowakRoomTeam(focus.set);
 }
 const team=randomTeam(catalog,size,rng,megaId);
 if(format!=='doubles'||megaId!=='butterfreemega')return team;
 if(size<2)throw Error('Butterfree doubles playtest requires a partner.');
 const partner=catalog.find(p=>p.id==='amoonguss'&&!p.mega);
 if(!partner)throw Error('Amoonguss is unavailable.');
 const support={...partner.set,ability:'Regenerator',item:'Rocky Helmet',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Rage Powder','Spore','Pollen Puff','Protect'],level:100};
 const rest=team.slice(1),existing=rest.findIndex(s=>id(s.species)==='amoonguss');
 if(existing>=0)rest.splice(existing,1);else rest.shift();
 return [team[0],support,...rest];
}

// Trainer opponents use the same evolution eligibility rules as players.
export function trainerPreset(Dex,dex,catalog,species){
 const base=Dex.species.get(species);
 if(!base.exists||isMegaForm(base)||isPrimalEquivalent(base)||isOtherGimmickForm(base)||base.battleOnly||!eligibleEvolution(base))return null;
 const found=catalog.find(p=>!p.mega&&p.id===base.id);
 if(found)return found;
 if(base.evos?.length)return unevolvedPreset(Dex,dex,base);
 return createPreset(Dex,dex,base,base);
}

function applyReviewedSet(preset,reviewed){
 const entry=reviewed[preset.id];
 if(!entry)return preset;
 const {set}=entry;
 return {...preset,...entry,set:{...set,moves:[...set.moves],evs:{...set.evs},...(set.ivs?{ivs:{...set.ivs}}:{})},source:'League V2 matched preset review'};
}

export function doublesCatalog(Dex,dex,catalog,{roleAware=true}={}){
 return catalog.map(p=>{
  if(johtoBatchPresets[p.id])return refinePreset(dex,p,dex.species.get(p.label),poolFor(Dex,Dex.species.get(p.set.species)),'doubles');
  if(reviewedDoubles[p.id])return applyReviewedSet(p,reviewedDoubles);
  if(p.id==='electrodemega'){
   const set={...p.set,moves:['Thunderbolt','Volt Switch','Explosion','Protect']};
   return {...p,set,source:'Approved League V2 Electrode doubles retest'};
  }
  if(p.id==='absolmegaz'){
   const set={...p.set,moves:['Close Combat','Protect','Sucker Punch','Night Slash']};
   return {...p,set,role:'physical',source:'Approved League V2 Absol Z doubles retest'};
  }
  if(p.id==='absolmega'){
   const set={...p.set,ability:'Justified',nature:'Jolly',evs:{atk:252,spe:252,spd:4},moves:['Sucker Punch','Superpower','Protect','Knock Off']};
   return {...p,set,role:'physical',source:'Approved League V2 Absol doubles retest'};
  }
  if(p.id==='chimechomega'){
   const set={...p.set,ability:'Levitate',nature:'Timid',evs:{spa:252,spe:252,spd:4},moves:['Helping Hand','Icy Wind','Dazzling Gleam','Psyshock']};
   return {...p,set,role:'special',source:'Approved League V2 Chimecho doubles retest'};
  }
  if(p.id==='banettemega'){
   const set={...p.set,ability:'Frisk',nature:'Jolly',evs:{atk:252,spe:252,spd:4},moves:['Gunk Shot','Poltergeist','Protect','Will-O-Wisp']};
   return {...p,set,role:'physical',source:'Approved League V2 Banette doubles retest'};
  }
  if(p.id==='medichammega'){
   const set={...p.set,ability:'Pure Power',nature:'Jolly',evs:{atk:252,spe:252,spd:4},moves:['Protect','Zen Headbutt','Fake Out','Close Combat']};
   return {...p,set,role:'physical',source:'Approved League V2 Medicham doubles retest'};
  }
  if(p.id==='sableyemega'){
   const set={...p.set,ability:'Prankster',nature:'Bold',evs:{hp:252,def:252,spd:4},moves:['Fake Out','Thunder Wave','Foul Play','Will-O-Wisp']};
   return {...p,set,role:'physicalwall',source:'Approved League V2 Sableye doubles retest'};
  }
  if(p.id==='gardevoirmega'){
   const set={...p.set,ability:'Trace',nature:'Timid',evs:{spa:252,spe:252,spd:4},moves:['Protect','Focus Blast','Hyper Voice','Psyshock']};
   return {...p,set,role:'special',source:'Approved League V2 Gardevoir doubles retest'};
  }
  if(p.id==='swampertmega'){
   const set={...p.set,ability:'Torrent',nature:'Jolly',evs:{atk:252,spe:252,spd:4},moves:['Waterfall','High Horsepower','Ice Punch','Protect']};
   return {...p,set,role:'physical',source:'Approved League V2 Swampert doubles retest'};
  }
  if(p.id==='blazikenmega'){
   const set={...p.set,moves:['Knock Off','Protect','Flare Blitz','High Jump Kick']};
   return {...p,set,role:'physical',source:'League V2 Blaziken doubles baseline'};
  }
  if(p.id==='sceptilemega'){
   const set={...p.set,ability:'Overgrow',nature:'Timid',evs:{spa:252,spe:252,spd:4},moves:['Dragon Pulse','Focus Blast','Energy Ball','Protect']};
   return {...p,set,role:'special',source:'Approved League V2 Sceptile doubles retest'};
  }
  if(p.id==='tyranitarmega'){
   const set={...p.set,ability:'Sand Stream',nature:'Adamant',evs:{hp:252,atk:252,spd:4},moves:['High Horsepower','Protect','Rock Slide','Crunch']};
   return {...p,set,role:'bulkyPhysical',source:'Approved League V2 Tyranitar doubles retest'};
  }
  if(p.id==='skarmorymega'){
   const set={...p.set,moves:['Brave Bird','Protect','Roost','Tailwind']};
   return {...p,set,role:'bulkyPhysical',source:'Approved League V2 Skarmory doubles retest'};
  }
  if(p.id==='heracrossmega'){
   const set={...p.set,ability:'Guts',nature:'Adamant',evs:{atk:252,spe:252,spd:4},moves:['Close Combat','Protect','Pin Missile','Rock Blast']};
   return {...p,set,role:'physical',source:'Approved League V2 Heracross doubles retest'};
  }
  if(p.id==='scizormega'){
   const set={...p.set,ability:'Technician',nature:'Adamant',evs:{hp:252,atk:252,spd:4},moves:['Bullet Punch','Tailwind','U-turn','Protect']};
   return {...p,set,role:'bulkyPhysical',source:'Approved League V2 Scizor doubles retest'};
  }
  if(p.id==='ampharosmega'){
   const set={...p.set,moves:['Electroweb','Protect','Dragon Pulse','Volt Switch']};
   return {...p,set,role:'bulkySpecial',source:'Approved League V2 Ampharos doubles retest'};
  }
  if(p.id==='feraligatrmega'){
   const set={...p.set,nature:'Jolly',evs:{atk:252,spe:252,spd:4},moves:['Ice Punch','Liquidation','Crunch','Protect']};
   return {...p,set,role:'physical',source:'League V2 Feraligatr approved doubles retest'};
  }
  if(p.id==='meganiummega'){
   return {...p,role:'bulkySpecial',source:'Approved League V2 Meganium solar support retest',set:{...p.set,ability:'Overgrow',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Solar Beam','Weather Ball','Helping Hand','Protect']}};
  }
  if(p.id==='altariamega'){
   return {...p,role:'bulkySpecial',source:'Approved League V2 Altaria Pixilate offense retest',set:{...p.set,ability:'Natural Cure',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Hyper Voice','Flamethrower','Tailwind','Protect']}};
  }
  if(p.id==='aggronmega'){
   return {...p,role:'specialwall',source:'Approved League V2 Aggron Body Press retest',set:{...p.set,ability:'Sturdy',nature:'Careful',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Heavy Slam','Protect','High Horsepower','Body Press']}};
  }
  if(p.id==='emboarmega'){
   return {...p,role:'bulkyPhysical',source:'Approved League V2 Emboar sustain retest',set:{...p.set,ability:'Reckless',nature:'Adamant',evs:{hp:252,atk:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Drain Punch','Flare Blitz','High Horsepower','Protect']}};
  }
  if(p.id==='froslassmega'){
   return {...p,role:'special',source:'Approved League V2 Froslass snow offense retest',set:{...p.set,ability:'Cursed Body',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Blizzard','Shadow Ball','Icy Wind','Protect']}};
  }
  if(p.id==='dragonitemega'){
   return {...p,role:'bulkySpecial',source:'Approved League V2 Dragonite special Tailwind retest',set:{...p.set,ability:'Inner Focus',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Dragon Pulse','Heat Wave','Tailwind','Protect']}};
  }
  if(p.id==='drampamega'){
   return {...p,role:'bulkySpecial',source:'Approved League V2 Drampa spread offense retest',set:{...p.set,ability:'Berserk',nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Dragon Pulse','Heat Wave','Hyper Voice','Protect']}};
  }
  if(p.id==='steelixmega'){
   return {...p,role:'specialwall',source:'Approved League V2 Steelix Sand Force retest',set:{...p.set,ability:'Sturdy',nature:'Sassy',evs:{hp:252,spd:252,atk:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:0},moves:['Heavy Slam','High Horsepower','Wide Guard','Protect']}};
  }
  if(p.id==='cameruptmega'){
   return {...p,role:'specialwall',source:'Approved League V2 Camerupt Storm Drain retest',set:{...p.set,ability:'Solid Rock',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Earth Power','Heat Wave','Protect','Will-O-Wisp']}};
  }
  if(p.id==='meowsticmmega'){
   return {...p,role:'special',source:'Approved League V2 male Meowstic doubles retest',set:{...p.set,ability:'Prankster',nature:'Timid',gender:'M',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},moves:['Psychic','Shadow Ball','Fake Out','Protect']}};
  }
  if(p.id==='dragalgemega'){
   // Approved exact Doubles build from the paired Cresselia retest.
   return {...p,role:'bulkySpecial',source:'Approved League V2 Dragalge doubles retest',set:{...p.set,ability:'Adaptability',nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Dragon Pulse','Sludge Bomb','Flip Turn','Protect']}};
  }
  if(p.id==='slowbromega'){
   // Exact paired retest build approved after 100 battles.
   return {...p,role:'bulkySpecial',source:'Approved League V2 Slowbro doubles retest',set:{...p.set,ability:'Regenerator',nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Muddy Water','Psyshock','Trick Room','Protect']}};
  }
  if(p.id==='farfetchdmega'){
   return {...p,source:'Approved custom Mega build · initial doubles playtest',set:{...p.set,moves:['Aerial Ace','Sacred Sword','Bitter Blade','Protect']}};
  }
  const base=Dex.species.get(p.set.species),form=dex.species.get(p.label),pool=new Set(poolFor(Dex,base));
  if(base.id==='rayquaza'&&!p.mega)pool.delete('dragonascent');
  if(!p.mega&&base.evos?.length)return unevolvedPreset(Dex,dex,base,'doubles');
  const custom=customMegas.some(m=>id(m.name)===form.id),stone=p.mega?form.requiredItem||form.requiredItems?.[0]||'':'';
  const rand=custom?null:randbatsBuild(dex,base,form,pool,{stone,mega:p.mega,preferred:p.set.moves,doubles:true,roleAware:roleAware&&!protectedDoubles.has(p.id)});
  if(rand){
   const nature={physical:'Jolly',special:'Timid',bulkyPhysical:'Adamant',bulkySpecial:'Modest',physicalwall:'Bold',specialwall:'Careful',fastSupport:'Timid'}[rand.role];
   // Drought halves Hurricane accuracy; preserve reliable Flying STAB for Mega Charizard Y only.
   const moves=p.id==='charizardmegay'?rand.moves.map(m=>id(m)==='hurricane'?'Air Slash':m):rand.moves;
   const set={...p.set,ability:rand.ability,item:rand.item,moves,nature,evs:{...EV[rand.role]}};
   delete set.ivs;if(!set.moves.some(m=>moveId(m)==='hiddenpower'))set.ivs={hp:31,atk:set.moves.some(m=>dex.moves.get(m).category==='Physical')?31:0,def:31,spa:31,spd:31,spe:set.moves.some(m=>id(m)==='trickroom')?0:31};
   const reviewed=refinePreset(dex,{...p,set,role:rand.role,source:rand.source,sourceRole:rand.sourceRole},form,pool,'doubles');
   return roleAware?finalizeDoublesReview(dex,reviewed,form,pool):reviewed;
  }
  // No official doubles role: preserve the singles build or adapt one move into
  // Protect, without altering the original build or introducing illegal combos.
  const set={...p.set,moves:[...p.set.moves],evs:{...p.set.evs},...(p.set.ivs?{ivs:{...p.set.ivs}}:{})};
  const ability=p.megaAbility||set.ability,formTypes=form.types;
  if(pool.has('protect')&&!set.moves.some(m=>['protect','detect'].includes(id(m)))&&!['Choice Band','Choice Specs','Choice Scarf','Assault Vest'].includes(set.item)&&set.moves.length>=3){
   const priorities=['stealthrock','spikes','toxicspikes','stickyweb','defog','substitute','toxic','rest','swordsdance','nastyplot','calmmind','dragondance'];
   const indices=set.moves.map((m,i)=>({i,m:dex.moves.get(m)})).filter(x=>id(x.m.name)!==id(form.requiredMove||'')).sort((a,b)=>(priorities.includes(b.m.id)?2:b.m.category==='Status'?1:0)-(priorities.includes(a.m.id)?2:a.m.category==='Status'?1:0)||a.m.basePower-b.m.basePower);
   for(const {i} of indices){const moves=set.moves.map((m,j)=>j===i?'Protect':m);if(moves.some(m=>dex.moves.get(m).category!=='Status')&&coherentMoves(dex,moves,ability,set.item,formTypes)){set.moves=moves;break;}}
  }
  // Explicit approved doubles sets retain signature utility rather than
  // letting automatic Protect insertion remove Spore or Fake Out.
  if(p.id==='wigglytuffmega')set.moves=['Hyper Voice','Dazzling Gleam','Recover','Protect'];
  if(p.id==='nidokingmega')set.moves=['Earth Power','Sludge Bomb','Ice Beam','Protect'];
  if(p.id==='nidoqueenmega')set.moves=['Earth Power','Sludge Bomb','Protect','Helping Hand'];
  if(p.id==='sandslashmega'){
   set.moves=['Earthquake','Body Press','Gyro Ball','Protect'];
   // Minimize Speed to support Gyro Ball while retaining the physical bulk spread.
   set.nature='Relaxed';set.ivs={...(set.ivs||{hp:31,atk:31,def:31,spa:31,spd:31}),spe:0};
  }
  if(p.id==='arbokmega')set.moves=['Gunk Shot','Crunch','Protect','Glare'];
  if(p.id==='raticatemega')set.moves=['Crunch','Psychic Fangs','Protect','Ice Fang'];
  if(p.id==='butterfreemega')set.moves=['Quiver Dance','Bug Buzz','Psychic','Protect'];
  if(p.id==='vileplumemega')set.moves=['Giga Drain','Sludge Bomb','Strength Sap','Protect'];
  if(p.id==='parasectmega'){
   set.moves=['Spore','Poltergeist','Strength Sap','Protect'];
   set.nature='Sassy';set.evs={hp:252,atk:4,spd:252};set.ivs={...set.ivs,spe:0};
  }
  if(p.id==='persianmega')set.moves=['Double-Edge','Knock Off','Fake Out','Protect'];
  if(p.id==='golduckmega')set.moves=['Muddy Water','Psychic','Ice Beam','Protect'];
  if(p.id==='arcaninemega')set.moves=['Flare Blitz','Extreme Speed','Crunch','Protect'];
  if(p.id==='poliwrathmega')set.moves=['Drain Punch','Liquidation','Protect','Encore'];
  const adapted=refinePreset(dex,{...p,set,source:'Arena doubles adaptation · '+p.source},form,pool,'doubles');
  return roleAware?finalizeDoublesReview(dex,reviewDoublesFallback(dex,adapted,p,form,pool),form,pool):adapted;
 });
}
