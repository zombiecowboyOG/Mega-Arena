import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {trainers,trainerAceMega} from './trainers.js';
import {frontierBrains} from './frontier.js';
import {isLegendaryExclusive} from './legendary-battles.js';
import {infinitePool,infiniteStatus,sharedMegaAce,infiniteDefeated} from './infinite-royale.js';
import {namedInfiniteRows,namedInfiniteTrainers} from './named-infinite-trainers.js';
import {trainerSpriteCandidates} from './trainer-sprites.js';
import {pwtEligiblePool,pwtPool,pwtNewTrainers,pwtOpponentTeam} from './pwt.js';
import {freshRoyale,loadRoyale,validRoyale,royaleTrainers,royaleEncounter,royaleOpponentTeam,finishRoyale,royaleRewardSources,royaleBattleSize,ROYALE_RANKS} from './royale.js';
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
 assert.ok(royaleRewardSources(p).every(r=>r.team.length===6&&r.pokemon===1&&r.megas===1));
 for(let i=0;i<=26;i++)assert.equal(royaleBattleSize(i),6);
 const pool=infinitePool();assert.ok(pool.length>0);
 const firstInfinite=royaleEncounter(p,'singles');assert.equal(firstInfinite.infinite,true);
 const retry=finishRoyale(p,firstInfinite,'loss');assert.equal(royaleEncounter(retry,'singles').trainer.key,firstInfinite.trainer.key);
 for(let i=0;i<pool.length;i++){const e=royaleEncounter(p,'singles');assert.equal(e.infinite,true);assert.ok(e.trainer);p=finishRoyale(p,e,'win');assert.deepEqual(finishRoyale(p,e,'win'),p);}
 assert.equal(p.singles.best,pool.length);assert.equal(royaleRewardSources(p).length,5);assert.ok(infiniteStatus(p).complete);assert.equal(royaleEncounter(p,'singles').complete,true);
 assert.equal(pwtEligiblePool(null,null,p).filter(t=>pool.some(q=>q.key===t.key)).length,pool.length);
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
   assert.equal(e.size,6,e.trainer.name+' encounter size');
   assert.equal(e.trainer.party.length,6,e.trainer.name+' full roster');
   assert.equal(team.length,6,e.trainer.name+' actual team size');
   assert.equal(new Set(team.map(s=>id(dex.species.get(s.species).baseSpecies||s.species))).size,6,e.trainer.name+' distinct species');
   if(i<26)assert.deepEqual(e.trainer.party,royaleTrainers[i].party,e.trainer.name+' unchanged roster');
   assert.deepEqual(validateTeam(Dex,dex,team),[],e.trainer.name+' '+format);
   assert.equal(id(team.at(-1).species),id(e.trainer.ace));
   const mega=trainerAceMega(e.trainer,builds);if(mega!=='none')assert.equal(mega.split(':')[0],String(team.length-1));
   p=finishRoyale(p,e,'win');
  }
 }
});

import {freshCollection,pendingRewards,redeemReward,validCollection,infiniteBudget,otherRewardBudget,bankInfiniteCredits} from './collection.js';
test('Royale claims are format-specific, one-time, and persisted in the collection ledger',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);let p=freshRoyale();for(let i=0;i<5;i++)p=finishRoyale(p,royaleEncounter(p,'singles'),'win');
 const source='royale:singles:V',c=freshCollection();assert.equal(pendingRewards(c,null,null,[],p).length,1);const next=redeemReward(catalog,c,null,source,'pokemon','random',()=>0,null,[],p).collection;assert.ok(validCollection(next));assert.equal(pendingRewards(next,null,null,[],p)[0].pokemon,0);assert.throws(()=>redeemReward(catalog,next,null,source,'pokemon','random',()=>0,null,[],p),/No unclaimed/);
});

test('finite pool covers every remaining released Mega without duplicate reservations',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),pool=infinitePool().filter(t=>t.key.startsWith('infinite-')),old=pwtPool('masters').filter(t=>!t.key.startsWith('infinite-'));
 const reserved=new Set(old.flatMap(t=>[t.preferredMega||id(t.ace)+'mega',trainerAceMega(t,catalog).split(':').at(-1)]).map(sharedMegaAce));
 assert.deepEqual(pool.map(t=>t.preferredMega).sort(),catalog.filter(p=>p.mega&&sharedMegaAce(p.id)===p.id&&!reserved.has(p.id)&&!isLegendaryExclusive(p)).map(p=>p.id).sort());
 for(const t of pool)assert.equal(trainerAceMega(t,catalog).split(':').at(-1),t.preferredMega);
});

