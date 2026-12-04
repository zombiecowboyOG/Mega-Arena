import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {createDeadHostMetrics} from './dead-host-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Parasect telemetry measures post-Mega blocks, sleep, and recovery',()=>{
 const m=createDeadHostMetrics(dex);
 for(const l of ['|switch|p1a: Parasect|Parasect|50/100','|switch|p2a: Garchomp|Garchomp|100/100','|detailschange|p1a: Parasect|Parasect-Mega','|turn|1','|-immune|p1a: Parasect|[from] ability: Dead Host','|-block|p1a: Parasect|ability: Dead Host','|move|p1a: Parasect|Spore|p2a: Garchomp','|-status|p2a: Garchomp|slp','|turn|2','|move|p1a: Parasect|Strength Sap|p2a: Garchomp','|-heal|p1a: Parasect|90/100','|-unboost|p2a: Garchomp|atk|1'])m.event(l);
 assert.equal(m.totals.statusBlocks,1);assert.equal(m.totals.disruptionBlocks,1);
 assert.equal(m.totals.sporeUses,1);assert.equal(m.totals.sporeSleeps,1);
 assert.equal(m.totals.strengthSapUses,1);assert.ok(Math.abs(m.totals.strengthSapHealing-40)<1e-8);
 assert.equal(m.totals.strengthSapAttackDrops,1);
});
test('Vileplume keeps Strength Sap in Doubles and its original Singles build',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 assert.deepEqual(s.find(p=>p.id==='vileplumemega').set.moves,['Giga Drain','Sludge Bomb','Strength Sap','Growth']);
 assert.deepEqual(d.find(p=>p.id==='vileplumemega').set.moves,['Giga Drain','Sludge Bomb','Strength Sap','Protect']);
});

test('Parasect retains its original Singles set and approved defensive Doubles spread',()=>{
 const s=buildCatalog(Dex,dex).find(p=>p.id==='parasectmega');
 const d=doublesCatalog(Dex,dex,[s])[0];
 assert.equal(s.set.nature,'Brave');assert.deepEqual(s.set.evs,{hp:252,atk:252,spd:4});
 assert.equal(d.set.nature,'Sassy');assert.deepEqual(d.set.evs,{hp:252,atk:4,spd:252});assert.equal(d.set.ivs.spe,0);
 assert.deepEqual(d.set.moves,['Spore','Poltergeist','Strength Sap','Protect']);
});
