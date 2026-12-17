// Post-selection competitive review. Historical Randbats pools are useful
// move sources, but their level-scaled roles aren't level-100 EV spreads.
// Only default presets are adjusted; imported/locked player teams are untouched.
import {id,isOtherGimmickMove} from './roster.js';
import {coherentMoves} from './randbats.js';
const utility=new Set(['uturn','voltswitch','flipturn','rapidspin','mortalspin','knockoff','fakeout','nuzzle','icywind','electroweb','snarl','chillingwater','foulplay','bodypress','seismictoss','nightshade','superfang','naturesmadness','ruination','counter','mirrorcoat','metalburst','endeavor','finalgambit']);
const hazards=new Set(['stealthrock','spikes','toxicspikes','stickyweb']);
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','strengthsap','milkdrink','synthesis','moonlight','morningsun','healorder','wish']);
const physSetup=new Set(['dragondance','swordsdance','bulkup','coil','bellydrum','shiftgear','victorydance','curse']);
const specSetup=new Set(['calmmind','nastyplot','quiverdance','tailglow','geomancy','takeheart']);
const excluded=new Set(['struggle','explosion','selfdestruct','mistyexplosion','mindblown','steelbeam','hyperbeam','gigaimpact','focuspunch','lastresort','belch','fling','naturalgift','dreameater','storedpower','powertrip','spitup','recharge','terablast','synchronoise','present','bide','skyattack','meteorbeam','electroshot','solarbeam','solarblade','weatherball','futuresight','doomdesire','snore','dream eater','hiddenpower']);
const attack=m=>m.category==='Physical'||m.category==='Special';
const stat=m=>m.category==='Physical'?'atk':'spa';
const direct=m=>attack(m)&&!utility.has(m.id);
const speedAbilities=new Set(['unburden','speedboost','swiftswim','chlorophyll','sandrush','slushrush','surgesurfer']);
export function effectiveMoveType(m,form,item,ability){
 const a=id(ability);
 if(m.id==='judgment'&&a==='multitype'&&item.onPlate)return item.onPlate;
 if(m.id==='multiattack'&&a==='rkssystem'&&item.onMemory)return item.onMemory;
 if(m.type==='Normal')return ({aerilate:'Flying',pixilate:'Fairy',refrigerate:'Ice',galvanize:'Electric'})[a]||m.type;
 return m.type;
}
export const johtoBatchPresets={
 "ironjugulismega": {"ability":"Quark Drive","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Dark Pulse","Hurricane","Earth Power","Dragon Pulse"],"doubles":["Dark Pulse","Air Slash","Tailwind","Protect"]},
 "ironmothmega": {"ability":"Quark Drive","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Fiery Dance","Sludge Wave","Energy Ball","Morning Sun"],"doubles":["Heat Wave","Acid Spray","Sunny Day","Protect"]},
 "ironthornsmega": {"ability":"Quark Drive","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Stone Edge","Wild Charge","Earthquake","Dragon Dance"],"doubles":["Rock Slide","Thunder Punch","Ice Punch","Protect"],"doublesEvs":{"hp":252,"atk":252,"spd":4},"doublesRole":"bulkyPhysical"},
 "gholdengomega": {"ability":"Good as Gold","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Make It Rain","Shadow Ball","Thunderbolt","Nasty Plot"],"doubles":["Make It Rain","Shadow Ball","Thunderbolt","Protect"]},
 "wochienmega": {"ability":"Tablets of Ruin","nature":"Calm","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Giga Drain","Ruination","Leech Seed","Protect"],"doubles":["Giga Drain","Snarl","Leech Seed","Protect"],"doublesRole":"specialwall"},
 "chienpaomega": {"ability":"Sword of Ruin","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Icicle Crash","Crunch","Sacred Sword","Swords Dance"],"doubles":["Icicle Crash","Sucker Punch","Sacred Sword","Protect"]},
 "tinglumega": {"ability":"Vessel of Ruin","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Earthquake","Ruination","Stealth Rock","Whirlwind"],"doubles":["Stomping Tantrum","Throat Chop","Ruination","Protect"],"doublesRole":"specialwall"},
 "chiyumega": {"ability":"Beads of Ruin","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Flamethrower","Dark Pulse","Nasty Plot","Psychic"],"doubles":["Heat Wave","Dark Pulse","Nasty Plot","Protect"]},
 "roaringmoonmega": {"ability":"Protosynthesis","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Dragon Claw","Knock Off","Earthquake","Dragon Dance"],"doubles":["Dragon Claw","Knock Off","Tailwind","Protect"]},
 "ironvaliantmega": {"ability":"Quark Drive","nature":"Naive","role":"special","evs":{"atk":128,"spa":128,"spe":252},"singles":["Moonblast","Aura Sphere","Knock Off","Psychic"],"doubles":["Dazzling Gleam","Aura Sphere","Knock Off","Protect"]},
 "koraidonmega": {"ability":"Orichalcum Pulse","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Collision Course","Dragon Claw","Flare Blitz","Swords Dance"],"doubles":["Collision Course","Dragon Claw","Flare Blitz","Protect"]},
 "miraidonmega": {"ability":"Hadron Engine","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Electro Drift","Dragon Pulse","Overheat","Calm Mind"],"doubles":["Electro Drift","Dragon Pulse","Overheat","Protect"]},
 "walkingwakemega": {"ability":"Protosynthesis","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hydro Steam","Draco Meteor","Flamethrower","Flip Turn"],"doubles":["Hydro Steam","Draco Meteor","Flamethrower","Protect"]},
 "ironleavesmega": {"ability":"Quark Drive","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Leaf Blade","Psyblade","Close Combat","Swords Dance"],"doubles":["Leaf Blade","Psyblade","Close Combat","Protect"]},
 "sinistchamega": {"ability":"Hospitality","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Matcha Gotcha","Shadow Ball","Calm Mind","Strength Sap"],"doubles":["Matcha Gotcha","Shadow Ball","Rage Powder","Protect"]},
 "okidogimega": {"ability":"Toxic Chain","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Drain Punch","Gunk Shot","Knock Off","Bulk Up"],"doubles":["Drain Punch","Gunk Shot","Knock Off","Snarl"],"doublesRole":"bulkyPhysical"},
 "munkidorimega": {"ability":"Toxic Chain","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Sludge Bomb","Psychic","Focus Blast","Nasty Plot"],"doubles":["Sludge Wave","Psychic","Focus Blast","Protect"]},
 "terapagosmega": {"ability":"Tera Shift","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Tera Starstorm","Earth Power","Calm Mind","Rest"],"doubles":["Tera Starstorm","Earth Power","Calm Mind","Protect"]},
 "pecharuntmega": {"ability":"Poison Puppeteer","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Malignant Chain","Shadow Ball","Nasty Plot","Parting Shot"],"doubles":["Malignant Chain","Shadow Ball","Parting Shot","Protect"]},
 "hydrapplemega": {"ability":"Regenerator","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Fickle Beam","Giga Drain","Earth Power","Recover"],"doubles":["Fickle Beam","Giga Drain","Earth Power","Protect"]},
 "gougingfiremega": {"ability":"Protosynthesis","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Heat Crash","Dragon Claw","Dragon Dance","Morning Sun"],"doubles":["Heat Crash","Dragon Claw","Dragon Dance","Burning Bulwark"]},
 "ragingboltmega": {"ability":"Protosynthesis","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Thunderclap","Dragon Pulse","Volt Switch"],"doubles":["Thunderbolt","Thunderclap","Dragon Pulse","Protect"]},
 "ironbouldermega": {"ability":"Quark Drive","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Mighty Cleave","Zen Headbutt","Close Combat","Swords Dance"],"doubles":["Mighty Cleave","Zen Headbutt","Close Combat","Protect"]},
 "ironcrownmega": {"ability":"Quark Drive","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Tachyon Cutter","Expanding Force","Focus Blast","Calm Mind"],"doubles":["Tachyon Cutter","Expanding Force","Focus Blast","Protect"]},
 "fezandipitimega": {"ability":"Toxic Chain","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Gunk Shot","Play Rough","Swords Dance","Roost"],"doubles":["Gunk Shot","Play Rough","Icy Wind","Roost"]},
 "ogerponmega": {"ability":"Defiant","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Ivy Cudgel","Knock Off","Superpower","Swords Dance"],"doubles":["Ivy Cudgel","Knock Off","Follow Me","Spiky Shield"]},
 "archaludonmega": {"ability":"Stamina","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Flash Cannon","Draco Meteor","Body Press","Thunderbolt"],"doubles":["Flash Cannon","Dragon Pulse","Thunderbolt","Protect"]},
 "slitherwingmega": {"ability":"Protosynthesis","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["First Impression","Close Combat","U-turn","Flare Blitz"],"doubles":["First Impression","Close Combat","Leech Life","Protect"]},
 "sandyshocksmega": {"ability":"Protosynthesis","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Earth Power","Volt Switch","Spikes"],"doubles":["Thunderbolt","Earth Power","Electroweb","Protect"]},
 "irontreadsmega": {"ability":"Quark Drive","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Earthquake","Iron Head","Rapid Spin","Knock Off"],"doubles":["High Horsepower","Iron Head","Ice Spinner","Protect"]},
 "ironbundlemega": {"ability":"Quark Drive","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hydro Pump","Freeze-Dry","Ice Beam","Encore"],"doubles":["Hydro Pump","Freeze-Dry","Ice Beam","Protect"]},
 "ironhandsmega": {"ability":"Quark Drive","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Close Combat","Thunder Punch","Ice Punch","Swords Dance"],"doubles":["Fake Out","Close Combat","Thunder Punch","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},
 "kingambitmega": {"ability":"Defiant","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Kowtow Cleave","Iron Head","Sucker Punch","Swords Dance"],"doubles":["Kowtow Cleave","Iron Head","Sucker Punch","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},
 "greattuskmega": {"ability":"Protosynthesis","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Headlong Rush","Close Combat","Rapid Spin","Knock Off"],"doubles":["Headlong Rush","Close Combat","Rock Slide","Protect"]},
 "screamtailmega": {"ability":"Protosynthesis","nature":"Timid","role":"fastSupport","evs":{"hp":252,"spe":252,"def":4},"singles":["Dazzling Gleam","Psychic","Wish","Protect"],"doubles":["Dazzling Gleam","Psychic","Thunder Wave","Protect"]},
 "brutebonnetmega": {"ability":"Protosynthesis","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Crunch","Seed Bomb","Sucker Punch","Spore"],"doubles":["Crunch","Seed Bomb","Spore","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},
 "fluttermanemega": {"ability":"Protosynthesis","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Moonblast","Shadow Ball","Mystical Fire","Calm Mind"],"doubles":["Dazzling Gleam","Shadow Ball","Icy Wind","Protect"]},
 "dondozomega": {"ability":"Unaware","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"atk":4},"singles":["Liquidation","Sleep Talk","Curse","Rest"],"doubles":["Liquidation","Order Up","Body Press","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"doublesSpeedIV":0},
 "annihilapemega": {"ability":"Defiant","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"atk":4},"singles":["Rage Fist","Drain Punch","Bulk Up","Taunt"],"doubles":["Rage Fist","Drain Punch","Close Combat","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4}},
 "clodsiremega": {"ability":"Water Absorb","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Earthquake","Recover","Toxic","Stealth Rock"],"doubles":["High Horsepower","Poison Jab","Recover","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"doublesSpeedIV":0,"doublesRole":"bulkyPhysical"},
 "farigirafmega": {"ability":"Armor Tail","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Hyper Voice","Psyshock","Shadow Ball","Calm Mind"],"doubles":["Hyper Voice","Psychic","Trick Room","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "dudunsparcemega": {"ability":"Serene Grace","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Hyper Drill","Earthquake","Coil","Roost"],"doubles":["Hyper Drill","Rock Slide","Coil","Roost"],"doublesNature":"Brave","doublesSpeedIV":0},
 "orthwormmega": {"ability":"Earth Eater","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Iron Defense","Earthquake",["Shed Tail","Stealth Rock","Spikes"]],"doubles":["Body Press",["Iron Head","Heavy Slam"],["High Horsepower","Earthquake","Stomping Tantrum"],"Protect"],"doublesEvs":{"hp":252,"atk":252,"def":4},"doublesNature":"Adamant","doublesRole":"bulkyPhysical"},
 "houndstonemega": {"ability":"Fluffy","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Last Respects",["Body Press","Crunch"],"Will-O-Wisp",["Shadow Sneak","Play Rough"]],"doubles":["Last Respects","Shadow Sneak","Will-O-Wisp","Protect"]},
 "flamigomega": {"ability":"Scrappy","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Brave Bird","Close Combat","U-turn",["Roost","Throat Chop","Liquidation"]],"doubles":["Brave Bird","Close Combat","Tailwind","Protect"]},
 "cetitanmega": {"ability":"Thick Fat","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Ice Spinner",["Liquidation","Aqua Tail","Waterfall"],"Ice Shard",["Earthquake","Stomping Tantrum"]],"doubles":["Ice Spinner",["Liquidation","Aqua Tail","Waterfall"],"Ice Shard","Protect"]},
 "veluzamega": {"ability":"Sharpness","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Aqua Cutter","Psycho Cut","Fillet Away","Aqua Jet"],"doubles":["Aqua Cutter","Psycho Cut","Night Slash","Protect"]},
 "wugtriomega": {"ability":"Gooey","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Triple Dive","Aqua Jet","Throat Chop","Stomping Tantrum"],"doubles":["Triple Dive","Aqua Jet","Sucker Punch","Protect"]},
 "bombirdiermega": {"ability":"Rocky Payload","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Brave Bird","Knock Off","Stone Edge","U-turn"],"doubles":["Brave Bird","Knock Off","Rock Slide","Protect"]},
 "palafinmega": {"ability":"Zero to Hero","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Jet Punch","Flip Turn","Wave Crash","Close Combat"],"doubles":["Jet Punch","Flip Turn","Wave Crash","Protect"]},
 "revavroommega": {"ability":"Filter","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Gunk Shot","Iron Head",["High Horsepower","Stomping Tantrum","Temper Flare","Bulldoze"],"Shift Gear"],"doubles":["Poison Jab","Iron Head","High Horsepower","Protect"]},
 "cyclizarmega": {"ability":"Regenerator","nature":"Jolly","role":"physical","evs":{"hp":252,"spe":252,"atk":4},"singles":["Double-Edge","Dragon Claw","Knock Off","U-turn"],"doubles":["Breaking Swipe","Knock Off","U-turn","Protect"],"singlesEvs":{"atk":252,"spe":252,"spd":4},"doublesEvs":{"hp":252,"spe":252,"atk":4}},
 "toedscruelmega": {"ability":"Mycelium Might","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Earth Power","Giga Drain","Spore","Rapid Spin"],"doubles":["Earth Power","Giga Drain","Spore","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "klawfmega": {"ability":"Anger Shell","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Stone Edge","Rock Slide"],"Knock Off",["High Horsepower","Stomping Tantrum","Brick Break"],["Swords Dance","Stealth Rock"]],"doubles":["Rock Slide","Knock Off",["High Horsepower","Stomping Tantrum","Brick Break"],"Protect"]},
 "rabscamega": {"ability":"Synchronize","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Bug Buzz","Psychic",["Earth Power","Power Gem","Shadow Ball"],["Recover","Calm Mind"]],"doubles":["Bug Buzz","Psychic","Trick Room","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "espathramega": {"ability":"Speed Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Lumina Crash","Dazzling Gleam","Shadow Ball","Calm Mind"],"doubles":["Lumina Crash","Dazzling Gleam",["Helping Hand","Hypnosis","Calm Mind"],"Protect"]},
 "tinkatonmega": {"ability":"Mold Breaker","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Gigaton Hammer","Play Rough","Knock Off","Swords Dance"],"doubles":["Gigaton Hammer","Play Rough","Fake Out","Protect"]},
 "belliboltmega": {"ability":"Electromorphosis","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Parabolic Charge","Acid Spray","Muddy Water","Slack Off"],"doubles":["Thunderbolt",["Muddy Water","Chilling Water","Water Pulse"],["Electroweb","Acid Spray"],"Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "kilowattrelmega": {"ability":"Volt Absorb","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Thunderbolt","Hurricane","Volt Switch","Roost"],"doubles":["Thunderbolt","Hurricane","Tailwind","Protect"]},
 "mabosstiffmega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Crunch","Play Rough",["Psychic Fangs","Fire Fang"],["Trailblaze","Howl","Taunt"]],"doubles":["Crunch","Play Rough",["Helping Hand","Psychic Fangs","Fire Fang"],"Protect"]},
 "grafaiaimega": {"ability":"Prankster","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Poison Jab","Knock Off","Parting Shot",["Encore","Taunt"]],"doubles":["Super Fang","Knock Off","Gunk Shot","Protect"]},
 "brambleghastmega": {"ability":"Wind Rider","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Power Whip",["Poltergeist","Shadow Sneak"],"Rapid Spin",["Strength Sap","Spikes"]],"doubles":["Seed Bomb","Poltergeist","Strength Sap","Protect"]},
 "arbolivamega": {"ability":"Seed Sower","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Energy Ball","Hyper Voice","Earth Power","Strength Sap"],"doubles":[["Energy Ball","Giga Drain"],"Hyper Voice",["Earth Power","Dazzling Gleam"],"Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "squawkabillymega": {"ability":"Intimidate","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Brave Bird",["Double-Edge","Facade","Body Slam"],"U-turn",["Parting Shot","Taunt","Roost"]],"doubles":["Brave Bird",["Double-Edge","Facade","Body Slam"],"Tailwind","Protect"]},
 "garganaclmega": {"ability":"Purifying Salt","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"def":4},"singles":["Salt Cure","Body Press","Iron Defense","Recover"],"doubles":["Salt Cure","Body Press","Recover","Protect"],"doublesNature":"Sassy","doublesSpeedIV":0},
 "armarougemega": {"ability":"Flash Fire","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Armor Cannon","Psychic",["Aura Sphere","Energy Ball"],["Calm Mind","Will-O-Wisp"]],"doubles":["Heat Wave","Psychic","Trick Room","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "ceruledgemega": {"ability":"Flash Fire","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Bitter Blade","Shadow Sneak","Close Combat","Swords Dance"],"doubles":["Bitter Blade","Shadow Sneak","Close Combat","Protect"]},
 "spidopsmega": {"ability":"Stakeout","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"atk":4},"singles":["Sticky Web",["Knock Off","Throat Chop"],"U-turn",["Spikes","First Impression","Circle Throw"]],"doubles":["Leech Life","Knock Off","Pounce","Silk Trap"]},
 "lokixmega": {"ability":"Tinted Lens","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["First Impression","Sucker Punch","U-turn",["Knock Off","Leech Life","Throat Chop"]],"doubles":["Leech Life","First Impression","Knock Off","Protect"]},
 "pawmotmega": {"ability":"Volt Absorb","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Close Combat","Supercell Slam","Mach Punch","Ice Punch"],"doubles":["Close Combat",["Thunder Punch","Wild Charge","Double Shock"],"Fake Out","Protect"]},
 "mausholdmega": {"ability":"Technician","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Population Bomb",["Bite","Crunch"],"Tidy Up",["Play Rough","Encore","Trailblaze"]],"doubles":["Population Bomb",["Bite","Crunch"],"Follow Me","Protect"]},
 "dachsbunmega": {"ability":"Well-Baked Body","nature":"Impish","role":"bulkyPhysical","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Play Rough",["Wish","Rest"],"Protect"],"doubles":["Body Press","Play Rough",["Helping Hand","Yawn","Snarl"],"Protect"]},
 "meowscaradamega": {"ability":"Protean","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Flower Trick","Knock Off","U-turn",["Triple Axel","Play Rough","Low Kick"]],"doubles":["Flower Trick","Knock Off","U-turn","Protect"]},
 "skeledirgemega": {"ability":"Unaware","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Torch Song","Shadow Ball","Slack Off","Will-O-Wisp"],"doubles":["Torch Song","Shadow Ball",["Snarl","Will-O-Wisp"],"Protect"]},
 "quaquavalmega": {"ability":"Moxie","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Aqua Step","Close Combat",["Ice Spinner","Ice Punch"],"Swords Dance"],"doubles":["Aqua Step","Close Combat","Aqua Jet","Protect"]},
 "oinkolognemega": {"ability":"Thick Fat","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Double-Edge","Play Rough","Stomping Tantrum","Curse"],"doubles":[["Body Slam","Double-Edge"],"Play Rough",["Stomping Tantrum","High Horsepower","Seed Bomb"],"Protect"]},
 "oinkolognefmega": {"ability":"Thick Fat","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"atk":4},"singles":["Body Slam","Play Rough","Yawn",["Rest","Protect"]],"doubles":["Body Slam","Play Rough",["Helping Hand","Yawn"],"Protect"]},
 "sneaslermega": {"ability":"Poison Touch","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Close Combat","Dire Claw",["U-turn","Shadow Claw"],["Swords Dance","Fake Out"]],"doubles":["Close Combat","Dire Claw","Fake Out","Protect"]},
 "overqwilmega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Barb Barrage","Poison Jab"],["Crunch","Throat Chop"],["Aqua Jet","Liquidation"],["Spikes","Toxic Spikes"]],"doubles":[["Barb Barrage","Poison Jab"],["Crunch","Throat Chop"],["Liquidation","Aqua Jet"],"Protect"]},
 "enamorusmega": {"ability":"Contrary","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Moonblast","Earth Power",["Mystical Fire","Psychic"],["Sludge Bomb","Grass Knot","Taunt"]],"doubles":["Springtide Storm","Earth Power","Tailwind","Protect"]},
 "enamorustherianmega": {"ability":"Overcoat","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Moonblast","Earth Power",["Mystical Fire","Psychic"],["Calm Mind","Taunt"]],"doubles":[["Springtide Storm","Moonblast"],"Earth Power",["Mystical Fire","Psychic"],"Protect"],"singlesNature":"Modest","singlesSpeedIV":31,"doublesSpeedIV":0},
 "ursalunabloodmoonmega": {"ability":"Mind's Eye","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Blood Moon","Earth Power","Hyper Voice","Moonlight"],"doubles":["Blood Moon","Earth Power","Hyper Voice","Protect"],"singlesNature":"Modest","singlesSpeedIV":31,"doublesSpeedIV":0},
 "wyrdeermega": {"ability":"Intimidate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Shadow Ball",["Thunderbolt","Earth Power","Energy Ball"],["Calm Mind","Thunder Wave"]],"doubles":["Psychic",["Shadow Ball","Energy Ball","Thunderbolt"],"Trick Room","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "kleavormega": {"ability":"Sharpness","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Stone Axe","X-Scissor","Close Combat","U-turn"],"doubles":["Rock Slide","X-Scissor","Stone Axe","Protect"]},
 "ursalunamega": {"ability":"Bulletproof","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Headlong Rush","Earthquake"],["Body Slam","Double-Edge"],"Ice Punch","Swords Dance"],"doubles":["High Horsepower",["Body Slam","Double-Edge"],"Ice Punch","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "basculegionmega": {"ability":"Adaptability","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Wave Crash",["Last Respects","Phantom Force"],"Aqua Jet",["Flip Turn","Crunch"]],"doubles":["Wave Crash","Crunch","Aqua Jet","Protect"],"doublesNature":"Adamant"},
 "basculegionfmega": {"ability":"Adaptability","nature":"Modest","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":[["Hydro Pump","Surf"],"Shadow Ball","Ice Beam",["Flip Turn","Aqua Jet"]],"doubles":[["Muddy Water","Hydro Pump"],"Shadow Ball","Ice Beam","Protect"]},
 "regielekimega": {"ability":"Transistor","nature":"Modest","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Thunderbolt","Volt Switch","Rapid Spin",["Thunder Wave","Electro Ball"]],"doubles":["Thunderbolt","Electroweb",["Volt Switch","Thunder Wave"],"Protect"]},
 "regidragomega": {"ability":"Dragon's Maw","nature":"Modest","role":"bulkySpecial","evs":{"spa":252,"spe":252,"spd":4},"singles":["Dragon Energy","Draco Meteor",["Earth Power","Ancient Power"],["Dragon Pulse","Protect"]],"doubles":["Dragon Energy","Dragon Pulse",["Earth Power","Ancient Power"],"Protect"]},
 "glastriermega": {"ability":"Chilling Neigh","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Icicle Crash","High Horsepower","Close Combat","Swords Dance"],"doubles":["Icicle Crash","High Horsepower","Close Combat","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "spectriermega": {"ability":"Grim Neigh","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Shadow Ball",["Draining Kiss","Dark Pulse","Mud Shot"],"Nasty Plot","Will-O-Wisp"],"doubles":["Shadow Ball",["Draining Kiss","Dark Pulse","Mud Shot"],"Will-O-Wisp","Protect"]},
 "calyrexmega": {"ability":"Unnerve","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Giga Drain","Calm Mind","Leech Seed"],"doubles":["Psychic","Giga Drain",["Pollen Puff","Helping Hand","Calm Mind"],"Protect"]},
 "zacianmega": {"ability":"Intrepid Sword","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Play Rough","Close Combat",["Crunch","Wild Charge"],"Swords Dance"],"doubles":["Play Rough","Close Combat",["Crunch","Wild Charge"],"Protect"]},
 "zamazentamega": {"ability":"Dauntless Shield","nature":"Impish","role":"bulkyPhysical","evs":{"hp":252,"def":252,"spe":4},"singles":["Body Press","Iron Defense","Crunch","Play Rough"],"doubles":["Body Press","Iron Defense",["Wide Guard","Crunch"],"Protect"]},
 "eternatusmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Dynamax Cannon","Sludge Bomb","Toxic","Recover"],"doubles":["Dynamax Cannon","Sludge Bomb","Flamethrower","Protect"]},
 "urshifumega": {"ability":"Unseen Fist","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Wicked Blow","Close Combat","Sucker Punch","U-turn"],"doubles":["Wicked Blow","Close Combat","Sucker Punch","Protect"]},
 "urshifurapidstrikemega": {"ability":"Unseen Fist","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Surging Strikes","Close Combat","Aqua Jet","U-turn"],"doubles":["Surging Strikes","Close Combat","Aqua Jet","Protect"]},
 "zarudemega": {"ability":"Leaf Guard","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Power Whip",["Darkest Lariat","Crunch"],"Drain Punch","Jungle Healing"],"doubles":["Power Whip",["Darkest Lariat","Crunch"],"Drain Punch","Protect"]},
 "copperajahmega": {"ability":"Heavy Metal","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Heavy Slam","Earthquake","Heat Crash","Trick Room"],"doubles":["Heavy Slam","High Horsepower","Heat Crash","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0,"singlesNature":"Careful","singlesEvs":{"hp":252,"spd":252,"atk":4}},
 "dracozoltmega": {"ability":"Volt Absorb","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Bolt Beak","Dragon Claw","Earthquake","Fire Fang"],"doubles":["Bolt Beak","Dragon Claw","High Horsepower","Protect"],"doublesNature":"Adamant","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "arctozoltmega": {"ability":"Slush Rush","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Bolt Beak","Icicle Crash","Freeze-Dry","Trick Room"],"doubles":["Bolt Beak","Icicle Crash","Freeze-Dry","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "dracovishmega": {"ability":"Strong Jaw","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Fishious Rend","Dragon Rush","Crunch","Psychic Fangs"],"doubles":["Fishious Rend","Dragon Rush","Psychic Fangs","Protect"],"doublesNature":"Adamant","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "arctovishmega": {"ability":"Slush Rush","nature":"Naughty","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Fishious Rend","Icicle Crash","Freeze-Dry","Crunch"],"doubles":["Fishious Rend","Icicle Crash","Freeze-Dry","Protect"],"doublesNature":"Naughty","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "dragapultmega": {"ability":"Infiltrator","nature":"Naive","role":"physical","evs":{"atk":252,"spe":252,"spa":4},"singles":["Dragon Darts","Shadow Ball","Flamethrower","U-turn"],"doubles":["Dragon Darts","Shadow Ball","Flamethrower","Protect"],"doublesNature":"Naive","doublesEvs":{"atk":252,"spe":252,"spa":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "obstagoonmega": {"ability":"Guts","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Knock Off","Double-Edge","Obstruct","Close Combat"],"doubles":["Knock Off","Double-Edge","Close Combat","Obstruct"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "perrserkermega": {"ability":"Tough Claws","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Iron Head","Close Combat","Knock Off","Bullet Punch"],"doubles":["Iron Head","Close Combat","Fake Out","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "cursolamega": {"ability":"Weak Armor","nature":"Bold","role":"bulkySpecial","evs":{"hp":252,"def":252,"spa":4},"singles":["Shadow Ball","Power Gem","Earth Power","Strength Sap"],"doubles":["Shadow Ball","Power Gem","Earth Power","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "sirfetchdmega": {"ability":"Scrappy","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Meteor Assault","Leaf Blade","Knock Off","Brave Bird"],"doubles":["Meteor Assault","Leaf Blade","Knock Off","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "mrrimemega": {"ability":"Screen Cleaner","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Ice Beam","Psychic","Focus Blast","Nasty Plot"],"doubles":["Ice Beam","Psychic","Focus Blast","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "runerigusmega": {"ability":"Wandering Spirit","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"atk":4},"singles":["Earthquake","Poltergeist","Will-O-Wisp","Stealth Rock"],"doubles":["Earthquake","Poltergeist","Will-O-Wisp","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "pincurchinmega": {"ability":"Electric Surge","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Sludge Bomb","Recover","Trick Room"],"doubles":["Thunderbolt","Venoshock","Poison Jab","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "frosmothmega": {"ability":"Ice Scales","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Ice Beam","Bug Buzz","Giga Drain","Quiver Dance"],"doubles":["Blizzard","Bug Buzz","Giga Drain","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "stonjournermega": {"ability":"Power Spot","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Stone Edge","Earthquake","Heavy Slam","Body Press"],"doubles":["Rock Slide","High Horsepower","Heavy Slam","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "eiscuemega": {"ability":"Ice Face","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Icicle Crash","Liquidation","Head Smash","Belly Drum"],"doubles":["Icicle Crash","Liquidation","Zen Headbutt","Protect"],"doublesNature":"Adamant","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "indeedeemega": {"ability":"Psychic Surge","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Expanding Force","Hyper Voice","Dazzling Gleam","Calm Mind"],"doubles":["Expanding Force","Hyper Voice","Dazzling Gleam","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "indeedeefmega": {"ability":"Psychic Surge","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Hyper Voice","Dazzling Gleam","Calm Mind"],"doubles":["Psychic","Follow Me","Helping Hand","Heal Pulse"],"doublesNature":"Bold","doublesEvs":{"hp":252,"def":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "morpekomega": {"ability":"Hunger Switch","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Aura Wheel","Crunch","Seed Bomb","Parting Shot"],"doubles":["Aura Wheel","Crunch","Fake Out","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "centiskorchmega": {"ability":"Flash Fire","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Fire Lash","Leech Life","Power Whip","Coil"],"doubles":["Fire Lash","Leech Life","Power Whip","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "grapploctmega": {"ability":"Technician","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Drain Punch","Liquidation","Octolock","Sucker Punch"],"doubles":["Drain Punch","Liquidation","Octolock","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "polteageistmega": {"ability":"Weak Armor","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Shadow Ball","Giga Drain","Stored Power","Shell Smash"],"doubles":["Shadow Ball","Giga Drain","Scald","Protect"],"doublesNature":"Modest","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"bulkySpecial"},
 "hatterenemega": {"ability":"Magic Bounce","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Expanding Force","Dazzling Gleam","Mystical Fire","Calm Mind"],"doubles":["Expanding Force","Dazzling Gleam","Mystical Fire","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "grimmsnarlmega": {"ability":"Prankster","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Spirit Break","Darkest Lariat","Drain Punch","Bulk Up"],"doubles":["Spirit Break","Darkest Lariat","Drain Punch","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "alcremiemega": {"ability":"Sweet Veil","nature":"Bold","role":"bulkySpecial","evs":{"hp":252,"def":252,"spa":4},"singles":["Draining Kiss","Mystical Fire","Recover","Calm Mind"],"doubles":["Draining Kiss","Decorate","Recover","Protect"],"doublesNature":"Calm","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "flapplemega": {"ability":"Hustle","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Grav Apple","Dragon Claw","Sucker Punch","U-turn"],"doubles":["Grav Apple","Dragon Claw","Sucker Punch","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "appletunmega": {"ability":"Thick Fat","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Apple Acid","Dragon Pulse","Leech Seed","Recover"],"doubles":["Apple Acid","Dragon Pulse","Recover","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "sandacondamega": {"ability":"Shed Skin","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Sand Tomb","Earthquake","Stone Edge","Glare"],"doubles":["Sand Tomb","High Horsepower","Rock Slide","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "cramorantmega": {"ability":"Gulp Missile","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Scald","Hurricane","Ice Beam","Roost"],"doubles":["Scald","Hurricane","Ice Beam","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "barraskewdamega": {"ability":"Swift Swim","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Liquidation","Iron Head","Close Combat","Aqua Jet"],"doubles":["Liquidation","Iron Head","Close Combat","Protect"],"doublesNature":"Adamant","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "toxtricitymega": {"ability":"Punk Rock","nature":"Modest","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Overdrive","Sludge Wave","Boomburst","Volt Switch"],"doubles":["Overdrive","Sludge Bomb","Boomburst","Protect"],"doublesNature":"Modest","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "thievulmega": {"ability":"Stakeout","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Dark Pulse","Psychic","Grass Knot","Nasty Plot"],"doubles":["Dark Pulse","Dazzling Gleam","Snarl","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "eldegossmega": {"ability":"Regenerator","nature":"Calm","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Giga Drain","Sleep Powder","Leech Seed","Synthesis"],"doubles":["Giga Drain","Pollen Puff","Sleep Powder","Protect"],"doublesNature":"Calm","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "dubwoolmega": {"ability":"Fluffy","nature":"Careful","role":"physicalwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Body Press","Body Slam","Payback","Wild Charge"],"doubles":["Body Press","Cotton Guard","Body Slam","Protect"],"doublesNature":"Impish","doublesEvs":{"hp":252,"def":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "drednawmega": {"ability":"Strong Jaw","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Liquidation","Crunch","Ice Fang","Shell Smash"],"doubles":["Liquidation","Crunch","Ice Fang","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "boltundmega": {"ability":"Strong Jaw","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Body Slam","Play Rough","Crunch","Volt Switch"],"doubles":["Body Slam","Play Rough","Crunch","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "coalossalmega": {"ability":"Steam Engine","nature":"Modest","role":"bulkySpecial","evs":{"spa":252,"spe":252,"spd":4},"singles":["Flamethrower","Power Gem","Earth Power","Scald"],"doubles":["Heat Wave","Power Gem","Earth Power","Protect"],"doublesNature":"Modest","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"special"},
 "rillaboommega": {"ability":"Grassy Surge","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Drum Beating","Drain Punch","Knock Off","High Horsepower"],"doubles":["Drum Beating","Drain Punch","Fake Out","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "cinderacemega": {"ability":"Libero","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Pyro Ball","High Jump Kick","U-turn","Sucker Punch"],"doubles":["Pyro Ball","Low Kick","Sucker Punch","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "inteleonmega": {"ability":"Sniper","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Snipe Shot","Dark Pulse","Ice Beam","Focus Energy"],"doubles":["Snipe Shot","Dark Pulse","Ice Beam","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "greedentmega": {"ability":"Cheek Pouch","nature":"Impish","role":"bulkyPhysical","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Body Slam","Crunch","High Horsepower"],"doubles":["Body Slam","Body Press","High Horsepower","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "corviknightmega": {"ability":"Mirror Armor","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Brave Bird","Iron Head","Roost","Tailwind"],"doubles":["Brave Bird","Iron Head","Roost","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"bulkyPhysical"},
 "orbeetlemega": {"ability":"Frisk","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Bug Buzz","Hypnosis","Recover"],"doubles":["Psychic","Bug Buzz","Hypnosis","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"special"},
 "stakatakamega": {"ability":"Beast Boost","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Gyro Ball","Stone Edge","Body Press","Trick Room"],"doubles":["Gyro Ball","Rock Slide","Body Press","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":0,"doublesSpeedIV":0},
 "blacephalonmega": {"ability":"Beast Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Mind Blown","Shadow Ball","Psyshock","Calm Mind"],"doubles":["Heat Wave","Shadow Ball","Psyshock","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "melmetalmega": {"ability":"Iron Fist","nature":"Adamant","role":"bulkyPhysical","evs":{"atk":252,"spd":252,"hp":4},"singles":["Double Iron Bash","Thunder Punch","Ice Punch","Earthquake"],"doubles":["Double Iron Bash","Thunder Punch","Ice Punch","Protect"],"doublesNature":"Brave","doublesEvs":{"atk":252,"spd":252,"hp":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "guzzlordmega": {"ability":"Beast Boost","nature":"Adamant","role":"bulkyPhysical","evs":{"atk":252,"spd":252,"def":4},"singles":["Crunch","Dragon Claw","Heat Crash","Drain Punch"],"doubles":["Crunch","Dragon Claw","Heavy Slam","Protect"],"doublesNature":"Brave","doublesEvs":{"atk":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "necrozmamega": {"ability":"Prism Armor","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Photon Geyser","Power Gem","Earth Power","Moonlight"],"doubles":["Photon Geyser","Power Gem","Earth Power","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "necrozmaduskmanemega": {"ability":"Prism Armor","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Sunsteel Strike","Photon Geyser","Earthquake","Morning Sun"],"doubles":["Sunsteel Strike","Photon Geyser","Knock Off","Protect"],"doublesNature":"Adamant","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "necrozmadawnwingsmega": {"ability":"Prism Armor","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Moongeist Beam","Photon Geyser","Earth Power","Moonlight"],"doubles":["Moongeist Beam","Photon Geyser","Earth Power","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "marshadowmega": {"ability":"Technician","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Spectral Thief","Close Combat","Shadow Sneak","Ice Punch"],"doubles":["Spectral Thief","Close Combat","Shadow Sneak","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "naganadelmega": {"ability":"Beast Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Sludge Bomb","Draco Meteor","Flamethrower","Toxic"],"doubles":["Sludge Bomb","Dragon Pulse","Heat Wave","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "celesteelamega": {"ability":"Beast Boost","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Flash Cannon","Air Slash","Leech Seed","Protect"],"doubles":["Flash Cannon","Air Slash","Protect","Wide Guard"],"doublesNature":"Bold","doublesEvs":{"hp":252,"def":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "buzzwolemega": {"ability":"Beast Boost","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Leech Life","Drain Punch","Roost","Toxic"],"doubles":["Leech Life","Drain Punch","Ice Punch","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"bulkyPhysical"},
 "nihilegomega": {"ability":"Beast Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Sludge Wave","Psychic","Thunderbolt","Dazzling Gleam"],"doubles":["Psychic","Thunderbolt","Dazzling Gleam","Sludge Bomb"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "pheromosamega": {"ability":"Beast Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Bug Buzz","Focus Blast","Quiver Dance","Ice Beam"],"doubles":["Close Combat","Bug Buzz","Ice Beam","Protect"],"doublesNature":"Naive","doublesEvs":{"atk":252,"spe":252,"spa":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"physical"},
 "xurkitreemega": {"ability":"Beast Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Thunderbolt","Energy Ball","Calm Mind","Dazzling Gleam"],"doubles":["Thunderbolt","Energy Ball","Dazzling Gleam","Calm Mind"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "kartanamega": {"ability":"Beast Boost","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Leaf Blade","Smart Strike","Swords Dance","Sacred Sword"],"doubles":["Leaf Blade","Smart Strike","Sacred Sword","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "lunalamega": {"ability":"Shadow Shield","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Psychic","Moongeist Beam","Moonblast","Calm Mind"],"doubles":["Psychic","Moongeist Beam","Moonblast","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "solgaleomega": {"ability":"Full Metal Body","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Sunsteel Strike","Psychic Fangs","Close Combat","Morning Sun"],"doubles":["Sunsteel Strike","Psychic Fangs","Close Combat","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "tapulelemega": {"ability":"Psychic Surge","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Psychic","Moonblast","Focus Blast","Calm Mind"],"doubles":["Psychic","Moonblast","Focus Blast","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "tapukokomega": {"ability":"Electric Surge","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Thunderbolt","Dazzling Gleam","Volt Switch","Grass Knot"],"doubles":["Thunderbolt","Dazzling Gleam","Electroweb","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "tapubulumega": {"ability":"Grassy Surge","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Wood Hammer","Megahorn","Swords Dance","Close Combat"],"doubles":["Wood Hammer","Megahorn","Close Combat","Swords Dance"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "tapufinimega": {"ability":"Misty Surge","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Surf","Moonblast","Calm Mind","Ice Beam"],"doubles":["Moonblast","Ice Beam","Calm Mind","Muddy Water"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "kommoomega": {"ability":"Bulletproof","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Clanging Scales","Aura Sphere","Flamethrower","Clangorous Soul"],"doubles":["Clanging Scales","Aura Sphere","Flamethrower","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "dhelmisemega": {"ability":"Steelworker","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Poltergeist","Anchor Shot","Power Whip","Swords Dance"],"doubles":["Poltergeist","Anchor Shot","Power Whip","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "togedemarumega": {"ability":"Iron Barbs","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Zing Zap","Iron Head","U-turn","Poison Jab"],"doubles":["Zing Zap","Iron Head","Fake Out","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "mimikyumega": {"ability":"Disguise","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Shadow Claw","Play Rough","Swords Dance","Wood Hammer"],"doubles":["Shadow Claw","Play Rough","Wood Hammer","Swords Dance"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "bruxishmega": {"ability":"Strong Jaw","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Wave Crash","Psychic Fangs","Swords Dance","Crunch"],"doubles":["Liquidation","Psychic Fangs","Crunch","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "turtonatormega": {"ability":"Shell Armor","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Flamethrower","Dragon Pulse","Rest","Rapid Spin"],"doubles":["Heat Wave","Dragon Pulse","Wide Guard","Protect"],"doublesNature":"Quiet","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "komalamega": {"ability":"Comatose","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Thrash","Wood Hammer","Swords Dance","Superpower"],"doubles":["Body Slam","Wood Hammer","Superpower","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0,"doublesRole":"bulkyPhysical"},
 "palossandmega": {"ability":"Water Compaction","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Shadow Ball","Earth Power","Shore Up","Stealth Rock"],"doubles":["Shadow Ball","Earth Power","Shore Up","Protect"],"doublesNature":"Bold","doublesEvs":{"hp":252,"def":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "pyukumukumega": {"ability":"Unaware","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Recover","Toxic","Rest","Taunt"],"doubles":["Recover","Toxic","Helping Hand","Protect"],"doublesNature":"Bold","doublesEvs":{"hp":252,"def":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "silvallymega": {"ability":"RKS System","nature":"Naive","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Hyper Voice","Multi-Attack","Draco Meteor","Flamethrower"],"doubles":["Multi-Attack","Draco Meteor","Flamethrower","Hyper Voice"],"doublesNature":"Naive","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "miniormega": {"ability":"Shields Down","nature":"Naive","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Power Gem","Acrobatics","Calm Mind","Earth Power"],"doubles":["Rock Slide","Power Gem","Earth Power","Protect"],"doublesNature":"Naive","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "orangurumega": {"ability":"Inner Focus","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Hyper Voice","Calm Mind","Rest"],"doubles":["Trick Room","Instruct","Psychic","Protect"],"doublesNature":"Sassy","doublesRole":"specialwall","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "comfeymega": {"ability":"Natural Cure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Draining Kiss","Giga Drain","Calm Mind","Synthesis"],"doubles":["Draining Kiss","Giga Drain","Floral Healing","Protect"],"doublesNature":"Timid","doublesRole":"special","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "salazzlemega": {"ability":"Corrosion","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Sludge Wave","Overheat","Nasty Plot","Hyper Voice"],"doubles":["Heat Wave","Sludge Bomb","Dragon Pulse","Protect"],"doublesNature":"Timid","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "bewearmega": {"ability":"Fluffy","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Thrash","Close Combat","Swords Dance","Earthquake"],"doubles":["Double-Edge","Close Combat","Ice Punch","Protect"],"doublesNature":"Brave","doublesRole":"bulkyPhysical","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "tsareenamega": {"ability":"Leaf Guard","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Power Whip","High Jump Kick","U-turn","Mega Kick"],"doubles":["Power Whip","Low Kick","Triple Axel","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31,"doublesRole":"bulkyPhysical"},
 "passimianmega": {"ability":"Defiant","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"spd":4},"singles":["Close Combat","Rock Slide","Bulk Up","Thrash"],"doubles":["Close Combat","Rock Slide","Thrash","Bulk Up"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "mudsdalemega": {"ability":"Own Tempo","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Earthquake","Close Combat","Rest","Stealth Rock"],"doubles":["High Horsepower","Close Combat","Rock Slide","Protect"],"doublesNature":"Brave","doublesRole":"bulkyPhysical","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "lurantismega": {"ability":"Contrary","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Leaf Blade","Leech Life","Synthesis","Superpower"],"doubles":["Leaf Blade","Leech Life","Superpower","Protect"],"doublesNature":"Brave","doublesRole":"bulkyPhysical","doublesEvs":{"hp":252,"atk":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "shiinoticmega": {"ability":"Illuminate","nature":"Calm","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Energy Ball","Shadow Ball","Strength Sap","Spore"],"doubles":["Energy Ball","Shadow Ball","Spore","Pollen Puff"],"doublesNature":"Calm","doublesRole":"specialwall","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "emolgamega": {"ability":"Static","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"spd":4},"singles":["Thunderbolt","Air Slash","Energy Ball","Signal Beam"],"doubles":["Thunderbolt","Energy Ball","Air Slash","Electroweb"],"doublesNature":"Timid","doublesRole":"special","doublesEvs":{"spa":252,"spe":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "toxapexmega": {"ability":"Regenerator","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Sludge Wave","Surf","Recover","Toxic Spikes"],"doubles":["Sludge Bomb","Muddy Water","Recover","Protect"],"doublesNature":"Quiet","doublesRole":"bulkySpecial","doublesEvs":{"hp":252,"spa":252,"spd":4},"singlesSpeedIV":31,"doublesSpeedIV":0},
 "wishiwashimega": {"ability":"Schooling","nature":"Calm","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Surf","Rest","U-turn","Ice Beam"],"doubles":["U-turn","Ice Beam","Muddy Water","Helping Hand"],"doublesNature":"Calm","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "araquanidmega": {"ability":"Water Absorb","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Liquidation","Leech Life","Rest","Sticky Web"],"doubles":["Liquidation","Leech Life","Wide Guard","Icy Wind"],"doublesNature":"Careful","doublesEvs":{"hp":252,"spd":252,"def":4},"singlesSpeedIV":31,"doublesSpeedIV":31},
 "sunfloramega": {
  "ability": "Chlorophyll",
  "nature": "Quiet",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Giga Drain",
   "Weather Ball",
   "Sunny Day",
   "Earth Power"
  ],
  "doubles": [
   "Giga Drain",
   "Weather Ball",
   "Sunny Day",
   "Protect"
  ]
 },
 "quagsiremega": {
  "ability": "Unaware",
  "nature": "Impish",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Earthquake",
   "Liquidation",
   "Recover",
   "Toxic"
  ],
  "doubles": [
   "High Horsepower",
   "Liquidation",
   "Recover",
   "Protect"
  ]
 },
 "espeonmega": {
  "ability": "Magic Bounce",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "def": 4
  },
  "singles": [
   "Psychic",
   "Dazzling Gleam",
   "Shadow Ball",
   "Calm Mind"
  ],
  "doubles": [
   "Psychic",
   "Dazzling Gleam",
   "Helping Hand",
   "Protect"
  ]
 },
 "umbreonmega": {
  "ability": "Synchronize",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Foul Play",
   "Wish",
   "Protect",
   "Toxic"
  ],
  "doubles": [
   "Foul Play",
   "Snarl",
   "Helping Hand",
   "Moonlight"
  ]
 },
 "slowkingmega": {
  "ability": "Regenerator",
  "nature": "Quiet",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "def": 4
  },
  "singles": [
   "Scald",
   "Psyshock",
   "Slack Off",
   "Thunder Wave"
  ],
  "doubles": [
   "Scald",
   "Psyshock",
   "Trick Room",
   "Protect"
  ]
 },
 "unownmega": {
  "ability": "Levitate",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Hidden Power"
  ],
  "doubles": [
   "Hidden Power"
  ]
 },
 "wobbuffetmega": {
  "ability": "Shadow Tag",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 128,
   "spd": 128
  },
  "singles": [
   "Counter",
   "Mirror Coat",
   "Encore",
   "Destiny Bond"
  ],
  "doubles": [
   "Counter",
   "Mirror Coat",
   "Encore",
   "Destiny Bond"
  ]
 },
 "forretressmega": {
  "ability": "Sturdy",
  "nature": "Relaxed",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "spd": 252,
   "def": 4
  },
  "singles": [
   "Gyro Ball",
   "Body Press",
   "Rapid Spin",
   "Spikes"
  ],
  "doubles": [
   "Gyro Ball",
   "Body Press",
   "Iron Defense",
   "Protect"
  ]
 },
 "granbullmega": {
  "ability": "Intimidate",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Play Rough",
   "Close Combat",
   "Earthquake",
   "Thunder Wave"
  ],
  "doubles": [
   "Play Rough",
   "Close Combat",
   "Crunch",
   "Protect"
  ]
 },
 "qwilfishmega": {
  "ability": "Intimidate",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Liquidation",
   "Poison Jab",
   "Swords Dance",
   "Aqua Jet"
  ],
  "doubles": [
   "Liquidation",
   "Poison Jab",
   "Thunder Wave",
   "Protect"
  ]
 },
 "shucklemega": {
  "ability": "Sturdy",
  "nature": "Careful",
  "role": "specialwall",
  "evs": {
   "hp": 252,
   "def": 4,
   "spd": 252
  },
  "singles": [
   "Sticky Web",
   "Stealth Rock",
   "Body Press",
   "Toxic"
  ],
  "doubles": [
   "Body Press",
   "Toxic",
   "Helping Hand",
   "Protect"
  ]
 },
 "magcargomega": {
  "ability": "Flame Body",
  "nature": "Quiet",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Flamethrower",
   "Power Gem",
   "Earth Power",
   "Recover"
  ],
  "doubles": [
   "Heat Wave",
   "Power Gem",
   "Earth Power",
   "Protect"
  ]
 },
 "corsolamega": {
  "ability": "Regenerator",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Scald",
   "Power Gem",
   "Recover",
   "Toxic"
  ],
  "doubles": [
   "Scald",
   "Power Gem",
   "Recover",
   "Protect"
  ],
  "singlesNature": "Calm",
  "singlesEvs": {
   "hp": 252,
   "spd": 252,
   "def": 4
  }
 },
 "octillerymega": {
  "ability": "Sniper",
  "nature": "Quiet",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Origin Pulse",
   "Aura Sphere",
   "Dragon Pulse",
   "Ice Beam"
  ],
  "doubles": [
   "Origin Pulse",
   "Aura Sphere",
   "Dragon Pulse",
   "Protect"
  ]
 },
 "delibirdmega": {
  "ability": "Vital Spirit",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Present",
   [
    "Brave Bird",
    "Aerial Ace"
   ],
   "Ice Shard",
   "U-turn"
  ],
  "doubles": [
   "Present",
   [
    "Fake Out",
    "Ice Shard"
   ],
   [
    "Brave Bird",
    "Aerial Ace"
   ],
   "Protect"
  ]
 },
 "mantinemega": {
  "ability": "Water Absorb",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Scald",
   "Air Slash",
   "Roost",
   "Defog"
  ],
  "doubles": [
   "Scald",
   "Air Slash",
   "Tailwind",
   "Protect"
  ]
 },
 "kingdramega": {"ability":"Sniper","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Water Pulse","Dragon Pulse","Ice Beam","Flash Cannon"],"doubles":["Water Pulse","Dragon Pulse","Ice Beam","Protect"]},
 "donphanmega": {
  "ability": "Sturdy",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Earthquake",
   [
    "Heavy Slam",
    "Iron Head",
    "Knock Off"
   ],
   "Ice Spinner",
   "Rapid Spin"
  ],
  "doubles": [
   [
    "High Horsepower",
    "Stomping Tantrum"
   ],
   [
    "Heavy Slam",
    "Iron Head",
    "Knock Off"
   ],
   "Ice Spinner",
   "Protect"
  ]
 },
 "smearglemega": {
  "ability": "Own Tempo",
  "nature": "Timid",
  "role": "fastSupport",
  "evs": {
   "hp": 252,
   "spe": 252,
   "def": 4
  },
  "singles": [
   "Spore",
   "Sticky Web",
   "Stealth Rock",
   "Memento"
  ],
  "doubles": [
   "Spore",
   "Follow Me",
   "Fake Out",
   "Protect"
  ]
 },
 "hitmontopmega": {
  "ability": "Intimidate",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Close Combat",
   "Triple Axel",
   "Fake Out",
   "Rapid Spin"
  ],
  "doubles": [
   "Close Combat",
   "Triple Axel",
   "Fake Out",
   "Protect"
  ]
 },
 "miltankmega": {
  "ability": "Thick Fat",
  "nature": "Jolly",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spe": 4
  },
  "singles": [
   "Body Slam",
   "Earthquake",
   "Milk Drink",
   "Stealth Rock"
  ],
  "doubles": [
   "Body Slam",
   [
    "High Horsepower",
    "Stomping Tantrum",
    "Rock Slide"
   ],
   "Thunder Wave",
   "Protect"
  ]
 },
 "blisseymega": {
  "ability": "Natural Cure",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 4,
   "def": 252,
   "spd": 252
  },
  "singles": [
   "Seismic Toss",
   "Soft-Boiled",
   "Toxic",
   "Stealth Rock"
  ],
  "doubles": [
   "Dazzling Gleam",
   "Helping Hand",
   "Soft-Boiled",
   "Protect"
  ]
 },
 "raikoumega": {
  "ability": "Pressure",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Thunderbolt",
   "Volt Switch",
   [
    "Aura Sphere",
    "Shadow Ball"
   ],
   "Calm Mind"
  ],
  "doubles": [
   "Thunderbolt",
   "Snarl",
   [
    "Aura Sphere",
    "Shadow Ball"
   ],
   "Protect"
  ]
 },
 "enteimega": {
  "ability": "Pressure",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Sacred Fire",
   "Extreme Speed",
   "Stone Edge",
   [
    "Stomping Tantrum",
    "Bulldoze",
    "Iron Head"
   ]
  ],
  "doubles": [
   "Sacred Fire",
   "Extreme Speed",
   [
    "Stomping Tantrum",
    "Rock Slide",
    "Iron Head"
   ],
   "Protect"
  ]
 },
 "suicunemega": {
  "ability": "Pressure",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Scald",
   "Ice Beam",
   "Calm Mind",
   "Rest"
  ],
  "doubles": [
   "Scald",
   "Ice Beam",
   [
    "Tailwind",
    "Snarl"
   ],
   "Protect"
  ]
 },
 "lugiamega": {"ability":"Multiscale","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Surf","Psyshock","Roost","Calm Mind"],"doubles":["Hydro Pump","Psyshock","Tailwind","Protect"]},
 "hoohmega": {
  "ability": "Regenerator",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Sacred Fire",
   "Brave Bird",
   "Earthquake",
   [
    "Recover",
    "Roost"
   ]
  ],
  "doubles": [
   "Sacred Fire",
   "Brave Bird",
   "Tailwind",
   "Protect"
  ]
 },
 "celebimega": {
  "ability": "Natural Cure",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Psychic",
   "Giga Drain",
   "Nasty Plot",
   "Recover"
  ],
  "doubles": [
   "Psychic",
   "Giga Drain",
   [
    "Helping Hand",
    "Thunder Wave"
   ],
   "Protect"
  ]
 },
 "mightyenamega": {
  "ability": "Intimidate",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Crunch",
   [
    "Play Rough",
    "Fire Fang"
   ],
   "Sucker Punch",
   [
    "Howl",
    "Taunt",
    "Substitute"
   ]
  ],
  "doubles": [
   "Crunch",
   "Sucker Punch",
   [
    "Play Rough",
    "Fire Fang"
   ],
   "Protect"
  ]
 },
 "linoonemega": {
  "ability": "Gluttony",
  "nature": "Adamant",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   [
    "Extreme Speed",
    "Quick Attack"
   ],
   [
    "Double-Edge",
    "Return",
    "Headbutt"
   ],
   "Shadow Claw",
   "Belly Drum"
  ],
  "doubles": [
   "Return",
   "Shadow Claw",
   "Extreme Speed",
   "Protect"
  ]
 },
 "beautiflymega": {
  "ability": "Swarm",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Quiver Dance",
   "Giga Drain",
   "Bug Buzz",
   "Draining Kiss"
  ],
  "doubles": [
   "Giga Drain",
   "Bug Buzz",
   "Draining Kiss",
   "Protect"
  ],
  "doublesNature": "Modest",
  "doublesEvs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  }
 },
 "dustoxmega": {
  "ability": "Shield Dust",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Spore",
   "Sludge Bomb",
   [
    "Roost",
    "Moonlight"
   ],
   "Quiver Dance"
  ],
  "doubles": [
   "Spore",
   "Rage Powder",
   "Pollen Puff",
   "Protect"
  ]
 },
 "ludicolomega": {
  "ability": "Swift Swim",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Rain Dance",
   "Surf",
   "Giga Drain",
   "Ice Beam"
  ],
  "doubles": [
   "Rain Dance",
   [
    "Muddy Water",
    "Surf",
    "Hydro Pump"
   ],
   "Giga Drain",
   "Fake Out"
  ]
 },
 "shiftrymega": {
  "ability": "Wind Rider",
  "nature": "Adamant",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Leaf Blade",
   "Knock Off",
   "Swords Dance",
   "Sucker Punch"
  ],
  "doubles": [
   "Leaf Blade",
   "Knock Off",
   "Tailwind",
   "Protect"
  ]
 },
 "swellowmega": {
  "ability": "Guts",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Double-Edge",
   "Quick Attack",
   "U-turn",
   [
    "Facade",
    "Boomburst"
   ]
  ],
  "doubles": [
   "Double-Edge",
   "Quick Attack",
   "Tailwind",
   "Protect"
  ]
 },
 "pelippermega": {
  "ability": "Drizzle",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Hurricane",
   "Surf",
   "Roost",
   "U-turn"
  ],
  "doubles": [
   "Hurricane",
   [
    "Muddy Water",
    "Surf",
    "Hydro Pump"
   ],
   "Tailwind",
   "Protect"
  ]
 },
 "masquerainmega": {
  "ability": "Intimidate",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Quiver Dance",
   "Bug Buzz",
   "Air Slash",
   [
    "Roost",
    "Giga Drain"
   ]
  ],
  "doubles": [
   "Quiver Dance",
   "Bug Buzz",
   "Air Slash",
   "Protect"
  ]
 },
 "breloommega": {"ability":"Technician","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Spore","Seed Bomb","Close Combat","Swords Dance"],"doubles":["Spore","Seed Bomb","Close Combat","Protect"]},
 "slakingmega": {
  "ability": "Truant",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Double-Edge",
   "Earthquake",
   "Slack Off",
   [
    "Sucker Punch",
    "Play Rough",
    "Shadow Claw"
   ]
  ],
  "doubles": [
   "Double-Edge",
   [
    "High Horsepower",
    "Stomping Tantrum",
    "Earthquake"
   ],
   "Slack Off",
   "Protect"
  ]
 },
 "ninjaskmega": {
  "ability": "Speed Boost",
  "nature": "Adamant",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "U-turn",
   [
    "Dual Wingbeat",
    "Aerial Ace",
    "Acrobatics"
   ],
   "Leech Life",
   "Swords Dance"
  ],
  "doubles": [
   "Leech Life",
   [
    "Dual Wingbeat",
    "Aerial Ace",
    "Acrobatics"
   ],
   [
    "Tailwind",
    "Swords Dance"
   ],
   "Protect"
  ]
 },
 "shedinjamega": {
  "ability": "Wonder Guard",
  "nature": "Adamant",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "def": 4
  },
  "singles": [
   [
    "Poltergeist",
    "Shadow Claw"
   ],
   "X-Scissor",
   "Shadow Sneak",
   "Will-O-Wisp"
  ],
  "doubles": [
   [
    "Poltergeist",
    "Shadow Claw"
   ],
   "X-Scissor",
   "Shadow Sneak",
   "Protect"
  ]
 },
 "exploudmega": {
  "ability": "Scrappy",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Boomburst",
   "Flamethrower",
   "Focus Blast",
   "Shadow Ball"
  ],
  "doubles": [
   [
    "Hyper Voice",
    "Boomburst"
   ],
   "Flamethrower",
   "Shadow Ball",
   "Protect"
  ]
 },
 "hariyamamega": {
  "ability": "Guts",
  "nature": "Brave",
  "role": "bulkyPhysical",
  "evs": {
   "atk": 252,
   "def": 128,
   "spd": 128
  },
  "singles": [
   "Drain Punch",
   "Knock Off",
   "Heavy Slam",
   [
    "Bullet Punch",
    "Ice Punch"
   ]
  ],
  "doubles": [
   "Drain Punch",
   [
    "Knock Off",
    "Heavy Slam"
   ],
   "Fake Out",
   "Protect"
  ]
 },
 "delcattymega": {
  "ability": "Normalize",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Boomburst",
   "Thunder Wave",
   "Sing",
   [
    "Calm Mind",
    "Wish",
    "Protect"
   ]
  ],
  "doubles": [
   [
    "Hyper Voice",
    "Boomburst"
   ],
   "Thunder Wave",
   "Fake Out",
   "Protect"
  ]
 },
 "pluslemega": {
  "ability": "Lightning Rod",
  "nature": "Timid",
  "role": "special",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Thunderbolt",
   "Volt Switch",
   "Grass Knot",
   [
    "Nasty Plot",
    "Encore",
    "Thunder Wave"
   ]
  ],
  "doubles": [
   "Thunderbolt",
   "Electroweb",
   "Helping Hand",
   "Protect"
  ]
 },
 "minunmega": {
  "ability": "Volt Absorb",
  "nature": "Bold",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Thunderbolt",
   "Volt Switch",
   "Encore",
   "Thunder Wave"
  ],
  "doubles": [
   "Thunderbolt",
   "Electroweb",
   "Helping Hand",
   "Protect"
  ]
 },
 "volbeatmega": {"ability":"Prankster","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Tail Glow","Bug Buzz","Thunderbolt",["Roost","Moonlight"]],"doubles":["Tailwind","Thunderbolt","Helping Hand","Protect"]},
 "illumisemega": {
  "ability": "Prankster",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Quiver Dance",
   "Bug Buzz",
   "Thunderbolt",
   [
    "Roost",
    "Moonlight"
   ]
  ],
  "doubles": [
   "Quiver Dance",
   "Bug Buzz",
   [
    "Dazzling Gleam",
    "Thunderbolt"
   ],
   "Protect"
  ]
 },
 "swalotmega": {
  "ability": "Liquid Ooze",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Sludge Bomb",
   "Giga Drain",
   "Jaw Lock",
   "Pain Split"
  ],
  "doubles": [
   "Sludge Bomb",
   "Giga Drain",
   "Acid Spray",
   "Protect"
  ]
 },
 "wailordmega": {
  "ability": "Water Veil",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Water Spout",
   "Surf",
   "Ice Beam",
   "Protect"
  ],
  "doubles": [
   "Water Spout",
   "Surf",
   "Ice Beam",
   "Protect"
  ]
 },
 "torkoalmega": {
  "ability": "Drought",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Lava Plume",
   "Body Press",
   "Rapid Spin",
   "Stealth Rock"
  ],
  "doubles": [
   "Heat Wave",
   "Body Press",
   "Yawn",
   "Protect"
  ]
 },
 "grumpigmega": {
  "ability": "Thick Fat",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Psychic",
   "Snarl",
   "Focus Blast",
   "Calm Mind"
  ],
  "doubles": [
   "Psychic",
   "Snarl",
   "Helping Hand",
   "Protect"
  ]
 },
 "spindamega": {
  "ability": "Contrary",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Superpower",
   [
    "Return",
    "Double-Edge"
   ],
   "Sucker Punch",
   "Drain Punch"
  ],
  "doubles": [
   "Superpower",
   [
    "Return",
    "Double-Edge"
   ],
   "Fake Out",
   "Protect"
  ]
 },
 "flygonmega": {
  "ability": "Levitate",
  "nature": "Naive",
  "role": "mixed",
  "evs": {
   "atk": 252,
   "spa": 4,
   "spe": 252
  },
  "singles": [
   "Earthquake",
   "Boomburst",
   "Dragon Claw",
   "U-turn"
  ],
  "doubles": [
   "Boomburst",
   "Dragon Pulse",
   "Earth Power",
   "Protect"
  ],
  "doublesNature": "Timid",
  "doublesEvs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  }
 },
 "cacturnemega": {
  "ability": "Water Absorb",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Seed Bomb",
   "Sucker Punch",
   "Drain Punch",
   "Knock Off"
  ],
  "doubles": [
   "Seed Bomb",
   "Drain Punch",
   "Sucker Punch",
   "Spiky Shield"
  ]
 },
 "zangoosemega": {
  "ability": "Toxic Boost",
  "nature": "Jolly",
  "role": "physical",
  "evs": {
   "atk": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Double-Edge",
   "Close Combat",
   "Knock Off",
   "Quick Attack"
  ],
  "doubles": [
   "Double-Edge",
   "Close Combat",
   "Knock Off",
   "Protect"
  ]
 },
 "sevipermega": {
  "ability": "Infiltrator",
  "nature": "Timid",
  "role": "bulkySpecial",
  "evs": {
   "spa": 252,
   "spe": 252,
   "hp": 4
  },
  "singles": [
   "Sludge Bomb",
   "Flamethrower",
   "Giga Drain",
   "Glare"
  ],
  "doubles": [
   "Sludge Bomb",
   "Flamethrower",
   "Giga Drain",
   "Protect"
  ]
 },
 "lunatonemega": {
  "ability": "Levitate",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Power Gem",
   "Psychic",
   "Earth Power",
   "Moonlight"
  ],
  "doubles": [
   "Power Gem",
   "Psychic",
   "Trick Room",
   "Protect"
  ]
 },
 "solrockmega": {
  "ability": "Levitate",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Stone Edge",
   "Flare Blitz",
   "Earthquake",
   "Morning Sun"
  ],
  "doubles": [
   "Rock Slide",
   "Flare Blitz",
   "Will-O-Wisp",
   "Protect"
  ]
 },
 "whiscashmega": {
  "ability": "Oblivious",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Aqua Tail",
   "Earthquake",
   "Stone Edge",
   "Dragon Dance"
  ],
  "doubles": [
   "Aqua Tail",
   "High Horsepower",
   "Stone Edge",
   "Protect"
  ]
 },
 "crawdauntmega": {
  "ability": "Adaptability",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Crabhammer",
   "Knock Off",
   [
    "Aqua Jet",
    "Close Combat"
   ],
   "Swords Dance"
  ],
  "doubles": [
   "Crabhammer",
   "Knock Off",
   [
    "Aqua Jet",
    "Close Combat"
   ],
   "Protect"
  ]
 },
 "claydolmega": {
  "ability": "Levitate",
  "nature": "Modest",
  "doublesNature": "Quiet",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Earth Power",
   "Psychic",
   "Ice Beam",
   "Rapid Spin"
  ],
  "doubles": [
   "Earth Power",
   "Psychic",
   "Trick Room",
   "Protect"
  ]
 },
 "cradilymega": {
  "ability": "Storm Drain",
  "nature": "Bold",
  "role": "physicalwall",
  "evs": {
   "hp": 252,
   "def": 252,
   "spd": 4
  },
  "singles": [
   "Giga Drain",
   "Ancient Power",
   [
    "Recover",
    "Rest"
   ],
   "Toxic"
  ],
  "doubles": [
   "Giga Drain",
   "Ancient Power",
   [
    "Recover",
    "Leech Seed"
   ],
   "Protect"
  ]
 },
 "armaldomega": {
  "ability": "Battle Armor",
  "nature": "Adamant",
  "role": "physical",
  "evs": {
   "hp": 4,
   "atk": 252,
   "spe": 252
  },
  "singles": [
   "Stone Edge",
   "X-Scissor",
   [
    "Aqua Jet",
    "Earthquake"
   ],
   "Knock Off"
  ],
  "doubles": [
   "Rock Slide",
   "X-Scissor",
   [
    "Aqua Jet",
    "Knock Off"
   ],
   "Protect"
  ]
 },
 "miloticmega": {
  "ability": "Competitive",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Scald",
   [
    "Alluring Voice",
    "Draining Kiss",
    "Disarming Voice"
   ],
   "Recover",
   "Ice Beam"
  ],
  "doubles": [
   "Muddy Water",
   [
    "Alluring Voice",
    "Draining Kiss",
    "Disarming Voice"
   ],
   "Recover",
   "Protect"
  ]
 },
 "castformmega": {
  "ability": "Forecast",
  "nature": "Modest",
  "role": "special",
  "evs": {
   "hp": 4,
   "spa": 252,
   "spe": 252
  },
  "singles": [
   "Rain Dance",
   "Weather Ball",
   "Thunder",
   "Ice Beam"
  ],
  "doubles": [
   "Rain Dance",
   "Weather Ball",
   "Thunder",
   "Protect"
  ]
 },
 "kecleonmega": {
  "ability": "Protean",
  "nature": "Adamant",
  "role": "bulkyPhysical",
  "evs": {
   "hp": 252,
   "atk": 252,
   "spd": 4
  },
  "singles": [
   "Knock Off",
   "Drain Punch",
   "Shadow Sneak",
   "Recover"
  ],
  "doubles": [
   "Knock Off",
   "Drain Punch",
   "Fake Out",
   "Protect"
  ]
 },
 "tropiusmega": {
  "ability": "Harvest",
  "nature": "Modest",
  "role": "bulkySpecial",
  "evs": {
   "hp": 252,
   "spa": 252,
   "spd": 4
  },
  "singles": [
   "Giga Drain",
   "Dragon Pulse",
   "Leech Seed",
   "Roost"
  ],
  "doubles": [
   "Giga Drain",
   "Dragon Pulse",
   "Tailwind",
   "Protect"
  ]
 },
 "walreinmega": {"ability":"Thick Fat","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":[["Surf","Scald"],"Blizzard","Earthquake","Rest"],"doubles":[["Muddy Water","Surf"],"Blizzard","Protect",["Yawn","Encore","Earthquake"]]},
 "huntailmega": {"ability":"Swift Swim","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Fishious Rend","Crunch","Ice Fang","Shell Smash"],"doubles":["Fishious Rend","Crunch","Ice Fang","Protect"]},
 "gorebyssmega": {"ability":"Swift Swim","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic Noise","Surf","Ice Beam","Shell Smash"],"doubles":["Psychic Noise",["Muddy Water","Surf"],"Ice Beam","Protect"]},
 "relicanthmega": {"ability":"Rock Head","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Head Smash",["Liquidation","Waterfall"],"Earthquake","Stealth Rock"],"doubles":["Head Smash",["Liquidation","Waterfall"],["High Horsepower","Earthquake"],"Protect"]},
 "luvdiscmega": {"ability":"Swift Swim","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Scald","Draining Kiss","Charm","Wish"],"doubles":["Scald","Charm","Heal Pulse","Protect"]},
 "regirockmega": {"ability":"Clear Body","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Stone Edge","Body Press","Earthquake","Stealth Rock"],"doubles":["Rock Slide","Body Press","Earthquake","Protect"]},
 "regicemega": {"ability":"Clear Body","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"def":4},"singles":["Ice Beam","Thunderbolt","Focus Blast","Rest"],"doubles":["Ice Beam","Thunderbolt","Focus Blast","Protect"]},
 "registeelmega": {"ability":"Clear Body","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Iron Head","Stealth Rock","Rest"],"doubles":["Body Press","Iron Head",["Thunder Wave","Icy Wind"],"Protect"]},
 "jirachimega": {"ability":"Serene Grace","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Psychic","Flash Cannon","Calm Mind","Wish"],"doubles":["Psychic","Flash Cannon","Helping Hand","Protect"]},
 "deoxysmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"hp":252,"spa":252,"spe":4},"singles":["Psychic","Ice Beam","Recover","Nasty Plot"],"doubles":["Psychic","Ice Beam","Recover","Protect"]},
 "deoxysattackmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"hp":252,"spa":252,"spe":4},"singles":["Psychic","Ice Beam","Recover","Nasty Plot"],"doubles":["Psychic","Ice Beam","Recover","Protect"]},
 "deoxysdefensemega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"hp":252,"spa":252,"spe":4},"singles":["Psychic","Ice Beam","Recover","Nasty Plot"],"doubles":["Psychic","Ice Beam","Recover","Protect"]},
 "deoxysspeedmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"hp":252,"spa":252,"spe":4},"singles":["Psychic","Ice Beam","Recover","Nasty Plot"],"doubles":["Psychic","Ice Beam","Recover","Protect"]},
 "torterramega": {"ability":"Overgrow","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Wood Hammer","Earthquake","Synthesis",["Shell Smash","Stealth Rock"]],"doubles":["Wood Hammer",["High Horsepower","Earthquake"],"Synthesis","Protect"]},
 "infernapemega": {"ability":"Blaze","nature":"Naive","role":"special","evs":{"atk":128,"spa":128,"spe":252},"singles":["Close Combat","Flamethrower",["U-turn","Thunder Punch"],["Grass Knot","Mach Punch"]],"doubles":["Close Combat","Heat Wave",["Fake Out","Mach Punch"],"Protect"]},
 "empoleonmega": {"ability":"Torrent","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Surf","Flash Cannon",["Ice Beam","Grass Knot"],["Roost","Stealth Rock"]],"doubles":[["Hydro Pump","Scald"],"Flash Cannon",["Icy Wind","Ice Beam"],"Protect"]},
 "bibarelmega": {"ability":"Simple","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Swords Dance","Curse"],["Liquidation","Waterfall"],"Aqua Jet","Bulldoze"],"doubles":[["Swords Dance","Curse"],["Liquidation","Waterfall"],"Bulldoze","Protect"]},
 "kricketunemega": {"ability":"Technician","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Boomburst","Bug Buzz","Sticky Web","Taunt"],"doubles":["Bug Buzz","Hyper Voice","Helping Hand","Protect"]},
 "luxraymega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spe":4},"singles":[["Wild Charge","Thunder Fang"],"Crunch",["Ice Fang","Psychic Fangs"],["Volt Switch","Superpower"]],"doubles":[["Wild Charge","Thunder Fang"],"Crunch",["Ice Fang","Snarl"],"Protect"]},
 "roserademega": {"ability":"Natural Cure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Magical Leaf","Sludge Bomb",["Hidden Power Fire","Weather Ball","Extrasensory"],["Sleep Powder","Spikes"]],"doubles":["Magical Leaf","Sludge Bomb","Sleep Powder","Protect"]},
 "rampardosmega": {"ability":"Mold Breaker","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Head Smash","Double-Edge",["Earthquake","Earth Power"],["Fire Punch","Hammer Arm"]],"doubles":["Head Smash","Double-Edge",["High Horsepower","Earthquake"],"Protect"]},
 "bastiodonmega": {"ability":"Sturdy","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Iron Defense","Stealth Rock",["Metal Burst","Roar","Toxic"]],"doubles":["Body Press","Iron Defense",["Wide Guard","Metal Burst"],"Protect"]},
 "wormadammega": {"ability":"Anticipation","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Giga Drain","Bug Buzz","Synthesis","Quiver Dance"],"doubles":["Giga Drain","Struggle Bug","Synthesis","Protect"]},
 "wormadamsandymega": {"ability":"Anticipation","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"def":4},"singles":["Earthquake",["Bug Bite","Leech Life"],"Shore Up",["Stealth Rock","Protect"]],"doubles":[["High Horsepower","Earthquake"],["Bug Bite","Leech Life"],"Shore Up","Protect"]},
 "wormadamtrashmega": {"ability":"Anticipation","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Iron Defense",["Gyro Ball","Iron Head"],["Rest","Protect"]],"doubles":["Body Press","Iron Defense",["Gyro Ball","Iron Head"],"Protect"]},
 "mothimmega": {"ability":"Tinted Lens","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Quiver Dance","Bug Buzz",["Air Slash","Hurricane"],["Giga Drain","Psychic"]],"doubles":["Bug Buzz",["Air Slash","Hurricane"],"Quiver Dance","Protect"]},
 "vespiquenmega": {"ability":"Pressure","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"atk":4},"singles":["Attack Order","Defend Order","Heal Order",["Toxic","Power Gem","Aerial Ace"]],"doubles":["Attack Order","Defend Order","Heal Order","Protect"]},
 "pachirisumega": {"ability":"Volt Absorb","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Super Fang","Nuzzle","U-turn","Toxic"],"doubles":["Follow Me","Nuzzle","Super Fang","Protect"]},
 "floatzelmega": {"ability":"Swift Swim","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":[["Wave Crash","Liquidation"],"Aqua Jet",["Ice Spinner","Ice Punch"],["Crunch","Ice Fang"]],"doubles":[["Wave Crash","Liquidation"],"Aqua Jet",["Ice Spinner","Ice Punch"],"Protect"]},
 "cherrimmega": {"ability":"Flower Gift","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Seed Bomb","Petal Blizzard","Bullet Seed"],"Play Rough","Sunny Day","Synthesis"],"doubles":[["Seed Bomb","Bullet Seed"],"Play Rough","Sunny Day","Protect"]},
 "gastrodonmega": {"ability":"Storm Drain","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Earth Power",["Surf","Scald"],"Recover","Ice Beam"],"doubles":["Earth Power",["Muddy Water","Scald"],"Recover","Protect"]},
 "ambipommega": {"ability":"Technician","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Tail Slap","Arm Thrust","Knock Off","U-turn"],"doubles":["Fake Out","Tail Slap","Arm Thrust","Protect"]},
 "drifblimmega": {"ability":"Unburden","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Shadow Ball",["Air Slash","Hurricane"],["Will-O-Wisp","Strength Sap"],["Memento","Destiny Bond"]],"doubles":["Shadow Ball",["Air Slash","Hurricane"],["Tailwind","Will-O-Wisp"],"Protect"]},
 "mismagiusmega": {"ability":"Levitate","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Shadow Ball","Nasty Plot",["Mystical Fire","Dazzling Gleam"],["Taunt","Power Gem"]],"doubles":["Shadow Ball",["Dazzling Gleam","Mystical Fire"],["Icy Wind","Will-O-Wisp"],"Protect"]},
 "honchkrowmega": {"ability":"Super Luck","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spe":4},"singles":["Night Slash","Brave Bird","Sucker Punch",["Roost","Superpower"]],"doubles":["Night Slash","Brave Bird","Sucker Punch","Protect"]},
 "puruglymega": {"ability":"Thick Fat","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":[["Body Slam","Double-Edge","Return"],"Knock Off","U-turn",["Sucker Punch","Fake Out"]],"doubles":["Fake Out",["Body Slam","Double-Edge"],"Knock Off","Protect"]},
 "skuntankmega": {"ability":"Aftermath","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Poison Jab",["Crunch","Sucker Punch"],"Toxic",["Taunt","Sucker Punch"]],"doubles":["Poison Jab","Sucker Punch","Toxic","Protect"]},
 "bronzongmega": {"ability":"Levitate","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Gyro Ball","Body Press","Stealth Rock","Iron Defense"],"doubles":["Gyro Ball","Body Press","Trick Room","Protect"]},
 "chatotmega": {"ability":"Tangled Feet","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Boomburst","Chatter","Heat Wave",["Nasty Plot","Encore"]],"doubles":[["Hyper Voice","Boomburst"],"Chatter","Heat Wave","Protect"]},
 "spiritombmega": {"ability":"Pressure","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Shadow Ball","Dark Pulse","Recover",["Will-O-Wisp","Calm Mind"]],"doubles":["Shadow Ball","Dark Pulse","Recover","Protect"]},
 "hippowdonmega": {"ability":"Sand Stream","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Earthquake","Slack Off","Stealth Rock",["Whirlwind","Stone Edge"]],"doubles":[["High Horsepower","Earthquake"],"Rock Slide","Slack Off","Protect"]},
 "drapionmega": {"ability":"Battle Armor","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Cross Poison","Night Slash","Earthquake","Ice Fang"],"doubles":["Cross Poison","Night Slash","Ice Fang","Protect"]},
 "toxicroakmega": {"ability":"Dry Skin","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Drain Punch","Poison Jab","Sucker Punch","Swords Dance"],"doubles":["Drain Punch","Poison Jab","Fake Out","Protect"]},
 "carnivinemega": {"ability":"Levitate","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Power Whip","Seed Bomb"],"Strength Sap","Crunch",["Knock Off","Sleep Powder"]],"doubles":[["Power Whip","Seed Bomb"],"Strength Sap","Crunch","Protect"]},
 "lumineonmega": {"ability":"Storm Drain","nature":"Calm","role":"bulkySpecial","evs":{"hp":252,"spd":252,"spa":4},"singles":[["Surf","Scald"],"Moonblast",["U-turn","Flip Turn"],["Roost","Toxic","Ice Beam"]],"doubles":[["Muddy Water","Scald","Surf"],"Moonblast",["Tailwind","Icy Wind"],"Protect"]},
 "weavilemega": {"ability":"Pressure","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Knock Off",["Triple Axel","Icicle Crash"],"Ice Shard","Swords Dance"],"doubles":["Fake Out","Knock Off",["Triple Axel","Icicle Crash"],"Protect"]},
 "magnezonemega": {"ability":"Magnet Pull","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Flash Cannon","Volt Switch",["Body Press","Iron Defense"]],"doubles":["Thunderbolt","Flash Cannon",["Electroweb","Volt Switch"],"Protect"]},
 "lickilickymega": {"ability":"Own Tempo","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Body Slam","Knock Off","Power Whip","Wish"],"doubles":["Body Slam","Knock Off","Power Whip","Protect"]},
 "rhyperiormega": {"ability":"Solid Rock","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake","Stone Edge",["Ice Punch","Megahorn"],["Stealth Rock","Swords Dance"]],"doubles":[["High Horsepower","Earthquake"],"Rock Slide",["Ice Punch","Megahorn"],"Protect"]},
 "tangrowthmega": {"ability":"Regenerator","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Giga Drain",["Sludge Bomb","Focus Blast"],["Knock Off","Ancient Power"],["Sleep Powder","Synthesis"]],"doubles":["Giga Drain",["Sludge Bomb","Focus Blast"],["Rage Powder","Sleep Powder"],"Protect"]},
 "electiviremega": {"ability":"Motor Drive","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Wild Charge","Ice Punch","Earthquake",["Cross Chop","Volt Switch"]],"doubles":["Wild Charge","Ice Punch",["Cross Chop","Low Kick"],"Protect"]},
 "magmortarmega": {"ability":"Flame Body","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Fire Blast","Focus Blast","Thunderbolt",["Psychic","Scorching Sands"]],"doubles":["Heat Wave","Focus Blast","Thunderbolt","Protect"]},
 "togekissmega": {"ability":"Serene Grace","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Air Slash","Hyper Voice",["Thunder Wave","Nasty Plot"],"Roost"],"doubles":["Air Slash","Hyper Voice","Follow Me","Protect"]},
 "yanmegamega": {"ability":"Speed Boost","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Bug Buzz","Hurricane","Hypnosis",["Giga Drain","Psychic"]],"doubles":["Bug Buzz","Hurricane","Hypnosis","Protect"]},
 "leafeonmega": {"ability":"Leaf Guard","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"hp":4},"singles":["Leaf Blade","Swords Dance","Knock Off","Synthesis"],"doubles":["Leaf Blade","Grassy Glide","Swords Dance","Protect"]},
 "glaceonmega": {"ability":"Ice Body","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Hyper Voice","Shadow Ball",["Freeze-Dry","Water Pulse"],["Wish","Protect"]],"doubles":["Hyper Voice","Shadow Ball",["Blizzard","Freeze-Dry"],"Protect"]},
 "gliscormega": {"ability":"Hyper Cutter","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake","Knock Off","Swords Dance","Roost"],"doubles":["High Horsepower","Knock Off",["Tailwind","Swords Dance"],"Protect"]},
 "mamoswinemega": {"ability":"Thick Fat","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake","Icicle Crash","Ice Shard",["Knock Off","Stealth Rock"]],"doubles":["High Horsepower","Icicle Crash","Ice Shard","Protect"]},
 "porygonzmega": {"ability":"Adaptability","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Tri Attack","Shadow Ball","Thunderbolt","Nasty Plot"],"doubles":["Tri Attack","Shadow Ball",["Ice Beam","Thunderbolt"],"Protect"]},
 "probopassmega": {"ability":"Sturdy","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"doublesNature":"Relaxed","doublesEvs":{"hp":252,"def":252,"spd":4},"singles":["Power Gem","Flash Cannon","Body Press","Stealth Rock"],"doubles":["Body Press","Iron Defense","Power Gem","Protect"]},
 "dusknoirmega": {"ability":"Pressure","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"doublesSpeedIV":0,"singles":["Poltergeist","Shadow Sneak","Earthquake","Recover"],"doubles":["Poltergeist","Recover","Trick Room","Protect"]},
 "rotommega": {"ability":"Levitate","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Shadow Ball","Volt Switch","Will-O-Wisp"],"doubles":["Thunderbolt","Shadow Ball","Will-O-Wisp","Protect"]},
 "rotomheatmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Overheat","Volt Switch",["Will-O-Wisp","Pain Split"]],"doubles":["Thunderbolt","Overheat",["Will-O-Wisp","Electroweb"],"Protect"]},
 "rotomwashmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Hydro Pump","Volt Switch",["Will-O-Wisp","Pain Split"]],"doubles":["Thunderbolt","Hydro Pump",["Will-O-Wisp","Electroweb"],"Protect"]},
 "rotomfrostmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Blizzard","Volt Switch",["Will-O-Wisp","Pain Split"]],"doubles":["Thunderbolt","Blizzard",["Will-O-Wisp","Electroweb"],"Protect"]},
 "rotomfanmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Air Slash","Volt Switch",["Will-O-Wisp","Pain Split"]],"doubles":["Thunderbolt","Air Slash",["Will-O-Wisp","Electroweb"],"Protect"]},
 "rotommowmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Leaf Storm","Volt Switch",["Will-O-Wisp","Pain Split"]],"doubles":["Thunderbolt","Leaf Storm",["Will-O-Wisp","Electroweb"],"Protect"]},
 "uxiemega": {"ability":"Levitate","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Psychic","Stealth Rock","Thunder Wave",["U-turn","Memento"]],"doubles":["Psychic","Thunder Wave","Helping Hand","Protect"]},
 "mespritmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Psychic","Dazzling Gleam","U-turn",["Healing Wish","Thunder Wave"]],"doubles":["Psychic","Dazzling Gleam","Helping Hand","Protect"]},
 "azelfmega": {"ability":"Levitate","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":[["Zen Headbutt","Psycho Cut"],["Drain Punch","Brick Break"],"Knock Off","U-turn"],"doubles":[["Zen Headbutt","Psycho Cut"],["Drain Punch","Brick Break"],["Knock Off","Ice Punch"],"Protect"]},
 "regigigasmega": {"ability":"Slow Start","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Body Slam","Crush Grip"],"Drain Punch","Knock Off","Protect"],"doubles":[["Body Slam","Crush Grip"],"Drain Punch","Knock Off","Protect"]},
 "cresseliamega": {"ability":"Levitate","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Psychic","Moonblast","Moonlight","Calm Mind"],"doubles":["Psychic","Moonblast",["Lunar Blessing","Helping Hand"],"Trick Room"]},
 "phionemega": {"ability":"Hydration","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Surf",["Ice Beam","Dazzling Gleam"],"Rain Dance","Rest"],"doubles":[["Muddy Water","Surf"],["Dazzling Gleam","Ice Beam"],"Rain Dance","Protect"]},
 "manaphymega": {"ability":"Hydration","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Surf",["Dazzling Gleam","Alluring Voice"],"Tail Glow","Ice Beam"],"doubles":[["Muddy Water","Surf"],["Dazzling Gleam","Alluring Voice"],"Tail Glow","Protect"]},
 "shayminmega": {"ability":"Natural Cure","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spa":4},"singles":["Seed Flare",["Dazzling Gleam","Earth Power"],["Synthesis","Rest"],["Leech Seed","Protect"]],"doubles":["Seed Flare",["Dazzling Gleam","Earth Power"],["Helping Hand","Leech Seed"],"Protect"]},
 "shayminskymega": {"ability":"Serene Grace","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Seed Flare","Air Slash","Earth Power",["Synthesis","Growth"]],"doubles":["Seed Flare","Air Slash","Earth Power","Protect"]},
 "dialgamega": {"ability":"Pressure","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Draco Meteor","Flash Cannon","Thunderbolt",["Stealth Rock","Earth Power"]],"doubles":["Dragon Pulse","Flash Cannon","Earth Power","Protect"]},
 "dialgaoriginmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Dragon Pulse","Flash Cannon","Earth Power","Stealth Rock"],"doubles":["Dragon Pulse","Flash Cannon","Earth Power","Protect"]},
 "palkiamega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Spacial Rend","Hydro Pump","Thunderbolt","Earth Power"],"doubles":["Spacial Rend","Hydro Pump","Earth Power","Protect"]},
 "palkiaoriginmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Spacial Rend","Hydro Pump","Thunderbolt","Earth Power"],"doubles":["Spacial Rend","Hydro Pump","Earth Power","Protect"]},
 "giratinamega": {"ability":"Pressure","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Poltergeist","Dragon Tail","Will-O-Wisp",["Pain Split","Defog"]],"doubles":[["Poltergeist","Shadow Claw"],"Dragon Claw","Will-O-Wisp","Protect"]},
 "giratinaoriginmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Shadow Ball","Draco Meteor","Aura Sphere","Will-O-Wisp"],"doubles":["Shadow Ball","Dragon Pulse","Aura Sphere","Protect"]},
 "arceusmega": {"ability":"Multitype","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Judgment","Earth Power","Calm Mind","Recover"],"doubles":["Judgment","Earth Power","Recover","Protect"]},
 "victinimega": {"ability":"Victory Star","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["V-create","Bolt Strike","Zen Headbutt","U-turn"],"doubles":["V-create","Bolt Strike","Zen Headbutt","Protect"]},
 "serperiormega": {"ability":"Contrary","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Leaf Storm","Dragon Pulse","Glare",["Substitute","Synthesis"]],"doubles":["Leaf Storm","Dragon Pulse","Glare","Protect"]},
 "samurottmega": {"ability":"Torrent","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Razor Shell","Aqua Cutter"],["Sacred Sword","Night Slash"],"Aqua Jet","Swords Dance"],"doubles":[["Razor Shell","Aqua Cutter"],["Sacred Sword","Night Slash"],"Aqua Jet","Protect"]},
 "watchogmega": {"ability":"Analytic","nature":"Careful","role":"bulkyPhysical","evs":{"hp":252,"spd":252,"def":4},"singles":["Super Fang","Knock Off","Thunder Wave",["Hypnosis","Protect"]],"doubles":["Super Fang","Knock Off","Thunder Wave","Protect"]},
 "stoutlandmega": {"ability":"Intimidate","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":[["Body Slam","Double-Edge","Facade","Retaliate","Strength","Take Down"],"Crunch",["Superpower","Play Rough","Psychic Fangs","Iron Head"],["Ice Fang","Fire Fang","Thunder Fang","Wild Charge"]],"doubles":[["Body Slam","Double-Edge","Facade","Retaliate","Strength","Take Down"],"Crunch",["Ice Fang","Play Rough","Fire Fang","Thunder Fang"],"Protect"]},
 "liepardmega": {"ability":"Prankster","nature":"Naive","role":"physical","evs":{"atk":252,"spe":252,"spa":4},"singles":["Knock Off","Sucker Punch","U-turn",["Play Rough","Seed Bomb","Shadow Claw","Gunk Shot","Thunder Wave"]],"doubles":["Fake Out","Knock Off","Encore","Protect"]},
 "simisagemega": {"ability":"Overgrow","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Seed Bomb","Low Kick","Knock Off",["Rock Slide","Gunk Shot","Shadow Claw","Taunt"]],"doubles":["Seed Bomb","Low Kick","Knock Off","Protect"]},
 "simisearmega": {"ability":"Blaze","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Flamethrower","Psychic","Focus Blast","Nasty Plot"],"doubles":["Heat Wave","Psychic","Focus Blast","Protect"]},
 "simipourmega": {"ability":"Torrent","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Surf","Ice Beam","Grass Knot","Nasty Plot"],"doubles":[["Scald","Surf","Hydro Pump"],"Ice Beam","Grass Knot","Protect"]},
 "musharnamega": {"ability":"Synchronize","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"def":4},"singles":["Psychic","Moonlight","Calm Mind","Dazzling Gleam"],"doubles":["Psychic","Helping Hand","Trick Room","Protect"]},
 "unfezantmega": {"ability":"Super Luck","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Brave Bird","U-turn",["Roost","Quick Attack"],["Facade","Steel Wing","Taunt"]],"doubles":["Brave Bird","Tailwind",["Quick Attack","Facade"],"Protect"]},
 "zebstrikamega": {"ability":"Lightning Rod","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Wild Charge","Flare Blitz",["Double-Edge","Facade"],["Low Kick","Quick Attack","Stomp","Volt Switch"]],"doubles":["Wild Charge","Flare Blitz",["Double-Edge","Facade"],"Protect"]},
 "gigalithmega": {"ability":"Sand Stream","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Stone Edge","Earthquake","Stealth Rock",["Heavy Slam","Iron Head"]],"doubles":["Rock Slide",["Stomping Tantrum","Earthquake"],["Wide Guard","Heavy Slam","Iron Head"],"Protect"]},
 "swoobatmega": {"ability":"Simple","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Stored Power","Calm Mind","Air Slash",["Roost","Substitute"]],"doubles":["Stored Power","Calm Mind","Air Slash","Protect"]},
 "conkeldurrmega": {"ability":"Guts","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Drain Punch","Mach Punch","Knock Off",["Ice Punch","Stone Edge"]],"doubles":["Drain Punch","Mach Punch","Knock Off","Protect"]},
 "seismitoadmega": {"ability":"Water Absorb","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Boomburst","Earth Power",["Sludge Bomb","Sludge Wave"],["Stealth Rock","Knock Off"]],"doubles":["Boomburst","Earth Power",["Sludge Bomb","Sludge Wave"],"Protect"]},
 "throhmega": {"ability":"Guts","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Circle Throw","Storm Throw"],"Knock Off",["Stone Edge","Rock Slide"],"Bulk Up"],"doubles":[["Storm Throw","Superpower"],"Knock Off",["Stone Edge","Rock Slide"],"Protect"]},
 "sawkmega": {"ability":"Sturdy","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Close Combat","Knock Off",["Ice Punch","Stone Edge"],["Poison Jab","Earthquake"]],"doubles":["Close Combat","Knock Off",["Rock Slide","Ice Punch"],"Protect"]},
 "leavannymega": {"ability":"Swarm","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Horn Leech","X-Scissor","Swords Dance",["Knock Off","Poison Jab","Shadow Claw"]],"doubles":["Horn Leech","X-Scissor",["Sticky Web","Helping Hand"],"Protect"]},
 "whimsicottmega": {"ability":"Prankster","nature":"Timid","role":"fastSupport","evs":{"hp":252,"spe":252,"spa":4},"singles":["Moonblast","Giga Drain","Encore","Leech Seed"],"doubles":["Moonblast","Tailwind","Encore","Protect"]},
 "lilligantmega": {"ability":"Chlorophyll","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Giga Drain","Quiver Dance","Sleep Powder",["Pollen Puff","Petal Dance"]],"doubles":["Giga Drain","Quiver Dance",["Pollen Puff","Sleep Powder"],"Protect"]},
 "basculinmega": {"ability":"Reckless","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Wave Crash","Crunch","Aqua Jet","Flip Turn"],"doubles":["Wave Crash","Crunch","Aqua Jet","Protect"]},
 "basculinbluestripedmega": {"ability":"Rock Head","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Wave Crash","Head Smash","Aqua Jet","Crunch"],"doubles":["Wave Crash","Head Smash","Aqua Jet","Protect"]},
 "krookodilemega": {"ability":"Moxie","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Earthquake","Knock Off","Stone Edge","Close Combat"],"doubles":["High Horsepower","Knock Off","Rock Slide","Protect"]},
 "maractusmega": {"ability":"Water Absorb","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Giga Drain","Boomburst","Synthesis","Spikes"],"doubles":["Giga Drain","Boomburst",["Hyper Voice","Spiky Shield"],"Protect"]},
 "crustlemega": {"ability":"Sturdy","nature":"Adamant","role":"bulkyPhysical","evs":{"atk":252,"hp":252,"spd":4},"singles":["Shell Smash","Stone Edge","X-Scissor","Earthquake"],"doubles":["Shell Smash","Rock Slide","Earthquake","Protect"]},
 "sigilyphmega": {"ability":"Magic Guard","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Psychic","Air Slash","Calm Mind","Roost"],"doubles":["Psychic","Air Slash","Heat Wave","Protect"]},
 "cofagrigusmega": {"ability":"Mummy","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"def":4},"singles":["Shadow Ball","Will-O-Wisp","Body Press","Pain Split"],"doubles":["Shadow Ball","Will-O-Wisp","Trick Room","Protect"]},
 "carracostamega": {"ability":"Solid Rock","nature":"Adamant","role":"bulkyPhysical","evs":{"atk":252,"hp":252,"spd":4},"singles":["Shell Smash","Liquidation","Stone Edge","Aqua Jet"],"doubles":["Liquidation","Rock Slide","Shell Smash","Protect"]},
 "archeopsmega": {"ability":"Defeatist","nature":"Naive","role":"physical","evs":{"atk":252,"spe":252,"spa":4},"singles":["Stone Edge","Dual Wingbeat","Earthquake","U-turn"],"doubles":["Rock Slide","Dual Wingbeat","Heat Wave","Protect"]},
 "darmanitanmega": {"ability":"Sheer Force","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Flare Blitz","Earthquake","Rock Slide","U-turn"],"doubles":["Flare Blitz","Earthquake","Heat Wave","Protect"],"doublesNature":"Naive","doublesEvs":{"atk":252,"spe":252,"spa":4}},
 "garbodormega": {"ability":"Aftermath","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Gunk Shot","Drain Punch","Seed Bomb","Spikes"],"doubles":["Gunk Shot","Drain Punch","Stomping Tantrum","Protect"]},
 "zoroarkmega": {"ability":"Illusion","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Dark Pulse","Flamethrower","Focus Blast","Nasty Plot"],"doubles":["Dark Pulse","Flamethrower","Focus Blast","Protect"]},
 "cinccinomega": {"ability":"Skill Link","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Tail Slap","Knock Off","Triple Axel","U-turn"],"doubles":["Tail Slap","Knock Off","Triple Axel","Protect"]},
 "gothitellemega": {"ability":"Competitive","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Future Sight","Psyshock","Thunderbolt","Calm Mind"],"doubles":["Future Sight","Psychic","Helping Hand","Protect"]},
 "reuniclusmega": {"ability":"Magic Guard","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"def":4},"singles":["Psychic","Focus Blast","Calm Mind","Recover"],"doubles":["Psychic","Focus Blast","Trick Room","Protect"]},
 "swannamega": {"ability":"Hydration","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hurricane","Scald","Roost","Tailwind"],"doubles":["Air Slash","Scald","Tailwind","Protect"]},
 "vanilluxemega": {"ability":"Snow Warning","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hyper Voice","Freeze-Dry","Flash Cannon","Water Pulse"],"doubles":["Hyper Voice","Freeze-Dry","Flash Cannon","Protect"]},
 "sawsbuckmega": {"ability":"Sap Sipper","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Swords Dance"],"doubles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Protect"]},
 "sawsbucksummermega": {"ability":"Sap Sipper","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Swords Dance"],"doubles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Protect"]},
 "sawsbuckautumnmega": {"ability":"Sap Sipper","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Swords Dance"],"doubles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Protect"]},
 "sawsbuckwintermega": {"ability":"Sap Sipper","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Swords Dance"],"doubles":["Horn Leech","Double-Edge",["High Horsepower","Stomping Tantrum"],"Protect"]},
 "escavaliermega": {"ability":"Swarm","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Megahorn",["Close Combat","Brick Break","Reversal"],"Knock Off","Drill Run"],"doubles":["Megahorn",["Close Combat","Brick Break","Reversal"],"Drill Run","Protect"]},
 "amoongussmega": {"ability":"Regenerator","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Spore",["Giga Drain","Energy Ball"],["Sludge Bomb","Clear Smog"],["Synthesis","Pain Split","Protect"]],"doubles":["Spore","Rage Powder","Pollen Puff","Protect"]},
 "jellicentmega": {"ability":"Water Absorb","nature":"Calm","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":[["Scald","Surf"],"Shadow Ball","Recover","Will-O-Wisp"],"doubles":[["Water Spout","Scald","Surf"],"Shadow Ball","Recover","Protect"]},
 "alomomolamega": {"ability":"Regenerator","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Wish","Protect","Flip Turn",["Scald","Chilling Water"]],"doubles":["Wish","Helping Hand","Flip Turn","Protect"]},
 "galvantulamega": {"ability":"Compound Eyes","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Bug Buzz","Volt Switch","Sticky Web"],"doubles":["Thunderbolt","Bug Buzz",["Electroweb","Volt Switch"],"Protect"]},
 "ferrothornmega": {"ability":"Iron Barbs","nature":"Relaxed","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Power Whip","Gyro Ball","Leech Seed",["Spikes","Stealth Rock"]],"doubles":["Power Whip","Gyro Ball","Leech Seed","Protect"]},
 "klinklangmega": {"ability":"Clear Body","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Shift Gear","Gear Grind","Wild Charge",["Return","Facade"]],"doublesEvs":{"hp":252,"atk":252,"spd":4},"doubles":["Thunder Wave","Gear Grind","Wild Charge","Protect"]},
 "beheeyemmega": {"ability":"Analytic","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"def":4},"singles":[["Psychic","Psyshock"],"Shadow Ball",["Thunderbolt","Energy Ball"],"Recover"],"doubles":[["Psychic","Psyshock"],["Thunderbolt","Shadow Ball"],"Trick Room","Protect"]},
 "haxorusmega": {"ability":"Mold Breaker","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Dragon Claw",["Iron Head","Metal Claw"],"Earthquake","Dragon Dance"],"doubles":["Dragon Claw",["Iron Head","Metal Claw"],["Stomping Tantrum","High Horsepower","Earthquake"],"Protect"]},
 "bearticmega": {"ability":"Slush Rush","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Icicle Crash","Ice Punch"],"Close Combat","Aqua Jet","Swords Dance"],"doubles":[["Icicle Crash","Ice Punch"],"Close Combat","Aqua Jet","Protect"]},
 "cryogonalmega": {"ability":"Levitate","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Freeze-Dry","Recover","Rapid Spin","Ice Beam"],"doubles":["Freeze-Dry",["Blizzard","Ice Beam"],"Recover","Protect"]},
 "accelgormega": {"ability":"Sticky Hold","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Bug Buzz",["Focus Blast","Energy Ball"],"Giga Drain","Spikes"],"doubles":["Bug Buzz","Focus Blast",["Acid Spray","Giga Drain"],"Protect"]},
 "stunfiskmega": {"ability":"Static","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Earth Power","Discharge","Stealth Rock","Yawn"],"doubles":["Earth Power","Thunderbolt",["Electroweb","Yawn"],"Protect"]},
 "mienshaomega": {"ability":"Regenerator","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Close Combat","U-turn","Knock Off","Stone Edge"],"doubles":["Close Combat","Fake Out","U-turn","Protect"]},
 "druddigonmega": {"ability":"Rough Skin","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Dragon Claw","Rock Slide","Glare","Stealth Rock"],"doubles":["Dragon Claw","Rock Slide","Glare","Protect"]},
 "bouffalantmega": {"ability":"Reckless","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Head Charge","Earthquake","Wild Charge","Swords Dance"],"doubles":["Head Charge","Wild Charge",["Stomping Tantrum","High Horsepower","Rock Slide"],"Protect"]},
 "braviarymega": {"ability":"Defiant","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Brave Bird","Close Combat","U-turn","Roost"],"doubles":["Brave Bird","Close Combat","Tailwind","Protect"]},
 "mandibuzzmega": {"ability":"Overcoat","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"def":4},"singles":["Foul Play","Roost","Knock Off",["Defog","Toxic"]],"doubles":["Foul Play","Roost","Tailwind","Protect"]},
 "heatmormega": {"ability":"Flash Fire","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Flamethrower","Earth Power","Giga Drain","Focus Blast"],"doubles":["Flamethrower","Earth Power","Giga Drain","Protect"]},
 "durantmega": {"ability":"Hustle","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Iron Head","X-Scissor","Crunch","Hone Claws"],"doubles":["Iron Head","X-Scissor","Rock Slide","Protect"]},
 "hydreigonmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Dark Pulse","Dragon Pulse","Nasty Plot","Flash Cannon"],"doubles":["Dark Pulse","Dragon Pulse","Heat Wave","Protect"]},
 "volcaronamega": {"ability":"Flame Body","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Fiery Dance","Bug Buzz","Giga Drain","Quiver Dance"],"doubles":["Heat Wave","Bug Buzz","Giga Drain","Protect"]},
 "cobalionmega": {"ability":"Justified","nature":"Jolly","role":"bulkyPhysical","evs":{"hp":252,"spe":252,"atk":4},"singles":["Iron Head","Close Combat","Stealth Rock",["Volt Switch","Taunt"]],"doubles":["Iron Head","Close Combat","Helping Hand","Protect"]},
 "terrakionmega": {"ability":"Justified","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Stone Edge","Close Combat","Earthquake","Swords Dance"],"doubles":["Rock Slide","Close Combat",["Stomping Tantrum","Earthquake"],"Protect"]},
 "virizionmega": {"ability":"Justified","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Giga Drain",["Aura Sphere","Focus Blast"],"Calm Mind",["Air Slash","Stone Edge"]],"doubles":["Giga Drain",["Aura Sphere","Focus Blast"],["Helping Hand","Air Slash"],"Protect"]},
 "tornadusmega": {"ability":"Prankster","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hurricane","Focus Blast","Taunt","U-turn"],"doubles":["Hurricane","Tailwind","Taunt","Protect"]},
 "tornadustherianmega": {"ability":"Regenerator","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Drill Peck","Knock Off","U-turn",["Superpower","Brick Break"]],"doubles":["Drill Peck","Knock Off","Tailwind","Protect"]},
 "thundurusmega": {"ability":"Prankster","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt",["Focus Blast","Grass Knot"],"Volt Switch","Nasty Plot"],"doubles":["Thunderbolt",["Electroweb","Discharge"],["Focus Blast","Grass Knot"],"Protect"]},
 "thundurustherianmega": {"ability":"Volt Absorb","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Focus Blast","Grass Knot","Nasty Plot"],"doubles":["Thunderbolt","Electroweb",["Focus Blast","Grass Knot"],"Protect"]},
 "landorusmega": {"ability":"Sand Force","nature":"Naive","role":"special","evs":{"spa":252,"spe":252,"atk":4},"singles":["Earth Power","Rock Slide","U-turn",["Sludge Bomb","Focus Blast"]],"doubles":["Earth Power","Rock Slide",["Sandsear Storm","Sludge Bomb"],"Protect"]},
 "landorustherianmega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake","Stone Edge","U-turn","Stealth Rock"],"doubles":[["Stomping Tantrum","Earthquake"],"Rock Slide","U-turn","Protect"]},
 "reshirammega": {"ability":"Turboblaze","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Blue Flare","Dragon Pulse","Earth Power","Roost"],"doubles":["Heat Wave","Dragon Pulse","Earth Power","Protect"]},
 "zekrommega": {"ability":"Teravolt","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Bolt Strike","Dragon Claw","Dragon Dance","Crunch"],"doubles":["Bolt Strike","Dragon Claw","Rock Slide","Protect"]},
 "kyuremmega": {"ability":"Pressure","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Ice Beam","Dragon Pulse","Earth Power","Hyper Voice"],"doubles":["Hyper Voice","Dragon Pulse","Earth Power","Protect"]},
 "kyuremwhitemega": {"ability":"Turboblaze","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Ice Beam","Draco Meteor","Fusion Flare","Earth Power"],"doubles":["Blizzard","Dragon Pulse","Fusion Flare","Protect"]},
 "kyuremblackmega": {"ability":"Teravolt","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Icicle Spear","Dragon Claw","Fusion Bolt","Dragon Dance"],"doubles":["Icicle Spear","Dragon Claw","Fusion Bolt","Protect"]},
 "keldeomega": {"ability":"Justified","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Secret Sword","Surf","Icy Wind","Calm Mind"],"doubles":["Secret Sword","Hydro Pump","Icy Wind","Protect"]},
 "meloettamega": {"ability":"Serene Grace","nature":"Naive","role":"special","evs":{"spa":128,"atk":128,"spe":252},"singles":["Relic Song","Psychic","Close Combat","U-turn"],"doubles":["Relic Song","Psychic","Close Combat","Protect"]},
 "genesectmega": {"ability":"Download","nature":"Naive","role":"special","evs":{"atk":128,"spa":128,"spe":252},"singles":["U-turn","Iron Head","Flamethrower","Ice Beam"],"doubles":["Iron Head","Bug Buzz","Flamethrower","Protect"]},
 "diggersbymega": {"ability":"Huge Power","nature":"Adamant","role":"physical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake","Quick Attack","Return","Swords Dance"],"doubles":[["Stomping Tantrum","High Horsepower","Earthquake"],"Quick Attack",["Hammer Arm","Brick Break","Low Kick"],"Protect"],"doublesEvs":{"atk":252,"spe":252,"hp":4}},
 "talonflamemega": {"ability":"Gale Wings","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Brave Bird","Flare Blitz","Roost","U-turn"],"doubles":["Brave Bird","Flare Blitz","Tailwind","Protect"]},
 "vivillonmega": {"ability":"Compound Eyes","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Hurricane","Bug Buzz","Sleep Powder","Quiver Dance"],"doubles":["Hurricane","Bug Buzz","Sleep Powder","Protect"]},
 "florgesmega": {"ability":"Flower Veil","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spa":4},"singles":["Moonblast",["Giga Drain","Energy Ball"],"Synthesis","Calm Mind"],"doubles":["Moonblast",["Giga Drain","Energy Ball"],["Helping Hand","Pollen Puff"],"Protect"]},
 "gogoatmega": {"ability":"Sap Sipper","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Horn Leech","Head Smash","Milk Drink","Earthquake"],"doubles":["Horn Leech","Head Smash",["High Horsepower","Stomping Tantrum","Earthquake"],"Protect"]},
 "pangoromega": {"ability":"Iron Fist","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Drain Punch","Knock Off","Ice Punch","Parting Shot"],"doubles":["Drain Punch","Knock Off","Ice Punch","Protect"]},
 "furfroumega": {"ability":"Fur Coat","nature":"Careful","role":"specialwall","evs":{"hp":252,"spd":252,"atk":4},"singles":[["Headbutt","Return","Retaliate","Facade"],"Cotton Guard","Thunder Wave","U-turn"],"doubles":[["Headbutt","Return","Retaliate","Facade"],"Snarl","Thunder Wave","Protect"],"doublesNature":"Adamant","doublesEvs":{"hp":252,"atk":252,"spd":4}},
 "aegislashmega": {"ability":"Stance Change","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["King's Shield","Iron Head","Shadow Sneak","Sacred Sword"],"doubles":["King's Shield","Iron Head","Shadow Sneak","Sacred Sword"]},
 "aromatissemega": {"ability":"Aroma Veil","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Moonblast","Sludge Bomb","Trick Room","Wish"],"doubles":["Moonblast","Sludge Bomb","Trick Room","Heal Pulse"]},
 "slurpuffmega": {"ability":"Unburden","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Play Rough","Drain Punch",["Belly Drum","Cotton Guard"],["Return","Facade"]],"doubles":["Play Rough","Drain Punch","Helping Hand","Protect"]},
 "clawitzermega": {"ability":"Mega Launcher","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Water Pulse","Aura Sphere","Dark Pulse","Dragon Pulse"],"doubles":["Water Pulse","Aura Sphere","Dark Pulse","Protect"]},
 "helioliskmega": {"ability":"Dry Skin","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Hyper Voice","Dragon Pulse","Volt Switch"],"doubles":["Thunderbolt","Hyper Voice","Dragon Pulse","Protect"]},
 "tyrantrummega": {"ability":"Rock Head","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Head Smash","Dragon Claw","Crunch","Dragon Dance"],"doubles":["Head Smash","Dragon Claw","Crunch","Protect"]},
 "aurorusmega": {"ability":"Snow Warning","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Blizzard","Freeze-Dry","Dazzling Gleam","Aurora Veil"],"doubles":["Blizzard","Freeze-Dry","Ancient Power","Aurora Veil"]},
 "sylveonmega": {"ability":"Pixilate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Hyper Voice","Draining Kiss","Wish","Protect"],"doubles":["Hyper Voice","Draining Kiss","Wish","Protect"]},
 "dedennemega": {"ability":"Cheek Pouch","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Dazzling Gleam","Nuzzle","Volt Switch"],"doubles":["Dazzling Gleam","Nuzzle","Helping Hand","Protect"]},
 "carbinkmega": {"ability":"Clear Body","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press",["Moonblast","Power Gem"],"Stealth Rock","Iron Defense"],"doubles":["Body Press","Reflect","Light Screen","Protect"]},
 "goodramega": {"ability":"Gooey","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Dragon Pulse","Sludge Bomb","Flamethrower","Thunderbolt"],"doubles":["Dragon Pulse","Sludge Bomb","Flamethrower","Protect"]},
 "klefkimega": {"ability":"Prankster","nature":"Bold","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Foul Play","Spikes","Thunder Wave",["Dazzling Gleam","Flash Cannon"]],"doubles":["Reflect","Light Screen","Thunder Wave",["Dazzling Gleam","Flash Cannon"]]},
 "trevenantmega": {"ability":"Harvest","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Horn Leech","Shadow Claw","Will-O-Wisp","Leech Seed"],"doubles":["Horn Leech","Shadow Claw","Will-O-Wisp","Trick Room"]},
 "avaluggmega": {"ability":"Sturdy","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":["Body Press","Avalanche","Recover","Rapid Spin"],"doubles":["Body Press","Avalanche","Recover","Protect"]},
 "noivernmega": {"ability":"Infiltrator","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Boomburst","Dragon Pulse","Hurricane","Roost"],"doubles":["Boomburst","Dragon Pulse","Tailwind","Protect"]},
 "gourgeistsmallmega": {"ability":"Frisk","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":[["Seed Bomb","Power Whip"],"Will-O-Wisp","Leech Seed","Synthesis"],"doubles":[["Seed Bomb","Power Whip"],"Will-O-Wisp",["Trick Room","Shadow Sneak"],"Protect"]},
 "gourgeistmega": {"ability":"Frisk","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":[["Seed Bomb","Power Whip"],"Will-O-Wisp","Leech Seed","Synthesis"],"doubles":[["Seed Bomb","Power Whip"],"Will-O-Wisp",["Trick Room","Shadow Sneak"],"Protect"]},
 "gourgeistlargemega": {"ability":"Frisk","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":[["Seed Bomb","Power Whip"],"Will-O-Wisp","Leech Seed","Synthesis"],"doubles":[["Seed Bomb","Power Whip"],"Will-O-Wisp",["Trick Room","Shadow Sneak"],"Protect"]},
 "gourgeistsupermega": {"ability":"Frisk","nature":"Impish","role":"physicalwall","evs":{"hp":252,"def":252,"spd":4},"singles":[["Seed Bomb","Power Whip"],"Will-O-Wisp","Leech Seed","Synthesis"],"doubles":["Power Whip","Poltergeist","Trick Room","Protect"],"doublesNature":"Brave","doublesEvs":{"hp":252,"atk":252,"spd":4},"doublesSpeedIV":0,"doublesRole":"bulkyPhysical"},
 "xerneasmega": {"ability":"Fairy Aura","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Moonblast","Thunderbolt","Focus Blast","Calm Mind"],"doubles":["Dazzling Gleam","Moonblast","Thunderbolt","Protect"]},
 "yveltalmega": {"ability":"Dark Aura","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Dark Pulse","Oblivion Wing","Heat Wave","Roost"],"doubles":["Dark Pulse","Oblivion Wing","Heat Wave","Protect"]},
 "hoopamega": {"ability":"Magician","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Psychic","Shadow Ball","Focus Blast","Nasty Plot"],"doubles":["Psychic","Shadow Ball","Focus Blast","Protect"]},
 "hoopaunboundmega": {"ability":"Magician","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Hyperspace Fury","Psychic","Drain Punch","Dark Pulse"],"doubles":["Hyperspace Fury","Psychic","Dark Pulse","Protect"]},
 "volcanionmega": {"ability":"Water Absorb","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Steam Eruption","Flamethrower","Earth Power","Sludge Bomb"],"doubles":["Steam Eruption","Heat Wave","Earth Power","Protect"]},
 "decidueyemega": {"ability":"Overgrow","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Leaf Blade","Spirit Shackle","Shadow Sneak","Swords Dance"],"doubles":["Leaf Blade","Spirit Shackle",["Tailwind","Shadow Sneak"],"Protect"]},
 "incineroarmega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Flare Blitz","Knock Off",["Drain Punch","U-turn"],"Parting Shot"],"doubles":["Flare Blitz","Knock Off","Fake Out","Parting Shot"]},
 "primarinamega": {"ability":"Torrent","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Boomburst","Moonblast","Ice Beam","Calm Mind"],"doubles":["Hyper Voice","Moonblast","Ice Beam","Protect"]},
 "toucannonmega": {"ability":"Skill Link","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Rock Blast","Brave Bird","U-turn","Roost"],"doubles":["Rock Blast","Brave Bird","Bullet Seed","Protect"],"singlesNature":"Jolly","singlesEvs":{"atk":252,"spe":252,"hp":4},"singlesRole":"physical","doublesNature":"Brave","doublesSpeedIV":0,"doublesEvs":{"hp":252,"atk":252,"spd":4}},
 "gumshoosmega": {"ability":"Stakeout","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Double-Edge","Body Slam","Return"],"Crunch","Earthquake","U-turn"],"doubles":[["Body Slam","Double-Edge","Return"],"Crunch",["Stomping Tantrum","High Horsepower","Rock Slide"],"Protect"],"doublesNature":"Brave","doublesSpeedIV":0,"doublesEvs":{"hp":252,"atk":252,"spd":4}},
 "vikavoltmega": {"ability":"Levitate","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Thunderbolt","Bug Buzz","Energy Ball","Volt Switch"],"doubles":["Thunderbolt","Bug Buzz",["Electroweb","Energy Ball"],"Protect"]},
 "raticatealolamega": {"ability":"Hustle","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Crunch","Poison Jab",["Sucker Punch","Quick Attack"],"Swords Dance"],"doubles":["Crunch","Poison Jab",["Sucker Punch","Quick Attack"],"Protect"]},
 "raichualolamega": {"ability":"Surge Surfer","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt","Psychic","Focus Blast","Nasty Plot"],"doubles":["Thunderbolt","Psychic","Fake Out","Protect"]},
 "sandslashalolamega": {"ability":"Slush Rush","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Icicle Crash","Iron Head","Rapid Spin","Earthquake"],"doubles":["Icicle Crash","Iron Head","Earthquake","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},
 "ninetalesalolamega": {"ability":"Snow Warning","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Blizzard","Shadow Ball","Aurora Veil","Freeze-Dry"],"doubles":["Blizzard","Shadow Ball","Aurora Veil","Protect"]},
 "dugtrioalolamega": {"ability":"Tangling Hair","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Earthquake","Iron Head","Sucker Punch","Stone Edge"],"doubles":[["High Horsepower","Stomping Tantrum","Earthquake"],"Iron Head","Rock Slide","Protect"]},
 "persianalolamega": {"ability":"Fur Coat","nature":"Timid","role":"fastSupport","evs":{"hp":252,"spe":252,"spa":4},"singles":["Dark Pulse","Psychic","Parting Shot","Thunder Wave"],"doubles":["Fake Out","Parting Shot","Snarl","Protect"]},
 "golemalolamega": {"ability":"Galvanize","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Double-Edge","Heavy Slam","Earthquake","Fire Punch"],"doubles":[["Double-Edge","Body Slam","Return"],["Heavy Slam","Iron Head"],"Rock Slide","Protect"]},
 "mukalolamega": {"ability":"Poison Touch","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Poison Jab","Knock Off","Toxic","Drain Punch"],"doubles":["Poison Jab","Knock Off","Toxic","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},
 "exeggutoralolamega": {"ability":"Frisk","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Solar Beam","Dragon Pulse","Flamethrower","Synthesis"],"doubles":["Solar Beam","Dragon Pulse","Flamethrower","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0},
 "marowakalolamega": {"ability":"Lightning Rod","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Flare Blitz","Shadow Bone","Bonemerang","Swords Dance"],"doubles":["Flare Blitz","Shadow Bone","Bonemerang","Protect"]},
 "rapidashgalarmega": {"ability":"Pastel Veil","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":[["Double-Edge","Return","Body Slam"],"Psycho Cut","High Horsepower","Swords Dance"],"doubles":[["Double-Edge","Return","Body Slam"],"Psycho Cut","High Horsepower","Protect"]},
 "slowbrogalarmega": {"ability":"Quick Draw","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Shell Side Arm","Psychic","Slack Off",["Toxic","Flamethrower"]],"doubles":["Shell Side Arm","Psychic","Trick Room","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "weezinggalarmega": {"ability":"Neutralizing Gas","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Sludge Bomb","Strange Steam","Will-O-Wisp","Pain Split"],"doubles":["Sludge Bomb","Strange Steam","Will-O-Wisp","Protect"]},
 "articunogalarmega": {"ability":"Competitive","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Freezing Glare","Air Slash","Calm Mind","Recover"],"doubles":["Freezing Glare","Air Slash","Tailwind","Protect"]},
 "zapdosgalarmega": {"ability":"Defiant","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Thunderous Kick","Brave Bird","U-turn","Stomping Tantrum"],"doubles":["Thunderous Kick","Brave Bird",["Stomping Tantrum","U-turn"],"Protect"]},
 "moltresgalarmega": {"ability":"Berserk","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Fiery Wrath","Air Slash","Nasty Plot","Rest"],"doubles":["Fiery Wrath","Air Slash","Nasty Plot","Protect"]},
 "slowkinggalarmega": {"ability":"Regenerator","nature":"Quiet","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Sludge Bomb","Psychic","Flamethrower","Slack Off"],"doubles":["Sludge Bomb","Psychic","Trick Room","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "darmanitangalarmega": {"ability":"Gorilla Tactics","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Icicle Crash","Flare Blitz","Earthquake","U-turn"],"doubles":["Icicle Crash","Flare Blitz","Earthquake","Protect"]},
 "stunfiskgalarmega": {"ability":"Mimicry","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Earthquake",["Metal Claw","Heavy Slam","Gyro Ball","Flash Cannon","Snap Trap","Rock Slide"],"Stealth Rock","Yawn"],"doubles":[["Stomping Tantrum","Earthquake"],["Metal Claw","Heavy Slam","Gyro Ball","Flash Cannon","Snap Trap"],"Rock Slide","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "electrodehisuimega": {"ability":"Soundproof","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Thunderbolt",["Energy Ball","Giga Drain"],"Volt Switch","Taunt"],"doubles":["Thunderbolt",["Energy Ball","Giga Drain"],["Electroweb","Thunder Wave","Volt Switch"],"Protect"]},
 "typhlosionhisuimega": {"ability":"Blaze","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Flamethrower","Infernal Parade",["Focus Blast","Extrasensory"],"Will-O-Wisp"],"doubles":["Heat Wave","Infernal Parade","Focus Blast","Protect"]},
 "samurotthisuimega": {"ability":"Sharpness","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Ceaseless Edge",["Razor Shell","Aqua Cutter"],"Sacred Sword","Aqua Jet"],"doubles":["Ceaseless Edge",["Razor Shell","Aqua Cutter"],"Sacred Sword","Protect"]},
 "lilliganthisuimega": {"ability":"Hustle","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Victory Dance",["Leaf Blade","Solar Blade"],"Close Combat","Ice Spinner"],"doubles":["Leaf Blade","Close Combat","Sleep Powder","Protect"]},
 "zoroarkhisuimega": {"ability":"Illusion","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":[["Hyper Voice","Hyper Beam"],"Bitter Malice","Flamethrower","Nasty Plot"],"doubles":[["Hyper Voice","Hyper Beam"],"Bitter Malice","Flamethrower","Protect"]},
 "arcaninehisuimega": {"ability":"Rock Head","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Flare Blitz","Head Smash","Wild Charge","Extreme Speed"],"doubles":["Flare Blitz","Head Smash","Extreme Speed","Protect"],"doublesNature":"Jolly","doublesEvs":{"atk":252,"spe":252,"hp":4},"doublesSpeedIV":31},
 "braviaryhisuimega": {"ability":"Sheer Force","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Esper Wing","Air Slash","Calm Mind",["Roost","Hurricane"]],"doubles":["Esper Wing","Air Slash","Tailwind","Protect"]},
 "goodrahisuimega": {"ability":"Sap Sipper","nature":"Modest","role":"bulkySpecial","evs":{"hp":252,"spa":252,"spd":4},"singles":["Flash Cannon","Dragon Pulse","Flamethrower",["Thunderbolt","Acid Spray"]],"doubles":["Flash Cannon","Dragon Pulse","Flamethrower","Protect"]},
 "avalugghisuimega": {"ability":"Sturdy","nature":"Brave","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Mountain Gale","Avalanche"],"Rock Slide","Body Press","Recover"],"doubles":[["Mountain Gale","Avalanche"],"Rock Slide","Body Press","Protect"],"singlesSpeedIV":0,"doublesSpeedIV":0},
 "decidueyehisuimega": {"ability":"Scrappy","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":["Triple Arrows","Leaf Blade","Sucker Punch","Swords Dance"],"doubles":["Triple Arrows","Leaf Blade",["Tailwind","Sucker Punch"],"Protect"]},
 "taurospaldeacombatmega": {"ability":"Intimidate","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Close Combat","Earthquake","Stone Edge","Bulk Up"],"doubles":["Close Combat","Rock Slide","Earthquake","Protect"]},
 "taurospaldeablazemega": {"ability":"Intimidate","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Flare Blitz","Close Combat","Wild Charge","Earthquake"],"doubles":["Flare Blitz","Close Combat","Rock Slide","Protect"]},
 "taurospaldeaaquamega": {"ability":"Intimidate","nature":"Adamant","role":"bulkyPhysical","evs":{"hp":252,"atk":252,"spd":4},"singles":[["Wave Crash","Raging Bull"],"Close Combat","Body Press","Bulk Up"],"doubles":[["Wave Crash","Raging Bull"],"Close Combat","Body Press","Protect"]},
 "oricoriomega": {"ability":"Dancer","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Revelation Dance",["Hurricane","Air Slash"],"Quiver Dance","Roost"],"doubles":["Revelation Dance","Air Slash","Quiver Dance","Protect"]},
 "oricoriopompommega": {"ability":"Dancer","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Revelation Dance",["Hurricane","Air Slash"],"Quiver Dance","Roost"],"doubles":["Revelation Dance","Air Slash","Quiver Dance","Protect"]},
 "oricoriopaumega": {"ability":"Dancer","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Revelation Dance",["Hurricane","Air Slash"],"Quiver Dance","Roost"],"doubles":["Revelation Dance","Air Slash","Icy Wind","Protect"]},
 "oricoriosensumega": {"ability":"Dancer","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Revelation Dance",["Hurricane","Air Slash"],"Quiver Dance","Roost"],"doubles":["Revelation Dance","Air Slash","Icy Wind","Protect"]},
 "ribombeemega": {"ability":"Shield Dust","nature":"Timid","role":"special","evs":{"spa":252,"spe":252,"hp":4},"singles":["Moonblast","Bug Buzz","Quiver Dance","Sticky Web"],"doubles":["Moonblast","Pollen Puff","Tailwind","Protect"]},
 "lycanrocmega": {"ability":"Sand Rush","nature":"Adamant","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Stone Edge","Stomping Tantrum","Accelerock","Swords Dance"],"doubles":["Rock Slide",["Stomping Tantrum","Drill Run"],"Accelerock","Protect"]},
 "lycanrocmidnightmega": {"ability":"No Guard","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Stone Edge","Crunch","Close Combat","Swords Dance"],"doubles":["Stone Edge","Crunch","Close Combat","Protect"]},
 "lycanrocduskmega": {"ability":"Tough Claws","nature":"Jolly","role":"physical","evs":{"atk":252,"spe":252,"hp":4},"singles":["Accelerock","Close Combat","Crunch","Swords Dance"],"doubles":["Accelerock","Close Combat","Crunch","Protect"]}
};
export function refinePreset(dex,p,form,pool,format='singles'){
 const s={...p.set,moves:[...p.set.moves],evs:{...p.set.evs},...(p.set.ivs?{ivs:{...p.set.ivs}}:{})},bs=form.baseStats;
 const ability=p.megaAbility||s.ability,a=id(ability);let item=dex.items.get(s.item),held=id(s.item);const custom=p.source==='Approved custom Mega build'||p.source.includes('Approved custom Mega build');
 const changes=[];
 const setMoves=(moves,reason)=>{if(moves.join('|')!==s.moves.join('|')){s.moves=moves;changes.push(reason);}};
 const ms=()=>s.moves.map(n=>dex.moves.get(n)),has=n=>ms().some(m=>m.id===n);
 const type=m=>effectiveMoveType(m,form,item,ability);
 const strength=k=>k==='atk'&&['hugepower','purepower'].includes(a)?bs[k]*2:bs[k];
 let main=held==='choiceband'?'atk':held==='choicespecs'?'spa':(s.evs.atk||0)>(s.evs.spa||0)?'atk':(s.evs.spa||0)>(s.evs.atk||0)?'spa':strength('atk')>strength('spa')?'atk':'spa';
 const valid=m=>m.exists&&pool.has(m.id)&&!isOtherGimmickMove(m)&&(!m.isNonstandard||['Past','Unobtainable'].includes(m.isNonstandard));
 const compatible=moves=>coherentMoves(dex,moves,ability,s.item,form.types);
 const candidates=[...pool].map(n=>dex.moves.get(n)).filter(m=>valid(m)&&attack(m)&&!excluded.has(m.id)&&!m.ohko&&!m.flags?.charge&&!m.flags?.recharge&&!utility.has(m.id)&&(m.basePower>=55||['lowkick','grassknot','gyroball','heavyslam','heatcrash','eruption','waterspout'].includes(m.id)));
 const power=m=>(m.basePower||75)*(m.accuracy===true?1:(m.accuracy||100)/100)*(Array.isArray(m.multihit)?a==='skilllink'?m.multihit[1]:3:m.multihit||1)*(m.recoil&&a!=='rockhead' ? .85 : 1);
 const rank=(m,others)=>power(m)*(form.types.includes(type(m))?1.5:1)*(stat(m)===main?1:.62)*(others.some(n=>type(n)===type(m)&&direct(n)) ? .5 : 1)+(m.priority>0?12:0);
 function replace(index,filter,reason){
  const others=ms().filter((_,i)=>i!==index),used=new Set(others.map(m=>m.id));
  const choices=candidates.filter(m=>!used.has(m.id)&&filter(m)).sort((a,b)=>rank(b,others)-rank(a,others));
  for(const m of choices){const moves=s.moves.map((n,i)=>i===index?m.name:n);if(compatible(moves)){setMoves(moves,reason);return true;}}
  return false;
 }
 function supportReplace(index,names,reason){
  for(const name of names){const m=dex.moves.get(name);if(!valid(m)||has(m.id))continue;
   const moves=s.moves.map((n,i)=>i===index?m.name:n);
   if(compatible(moves)){setMoves(moves,reason);return true;}
  }return false;
 }
 // Explicit, documented mixed attacker. Both attacks are genuinely useful.
 if(p.id==='pheromosa'){
  s.moves=format==='doubles'?['Close Combat','U-turn','Ice Beam','Protect']:['Close Combat','U-turn','Ice Beam','Poison Jab'];
  s.item='Life Orb';s.ability='Beast Boost';s.nature='Naive';s.evs={atk:252,spa:4,spe:252};s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:['Mixed attacker with maximum Speed and non-reducing nature']};
 }
 // Individual second-pass corrections from the exact audit output.
 function install(moves,{nature,evs,item:heldItem}={},reason){
  if(moves.some(n=>!valid(dex.moves.get(n))))return false;
  const previous=s.item;if(heldItem)s.item=heldItem;
  if(!dex.items.get(s.item).exists||!compatible(moves)){s.item=previous;return false;}
  setMoves(moves,reason);if(nature)s.nature=nature;if(evs)s.evs=evs;
  item=dex.items.get(s.item);held=id(s.item);main=(s.evs.atk||0)>(s.evs.spa||0)?'atk':(s.evs.spa||0)>(s.evs.atk||0)?'spa':strength('atk')>strength('spa')?'atk':'spa';
  if(!changes.includes(reason))changes.push(reason);return true;
 }
 if(johtoBatchPresets[p.id]){
  const b=johtoBatchPresets[p.id],moves=b[format].map(n=>Array.isArray(n)?n.find(v=>valid(dex.moves.get(v))):n);
  // Explicitly retain the restricted movepools and weather-dependent sets.
  if(moves.some(n=>!n||!valid(dex.moves.get(n))))throw Error('Invalid '+p.id+' '+format+' preset: '+JSON.stringify(b[format]));
  s.moves=[...moves];s.ability=b.ability;s.nature=b[format+'Nature']||b.nature;s.evs={...(b[format+'Evs']||b.evs)};
  if(p.id==='unownmega')delete s.ivs;
  else s.ivs={hp:31,atk:moves.some(n=>dex.moves.get(n).category==='Physical')?31:0,def:31,spa:31,spd:31,spe:b[format+'SpeedIV']??(['Relaxed','Quiet'].includes(s.nature)?0:31)};
  return {...p,set:s,role:b[format+'Role']||b.role,review:['Johto curated preset']};
 }
 if(p.id==='jumpluffmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Seed Bomb','Tailwind','Sleep Powder','Protect']:['Seed Bomb','Aerial Ace','U-turn','Strength Sap'];
  if(!install(moves,{nature:'Adamant',evs:{atk:252,spe:252,hp:4}},'Mega Jumpluff Wind Rider fast physical attacker / Tailwind utility'))throw Error('Invalid Mega Jumpluff '+format+' preset');
  s.ability='Infiltrator';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:doubles?'fastSupport':'physical',review:changes};
 }
 if(p.id==='politoedmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Muddy Water','Hyper Voice','Helping Hand','Protect']:['Scald','Ice Beam','Encore','Toxic'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,def:4}},'Mega Politoed Drizzle bulky special attacker / rain support'))throw Error('Invalid Mega Politoed '+format+' preset');
  s.ability='Drizzle';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='sudowoodomega'){
  const doubles=format==='doubles';
  const moves=doubles?['Rock Slide','Horn Leech','High Horsepower','Protect']:['Stone Edge','Horn Leech','Earthquake','Sucker Punch'];
  if(!install(moves,{nature:doubles?'Brave':'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Sudowoodo Petrified Wood bulky physical attacker'))throw Error('Invalid Mega Sudowoodo '+format+' preset');
  s.ability='Sturdy';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:doubles?0:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='azumarillmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Liquidation','Play Rough','Aqua Jet','Protect']:['Liquidation','Play Rough','Aqua Jet','Knock Off'];
  if(!install(moves,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Azumarill Water Bubble bulky physical attacker'))throw Error('Invalid Mega Azumarill '+format+' preset');
  s.ability='Huge Power';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='bellossommega'){
  const doubles=format==='doubles';
  const moves=doubles?['Pollen Puff','Giga Drain','Dazzling Gleam','Protect']:['Quiver Dance','Giga Drain','Moonblast','Strength Sap'];
  if(!install(moves,{nature:doubles?'Modest':'Timid',evs:doubles?{hp:252,spa:252,def:4}:{spa:252,spe:252,def:4}},'Mega Bellossom Dancer sweeper / Pollen Puff support'))throw Error('Invalid Mega Bellossom '+format+' preset');
  s.ability='Chlorophyll';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='xatumega'){
  const doubles=format==='doubles';
  const moves=doubles?['Psychic','Heat Wave','Tailwind','Protect']:['Psychic','Heat Wave','U-turn','Roost'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Xatu Premonition attacker'))throw Error('Invalid Mega Xatu '+format+' preset');
  s.ability='Magic Bounce';s.ivs={hp:31,atk:doubles?0:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='lanturnmega'){
  const moves=format==='doubles'?['Muddy Water','Electroweb','Volt Switch','Protect']:['Scald','Thunderbolt','Ice Beam','Volt Switch'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,def:4}},'Mega Lanturn Regenerator pivot'))throw Error('Invalid Mega Lanturn '+format+' preset');
  s.ability='Volt Absorb';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='crobatmega'){
  const moves=format==='doubles'?['Brave Bird','Cross Poison','Tailwind','Protect']:['Brave Bird','Cross Poison','U-turn','Roost'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Crobat Merciless attacker'))throw Error('Invalid Mega Crobat '+format+' preset');
  s.ability='Inner Focus';
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='ariadosmega'){
  const doubles=format==='doubles';
  const moves=doubles?['First Impression','Poison Jab','Leech Life','Protect']:['First Impression','Leech Life','Poison Jab','Sucker Punch'];
  if(!install(moves,{nature:doubles?'Brave':'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Ariados Arena Trap attacker'))throw Error('Invalid Mega Ariados '+format+' preset');
  s.ability='Insomnia';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:doubles?0:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='ledianmega'){
  const moves=format==='doubles'?['Drain Punch','Bullet Punch','Ice Punch','Protect']:['Drain Punch','U-turn','Knock Off','Bullet Punch'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Ledian Huge Power attacker'))throw Error('Invalid Mega Ledian '+format+' preset');
  s.ability='Iron Fist';
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='noctowlmega'){
  const moves=format==='doubles'?['Hyper Voice','Air Slash','Tailwind','Protect']:['Boomburst','Shadow Ball','Roost','Nasty Plot'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Noctowl Tinted Lens attacker'))throw Error('Invalid Mega Noctowl '+format+' preset');
  s.ability='Tinted Lens';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='furretmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Body Slam','Knock Off','Follow Me','Protect']:['Double-Edge','Knock Off','U-turn','Tidy Up'];
  const evs=doubles?{hp:252,atk:252,spd:4}:{atk:252,spe:252,spd:4};
  if(!install(moves,{nature:doubles?'Adamant':'Jolly',evs},'Mega Furret Stakeout attacker'))throw Error('Invalid Mega Furret '+format+' preset');
  s.ability='Frisk';
  return {...p,set:s,role:doubles?'bulkyPhysical':'physical',review:changes};
 }
 if(p.id==='typhlosionmega'){
  const moves=format==='doubles'?['Eruption','Heat Wave','Scorching Sands','Protect']:['Eruption','Flamethrower','Scorching Sands','Focus Blast'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Typhlosion White Smoke attacker'))throw Error('Invalid Mega Typhlosion '+format+' preset');
  s.ability='Flash Fire';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='mewmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Heat Wave','Dazzling Gleam','Earth Power','Protect']:['U-turn','Knock Off','Close Combat','Ice Spinner'];
  const evs=doubles?{spa:252,spe:252,spd:4}:{atk:252,spe:252,spd:4};
  if(!install(moves,{nature:doubles?'Timid':'Jolly',evs},'Mega Mew Protean attacker'))throw Error('Invalid Mega Mew '+format+' preset');
  s.ability='Synchronize';s.ivs={hp:31,atk:doubles?0:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:doubles?'special':'physical',review:changes};
 }
 if(p.id==='moltresmega'){
  const moves=format==='doubles'?['Heat Wave','Air Slash','Scorching Sands','Protect']:['Flamethrower','Hurricane','Scorching Sands','Roost'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Moltres Regenerator attacker'))throw Error('Invalid Mega Moltres '+format+' preset');
  s.ability='Flame Body';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='zapdosmega'){
  const moves=format==='doubles'?['Thunderbolt','Heat Wave','Tailwind','Protect']:['Thunderbolt','Hurricane','Heat Wave','Roost'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Zapdos Wind Power attacker'))throw Error('Invalid Mega Zapdos '+format+' preset');
  s.ability='Static';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='articunomega'){
  const doubles=format==='doubles';
  const moves=doubles?['Freeze-Dry','Air Slash','Tailwind','Protect']:['Freeze-Dry','Air Slash','Roost','U-turn'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Articuno Magic Guard attacker'))throw Error('Invalid Mega Articuno '+format+' preset');
  s.ability='Pressure';s.ivs={hp:31,atk:doubles?0:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='snorlaxmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Body Slam','High Horsepower','Heavy Slam','Protect']:['Body Slam','High Horsepower','Darkest Lariat','Curse'];
  const evs=doubles?{hp:252,atk:252,spd:4}:{hp:252,spd:252,atk:4};
  if(!install(moves,{nature:doubles?'Brave':'Careful',evs},'Mega Snorlax Comatose tank'))throw Error('Invalid Mega Snorlax '+format+' preset');
  s.ability='Thick Fat';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:doubles?0:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='kabutopsmega'){
  const moves=format==='doubles'?['Liquidation','Stone Axe','Aqua Jet','Protect']:['Liquidation','Stone Axe','X-Scissor','Swords Dance'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Kabutops Sharpness attacker'))throw Error('Invalid Mega Kabutops '+format+' preset');
  s.ability='Battle Armor';
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='omastarmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Muddy Water','Ice Beam','Earth Power','Protect']:['Surf','Ice Beam','Earth Power','Shell Smash'];
  const evs=doubles?{hp:252,spa:252,spd:4}:{spa:252,spe:252,spd:4};
  if(!install(moves,{nature:doubles?'Modest':'Timid',evs},'Mega Omastar Filter attacker'))throw Error('Invalid Mega Omastar '+format+' preset');
  s.ability='Shell Armor';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:doubles?'bulkySpecial':'special',review:changes};
 }
 if(p.id==='flareonmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Flare Blitz','Superpower','Heat Wave','Protect']:['Flare Blitz','Superpower','Trailblaze','Wish'];
  const evs=doubles?{hp:252,atk:252,spd:4}:{atk:252,spe:252,spd:4};
  if(!install(moves,{nature:doubles?'Adamant':'Jolly',evs},'Mega Flareon Fur Coat attacker'))throw Error('Invalid Mega Flareon '+format+' preset');
  s.ability='Flash Fire';
  return {...p,set:s,role:doubles?'bulkyPhysical':'physical',review:changes};
 }
 if(p.id==='vaporeonmega'){
  const moves=format==='doubles'?['Muddy Water','Icy Wind','Flip Turn','Protect']:['Scald','Ice Beam','Flip Turn','Wish'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,def:4}},'Mega Vaporeon Regenerator pivot'))throw Error('Invalid Mega Vaporeon '+format+' preset');
  s.ability='Water Absorb';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='dittomega'){
  s.moves=['Transform'];s.ability='Imposter';s.nature='Bold';s.evs={hp:252,def:252,spd:4};
  s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physicalwall',review:['Mega Ditto Facsimile copy set']};
 }
 if(p.id==='laprasmega'){
  const moves=format==='doubles'?['Hydro Pump','Freeze-Dry','Icy Wind','Protect']:['Surf','Freeze-Dry','Thunderbolt','Body Press'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,def:4}},'Mega Lapras Ice Scales attacker'))throw Error('Invalid Mega Lapras '+format+' preset');
  s.ability='Water Absorb';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='taurosmega'){
  const moves=['Double-Edge','Close Combat','Head Smash',format==='doubles'?'Protect':'Earthquake'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Tauros Rock Head attacker'))throw Error('Invalid Mega Tauros '+format+' preset');
  s.ability='Intimidate';
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='jynxmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Ice Beam','Psychic','Fake Out','Protect']:['Ice Beam','Psyshock','Focus Blast','Lovely Kiss'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Mega Jynx Queenly Majesty attacker'))throw Error('Invalid Mega Jynx '+format+' preset');
  s.ability='Dry Skin';s.ivs={hp:31,atk:doubles?31:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='mrmimemega'){
  const doubles=format==='doubles';
  const moves=doubles?['Icy Wind','Dazzling Gleam','Fake Out','Protect']:['Psyshock','Dazzling Gleam','Shadow Ball','Recover'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,hp:4}},'Mega Mr. Mime Magic Bounce attacker'))throw Error('Invalid Mega Mr. Mime '+format+' preset');
  s.ability='Filter';s.ivs={hp:31,atk:doubles?31:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='seakingmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Waterfall','Knock Off','Drill Run','Protect']:['Waterfall','Knock Off','Megahorn','Swords Dance'];
  const evs=doubles?{hp:252,atk:252,spe:4}:{atk:252,spe:252,spd:4};
  if(!install(moves,{nature:doubles?'Adamant':'Jolly',evs},'Mega Seaking Motor Drive attacker'))throw Error('Invalid Mega Seaking '+format+' preset');
  s.ability='Lightning Rod';
  return {...p,set:s,role:doubles?'bulkyPhysical':'physical',review:changes};
 }
 if(p.id==='weezingmega'){
  const moves=format==='doubles'?['Sludge Bomb','Heat Wave','Will-O-Wisp','Protect']:['Sludge Bomb','Flamethrower','Will-O-Wisp','Pain Split'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,spd:4}},'Mega Weezing bulky special attacker'))throw Error('Invalid Mega Weezing '+format+' preset');
  s.ability='Levitate';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='hitmonchanmega'){
  const moves=format==='doubles'?['Drain Punch','Ice Punch','Bullet Punch','Protect']:['Drain Punch','Mach Punch','Ice Punch','Thunder Punch'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Hitmonchan Heavyweight attacker'))throw Error('Invalid Mega Hitmonchan '+format+' preset');
  s.ability='Iron Fist';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='hitmonleemega'){
  const moves=format==='doubles'?['High Jump Kick','Knock Off','Fake Out','Protect']:['High Jump Kick','Knock Off','Stone Edge','Mach Punch'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Hitmonlee Reckless attacker'))throw Error('Invalid Mega Hitmonlee '+format+' preset');
  s.ability='Reckless';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='marowakmega'){
  const doubles=format==='doubles';
  const moves=['Bonemerang','Gravebone','Fire Punch',doubles?'Protect':'Swords Dance'];
  if(!install(moves,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Marowak Bone Mastery wallbreaker'))throw Error('Invalid Mega Marowak '+format+' preset');
  s.ability=doubles?'Lightning Rod':'Battle Armor';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='exeggutormega'){
  const doubles=format==='doubles';
  const moves=doubles?['Giga Drain','Psychic','Trick Room','Protect']:['Giga Drain','Psychic','Sludge Bomb','Sleep Powder'];
  if(!install(moves,{nature:doubles?'Quiet':'Modest',evs:{hp:252,spa:252,spd:4}},'Mega Exeggutor Grassy Surge attacker'))throw Error('Invalid Mega Exeggutor '+format+' preset');
  s.ability='Chlorophyll';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:doubles?0:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='electrodemega'&&format==='singles'){
  const moves=['Thunderbolt','Volt Switch','Signal Beam','Explosion'];
  if(!install(moves,{nature:'Modest',evs:{spa:252,spe:252,spd:4}},'Approved League V2 Electrode singles Explosion retest'))throw Error('Invalid Mega Electrode singles preset');
  s.ability='Static';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='kinglermega'){
  const moves=['Liquidation','Knock Off','High Horsepower',format==='doubles'?'Protect':'Swords Dance'];
  if(!install(moves,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Kingler Tough Claws attacker'))throw Error('Invalid Mega Kingler '+format+' preset');
  s.ability='Hyper Cutter';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='metagrossmega'&&format==='singles'){
  if(!install(['Earthquake','Bullet Punch','Meteor Mash','Zen Headbutt'],{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Approved Metagross Bullet Punch retest'))throw Error('Invalid approved Metagross singles preset');
  s.ability='Clear Body';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='glaliemega'&&format==='singles'){
  if(!install(['Earthquake','Explosion','Freeze-Dry','Double-Edge'],{nature:'Naive',evs:{atk:252,spe:252,spd:4}},'Approved Glalie Double-Edge retest'))throw Error('Invalid approved Glalie singles preset');
  s.ability='Inner Focus';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='absolmegaz'&&format==='singles'){
  if(!install(['Close Combat','Play Rough','Night Slash','Swords Dance'],{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Approved Absol Z Sharpness retest'))throw Error('Invalid approved Absol Z singles preset');
  s.ability='Justified';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='absolmega'&&format==='singles'){
  if(!install(['Play Rough','Sucker Punch','Knock Off','Swords Dance'],{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Approved Absol Knock Off retest'))throw Error('Invalid approved Absol singles preset');
  s.ability='Justified';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='sableyemega'&&format==='singles'){
  if(!install(['Foul Play','Knock Off','Recover','Will-O-Wisp'],{nature:'Careful',evs:{hp:252,spd:252,def:4}},'Approved Sableye utility retest'))throw Error('Invalid approved Sableye singles preset');
  s.ability='Prankster';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'specialwall',review:changes};
 }
 if(p.id==='blazikenmega'&&format==='singles'){
  if(!install(['Flare Blitz','Close Combat','Knock Off','Swords Dance'],{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Approved Blaziken Close Combat retest'))throw Error('Invalid approved Blaziken singles preset');
  s.ability='Speed Boost';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='houndoommega'&&format==='singles'){
  if(!install(['Dark Pulse','Flamethrower','Nasty Plot','Sludge Bomb'],{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Approved Houndoom Flamethrower retest'))throw Error('Invalid approved Houndoom singles preset');
  s.ability='Flash Fire';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 if(p.id==='skarmorymega'&&format==='singles'){
  if(!install(['Iron Head','Brave Bird','Spikes','Roost'],{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Approved Skarmory Spikes retest'))throw Error('Invalid approved Skarmory singles preset');
  s.ability='Sturdy';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='ampharosmega'&&format==='singles'){
  if(!install(['Dragon Pulse','Thunderbolt','Focus Blast','Volt Switch'],{nature:'Modest',evs:{hp:252,spa:252,spd:4}},'Approved Ampharos offensive pivot retest'))throw Error('Invalid approved Ampharos singles preset');
  s.ability='Static';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 if(p.id==='feraligatrmega'&&format==='singles'){
  if(!install(['Crunch','Dragon Dance','Body Slam','Liquidation'],{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Approved Feraligatr Dragonize retest'))throw Error('Invalid approved Feraligatr singles preset');
  s.ability='Sheer Force';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 if(p.id==='meganiummega'){
  const moves=format==='doubles'?['Solar Beam','Weather Ball','Helping Hand','Protect']:['Solar Beam','Weather Ball','Encore','Synthesis'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,spd:4}},'Approved Meganium solar retest'))throw Error('Invalid approved Meganium '+format+' preset');
  s.ability='Overgrow';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 // Approved Altaria Pixilate special offense.
 if(p.id==='altariamega'){
  const doubles=format==='doubles',moves=doubles?['Hyper Voice','Flamethrower','Tailwind','Protect']:['Hyper Voice','Flamethrower','Dragon Pulse','Roost'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,spd:4}},'Approved Altaria Pixilate offense retest'))throw Error('Invalid approved Altaria '+format+' preset');
  s.ability='Natural Cure';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 // Approved Emboar sustained physical offense.
 if(p.id==='emboarmega'){
  const doubles=format==='doubles',moves=doubles?['Drain Punch','Flare Blitz','High Horsepower','Protect']:['Drain Punch','Flare Blitz','Knock Off','Earthquake'];
  if(!install(moves,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Approved Emboar sustain retest'))throw Error('Invalid approved Emboar '+format+' preset');
  s.ability='Reckless';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 // Approved Froslass snow offense and screens.
 if(p.id==='froslassmega'){
  const doubles=format==='doubles',moves=doubles?['Blizzard','Shadow Ball','Icy Wind','Protect']:['Blizzard','Shadow Ball','Aurora Veil','Spikes'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Approved Froslass snow offense retest'))throw Error('Invalid approved Froslass '+format+' preset');
  s.ability='Cursed Body';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 // Approved Dragonite special offense and Tailwind.
 if(p.id==='dragonitemega'){
  const doubles=format==='doubles',moves=doubles?['Dragon Pulse','Heat Wave','Tailwind','Protect']:['Dragon Pulse','Air Slash','Flamethrower','Roost'];
  if(!install(moves,{nature:'Modest',evs:{hp:252,spa:252,spd:4}},'Approved Dragonite special offense retest'))throw Error('Invalid approved Dragonite '+format+' preset');
  s.ability=doubles?'Inner Focus':'Multiscale';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 // Approved Drampa sustained offense.
 if(p.id==='drampamega'){
  const doubles=format==='doubles',moves=doubles?['Dragon Pulse','Heat Wave','Hyper Voice','Protect']:['Dragon Pulse','Fire Blast','Hyper Voice','Roost'];
  if(!install(moves,{nature:doubles?'Quiet':'Modest',evs:{hp:252,spa:252,spd:4}},'Approved Drampa sustained offense retest'))throw Error('Invalid approved Drampa '+format+' preset');
  s.ability='Berserk';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:doubles?0:31};
  return {...p,set:s,role:'bulkySpecial',review:changes};
 }
 // Approved male Meowstic offensive Singles build; leave the female form unchanged.
 if(p.id==='meowsticmmega'){
  const doubles=format==='doubles',moves=doubles?['Psychic','Shadow Ball','Fake Out','Protect']:['Psychic','Shadow Ball','Thunderbolt','Thunder Wave'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Approved male Meowstic offensive retest'))throw Error('Invalid approved male Meowstic '+format+' preset');
  s.ability='Prankster';s.gender='M';s.ivs={hp:31,atk:doubles?31:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 // Initial Hypno: Unaware and Recover counter opposing setup without requiring setup of its own.
 if(p.id==='hypnomega'){
  const doubles=format==='doubles';
  const tail=doubles?'Protect':'Thunder Wave';
  const alternatives=[['Psychic','Dark Pulse','Recover',tail],['Psychic','Foul Play','Recover',tail],['Psychic','Shadow Ball','Recover',tail],['Psyshock','Shadow Ball','Recover',tail]];
  if(!alternatives.some(ms=>install(ms,{nature:'Calm',evs:{hp:252,spd:252,spa:4}},'Mega Hypno initial Unaware special wall')))throw Error('No legal Hypno '+format+' preset: '+JSON.stringify(alternatives.map(ms=>ms.map(n=>({name:n,legal:valid(dex.moves.get(n))})))));
  s.ability='Insomnia';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'specialwall',review:changes};
 }
 // Initial Cloyster: use Skill Link and physical bulk to create Shell Smash openings.
 if(p.id==='cloystermega'){
  const doubles=format==='doubles';
  const moves=doubles?['Shell Smash','Icicle Spear','Rock Blast','Protect']:['Shell Smash','Icicle Spear','Rock Blast','Liquidation'];
  const alternatives=doubles?[moves,['Shell Smash','Icicle Spear','Liquidation','Protect'],['Shell Smash','Icicle Spear','Razor Shell','Protect']]:[moves,['Shell Smash','Icicle Spear','Rock Blast','Razor Shell'],['Shell Smash','Icicle Spear','Liquidation','Ice Shard']];
  if(!alternatives.some(ms=>install(ms,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Cloyster initial Skill Link setup sweeper')))throw Error('No legal Cloyster '+format+' preset: '+JSON.stringify(alternatives.map(ms=>ms.map(n=>({name:n,legal:valid(dex.moves.get(n))})))));
  s.ability='Skill Link';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 // Initial Kantonian Muk: Stamina supplies physical bulk while attacks sustain pressure.
 if(p.id==='mukmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Poison Jab','Knock Off','Drain Punch','Protect']:['Poison Jab','Knock Off','Drain Punch','Shadow Sneak'];
  const alternatives=doubles?[moves,['Poison Jab','Knock Off','Shadow Sneak','Protect'],['Poison Jab','Shadow Sneak','Brick Break','Protect']]:[moves,['Poison Jab','Knock Off','Shadow Sneak','Brick Break'],['Poison Jab','Shadow Sneak','Brick Break','Curse']];
  if(!alternatives.some(ms=>install(ms,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Mega Muk initial Stamina physical tank')))throw Error('No legal Muk '+format+' preset: '+JSON.stringify(alternatives.map(ms=>ms.map(n=>({name:n,legal:valid(dex.moves.get(n))})))));
  s.ability='Poison Touch';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 // Initial Dewgong role: Snow Warning enables Aurora Veil and accurate Blizzard.
 if(p.id==='dewgongmega'){
  const moves=format==='doubles'?['Blizzard','Hydro Pump','Aurora Veil','Protect']:['Ice Beam','Surf','Aurora Veil','Encore'];
  if(!install(moves,{nature:'Calm',evs:{hp:252,spd:252,spa:4}},'Mega Dewgong initial snow and screen support'))throw Error('Illegal Dewgong '+format+' role preset: '+JSON.stringify({moves:moves.map(n=>({name:n,legal:valid(dex.moves.get(n))})),coherent:compatible(moves)}));
  s.ability='Thick Fat';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'specialwall',review:changes};
 }
 // Body Slam won the paired review for doubles, where recoil and paralysis matter.
 if(p.id==='dodriomega'){
  const moves=format==='doubles'?['Body Slam','Drill Peck','Knock Off','Protect']:['Double-Edge','Drill Peck','Knock Off','Jump Kick'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Dodrio Triple Threat physical attacker'))throw Error('Illegal Dodrio role preset');
  s.ability='Early Bird';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 // Initial Farfetch'd playtest: all attacks are boosted by Sharpness.
 if(p.id==='farfetchdmega'){
  const moves=format==='doubles'?['Aerial Ace','Sacred Sword','Bitter Blade','Protect']:['Slash','Aerial Ace','Sacred Sword','Bitter Blade'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Farfetch’d initial slicing offense'))throw Error('Illegal Farfetch’d role preset');
  s.ability='Defiant';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 // Initial Rapidash playtest: preserve the canonical learnset and exploit recoil immunity.
 if(p.id==='rapidashmega'){
  const doubles=format==='doubles';
  const fairy=pool.has('playrough')&&valid(dex.moves.get('Play Rough'));
  const moves=fairy?(doubles?['Flare Blitz','Play Rough','Wild Charge','Protect']:['Flare Blitz','Play Rough','Wild Charge','High Horsepower']):(doubles?['Flare Blitz','High Horsepower','Wild Charge','Protect']:['Flare Blitz','High Horsepower','Wild Charge','Morning Sun']);
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Mega Rapidash initial recoil-free physical offense'))throw Error('Illegal Rapidash role preset');
  s.ability='Flash Fire';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 // Approved Venomoth: preserve Singles coverage and use the tested Doubles setup set.
 if(p.id==='venomothmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Protect','Sleep Powder','Bug Buzz','Quiver Dance']:['Quiver Dance','Sleep Powder','Bug Buzz','Sludge Bomb'];
  if(!install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Approved Venomoth format-specific setup role'))throw Error('Illegal Venomoth role preset');
  s.ability='Tinted Lens';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'special',review:changes};
 }
 // Approved Arbok Singles bulk; preserve the tested fast Doubles support.
 if(p.id==='arbokmega'){
  const doubles=format==='doubles';
  const moves=['Gunk Shot','Crunch',doubles?'Protect':'Earthquake','Glare'];
  const nature=doubles?'Jolly':'Adamant',evs=doubles?{atk:252,spe:252,spd:4}:{hp:252,atk:252,spd:4};
  if(!install(moves,{nature,evs},'Approved Arbok format-specific role'))throw Error('Illegal Arbok role preset');
  s.ability='Intimidate';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:doubles?'physical':'bulkyPhysical',review:changes};
 }
 // Approved Nidoqueen Singles offense; retain the previous Doubles support spread.
 if(p.id==='nidoqueenmega'){
  const doubles=format==='doubles';
  const moves=doubles?['Earth Power','Sludge Bomb','Protect','Helping Hand']:['Earth Power','Sludge Wave','Stealth Rock','Ice Beam'];
  const nature=doubles?'Bold':'Modest',evs=doubles?{hp:252,def:252,spd:4}:{hp:252,spa:252,spd:4};
  if(!install(moves,{nature,evs},'Approved Nidoqueen format-specific role'))throw Error('Illegal Nidoqueen role preset');
  s.ability='Sheer Force';s.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:doubles?'physicalwall':'bulkySpecial',review:changes};
 }
 // Approved Golem Doubles support revision: use Wide Guard only if legal.
 if(p.id==='golemmega'&&format==='doubles'){
  const moves=['Rock Slide','High Horsepower','Wide Guard','Protect'];
  if(!install(moves,{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Approved Golem spread protection')){
   if(!install(['Rock Slide','High Horsepower','Heavy Slam','Protect'],{nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Retain legal Golem Doubles preset if Wide Guard unavailable'))throw Error('Illegal Golem Doubles preset');
  }
  s.ability='Sturdy';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'bulkyPhysical',review:changes};
 }
 // League V2 approved Alakazam and Machamp revisions; preserve tested EVs.
 if(p.id==='alakazammega'||p.id==='machampmega'){
  const zam=p.id==='alakazammega',doubles=format==='doubles';
  const moves=zam?['Psychic','Shadow Ball','Focus Blast',doubles?'Protect':'Recover']:(doubles?['Close Combat','Knock Off','Bullet Punch','Protect']:['Close Combat','Knock Off','Ice Punch','Bullet Punch']);
  const nature=zam?'Timid':'Adamant',evs=zam?{spa:252,spe:252,spd:4}:{hp:252,atk:252,spd:4};
  if(!install(moves,{nature,evs},'Approved League V2 Alakazam and Machamp role presets'))throw Error('Illegal approved role preset: '+p.id+' '+format);
  s.ability=zam?'Magic Guard':'Guts';s.ivs={hp:31,atk:zam?0:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:zam?'special':'bulkyPhysical',review:changes};
 }
 // League V2 Poison Mega follow-up. Use the approved bulky special Victreebel.
 if(p.id==='victreebelmega'||p.id==='tentacruelmega'){
  const victreebel=p.id==='victreebelmega',doubles=format==='doubles';
  const water=doubles&&pool.has('muddywater')?'Muddy Water':doubles?'Hydro Pump':'Surf';
  const moves=victreebel?(doubles?['Giga Drain','Sludge Bomb','Strength Sap','Protect']:['Giga Drain','Sludge Bomb','Strength Sap','Sleep Powder']):(doubles?[water,'Sludge Bomb','Protect','Icy Wind']:[water,'Sludge Bomb','Rapid Spin','Toxic']);
  const nature=victreebel?'Modest':'Timid',evs=victreebel?{hp:252,spa:252,spd:4}:{hp:252,spe:252,def:4};
  if(!install(moves,{nature,evs},'League V2 Poison Mega follow-up: reliable role-specific utility and avoid competing burn status'))throw Error('Illegal Poison Mega role preset: '+p.id+' '+format);
  s.ability=victreebel?'Chlorophyll':'Liquid Ooze';
  s.ivs={hp:31,atk:!victreebel&&!doubles?31:0,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:victreebel?'bulkySpecial':'fastSupport',review:changes};
 }
 // Mega Beedrill's historical random-battle pool can omit its defining pivot move.
 if(p.id==='beedrillmega'){
  const moves=format==='doubles'?['Knock Off','Poison Jab','Protect','X-Scissor']:['U-turn','Poison Jab','Drill Run','Knock Off'];
  if(!install(moves,{nature:'Jolly',evs:{atk:252,spe:252,spd:4}},'Preserve format-specific Mega Beedrill offensive role'))throw Error('Illegal Mega Beedrill role preset');
  s.ability='Swarm';s.ivs={hp:31,atk:31,def:31,spa:31,spd:31,spe:31};
  return {...p,set:s,role:'physical',review:changes};
 }
 if(p.id==='thundurus'&&held==='choicespecs'){
  install(['Thunderbolt','Volt Switch','Focus Blast','Grass Knot'],{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Align Choice Specs with special attacks');
 }
 if(p.id==='eelektross'&&held==='choicespecs'){
  install(['Wild Charge','Drain Punch','Knock Off','U-turn'],{item:'Assault Vest',nature:'Adamant',evs:{hp:252,atk:252,spd:4}},'Use a physical Assault Vest pivot');
 }
 if(p.id==='kyurem'&&held==='choicespecs'&&has('outrage')){
  supportReplace(ms().findIndex(m=>m.id==='outrage'),['Freeze-Dry','Focus Blast','Flash Cannon'],'Remove redundant unboosted Outrage');
 }
 if(p.id==='greninja'&&held==='choicespecs'&&has('gunkshot')){
  supportReplace(ms().findIndex(m=>m.id==='gunkshot'),['Ice Beam','Grass Knot','Extrasensory'],'Align Choice Specs coverage with Special Attack');
 }
 if(p.id==='zygardemega'){
  const options=format==='doubles'?[['Earth Power','Core Enforcer','Glare','Protect'],['Earth Power','Draco Meteor','Glare','Protect']]:[['Earth Power','Core Enforcer','Glare','Draco Meteor'],['Earth Power','Core Enforcer','Glare','Substitute'],['Earth Power','Draco Meteor','Glare','Protect']];
  for(const moves of options)if((!form.requiredMove||moves.some(n=>id(n)===id(form.requiredMove)))&&install(moves,{nature:'Timid',evs:{spa:252,spe:252,spd:4}},'Use Mega Zygarde’s dominant Special Attack'))break;
 }
 if(has('bodypress')&&has('irondefense')&&(s.evs.atk||0)>=200&&!ms().some(m=>direct(m)&&stat(m)==='atk')){
  s.evs={hp:252,def:252,spd:4};s.nature='Bold';changes.push('Invest in Defense for Body Press');
 }
 // Rest without a way to function during sleep is a poor default for this Mega.
 if(p.id==='poliwrathmega'&&has('rest')&&!has('sleeptalk')&&!compatible(s.moves)){
  const i=ms().findIndex(m=>m.id==='rest');
  // Retain Bulk Up, both STAB moves, and the approved Mega's ability/stats.
  supportReplace(i,['Ice Punch','Protect','Substitute','Encore'],'Remove unsupported Rest');
 }
 if(!custom){
  // Correct substantially weaker off-category coverage, not useful pivot moves.
  for(const [i,m] of ms().entries()){
   if(!direct(m)||stat(m)===main||id(form.requiredMove||'')===m.id)continue;
   if(strength(stat(m))<strength(main)*.7&&(s.evs[main]||0)>=200&&(s.evs[stat(m)]||0)<=4){
    replace(i,n=>stat(n)===main&&!ms().some(x=>x.id!==m.id&&direct(x)&&type(x)===type(n)), 'Replace weak off-category attack: '+m.name);
   }
  }
  // Charge moves without their enabling item are inferior in generic sets.
  for(const [i,m] of ms().entries())if(direct(m)&&m.flags?.charge&&held!=='powerherb'&&!['solarbeam','solarblade','electroshot','geomancy'].includes(m.id)&&id(form.requiredMove||'')!==m.id){
   replace(i,n=>stat(n)===stat(m)&&(type(n)===type(m)||form.types.includes(type(n))), 'Replace unsupported charging move: '+m.name);
  }
  // Give typed signature attacks their real type, and prioritize them on
  // Arceus/Silvally forms rather than counting them as Normal coverage.
  if(form.id.startsWith('silvally')&&a==='rkssystem'&&!has('multiattack')){
   const i=ms().findIndex(m=>direct(m)&&!form.types.includes(type(m)));
   if(i>=0)supportReplace(i,['Multi-Attack'],'Restore form-specific STAB');
  }
  if(form.id.startsWith('arceus')&&a==='multitype'&&!has('judgment')&&form.types[0]!=='Normal'&&!ms().some(m=>attack(m)&&form.types.includes(type(m)))){
   const i=ms().findIndex(m=>direct(m)&&!form.types.includes(type(m)));
   if(i>=0&&main==='spa')supportReplace(i,['Judgment'],'Restore plate-specific STAB');
  }
  if(ms().filter(direct).length>=2&&!ms().some(m=>attack(m)&&form.types.includes(type(m)))&&!['protean','libero','normalize'].includes(a)){
   const off=ms().map((m,i)=>({m,i})).filter(x=>direct(x.m)&&x.m.id!==id(form.requiredMove||'')).sort((a,b)=>rank(a.m,[])-rank(b.m,[]));
   if(off.length)replace(off[0].i,n=>stat(n)===main&&form.types.includes(type(n)),'Restore usable STAB attack');
  }
 }
 if(format==='doubles'){
  // Hazards can be intentional in doubles, but ordinary presets prefer
  // immediately useful partner support unless there is no coherent substitute.
  for(const [i,m] of ms().entries())if(hazards.has(m.id)){
   supportReplace(i,['Protect','Tailwind','Helping Hand','Wide Guard','Icy Wind','Electroweb','Snarl','Taunt','Encore','Will-O-Wisp','Thunder Wave','Leech Seed','Shore Up','Acid Spray','Struggle Bug','Knock Off','Gyro Ball','Recover','Toxic'],'Replace low-priority doubles hazard: '+m.name);
  }
 }
 // Preserve approved custom Mega nature/EV choices unless explicitly fixed above.
 if(!custom){
  const attacking=ms().filter(direct),physical=attacking.filter(m=>m.category==='Physical'),special=attacking.filter(m=>m.category==='Special');
  const mixed=physical.length>0&&special.length>0&&Math.min(strength('atk'),strength('spa'))>=.7*Math.max(strength('atk'),strength('spa'));
  const slow=has('trickroom')||has('gyroball')||bs.spe<=55;
  const fast=bs.spe>=105&&Math.min(bs.def,bs.spd)<=70&&!slow&&!speedAbilities.has(a);
  const offensive=(s.evs.atk||0)>=200||(s.evs.spa||0)>=200;
  if(fast&&(s.evs.spe||0)<100&&offensive){
   s.evs={[main]:252,spe:252,[mixed?(main==='atk'?'spa':'atk'):'hp']:4};
   s.nature=mixed?'Naive':main==='atk'?'Jolly':'Timid';changes.push('Prioritize Speed on fragile fast attacker');
  }else if(fast&&(s.evs.spe||0)<100&&!offensive&&(p.role==='fastSupport'||p.role?.endsWith('wall'))){
   s.evs={hp:252,spe:252,[bs.def<=bs.spd?'def':'spd']:4};
   s.nature=mixed?'Naive':physical.length?'Jolly':'Timid';changes.push('Prioritize Speed on fast support');
  }else if(mixed){
   const nature=dex.natures.get(s.nature);
   if(nature.minus==='atk'||nature.minus==='spa'){
    const boost=nature.plus;
    const lowerDefense=bs.def<bs.spd?'def':'spd';
    const choices={spe:lowerDefense==='def'?'Hasty':'Naive',atk:slow?'Brave':lowerDefense==='def'?'Lonely':'Naughty',spa:slow?'Quiet':lowerDefense==='def'?'Mild':'Rash',def:slow?'Relaxed':'Lax',spd:slow?'Sassy':'Gentle'};
    s.nature=choices[boost]||'Serious';changes.push('Preserve both offensive stats on mixed set');
   }
  }
  // The generic wall/support role used to choose Bold, Careful or Timid
  // regardless of the actual attacks. Preserve its defensive/speed boost
  // while lowering the unused offensive stat instead.
  const nature=dex.natures.get(s.nature);
  if(physical.length&&!special.length&&nature.minus==='atk'){
   const table={def:'Impish',spd:'Careful',spe:'Jolly',spa:'Adamant'};
   s.nature=table[nature.plus]||'Adamant';changes.push('Correct nature for physical attacks');
  }else if(special.length&&!physical.length&&nature.minus==='spa'){
   const table={def:'Bold',spd:'Calm',spe:'Timid',atk:'Modest'};
   s.nature=table[nature.plus]||'Modest';changes.push('Correct nature for special attacks');
  }
  if(held==='choicespecs'&&!physical.length&&special.length&&(s.evs.atk||0)>=200){s.evs={...s.evs,spa:s.evs.atk};delete s.evs.atk;s.nature=(s.evs.spe||0)>=200?'Timid':'Modest';changes.push('Align Choice Specs EVs');}
  if(held==='choiceband'&&!special.length&&physical.length&&(s.evs.spa||0)>=200){s.evs={...s.evs,atk:s.evs.spa};delete s.evs.spa;s.nature=(s.evs.spe||0)>=200?'Jolly':'Adamant';changes.push('Align Choice Band EVs');}
  if(!ms().some(m=>id(m.name).startsWith('hiddenpower'))){
   s.ivs={...(s.ivs||{hp:31,def:31,spa:31,spd:31,spe:31}),atk:ms().some(m=>m.category==='Physical'&&m.id!=='bodypress'&&m.id!=='foulplay')?31:0};
   if(has('trickroom')&&bs.spe<=65||has('gyroball')||['Brave','Quiet','Relaxed','Sassy'].includes(s.nature))s.ivs.spe=0;
   else if((s.evs.spe||0)>0)s.ivs.spe=31;
  }
 }
 return {...p,set:s,review:changes};
}