test('named Infinite opponents preserve Mega-based saves, unique identities and credited portraits',t=>{
 const all=infinitePool(),pool=all.filter(t=>t.key.startsWith('infinite-')),existing=pwtPool('masters').filter(x=>!x.key.startsWith('infinite-'));
 const existingNames=new Set(existing.map(x=>id(x.name))),named=pool.filter(x=>namedInfiniteTrainers[x.preferredMega]);
 const missing=pool.filter(x=>!namedInfiniteTrainers[x.preferredMega]).map(x=>x.preferredMega);
 const inactive=namedInfiniteRows.filter(([key])=>!pool.some(t=>t.preferredMega===key)).map(x=>x[0]);
 t.diagnostic('INFINITE_NAMES '+JSON.stringify({total:all.length,named:named.length,formerWorldMasters:all.length-pool.length,missing,inactive}));
 assert.equal(new Set(namedInfiniteRows.map(x=>x[0])).size,namedInfiniteRows.length);
 assert.equal(new Set(namedInfiniteRows.map(x=>id(x[1]))).size,namedInfiniteRows.length);
 assert.equal(new Set(namedInfiniteRows.map(x=>x[4])).size,namedInfiniteRows.length);
 assert.deepEqual(inactive,[],'Named assignments must match a genuinely unreserved released Mega');
 assert.deepEqual(missing,[],'Every distinct released Infinite ace has a named trainer');
 const candidateFiles=named.flatMap(t=>trainerSpriteCandidates[t.key].map(c=>c.file));
 assert.equal(new Set(candidateFiles).size,candidateFiles.length,'All named Infinite primary and fallback portraits must remain distinct');
 for(const t of named){
  const row=namedInfiniteTrainers[t.preferredMega];
  assert.equal(t.key,'infinite-'+t.preferredMega);
  assert.equal(t.name,row.name);assert.equal(t.role,row.role);assert.ok(!existingNames.has(id(t.name)),t.name);
  const candidates=trainerSpriteCandidates[t.key];assert.deepEqual(candidates[0],row.portrait);
  assert.ok(candidates.every(c=>c.file&&c.artist),t.name+' portrait candidates must all be credited');
  assert.equal(new Set(candidates.map(c=>c.file)).size,candidates.length,t.name+' duplicate portrait candidates');
  assert.ok(row.portrait.artist,t.name);
  const progress={...freshRoyale(),singles:{cleared:26,infiniteWins:1,streak:1,best:1},infiniteDefeated:[t.key]};
  assert.ok(!pwtEligiblePool(null,null,freshRoyale()).some(x=>x.key===t.key));
  assert.deepEqual(pwtEligiblePool(null,null,loadRoyale(JSON.stringify(progress))).find(x=>x.key===t.key),t);
 }
});
test('former World Masters exclusives join the finite Infinite roster with their original IDs and aces',()=>{
 const pool=infinitePool();
 assert.equal(pool.length,namedInfiniteRows.length+pwtNewTrainers.length);
 assert.equal(new Set(pool.map(t=>t.key)).size,pool.length);
 assert.equal(new Set(pool.map(t=>t.name)).size,pool.length);
 for(const previous of pwtNewTrainers){
  const t=pool.find(q=>q.key===previous.key);
  assert.ok(t,previous.name);assert.equal(t.ace,previous.ace);assert.equal(t.preferredMega,previous.preferredMega);
  assert.equal(t.party.length,6);assert.ok(previous.party.every(s=>t.party.includes(s)));
  assert.ok(trainerSpriteCandidates[t.key],t.name);
  assert.ok(!pwtEligiblePool(null,null,freshRoyale()).some(q=>q.key===t.key));
  const p={...freshRoyale(),doubles:{cleared:26,infiniteWins:1,streak:1,best:1},infiniteDefeated:[t.key]};
  assert.ok(validRoyale(p));assert.deepEqual(loadRoyale(JSON.stringify(p)),p);
  assert.equal(infiniteStatus(p).cleared,1);
  assert.deepEqual(pwtEligiblePool(null,null,p).find(q=>q.key===t.key),t);
 }
});
test('shared Mega forms require only one trainer and preserve previous Tatsugiri wins',()=>{
 const pool=infinitePool(),t=pool.find(t=>t.preferredMega==='tatsugiricurlymega');
 assert.equal(t.name,'Salvatore');assert.ok(t.party.includes('Dondozo'));
 assert.equal(pool.filter(t=>t.preferredMega.startsWith('tatsugiri')).length,1);
 assert.equal(pool.filter(t=>t.preferredMega.startsWith('meowstic')).length,0);
 for(const form of ['curly','droopy','stretchy']){
  const p={...freshRoyale(),singles:{cleared:26,infiniteWins:1,streak:1,best:1},infiniteDefeated:['infinite-tatsugiri'+form+'mega']};
  assert.ok(infiniteDefeated(p).has(t.key));assert.equal(infiniteStatus(p).cleared,1);
  assert.ok(pwtEligiblePool(null,null,p).some(q=>q.key===t.key));
 }
});
test('remaining collection budget covers the released catalogue and is earned only through unique Infinite wins',t=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),collection=freshCollection(),other=otherRewardBudget(),budget=infiniteBudget(catalog);
 assert.deepEqual(other,{pokemon:314,megas:231});
 for(const kind of ['pokemon','megas']){
  const locked=catalog.filter(p=>p.mega===(kind==='megas')&&!collection[kind].includes(p.id)&&!isLegendaryExclusive(p)).length;
  assert.equal(budget[kind],Math.max(0,locked-other[kind]));
 }
 t.diagnostic('COLLECTION_BUDGET '+JSON.stringify({regular:catalog.filter(p=>!p.mega).length,mega:catalog.filter(p=>p.mega).length,other,infinite:budget,challengers:infinitePool().length}));
 let p=freshRoyale();for(let i=0;i<26;i++)p=finishRoyale(p,royaleEncounter(p,'singles'),'win',()=>.5);
 const key='royale:infinite:collection',get=(c,p)=>pendingRewards(c,null,null,[],p,null,catalog).find(r=>r.key===key);
 assert.equal(get(collection,p),undefined);
 let last=0;while(!infiniteStatus(p).complete){const e=royaleEncounter(p,'singles');p=bankInfiniteCredits(finishRoyale(p,e,'win'),catalog);const n=get(collection,p)?.pokemon||0;assert.ok(n>=last);last=n;}
 assert.deepEqual(p.infiniteCredits,budget);assert.equal(get(collection,p)?.pokemon||0,budget.pokemon);assert.equal(get(collection,p)?.megas||0,budget.megas);
 assert.deepEqual(loadRoyale(JSON.stringify(p)),p);
 if(budget.pokemon){const next=redeemReward(catalog,collection,null,key,'pokemon','random',()=>0,null,[],p).collection;assert.equal(get(next,p)?.pokemon||0,budget.pokemon-1);}
});

