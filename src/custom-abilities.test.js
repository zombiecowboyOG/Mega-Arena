import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,customMegas} from './roster.js';
import {createDreadPatternMetrics} from './dread-pattern-metrics.js';
import {createIronCurlMetrics} from './iron-curl-metrics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
const dummy=(moves=['Splash'],species='Avalugg',ability='Own Tempo')=>mon(species,'',ability,moves);
async function scenario(base,moves,foe,exercise,{ability,bench}={}){
 const m=customMegas.find(x=>x.base===base),original=Dex.species.get(base);
 const own=mon(base,m.stone,original.abilities[0],moves);
 if(base==='Arbok')own.ability='Shed Skin';
 if(ability)own.ability=ability;
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const protocol=[];
 async function request(s){for await(const chunk of s){for(const line of chunk.split('\n')){if(s===streams.p1&&!line.startsWith('|request|'))protocol.push(line);if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');}
 async function choose(a,b){await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);}
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(bench?[own,bench]:[own])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([foe])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)await choose(bench?'team 12':'team 1','team 1');
  const battle=stream.battle;
  await exercise({battle,choose,p:()=>battle.p1.active[0],q:()=>battle.p2.active[0],log:()=>battle.log.join('\n'),protocol});
 }finally{await streams.omniscient.writeEnd();}
}
test('Spearhead guarantees a critical hit on Drill Peck', {timeout:10000},async()=>{
 await scenario('Fearow',['Drill Peck'],dummy(),async({choose,log,p})=>{
  await choose('move 1 mega','move 1');
  assert.equal(p().ability,'spearhead');assert.match(log(),/\|-crit\|p2a:/);
 });
});
test('Dread Pattern lowers Attack on Mega Evolution and caps subsequent boosts at neutral',{timeout:10000},async()=>{
 await scenario('Arbok',['Splash'],dummy(['Swords Dance'],'Garchomp','Rough Skin'),async({choose,q,p})=>{
  await choose('move 1 mega','move 1');assert.equal(p().ability,'dreadpattern');assert.ok(q().boosts.atk<=0);
  await choose('move 1','move 1');assert.equal(q().boosts.atk,0);
 });
});
test('Dread Pattern independently verifies entry Attack drop, subsequent cap and actual player-stream telemetry',{timeout:10000},async()=>{
 await scenario('Arbok',['Splash'],dummy(['Splash','Swords Dance'],'Garchomp','Rough Skin'),async({choose,q,p,log,protocol})=>{
  await choose('move 1 mega','move 1');
  assert.equal(p().ability,'dreadpattern');
  assert.equal(q().boosts.atk,-1,'Mega Evolution must lower Attack even without an opposing boost');
  await choose('move 1','move 2');assert.equal(q().boosts.atk,0,'Swords Dance may restore neutral but not exceed it');
  await choose('move 1','move 2');assert.equal(q().boosts.atk,0,'Attack boost at neutral must be capped');
  const m=createDreadPatternMetrics();for(const line of protocol)m.event(line);
  console.log('DREAD_TRACKED',JSON.stringify(m.totals));assert.equal(m.totals.attackStagesLowered,1);assert.equal(m.totals.boostCaps,2);
 });
});
test('Iron Curl boosts Defense after contact, not a noncontact attack',{timeout:10000},async()=>{
 await scenario('Sandslash',['Iron Head','Earthquake'],dummy(['Splash'],'Avalugg','Own Tempo'),async({choose,p})=>{
  await choose('move 1 mega','move 1');assert.equal(p().boosts.def,1);
  await choose('move 2','move 1');assert.equal(p().boosts.def,1);
 });
});
test('Iron Curl actual protocol records contact Defense gains and boosted Body Press',{timeout:10000},async()=>{
 await scenario('Sandslash',['Rapid Spin','Body Press','Earthquake'],dummy(['Splash'],'Avalugg','Own Tempo'),async({choose,p,protocol})=>{
  await choose('move 1 mega','move 1');assert.equal(p().boosts.def,1);
  await choose('move 2','move 1');assert.equal(p().boosts.def,2);
  await choose('move 3','move 1');assert.equal(p().boosts.def,2);
  const m=createIronCurlMetrics();for(const l of protocol)m.event(l);
  assert.equal(m.totals.defenseStagesGained,2);assert.equal(m.totals.boostedBodyPressUses,1);
 });
});
test('Dead Host rejects poison and Taunt',{timeout:10000},async()=>{
 await scenario('Parasect',['Splash'],dummy(['Toxic','Taunt'],'Gengar','Cursed Body'),async({choose,p})=>{
  await choose('move 1 mega','move 1');assert.equal(p().status,'');
  await choose('move 1','move 2');assert.ok(!p().volatiles.taunt);
 });
});
test('Ambush activates on a full-HP target and does not activate again once damaged',{timeout:10000},async()=>{
 await scenario('Persian',['Scratch'],dummy(),async({choose,log,q})=>{
  await choose('move 1 mega','move 1');
  assert.ok(q().hp<q().maxhp);assert.match(log(),/ability: Ambush/);
  const count=()=>log().split('ability: Ambush').length;
  const before=count();await choose('move 1','move 1');assert.equal(count(),before);
 });
});
test('Four-Armed strikes twice with a single-target damaging move',{timeout:10000},async()=>{
 await scenario('Machamp',['Ice Punch'],dummy(['Splash'],'Shuckle','Sturdy'),async({choose,log,p})=>{
  await choose('move 1 mega','move 1');assert.equal(p().ability,'fourarmed');assert.match(log(),/\|-hitcount\|p2a:[^|]+\|2/);
 });
});
test('Neurotoxin lowers Speed two stages on newly applied poison',{timeout:10000},async()=>{
 await scenario('Tentacruel',['Toxic'],dummy(['Splash'],'Blissey','Natural Cure'),async({choose,q})=>{
  await choose('move 1 mega','move 1');assert.equal(q().status,'tox');assert.equal(q().boosts.spe,-2);
 });
});
test('Electromorphosis charges when hit and consumes charge on Electric attack',{timeout:10000},async()=>{
 await scenario('Jolteon',['Growl','Thunderbolt'],dummy(['Tackle','Splash'],'Snorlax','Thick Fat'),async({choose,p})=>{
  await choose('move 1 mega','move 1');assert.ok(p().volatiles.charge);
  await choose('move 2','move 2');assert.ok(!p().volatiles.charge);
 });
});

