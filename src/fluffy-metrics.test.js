import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createFluffyMetrics} from './fluffy-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Fluffy telemetry counts direct contact and Fire damage only after Mega Evolution',()=>{
 const m=createFluffyMetrics(dex);
 for(const l of ['|switch|p1a: Wigglytuff|Wigglytuff|100/100','|switch|p2a: Charizard|Charizard|100/100','|move|p2a: Charizard|Scratch|p1a: Wigglytuff','|-damage|p1a: Wigglytuff|90/100','|detailschange|p1a: Wigglytuff|Wigglytuff-Mega','|move|p2a: Charizard|Scratch|p1a: Wigglytuff','|-damage|p1a: Wigglytuff|80/100','|move|p2a: Charizard|Flamethrower|p1a: Wigglytuff','|-damage|p1a: Wigglytuff|50/100','|-damage|p1a: Wigglytuff|40/100|[from] brn'])m.event(l);
 assert.equal(m.totals.contactHits,1);assert.equal(m.totals.noncontactHits,1);assert.equal(m.totals.fireHits,1);assert.ok(Math.abs(m.totals.contactDamage-10)<1e-8);assert.ok(Math.abs(m.totals.fireDamage-30)<1e-8);
});