test('Four independent seasonal Sawsbuck trainers retain approved abilities and separate progression',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),pool=infinitePool();
 const forms=[['sawsbuckmega','Budley','Sap Sipper'],['sawsbucksummermega','Solan','Sap Sipper'],['sawsbuckautumnmega','Alderwood','Wind Rider'],['sawsbuckwintermega','Rimehart','Thick Fat']];
 assert.equal(pool.filter(t=>t.preferredMega.startsWith('sawsbuck')).length,4);
 assert.equal(pwtPool('masters').filter(t=>t.preferredMega?.startsWith('sawsbuck')).length,4);
 for(const [key,name,ability] of forms){
  const trainer=pool.find(t=>t.key==='infinite-'+key);assert.equal(trainer.name,name);assert.equal(trainer.preferredMega,key);assert.equal(sharedMegaAce(key),key);
  const progress={...freshRoyale(),singles:{cleared:26,infiniteWins:1,streak:1,best:1},infiniteDefeated:[trainer.key]};
  assert.equal(infiniteStatus(progress).cleared,1);
  assert.deepEqual(pwtEligiblePool(null,null,progress).filter(t=>t.preferredMega?.startsWith('sawsbuck')).map(t=>t.key),[trainer.key]);
  for(const format of ['singles','doubles']){
   const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog,form=builds.find(p=>p.id===key);
   assert.equal(form.megaAbility,ability);assert.equal(dex.species.get(form.label).abilities[0],ability);
   const royale=royaleOpponentTeam(Dex,dex,builds,{trainer});
   assert.equal(royale.at(-1).species,form.set.species);assert.equal(royale.at(-1).item,'Sawsbuckite');assert.deepEqual(validateTeam(Dex,dex,royale),[]);
   const size=format==='doubles'?4:3,masters=pwtOpponentTeam(Dex,dex,builds,{trainer:{...trainer,party:[...trainer.party.slice(0,size-1),trainer.ace]}});
   assert.equal(masters.at(-1).species,form.set.species);assert.equal(masters.at(-1).item,'Sawsbuckite');assert.deepEqual(validateTeam(Dex,dex,masters),[]);
  }
 }
});
