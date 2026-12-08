import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {pwtEligiblePool,freshPwt,loadPwt,pwtRewardSources} from './pwt.js';
import {multiTargets,multiChoices,createMultiBattle,chooseMultiAI} from './multi-battle.js';
import {royalOpponents,createRoyalScoring,royalResult,freshRoyal,finishRoyal,royalRewards} from './battle-royal.js';
import {recordDailyWin} from './daily-challenges.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),builds=doublesCatalog(Dex,dex,catalog);
test('Battle Royal requires three distinct defeated trainers',()=>{
 const roster=n=>pwtEligiblePool(null,null,{singles:{cleared:n},doubles:{cleared:0}});
 assert.throws(()=>royalOpponents(roster(2),()=>0));
 assert.equal(royalOpponents(roster(3),()=>0).length,3);
});
test('Battle Royal opponents are distinct and first wins reward each difficulty once',()=>{
 const pool=pwtEligiblePool(null,null,{singles:{cleared:7},doubles:{cleared:0}}),opponents=royalOpponents(pool,()=>0);
 assert.equal(new Set(opponents.map(t=>t.name)).size,3);
 const team=['jolteonmega','blastoise','nidoking'].map(k=>builds.find(p=>p.id===k).set);
 let p=freshRoyal();p=finishRoyal(p,'normal','loss',team,'jolteonmega');assert.deepEqual(royalRewards(p),[]);
 for(const difficulty of ['normal','hard'])for(let i=0;i<2;i++)p=finishRoyal(p,difficulty,'win',team,'jolteonmega');
 assert.deepEqual(royalRewards(p).map(r=>[r.pokemon,r.megas]),[[1,1],[2,1]]);
 const save={...freshPwt(),battleRoyal:p};assert.deepEqual(loadPwt(JSON.stringify(save)),save);assert.deepEqual(pwtRewardSources(save),royalRewards(p));
});
test('points count only attributed distinct opposing knockouts; end on elimination and resolve ties',()=>{
 const sides=['p1','p2','p3','p4'].map(id=>({id,pokemon:[]}));for(const side of sides)side.pokemon=Array.from({length:3},()=>({side,hp:100,maxhp:100,fainted:false}));
 const battle={sides},s=createRoyalScoring();assert.equal(royalResult(s.standings(battle)),null);
 const [a,b,c]=sides;
 for(const p of b.pokemon){p.hp=0;p.fainted=true;s.faint(p,a.pokemon[0]);s.faint(p,a.pokemon[0]);}
 assert.equal(s.kos.p1,3);assert.equal(s.kos.p2,0);
 assert.equal(royalResult(s.standings(battle)).outcome,'win');
 const noCredit=createRoyalScoring();noCredit.faint(b.pokemon[0],null);noCredit.faint(b.pokemon[1],b.pokemon[0]);assert.equal(noCredit.kos.p2,0);
 assert.equal(royalResult(noCredit.standings(battle)).outcome,'draw');
 c.pokemon[0].hp=50;sides[3].pokemon[0].hp=50;assert.equal(royalResult(noCredit.standings(battle)).outcome,'win');
});
test('native free-for-all exposes all three opponents as legal individual targets and independent Mega commands',{timeout:20000},async()=>{
 const teams={p1:['jolteonmega','blastoise','nidoking'],p2:['blastoisemega','arcanine','clefable'],p3:['arcaninemega','skarmory','umbreon'],p4:['ampharosmega','miltank','pelipper']};
 const names={p1:'Player',p2:'Opponent One',p3:'Opponent Two',p4:'Opponent Three'};
 for(const key of Object.keys(teams))teams[key]=teams[key].map(k=>builds.find(p=>p.id===k).set);
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const keys=Object.keys(teams),queues=Object.fromEntries(keys.map(k=>[k,[]])),waiters=Object.fromEntries(keys.map(k=>[k,[]]));
 for(const k of keys)void(async()=>{for await(const chunk of streams[k])for(const line of String(chunk).split('\n')){if(line.startsWith('|error|')){queues[k].push(Error(line));waiters[k].shift()?.();}if(line.startsWith('|request|')){const r=JSON.parse(line.slice(9)||'null');if(r&&!r.wait){queues[k].push(r);waiters[k].shift()?.();}}}})();
 const req=async k=>{while(!queues[k].length)await new Promise(resolve=>waiters[k].push(resolve));const r=queues[k].shift();if(r instanceof Error)throw r;return r;};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenabattleroyal'}));
  await streams.omniscient.write(keys.map(k=>'>player '+k+' '+JSON.stringify({name:names[k],team:Teams.pack(teams[k])})).join('\n'));
  assert.ok((await Promise.all(keys.map(req))).every(r=>r.teamPreview));await Promise.all(keys.map(k=>streams[k].write('team 123')));
  const requests=await Promise.all(keys.map(req));assert.ok(requests.every(r=>r.active.length===1&&r.active[0].canMegaEvo));
  for(const [i,k] of Object.keys(teams).entries())for(const difficulty of ['easy','normal','hard']){
   const choice=chooseMultiAI(dex,stream.battle,k,requests[i],difficulty,()=>.2);
   const legal=[...multiChoices(stream.battle,k,requests[i],{mega:true}),...multiChoices(stream.battle,k,requests[i],{mega:false})];
   assert.ok(legal.some(c=>c.command===choice),k+' '+difficulty+' '+choice);
  }
  for(const k of keys){const targets=multiTargets(stream.battle,k,'adjacentFoe');assert.equal(targets.length,3,k);assert.equal(new Set(targets.map(t=>t.loc)).size,3,k);assert.ok(targets.every(t=>!t.ally&&t.side!==k));}
  const choices=keys.map((k,i)=>multiChoices(stream.battle,k,requests[i],{mega:true}).find(c=>c.move&&c.target&&!c.target.ally&&c.command.includes(' mega'))||multiChoices(stream.battle,k,requests[i],{mega:true}).find(c=>c.move&&c.command.includes(' mega')));
  assert.ok(choices.every(Boolean));await Promise.all(keys.map((k,i)=>streams[k].write(choices[i].command)));
  await Promise.race([Promise.any(keys.map(req)),new Promise((_,reject)=>setTimeout(()=>reject(Error('No next turn')),5000))]);assert.ok(stream.battle.turn>=1);
 }finally{await streams.omniscient.writeEnd();}
});
test('native controller ends on first elimination and uses the scored winner rather than simulator last-survivor victory',{timeout:20000},async()=>{
 const make=(species,move,level=100)=>({species,moves:[move],level});
 const names={p1:'Player',p2:'Weak Opponent',p3:'Opponent Two',p4:'Opponent Three'};
 const teams={p1:[make('Jolteon','Thunderbolt'),make('Arcanine','Flamethrower'),make('Blastoise','Surf')],p2:[make('Magikarp','Splash',1),make('Feebas','Splash',1),make('Wailmer','Splash',1)],p3:[make('Snorlax','Protect'),make('Pikachu','Protect'),make('Shuckle','Protect')],p4:[make('Umbreon','Protect'),make('Clefable','Protect'),make('Miltank','Protect')]};
 let controller;
 const result=await new Promise((resolve,reject)=>{
  controller=createMultiBattle(dex,{teams,names,royal:true,onError:e=>reject(e),onEnd:(outcome,result)=>resolve({outcome,result}),onRequest:(request,battle)=>{
   const choices=multiChoices(battle,'p1',request);const choice=request.teamPreview?choices[0]:choices.find(c=>c.target?.side==='p2'&&c.move)||choices.find(c=>c.move)||choices[0];
   if(!choice){reject(Error('No legal player choice'));return;}controller.choose(choice.command);
  }});
  controller.start();
 }).finally(()=>controller?.close());
 assert.equal(result.outcome,'win');assert.equal(result.result.rows.find(r=>r.side==='p2').remaining,0);
 assert.equal(result.result.rows.find(r=>r.side==='p1').kos,3);assert.ok(result.result.rows.find(r=>r.side==='p1').remaining>0);
 assert.ok(result.result.rows.find(r=>r.side==='p3').remaining>0);
});
test('Battle Royal daily win credits are isolated from standard Doubles',()=>{
 const d={day:'2026-12-08',counts:[0,0,0],credits:0,tasks:['mode-battleroyal','mega','double-ko']};
 const next=recordDailyWin(d,{mode:'battleroyal',format:'battleroyal',outcome:'win',metrics:{mega:true,doubleKO:true}},new Date('2026-12-08T12:00:00Z'));
 assert.deepEqual(next.counts,[1,1,0]);assert.equal(next.credits,2);
});
