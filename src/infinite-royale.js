// Stable generated Arena trainers for released, genuinely unassigned Mega aces.
import {namedInfiniteTrainers} from './named-infinite-trainers.js';
import {isLegendaryExclusive} from './legendary-battles.js';
import {Dex} from '@pkmn/sim';
import {id,makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {trainers,trainerAceMega} from './trainers.js';
import {frontierBrains} from './frontier.js';
import {royaleTrainers,royaleRival} from './royale.js';
import {pwtNewTrainers} from './pwt-trainers.js';
export const sharedMegaAce=id=>({meowsticfmega:'meowsticmega',sawsbucksummermega:'sawsbuckmega',sawsbuckautumnmega:'sawsbuckmega',sawsbuckwintermega:'sawsbuckmega',tatsugiridroopymega:'tatsugiricurlymega',tatsugiristretchymega:'tatsugiricurlymega'}[id]||id);
export const sharedInfiniteKey=k=>k.startsWith('infinite-')?'infinite-'+sharedMegaAce(k.slice(9)):k;
let cached;
export function infinitePool(){
 if(cached)return cached;
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 const existing=[...trainers,...frontierBrains,...royaleTrainers,royaleRival,...pwtNewTrainers];
 const reserved=new Set(existing.flatMap(t=>[t.preferredMega||id(t.ace)+'mega',trainerAceMega(t,catalog).split(':').at(-1)]).map(sharedMegaAce));
 const regular=catalog.filter(p=>!p.mega),fallback=['Blastoise','Arcanine','Nidoking','Skarmory','Jolteon','Clefable'];
 const generated=catalog.filter(p=>p.mega&&sharedMegaAce(p.id)===p.id&&!reserved.has(p.id)&&!isLegendaryExclusive(p)).map(p=>{
  const ace=p.set.species,base=dex.species.get(ace),used=new Set([id(base.baseSpecies||ace)]),party=[];
  if(p.id==='tatsugiricurlymega'){party.push('Dondozo');used.add('dondozo');}
  const pool=[...regular.filter(x=>x.types.some(t=>base.types.includes(t))).sort((a,b)=>a.id.localeCompare(b.id)),...fallback.map(s=>regular.find(x=>x.id===id(s))).filter(Boolean)];
  // Stable rotation gives different supporting teams for different aces.
  let hash=0;for(const c of p.id)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const offset=hash%pool.length;
  for(const q of [...pool.slice(offset),...pool.slice(0,offset)]){const s=dex.species.get(q.set.species),family=id(s.baseSpecies||s.name);if(used.has(family))continue;used.add(family);party.push(q.set.species);if(party.length===5)break;}
  if(party.length<5)throw Error('Incomplete Infinite Royale party for '+p.id);
  const named=namedInfiniteTrainers[p.id];
  return {key:'infinite-'+p.id,name:named?.name||'Ace of '+p.label,role:named?.role||'Royale Challenger',...(named?{region:named.region,portraitKey:'infinite-'+p.id}:{}),ace,preferredMega:p.id,...(p.id==='sawsbuckmega'?{seasonalAce:true}:{}),party:[...party,ace],version:named?'Infinite Royale — Arena competitive adaptation':'Mega Arena original trainer',adapted:true};
 });
 // Former PWT-exclusive challengers keep their original stable trainer IDs,
 // portraits, ace and original supporting members. Fill only the two missing
 // party slots with legal, thematic, non-Mega builds.
 const moved=pwtNewTrainers.map(t=>{
  const base=dex.species.get(t.ace),party=t.party.filter(s=>id(s)!==id(t.ace)),used=new Set([...party,t.ace].map(s=>{const form=dex.species.get(s);return id(form.baseSpecies||s);}));
  const candidates=regular.filter(p=>!isLegendaryExclusive(p)&&p.types.some(type=>base.types.includes(type))).sort((a,b)=>a.id.localeCompare(b.id));
  let hash=0;for(const c of t.key)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const offset=hash%Math.max(1,candidates.length);
  for(const q of [...candidates.slice(offset),...candidates.slice(0,offset),...regular.filter(p=>!isLegendaryExclusive(p))]){
   if(party.length>=5)break;const form=dex.species.get(q.set.species),family=id(form.baseSpecies||form.name);if(used.has(family))continue;used.add(family);party.push(q.set.species);
  }
  if(party.length!==5)throw Error('Incomplete Infinite Royale party for '+t.key);
  return {...t,party:[...party,t.ace],version:'Infinite Royale — Arena competitive adaptation'};
 });
 cached=[...generated,...moved].sort((a,b)=>a.key.localeCompare(b.key));
 return cached;
}
export const infiniteDefeated=p=>new Set((p?.infiniteDefeated||[]).map(sharedInfiniteKey));
export function infiniteStatus(p){const pool=infinitePool(),won=infiniteDefeated(p),remaining=pool.filter(t=>!won.has(t.key));return {total:pool.length,cleared:pool.length-remaining.length,remaining,complete:remaining.length===0};}
export function infiniteEncounter(p,format){
 const r=p[format],{remaining}=infiniteStatus(p);if(!remaining.length)return null;
 let h=(r.infiniteSeed??0x9e3779b9)>>>0;
 for(const k of [...infiniteDefeated(p)].sort().join('|')+format)h=Math.imul(h^k.charCodeAt(0),16777619)>>>0;
 return remaining[h%remaining.length];
}
