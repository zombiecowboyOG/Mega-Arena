import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
async function scenario(move,whiplash,protectedTarget=false){
 const own={species:'Mienshao',item:'Mienshaonite',ability:'Regenerator',moves:['Protect',move],level:100,nature:'Serious',evs:{},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}};
 const foe={species:'Ferrothorn',item:'Rocky Helmet',ability:'Iron Barbs',moves:['Splash','Protect'],level:100,nature:'Impish',evs:{hp:252,def:252},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}};
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 async function request(s){for await(const chunk of s)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');}
 async function choose(a,b){await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);}
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[13,24,35,46]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack([own])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([foe])}));
  const [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)await choose('team 1','team 1');
  await choose('move 1 mega','move 1');
  const battle=stream.battle,attacker=battle.p1.active[0],target=battle.p2.active[0];
  assert.equal(attacker.species.name,'Mienshao-Mega');assert.equal(attacker.ability,'whiplash');
  if(!whiplash)attacker.setAbility('regenerator');
  const hp=attacker.hp,foeHP=target.hp;
  await choose('move 2',protectedTarget?'move 2':'move 1');
  return {damage:foeHP-target.hp,selfDamage:hp-attacker.hp,maxhp:attacker.maxhp,log:battle.log.join('\n')};
 }finally{await streams.omniscient.writeEnd();}
}
test('Whiplash strengthens a contact attack and avoids both Iron Barbs and Rocky Helmet in an actual battle',{timeout:15000},async()=>{
 const control=await scenario('Close Combat',false),trial=await scenario('Close Combat',true);
 assert.ok(control.damage>0&&trial.damage>control.damage,JSON.stringify({control:control.damage,trial:trial.damage}));
 assert.ok(trial.damage/control.damage>=1.15&&trial.damage/control.damage<=1.25,'Damage must increase by approximately 20%');
 assert.ok(control.selfDamage>0);assert.equal(trial.selfDamage,0);
 assert.match(control.log,/Iron Barbs/);assert.match(control.log,/Rocky Helmet/);
 assert.doesNotMatch(trial.log,/\[from\] ability: Iron Barbs|\[from\] item: Rocky Helmet/);
});
test('Whiplash leaves noncontact attacks unchanged in the actual engine',{timeout:15000},async()=>{
 const control=await scenario('Rock Slide',false),trial=await scenario('Rock Slide',true);
 assert.ok(control.damage>0);assert.equal(trial.damage,control.damage);assert.equal(control.selfDamage,0);assert.equal(trial.selfDamage,0);
});
test('Whiplash does not bypass Protect or prevent High Jump Kick crash damage',{timeout:15000},async()=>{
 const trial=await scenario('High Jump Kick',true,true);
 assert.equal(trial.damage,0);assert.equal(trial.selfDamage,Math.floor(trial.maxhp/2));
});
