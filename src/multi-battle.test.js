import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {pwtPool,pwtEligiblePool,freshPwt,loadPwt,pwtRewardSources} from './pwt.js';
import {multiPartners,multiOpponents,multiTrainerTeam,requireMultiPlayer,freshMulti,finishMulti,multiRewards,multiTargets,multiChoices,createMultiBattle,chooseMultiAI} from './multi-battle.js';
import {recordDailyWin} from './daily-challenges.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),builds=doublesCatalog(Dex,dex,catalog);
test('Multi Battles require three distinct defeated trainers',()=>{
 const roster=n=>multiPartners(pwtEligiblePool(null,null,{singles:{cleared:n},doubles:{cleared:0}}));
 assert.equal(roster(0).length,0);
 assert.throws(()=>multiOpponents(roster(2),roster(2)[0],()=>0),/three distinct/);
 assert.equal(multiOpponents(roster(3),roster(3)[0],()=>0).length,2);
});
test('eligible trainers produce legal three-member lineups with assigned ace and no duplicate participants',()=>{
 const pool=multiPartners(pwtEligiblePool(null,null,{singles:{cleared:7},doubles:{cleared:0}})),partner=pool[0],opponents=multiOpponents(pool,partner,()=>0);
 assert.equal(new Set([partner,...opponents].map(t=>t.name)).size,3);
 for(const t of pwtPool('masters')){const team=multiTrainerTeam(Dex,dex,builds,t);assert.equal(team.length,3,t.name);assert.equal(id(team.at(-1).species),id(t.ace),t.name);assert.ok(team.filter(s=>occupiesMegaSlot(dex,s)).length<=1);}
});
test('distinct partner milestones grant fixed one-time rewards rather than per-partner credits',()=>{
 const partners=multiPartners(pwtEligiblePool(null,null,{singles:{cleared:7},doubles:{cleared:0}})),team=['jolteonmega','blastoise','nidoking'].map(k=>builds.find(p=>p.id===k).set);
 requireMultiPlayer(Dex,dex,team);
 let p=finishMulti(freshMulti(),partners[0],'loss',team,'jolteonmega');assert.deepEqual(multiRewards(p),[]);
 for(let i=0;i<4;i++)p=finishMulti(p,partners[i],'win',team,'jolteonmega');
 p=finishMulti(p,partners[0],'win',team,'jolteonmega');assert.deepEqual(multiRewards(p),[]);
 p=finishMulti(p,partners[4],'win',team,'jolteonmega');assert.equal(multiRewards(p).length,1);assert.equal(multiRewards(p)[0].pokemon,2);assert.equal(multiRewards(p)[0].megas,1);
 const save={...freshPwt(),multi:p};assert.deepEqual(loadPwt(JSON.stringify(save)),save);assert.deepEqual(pwtRewardSources(save),multiRewards(p));
});
test('native four-stream battle exposes both foes and independent Mega choices', {timeout:20000},async()=>{
 const teams={p1:['jolteonmega','blastoise','nidoking'],p2:['blastoisemega','arcanine','clefable'],p3:['arcaninemega','skarmory','umbreon'],p4:['ampharosmega','miltank','pelipper']};
 const names={p1:'Player',p2:'Opponent One',p3:'Partner',p4:'Opponent Two'};
 for(const key of Object.keys(teams))teams[key]=teams[key].map(k=>builds.find(p=>p.id===k).set);
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const pending=Object.fromEntries(Object.keys(teams).map(k=>[k,[]])),waiters=Object.fromEntries(Object.keys(teams).map(k=>[k,[]]));
 for(const k of Object.keys(teams))void(async()=>{for await(const chunk of streams[k])for(const line of String(chunk).split('\n')){if(line.startsWith('|error|')){pending[k].push(Error(line));waiters[k].shift()?.();}if(line.startsWith('|request|')){const r=JSON.parse(line.slice(9)||'null');if(r&&!r.wait){pending[k].push(r);waiters[k].shift()?.();}}}})();
 const req=async k=>{while(!pending[k].length)await new Promise(resolve=>waiters[k].push(resolve));const r=pending[k].shift();if(r instanceof Error)throw r;return r;};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenamulti'}));
  await streams.omniscient.write(Object.keys(teams).map(k=>'>player '+k+' '+JSON.stringify({name:names[k],team:Teams.pack(teams[k])})).join('\n'));
  const previews=await Promise.all(Object.keys(teams).map(req));assert.ok(previews.every(r=>r.teamPreview));
  await Promise.all(Object.keys(teams).map(k=>streams[k].write('team 123')));
  const requests=await Promise.all(Object.keys(teams).map(req));
  assert.ok(requests.every(r=>r.active.length===1&&r.active[0].canMegaEvo));
  for(const [i,k] of Object.keys(teams).entries())for(const difficulty of ['easy','normal','hard']){
   const choice=chooseMultiAI(dex,stream.battle,k,requests[i],difficulty,()=>.2);
   const legal=[...multiChoices(stream.battle,k,requests[i],{mega:true}),...multiChoices(stream.battle,k,requests[i],{mega:false})];
   assert.ok(legal.some(c=>c.command===choice),k+' '+difficulty+' '+choice);
  }
  assert.deepEqual(multiTargets(stream.battle,'p1','adjacentFoe').map(t=>t.loc).sort(),[1,2]);
  assert.deepEqual(multiTargets(stream.battle,'p1','adjacentAlly').map(t=>t.loc),[-2]);
  assert.deepEqual(multiTargets(stream.battle,'p3','adjacentAlly').map(t=>t.loc),[-1]);
  const choices=Object.keys(teams).map((k,i)=>multiChoices(stream.battle,k,requests[i],{mega:true}).find(c=>c.move&&c.target&&!c.target.ally&&c.command.includes(' mega'))||multiChoices(stream.battle,k,requests[i],{mega:true}).find(c=>c.move&&c.command.includes(' mega')));
  assert.ok(choices.every(Boolean));
  await Promise.all(Object.keys(teams).map((k,i)=>streams[k].write(choices[i].command)));
  // A subsequent request proves all four independent commands were accepted.
  await Promise.race([Promise.any(Object.keys(teams).map(req)),new Promise((_,reject)=>setTimeout(()=>reject(Error('No next turn')),5000))]);
  assert.ok(stream.battle.turn>=1);
 }finally{await streams.omniscient.writeEnd();}
});
test('Multi victories satisfy the general daily goal but do not masquerade as ordinary Doubles',()=>{
 const d={day:'2026-12-08',counts:[0,0,0],credits:0,tasks:['mode-multi','mega','double-ko']};
 const next=recordDailyWin(d,{format:'multi',mode:'multi',outcome:'win',metrics:{mega:true,doubleKO:true}},new Date('2026-12-08T10:00:00Z'));
 assert.deepEqual(next.counts,[1,1,0]);assert.equal(next.credits,2);
});

