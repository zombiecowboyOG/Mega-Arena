// Six-member competitive adaptations of game trainer parties. Added species/evolutions are Arena choices; original lineups retained.
// https://www.serebii.net/fireredleafgreen/elitefour.shtml (Champion Blue)
// https://www.serebii.net/letsgopikachueevee/gymrematch.shtml
// https://www.serebii.net/letsgopikachueevee/elitefour.shtml
// https://www.serebii.net/letsgopikachueevee/gyms.shtml
// https://www.serebii.net/heartgoldsoulsilver/gym-rematch.shtml
// https://bulbapedia.bulbagarden.net/wiki/Red_(game_character)
import {id} from './roster.js';
import {regionalTrainers} from './regional-trainers.js';
import {championVariants} from './champion-variants.js';
import {trainerPreset} from './builds.js';
const rows=[["brock","Brock","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Golem",["Steelix","Kabutops","Omastar","Aerodactyl","Rampardos","Golem"]],["misty","Misty","Kanto Gym Leader","HeartGold / SoulSilver — rematch","Starmie",["Quagsire","Lapras","Lanturn","Floatzel","Milotic","Starmie"]],["surge","Lt. Surge","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Raichu",["Electrode","Jolteon","Electivire","Magnezone","Luxray","Raichu"],"raichumegax"],["erika","Erika","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Vileplume",["Tangrowth","Parasect","Victreebel","Exeggutor","Bellossom","Vileplume"]],["koga","Koga","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Muk",["Tentacruel","Crobat","Weezing","Venomoth","Ariados","Muk"]],["janine","Janine","Kanto Gym Leader","HeartGold / SoulSilver — rematch","Venomoth",["Ariados","Toxicroak","Weezing","Drapion","Crobat","Venomoth"]],["sabrina","Sabrina","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Alakazam",["Mr. Mime","Jynx","Hypno","Slowbro","Espeon","Alakazam"]],["blaine","Blaine","Kanto Gym Leader","Let's Go Pikachu / Eevee — rematch","Arcanine",["Magmortar","Rapidash","Ninetales","Flareon","Houndoom","Arcanine"]],["giovanni","Giovanni","Kanto Gym Leader","Let's Go Pikachu / Eevee — Viridian Gym","Nidoking",["Dugtrio","Nidoqueen","Rhydon","Persian","Kangaskhan","Nidoking"],"nidokingmega"],["blue","Blue","Kanto Champion","FireRed / LeafGreen — Champion (Blastoise team)","Blastoise",["Pidgeot","Alakazam","Rhydon","Arcanine","Exeggutor","Blastoise"],"blastoisemega"],["lorelei","Lorelei","Indigo Elite Four","Let's Go Pikachu / Eevee — rematch","Lapras",["Dewgong","Jynx","Cloyster","Slowbro","Sandslash-Alola","Lapras"]],["bruno","Bruno","Indigo Elite Four","Let's Go Pikachu / Eevee — rematch","Machamp",["Steelix","Hitmonlee","Hitmonchan","Poliwrath","Golem","Machamp"]],["agatha","Agatha","Indigo Elite Four","Let's Go Pikachu / Eevee — rematch","Gengar",["Arbok","Mismagius","Crobat","Weezing","Marowak-Alola","Gengar"]],["lance","Lance","Indigo Elite Four","Let's Go Pikachu / Eevee — rematch","Dragonite",["Kingdra","Aerodactyl","Gyarados","Exeggutor-Alola","Charizard","Dragonite"]],["trace-p","Trace (Pikachu version)","Champion","Let's Go Pikachu — League rematch","Jolteon",["Pidgeot","Vileplume","Marowak","Rapidash","Slowbro","Jolteon"]],["trace-e","Trace (Eevee version)","Champion","Let's Go Eevee — League rematch","Raichu",["Pidgeot","Vileplume","Marowak","Rapidash","Slowbro","Raichu"],"raichumegay"],["red","Red","Champion","HeartGold / SoulSilver — Mt. Silver","Charizard",["Pikachu","Lapras","Snorlax","Venusaur","Charizard","Blastoise"],"charizardmegax"]];
const sourceParties={"brock":["Onix","Kabutops","Omastar","Aerodactyl","Golem"],"misty":["Quagsire","Lapras","Lanturn","Floatzel","Milotic","Starmie"],"surge":["Electrode","Jolteon","Electabuzz","Magneton","Raichu"],"erika":["Tangela","Parasect","Victreebel","Exeggutor","Vileplume"],"koga":["Tentacruel","Golbat","Weezing","Venomoth","Muk"],"janine":["Ariados","Toxicroak","Weezing","Drapion","Crobat","Venomoth"],"sabrina":["Mr. Mime","Jynx","Hypno","Slowbro","Alakazam"],"blaine":["Magmar","Rapidash","Ninetales","Flareon","Arcanine"],"giovanni":["Dugtrio","Nidoqueen","Nidoking","Rhydon"],"blue":["Pidgeot","Alakazam","Rhydon","Arcanine","Exeggutor","Blastoise"],"lorelei":["Dewgong","Jynx","Cloyster","Slowbro","Sandslash-Alola","Lapras"],"bruno":["Onix","Hitmonlee","Hitmonchan","Poliwrath","Golem","Machamp"],"agatha":["Arbok","Gengar","Golbat","Weezing","Marowak-Alola","Gengar"],"lance":["Seadra","Aerodactyl","Gyarados","Exeggutor-Alola","Charizard","Dragonite"],"trace-p":["Pidgeot","Vileplume","Marowak","Rapidash","Slowbro","Jolteon"],"trace-e":["Pidgeot","Vileplume","Marowak","Rapidash","Slowbro","Raichu"],"red":["Pikachu","Lapras","Snorlax","Venusaur","Charizard","Blastoise"]};
const kantoTrainers=rows.map(([key,name,role,version,ace,party,preferredMega])=>({key,name,role,version,ace,party,preferredMega,sourceParty:sourceParties[key],adapted:party.join('|')!==sourceParties[key].join('|')}));
export const trainers=[...kantoTrainers.map(t=>({...t,region:'kanto'})),...regionalTrainers,...championVariants];
export const getTrainer=key=>trainers.find(t=>t.key===key);
export function trainerMegaOptions(trainer,catalog){
 return trainer.party.flatMap((species,index)=>catalog.filter(p=>p.mega&&id(p.base)===id(species)).map(p=>({key:index+':'+p.id,index,preset:p})));
}
export function trainerAceMega(trainer,catalog){
 const index=trainer.party.map(id).lastIndexOf(id(trainer.ace));
 const options=trainerMegaOptions(trainer,catalog).filter(p=>p.index===index);
 return (trainer.preferredMega?options.find(p=>p.preset.id===trainer.preferredMega):options[0])?.key||'none';
}
export const sawsbuckSeasons=Object.freeze(['sawsbuckmega','sawsbucksummermega','sawsbuckautumnmega','sawsbuckwintermega']);
export function makeTrainerTeam(Dex,dex,catalog,trainer,{ai=true,mega='none',rng=Math.random}={}){
 // Choose once per generated opponent team, not on encounter preview or save lookup.
 if(ai&&trainer.seasonalAce){
  const options=sawsbuckSeasons.map(key=>catalog.find(p=>p.id===key&&p.mega));
  if(options.some(p=>!p))throw Error('All four seasonal Sawsbuck Mega builds are required.');
  const selected=options[Math.min(options.length-1,Math.floor(rng()*options.length))];
  const aceIndex=trainer.party.map(id).lastIndexOf(id(trainer.ace));
  if(aceIndex<0)throw Error('Seasonal ace missing from trainer party.');
  trainer={...trainer,ace:selected.set.species,preferredMega:selected.id,party:trainer.party.map((s,j)=>j===aceIndex?selected.set.species:s)};
 }
 const choice=ai?trainerAceMega(trainer,catalog):mega;
 const selected=trainerMegaOptions(trainer,catalog).find(x=>x.key===choice);
 if(choice!=='none'&&!selected)throw Error('Choose an available Mega on this trainer team.');
 return trainer.party.map((species,i)=>{
  const p=selected?.index===i?selected.preset:trainerPreset(Dex,dex,catalog,species);
  if(!p)throw Error('Missing build for '+species+' on '+trainer.name+"'s team");
  const set=p.set;
  return {...set,moves:[...set.moves],evs:{...set.evs},...(set.ivs?{ivs:{...set.ivs}}:{})};
 });
}
