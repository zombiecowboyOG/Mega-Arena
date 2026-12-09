// Collection ownership is separate from temporary challenge rentals, shiny
// cosmetics, and engine legality. Rewards derive from durable progression.
import {id,occupiesMegaSlot,rayquazaMegaSet,primalTarget,pickWeighted} from './roster.js';
export const COLLECTION_KEY='mega.collection.v1';
export const STARTER_POKEMON=Object.freeze('butterfree blastoise nidoking arcanine clefable dugtrio jolteon heracross pinsir ampharos skarmory umbreon miltank pelipper ludicolo torkoal flygon mawile plusle minun hariyama froslass gastrodon roserade rotomwash mamoswine bronzong krookodile chandelure gigalith amoonguss talonflame sylveon mudsdale corviknight clodsire'.split(' '));
export const STARTER_MEGAS=Object.freeze('butterfreemega blastoisemega arcaninemega jolteonmega ampharosmega mawilemega'.split(' '));
const validId=k=>typeof k==='string'&&/^[a-z0-9]+$/.test(k);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const starterFor=kind=>kind==='pokemon'?STARTER_POKEMON:STARTER_MEGAS;
function validHistory(x){
 if(x.history===undefined)return true;
 if(!Array.isArray(x.history)||x.history.length>8000)return false;
 const seen=new Set();
 for(const e of x.history){
  if(!obj(e)||!['pokemon','megas'].includes(e.kind)||!validId(e.id)||!x[e.kind].includes(e.id)||starterFor(e.kind).includes(e.id)||typeof e.date!=='string'||!Number.isFinite(Date.parse(e.date))||typeof e.source!=='string'||!/^(hall|legacy|frontier|achievement|royale|pwt):[a-zA-Z0-9:_-]{1,150}$/.test(e.source)||typeof e.label!=='string'||e.label.length>300)return false;
  const k=e.kind+':'+e.id;if(seen.has(k))return false;seen.add(k);
 }return true;
}
export const freshCollection=()=>({version:1,pokemon:[...STARTER_POKEMON].sort(),megas:[...STARTER_MEGAS].sort(),claimed:{},history:[]});
// Preserve append order even when multiple claims share a timestamp or the clock changes.
export function acquisitionHistory(collection,kind='all'){
 return (collection.history||[]).map((entry,index)=>({...entry,number:index+1})).filter(e=>kind==='all'||e.kind===kind);
}
export function validCollection(x){
 return obj(x)&&x.version===1&&['pokemon','megas'].every(k=>Array.isArray(x[k])&&x[k].length<=4000&&x[k].every(validId)&&new Set(x[k]).size===x[k].length)&&obj(x.claimed)&&Object.entries(x.claimed).every(([k,v])=>/^(hall|legacy|frontier|achievement|royale|pwt):[a-zA-Z0-9:_-]{1,150}$/.test(k)&&obj(v)&&count(v.pokemon)&&count(v.megas))&&validHistory(x);
}
export function loadCollection(raw){
 try{const x=JSON.parse(raw);if(validCollection(x))return {...x,pokemon:[...new Set([...STARTER_POKEMON,...x.pokemon])].sort(),megas:[...new Set([...STARTER_MEGAS,...x.megas])].sort(),history:x.history||[]};}catch{}
 return freshCollection();
}
export function ownedBuild(collection,p){return (p.mega?collection.megas:collection.pokemon).includes(p.id);}
export function ownedCatalog(collection,catalog){const regular=new Set(collection.pokemon),mega=new Set(collection.megas);return catalog.filter(p=>(p.mega?mega:regular).has(p.id));}
// Exact matching: a locked Mega Stone, Rayquaza's Dragon Ascent, or a Primal
// Orb may never pass simply because the corresponding base form is owned.
export function requiredBuild(dex,catalog,set){
 const base=id(set.species);
 if(!occupiesMegaSlot(dex,set))return catalog.find(p=>!p.mega&&p.id===base)||null;
 const item=dex.items.get(set.item||''),primal=primalTarget(item);
 const targets=rayquazaMegaSet(set)?['Rayquaza-Mega']:primal?[primal]:typeof item.megaStone==='string'?[item.megaStone]:Object.values(item.megaStone||{});
 return catalog.find(p=>p.mega&&id(p.set.species)===base&&targets.some(t=>id(t)===p.id))||null;
}
export function requireOwnedTeam(dex,catalog,collection,team){
 for(const set of team){const p=requiredBuild(dex,catalog,set);if(!p||!ownedBuild(collection,p)||p.mega&&!collection.pokemon.includes(id(p.set.species)))throw Error((p?.label||set.species)+' is locked. Earn Pokémon and Mega unlocks through Nuzlockes, Frontier Symbols, Royale or achievements.');}
 return team;
}
export const clearReward=tier=>({pokeball:{pokemon:1,megas:1},greatball:{pokemon:2,megas:1},ultraball:{pokemon:3,megas:2},masterball:{pokemon:4,megas:3}}[tier]||{pokemon:1,megas:1});
const recordKey=(mega,region,format)=>mega+':'+region+(format==='doubles'?':doubles':'');
import {royaleRewardSources} from './royale.js';
import {specializedRecords,leagueLabel,leagueKey} from './specialized-leagues.js';
import {pwtRewardSources} from './pwt.js';
import {frontierRewardSources} from './frontier.js';
import {achievementRewardSources} from './achievement-rewards.js';
export function rewardSources(progress,frontier=null,achievementRows=[],royale=null,pwt=null){
 const out=[],seen=new Set(),represented=new Map(),firstRegionFormats=new Set(),firstSpecialized=new Set();
 for(const entry of progress?.hall||[]){
  if(!entry?.id||seen.has(entry.id)||!entry.mega||!Array.isArray(entry.team)||entry.team.length!==6)continue;
  seen.add(entry.id);const key=recordKey(entry.mega,entry.region,entry.format);
  represented.set(key,(represented.get(key)||0)+1);
  const regionFormat=entry.region+':'+(entry.format==='doubles'?'doubles':'singles'),first=!firstRegionFormats.has(regionFormat);
  firstRegionFormats.add(regionFormat);
  const reward=clearReward(entry.tier);
  out.push({key:'hall:'+entry.id,label:entry.region+' · '+entry.format+' · '+entry.difficulty+(first?'':' · Repeat clear'),team:[...new Set(entry.team.map(s=>id(s.species)))],mega:entry.mega,pokemon:first?reward.pokemon:0,megas:first?reward.megas:0});
 }
 // A pre-Hall crest proves the number of clears, not the individual drafts
 // or every clear's difficulty. Grant one minimum first-clear credit of each type; no repeats.
 for(const [mega,records] of Object.entries(progress?.badges||{}))for(const [region,r] of Object.entries(records||{})){
  const key=mega+':'+region,missing=Math.max(0,(count(r?.clears)?r.clears:0)-(represented.get(key)||0));
  if(missing){
   const [regionId,format='singles']=region.split(':'),regionFormat=regionId+':'+format,first=!firstRegionFormats.has(regionFormat);
   firstRegionFormats.add(regionFormat);
   out.push({key:'legacy:'+key,label:'Earlier '+region.replace(':doubles',' doubles')+' clears ('+missing+')',team:[],mega:null,pokemon:first?1:0,megas:first?1:0});
  }
 }
 for(const h of specializedRecords(progress)){if(!h.id||seen.has(h.id)||!h.mega||!Array.isArray(h.team)||h.team.length!==6)continue;seen.add(h.id);const key=[leagueKey(h.league),h.region,h.format].join(':');if(firstSpecialized.has(key))continue;firstSpecialized.add(key);out.push({key:'hall:'+h.id,label:leagueLabel(h.league)+' · '+h.region+' · '+h.format+' · '+h.difficulty,team:[...new Set(h.team.map(s=>id(s.species)))],mega:h.mega,...clearReward(h.tier)});}
 return [...out.reverse(),...frontierRewardSources(frontier),...achievementRewardSources(achievementRows),...royaleRewardSources(royale),...pwtRewardSources(pwt)];
}
export function pendingRewards(collection,progress,frontier=null,achievementRows=[],royale=null,pwt=null){
 return rewardSources(progress,frontier,achievementRows,royale,pwt).map(r=>({...r,pokemon:Math.max(0,r.pokemon-(collection.claimed[r.key]?.pokemon||0)),megas:Math.max(0,r.megas-(collection.claimed[r.key]?.megas||0))})).filter(r=>r.pokemon||r.megas);
}
export function rewardChoices(catalog,collection,reward,kind){
 if(!['pokemon','megas'].includes(kind))throw Error('Invalid reward type.');
 const pool=catalog.filter(p=>p.mega===(kind==='megas')&&!ownedBuild(collection,p)&&(!p.mega||collection.pokemon.includes(id(p.set.species))));
 return {random:pool,drafted:pool.filter(p=>kind==='megas'?p.id===reward.mega:reward.team.includes(p.id))};
}
export function redeemReward(catalog,collection,progress,source,kind,choice='random',rng=Math.random,frontier=null,achievementRows=[],royale=null,pwt=null){
 const reward=pendingRewards(collection,progress,frontier,achievementRows,royale,pwt).find(r=>r.key===source);
 if(!reward||!['pokemon','megas'].includes(kind)||reward[kind]<1)throw Error('No unclaimed reward of this type.');
 const choices=rewardChoices(catalog,collection,reward,kind);
 const selected=choice==='random'?pickWeighted(choices.random,rng):choices.drafted.find(p=>p.id===choice);
 if(!selected)throw Error(choice==='random'?'No eligible locked forms remain. Mega rewards require an already-owned base Pokémon.':'Choose a locked Pokémon or Mega eligible for this reward.');
 const next={...collection,pokemon:[...collection.pokemon],megas:[...collection.megas],claimed:{...collection.claimed}};
 next[kind]=[...new Set([...next[kind],selected.id])].sort();
 const previous=next.claimed[source]||{pokemon:0,megas:0};
 next.claimed[source]={...previous,[kind]:previous[kind]+1};
 next.history=[...(collection.history||[]),{kind,id:selected.id,date:new Date().toISOString(),source,label:String(reward.label||source).slice(0,300)}];
 return {collection:next,selected};
}
