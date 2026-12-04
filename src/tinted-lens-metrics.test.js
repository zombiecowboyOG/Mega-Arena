import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createTintedLensMetrics} from './tinted-lens-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Venomoth telemetry records resisted damage, sleep, and Quiver Dance after evolution',()=>{
 const m=createTintedLensMetrics(dex);
 for(const line of ['|switch|p1a: Venomoth|Venomoth|100/100','|switch|p2a: Charizard|Charizard|100/100','|detailschange|p1a: Venomoth|Venomoth-Mega','|turn|1','|move|p1a: Venomoth|Sleep Powder|p2a: Charizard','|-status|p2a: Charizard|slp','|turn|2','|move|p1a: Venomoth|Quiver Dance|p1a: Venomoth','|-boost|p1a: Venomoth|spa|1','|-boost|p1a: Venomoth|spd|1','|-boost|p1a: Venomoth|spe|1','|turn|3','|move|p1a: Venomoth|Bug Buzz|p2a: Charizard','|-resisted|p2a: Charizard','|-damage|p2a: Charizard|70/100'])m.event(line);
 assert.equal(m.totals.sleepPowderUses,1);assert.equal(m.totals.sleepPowderSleeps,1);assert.equal(m.totals.quiverDanceBoosts,3);assert.equal(m.totals.resistedHits,1);assert.ok(Math.abs(m.totals.resistedDamage-30)<1e-8);
});
test('Tinted Lens doubles resisted move damage in the engine',{timeout:15000},async()=>{
 const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
 async function damage(ability){
  const stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
  const request=async player=>{for await(const chunk of player)for(const l of chunk.split('\n')){if(l.startsWith('|error|'))throw Error(l);if(l.startsWith('|request|')&&l.length>9){const r=JSON.parse(l.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
  const choose=async(a,b)=>{await Promise.all([s.p1.write(a),s.p2.write(b)]);return Promise.all([request(s.p1),request(s.p2)]);};
  try{
   await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack([mon('Venomoth','',ability,['Bug Buzz'])])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([mon('Charizard','','Blaze',['Splash'])])}));
   const [a,b]=await Promise.all([request(s.p1),request(s.p2)]);if(a.teamPreview&&b.teamPreview)await choose('team 1','team 1');
   await choose('move 1','move 1');
   const target=stream.battle.p2.active[0];return target.maxhp-target.hp;
  }finally{await s.omniscient.writeEnd();}
 }
 const normal=await damage('Shield Dust'),tinted=await damage('Tinted Lens');
 assert.equal(dex.species.get('Venomoth-Mega').abilities[0],'Tinted Lens');
 console.log('TINTED_LENS_DAMAGE '+JSON.stringify({normal,tinted}));
 assert.ok(normal>0&&Math.abs(tinted-normal*2)<=2);
});
