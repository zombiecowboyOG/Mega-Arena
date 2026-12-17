import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';import {makeMod,customMegas,id,checkReleaseSet,removedMovesForSpecies} from './roster.js';import {buildCatalog,doublesCatalog,poolFor} from './builds.js';import {requireValidTeam,validateTeam} from './validation.js';import {readFileSync} from 'node:fs';
test('Approved Paldea batch 11 sets remain exactly as tested',()=>{const approval=JSON.parse(readFileSync(new URL('../reports/paldea-batch-11/approvals.json',import.meta.url)));const a=approval.approvedSets;for(const [key,design] of Object.entries(approval.approvedMegaDesigns)){const m=customMegas.find(x=>x.name.toLowerCase().replace(/[^a-z0-9]/g,'')===key);assert.ok(m,key);assert.deepEqual(m.stats,design.stats,key+' stats');assert.equal(m.ability,design.ability,key+' ability');assert.deepEqual(m.types,design.types,key+' types');}const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);for(const [key,formats] of Object.entries(a))for(const [format,set] of Object.entries(formats)){const p=(format==='singles'?s:d).find(x=>x.id===key);assert.ok(p,key);assert.deepEqual(p.set,set,key+' '+format);requireValidTeam(Dex,dex,[p.set]);}});

test('Gholdengo Recover ban applies to regular and Mega learnsets, catalogs and release validation only',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),base=Dex.species.get('Gholdengo');
 const mega=customMegas.find(m=>id(m.base)==='gholdengo');
 assert.ok(mega.removedMoves.includes('Recover'));
 assert.deepEqual(removedMovesForSpecies(base),['Recover']);
 assert.deepEqual(removedMovesForSpecies(dex.species.get('Gholdengo-Mega')),['Recover']);
 assert.ok(!poolFor(Dex,base).has('recover'));
 assert.ok(!poolFor(dex,dex.species.get('Gholdengo')).has('recover'));
 assert.ok(dex.data.Learnsets.gholdengo.learnset);
 assert.ok(!Object.hasOwn(dex.data.Learnsets.gholdengo.learnset,'recover'));
 assert.ok(poolFor(Dex,Dex.species.get('Porygon2')).has('recover'));
 assert.ok(poolFor(dex,dex.species.get('Porygon2')).has('recover'));
 assert.ok(!poolFor(Dex,Dex.species.get('Iron Hands')).has('drainpunch'));
 assert.ok(poolFor(Dex,Dex.species.get('Hariyama')).has('drainpunch'));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 for(const catalog of [singles,doubles])for(const key of ['gholdengo','gholdengomega']){
  const p=catalog.find(x=>x.id===key);assert.ok(p,key);
  assert.ok(!p.set.moves.some(m=>id(m)==='recover'),key);
  assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],key);
  const set={...p.set,moves:['Recover',...p.set.moves.slice(1)]};
  assert.throws(()=>checkReleaseSet(Dex,dex,set),/Recover was removed from Gholdengo/);
  assert.ok(validateTeam(Dex,dex,[set]).some(e=>e.includes('Recover was removed from Gholdengo')),key);
 }
});
