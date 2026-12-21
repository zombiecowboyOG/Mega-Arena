// Eight-entrant, seeded PWT brackets. One locked team per tournament.
// Only the player's matches are simulator battles; other matches are seeded.
import {id,occupiesMegaSlot} from './roster.js';
import {trainers,makeTrainerTeam,trainerAceMega} from './trainers.js';
import {frontierBrains,facilities,frontierFormatsFor} from './frontier.js';
import {royaleTrainers,royaleRival} from './royale.js';
import {trainerVictoryKeys,regions} from './nuzlocke.js';
import {pwtNewTrainers} from './pwt-trainers.js';
import {validLegendary} from './legendary-battles.js';
import {validMulti,multiRewards} from './multi-battle.js';
import {validRoyal,royalRewards} from './battle-royal.js';
import {infinitePool,infiniteDefeated,sharedInfiniteKey} from './infinite-royale.js';
export {pwtNewTrainers};
export const PWT_KEY='mega.pwt.v1';
export const pwtFormats=['singles','doubles'];
export const pwtDivisions=[{id:'masters',label:'World Masters'}];
const frontier=frontierBrains.map(t=>({...t,key:t.key+'-'+t.rank,portraitKey:t.key,party:t.facility==='hall'?['Corviknight','Magnezone','Bronzong',t.ace]:[...t.party.slice(0,-1),t.doublesExtra,t.ace]}));
const royale=[...royaleTrainers,royaleRival];
const all=[...trainers,...frontier,...royale];
const byKey=new Map(all.map(t=>[t.key,t]));
const owner=t=>t.name.startsWith('Trace (')?'Trace':t.name==='Tate & Liza'?'Tate':['Urbain','Taunie'].includes(t.name)?'Royale rival':t.name;
const lookup=k=>byKey.get(k)||infinitePool().find(t=>t.key===sharedInfiniteKey(k))||(k==='infinite-meowsticfmega'?byKey.get('kalos-olympia'):undefined);
export function pwtPool(division){return division==='masters'?[...all,...infinitePool()]:[];}
// All new trainers must be defeated in their originating mode. Preserve access
// for former PWT exclusives the player actually beat before this migration.
export function pwtEligiblePool(challengeProgress,frontierProgress,royaleProgress,pwtProgress){
 const beaten=new Set(trainerVictoryKeys(challengeProgress));
 const cleared=frontier.filter(t=>pwtFormats.some(f=>!!frontierProgress?.records?.[t.facility+':'+f]?.[t.rank]));
 const ranked=royaleTrainers.filter((t,i)=>i===25?royaleProgress?.singles?.cleared>i:pwtFormats.some(f=>(royaleProgress?.[f]?.cleared||0)>i));
 if(royaleProgress?.doubles?.cleared===26)ranked.push(royaleRival);
 const defeated=infiniteDefeated(royaleProgress);
 const legacyWins=new Set(pwtNewTrainers.filter(t=>pwtFormats.some(f=>(pwtProgress?.battles?.[f+':'+t.key]?.win||0)>0)).map(t=>t.key));
 return [...trainers.filter(t=>beaten.has(t.key)||t.key==='kalos-olympia'&&defeated.has('infinite-meowsticmega')),...cleared,...ranked,...infinitePool().filter(t=>defeated.has(t.key)||legacyWins.has(t.key))];
}
export const freshPwt=()=>({version:1,run:null,records:{},battles:{}});
const clone=x=>JSON.parse(JSON.stringify(x)),count=x=>Number.isSafeInteger(x)&&x>=0,validFormat=f=>pwtFormats.includes(f),validDivision=d=>pwtDivisions.some(x=>x.id===d);
export const pwtSize=format=>format==='doubles'?4:3;
export const pwtRecordKey=(division,format)=>division+':'+format;
export function unlockedTrainerCount(challengeProgress,frontierProgress,royaleProgress,pwtProgress){return new Set(pwtEligiblePool(challengeProgress,frontierProgress,royaleProgress,pwtProgress).map(owner)).size;}
export function pwtUnlocked(p,d,f,frontierProgress,royaleProgress,challengeProgress){
 return validDivision(d)&&validFormat(f)&&new Set(pwtEligiblePool(challengeProgress,frontierProgress,royaleProgress,p).map(owner)).size>=7;
}
const validTeam=(t,f)=>Array.isArray(t)&&t.length===pwtSize(f)&&t.every(s=>s&&typeof s.species==='string'&&Array.isArray(s.moves)&&s.moves.length>=1&&s.moves.length<=4)&&new Set(t.map(s=>id(s.species))).size===t.length;
export function validPwt(p){
 if(!p||p.version!==1||!p.records||Array.isArray(p.records)||typeof p.records!=='object')return false;
 for(const [k,v] of Object.entries(p.records)){const [d,f,...rest]=k.split(':');if(rest.length||!validDivision(d)||!validFormat(f)||!v||!count(v.wins)||v.wins<1||(v.endgameWins!==undefined&&(!count(v.endgameWins)||v.endgameWins>=v.wins))||!Array.isArray(v.team)||v.team.length!==pwtSize(f)||!v.team.every(x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x))||typeof v.mega!=='string'||!v.mega||typeof v.date!=='string'||!Number.isFinite(Date.parse(v.date)))return false;}
 if(p.battles!==undefined&&(!p.battles||Array.isArray(p.battles)||Object.entries(p.battles).some(([k,v])=>{const [f,trainer,...rest]=k.split(':');return rest.length||!validFormat(f)||!lookup(trainer)||!v||!['win','loss','draw','forfeit'].every(x=>count(v[x]));})))return false;
 if(p.multi!==undefined&&!validMulti(p.multi)||p.battleRoyal!==undefined&&!validRoyal(p.battleRoyal)||p.legendary!==undefined&&!validLegendary(p.legendary))return false;
 if(p.run===null)return true;
 const r=p.run;
 return !!r&&typeof r.id==='string'&&r.id.length>0&&validDivision(r.division)&&validFormat(r.format)&&validTeam(r.team,r.format)&&typeof r.mega==='string'&&!!r.mega&&Array.isArray(r.entrants)&&r.entrants.length===7&&r.entrants.every(k=>!!lookup(k)&&pwtPool(r.division).some(t=>t.key===lookup(k).key))&&new Set(r.entrants.map(k=>owner(lookup(k)))).size===7&&count(r.seed)&&r.seed<=0xffffffff&&count(r.round)&&r.round<=3&&['ready','battle','failed','complete'].includes(r.status)&&(r.status==='complete'?r.round===3:r.round<3);
}
export function loadPwt(raw,canResume=()=>false){try{const p=JSON.parse(raw);if(validPwt(p)){if(p.run?.status==='battle'&&!canResume(p.run))p.run={...p.run,status:'failed'};return p;}}catch{}return freshPwt();}
// The endgame collection loop requires both formats of every major mode.
export function pwtEndgameStatus(challenge,frontier,royale,pwt){
 const regional=new Set((challenge?.hall||[]).map(h=>h.region+':'+(h.format==='doubles'?'doubles':'singles')));
 for(const records of Object.values(challenge?.badges||{}))for(const [key,r] of Object.entries(records||{}))if(r?.clears>0){const [region,format='singles']=key.split(':');regional.add(region+':'+format);}
 const regionalKeys=regions.flatMap(r=>pwtFormats.map(f=>r.id+':'+f));
 const symbols=facilities.flatMap(f=>frontierFormatsFor(f.id).flatMap(format=>['silver','gold'].map(rank=>!!frontier?.records?.[f.id+':'+format]?.[rank])));
 const checks=[
  {name:'Nuzlocke',done:regionalKeys.filter(k=>regional.has(k)).length,total:regionalKeys.length},
  {name:'Battle Frontier',done:symbols.filter(Boolean).length,total:symbols.length},
  {name:'Z-A Royale',done:pwtFormats.filter(f=>royale?.[f]?.cleared===26).length,total:2},
  {name:'World Masters',done:pwtFormats.filter(f=>pwt?.records?.['masters:'+f]?.wins>0).length,total:2}
 ];
 return {unlocked:checks.every(c=>c.done===c.total),checks};
}
export const pwtActive=p=>['ready','battle'].includes(p?.run?.status);
function rngFor(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function shuffle(xs,rng){const out=[...xs];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function beginPwt(p,dex,catalog,{division,format,team,frontierProgress,royale,challengeProgress,rng=Math.random}){
 if(pwtActive(p))throw Error('Finish or abandon your current tournament first.');
 if(!pwtUnlocked(p,division,format,frontierProgress,royale,challengeProgress))throw Error('Defeat at least seven distinct trainers to unlock World Masters.');
 if(!validTeam(team,format)||team.filter(s=>occupiesMegaSlot(dex,s)).length!==1)throw Error('Use exactly '+pwtSize(format)+' distinct Pokémon and one Mega or Primal.');
 const mega=catalog.find(b=>b.mega&&team.some(s=>id(s.species)===id(b.set.species)&&id(s.item||'')===id(b.set.item||'')&&occupiesMegaSlot(dex,s)));
 if(!mega)throw Error('Assigned Mega is unavailable.');
 const seed=Math.floor(rng()*4294967296)>>>0,random=rngFor(seed),unique=new Map();
 for(const t of pwtEligiblePool(challengeProgress,frontierProgress,royale,p)){const k=owner(t);if(!unique.has(k))unique.set(k,[]);unique.get(k).push(t.key);}
 const entrants=shuffle([...unique.values()],random).slice(0,7).map(xs=>xs[Math.floor(random()*xs.length)]);
 if(entrants.length<7)throw Error('This division requires seven distinct opponents.');
 return {...p,run:{id:globalThis.crypto?.randomUUID?.()||'pwt-'+Date.now()+'-'+seed,division,format,team:clone(team).map(s=>({...s,level:100})),mega:mega.id,entrants,seed,round:0,status:'ready'}};
}
export function pwtBracket(r){
 if(!r)return null;
 const random=rngFor(r.seed^0x9e3779b9);let entrants=['player',...r.entrants],rounds=[],opponent=null;
 for(let round=0;round<3;round++){
  const matches=[],next=[];
  if(round>r.round){rounds.push([]);continue;}
  for(let i=0;i<entrants.length;i+=2){
   const a=entrants[i],b=entrants[i+1],player=a==='player'||b==='player';
   let winner=null;
   if(round<r.round)winner=player?'player':random()<.5?a:b;
   else if(player){opponent=a==='player'?b:a;if(r.status==='failed')winner=opponent;}
   matches.push({a,b,winner});next.push(winner);
  }
  rounds.push(matches);entrants=next;
 }
 return {rounds,opponent,champion:r.status==='complete'?'player':null};
}
export const pwtName=k=>k==='player'?'Player':lookup(k)?.name||'TBD';
export function pwtEncounter(p){
 const r=p.run;if(!r||r.status!=='ready')throw Error('No PWT battle is ready.');
 const t=lookup(pwtBracket(r).opponent);
 const party=[...t.party.filter(s=>id(s)!==id(t.ace)).slice(0,pwtSize(r.format)-1),t.ace];
 return {pwt:true,id:r.id,round:r.round,format:r.format,division:r.division,team:r.team,trainer:{...t,key:t.portraitKey||t.key,party},size:party.length,difficulty:r.round===0?'normal':'hard'};
}
export function pwtOpponentTeam(Dex,dex,catalog,e){return makeTrainerTeam(Dex,dex,catalog,e.trainer);}
export function enterPwt(p,e){
 if(p.run?.status!=='ready'||p.run.id!==e.id||p.run.round!==e.round)throw Error('PWT encounter changed.');
 return {...p,run:{...p.run,status:'battle'}};
}
export function finishPwt(p,e,outcome,date=new Date().toISOString(),progression={}){
 const r=p.run;if(!r||r.status!=='battle'||r.id!==e.id||r.round!==e.round)return p;
 if(outcome==='error')return {...p,run:{...r,status:'ready'}};
 if(!['win','loss','draw','forfeit'].includes(outcome))return p;
 const keyBattle=r.format+':'+pwtBracket(r).opponent,previous=p.battles?.[keyBattle]||{win:0,loss:0,draw:0,forfeit:0};
 p={...p,battles:{...p.battles,[keyBattle]:{...previous,[outcome]:previous[outcome]+1}}};
 if(outcome!=='win')return {...p,run:{...r,status:'failed'}};
 const round=r.round+1;
 if(round<3)return {...p,run:{...r,round,status:'ready'}};
 const key=pwtRecordKey(r.division,r.format),old=p.records[key];
 return {...p,run:{...r,round,status:'complete'},records:{...p.records,[key]:old?{...old,wins:old.wins+1,endgameWins:old.endgameWins||0}:{wins:1,date,team:r.team.map(s=>id(s.species)),mega:r.mega}}};
}
export function abandonPwt(p){if(p.run?.status!=='ready')throw Error('No idle tournament.');return {...p,run:{...p.run,status:'failed'}};}
export function pwtRewardSources(p){
 if(!validPwt(p))return [];
 return [...Object.entries(p.records).map(([k,r])=>({key:'pwt:'+k,label:'PWT · '+pwtDivisions.find(d=>d.id===k.split(':')[0]).label+' · '+k.split(':')[1],team:r.team,mega:r.mega,pokemon:3,megas:1})),...multiRewards(p.multi),...royalRewards(p.battleRoyal)];
}
export function pwtAceAudit(catalog){
 const rows=[...trainers,...frontierBrains,...royaleTrainers,...pwtNewTrainers],reserved=new Set(rows.filter(t=>t.preferredMega!=='none').map(t=>t.preferredMega||id(t.ace)+'mega'));
 const released=new Set(rows.map(t=>trainerAceMega(t,catalog)).filter(k=>k!=='none').map(k=>k.split(':').at(-1)));
 return {reserved:reserved.size,released:released.size,totalReleased:catalog.filter(p=>p.mega).length};
}
