import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createIronCurlMetrics,summarizeIronCurl} from './iron-curl-metrics.js';
test('Iron Curl telemetry distinguishes Defense gains, boosted Body Press and switches',()=>{
 const m=createIronCurlMetrics();
 for(const l of ['|-mega|p1a: Sandslash|Sandslash|Sandslashite','|move|p1a: Sandslash|Body Press|p2a: Snorlax','|-activate|p1a: Sandslash|ability: Iron Curl','|-boost|p1a: Sandslash|def|1','|turn|2','|move|p1a: Sandslash|Body Press|p2a: Snorlax','|-damage|p2a: Snorlax|0 fnt','|faint|p2a: Snorlax','|-activate|p1a: Sandslash|ability: Iron Curl','|-boost|p1a: Sandslash|def|1','|switch|p1a: Sandslash|Sandslash-Mega, L100|100/100','|move|p1a: Sandslash|Body Press|p2a: Golem'])m.event(l);
 assert.deepEqual(m.totals,{activations:2,defenseStagesGained:2,peakDefenseStage:2,bodyPressUses:3,boostedBodyPressUses:1,bodyPressKOs:1,boostedBodyPressKOs:1});
 assert.equal(summarizeIronCurl([{transformed:true,ironCurl:m.totals}]).highestDefenseStage,2);
});
