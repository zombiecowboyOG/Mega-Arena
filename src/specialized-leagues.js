// Specialized leagues constrain the starting Pokémon and selected Mega, not opponents.
import {id,occupiesMegaSlot,rayquazaMegaSet,isMegaEquivalentItem,arceusMegaSet,arceusAttunement} from './roster.js';
export const leagueTypes=Object.freeze('Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel Fairy'.split(' '));
export const leagueGenerations=Object.freeze([1,2,3,4,5,6,7,8,9]);
export const validLeague=l=>l===undefined||l===null||!!l&&typeof l==='object'&&!Array.isArray(l)&&(l.kind==='monotype'&&leagueTypes.includes(l.value)||l.kind==='generation'&&leagueGenerations.includes(l.value));
export const leagueLabel=l=>!l?'Standard':l.kind==='monotype'?l.value+' Monotype':'Generation '+l.value;
export const leagueKey=l=>!l?'standard':l.kind+':'+l.value;
const regionalGenerations={Alola:7,Galar:8,Hisui:8,Paldea:9};
export function formGeneration(dex,species){
 const s=dex.species.get(species);if(!s.exists)return 0;
 const region=Object.entries(regionalGenerations).find(([form])=>s.forme===form||s.forme?.startsWith(form+'-'));
 return region?.[1]??s.gen;
}
export function leagueCatalog(dex,catalog,league){
 if(!validLeague(league))throw Error('Choose a valid league restriction.');
 if(!league)return catalog;
 return catalog.filter(p=>{
  const base=dex.species.get(p.set.species);
  if(!base.exists)return false;
  if(league.kind==='generation')return formGeneration(dex,base.name)===league.value;
  return base.types.includes(league.value)&&(!p.mega||p.types.includes(league.value));
 });
}
export function leagueAvailability(dex,catalog,league){
 const builds=leagueCatalog(dex,catalog,league),regular=builds.filter(p=>!p.mega&&!occupiesMegaSlot(dex,p.set)),families=new Set(regular.map(p=>p.family||id(p.base))),megaBases=new Set(builds.filter(p=>p.mega).map(p=>id(p.set.species))),megaFamilies=new Set(regular.filter(p=>megaBases.has(id(p.set.species))).map(p=>p.family||id(p.base)));
 // Restricted drafts allow fewer offers when the pool is small.
 return {available:families.size>=6&&megaFamilies.size>=1,families:families.size,megaFamilies:megaFamilies.size};
}
export function requireLeagueTeam(dex,catalog,league,team,mega,{allowShort=false}={}){
 if(!league)return;
 const builds=leagueCatalog(dex,catalog,league);
 const chosen=builds.find(p=>p.mega&&p.id===mega);
 if(!chosen||(allowShort?team.length<1||team.length>6:team.length!==6)||team.filter(s=>occupiesMegaSlot(dex,s)).length!==1||!team.some(s=>id(s.species)===id(chosen.set.species)&&occupiesMegaSlot(dex,s)&&(rayquazaMegaSet(chosen.set)?rayquazaMegaSet(s)&&!isMegaEquivalentItem(dex.items.get(s.item||'')):chosen.id==='arceusmega'?arceusMegaSet(s)&&(league.kind!=='monotype'||arceusAttunement(s.item)===league.value):id(s.item||'')===id(chosen.set.item||''))))throw Error('The selected Mega is not eligible for this league.');
 for(const s of team){
  if(!builds.some(p=>!p.mega&&id(p.set.species)===id(s.species)))throw Error(s.species+' is not eligible for '+leagueLabel(league)+'.');
 }
}
export const specializedRecords=p=>Array.isArray(p?.specializedHall)?p.specializedHall:[];
export function specializedBest(p){
 const ranks={pokeball:0,greatball:1,ultraball:2,masterball:3},records=new Map();
 for(const h of specializedRecords(p)){
  const key=[leagueKey(h.league),h.region,h.format].join(':');
  const old=records.get(key);
  records.set(key,{...(!old||ranks[h.tier]>ranks[old.tier]?h:old),clears:(old?.clears||0)+1});
 }
 return [...records.values()];
}

 // Collective milestones use the best tier for each restriction across all
 // regions, independently in Singles and Doubles. No per-region reward.
export const specializedTiers=Object.freeze(['pokeball','greatball','ultraball','masterball']);
export const specializedTierNames=Object.freeze(['Poké Ball','Great Ball','Ultra Ball','Master Ball']);
export function specializedMilestones(progress){
 const best=new Map();
 for(const h of specializedRecords(progress)){
  if(!h?.id||!h.league||!validLeague(h.league)||!['singles','doubles'].includes(h.format)||!h.mega||!Array.isArray(h.team)||h.team.length!==6)continue;
  const rank=specializedTiers.indexOf(h.tier);if(rank<0)continue;
  const key=h.format+':'+leagueKey(h.league);
  best.set(key,Math.max(best.get(key)??-1,rank));
 }
 return ['monotype','generation'].flatMap(kind=>['singles','doubles'].flatMap(format=>{
  const values=kind==='monotype'?leagueTypes:leagueGenerations,name=kind==='monotype'?'All 18 Monotypes':'All 9 Generations';
  return specializedTiers.map((tier,i)=>{
   const current=values.filter(value=>(best.get(format+':'+leagueKey({kind,value}))??-1)>=i).length;
   const target=values.length,reward=i+(kind==='monotype'?2:1),key='specialized-all-'+kind+'-'+format+'-'+tier;
   return {id:key,kind,format,tier,name:name+' · '+(format==='singles'?'Singles':'Doubles')+' · '+specializedTierNames[i],current,target,earned:current===target,pokemon:reward,megas:reward};
  });
 }));
}
