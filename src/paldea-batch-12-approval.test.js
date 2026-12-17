import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';import {makeMod,customMegas,id,checkReleaseSet,removedMovesForSpecies} from './roster.js';import {buildCatalog,doublesCatalog,poolFor} from './builds.js';import {requireValidTeam,validateTeam} from './validation.js';import {readFileSync} from 'node:fs';
test('Approved Paldea batch 12 sets remain exactly as tested',()=>{const approval=JSON.parse(readFileSync(new URL('../reports/paldea-batch-12/approvals.json',import.meta.url)));const a=approval.approvedSets;for(const [key,design] of Object.entries(approval.approvedMegaDesigns)){const m=customMegas.find(x=>x.name.toLowerCase().replace(/[^a-z0-9]/g,'')===key);assert.ok(m,key);assert.deepEqual(m.stats,design.stats,key+' stats');assert.equal(m.ability,design.ability,key+' ability');assert.deepEqual(m.types,design.types,key+' types');}const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);for(const [key,formats] of Object.entries(a))for(const [format,set] of Object.entries(formats)){const p=(format==='singles'?s:d).find(x=>x.id===key);assert.ok(p,key);assert.deepEqual(p.set,set,key+' '+format);requireValidTeam(Dex,dex,[p.set]);}});

test('Iron Valiant Close Combat ban is enforced for regular and Mega sets and not other species',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),base=Dex.species.get('Iron Valiant');
 const mega=customMegas.find(m=>id(m.base)==='ironvaliant');
 assert.ok(mega.removedMoves.includes('Close Combat'));
 assert.deepEqual(removedMovesForSpecies(base),['Close Combat']);
 assert.deepEqual(removedMovesForSpecies(dex.species.get('Iron Valiant-Mega')),['Close Combat']);
 assert.ok(!poolFor(Dex,base).has('closecombat'));
 assert.ok(!poolFor(dex,dex.species.get('Iron Valiant')).has('closecombat'));
 assert.ok(dex.data.Learnsets.ironvaliant.learnset);
 assert.ok(!Object.hasOwn(dex.data.Learnsets.ironvaliant.learnset,'closecombat'));
 assert.ok(poolFor(Dex,Dex.species.get('Lucario')).has('closecombat'));
 assert.ok(poolFor(dex,dex.species.get('Lucario')).has('closecombat'));
 assert.ok(poolFor(Dex,base).has('aurasphere'));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 for(const catalog of [singles,doubles])for(const key of ['ironvaliant','ironvaliantmega']){
  const p=catalog.find(x=>x.id===key);assert.ok(p,key);
  assert.ok(!p.set.moves.some(m=>id(m)==='closecombat'),key);
  assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],key);
  const set={...p.set,moves:['Close Combat',...p.set.moves.slice(1)]};
  assert.throws(()=>checkReleaseSet(Dex,dex,set),/Close Combat was removed from Iron Valiant/);
  assert.ok(validateTeam(Dex,dex,[set]).some(e=>e.includes('Close Combat was removed from Iron Valiant')),key);
 }
});
