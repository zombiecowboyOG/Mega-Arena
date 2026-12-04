import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {createPoisonMetrics} from './poison-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Victreebel official Innards Out and Tentacruel Neurotoxin presets are legal',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const catalog of [s,d])for(const [id,ability] of [['victreebelmega','Innards Out'],['tentacruelmega','Neurotoxin']]){
  const p=catalog.find(x=>x.id===id);assert.equal(p.megaAbility,ability);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  console.log('POISON_PRESET '+JSON.stringify({id,ability,set:p.set,stats:dex.species.get(p.label).baseStats}));
 }
});
test('Neurotoxin telemetry counts new poison and actual Speed drops',()=>{
 const m=createPoisonMetrics(dex,'tentacruelmega');
 for(const l of ['|switch|p1a: Tentacruel|Tentacruel|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Tentacruel|Tentacruel-Mega','|move|p1a: Tentacruel|Toxic|p2a: Snorlax','|-status|p2a: Snorlax|tox','|-activate|p1a: Tentacruel|ability: Neurotoxin','|-unboost|p2a: Snorlax|spe|2'])m.event(l);
 assert.equal(m.totals.poisonInflictions,1);assert.equal(m.totals.neurotoxinActivations,1);assert.equal(m.totals.neurotoxinSpeedStages,2);
});
test('Innards Out retaliation is separated from direct move damage',()=>{
 const m=createPoisonMetrics(dex,'victreebelmega');
 for(const l of ['|switch|p1a: Victreebel|Victreebel|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Victreebel|Victreebel-Mega','|move|p2a: Snorlax|Body Slam|p1a: Victreebel','|-damage|p1a: Victreebel|0 fnt','|-damage|p2a: Snorlax|0 fnt|[from] ability: Innards Out|[of] p1a: Victreebel'])m.event(l);
 assert.equal(m.totals.innardsOutHits,1);assert.equal(m.totals.innardsOutDamage,100);assert.equal(m.totals.innardsOutKOs,1);
});