test('Triple Threat applies three 40% hits to ordinary single-target damage',{timeout:15000},async()=>{
 let control=0,enhanced=0;
 for(const trial of [false,true]){
  await scenario('Dodrio',['Protect','Peck'],dummy(['Splash'],'Cloyster','Shell Armor'),async({choose,p,q,log})=>{
   await choose('move 1 mega','move 1');
   assert.equal(p().ability,'triplethreat');
   if(!trial)p().setAbility('Early Bird');
   const before=q().hp;await choose('move 2','move 1');const loss=before-q().hp;
   if(trial){enhanced=loss;assert.match(log(),/\|-hitcount\|p2a:[^|]+\|3/);assert.match(log(),/ability: Triple Threat/);}
   else{control=loss;assert.doesNotMatch(log(),/\|-hitcount\|p2a:/);}
  });
 }
 assert.ok(control>0&&enhanced/control>=1.0&&enhanced/control<=1.4,'Three hits must total approximately 120% of the normal move, not 300%: '+JSON.stringify({control,enhanced}));
});
test('Triple Threat does not modify existing multi-hit attacks, status or spread moves',{timeout:10000},async()=>{
 await scenario('Dodrio',['Double Hit','Protect','Hyper Voice'],dummy(['Splash'],'Cloyster','Shell Armor'),async({choose,p,log})=>{
  await choose('move 1 mega','move 1');
  assert.equal(p().ability,'triplethreat');assert.match(log(),/\|-hitcount\|p2a:[^|]+\|2/);
  const count=()=>log().split('ability: Triple Threat').length;
  const before=count();await choose('move 2','move 1');await choose('move 3','move 1');
  assert.equal(count(),before);assert.doesNotMatch(log(),/\|-hitcount\|p2a:[^|]+\|3/);
 });
});
test('Mega Marowak boosts Gravebone and Bonemerang with Bone Mastery',{timeout:10000},async()=>{
 const gravebone=dex.moves.get('Gravebone');
 assert.deepEqual([gravebone.type,gravebone.category,gravebone.basePower,gravebone.accuracy,gravebone.pp],['Ghost','Physical',80,100,10]);
 for(const move of ['Gravebone','Bonemerang','Fire Punch']){
  const damage=[];
  for(const boneMastery of [false,true]){
   await scenario('Marowak',['Protect',move],dummy(),async({choose,p,q})=>{
    await choose('move 1 mega','move 1');
    assert.equal(p().ability,'bonemastery');
    if(!boneMastery)p().setAbility('battlearmor');
    const before=q().hp;
    await choose('move 2','move 1');
    damage.push(before-q().hp);
   });
  }
  assert.ok(damage[0]>0,move);
  if(move==='Fire Punch')assert.equal(damage[1],damage[0]);
  else assert.ok(damage[1]>damage[0]*1.8&&damage[1]<=damage[0]*2,move);
 }
});
test('Mega Hitmonchan Heavyweight boosts punching moves by 50%', {timeout:10000},async()=>{
 const ability=dex.abilities.get('Heavyweight');
 const context={chainModify:value=>value};
 assert.equal(ability.onBasePower.call(context,75,null,null,dex.moves.get('Drain Punch')),1.5);
 assert.equal(ability.onBasePower.call(context,120,null,null,dex.moves.get('Close Combat')),undefined);
 await scenario('Hitmonchan',['Thunder Punch'],dummy(),async({choose,p,q})=>{
  await choose('move 1 mega','move 1');
  assert.equal(p().ability,'heavyweight');
  assert.ok(q().hp<q().maxhp);
 });
});

