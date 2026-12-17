import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';import {makeMod,customMegas,id,checkReleaseSet,removedMovesForSpecies} from './roster.js';import {buildCatalog,doublesCatalog,poolFor} from './builds.js';import {requireValidTeam,validateTeam} from './validation.js';import {readFileSync} from 'node:fs';import {pendingBalance} from './balance-approval-test-data.js';
test('Approved Paldea batch 16 sets remain exactly as tested',()=>{const approval=JSON.parse(readFileSync(new URL('../reports/paldea-batch-16/approvals.json',import.meta.url)));const a=approval.approvedSets;for(const [key,design] of Object.entries(approval.approvedMegaDesigns)){const m=customMegas.find(x=>x.name.toLowerCase().replace(/[^a-z0-9]/g,'')===key);assert.ok(m,key);assert.deepEqual(m.stats,design.stats,key+' stats');assert.equal(m.ability,design.ability,key+' ability');assert.deepEqual(m.types,design.types,key+' types');}const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);for(const [child,parent] of Object.entries(approval.linkedBattleForms)){assert.ok(!s.some(x=>x.id===child)&&!d.some(x=>x.id===child),'Linked form is not independently selectable');assert.ok(s.some(x=>x.id===parent)&&d.some(x=>x.id===parent),'Primary family is selectable');}for(const [key,formats] of [...Object.entries(a),...Object.entries(approval.approvedLegendarySets)])for(const [format,set] of Object.entries(formats)){const p=(format==='singles'?s:d).find(x=>x.id===key);assert.ok(p,key);assert.deepEqual(p.set,set,key+' '+format);requireValidTeam(Dex,dex,[p.set]);}});

test('Pecharunt Recover ban applies to regular and Mega learnsets, catalogs and release validation only',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),base=Dex.species.get('Pecharunt');
 const mega=customMegas.find(m=>id(m.base)==='pecharunt');
 assert.ok(mega.removedMoves.includes('Recover'));
 assert.deepEqual(removedMovesForSpecies(base),['Recover']);
 assert.deepEqual(removedMovesForSpecies(dex.species.get('Pecharunt-Mega')),['Recover']);
 assert.ok(!poolFor(Dex,base).has('recover'));
 assert.ok(!poolFor(dex,dex.species.get('Pecharunt')).has('recover'));
 assert.ok(dex.data.Learnsets.pecharunt.learnset);
 assert.ok(!Object.hasOwn(dex.data.Learnsets.pecharunt.learnset,'recover'));
 assert.ok(poolFor(Dex,Dex.species.get('Porygon2')).has('recover'));
 assert.ok(poolFor(dex,dex.species.get('Porygon2')).has('recover'));
 assert.ok(!poolFor(Dex,Dex.species.get('Iron Hands')).has('drainpunch'));
 assert.ok(!poolFor(Dex,Dex.species.get('Gholdengo')).has('recover'));
 assert.ok(poolFor(Dex,base).has('nastyplot'));assert.ok(poolFor(Dex,base).has('partingshot'));
 assert.ok(poolFor(Dex,Dex.species.get('Hariyama')).has('drainpunch'));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 for(const catalog of [singles,doubles])for(const key of ['pecharunt','pecharuntmega']){
  const p=catalog.find(x=>x.id===key);assert.ok(p,key);
  assert.ok(!p.set.moves.some(m=>id(m)==='recover'),key);
  assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],key);
  const set={...p.set,moves:['Recover',...p.set.moves.slice(1)]};
  assert.throws(()=>checkReleaseSet(Dex,dex,set),/Recover was removed from Pecharunt/);
  assert.ok(validateTeam(Dex,dex,[set]).some(e=>e.includes('Recover was removed from Pecharunt')),key);
 }
});

test('Final Mega balance review has no pending generated Mega entries',()=>{assert.deepEqual([...pendingBalance],[]);});
