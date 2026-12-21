// Cosmetic progression, independent of battle stats and regional challenge saves.
import {validDaily} from './daily-challenges.js';
export const SHINY_STORAGE_KEY='mega.shinies.v1';
export const SHINY_ODDS=256;
const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function shinyKey(dex,species){
 const s=dex.species.get(species);
 if(!s?.exists)return normalize(species);
 if(s.isMega||/^mega/i.test(s.forme||'')||s.forme==='Primal'){
  const base=typeof s.battleOnly==='string'?s.battleOnly:Array.isArray(s.battleOnly)?s.battleOnly[0]:s.baseSpecies;
  return shinyKey(dex,base);
 }
 return s.id||normalize(s.name);
}
export function loadShinies(raw){
 const unlocked=Object.create(null);let daily;
 try{
  const data=JSON.parse(raw);if(data?.version===1&&validDaily(data.daily))daily=data.daily;
  if(data?.version===1&&data.unlocked&&typeof data.unlocked==='object'){
   for(const [key,enabled] of Object.entries(data.unlocked))if(/^[a-z0-9]+$/.test(key)&&typeof enabled==='boolean')unlocked[key]=enabled;
  }
 }catch{}
 return {version:1,unlocked,...(daily?{daily}:{})};
}
export const hasShiny=(collection,key)=>Object.hasOwn(collection.unlocked,key);
export const shinyEnabled=(collection,key)=>hasShiny(collection,key)&&collection.unlocked[key]===true;
export function toggleShiny(collection,key){
 if(!hasShiny(collection,key))return false;
 collection.unlocked[key]=!collection.unlocked[key];return true;
}
// One roll per actual starting form per battle. Opponents, spectators, and
// already-unlocked forms never consume a roll. Snapshot preferences at start.
export function createShinyBattle(collection,{rng=Math.random,onUnlock=()=>{},enabled=true}={}){
 const seen=new Set(),selected=new Map(Object.entries(collection.unlocked)),discoveries=new Map();
 return {
  enter(key,name,side='p1'){
   if(!enabled||side!=='p1'||!key||seen.has(key))return false;
   seen.add(key);
   if(hasShiny(collection,key)||rng(key)>=1/SHINY_ODDS)return false;
   collection.unlocked[key]=true;selected.set(key,true);discoveries.set(key,name);
   onUnlock(key);return true;
  },
  isShiny:key=>enabled&&selected.get(key)===true,
  takeDiscoveries(key){
   const entries=key===undefined?[...discoveries]:discoveries.has(key)?[[key,discoveries.get(key)]]:[];
   for(const [k] of entries)discoveries.delete(k);
   return entries;
  }
 };
}
