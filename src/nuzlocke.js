import {carriedStatuses,validCarriedStatuses} from './carried-status.js';
// A draft-based regional gauntlet. A fresh engine battle restores the exact locked
// team after victory unless permanent fainting is enabled. Permanent-fainting wins
// instead refill vacant slots through a saved replacement draft. A loss/draw/forfeit ends it.
import {regionalRoutes} from './regional-trainers.js';
import {getTrainer,trainerAceMega} from './trainers.js';
import {draftOptions,draftMegas} from './team-modes.js';
import {occupiesMegaSlot,id,regularUnlockId} from './roster.js';
import {validLeague,leagueKey,leagueAvailability,leagueCatalog,requireLeagueTeam,specializedRecords} from './specialized-leagues.js';
export const regions=[
 {id:'kanto',name:'Kanto',badge:'Kanto League Crest',symbol:'K',trainers:['brock','misty','surge','erika','koga','sabrina','blaine','giovanni','lorelei','bruno','agatha','lance','blue']},
 ...regionalRoutes
];
export const getRegion=id=>regions.find(r=>r.id===id);
// Each named Champion has equal odds; Trace's two game versions share one slot.
export const championPools={
 kanto:[['blue','blue-venusaur','blue-charizard','blue-rematch-blastoise','blue-rematch-venusaur','blue-rematch-charizard'],['red','red-gsc','red-lgpe'],['trace-p','trace-e']],
 johto:[['johto-lance','johto-lance-first']],
 hoenn:[['hoenn-steven','hoenn-steven-rematch'],['hoenn-wallace-champion']],
 sinnoh:[['sinnoh-cynthia','sinnoh-cynthia-rematch','sinnoh-cynthia-final']],
 unova:[['unova-alder'],['unova-iris','unova-iris-challenge']],
 kalos:[['kalos-diantha']],
 alola:[['alola-hau','alola-hau-decidueye','alola-hau-incineroar'],['alola-kukui','alola-kukui-incineroar','alola-kukui-primarina']],
 galar:[['galar-leon','galar-leon-cinderace','galar-leon-rillaboom']],
 paldea:[['paldea-geeta','paldea-geeta-rematch']]
};
export function createRoute(region,rng=Math.random,format='singles'){
 const r=getRegion(region);if(!r)return [];
 const pool=championPools[region]||[[r.trainers.at(-1)]];
 const pick=xs=>xs[Math.max(0,Math.min(xs.length-1,Math.floor(rng()*xs.length)))];
 const variants=pick(pool),champion=variants.length===1?variants[0]:pick(variants);
 let route=[...r.trainers.slice(0,-1),champion];
 if(region==='hoenn'&&format==='doubles')route=route.map(key=>key==='hoenn-tate'?'hoenn-tate-liza':key).filter(key=>key!=='hoenn-liza');
 return champion==='hoenn-wallace-champion'?route.map(key=>key==='hoenn-wallace'?'hoenn-juan':key):route;
}
// Check the union of all opponents that can occur in either format, including
// random Champion parties and conditional route substitutions.
export function requiredRegionalOpponents(region){
 const r=getRegion(region);if(!r)return [];
 const pool=championPools[region]||[[r.trainers.at(-1)]],keys=new Set();
 for(const format of ['singles','doubles'])for(const [i,variants] of pool.entries())for(const [j] of variants.entries()){
  const rolls=[(i+.5)/pool.length,(j+.5)/variants.length];
  for(const key of createRoute(region,()=>rolls.shift()??0,format))keys.add(key);
 }
 return [...keys];
}
export function regionalMegaReadiness(region,catalog){
 const keys=requiredRegionalOpponents(region);
 const missing=keys.flatMap(key=>{
  const trainer=getTrainer(key);
  return trainer&&trainerAceMega(trainer,catalog||[])!=='none'?[]:[{key,name:trainer?.name||key,ace:trainer?.ace||'Unknown ace'}];
 });
 return {unlocked:keys.length>0&&missing.length===0,total:keys.length,ready:keys.length-missing.length,missing};
}
export function requireRegionalMegas(region,catalog){
 const status=regionalMegaReadiness(region,catalog);
 if(!status.unlocked)throw Error((getRegion(region)?.name||'Region')+' is locked until every opponent has a Mega ace ('+status.ready+'/'+status.total+' ready).');
 return status;
}
export const formatFor=run=>run?.format==='doubles'?'doubles':'singles';
// Original paired game titles identify each regional crest, independent of
// which game-version trainer party is selected for this particular run.
export const crestGames={
 kanto:['Red','Blue'],johto:['Gold','Silver'],hoenn:['Ruby','Sapphire'],
 sinnoh:['Diamond','Pearl'],unova:['Black','White'],kalos:['X','Y'],
 alola:['Sun','Moon'],galar:['Sword','Shield'],paldea:['Scarlet','Violet']
};
export const crestName=(region,format='singles')=>(crestGames[region.id]||[region.name]).join('/')+' '+(format==='doubles'?'Doubles':'Singles')+' Crest';
export const ballNames={pokeball:'Poké Ball',greatball:'Great Ball',ultraball:'Ultra Ball',masterball:'Master Ball'};
export const ballTier=record=>record?.difficulty==='hard'?((record.permanentFainting===true||record.permanentFainting===undefined&&record.flawless===true)?'masterball':'ultraball'):record?.difficulty==='normal'?'greatball':'pokeball';
const ballRank=record=>['pokeball','greatball','ultraball','masterball'].indexOf(ballTier(record));
export function mergeCrestRecords(old,next){
 if(!old)return {...next,flawless:next.flawless===true};
 const best=ballRank(next)>ballRank(old)?next:old;
 return {...best,flawless:best.flawless===true,clears:(old.clears||0)+(next.clears||0),earnedAt:[old.earnedAt,next.earnedAt].filter(Boolean).sort()[0]};
}
// A crest at a higher difficulty also fulfills lower difficulty targets.
// Ultra and Master Ball both represent a completed Hard run.
const difficultyRank={easy:0,normal:1,hard:2};
export function hasCrestAtDifficulty(progress,megaId,run=progress.run){
 const key=formatFor(run)==='doubles'?run?.region+':doubles':run?.region;
 const record=run?.league?specializedRecords(progress).filter(h=>h.mega===megaId&&h.region===run.region&&h.format===formatFor(run)&&leagueKey(h.league)===leagueKey(run.league)).reduce((best,h)=>!best||ballRank(h)>ballRank(best)?h:best,null):progress.badges?.[megaId]?.[key];
 return !!record&&(run?.difficulty==='hard'&&run.permanentFainting?ballTier(record)==='masterball':(difficultyRank[record.difficulty]??-1)>=(difficultyRank[run?.difficulty]??Infinity));
}
export function ownedChallengeCatalog(catalog,collection){
 const pokemon=new Set(collection.pokemon),megas=new Set(collection.megas);
 return catalog.filter(p=>p.mega?megas.has(p.id)&&pokemon.has(id(p.set.species)):pokemon.has(p.id));
}
export function challengeDraftOptions(dex,catalog,picks,progress,run=progress.run,rng=Math.random){
 return draftOptions(dex,catalog,picks,rng,{preferredMega:mega=>!hasCrestAtDifficulty(progress,mega.id,run),restricted:true});
}
// Recover incomplete/obsolete offer lists without changing the route, selected
// Pokémon, earned crests or other saved progress. A valid list stays intact.
export function recoverDraftOffers(dex,catalog,progress,run=progress.run,rng=Math.random){
 if(run?.status!=='draft')return run?.choices||[];
 if(run.picks.length===6)return [];
 const byId=new Map(catalog.map(p=>[p.id,p])),picks=run.picks.map(key=>byId.get(key));
 if(picks.some(p=>!p||p.mega||occupiesMegaSlot(dex,p.set)))throw Error('A previously selected Pokémon is unavailable. The saved draft was not changed.');
 const family=p=>p.family||id(p.base);
 const choices=(run.choices||[]).map(key=>byId.get(key));
 const finalNeedsMega=picks.length===5&&!draftMegas(catalog,picks).length;
 const valid=(choices.length>=1&&choices.length<=3)&&choices.every(p=>p&&!p.mega&&!occupiesMegaSlot(dex,p.set)&&(!finalNeedsMega||draftMegas(catalog,[p]).length))&&new Set([...picks,...choices].map(family)).size===picks.length+choices.length;
 if(valid)return run.choices;
 const next=challengeDraftOptions(dex,catalog,picks,progress,run,rng).map(p=>p.id);
 if(next.length<1||next.length>3)throw Error('Unable to generate legal draft choices.');
 return next;
}
export const potentialBall=run=>ballTier({difficulty:run?.difficulty,permanentFainting:run?.permanentFainting??(run?.status==='complete'?undefined:false),flawless:run?.faintTracking===true&&run?.faints===0});
export const minimumSurvivors=()=>1;
export function challengeSurvivors(run){
 return (run?.team||[]).flatMap((_,i)=>run.permanentFainting&&(run.faintedSlots||[]).includes(i)?[]:[i]);
}
export function validFaintedSlots(slots,size=6){return Array.isArray(slots)&&new Set(slots).size===slots.length&&slots.every(i=>Number.isInteger(i)&&i>=0&&i<size);}
// Simulator faint events identify the side, not the sprite's current form.
// Every actual player faint counts, even if revived later or healed after battle.
export function recordFaint(progress,line){
 const r=progress.run;
 const [,kind,actor]=String(line).split('|');
 if(r?.status!=='battle'||kind!=='faint'||!/^p1[ab]?: .+/.test(actor||''))return progress;
 return {...progress,run:{...r,faints:(r.faints||0)+1}};
}
export function routeFor(run){return run?.route||getRegion(run?.region)?.trainers||[];}
const clone=x=>JSON.parse(JSON.stringify(x));
export const freshProgress=()=>({version:1,run:null,badges:{},hall:[],defeatedTrainers:[]});
// Keep exact encounter keys for evidence; practice unlocks are per trainer
// identity across their game-version parties and regions.
export function trainerVictoryKeys(progress,stats=null){
 const won=new Set();
 const add=k=>{if(typeof k==='string'&&getTrainer(k))won.add(k);};
 for(const k of Array.isArray(progress?.defeatedTrainers)?progress.defeatedTrainers:[])add(k);
 const run=progress?.run;
 for(const event of Array.isArray(run?.history)?run.history:[])if(event?.outcome==='win')add(event.trainer);
 for(const k of routeFor(run).slice(0,Math.max(0,Number(run?.stage)||0)))add(k);
 for(const entry of [...(Array.isArray(progress?.hall)?progress.hall:[]),...specializedRecords(progress)]){
  for(const k of Array.isArray(entry?.route)?entry.route:[])add(k);
  for(const event of Array.isArray(entry?.history)?entry.history:[])if(event?.outcome==='win')add(event.trainer);
 }
 // Historical aggregate stats are already restricted to the Nuzlocke mode.
 for(const row of Object.values(stats?.rows||{}))if(row?.mode==='challenge'&&Number(row.wins)>0)add(row.opponentKey);
 // Older crests without Hall records prove only the opponents common to every
 // possible route for that region and format, never a random champion variant.
 for(const records of Object.values(progress?.badges||{}))for(const [key,record] of Object.entries(records||{})){
  if(!(Number(record?.clears)>0))continue;
  const [region,f]=key.split(':'),pool=championPools[region];
  if(!pool)continue;
  const routes=pool.flatMap((variants,i)=>variants.map((_,j)=>{const rolls=[(i+.5)/pool.length,(j+.5)/variants.length];return createRoute(region,()=>rolls.shift()??0,f==='doubles'?'doubles':'singles');}));
  for(const k of routes[0]||[])if(routes.every(route=>route.includes(k)))add(k);
 }
 return [...won].sort();
}
function trainerIdentities(key){
 const t=getTrainer(key);if(!t)return [];
 if(key==='hoenn-tate-liza')return ['tate','liza'];
 if(key==='trace-p'||key==='trace-e')return ['trace'];
 return [id(t.name)];
}
export function defeatedTrainerCount(progress,stats=null){return new Set(trainerVictoryKeys(progress,stats).flatMap(trainerIdentities)).size;}
export function practiceTrainerUnlocked(progress,key,stats=null){
 const identities=trainerIdentities(key);if(!identities.length)return false;
 const defeated=new Set(trainerVictoryKeys(progress,stats).flatMap(trainerIdentities));
 return identities.every(v=>defeated.has(v));
}
function runID(){return globalThis.crypto?.randomUUID?.()||'run-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function hallEntry(r,completedAt){
 const champion=routeFor(r).at(-1),t=getTrainer(champion);
 return {id:r.id,region:r.region,format:formatFor(r),difficulty:r.difficulty,mega:r.mega,...(r.league?{league:{...r.league}}:{}),
  team:clone(r.team),champion,championName:t?.name||champion,championVersion:t?.version||'',championParty:t?.party?[...t.party]:[],
  route:[...routeFor(r)],history:clone(r.history||[]),victories:r.stage,faints:r.faintTracking===true?r.faints:null,
  flawless:r.faintTracking===true&&r.faints===0,...(r.permanentFainting===undefined?{}:{permanentFainting:r.permanentFainting,faintedSlots:[...(r.faintedSlots||[])]}),tier:potentialBall(r),startedAt:r.startedAt||null,completedAt:completedAt||null};
}
export function hallRecords(progress,{region='all',format='all',tier='all',search=''}={}){
 const query=String(search).trim().toLowerCase();
 return (progress.hall||[]).filter(r=>(region==='all'||r.region===region)&&(format==='all'||r.format===format)&&(tier==='all'||r.tier===tier)&&(!query||[r.mega,r.championName,r.championVersion,...r.team.map(s=>s.species)].join(' ').toLowerCase().includes(query))).slice().reverse();
}
export function hallSummary(progress){
 const rows=progress.hall||[];
 const totalClears=Object.values(progress.badges||{}).reduce((sum,records)=>sum+Object.values(records).reduce((n,r)=>n+(r.clears||0),0),0);
 return {recorded:rows.length,legacyUnrecorded:Math.max(0,totalClears-rows.length),singles:rows.filter(r=>r.format==='singles').length,doubles:rows.filter(r=>r.format==='doubles').length,master:rows.filter(r=>r.tier==='masterball').length,regions:new Set(rows.map(r=>r.region)).size};
}
export function loadProgress(raw){
 try{
  const p=JSON.parse(raw);
  if(p?.version!==1||!p.badges||typeof p.badges!=='object')return freshProgress();
  if(!Array.isArray(p.hall))p.hall=[];
  if(p.specializedHall!==undefined&&!Array.isArray(p.specializedHall))p.specializedHall=[];
  const r=p.run;
  if(r&&(!validLeague(r.league)||!getRegion(r.region)?.trainers.length||!['draft','refill','ready','battle','failed','complete'].includes(r.status)||!Array.isArray(r.picks)||!Array.isArray(r.choices)))p.run=null;
  // Older runs keep their original, pre-randomization route.
  if(p.run&&!Array.isArray(p.run.route))p.run.route=[...getRegion(p.run.region).trainers];
  // A legacy run with earlier battles has no proof of a flawless clear.
  if(p.run&&typeof p.run.faintTracking!=='boolean'){
   const r=p.run;r.faints=0;r.faintTracking=r.status==='draft'||r.status==='ready'&&r.stage===0&&!r.history?.length&&!r.reason;
  }
  // The one currently retained older completed run can be recovered exactly,
  // but older aggregate crest totals cannot reconstruct individual teams.
  if(p.run){p.run.id=p.run.id||runID();const entries=p.run.league?(p.specializedHall??=[]):p.hall;if(p.run.status==='complete'&&Array.isArray(p.run.team)&&p.run.team.length===6&&p.run.mega&&p.run.stage===routeFor(p.run).length&&!entries.some(h=>h.id===p.run.id))entries.push(hallEntry(p.run,p.run.completedAt||null));}
  if(p.run&&p.run.permanentFainting===true&&!validFaintedSlots(p.run.faintedSlots)){p.run.status='failed';p.run.reason='Invalid permanent-fainting record; start a new run.';p.run.faintedSlots=[];}
  if(p.run?.permanentFainting&&p.run.conditions!==undefined){if(!validCarriedStatuses(p.run.conditions,6)){p.run.status='failed';p.run.reason='Invalid persistent status record; start a new run.';delete p.run.conditions;}else p.run.conditions=carriedStatuses(p.run.conditions,6,p.run.faintedSlots||[]);}
  // No battle resumption is supported. Refreshing during a battle counts as forfeiting.
  if(p.run?.status==='battle'){p.run.status='failed';p.run.reason='Battle interrupted by reload or closing the page.';}
  p.defeatedTrainers=trainerVictoryKeys(p);
  return p;
 }catch{return freshProgress();}
}
export function beginRun(progress,region,difficulty,options,rng=Math.random,format='singles',catalog,permanentFainting=false,league=undefined,dex=undefined,collection=undefined){
 const r=getRegion(region);
 if(!r?.trainers.length)throw Error('This regional league is not available yet.');
 if(!['singles','doubles'].includes(format))throw Error('Choose Singles or Doubles.');
 if(!['easy','normal','hard'].includes(difficulty))throw Error('Choose a difficulty.');
 if(progress.run&&['draft','refill','ready','battle'].includes(progress.run.status))throw Error('Finish or abandon your active challenge first.');
 requireRegionalMegas(region,catalog);
 if(!validLeague(league))throw Error('Choose a valid league restriction.');
 if(league){if(!dex||!leagueAvailability(dex,catalog,league).available)throw Error('Not enough eligible Pokémon or released Megas for this league.');const allowed=leagueCatalog(dex,catalog,league);if(!options.every(k=>allowed.some(p=>!p.mega&&p.id===k)))throw Error('Invalid specialized draft options.');}
 if(collection){const owned=ownedChallengeCatalog(catalog,collection);if(!dex||!leagueAvailability(dex,owned,league).available)throw Error('Unlock at least six eligible Pokémon families and one compatible Mega before drafting.');const allowed=leagueCatalog(dex,owned,league);if(!options.every(k=>allowed.some(p=>!p.mega&&p.id===k)))throw Error('Draft choices must be unlocked Pokémon.');}
 if(options.length<1||options.length>3||new Set(options).size!==options.length)throw Error('Draft requires one to three distinct choices.');
 return {...progress,run:{id:runID(),startedAt:new Date().toISOString(),region,difficulty,format,...(league?{league:{...league}}:{}),permanentFainting:permanentFainting===true,faintedSlots:[],faints:0,faintTracking:true,route:createRoute(region,rng,format),status:'draft',picks:[],choices:[...options],stage:0,mega:null,team:null,history:[]}};
}
export function pickPokemon(progress,pick,nextOptions,catalog=undefined,collection=undefined){
 const r=progress.run;if(r?.status!=='draft'||r.picks.length>=6||!r.choices.includes(pick)||r.picks.includes(pick))throw Error('Choose one of the offered Pokémon.');
 if(collection){const allowed=new Set(ownedChallengeCatalog(catalog,collection).filter(p=>!p.mega).map(p=>p.id));if(![...r.picks,pick,...nextOptions].every(k=>allowed.has(k)))throw Error('Draft choices must be unlocked Pokémon.');}
 const picks=[...r.picks,pick];
 if(picks.length<6&&((nextOptions.length<1||nextOptions.length>3)||new Set(nextOptions).size!==nextOptions.length||nextOptions.some(n=>picks.includes(n))))throw Error('Invalid next draft options.');
 return {...progress,run:{...r,picks,choices:picks.length===6?[]:[...nextOptions]}};
}
export function lockTeam(progress,team,megaId,dex,catalog,collection=undefined){
 const r=progress.run;
 if(r?.status!=='draft'||r.picks.length!==6||team.length!==6||!megaId)throw Error('Complete the draft and select your Mega first.');
 if(collection){const owned=ownedChallengeCatalog(catalog,collection);const chosen=owned.find(p=>p.mega&&p.id===megaId);if(!chosen||team.some((set,i)=>!owned.some(p=>!p.mega&&p.id===r.picks[i]&&regularUnlockId(p.set.species)===regularUnlockId(set.species))))throw Error('The locked draft must use unlocked Pokémon and an unlocked Mega.');if(team.filter(set=>occupiesMegaSlot(dex,set)).length!==1||!team.some(set=>id(set.species)===id(chosen.set.species)&&occupiesMegaSlot(dex,set)))throw Error('Select your unlocked Mega.');}
 if(r.league){requireLeagueTeam(dex,catalog,r.league,team,megaId);const builds=leagueCatalog(dex,catalog,r.league);if(team.some((s,i)=>!builds.some(p=>!p.mega&&p.id===r.picks[i]&&regularUnlockId(p.set.species)===regularUnlockId(s.species))))throw Error('The locked team must match the draft.');}
 const {draftLoadout,...locked}=r;
 return {...progress,run:{...locked,team:clone(team),mega:megaId,status:'ready',...(r.permanentFainting?{conditions:Array(6).fill(null)}:{})}};
}
export function nextTrainer(run){return routeFor(run)[run?.stage]||null;}
export function enterBattle(progress,catalog,dex){
 const r=progress.run;if(r?.status!=='ready'||!nextTrainer(r)||!r.team)throw Error('No challenge battle is ready.');
 requireRegionalMegas(r.region,catalog);
 if(r.league)requireLeagueTeam(dex,catalog,r.league,challengeSurvivors(r).map(i=>r.team[i]),r.mega,{allowShort:r.permanentFainting===true});
 if(challengeSurvivors(r).length<minimumSurvivors(formatFor(r)))throw Error('Too few surviving Pokémon for this battle format.');
 return {...progress,run:{...r,status:'battle'}};
}
export function finishBattle(progress,outcome,casualties=[],conditions=undefined){
 const r=progress.run;if(r?.status!=='battle')return progress;
 const history=[...r.history,{trainer:nextTrainer(r),outcome}];
 if(outcome==='error')return {...progress,run:{...r,status:'ready',reason:'Technical battle error; retry the same opponent.'}};
 if(outcome!=='win')return {...progress,run:{...r,status:'failed',history,reason:outcome==='forfeit'?'Battle forfeited.':outcome==='draw'?'Battle ended in a draw.':'Battle lost.'}};
 const stage=r.stage+1,complete=stage===routeFor(r).length;
 const faintedSlots=r.permanentFainting?[...new Set([...(r.faintedSlots||[]),...casualties.filter(i=>Number.isInteger(i)&&i>=0&&i<r.team.length)])].sort((a,b)=>a-b):[];
 const refill=r.permanentFainting&&faintedSlots.length>0;
 const next={...progress,run:{...r,stage,status:complete?'complete':refill?'refill':'ready',history,reason:'',...(r.permanentFainting===undefined?{}:{faintedSlots}),...(r.permanentFainting?{conditions:carriedStatuses(conditions??r.conditions,r.team.length,faintedSlots)}:{})}};
 next.defeatedTrainers=trainerVictoryKeys(next);
 if(complete){
  const key=formatFor(r)==='doubles'?r.region+':doubles':r.region;
  const previous=progress.badges[r.mega]||{},old=previous[key];
  const record={difficulty:r.difficulty,permanentFainting:r.permanentFainting===true,flawless:r.faintTracking===true&&r.faints===0,clears:1,earnedAt:new Date().toISOString()};
  if(!r.league)next.badges={...progress.badges,[r.mega]:{...previous,[key]:mergeCrestRecords(old,record)}};
  next.run.id=next.run.id||runID();next.run.completedAt=record.earnedAt;next.run.permanentFainting=record.permanentFainting;next.run.faintedSlots=faintedSlots;
  if(r.league)next.specializedHall=[...specializedRecords(progress),hallEntry(next.run,record.earnedAt)];
  else next.hall=[...(progress.hall||[]),hallEntry(next.run,record.earnedAt)];
 }
 return next;
}

