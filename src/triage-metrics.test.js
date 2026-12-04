import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createTriageMetrics} from './triage-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Triage telemetry attributes healing and Attack reductions to the actual Mega moves',()=>{
 const m=createTriageMetrics(dex);
 for(const l of ['|switch|p1a: Vileplume|Vileplume|50/100','|switch|p2a: Weavile|Weavile|40/100','|move|p1a: Vileplume|Giga Drain|p2a: Weavile','|-heal|p1a: Vileplume|60/100','|detailschange|p1a: Vileplume|Vileplume-Mega','|turn|2','|move|p1a: Vileplume|Giga Drain|p2a: Weavile','|-damage|p2a: Weavile|0 fnt','|-heal|p1a: Vileplume|80/100','|faint|p2a: Weavile','|switch|p2a: Garchomp|Garchomp|100/100','|turn|3','|move|p1a: Vileplume|Strength Sap|p2a: Garchomp','|-heal|p1a: Vileplume|100/100','|-unboost|p2a: Garchomp|atk|1','|turn|4','|-damage|p1a: Vileplume|90/100|[from] brn'])m.event(l);
 assert.equal(m.totals.gigaDrainUses,1);assert.equal(m.totals.gigaDrainKOs,1);
 assert.equal(m.totals.strengthSapUses,1);assert.equal(m.totals.strengthSapAttackDrops,1);
 assert.equal(m.totals.healingMoveUses,2);
 assert.ok(Math.abs(m.totals.gigaDrainHealing-20)<1e-8);
 assert.ok(Math.abs(m.totals.strengthSapHealing-20)<1e-8);
});
test('Mega Vileplume Triage gives Giga Drain and Strength Sap priority over Quick Attack',{timeout:20000},async()=>{
 const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
 for(const move of ['Giga Drain','Strength Sap']){
  assert.ok(dex.moves.get(move).flags.heal,move);
  async function first(mega){
   const stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream),events=[];
   const request=async(player,record=false)=>{for await(const chunk of player)for(const l of chunk.split('\n')){
    if(l.startsWith('|error|'))throw Error(l);
    if(record&&l.startsWith('|move|'))events.push(l);
    if(l.startsWith('|request|')&&l.length>9){const r=JSON.parse(l.slice(9));if(r&&!r.wait)return r;}
   }throw Error('No request');};
   const choose=async(a,b)=>{await Promise.all([s.p1.write(a),s.p2.write(b)]);return Promise.all([request(s.p1,true),request(s.p2)]);};
   try{
    await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack([mon('Vileplume','Vileplumite','Effect Spore',[move])])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([mon('Weavile','','Pressure',['Quick Attack'])])}));
    const [a,b]=await Promise.all([request(s.p1),request(s.p2)]);if(a.teamPreview&&b.teamPreview)await choose('team 1','team 1');
    await choose('move 1'+(mega?' mega':''),'move 1');
    assert.equal(stream.battle.p1.active[0].ability,mega?'triage':'effectspore');
    assert.equal(events.length,2,events.join('\n'));
    return events[0].split('|')[2];
   }finally{await s.omniscient.writeEnd();}
  }
  const normal=await first(false),mega=await first(true);
  console.log('TRIAGE_ORDER '+JSON.stringify({move,normal,mega}));
  assert.match(normal,/^p2a:/);assert.match(mega,/^p1a:/);
 }
});
