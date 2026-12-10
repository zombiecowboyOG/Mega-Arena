// Three immutable daily objectives, selected from eligible pools. Legacy
// three-counter saves keep their original tasks until the next UTC rollover.
import {regularUnlockId} from './roster.js';
import {formGeneration,leagueTypes,leagueGenerations} from './specialized-leagues.js';
export const dailyDay=(now=new Date())=>now.toISOString().slice(0,10);
const dayNumber=d=>Math.floor(Date.parse(d+'T00:00:00Z')/86400000);
const modes=[['practice','Practice'],['challenge','Nuzlocke'],['frontier','Battle Frontier'],['royale','Z-A Royale'],['pwt','World Masters']];
const weatherNames={rain:'rain',sun:'harsh sunlight',sand:'sandstorm',snow:'snow'};
const weatherMoves={rain:['raindance'],sun:['sunnyday'],sand:['sandstorm'],snow:['snowscape','hail']};
const weatherAbilities={rain:['drizzle','primordialsea'],sun:['drought','desolateland','orichalcumpulse'],sand:['sandstream','sandspit'],snow:['snowwarning']};
const task=(id,tier,label,target=1,extra={})=>({id,tier,label,target,...extra});
const types=leagueTypes,gens=leagueGenerations;
const definitions=[
 task('wins-2','Easy','Win two battles',2),task('wins-3','Easy','Win three battles',3),
 ...['singles','doubles'].map(f=>task('format-'+f,'Easy','Win a '+(f==='singles'?'Singles':'Doubles')+' battle',1,{format:f})),
 ...[...modes,['multi','Multi Battle'],['battleroyal','Battle Royal'],['legendary','Legendary Boss']].map(([mode,name])=>task('mode-'+mode,'Easy','Win a '+name+' battle',1,{mode})),
 ...types.map(type=>task('type-'+type,'Intermediate','Win using a '+type+'-type Pokémon',1,{metric:'types',value:type})),
 ...gens.map(gen=>task('gen-'+gen,'Intermediate','Win using a Generation '+gen+' Pokémon',1,{metric:'generations',value:gen})),
 task('team-win','Intermediate','Win a battle using at least two different Pokémon',1,{metric:'teamUse'}),
 task('mega','Intermediate','Win after Mega Evolving or Primal Reverting',1,{metric:'mega'}),
 task('recovery','Intermediate','Win after successfully using a recovery move',1,{metric:'recovery'}),
 ...Object.entries(weatherNames).map(([value,label])=>task('weather-'+value,'Intermediate','Win after using a move in '+label,1,{metric:'weather',value})),
 task('status','Intermediate','Inflict three major status conditions in winning battles',3,{metric:'statuses'}),
 ...types.map(type=>task('mono-'+type,'Advanced','Win with a team of at least three Pokémon, all sharing '+type+' type',1,{metric:'monotype',value:type})),
 ...gens.map(gen=>task('team-gen-'+gen,'Advanced','Win with a team of at least three Pokémon, all from Generation '+gen,1,{metric:'teamGenerations',value:gen})),
 task('no-faint','Advanced','Win without any of your Pokémon fainting',1,{metric:'noFaint'}),
 task('hard','Advanced','Win a battle against Hard AI',1,{metric:'hard'}),
 task('hard-no-faint','Advanced','Win a Hard battle without any Pokémon fainting',1,{metric:'hardNoFaint'}),
 task('underdog','Advanced','Win using a Pokémon with a base stat total below 450',1,{metric:'underdog'}),
 task('super-ko','Advanced','Knock out three opponents with super-effective moves in winning battles',3,{metric:'superKOs'}),
 task('switches','Advanced','Win after three successful voluntary switches',1,{metric:'switches'}),
 task('double-ko','Advanced','Win a Doubles battle after knocking out two opponents with one move',1,{metric:'doubleKO',format:'doubles'}),
 task('trainer','Advanced','Defeat a named trainer',1,{metric:'named'})
];
const byId=new Map(definitions.map(t=>[t.id,t]));
export const dailyObjectivePool=Object.freeze(definitions);
function legacyTasks(day){const n=dayNumber(day),format=n%2===0?'singles':'doubles',mode=modes[((n%5)+5)%5];return [{id:'wins',tier:'Easy',label:'Win '+(2+n%2)+' player battles',target:2+n%2},{id:'format',tier:'Intermediate',label:'Win a '+(format==='singles'?'Singles':'Doubles')+' battle',target:1,format},{id:'mode',tier:'Advanced',label:'Win a '+mode[1]+' battle',target:1,mode:mode[0]}];}
export function dailyTasks(day,ids){return ids?ids.map(k=>byId.get(k)):legacyTasks(day);}
const id=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function dailyEligibility(dex,catalog,collection,availableModes=modes.map(m=>m[0])){
 const regular=catalog.filter(p=>!p.mega&&collection.pokemon.includes(p.id)),ownedMegas=catalog.filter(p=>p.mega&&collection.megas.includes(p.id)&&collection.pokemon.includes(regularUnlockId(p.set.species)));
 const species=regular.map(p=>dex.species.get(p.set.species)),family=s=>id(s.baseSpecies||s.name);
 const moves=[...regular,...ownedMegas].flatMap(p=>(p.set.moves||[]).map(m=>dex.moves.get(m))),abilities=[...regular,...ownedMegas].flatMap(p=>[id(p.set.ability),id(p.megaAbility)]);
 const moveIds=new Set(moves.map(m=>m.id));
 const distinct=arr=>new Set(arr.map(family)).size;
 return {modes:availableModes,types:types.filter(t=>species.some(s=>s.types.includes(t))),generations:gens.filter(g=>species.some(s=>formGeneration(dex,s.name)===g)),monotype:types.filter(t=>distinct(species.filter(s=>s.types.includes(t)))>=3),teamGenerations:gens.filter(g=>distinct(species.filter(s=>formGeneration(dex,s.name)===g))>=3),mega:ownedMegas.length>0,underdog:species.some(s=>Object.values(s.baseStats).reduce((a,b)=>a+b,0)<450),recovery:moves.some(m=>m.category==='Status'&&(m.heal||m.id==='rest'||m.flags?.heal)),statuses:moves.some(m=>m.status||m.secondary?.status||m.secondaries?.some(x=>x.status)),weather:Object.keys(weatherNames).filter(w=>weatherMoves[w].some(m=>moveIds.has(m))||weatherAbilities[w].some(a=>abilities.includes(a))),doubleKO:distinct(species)>=2&&moves.some(m=>m.category!=='Status'&&['allAdjacentFoes','allAdjacent','all'].includes(m.target)),switches:distinct(species)>=3,named:availableModes.some(m=>['challenge','royale','pwt'].includes(m))};
}
function eligible(t,e){
 if(t.metric==='teamUse')return e.switches;
 if(t.mode)return e.modes.includes(t.mode);
 if(['types','generations','monotype','teamGenerations','weather'].includes(t.metric))return e[t.metric]?.includes(t.value);
 if(['mega','underdog','recovery','statuses','doubleKO','switches','named'].includes(t.metric))return !!e[t.metric];
 return true;
}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function selectDaily(day,e){return ['Easy','Intermediate','Advanced'].map(tier=>{
 const choices=definitions.filter(t=>t.tier===tier&&eligible(t,e));
 // Every player starts with suitable Pokémon; keep a safe intermediate
 // fallback even for an incomplete or unusual imported collection.
 if(!choices.length)return tier==='Intermediate'?'team-win':tier==='Advanced'?'hard':'wins-2';
 return choices[hash(day+':'+tier)%choices.length].id;
});}
export function validDaily(d){
 if(!d||typeof d.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.day)||!Number.isFinite(Date.parse(d.day))||dailyDay(new Date(d.day))!==d.day||!Number.isSafeInteger(d.credits)||d.credits<0||!Array.isArray(d.counts)||d.counts.length!==3)return false;
 if(d.tasks!==undefined&&(!Array.isArray(d.tasks)||d.tasks.length!==3||!d.tasks.every((k,i)=>byId.get(k)?.tier===['Easy','Intermediate','Advanced'][i])))return false;
 return dailyTasks(d.day,d.tasks).every((t,i)=>Number.isSafeInteger(d.counts[i])&&d.counts[i]>=0&&d.counts[i]<=t.target);
}
export function currentDaily(d,now=new Date(),eligibility){
 const day=dailyDay(now);if(validDaily(d)&&day<=d.day)return d;
 return {day,counts:[0,0,0],credits:validDaily(d)?d.credits:0,...(eligibility?{tasks:selectDaily(day,eligibility)}:{})};
}
function progressFor(t,result){
 if(t.format&&t.format!==result.format||t.mode&&t.mode!==result.mode)return 0;
 if(!t.metric)return 1;
 const value=result.metrics?.[t.metric];
 if(t.value!==undefined)return Array.isArray(value)&&value.includes(t.value)?1:0;
 if(t.metric==='switches')return value>=3?1:0;
 return typeof value==='number'?Math.max(0,Math.floor(value)):value===true?1:0;
}
export function recordDailyWin(d,result,now=new Date(),eligibility){
 d=currentDaily(d,now,eligibility);
 if(result.watch||result.outcome!=='win'||!(result.mode==='battleroyal'&&result.format==='battleroyal'||result.mode==='multi'&&result.format==='multi'||['singles','doubles'].includes(result.format)&&(modes.some(m=>m[0]===result.mode)||result.mode==='legendary'&&result.format==='singles'))||dailyDay(now)<d.day)return d;
 let credits=d.credits;
 const counts=dailyTasks(d.day,d.tasks).map((t,i)=>{
  const old=d.counts[i],next=Math.min(t.target,old+progressFor(t,result));if(old<t.target&&next===t.target)credits++;return next;
 });
 return {...d,counts,credits};
}
export function dailyShinyChoices(catalog,collection,shinies){
 return catalog.filter(p=>!p.mega&&collection.pokemon.includes(p.id)&&!Object.hasOwn(shinies.unlocked,p.id));
}
export function redeemDailyShiny(shinies,catalog,collection,key,now=new Date()){
 const daily=currentDaily(shinies.daily,now);
 if(daily.credits<1)throw Error('Complete a daily challenge to earn a shiny unlock.');
 if(!dailyShinyChoices(catalog,collection,shinies).some(p=>p.id===key))throw Error('Choose an owned Pokémon whose shiny is not unlocked.');
 return {...shinies,unlocked:{...shinies.unlocked,[key]:true},daily:{...daily,credits:daily.credits-1}};
}