const draftFamily=p=>p.family||id(p.base);
const setBase=(catalog,set)=>catalog.find(p=>!p.mega&&regularUnlockId(p.set.species)===regularUnlockId(set.species));
const setFamily=(catalog,set)=>{const p=setBase(catalog,set);return p?draftFamily(p):regularUnlockId(set.species);};

// The six physical slots remain stable, so living sets and carried conditions do
// not shift when replacements are drafted. Fainted slots are excluded from battles.
function refillContext(dex,run,owned,full){
 const banned=new Set(Array.isArray(run.bannedFamilies)?run.bannedFamilies:[]);
 for(const i of run.faintedSlots||[])if(run.team[i])banned.add(setFamily(full,run.team[i]));
 const survivors=challengeSurvivors(run),livingFamilies=new Set(survivors.map(i=>setFamily(full,run.team[i])));
 const activeMega=survivors.some(i=>occupiesMegaSlot(dex,run.team[i]));
 const regulars=c=>c.filter(p=>!p.mega&&!occupiesMegaSlot(dex,p.set)&&!banned.has(draftFamily(p))&&!livingFamilies.has(draftFamily(p)));
 const ownedRegular=regulars(owned);
 // Unowned regulars are run-only emergency rentals, never collection unlocks.
 // The Mega itself must always be owned and compatible with the league.
 const regularPool=ownedRegular.length?ownedRegular:regulars(full);
 const megaPool=owned.filter(p=>p.mega&&!banned.has(setFamily(full,p.set))&&(
  !livingFamilies.has(setFamily(full,p.set))&&ownedRegular.some(q=>regularUnlockId(q.set.species)===regularUnlockId(p.set.species))||
  survivors.some(i=>regularUnlockId(run.team[i].species)===regularUnlockId(p.set.species))
 ));
 return {banned:[...banned],survivors,activeMega,pool:activeMega?regularPool:megaPool};
}
function refillOffers(pool,full,rng){
 let remaining=[...pool],choices=[];
 while(remaining.length&&choices.length<3){
  const p=remaining[Math.min(remaining.length-1,Math.max(0,Math.floor(rng()*remaining.length)))];
  choices.push(p.id);const family=setFamily(full,p.set);
  remaining=remaining.filter(q=>setFamily(full,q.set)!==family);
 }
 return choices;
}
// Integrate previous-version saved runs (ready with fainted slots) as well as
// new refills. Persist valid offers unchanged on reload.
export function prepareRefill(progress,dex,owned,full=owned,rng=Math.random){
 const r=progress.run;if(!r?.permanentFainting||!['ready','refill'].includes(r.status)||!r.faintedSlots?.length)return progress;
 const {banned,activeMega,pool}=refillContext(dex,r,owned,full);
 const base={...r,bannedFamilies:banned};
 if(!pool.length){
  const {refillChoices,...rest}=base;
  return {...progress,run:{...rest,status:activeMega?'ready':'failed',reason:activeMega?'No eligible replacement Pokémon remain. Continue with your surviving Mega.':'No eligible unlocked Mega remains. Your Nuzlocke is over.'}};
 }
 const offers=Array.isArray(r.refillChoices)?r.refillChoices:[],byId=new Map(pool.map(p=>[p.id,p]));
 const valid=offers.length>0&&offers.length<=3&&offers.every(k=>byId.has(k))&&new Set(offers.map(k=>setFamily(full,byId.get(k).set))).size===offers.length;
 return {...progress,run:{...base,status:'refill',reason:'',refillChoices:valid?offers:refillOffers(pool,full,rng)}};
}
export function refillNeedsMega(dex,run){return !challengeSurvivors(run).some(i=>occupiesMegaSlot(dex,run.team[i]));}
export function pickReplacement(progress,key,dex,owned,full=owned,personal=full,rng=Math.random){
 const r=progress.run;if(r?.status!=='refill'||!r.refillChoices?.includes(key))throw Error('Choose one of the offered replacements.');
 const context=refillContext(dex,r,owned,full),p=context.pool.find(p=>p.id===key);
 if(!p)throw Error('This replacement is no longer eligible.');
 // A surviving compatible Pokémon may take over the Mega slot, otherwise
 // the new Mega fills a vacant slot. Existing living sets are never rerolled.
 const promotion=p.mega?context.survivors.find(i=>regularUnlockId(r.team[i].species)===regularUnlockId(p.set.species)):undefined;
 const slot=promotion??r.faintedSlots[0];
 const replacement=personal.find(q=>q.id===p.id&&regularUnlockId(q.set.species)===regularUnlockId(p.set.species)&&occupiesMegaSlot(dex,q.set)===p.mega)||p;
 const team=clone(r.team),picks=[...r.picks],conditions=carriedStatuses(r.conditions,6,r.faintedSlots);
 team[slot]=clone(replacement.set);
 picks[slot]=setBase(full,p.set)?.id||regularUnlockId(p.set.species);
 // Promotion does not cure an existing survivor's carried status.
 if(promotion===undefined)conditions[slot]=null;
 const faintedSlots=r.faintedSlots.filter(i=>i!==slot),{refillChoices,...rest}=r;
 const next={...progress,run:{...rest,team,picks,conditions,faintedSlots,bannedFamilies:context.banned,mega:p.mega?p.id:r.mega,status:faintedSlots.length?'refill':'ready',reason:''}};
 return prepareRefill(next,dex,owned,full,rng);
}

export function abandonRun(progress){
 const r=progress.run;if(!r||!['draft','refill','ready','battle'].includes(r.status))return progress;
 return {...progress,run:{...r,status:'failed',reason:'Challenge abandoned.'}};
}
export function badgesFor(progress,megaId){return Object.entries(progress.badges[megaId]||{}).map(([key,record])=>{const [id,mode]=key.split(':');const region=getRegion(id),format=mode==='doubles'?'doubles':'singles';return {...record,region,format,tier:ballTier(record),ball:ballNames[ballTier(record)],games:crestGames[id],badge:region?crestName(region,format):null};}).filter(x=>x.region);}
