// Native four-side Multi Battle: p1 + p3 versus p2 + p4.
import {BattleStreams,Teams} from '@pkmn/sim';
import {id,occupiesMegaSlot} from './roster.js';
import {makeTrainerTeam} from './trainers.js';
import {requireValidTeam} from './validation.js';
import {alivePokemon,leadChoice,megaSuffix,moveChoice} from './doubles.js';
import {scoreMove} from './arena-ai.js';
import {parseCondition,speciesOf} from './protocol.js';
import {createRoyalScoring,royalResult} from './battle-royal.js';
const keys=['p1','p2','p3','p4'];
export const multiIdentity=t=>id(t.name.startsWith('Trace (')?'Trace':t.name==='Tate & Liza'?'Tate':['Urbain','Taunie'].includes(t.name)?'Royale rival':t.name);
export function multiPartners(pool){return [...new Map(pool.map(t=>[multiIdentity(t),t])).values()].sort((a,b)=>a.name.localeCompare(b.name));}
export function multiOpponents(pool,partner,rng=Math.random){
 const options=multiPartners(pool).filter(t=>multiIdentity(t)!==multiIdentity(partner)),out=[];
 while(options.length&&out.length<2)out.push(options.splice(Math.min(options.length-1,Math.floor(rng()*options.length)),1)[0]);
 if(out.length!==2)throw Error('At least three distinct eligible trainers are required.');
 return out;
}
export function multiTrainerTeam(Dex,dex,catalog,t){
 const party=[...new Set(t.party.filter(s=>id(s)!==id(t.ace)))].slice(0,2).concat(t.ace);
 const team=makeTrainerTeam(Dex,dex,catalog,{...t,party});
 if(team.length!==3)throw Error(t.name+' needs three distinct Pokémon.');
 return requireValidTeam(Dex,dex,team).map(s=>({...s,level:100}));
}
export function requireMultiPlayer(Dex,dex,team){
 requireValidTeam(Dex,dex,team);
 if(team.length!==3||team.filter(s=>occupiesMegaSlot(dex,s)).length!==1)throw Error('Choose exactly three Pokémon with one Mega or Primal.');
 return team.map(s=>({...s,level:100}));
}
const counts=['win','loss','draw','forfeit'],count=x=>Number.isSafeInteger(x)&&x>=0;
export const freshMulti=()=>({version:1,records:{}});
export function validMulti(p){return !!p&&p.version===1&&p.records&&!Array.isArray(p.records)&&typeof p.records==='object'&&Object.entries(p.records).every(([k,r])=>/^[a-z0-9]+$/.test(k)&&r&&typeof r.name==='string'&&counts.every(x=>count(r[x]))&&(r.win===0?r.first===undefined:r.first&&Array.isArray(r.first.team)&&r.first.team.length===3&&r.first.team.every(x=>/^[a-z0-9]+$/.test(x))&&/^[a-z0-9]+$/.test(r.first.mega)));}
export function finishMulti(p,partner,outcome,team,mega){
 if(!counts.includes(outcome))return p;
 const key=multiIdentity(partner),old=p.records[key]||{name:partner.name,win:0,loss:0,draw:0,forfeit:0};
 const next={...old,[outcome]:old[outcome]+1};
 if(outcome==='win'&&!old.win)next.first={team:team.map(s=>id(s.species)),mega};
 return {...p,records:{...p.records,[key]:next}};
}
export const multiMilestones=Object.freeze([5,10,25,50,100]);
export function legacyMultiRewards(p){return validMulti(p)?Object.entries(p.records).filter(([,r])=>r.win>0).map(([k,r])=>({key:'pwt:multi:'+k,label:'Earlier Multi Battle · '+r.name,team:r.first.team,mega:r.first.mega,pokemon:1,megas:1})):[];}
export function multiRewards(p){const n=validMulti(p)?Object.values(p.records).filter(r=>r.win>0).length:0;return multiMilestones.filter(t=>n>=t).map(t=>({key:'pwt:multi-milestone:'+t,label:'Multi Battles · '+t+' distinct winning partners',team:[],mega:null,pokemon:2,megas:1}));}
const targeted=new Set(['normal','any','adjacentFoe','adjacentAlly','adjacentAllyOrSelf']);
export function multiTargets(battle,side,target){
 if(!targeted.has(target))return null;
 const own=battle.sides.find(s=>s.id===side)?.active[0];if(!own)return [];
 const candidates=battle.sides.flatMap(s=>s.active.filter(Boolean)).filter(p=>!p.fainted&&p.hp>0).map(p=>({p,loc:own.getLocOf(p),ally:battle.gameType==='freeforall'?p.side.id===side:own.isAlly(p),self:p===own}));
 return candidates.filter(x=>target==='adjacentFoe'?!x.ally:target==='adjacentAlly'?x.ally&&!x.self:target==='adjacentAllyOrSelf'?x.ally:!x.self).map(({p,loc,ally,self})=>({loc,ally,self,side:p.side.id,name:(p.illusion||p).species.name,hp:Math.ceil(100*p.hp/p.maxhp)}));
}
export function multiChoices(battle,side,request,{mega=false}={}){
 if(!request||request.wait)return [];
 const party=request.side?.pokemon||[];
 if(request.teamPreview)return party.map((p,i)=>({command:leadChoice([i+1],party.length),label:'Lead: '+speciesOf(p.details)})).filter((_,i)=>alivePokemon(party[i]));
 const switches=party.flatMap((p,i)=>!p.active&&alivePokemon(p)?[{command:'switch '+(i+1),label:'Switch: '+speciesOf(p.details),switch:true}]:[]);
 if(request.forceSwitch)return request.forceSwitch[0]?switches.length?switches:[{command:'pass',label:'Pass'}]:[{command:'pass',label:'Pass'}];
 const active=request.active?.[0];
 if(!active)return [{command:'pass',label:'Pass'}];
 const out=[];
 for(const [i,m] of (active.moves||[]).entries()){
  if(m.disabled||m.pp===0)continue;
  const targets=multiTargets(battle,side,m.target),suffix=mega?megaSuffix(active):'';
  if(targets===null)out.push({command:moveChoice(i+1,null,suffix),label:m.move,move:m});
  else if(targets.length)for(const t of targets)out.push({command:moveChoice(i+1,t.loc,suffix),label:m.move+' → '+t.name+(t.ally?' (ally)':''),move:m,target:t});
  else{const own=battle.sides.find(s=>s.id===side)?.active[0],self=own?.getLocOf(own)||-1,loc=m.target==='adjacentAlly'?self===-1?-2:-1:m.target==='adjacentAllyOrSelf'?self:1;out.push({command:moveChoice(i+1,loc,suffix),label:m.move+' (empty target)',move:m});}
 }
 if(!active.trapped)out.push(...switches);
 return out;
}
export function chooseMultiAI(dex,battle,side,r,difficulty='normal',rng=Math.random){
 const choices=multiChoices(battle,side,r,{mega:true});
 if(!choices.length)return null;
 if(r.teamPreview||r.forceSwitch||!r.active?.[0])return choices[0].command;
 const active=r.side.pokemon.find(p=>p.active),form=dex.species.get(speciesOf(active?.details||'')),targets=multiTargets(battle,side,'adjacentFoe')||[],ally=(multiTargets(battle,side,'adjacentAlly')||[])[0];
 const options=choices.filter(x=>x.move);
 if(!options.length)return choices[0].command;
 const hp=(()=>{const [a,b]=String(active?.condition||'100/100').split(' ')[0].split('/').map(Number);return b?a/b:1;})();
 const context={difficulty,hp,ability:active?.ability,item:active?.item,stats:active?.stats,doubles:true,hasBench:choices.some(c=>c.switch),activeTurns:2,foeRemaining:3};
 function foe(t){const s=dex.species.get(t?.name||'');return {types:s.types||[],baseStats:s.baseStats||{},hp:(t?.hp??100)/100,boosts:{}};}
 const ranked=options.map(x=>{
  const m=dex.moves.get(x.move.id||x.move.move),damage=m.category!=='Status';
  if(x.target?.ally){if(damage&&m.id!=='pollenpuff')return {...x,score:-10000};return {...x,score:['helpinghand','heal pulse','healpulse','pollenpuff','coaching','life dew','lifedew'].includes(m.id)?45:-100};}
  const f=foe(x.target||targets[0]);let score=scoreMove(dex,m,form,f,context);
  if(damage&&['allAdjacentFoes','allAdjacent'].includes(m.target)){score=targets.reduce((sum,t)=>sum+Math.max(0,scoreMove(dex,m,form,foe(t),context)),0)*.75;if(m.target==='allAdjacent'&&ally)score-=Math.max(0,scoreMove(dex,m,form,foe(ally),context))*.9;}
  return {...x,score};
 }).sort((a,b)=>b.score-a.score);
 return ranked[0]?.command||choices[0].command;
}
// Own stream requests are authoritative. AI sees public active species/HP only;
// no opponent sets or private requests are used in its scoring.
export function createMultiBattle(dex,{teams,names,difficulty='normal',onRequest=()=>{},onLine=()=>{},onEnd=()=>{},onError=()=>{},onEntry=()=>{},onChoice=()=>{},royal=false,onStandings=()=>{}}){
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 let live=true,request=null,lastRequest=null,ended=false;const scoring=royal?createRoyalScoring():null;let hasFaint=false,royalPending=null,royalTimer=null;
 const close=()=>{live=false;if(royalTimer!==null)clearTimeout(royalTimer);Promise.resolve(streams.omniscient.writeEnd()).catch(()=>{});};
 function done(outcome,result=null){if(ended)return;ended=true;close();onEnd(outcome,result);}
 function checkRoyal(side='p1'){if(!royal||!hasFaint||!stream.battle)return false;const rows=scoring.standings(stream.battle);onStandings(rows);const result=royalPending||royalResult(rows);if(!result)return false;royalPending=result;if(side==='p1')done(result.outcome,result);else if(royalTimer===null)royalTimer=setTimeout(()=>{if(live)done(result.outcome,result);},0);return true;}
 const fail=e=>{if(!live)return;close();onError(e);};
 async function write(side,command){if(live)await streams[side].write(command);}
 async function read(side){for await(const chunk of streams[side]){if(!live)return;for(const line of String(chunk).split('\n')){
  if(!live)return;
  if(line.startsWith('|error|')){if(side==='p1'){onError(Error(line.slice(7)),true);request=lastRequest;if(request)onRequest(request,stream.battle);}else throw Error(side+' '+line);continue;}
  if(line.startsWith('|request|')){const r=JSON.parse(line.slice(9)||'null');if(checkRoyal(side))return;if(!r||r.wait)continue;if(side==='p1'){request=lastRequest=r;onRequest(r,stream.battle);}else{const command=chooseMultiAI(dex,stream.battle,side,r,difficulty);if(command)await write(side,command);}continue;}
  if(side!=='p1'||!line.startsWith('|'))continue;
  onLine(line,stream.battle);
  if(line.startsWith('|win|')){if(checkRoyal())return;const winner=line.slice(5);done(winner===names.p1||winner===names.p3||winner.includes(names.p1+' &')?'win':'loss');return;}
  if(line.startsWith('|tie|')){if(checkRoyal())return;done('draw');return;}
 }}}
 return {get battle(){return stream.battle;},get request(){return request;},async start(){
  try{if(keys.some(k=>!streams[k]))throw Error('The installed simulator does not expose all four player streams.');
   for(const k of keys)read(k).catch(fail);
   await streams.omniscient.write('>start '+JSON.stringify({formatid:royal?'gen9megaarenabattleroyal':'gen9megaarenamulti'}));
   stream.battle.megaArenaShinyEntry=p=>{if(p.side.id==='p1')onEntry(p.set.species);};
   if(royal)stream.battle.megaArenaRoyalFaint=(p,source)=>{hasFaint=true;scoring.faint(p,source);};
   await streams.omniscient.write(keys.map(k=>'>player '+k+' '+JSON.stringify({name:names[k],team:Teams.pack(teams[k])})).join('\n'));
  }catch(e){fail(e);}
 },async choose(command){if(!live||!request)return;const r=request;request=null;onChoice(command,r);try{await write('p1',command);}catch(e){fail(e);}},forfeit(){done('forfeit');},close};
}
