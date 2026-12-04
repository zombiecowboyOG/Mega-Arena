import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDreadPatternMetrics,summarizeDreadPattern} from './dread-pattern-metrics.js';
test('Dread Pattern counts observed entry debuffs and capped boosts, excluding opposing ability and moves',()=>{
 const m=createDreadPatternMetrics();
 for(const l of ['|-ability|p1a: Arbok|Dread Pattern','|-ability|p2a: Machamp|Dread Pattern|boost','|-unboost|p2a: Machamp|atk|1','|-ability|p2b: Golem|Dread Pattern|boost','|-unboost|p2b: Golem|atk|1','|move|p1a: Arbok|Crunch|p2a: Machamp','|-unboost|p2a: Machamp|def|1','|move|p2a: Machamp|Swords Dance|p2a: Machamp','|-activate|p1a: Arbok|ability: Dread Pattern','|-ability|p2a: Arbok|Dread Pattern','|-unboost|p1a: Arbok|atk|1','|move|p1b: Persian|Growl|p2a: Arbok','|-unboost|p2a: Arbok|atk|1'])m.event(l);
 assert.deepEqual(m.totals,{entries:1,attackDrops:2,attackStagesLowered:2,boostCaps:1,glareUses:0,glareParalyses:0});
 assert.equal(summarizeDreadPattern([{transformed:true,dreadPattern:m.totals},{transformed:false,dreadPattern:{entries:0,attackDrops:0,attackStagesLowered:0,boostCaps:0,glareUses:0,glareParalyses:0}}]).averages.attackDrops,2);
});

test('Dread Pattern telemetry records Glare attempts and successful enemy paralysis only after evolution',()=>{
 const m=createDreadPatternMetrics();
 for(const l of ['|move|p1a: Arbok|Glare|p2a: Golem','|-status|p2a: Golem|par','|-ability|p1a: Arbok|Dread Pattern','|move|p1a: Arbok|Glare|p2a: Machamp','|-status|p2a: Machamp|par','|move|p1a: Arbok|Glare|p2a: Machamp','|-fail|p2a: Machamp|par','|move|p1b: Persian|Glare|p2b: Golem','|-status|p2b: Golem|par'])m.event(l);
 assert.equal(m.totals.glareUses,2);assert.equal(m.totals.glareParalyses,1);
});
