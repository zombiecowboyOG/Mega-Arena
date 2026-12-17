import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id,checkReleaseSet} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
test('Iron Hands alone loses Drain Punch in its learnset, catalogs and validated sets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),base=Dex.species.get('Iron Hands'),mega=customMegas.find(m=>id(m.base)==='ironhands');
 assert.ok(mega.removedMoves.includes('Drain Punch'));
 assert.ok(!poolFor(Dex,base).has('drainpunch'));
 assert.ok(!poolFor(dex,dex.species.get('Iron Hands')).has('drainpunch'));
 assert.ok(dex.data.Learnsets.ironhands.learnset);
 assert.ok(!Object.hasOwn(dex.data.Learnsets.ironhands.learnset,'drainpunch'));
 assert.ok(poolFor(Dex,Dex.species.get('Hariyama')).has('drainpunch'));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 for(const catalog of [singles,doubles])for(const key of ['ironhands','ironhandsmega']){
  const p=catalog.find(x=>x.id===key);assert.ok(p,key);
  assert.ok(!p.set.moves.some(m=>id(m)==='drainpunch'),key);
  assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],key);
  const set={...p.set,moves:['Drain Punch',...p.set.moves.slice(1)]};
  assert.throws(()=>checkReleaseSet(Dex,dex,set),/Drain Punch was removed from Iron Hands/);
  assert.ok(validateTeam(Dex,dex,[set]).some(e=>e.includes('Drain Punch was removed from Iron Hands')),key);
 }
});