test('four-trainer controller recovers a rejected AI action without aborting the human battle',{timeout:15000},async()=>{
 const ids={p1:['jolteonmega','blastoise','nidoking'],p2:['blastoisemega','arcanine','clefable'],p3:['arcaninemega','skarmory','umbreon'],p4:['ampharosmega','miltank','pelipper']};
 const teams=Object.fromEntries(Object.entries(ids).map(([k,values])=>[k,values.map(id=>builds.find(p=>p.id===id).set)]));
 const names={p1:'Player',p2:'Opponent One',p3:'Partner',p4:'Opponent Two'};
 for(const royal of [false,true]){
  let controller,submittedInvalid=false,acted=false;
  try{
   await new Promise((resolve,reject)=>{
    controller=createMultiBattle(dex,{teams,names,royal,difficulty:'normal',
     chooseAI:(dex,battle,side,request,difficulty,rng,observer)=>{
      if(side==='p2'&&!submittedInvalid&&request.active?.[0]){submittedInvalid=true;return 'move 99';}
      return chooseMultiAI(dex,battle,side,request,difficulty,rng,observer);
     },
     onError:e=>reject(e),
     onEnd:outcome=>reject(Error('Unexpected early outcome '+outcome)),
     onRequest:(request,battle)=>{
      if(acted){assert.ok(submittedInvalid);resolve();return;}
      const choices=multiChoices(battle,'p1',request);
      const pick=request.teamPreview?choices[0]:choices.find(c=>c.move&&c.target&&!c.target.ally)||choices.find(c=>c.move)||choices[0];
      if(!pick){reject(Error('No legal action'));return;}
      if(!request.teamPreview)acted=true;
      controller.choose(pick.command);
     }});
    controller.start();
   });
  }finally{controller?.close();}
 }
});

test('four-trainer controller captures current party HP before ending either mode',{timeout:15000},async()=>{
 const ids={p1:['jolteonmega','blastoise','nidoking'],p2:['blastoisemega','arcanine','clefable'],p3:['arcaninemega','skarmory','umbreon'],p4:['ampharosmega','miltank','pelipper']};
 const teams=Object.fromEntries(Object.entries(ids).map(([k,values])=>[k,values.map(id=>builds.find(p=>p.id===id).set)]));
 const names={p1:'Player',p2:'Opponent One',p3:'Partner',p4:'Opponent Two'};
 for(const royal of [false,true]){
  let controller,expected;
  try{
   await new Promise((resolve,reject)=>{
    controller=createMultiBattle(dex,{teams,names,royal,onError:reject,
     onRequest:(request,battle)=>{
      try{
       // Simulate an HP change after the latest request to detect stale snapshots.
       const party=battle.sides.find(s=>s.id==='p1').pokemon;
       party[0].hp=1;
       expected=party.map(p=>({details:p.details,condition:p.getHealth().secret}));
       assert.notEqual(request.side.pokemon[0].condition,expected[0].condition);
       controller.forfeit();
      }catch(e){reject(e);}
     },
     onEnd:(outcome,result,finalParty)=>{
      try{assert.equal(outcome,'forfeit');assert.equal(result,null);assert.equal(finalParty.length,3);assert.deepEqual(finalParty,expected);resolve();}catch(e){reject(e);}
     }});
    controller.start();
   });
  }finally{controller?.close();}
 }
});
