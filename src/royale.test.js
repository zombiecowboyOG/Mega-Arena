import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {trainers,trainerAceMega} from './trainers.js';
import {frontierBrains} from './frontier.js';
import {infinitePool,infiniteStatus} from './infinite-royale.js';
import {pwtEligiblePool,pwtPool} from './pwt.js';
import {freshRoyale,loadRoyale,validRoyale,royaleTrainers,royaleEncounter,royaleOpponentTeam,finishRoyale,royaleRewardSources,ROYALE_RANKS} from './royale.js';
test('26 approved ranks and distinct national ace reservations',()=>{
 assert.equal(royaleTrainers.map(t=>t.rank).join(''),ROYALE_RANKS);
 assert.equal(royaleTrainers.map(t=>t.ace).join('|'),'Slowbro|Slurpuff|Furfrou|Espeon|Drampa|Ariados|Diggersby|Florges|Audino|Kangaskhan|Aggron|Victreebel|Scrafty|Emolga|Clawitzer|Medicham|Froslass|Pyroar|Dragalge|Malamar|Eelektross|Hawlucha|Scolipede|Clefable|Pangoro|Feraligatr');
 const reserved=new Set(royaleTrainers.map(t=>Dex.species.get(t.ace).num));
 assert.equal(reserved.size,26);
 for(const t of [...trainers,...frontierBrains])assert.ok(!reserved.has(Dex.species.get(t.ace).num),t.name+' conflicts with Royale ace '+t.ace);
 assert.equal(trainers.find(t=>t.key==='unova-roxie').ace,'Weezing');
});
test('progression is independent, only wins advance, first-clear credits are not repeated',()=>{
 let p=freshRoyale();const first=royaleEncounter(p,'singles');
 for(const outcome of ['loss','draw','forfeit','error'])assert.deepEqual(finishRoyale(p,first,outcome),p);
 for(let i=0;i<26;i++){const e=royaleEncounter(p,'singles');assert.equal(e.stage,i);p=finishRoyale(p,e,'win');assert.deepEqual(finishRoyale(p,e,'win'),p);}
 assert.equal(p.doubles.cleared,0);assert.equal(royaleRewardSources(p).length,5);
 const pool=infinitePool();assert.ok(pool.length>0);
 const firstInfinite=royaleEncounter(p,'singles');assert.equal(firstInfinite.infinite,true);
 const retry=finishRoyale(p,firstInfinite,'loss');assert.equal(royaleEncounter(retry,'singles').trainer.key,firstInfinite.trainer.key);
 for(let i=0;i<pool.length;i++){const e=royaleEncounter(p,'singles');assert.equal(e.infinite,true);assert.ok(e.trainer);p=finishRoyale(p,e,'win');assert.deepEqual(finishRoyale(p,e,'win'),p);}
 assert.equal(p.singles.best,pool.length);assert.equal(royaleRewardSources(p).length,5);assert.ok(infiniteStatus(p).complete);assert.equal(royaleEncounter(p,'singles').complete,true);
 assert.equal(pwtEligiblePool(null,null,p).filter(t=>t.key.startsWith('infinite-')).length,pool.length);
 assert.deepEqual(loadRoyale(JSON.stringify(p)),p);
 assert.equal(validRoyale({...p,doubles:{...p.doubles,cleared:27}}),false);
});
test('every opponent has a legal team for both formats and only the reserved released ace can Mega Evolve',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  let p=freshRoyale();
  for(let i=0;i<26+infinitePool().length;i++){
   const e=royaleEncounter(p,format),team=royaleOpponentTeam(Dex,dex,builds,e);
   assert.equal(e.difficulty,'hard',e.trainer.name+' '+format);
   assert.equal(team.length,e.size,e.trainer.name);
   assert.deepEqual(validateTeam(Dex,dex,team),[],e.trainer.name+' '+format);
   assert.equal(id(team.at(-1).species),id(e.trainer.ace));
   const mega=trainerAceMega(e.trainer,builds);if(mega!=='none')assert.equal(mega.split(':')[0],String(team.length-1));
   p=finishRoyale(p,e,'win');
  }
 }
});

import {freshCollection,pendingRewards,redeemReward,validCollection} from './collection.js';
test('Royale claims are format-specific, one-time, and persisted in the collection ledger',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);let p=freshRoyale();for(let i=0;i<5;i++)p=finishRoyale(p,royaleEncounter(p,'singles'),'win');
 const source='royale:singles:V',c=freshCollection();assert.equal(pendingRewards(c,null,null,[],p).length,1);const next=redeemReward(catalog,c,null,source,'pokemon','random',()=>0,null,[],p).collection;assert.ok(validCollection(next));assert.equal(pendingRewards(next,null,null,[],p)[0].pokemon,0);assert.throws(()=>redeemReward(catalog,next,null,source,'pokemon','random',()=>0,null,[],p),/No unclaimed/);
});

test('finite pool covers every remaining released Mega without duplicate reservations',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),pool=infinitePool(),old=pwtPool('masters').filter(t=>!t.key.startsWith('infinite-'));
 const reserved=new Set(old.flatMap(t=>[t.preferredMega||id(t.ace)+'mega',trainerAceMega(t,catalog).split(':').at(-1)]));
 assert.deepEqual(pool.map(t=>t.preferredMega).sort(),catalog.filter(p=>p.mega&&!reserved.has(p.id)).map(p=>p.id).sort());
 for(const t of pool)assert.equal(trainerAceMega(t,catalog).split(':').at(-1),t.preferredMega);
});
