// Diagnostic balance sampling, not a competitive win-rate benchmark.
// Use the real Arena AI, actual battle simulator and released roster; no
// player saves or rewards are modified. Each case starts a fresh encounter.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,randomTeam} from './builds.js';
import {ownedCatalog,freshCollection} from './collection.js';
import {ArenaAI} from './arena-ai.js';
import {createArenaJudge} from './arena-judging.js';
import {facilities,frontierFormatsFor,frontierSize,frontierThresholds,frontierBrain,frontierDifficulty,frontierOpponentTeam,beginFrontier,freshFrontier,chooseRental,choosePikeDoor,movePyramid,spinArcade,chooseHallType,hallTypes,applyPikeHazard,applyArcadeEvent,applyPyramidHealth,applyCastleHealth} from './frontier.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
function seeded(seed){
 let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(facility,format,stage,seed){
 const builds=format==='doubles'?doubles:singles,rng=seeded(seed);
 const {silver,gold}=frontierThresholds(facility),wins=stage==='ordinary'?0:stage==='silver'?silver-1:gold-1;
 const size=frontierSize(format,facility);
 let p=beginFrontier(freshFrontier(),dex,builds,{facility,format,team:randomTeam(ownedCatalog(freshCollection(),builds),size,rng),rng});
 if(p.run.status==='choose')p=chooseRental(p,dex,builds,0);
 p={...p,run:{...p.run,id:'balance-'+facility+'-'+format+'-'+stage,wins}};
 if(facility==='pike'){
  if(frontierBrain(p.run))p={...p,run:{...p.run,status:'ready'}};
  else p=choosePikeDoor(p,0);
 }
 if(facility==='pyramid')for(const i of [1,2,5,8])p=movePyramid(p,i);
 if(facility==='arcade')p=spinArcade(p);
 if(facility==='hall'){
  if(stage==='ordinary')p=chooseHallType(p,'Fire');
  else p={...p,run:{...p.run,status:'ready',hallCleared:hallTypes.slice(0,stage==='silver'?9:18)}};
 }
 return {run:p.run,builds};
}
function encounter(facility,format,stage,seed){
 const {run,builds}=fixture(facility,format,stage,seed);
 const difficulty=frontierDifficulty(run),brain=frontierBrain(run);
 const battle=new Battle({formatid:format==='doubles'?'gen9megaarenadoubles':'gen9megaarena',seed:[seed,seed+1,seed+2,seed+3],send:()=>{}},dex);
 const result={facility,format,stage,opponent:brain?.name||'random',difficulty,turns:0,outcome:'unresolved'};
 try{
  if(facility==='pike')battle.megaArenaPikeSetup=b=>applyPikeHazard(b,run);
  if(facility==='arcade')battle.megaArenaArcadeSetup=b=>applyArcadeEvent(b,run);
  if(facility==='pyramid')battle.megaArenaPyramidSetup=b=>applyPyramidHealth(b,run);
  if(facility==='castle')battle.megaArenaCastleSetup=b=>applyCastleHealth(b,run);
  if(facility==='arena')battle.megaArenaJudgingSetup=b=>{b.megaArenaJudge=createArenaJudge(b);};
  const chosen={},ais=['p1','p2'].map((side,i)=>new ArenaAI({write:c=>{chosen[side]=c;}},dex,{battle},{difficulty:i?difficulty:'hard',rng:seeded(seed*17+i),palace:facility==='palace'}));
  battle.setPlayer('p1',{name:'Player',team:clone(run.team)});
  battle.setPlayer('p2',{name:'Opponent',team:frontierOpponentTeam(Dex,dex,builds,run)});
  let cursor=0,steps=0;
  while(!battle.ended&&battle.turn<90&&steps++<250){
   const lines=battle.log.slice(cursor);cursor=battle.log.length;
   for(const line of lines)for(const ai of ais)ai.observe(line);
   const requests=['p1','p2'].map(side=>[side,battle[side].activeRequest]);
   for(let i=0;i<requests.length;i++){
    const [side,r]=requests[i];delete chosen[side];if(r&&!r.wait)ais[i].receiveRequest(r);
   }
   const choices=Object.entries(chosen);if(!choices.length)throw Error('No choices for '+battle.requestState);
   for(const [side,choice] of choices){
    if(battle.ended)break;
    if(battle.choose(side,choice)!==true)throw Error('Rejected '+side+' choice: '+choice+' ('+battle.requestState+') '+JSON.stringify({active:battle[side].activeRequest?.active,forceSwitch:battle[side].activeRequest?.forceSwitch,choiceError:battle[side].choice?.error}).slice(0,600));
   }
  }
  result.turns=battle.turn;
  if(battle.ended){
   const line=[...battle.log].reverse().find(l=>l.startsWith('|win|')||l.startsWith('|tie'));
   result.outcome=line?.startsWith('|win|Player')?'player':line?.startsWith('|win|Opponent')?'opponent':'draw';
  }else result.outcome='turn-cap';
 }catch(e){result.outcome='error';result.error=String(e.message||e).slice(0,250);result.turns=battle.turn;}
 finally{battle.destroy();}
 return result;
}
test('Frontier balance audit: bounded real AI battles in all 19 facility/format combinations',t=>{
 const rows=[];let seed=1301;
 for(const f of facilities)for(const format of frontierFormatsFor(f.id))for(const stage of ['ordinary','silver','gold']){
  rows.push(encounter(f.id,format,stage,seed++));
 }
 const totals=Object.fromEntries(['player','opponent','draw','turn-cap','error'].map(outcome=>[outcome,rows.filter(r=>r.outcome===outcome).length]));
 const byFacility=facilities.map(f=>({facility:f.id,results:rows.filter(r=>r.facility===f.id).map(r=>r.format+'/'+r.stage+':'+r.outcome+'('+r.turns+'t)')}));
 t.diagnostic('FRONTIER_BALANCE_AUDIT '+JSON.stringify({sample:rows.length,totals,byFacility,issues:rows.filter(r=>r.error||r.outcome==='turn-cap')}));
 // Gate technical errors, not competitive outcomes or win rates.
 assert.equal(rows.length,57);
 assert.deepEqual(rows.filter(r=>r.outcome==='error'),[],'Every seeded Frontier encounter must accept its AI choices');
});
