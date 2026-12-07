import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';import {makeMod,id,occupiesMegaSlot} from './roster.js';import {buildCatalog,randomTeam,doublesCatalog} from './builds.js';
import {trainers,trainerAceMega} from './trainers.js';import {requireValidTeam} from './validation.js';import {freshFrontier,beginFrontier,chooseRental,enterFrontier,finishFrontier,abandonFrontier,validFrontier,loadFrontier,frontierRewardSources,frontierDifficulty,frontierBrains,frontierBrain,frontierOpponentTeam} from './frontier.js';import {freshCollection,ownedCatalog,pendingRewards,redeemReward} from './collection.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),owned=ownedCatalog(freshCollection(),catalog);
const tower=()=>beginFrontier(freshFrontier(),dex,catalog,{facility:'tower',format:'singles',team:randomTeam(owned,3,()=>.4)});
test('Tower fixes size, team and level; Factory offers three legal distinct-party rentals',()=>{
 const p=tower();assert.ok(validFrontier(p));assert.equal(p.run.team.length,3);assert.ok(p.run.team.every(s=>s.level===100));requireValidTeam(Dex,dex,p.run.team);
 assert.throws(()=>beginFrontier(freshFrontier(),dex,catalog,{facility:'tower',format:'doubles',team:p.run.team}),/exactly 4/);
 let f=beginFrontier(freshFrontier(),dex,catalog,{facility:'factory',format:'doubles',rng:()=>.35});assert.equal(f.run.offers.length,3);assert.ok(validFrontier(f));for(const t of f.run.offers){assert.equal(t.length,4);requireValidTeam(Dex,dex,t);}
 const team=f.run.offers[1];f=chooseRental(f,dex,catalog,1);assert.deepEqual(f.run.team,team);assert.equal(f.run.offers.length,0);assert.ok(validFrontier(f));
});
test('streak progresses only on wins; interruption, draw and loss end it, technical error retries',()=>{
 const p=tower(),battle=enterFrontier(p);assert.ok(validFrontier(battle,{allowBattle:true}));assert.equal(validFrontier(battle),false);
 assert.equal(loadFrontier(JSON.stringify(battle)).run.status,'failed');assert.equal(finishFrontier(battle,'error').run.status,'ready');
 for(const outcome of ['loss','draw','forfeit']){const next=finishFrontier(battle,outcome);assert.equal(next.run.status,'failed');assert.equal(next.run.wins,0);assert.equal(frontierRewardSources(next).length,0);}
 assert.equal(abandonFrontier(p).run.status,'failed');
 assert.equal(finishFrontier(p,'win'),p);
});
test('Silver and Gold snapshots are permanent, bounded, and independently claimable once',()=>{
 let p=tower();const team=p.run.team;
 for(let i=0;i<14;i++){if(i===6)assert.equal(frontierDifficulty(p.run),'hard');p=finishFrontier(enterFrontier(p),'win');if(i===6){assert.equal(p.records['tower:singles'].best,7);assert.equal(frontierRewardSources(p).length,1);assert.equal(p.run.status,'ready');}}
 assert.equal(p.run.status,'complete');assert.ok(validFrontier(p));assert.deepEqual(p.run.team,team);
 assert.deepEqual(frontierRewardSources(p).map(r=>[r.pokemon,r.megas]),[[3,1],[7,3]]);
 const c=freshCollection(),r=pendingRewards(c,{hall:[],badges:{}},p);assert.equal(r.length,2);
 const result=redeemReward(catalog,c,{hall:[],badges:{}},r[0].key,'megas','random',()=>0,p);assert.equal(pendingRewards(result.collection,{hall:[],badges:{}},p)[0].megas,0);
 const saved=JSON.stringify(p.records);p=beginFrontier(p,dex,catalog,{facility:'tower',format:'singles',team});for(let i=0;i<14;i++)p=finishFrontier(enterFrontier(p),'win');assert.equal(JSON.stringify(p.records),saved);
});
test('losing after Silver does not revoke symbol or best streak',()=>{let p=tower();for(let i=0;i<7;i++)p=finishFrontier(enterFrontier(p),'win');p=finishFrontier(enterFrontier(p),'loss');assert.equal(p.records['tower:singles'].best,7);assert.equal(frontierRewardSources(p).length,1);assert.deepEqual(loadFrontier(JSON.stringify(p)),p);});

test('four Frontier Brains have exclusive released Mega aces and valid fixed teams in both formats',()=>{
 const regionalAces=new Set(trainers.map(t=>id(t.ace)));
 const regionalMegas=new Set(trainers.map(t=>trainerAceMega(t,catalog).split(':').at(-1)));
 assert.equal(new Set(frontierBrains.map(b=>id(b.ace))).size,4);
 assert.equal(new Set(frontierBrains.map(b=>b.preferredMega)).size,4);
 const doubles=doublesCatalog(Dex,dex,catalog);
 for(const brain of frontierBrains){
  assert.ok(!regionalAces.has(id(brain.ace)),brain.name+' duplicates a regional ace');
  assert.ok(!regionalMegas.has(brain.preferredMega),brain.name+' duplicates a regional Mega');
  for(const format of ['singles','doubles']){
   const builds=format==='doubles'?doubles:catalog,run={facility:brain.facility,format,wins:brain.battle-1};
   assert.equal(frontierBrain(run).name,brain.name);
   const team=frontierOpponentTeam(Dex,dex,builds,run);
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,run,()=>.99),team);
   requireValidTeam(Dex,dex,team);
   assert.equal(team.length,format==='singles'?3:4);
   assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
   const ace=builds.find(p=>p.id===brain.preferredMega);
   assert.ok(ace?.mega);
   assert.equal(id(team.at(-1).species),id(ace.set.species));
   assert.equal(id(team.at(-1).item),id(ace.set.item));
   assert.equal(frontierBrain({...run,wins:brain.battle-2}),null);
  }
 }
});
