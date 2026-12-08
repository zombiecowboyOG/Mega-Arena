import {test} from 'node:test';import assert from 'node:assert/strict';
import {achievements,achievementProgress} from './achievements.js';
import {freshProgress} from './nuzlocke.js';
const lookup=(rows,id)=>rows.find(r=>r.id===id);
test('fresh saves begin with no earned achievements',()=>{const rows=achievements(freshProgress(),{rows:{}},{unlocked:{}});assert.equal(rows.length,149);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);assert.ok(rows.every(r=>!r.earned));});
test('legacy trainer wins count only once per identity, not practice or playtest wins',()=>{
 const stats={rows:{a:{mode:'challenge',opponentKey:'blue',wins:3},b:{mode:'challenge',opponentKey:'blue-venusaur',wins:1},c:{mode:'human',opponentKey:'brock',wins:500},d:{mode:'playtest',opponentKey:'misty',wins:500}}};
 const p=achievementProgress(freshProgress(),stats,{unlocked:{}});assert.equal(p.trainers,1);assert.equal(p.clears,0);assert.equal(lookup(achievements(freshProgress(),stats,{}),'trainers-1').earned,true);
});
test('existing crest and Hall of Fame data is deduplicated and restores difficulty and format achievements',()=>{
 const p={...freshProgress(),badges:{jolteonmega:{kanto:{difficulty:'hard',flawless:true,clears:3},'kanto:doubles':{difficulty:'normal',clears:1}}},hall:[{id:'1',mega:'jolteonmega',region:'kanto',format:'singles',tier:'masterball'}]};
 const result=achievementProgress(p,{rows:{}},{unlocked:{jolteon:false,blastoise:true}});assert.equal(result.clears,4);assert.equal(result.crests,2);assert.equal(result.megas,1);assert.equal(result.bothFormats,1);assert.equal(result.shinies,2);
 const rows=achievements(p,{rows:{}},{unlocked:{jolteon:false,blastoise:true}});
 for(const id of ['clears-1','hard-clear','master-clear','dual-format','region-kanto-singles','region-kanto-doubles','shinies-1'])assert.equal(lookup(rows,id).earned,true,id);
 for(const id of ['clears-10','region-johto-singles','shinies-5','all-regions'])assert.equal(lookup(rows,id).earned,false,id);
 assert.deepEqual(achievements(JSON.parse(JSON.stringify(p)),{rows:{}},{unlocked:{jolteon:true,blastoise:false}}),rows);
});
test('a Hard clear with fainting does not unlock Flawless Champion',()=>{
 const p={...freshProgress(),badges:{jolteonmega:{kanto:{difficulty:'hard',flawless:false,clears:1}}}};
 const rows=achievements(p,{rows:{}},{unlocked:{}});assert.ok(lookup(rows,'hard-clear').earned);assert.equal(lookup(rows,'master-clear').earned,false);
});
