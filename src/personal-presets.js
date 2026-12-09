// Browser-local player defaults. Never mutate or replace the AI catalog.
import {id,occupiesMegaSlot,rayquazaMegaSet,arceusMegaSet} from './roster.js';
import {cloneSet} from './team-builder.js';
import {requireValidTeam} from './validation.js';
export const PERSONAL_PRESETS_KEY='mega.personal-presets.v1';
const formats=['singles','doubles'];
export const emptyPersonalPresets=()=>({version:1,singles:{},doubles:{}});
export function loadPersonalPresets(raw){
 try{const x=JSON.parse(raw);if(x?.version===1)return {version:1,...Object.fromEntries(formats.map(f=>[f,Object.fromEntries(Object.entries(x[f]||{}).filter(([k,v])=>/^[a-z0-9]+$/.test(k)&&v&&typeof v.species==='string'&&Array.isArray(v.moves)))]))};}catch{}
 return emptyPersonalPresets();
}
export function personalPresetForSet(dex,catalog,set){
 const candidates=catalog.filter(p=>id(p.set.species)===id(set.species));
 if(occupiesMegaSlot(dex,set)){
  return candidates.find(p=>p.mega&&(rayquazaMegaSet(p.set)?rayquazaMegaSet(set):p.id==='arceusmega'?arceusMegaSet(set):p.set.item&&id(p.set.item)===id(set.item)))||null;
 }
 return candidates.find(p=>!p.mega)||null;
}
function validateDefault(Dex,dex,catalog,preset,set){
 requireValidTeam(Dex,dex,[set]);
 if(personalPresetForSet(dex,catalog,set)?.id!==preset.id)throw Error('The default must retain its Pokémon and Mega form.');
 if(set.happiness!==undefined&&(!Number.isInteger(set.happiness)||set.happiness<0||set.happiness>255))throw Error('Happiness must be an integer from 0 to 255.');
}
export function savePersonalPreset(Dex,dex,catalog,store,format,set,expectedId=null){
 if(!formats.includes(format))throw Error('Invalid preset format.');
 const p=personalPresetForSet(dex,catalog,set);
 if(!p||expectedId&&p.id!==expectedId)throw Error('Select a supported Pokémon or Mega form before saving a default.');
 validateDefault(Dex,dex,catalog,p,set);
 return {...store,[format]:{...store[format],[p.id]:cloneSet(set)}};
}
export function clearPersonalPreset(store,format,key){
 const next={...store[format]};delete next[key];return {...store,[format]:next};
}
export function playerPreset(Dex,dex,catalog,store,format,preset){
 const saved=store[format]?.[preset.id];
 if(!saved)return preset;
 try{validateDefault(Dex,dex,catalog,preset,saved);return {...preset,set:cloneSet(saved),personal:true};}catch{return preset;}
}
export function playerCatalog(Dex,dex,catalog,store,format){
 const saved=store[format]||{};
 if(!Object.keys(saved).length)return catalog;
 return catalog.map(p=>saved[p.id]?playerPreset(Dex,dex,catalog,store,format,p):p);
}
export function applyPlayerDefaults(Dex,dex,catalog,store,format,team){
 return team.map(s=>{const p=personalPresetForSet(dex,catalog,s);if(!p||!store[format]?.[p.id])return cloneSet(s);const chosen=playerPreset(Dex,dex,catalog,store,format,p);return cloneSet(chosen.personal?chosen.set:s);});
}