test('Mega Ditto copies +20 base points per non-HP stat and keeps its own HP', {timeout:10000},async()=>{
 const foe={...dummy(['Splash','Swords Dance'],'Garchomp','Rough Skin'),nature:'Jolly'};
 await scenario('Ditto',['Transform'],foe,async({battle,choose,p,q,log})=>{
  const hp=p().maxhp;
  await choose('move 1 mega','move 1');
  assert.equal(p().baseSpecies.id,'dittomega');
  assert.equal(p().species.id,'garchomp');
  assert.equal(p().baseAbility,'facsimile');
  assert.equal(p().ability,'roughskin');
  assert.equal(p().maxhp,hp);
  assert.deepEqual(p().moveSlots.map(slot=>slot.id),['splash','swordsdance']);
  for(const stat of Object.keys(q().storedStats)){
   const expected=battle.statModify({...q().species.baseStats,[stat]:q().species.baseStats[stat]+20},q().set,stat);
   assert.equal(p().storedStats[stat],expected,stat);
  }
  assert.match(log(),/\|-transform\|p1a: Ditto\|p2a: Garchomp\|\[from\] ability: Facsimile/);
 });
});

test('Facsimile refreshes on re-entry and works after an Imposter start', {timeout:10000},async()=>{
 const foe=dummy(['Splash'],'Garchomp','Rough Skin');
 await scenario('Ditto',['Transform'],foe,async({choose,p,q})=>{
  assert.equal(p().species.id,'garchomp','Imposter copied before Mega Evolution');
  await choose('move 1 mega','move 1');
  assert.equal(p().baseSpecies.id,'dittomega');
  const copied={...p().storedStats};
  assert.equal(copied.atk,q().storedStats.atk+40);
  await choose('switch 2','move 1');
  await choose('switch 2','move 1');
  assert.equal(p().species.id,'garchomp');
  assert.deepEqual(p().storedStats,copied,'re-entry does not stack the bonuses');
 },{ability:'Imposter',bench:dummy()});
});

test('Premonition halves one damaging hit, ignores status and immunity, and resets on switch-in',{timeout:10000},async()=>{
 const foe=dummy(['Splash','Earthquake','Night Shade'],'Dusknoir','Pressure');
 await scenario('Xatu',['Splash'],foe,async({choose,p,log})=>{
  const fullHP=p().hp;
  await choose('move 1 mega','move 1');
  await choose('move 1','move 2');
  assert.equal(p().hp,fullHP);
  assert.doesNotMatch(log(),/\|-activate\|p1a: Xatu\|ability: Premonition/);
  await choose('move 1','move 3');
  assert.equal(p().hp,fullHP-50);
  await choose('move 1','move 3');
  assert.equal(p().hp,fullHP-150);
  await choose('switch 2','move 1');
  await choose('switch 2','move 3');
  assert.equal(p().hp,fullHP-200);
  assert.equal([...log().matchAll(/\|-activate\|p1a: Xatu\|ability: Premonition/g)].length,2);
 },{ability:'Magic Bounce',bench:dummy()});
});
