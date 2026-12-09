import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRecordTelemetry,recordExpanded,expandedRecords,summarizeRecords,matchesRecord} from './expanded-records.js';
test('legacy migration, practice isolation and duplicate protection',()=>{
 const legacy={version:1,rows:{old:{mode:'challenge',format:'singles',difficulty:'normal',battles:3,wins:2,losses:1}}},t=createRecordTelemetry();
 t.event('|switch|p1a: Jolteon|Jolteon|100/100');
 const meta={mode:'practice',format:'singles',difficulty:'normal'},s=recordExpanded(legacy,meta,'win',t.data);
 assert.equal(recordExpanded(s,meta,'win',t.data),s);assert.deepEqual(s.rows,legacy.rows);
 const rows=Object.values(expandedRecords(JSON.parse(JSON.stringify(s))).battles);
 assert.equal(summarizeRecords(rows).battles,4);assert.equal(summarizeRecords(rows.filter(r=>matchesRecord(r,{mode:'competitive'}))).battles,3);
 assert.equal(s.expanded.streaks.practice.best,1);assert.equal(s.expanded.streaks.competitive,undefined);
 assert.equal(recordExpanded(s,meta,'error',createRecordTelemetry().data),s);
});
test('base and mega telemetry, direct damage and KOs',()=>{
 const t=createRecordTelemetry();for(const line of ['|switch|p1a: Jolteon|Jolteon|100/100','|switch|p2a: Blastoise|Blastoise|100/100','|move|p1a: Jolteon|Thunderbolt|p2a: Blastoise','|-damage|p2a: Blastoise|60/100','|detailschange|p1a: Jolteon|Jolteon-Mega','|move|p1a: Jolteon|Thunderbolt|p2a: Blastoise','|-damage|p2a: Blastoise|0 fnt','|faint|p2a: Blastoise','|-damage|p1a: Jolteon|80/100|[from] psn'])t.event(line);
 assert.equal(t.data.forms.jolteon.dealt,40);assert.equal(t.data.forms.jolteonmega.dealt,60);assert.equal(t.data.forms.jolteonmega.kos,1);assert.equal(t.data.forms.jolteonmega.megaUses,1);assert.ok(Math.abs(t.data.forms.jolteonmega.received-20)<1e-8);
});
test('multi partner damage and residual KOs excluded',()=>{
 const t=createRecordTelemetry({multi:true});for(const line of ['|switch|p1a: A|Pikachu|100/100','|switch|p3a: B|Raichu|100/100','|switch|p2a: C|Eevee|100/100','|move|p3a: B|Thunderbolt|p2a: C','|-damage|p2a: C|40/100','|move|p1a: A|Surf|p3a: B','|-damage|p3a: B|50/100','|-damage|p2a: C|0 fnt|[from] psn','|faint|p2a: C'])t.event(line);
 assert.equal(t.data.forms.pikachu.dealt,0);assert.equal(t.data.forms.pikachu.kos,0);
});
