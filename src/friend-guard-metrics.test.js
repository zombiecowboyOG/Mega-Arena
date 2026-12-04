import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createFriendGuardMetrics} from './friend-guard-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Friend Guard telemetry tracks partner exposure, not damage to Nidoqueen or residual damage',()=>{
 const m=createFriendGuardMetrics(dex);
 for(const l of ['|switch|p1a: Nidoqueen|Nidoqueen|100/100','|switch|p1b: Snorlax|Snorlax|100/100','|switch|p2a: Garchomp|Garchomp|100/100','|detailschange|p1a: Nidoqueen|Nidoqueen-Mega','|turn|2','|move|p2a: Garchomp|Earthquake','|-damage|p1a: Nidoqueen|80/100','|-damage|p1b: Snorlax|70/100','|-damage|p1b: Snorlax|60/100|[from] psn','|faint|p1a: Nidoqueen','|turn|3','|move|p2a: Garchomp|Tackle|p1b: Snorlax','|-damage|p1b: Snorlax|40/100'])m.event(l);
 assert.equal(m.totals.partnerActiveTurns,1);assert.equal(m.totals.partnerEnemyHitEvents,1);assert.ok(Math.abs(m.totals.partnerDirectDamage-30)<1e-8);
});
test('Friend Guard actually reduces damage to an ally in a seeded Doubles battle',{timeout:15000},async()=>{
 const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
 const one=[mon('Nidoqueen','Nidoquenite','Sheer Force',['Protect']),mon('Snorlax','','Thick Fat',['Splash'])];
 const two=[mon('Garchomp','','Rough Skin',['Tackle']),mon('Shuckle','','Sturdy',['Splash'])];
 async function damage(mega){
  const stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
  const request=async player=>{for await(const chunk of player)for(const l of chunk.split('\n')){if(l.startsWith('|error|'))throw Error(l);if(l.startsWith('|request|')&&l.length>9){const r=JSON.parse(l.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
  const choose=async(a,b)=>{await Promise.all([s.p1.write(a),s.p2.write(b)]);return Promise.all([request(s.p1),request(s.p2)]);};
  try{
   await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenadoubles',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(one)})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack(two)}));
   const [a,b]=await Promise.all([request(s.p1),request(s.p2)]);if(a.teamPreview&&b.teamPreview)await choose('team 12','team 12');
   await choose('move 1'+(mega?' mega':'')+', move 1','move 1 2, move 1');
   const q=stream.battle.p1.active[0],ally=stream.battle.p1.active[1];assert.equal(q.ability,mega?'friendguard':'sheerforce');
   return ally.maxhp-ally.hp;
  }finally{await s.omniscient.writeEnd();}
 }
 const normal=await damage(false),guard=await damage(true);
 console.log('FRIEND_GUARD_DAMAGE',JSON.stringify({normal,guard}));
 assert.ok(normal>0&&guard>0);assert.ok(guard/normal>=.70&&guard/normal<=.80,'Expected approximately 25% less ally damage');
});
