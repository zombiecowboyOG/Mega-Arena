// Z-A Royale: separate, browser-local progression for both formats.
// Canon source parties: https://www.serebii.net/legendsz-a/z-aroyale/rankinfinity.shtml
// Rank placements, ace reservations, expanded parties, and turn-based rules are Arena adaptations.
// Duplicate source species are replaced to respect Arena's species clause; short parties are expanded.
import {id} from './roster.js';
import {makeTrainerTeam} from './trainers.js';
import {infinitePool,infiniteStatus,infiniteEncounter} from './infinite-royale.js';
import {pwtNewTrainers} from './pwt-trainers.js';
const formerPwtKeys=new Set(pwtNewTrainers.map(t=>t.key));
export const ROYALE_KEY='mega.royale.v1';
export const ROYALE_FORMATS=Object.freeze(['singles','doubles']);
export const ROYALE_RANKS='ZYXWVUTSRQPONMLKJIHGFEDCBA';
export const ROYALE_MILESTONES=Object.freeze(['V','Q','K','F','A']);
const rows=[
 [
  "zach",
  "Zach",
  "Driver",
  "Slowbro",
  "Slowpoke|Pidgey|Pikachu",
  "Pidgeot|Raichu|Dodrio|Tauros|Golduck|Slowbro"
 ],
 [
  "yvon",
  "Yvon",
  "Office Worker",
  "Slurpuff",
  "Aromatisse|Slowbro|Slurpuff|Trevenant|Vivillon",
  "Aromatisse|Slowbro|Trevenant|Vivillon|Wigglytuff|Slurpuff"
 ],
 [
  "xavi",
  "Xavi",
  "Grade-Schooler",
  "Furfrou",
  "Scolipede|Slowking|Roserade|Alakazam|Furfrou",
  "Scolipede|Slowking|Roserade|Alakazam|Pidgeot|Furfrou"
 ],
 [
  "rintaro",
  "Rintaro",
  "Waiter",
  "Espeon",
  "Simisage|Umbreon|Simipour|Espeon|Simisear",
  "Simisage|Umbreon|Simipour|Simisear|Leafeon|Espeon"
 ],
 [
  "vinnie",
  "Vinnie",
  "Quasartico Executive",
  "Drampa",
  "Houndoom|Sharpedo|Glalie|Lopunny|Drampa",
  "Houndoom|Sharpedo|Glalie|Lopunny|Altaria|Drampa"
 ],
 [
  "hugo",
  "Hugo",
  "Grade-Schooler",
  "Ariados",
  "Ariados|Scolipede",
  "Scolipede|Beedrill|Vivillon|Heracross|Scizor|Ariados"
 ],
 [
  "tarragon",
  "Tarragon",
  "DYN4MO",
  "Diggersby",
  "Hippowdon|Stunfisk|Diggersby|Krookodile|Excadrill",
  "Hippowdon|Stunfisk|Krookodile|Excadrill|Golem|Diggersby"
 ],
 [
  "asami",
  "Asami",
  "Furisode Girl",
  "Florges",
  "Florges|Florges|Florges|Florges|Florges",
  "Aromatisse|Roserade|Sylveon|Lilligant|Comfey|Florges"
 ],
 [
  "andi",
  "Andi",
  "Backpacker",
  "Audino",
  "Carbink|Gogoat|Klefki|Audino|Pancham",
  "Carbink|Gogoat|Klefki|Pangoro|Dedenne|Audino"
 ],
 [
  "jean",
  "Jean",
  "Office Worker",
  "Kangaskhan",
  "Beedrill|Pangoro|Kangaskhan",
  "Beedrill|Pangoro|Tauros|Exploud|Granbull|Kangaskhan"
 ],
 [
  "philippe",
  "Philippe",
  "Rust Syndicate",
  "Aggron",
  "Steelix|Scizor|Aggron|Klefki|Skarmory",
  "Steelix|Scizor|Klefki|Skarmory|Aegislash|Aggron"
 ],
 [
  "erica",
  "Erica",
  "Office Worker",
  "Victreebel",
  "Dedenne|Victreebel",
  "Dedenne|Roserade|Bellossom|Raichu|Ampharos|Victreebel"
 ],
 [
  "naveen",
  "Naveen",
  "Team MZ",
  "Scrafty",
  "Ariados|Sableye|Krookodile|Aegislash|Toxtricity|Scrafty",
  "Ariados|Sableye|Krookodile|Aegislash|Toxtricity|Scrafty"
 ],
 [
  "mani",
  "Mani",
  "DYN4MO",
  "Emolga",
  "Heliolisk|Emolga|Raichu|Jolteon|Raichu",
  "Heliolisk|Raichu|Jolteon|Dedenne|Ampharos|Emolga"
 ],
 [
  "lida",
  "Lida",
  "Team MZ",
  "Clawitzer",
  "Clawitzer|Vanilluxe|Emolga|Vaporeon|Tatsugiri|Starmie",
  "Vanilluxe|Emolga|Vaporeon|Tatsugiri|Starmie|Clawitzer"
 ],
 [
  "josee",
  "Josée",
  "Fist of Justice",
  "Medicham",
  "Machamp|Scrafty|Hawlucha|Pangoro|Medicham",
  "Machamp|Scrafty|Hawlucha|Pangoro|Hitmontop|Medicham"
 ],
 [
  "gwynn",
  "Gwynn",
  "Fist of Justice",
  "Froslass",
  "Banette|Gourgeist|Gengar|Froslass|Chandelure",
  "Banette|Gourgeist|Gengar|Chandelure|Mismagius|Froslass"
 ],
 [
  "griselle",
  "Griselle",
  "Team Flare Nouveau",
  "Pyroar",
  "Talonflame|Camerupt|Aerodactyl|Metagross|Pyroar",
  "Talonflame|Camerupt|Aerodactyl|Metagross|Houndoom|Pyroar"
 ],
 [
  "lebanne",
  "Lebanne",
  "SBC",
  "Dragalge",
  "Noivern|Tyrantrum|Altaria|Garchomp|Dragalge",
  "Noivern|Tyrantrum|Altaria|Garchomp|Goodra|Dragalge"
 ],
 [
  "emma",
  "Emma",
  "Detective",
  "Malamar",
  "Ampharos|Mawile|Lopunny|Abomasnow|Lucario|Malamar",
  "Ampharos|Mawile|Lopunny|Abomasnow|Lucario|Malamar"
 ],
 [
  "canari",
  "Canari",
  "DYN4MO",
  "Eelektross",
  "Heliolisk|Ampharos|Stunfisk|Manectric|Dedenne|Eelektross",
  "Heliolisk|Ampharos|Stunfisk|Manectric|Dedenne|Eelektross"
 ],
 [
  "ivor",
  "Ivor",
  "Fist of Justice",
  "Hawlucha",
  "Heracross|Medicham|Machamp|Hawlucha|Gallade|Falinks",
  "Heracross|Medicham|Machamp|Gallade|Falinks|Hawlucha"
 ],
 [
  "corbeau",
  "Corbeau",
  "Rust Syndicate",
  "Scolipede",
  "Arbok|Barbaracle|Roserade|Gyarados|Garbodor|Scolipede",
  "Arbok|Barbaracle|Roserade|Gyarados|Garbodor|Scolipede"
 ],
 [
  "jacinthe",
  "Jacinthe",
  "SBC",
  "Clefable",
  "Carbink|Mawile|Aurorus|Gardevoir|Sylveon|Clefable",
  "Carbink|Mawile|Aurorus|Gardevoir|Sylveon|Clefable"
 ],
 [
  "grisham",
  "Grisham",
  "Team Flare Nouveau",
  "Pangoro",
  "Pangoro|Malamar|Pyroar|Tyranitar|Salamence|Charizard",
  "Malamar|Pyroar|Tyranitar|Salamence|Charizard|Pangoro"
 ],
 [
  "urbain",
  "Urbain",
  "Team MZ",
  "Feraligatr",
  "Meowstic|Goodra|Avalugg|Feraligatr|Manectric|Emboar",
  "Meowstic|Goodra|Avalugg|Manectric|Emboar|Feraligatr"
 ]
];
export const royaleTrainers=Object.freeze(rows.map(([slug,name,role,ace,source,party],i)=>Object.freeze({key:'za-'+slug,name,role,ace,rank:ROYALE_RANKS[i],preferredMega:id(ace)+'mega',sourceParty:source.split('|'),party:party.split('|'),version:'Legends: Z-A — Arena competitive adaptation',adapted:true})));
export const royaleRival=Object.freeze({...royaleTrainers[25],key:'za-taunie',name:'Taunie'});
const mode=()=>({cleared:0,infiniteWins:0,streak:0,best:0});
export const freshRoyale=()=>({version:1,singles:mode(),doubles:mode()});
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function validRoyale(p){
 return !!p&&p.version===1&&(p.infiniteCredits===undefined||p.infiniteCredits&&count(p.infiniteCredits.pokemon)&&count(p.infiniteCredits.megas))&&(p.infiniteDefeated===undefined||Array.isArray(p.infiniteDefeated)&&new Set(p.infiniteDefeated).size===p.infiniteDefeated.length&&p.infiniteDefeated.every(k=>typeof k==='string'&&(/^infinite-[a-z0-9]+$/.test(k)||formerPwtKeys.has(k)))&&ROYALE_FORMATS.some(f=>p[f]?.cleared===26))&&ROYALE_FORMATS.every(f=>{const r=p[f];return !!r&&['cleared','infiniteWins','streak','best'].every(k=>count(r[k]))&&r.cleared<=26&&(r.infiniteSeed===undefined||count(r.infiniteSeed)&&r.infiniteSeed<=0xffffffff)&&r.streak<=r.best&&r.best<=r.infiniteWins&&(r.cleared===26||r.infiniteWins===0);});
}
export function loadRoyale(raw){try{const p=JSON.parse(raw);if(validRoyale(p))return p;}catch{}return freshRoyale();}
export function royaleBattleSize(){return 6;}
export function royaleDifficulty(stage){return 'hard';}
export function royaleEncounter(p,format){
 if(!validRoyale(p)||!ROYALE_FORMATS.includes(format))throw Error('Invalid Royale progression.');
 const r=p[format],infinite=r.cleared===26;
 const stage=r.cleared;
 let t=infinite?infiniteEncounter(p,format):royaleTrainers[stage];
 if(!t)return {format,stage,infinite:true,complete:true,infiniteWins:r.infiniteWins,trainer:null,size:6,difficulty:'hard'};
 if(t.key==='za-urbain'&&format==='doubles')t=royaleRival;
 const size=royaleBattleSize(stage),party=[...t.party];
 if(party.length!==size||new Set(party.map(id)).size!==size||id(party.at(-1))!==id(t.ace))throw Error('Invalid full Royale roster for '+t.name);
 return {format,stage,infinite,infiniteWins:r.infiniteWins,trainer:{...t,party},size,difficulty:royaleDifficulty(stage)};
}
export function royaleOpponentTeam(Dex,dex,catalog,encounter){
 return makeTrainerTeam(Dex,dex,catalog,encounter.trainer,{ai:true});
}
// Commit only a completed battle against the same encounter. Reload/abort never advances a rank.
export function finishRoyale(p,encounter,outcome,rng=Math.random){
 if(!encounter||!validRoyale(p)||!ROYALE_FORMATS.includes(encounter.format))throw Error('Invalid Royale battle.');
 const current=royaleEncounter(p,encounter.format);
 if(current.stage!==encounter.stage||current.infiniteWins!==encounter.infiniteWins||!current.trainer||current.trainer.key!==encounter.trainer?.key)return p;
 const r={...p[encounter.format]};
 if(outcome==='win'){if(r.cleared<26){r.cleared++;if(r.cleared===26)r.infiniteSeed=Math.floor(rng()*0x100000000)>>>0;}else{r.infiniteWins++;r.streak++;r.best=Math.max(r.streak,r.best);return {...p,[encounter.format]:r,infiniteDefeated:[...(p.infiniteDefeated||[]),current.trainer.key]};}}
 else if(encounter.infinite&&['loss','draw','forfeit'].includes(outcome))r.streak=0;
 return {...p,[encounter.format]:r};
}
// Each first clear yields one Pokémon and one Mega credit; Infinite rematches cannot farm these.
export function royaleRewardSources(p){
 if(!validRoyale(p))return [];
 return ROYALE_FORMATS.flatMap(format=>ROYALE_MILESTONES.flatMap(rank=>{
  const index=ROYALE_RANKS.indexOf(rank);if(p[format].cleared<=index)return [];
  const t=royaleTrainers[index];
  return [{key:'royale:'+format+':'+rank,label:'Z-A Royale · '+format+' · Rank '+rank,team:t.party.map(id),mega:t.preferredMega,pokemon:1,megas:1}];
 }));
}
