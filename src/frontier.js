// Short, independently saved Battle Frontier streaks. Symbols and reward
// snapshots are bounded by facility/format/rank; no raw histories are kept.
import {id,occupiesMegaSlot} from './roster.js';
import {randomTeam} from './builds.js';
import {makeTrainerTeam,trainerAceMega} from './trainers.js';
import {requireValidTeam} from './validation.js';
export const FRONTIER_KEY='mega.frontier.v1';
export const facilities=Object.freeze([
 {id:'tower',name:'Battle Tower',description:'Bring an owned team and keep it for the entire streak.'},
 {id:'factory',name:'Battle Factory',description:'Choose one of three rental teams. After each win before Gold, optionally exchange one Pokémon with the defeated opponent.'}
]);
export const frontierFormats=['singles','doubles'];
export const frontierSize=f=>f==='doubles'?4:3;
export const SILVER_WINS=7,GOLD_WINS=14;
// Arena adaptations: each Brain has a unique, released Mega ace, distinct
// from all regional trainer ace species, including alternate Champion parties.
export const frontierBrains=Object.freeze([
 {key:'frontier-anabel',name:'Anabel',role:'Salon Maiden',facility:'tower',rank:'silver',battle:SILVER_WINS,ace:'Snorlax',preferredMega:'snorlaxmega',party:['Alakazam','Entei','Snorlax'],doublesExtra:'Amoonguss'},
 {key:'frontier-palmer',name:'Palmer',role:'Tower Tycoon',facility:'tower',rank:'gold',battle:GOLD_WINS,ace:'Tyranitar',preferredMega:'tyranitarmega',party:['Cresselia','Excadrill','Tyranitar'],doublesExtra:'Rotom-Wash'},
 {key:'frontier-noland',name:'Noland',role:'Factory Head',facility:'factory',rank:'silver',battle:SILVER_WINS,ace:'Articuno',preferredMega:'articunomega',party:['Infernape','Swampert','Articuno'],doublesExtra:'Hitmontop'},
 {key:'frontier-thorton',name:'Thorton',role:'Factory Head',facility:'factory',rank:'gold',battle:GOLD_WINS,ace:'Aggron',preferredMega:'aggronmega',party:['Rotom-Wash','Hydreigon','Aggron'],doublesExtra:'Togekiss'}
]);
export function frontierBrain(run){
 const brain=frontierBrains.find(b=>b.facility===run?.facility&&b.battle===run.wins+1);
 if(!brain)return null;
 const party=run.format==='doubles'?[...brain.party.slice(0,-1),brain.doublesExtra,brain.ace]:[...brain.party];
 return {...brain,party};
}
export function frontierOpponentTeam(Dex,dex,catalog,run,rng=Math.random){
 const brain=frontierBrain(run);
 if(!brain)return randomTeam(catalog,frontierSize(run.format),rng,null,{rarityWeighted:true});
 if(trainerAceMega(brain,catalog)==='none')throw Error(brain.name+"'s assigned Mega is unavailable.");
 return normalizeTeam(dex,makeTrainerTeam(Dex,dex,catalog,brain),run.format);
}
export const frontierFacility=k=>facilities.find(f=>f.id===k);
export const frontierRecordKey=(facility,format)=>facility+':'+format;
const clone=x=>JSON.parse(JSON.stringify(x));
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const str=x=>typeof x==='string'&&x.length>0&&x.length<=150;
const safeId=x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x);
const validSet=s=>obj(s)&&str(s.species)&&Array.isArray(s.moves)&&s.moves.length>=1&&s.moves.length<=4&&s.moves.every(str);
const validTeam=(team,format)=>Array.isArray(team)&&team.length===frontierSize(format)&&team.every(validSet)&&new Set(team.map(s=>id(s.species))).size===team.length;
export const freshFrontier=()=>({version:1,run:null,records:{}});
const recordKeys=facilities.flatMap(f=>frontierFormats.map(format=>frontierRecordKey(f.id,format)));
export const frontierActive=p=>['choose','ready','exchange','battle'].includes(p?.run?.status);
export function validFrontier(p,{allowBattle=false}={}){
 if(!obj(p)||p.version!==1||!obj(p.records)||!Object.entries(p.records).every(([k,r])=>{
  if(!recordKeys.includes(k)||!obj(r)||!int(r.best,0,GOLD_WINS))return false;
  const format=k.split(':')[1];
  for(const [rank,threshold] of [['silver',SILVER_WINS],['gold',GOLD_WINS]]){
   const entry=r[rank];if(entry==null){if(r.best>=threshold)return false;continue;}
   if(r.best<threshold||!obj(entry)||!str(entry.date)||!Number.isFinite(Date.parse(entry.date))||!Array.isArray(entry.team)||entry.team.length!==frontierSize(format)||!entry.team.every(safeId)||new Set(entry.team).size!==entry.team.length||!(entry.mega===null||safeId(entry.mega)))return false;
  }
  return true;
 }))return false;
 if(p.run===null)return true;
 const r=p.run;if(!obj(r)||!str(r.id)||!frontierFacility(r.facility)||!frontierFormats.includes(r.format)||!int(r.wins,0,GOLD_WINS)||!['choose','ready','exchange','failed','complete',...(allowBattle?['battle']:[])].includes(r.status)||!Array.isArray(r.offers)||!(r.mega===null||safeId(r.mega)))return false;
 if(r.status==='exchange'){
  if(r.facility!=='factory'||!int(r.wins,1,GOLD_WINS-1)||!validTeam(r.exchange?.opponent,r.format))return false;
 }else if(r.exchange!==undefined)return false;
 if(r.status==='choose')return r.facility==='factory'&&r.wins===0&&r.team===null&&r.mega===null&&r.offers.length===3&&r.offers.every(t=>validTeam(t,r.format));
 if(r.offers.length!==0)return false;
 if(r.team===null)return r.status==='failed'&&r.wins===0&&r.mega===null;
 return validTeam(r.team,r.format)&&(r.status==='complete'?r.wins===GOLD_WINS:r.wins<GOLD_WINS);
}
export function loadFrontier(raw){
 try{const p=JSON.parse(raw);if(validFrontier(p,{allowBattle:true})){
  if(p.run?.status==='battle')p.run={...p.run,status:'failed',reason:'Battle interrupted; streak ended.'};
  return p;
 }}catch{}return freshFrontier();
}
function normalizeTeam(dex,team,format){
 if(!validTeam(team,format))throw Error('Choose exactly '+frontierSize(format)+' distinct Pokémon.');
 if(team.filter(s=>occupiesMegaSlot(dex,s)).length!==1)throw Error('Frontier teams require exactly one Mega or Primal slot.');
 return clone(team).map(s=>({...s,level:100}));
}
const runID=()=>globalThis.crypto?.randomUUID?.()||'frontier-'+Date.now()+'-'+Math.random().toString(36).slice(2);
export function beginFrontier(p,dex,catalog,{facility,format,team=null,rng=Math.random}){
 if(frontierActive(p))throw Error('Finish or abandon the current Frontier streak first.');
 if(!frontierFacility(facility)||!frontierFormats.includes(format))throw Error('Choose a valid Frontier facility and format.');
 const base={id:runID(),facility,format,wins:0,mega:null,reason:'',offers:[],team:null};
 if(facility==='tower'){
  const locked=normalizeTeam(dex,team,format);
  return {...p,run:{...base,status:'ready',team:locked,mega:megaID(dex,catalog,locked)}};
 }
 const offers=Array.from({length:3},()=>normalizeTeam(dex,randomTeam(catalog,frontierSize(format),rng,null,{rarityWeighted:true}),format));
 return {...p,run:{...base,status:'choose',offers}};
}
function megaID(dex,catalog,team){
 const set=team.find(s=>occupiesMegaSlot(dex,s));
 const p=catalog.find(p=>p.mega&&id(p.set.species)===id(set?.species)&&id(p.set.item)===id(set?.item)&&(p.id!=='rayquazamega'||set.moves.some(m=>id(m)==='dragonascent')));
 if(!p)throw Error('Frontier Mega form not available.');
 return p.id;
}
export function chooseRental(p,dex,catalog,index){
 const r=p.run;if(r?.status!=='choose'||!int(index,0,2))throw Error('Choose an offered rental team.');
 const team=normalizeTeam(dex,r.offers[index],r.format);
 return {...p,run:{...r,status:'ready',team,mega:megaID(dex,catalog,team),offers:[]}};
}
// Only the exact opponent defeated in the last battle is eligible. Copy the
// original set, including its item, nature and moves, never battle mutations.
function exchangedTeam(Dex,dex,catalog,r,outgoing,incoming){
 if(r?.status!=='exchange'||!int(outgoing,0,r.team.length-1)||!int(incoming,0,r.exchange.opponent.length-1))throw Error('Choose an available rental exchange.');
 const team=normalizeTeam(dex,r.team.map((s,i)=>i===outgoing?r.exchange.opponent[incoming]:s),r.format);
 requireValidTeam(Dex,dex,team);
 return {team,mega:megaID(dex,catalog,team)};
}
export function frontierExchangeChoices(Dex,dex,catalog,run){
 if(run?.status!=='exchange')return [];
 const options=[];
 for(let outgoing=0;outgoing<run.team.length;outgoing++)for(let incoming=0;incoming<run.exchange.opponent.length;incoming++){
  try{exchangedTeam(Dex,dex,catalog,run,outgoing,incoming);options.push({outgoing,incoming});}catch{}
 }
 return options;
}
export function resolveFrontierExchange(p,Dex,dex,catalog,choice=null){
 const r=p.run;if(r?.status!=='exchange')throw Error('No rental exchange is pending.');
 const {exchange,...rest}=r;
 const replacement=choice===null?{}:exchangedTeam(Dex,dex,catalog,r,choice.outgoing,choice.incoming);
 return {...p,run:{...rest,...replacement,status:'ready',reason:''}};
}
export function enterFrontier(p){
 if(p.run?.status!=='ready')throw Error('No Frontier battle is ready.');
 return {...p,run:{...p.run,status:'battle'}};
}
export const frontierDifficulty=r=>r.wins>=SILVER_WINS-1?'hard':'normal';
export function finishFrontier(p,outcome,date=new Date().toISOString(),opponent=null){
 const r=p.run;if(r?.status!=='battle')return p;
 if(outcome==='error')return {...p,run:{...r,status:'ready',reason:'Technical error; retry this battle.'}};
 if(outcome!=='win')return {...p,run:{...r,status:'failed',reason:outcome==='forfeit'?'Streak forfeited.':outcome==='draw'?'Draw ended the streak.':'Streak ended in defeat.'}};
 const wins=r.wins+1,key=frontierRecordKey(r.facility,r.format),record={best:0,...p.records[key]},next={...record,best:Math.max(record.best,wins)};
 const snapshot=()=>({date,team:r.team.map(s=>id(s.species)),mega:r.mega});
 if(wins===SILVER_WINS&&!next.silver)next.silver=snapshot();
 if(wins===GOLD_WINS&&!next.gold)next.gold=snapshot();
 // Snapshot the team that actually earned the Symbol before any exchange.
 const exchange=r.facility==='factory'&&wins<GOLD_WINS&&validTeam(opponent,r.format)?{opponent:clone(opponent)}:null;
 return {...p,records:{...p.records,[key]:next},run:{...r,wins,status:wins===GOLD_WINS?'complete':exchange?'exchange':'ready',reason:'',...(exchange?{exchange}:{})}};
}
export function abandonFrontier(p){
 if(!frontierActive(p)||p.run.status==='battle')throw Error('No idle Frontier streak to abandon.');
 const {exchange,...run}=p.run;
 return {...p,run:{...run,status:'failed',offers:[],reason:'Streak abandoned.'}};
}
export function frontierRewardSources(p){
 const out=[];
 for(const f of facilities)for(const format of frontierFormats){
  const key=frontierRecordKey(f.id,format),record=p?.records?.[key];
  for(const rank of ['silver','gold']){
   const entry=record?.[rank];if(!entry)continue;
   out.push({key:'frontier:'+key+':'+rank,label:f.name+' · '+format+' · '+(rank==='silver'?'Silver':'Gold')+' Symbol',team:[...entry.team],mega:entry.mega,pokemon:rank==='silver'?3:7,megas:rank==='silver'?1:3});
  }
 }
 return out;
}
export const frontierSymbolCount=p=>frontierRewardSources(p).length;
