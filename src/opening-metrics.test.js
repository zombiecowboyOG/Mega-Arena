import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {createOpeningMetrics} from './opening-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('approved Dugtrio retains starting ability and gains Mold Breaker',()=>{
 const p=buildCatalog(Dex,dex).find(x=>x.id==='dugtriomega');
 assert.equal(p.set.ability,'Arena Trap');assert.equal(p.megaAbility,'Mold Breaker');
 assert.deepEqual(dex.species.get(p.label).baseStats,{hp:35,atk:135,def:65,spa:50,spd:85,spe:155});
});
test('Pounce telemetry records boosted hit and KO',()=>{
 const m=createOpeningMetrics(dex,'persianmega');
 for(const line of ['|switch|p1a: Persian|Persian|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Persian|Persian-Mega','|turn|1','|move|p1a: Persian|Double-Edge|p2a: Snorlax','|-activate|p1a: Persian|ability: Pounce','|-damage|p2a: Snorlax|0 fnt'])m.event(line);
 assert.equal(m.totals.pounceActivations,1);assert.equal(m.totals.pounceHits,1);assert.equal(m.totals.pounceDamage,100);assert.equal(m.totals.pounceKOs,1);
});
test('Psychic Terrain telemetry distinguishes terrain-active and ordinary hits',()=>{
 const m=createOpeningMetrics(dex,'golduckmega');
 for(const line of ['|switch|p1a: Golduck|Golduck|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Golduck|Golduck-Mega','|-fieldstart|move: Psychic Terrain|[from] ability: Psychic Surge|[of] p1a: Golduck','|turn|1','|move|p1a: Golduck|Psychic|p2a: Snorlax','|-damage|p2a: Snorlax|60/100','|-fieldend|move: Psychic Terrain','|turn|2','|move|p1a: Golduck|Psychic|p2a: Snorlax','|-damage|p2a: Snorlax|30/100'])m.event(line);
 assert.equal(m.totals.terrainStarts,1);assert.equal(m.totals.terrainActiveTurns,1);assert.equal(m.totals.psychicTerrainHits,1);assert.ok(Math.abs(m.totals.psychicTerrainDamage-40)<1e-8);
});
