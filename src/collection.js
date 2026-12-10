// Collection ownership is separate from temporary challenge rentals, shiny
// cosmetics, and engine legality. Rewards derive from durable progression.
import {id,regularUnlockId,occupiesMegaSlot,rayquazaMegaSet,primalTarget,pickWeighted,legendaryUnlockWeight} from './roster.js';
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
 return obj(x)&&x.version===1&&['pokemon','megas'].every(k=>Array.isArray(x[k])&&x[k].length<=4000&&x[k].every(validId)&&new Set(x[k]).size===x[k].length)&&(x.seen===undefined||Array.isArray(x.seen)&&x.seen.length<=4000&&x.seen.every(validId)&&new Set(x.seen).size===x.seen.length)&&(x.retiredRewards===undefined||Array.isArray(x.retiredRewards)&&x.retiredRewards.length<=4000&&new Set(x.retiredRewards.map(r=>r?.key)).size===x.retiredRewards.length&&x.retiredRewards.every(r=>obj(r)&&typeof r.key==='string'&&/^(achievement:|pwt:multi:)[a-zA-Z0-9:_-]{1,150}$/.test(r.key)&&typeof r.label==='string'&&Array.isArray(r.team)&&r.team.every(validId)&&(r.mega===null||validId(r.mega))&&count(r.pokemon)&&count(r.megas)))&&obj(x.claimed)&&Object.entries(x.claimed).every(([k,v])=>/^(hall|legacy|frontier|achievement|royale|pwt):[a-zA-Z0-9:_-]{1,150}$/.test(k)&&obj(v)&&count(v.pokemon)&&count(v.megas))&&validHistory(x);
}
export function loadCollection(raw){
 try{const x=JSON.parse(raw);if(validCollection(x))return {...x,pokemon:[...new Set([...STARTER_POKEMON,...x.pokemon])].sort(),megas:[...new Set([...STARTER_MEGAS,...x.megas])].sort(),history:x.history||[]};}catch{}
 return freshCollection();
}
// One-time migration of already-earned bonuses, including unspent credits.
export function grandfatherRewards(collection,achievementRows=[],pwt=null){
 if(collection.retiredRewards!==undefined)return collection;
 return {...collection,retiredRewards:[...legacyAchievementRewardSources(achievementRows.filter(a=>!a.id.startsWith('specialized-all-'))),...legacyMultiRewards(pwt?.multi)]};
}
export function ownedBuild(collection,p){return (p.mega?collection.megas:collection.pokemon).includes(p.id);}
export function ownedCatalog(collection,catalog){const regular=new Set(collection.pokemon),mega=new Set(collection.megas);return catalog.filter(p=>(p.mega?mega:regular).has(p.id));}
// Exact matching: a locked Mega Stone, Rayquaza's Dragon Ascent, or a Primal
// Orb may never pass simply because the corresponding base form is owned.
export function requiredBuild(dex,catalog,set){
 const base=id(set.species);
 if(!occupiesMegaSlot(dex,set))return catalog.find(p=>!p.mega&&p.id===regularUnlockId(base))||null;
 const item=dex.items.get(set.item||''),primal=primalTarget(item);
 const targets=rayquazaMegaSet(set)?['Rayquaza-Mega']:primal?[primal]:typeof item.megaStone==='string'?[item.megaStone]:Object.values(item.megaStone||{});
 return catalog.find(p=>p.mega&&id(p.set.species)===base&&targets.some(t=>id(t)===p.id))||null;
}
export function requireOwnedTeam(dex,catalog,collection,team){
 for(const set of team){const p=requiredBuild(dex,catalog,set);if(!p||!ownedBuild(collection,p)||p.mega&&!collection.pokemon.includes(regularUnlockId(p.set.species)))throw Error((p?.label||set.species)+' is locked. Earn Pokémon and Mega unlocks through Nuzlockes, Frontier Symbols, Royale or other progression modes.');}
 return team;
}
export const clearReward=tier=>({pokeball:{pokemon:1,megas:1},greatball:{pokemon:2,megas:1},ultraball:{pokemon:3,megas:2},masterball:{pokemon:4,megas:3}}[tier]||{pokemon:1,megas:1});
import {royaleRewardSources} from './royale.js';
import {specializedRecords,leagueLabel,validLeague,specializedMilestones} from './specialized-leagues.js';
import {pwtRewardSources} from './pwt.js';
import {frontierRewardSources} from './frontier.js';
import {legacyAchievementRewardSources} from './achievement-rewards.js';
import {legacyMultiRewards,multiMilestones} from './multi-battle.js';
import {isLegendaryExclusive,legendaryRewardSources} from './legendary-battles.js';
import {infiniteStatus} from './infinite-royale.js';
import {regions} from './nuzlocke.js';
import {facilities,frontierFormatsFor} from './frontier.js';
// Award standard tiers once per region/format, using the first run
// that reached that tier as its redemption source. Existing hall and legacy
// claim keys remain valid, even for players who claimed under older rules.
const tiers=['pokeball','greatball','ultraball','masterball'];
const tierNames=['Poké Ball','Great Ball','Ultra Ball','Master Ball'];
const tierIndex=t=>Math.max(0,tiers.indexOf(t));
export function cumulativeClearReward(tier){
 return tiers.slice(0,tierIndex(tier)+1).reduce((sum,t)=>{const r=clearReward(t);return {pokemon:sum.pokemon+r.pokemon,megas:sum.megas+r.megas};},{pokemon:0,megas:0});
}
function legacyTier(r){return r?.difficulty==='hard'?(r.permanentFainting===true||r.permanentFainting===undefined&&r.flawless===true?'masterball':'ultraball'):r?.difficulty==='normal'?'greatball':'pokeball';}
export function rewardSources(progress,frontier=null,achievementRows=[],royale=null,pwt=null){
 const out=[],seen=new Set(),best=new Map();
 function add(key,group,label,team,mega,tier){
  const previous=best.get(group)??-1,rank=tierIndex(tier),reward={pokemon:0,megas:0};
  for(let i=previous+1;i<=rank;i++){const r=clearReward(tiers[i]);reward.pokemon+=r.pokemon;reward.megas+=r.megas;}
  best.set(group,Math.max(previous,rank));
  const earned=rank>previous?tierNames.slice(previous+1,rank+1).join(' + '):'Previously earned tiers';
  out.push({key,group,label:label+' · '+earned,team,mega,...reward});
 }
 for(const entry of progress?.hall||[]){
  if(!entry?.id||seen.has(entry.id)||!entry.mega||!Array.isArray(entry.team)||entry.team.length!==6)continue;
  seen.add(entry.id);
  const format=entry.format==='doubles'?'doubles':'singles',group='standard:'+entry.region+':'+format;
  add('hall:'+entry.id,group,entry.region+' · '+format,[...new Set(entry.team.map(s=>id(s.species)))],entry.mega,entry.tier||legacyTier(entry));
 }
 // Aggregate-only crests establish their highest recorded tier, not a
 // reward for every recorded clear. Retain all legacy keys for claim offsets.
 for(const [mega,records] of Object.entries(progress?.badges||{}))for(const [region,r] of Object.entries(records||{})){
  if(!count(r?.clears)||!r.clears)continue;
  const key=mega+':'+region,[regionId,format='singles']=region.split(':'),group='standard:'+regionId+':'+format;
  add('legacy:'+key,group,'Earlier '+region.replace(':doubles',' doubles')+' crest',[],null,legacyTier(r));
 }
 for(const h of specializedRecords(progress)){
  if(!h.id||seen.has(h.id)||!h.mega||!Array.isArray(h.team)||h.team.length!==6)continue;
  if(!h.league||!validLeague(h.league)||!['singles','doubles'].includes(h.format))continue;
  seen.add(h.id);const group='specialized:'+h.league.kind+':'+h.format;
  // Retain old source identities solely to account for already redeemed credits.
  out.push({key:'hall:'+h.id,group,label:leagueLabel(h.league)+' · Earlier clear',team:[],mega:null,pokemon:0,megas:0});
 }
 const collective=specializedMilestones(progress).filter(m=>m.earned).map(m=>({key:'achievement:'+m.id,group:'specialized:'+m.kind+':'+m.format,label:m.name,team:[],mega:null,pokemon:m.pokemon,megas:m.megas}));
 return [...out.reverse(),...collective,...frontierRewardSources(frontier),...royaleRewardSources(royale),...pwtRewardSources(pwt)];
}
export function pendingRewards(collection,progress,frontier=null,achievementRows=[],royale=null,pwt=null,catalog=null){
 const sources=[...rewardSources(progress,frontier,achievementRows,royale,pwt),...(collection.retiredRewards||[]),...legendaryRewardSources(pwt?.legendary,catalog)],overflow=new Map();
 const rows=sources.map(r=>{
  const used=collection.claimed[r.key]||{},extra=overflow.get(r.group)||{pokemon:0,megas:0},next={...r};
  for(const kind of ['pokemon','megas']){
   next[kind]=Math.max(0,r[kind]-(used[kind]||0));
   if(r.group)extra[kind]+=Math.max(0,(used[kind]||0)-r[kind]);
  }
  if(r.group)overflow.set(r.group,extra);
  return next;
 });
 // Older repeat-clear claims can exceed that run's new tier entitlement.
 // Offset them against other unclaimed tiers in the same progression track.
 for(const r of rows)if(r.group){const extra=overflow.get(r.group);for(const kind of ['pokemon','megas']){const n=Math.min(extra[kind],r[kind]);r[kind]-=n;extra[kind]-=n;}}
 const pending=rows.filter(r=>r.pokemon||r.megas).map(r=>{if(!r.exclusive||!catalog)return r;const next={...r};for(const kind of ['pokemon','megas'])next[kind]=Math.min(r[kind],catalog.filter(p=>p.mega===(kind==='megas')&&r.exclusive.includes(p.id)&&!ownedBuild(collection,p)).length);return next;}).filter(r=>r.pokemon||r.megas);
 if(catalog&&royale&&[royale.singles,royale.doubles].some(r=>r?.cleared===26)){
  const status=infiniteStatus(royale),key='royale:infinite:collection',claimed=collection.claimed[key]||{},reward=infiniteBudget(catalog);
  // Credits are distributed across unique first wins. Once all other reward
  // tracks and the encounter pool are completed, reconcile actual outstanding
  // ownership with already-bankable credits (including grandfathered credits).
  const maximum=otherRewardBudget(),normal=rewardSources(progress,frontier,[],royale,pwt);
  const earnedTotals=normal.reduce((s,r)=>({pokemon:s.pokemon+r.pokemon,megas:s.megas+r.megas}),{pokemon:0,megas:0});
  const allOther=earnedTotals.pokemon>=maximum.pokemon&&earnedTotals.megas>=maximum.megas;
  const next={key,label:'Infinite Royale · Collection completion',team:[],mega:null,pokemon:0,megas:0};
  for(const kind of ['pokemon','megas']){
   const total=Math.max(royale.infiniteCredits?.[kind]||0,status.total?Math.floor(reward[kind]*status.cleared/status.total):reward[kind]);
   const remaining=catalog.filter(p=>p.mega===(kind==='megas')&&!ownedBuild(collection,p)&&!isLegendaryExclusive(p)).length;
   const banked=pending.filter(r=>!r.exclusive).reduce((n,r)=>n+r[kind],0);
   next[kind]=Math.min(remaining,Math.max(0,total-(claimed[kind]||0)));
   if(status.complete&&allOther)next[kind]=Math.max(next[kind],Math.max(0,remaining-banked));
  }
  if(next.pokemon||next.megas)pending.push(next);
 }
 return pending;
}
// Derive maximum other-mode entitlement from the supported tracks. Future
// reward modes must update this budget; it is independent of what is claimed.
export function otherRewardBudget(){
 const standard=regions.length*2,frontier=facilities.reduce((n,f)=>n+frontierFormatsFor(f.id).length,0),special=specializedMilestones(null).reduce((n,m)=>n+m.pokemon,0);
 return {pokemon:standard*10+frontier*3+special+10+6+3+multiMilestones.length*2,megas:standard*7+frontier*2+special+10+2+2+multiMilestones.length};
}
export function infiniteBudget(catalog){
 const other=otherRewardBudget(),starter=freshCollection();
 return Object.fromEntries(['pokemon','megas'].map(kind=>[kind,Math.max(0,catalog.filter(p=>p.mega===(kind==='megas')&&!ownedBuild(starter,p)&&!isLegendaryExclusive(p)).length-other[kind])]));
}
export function rewardChoices(catalog,collection,reward,kind){
 if(!['pokemon','megas'].includes(kind))throw Error('Invalid reward type.');
 const pool=catalog.filter(p=>p.mega===(kind==='megas')&&!ownedBuild(collection,p)&&(reward.exclusive?reward.exclusive.includes(p.id):!isLegendaryExclusive(p))&&(!p.mega||collection.pokemon.includes(regularUnlockId(p.set.species))));
 return {random:pool,drafted:reward.exclusive?pool:[]};
}
export function redeemReward(catalog,collection,progress,source,kind,choice='random',rng=Math.random,frontier=null,achievementRows=[],royale=null,pwt=null){
 const reward=pendingRewards(collection,progress,frontier,achievementRows,royale,pwt,catalog).find(r=>r.key===source);
 if(!reward||!['pokemon','megas'].includes(kind)||reward[kind]<1)throw Error('No unclaimed reward of this type.');
 if(!reward.exclusive&&choice!=='random')throw Error('Collection credits only unlock random eligible forms.');
 const choices=rewardChoices(catalog,collection,reward,kind);
 const selected=choice==='random'?pickWeighted(choices.random,rng,legendaryUnlockWeight):choices.drafted.find(p=>p.id===choice);
 if(!selected)throw Error(choice==='random'?'No eligible locked forms remain. Mega rewards require an already-owned base Pokémon.':'Choose a locked Pokémon or Mega eligible for this reward.');
 const next={...collection,pokemon:[...collection.pokemon],megas:[...collection.megas],claimed:{...collection.claimed}};
 next[kind]=[...new Set([...next[kind],selected.id])].sort();
 const previous=next.claimed[source]||{pokemon:0,megas:0};
 next.claimed[source]={...previous,[kind]:previous[kind]+1};
 next.history=[...(collection.history||[]),{kind,id:selected.id,date:new Date().toISOString(),source,label:String(reward.label||source).slice(0,300)}];
 return {collection:next,selected};
}

// Bank earned entitlement at first-win checkpoints; roster expansions cannot revoke it.
export function bankInfiniteCredits(royale,catalog){
 if(!royale||![royale.singles,royale.doubles].some(r=>r?.cleared===26))return royale;
 const s=infiniteStatus(royale),budget=infiniteBudget(catalog),old=royale.infiniteCredits||{};
 return {...royale,infiniteCredits:Object.fromEntries(['pokemon','megas'].map(k=>[k,Math.max(old[k]||0,s.total?Math.floor(budget[k]*s.cleared/s.total):budget[k])]))};
}
