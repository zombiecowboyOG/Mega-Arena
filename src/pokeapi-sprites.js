import {pokeapiRows} from './pokeapi-sprite-index.js';
import {cachedPokeapiFiles} from './pokeapi-sprite-cache.generated.js';
import {customMegas} from './roster.js';
export const pokeapiSpriteRevision='d7b009d97244ac1454f6ef44ed808ad5b9f8edab';
const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const byName=new Map(pokeapiRows.map(r=>[normalize(r[1]),r]));
const defaults=new Map(pokeapiRows.filter(r=>r[3]===1).map(r=>[r[2],r]));
const aliases={taurospaldeacombat:'tauros-paldea-combat-breed',taurospaldeablaze:'tauros-paldea-blaze-breed',taurospaldeaaqua:'tauros-paldea-aqua-breed',darmanitangalar:'darmanitan-galar-standard',meowsticm:'meowstic-male',meowsticf:'meowstic-female',indeedeef:'indeedee-female',indeedeem:'indeedee-male',basculegionf:'basculegion-female',basculegionm:'basculegion-male',oricoriopompom:'oricorio-pom-pom',oricoriopau:'oricorio-pau',floetteeternalmega:'floette-mega',meowsticmega:'meowstic-male-mega',meowsticmmega:'meowstic-male-mega',meowsticfmega:'meowstic-female-mega',tatsugirimega:'tatsugiri-curly-mega',squawkabillyblue:'squawkabilly-blue-plumage',squawkabillyyellow:'squawkabilly-yellow-plumage',squawkabillywhite:'squawkabilly-white-plumage',squawkabillygreen:'squawkabilly-green-plumage',mausholdthree:'maushold-family-of-three',mausholdfour:'maushold-family-of-four',dudunsparcethreesegment:'dudunsparce-three-segment',ogerponwellspring:'ogerpon-wellspring-mask',ogerponhearthflame:'ogerpon-hearthflame-mask',ogerponcornerstone:'ogerpon-cornerstone-mask',zygarde10:'zygarde-10',zygarde50:'zygarde-50',minior:'minior-red-meteor',miniormeteor:'minior-red-meteor',miniorcore:'minior-red',gourgeistaverage:'gourgeist-average',pumpkabooaverage:'pumpkaboo-average'};
const customs=new Map(customMegas.map(m=>[normalize(m.name),m]));
const cached=new Set(cachedPokeapiFiles);
export function exactPokeapiId(species){
 if(!species?.exists)return null;
 const key=normalize(species.name);
 const row=byName.get(normalize(aliases[key]||key));
 if(row&&row[2]===species.num)return row[0];
 // The simulator's default form often has an unsuffixed name (e.g. Lycanroc).
 // A named nondefault form must have an exact identifier or explicit alias.
 if(!species.forme&&normalize(species.baseSpecies||species.name)===key)return defaults.get(species.num)?.[0]??null;
 return null;
}
export function pokeapiSpriteTarget(dex,species){
 const s=typeof species==='string'?dex.species.get(species):species;
 const custom=customs.get(normalize(s?.name));
 if(custom)return {id:exactPokeapiId(dex.species.get(custom.base)),marked:true,base:custom.base};
 return {id:exactPokeapiId(s),marked:false,base:s?.name};
}
export function pokeapiFile(num,back=false,shiny=false){return num+(back?'-back':'')+(shiny?'-shiny':'')+'.png';}
export function localPokeapiSprite(dex,species,back=false,shiny=false){
 const target=pokeapiSpriteTarget(dex,species);
 if(!target.id)return null;
 const file=pokeapiFile(target.id,back,shiny);
 return cached.has(file)?{url:'./pokeapi-sprites/'+file,marked:target.marked}:null;
}
