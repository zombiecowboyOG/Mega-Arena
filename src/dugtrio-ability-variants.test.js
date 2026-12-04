import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
const ability=process.env.MEGA_LEAGUE_DUGTRIO_ABILITY;
test('experimental Dugtrio ability is active in the real battle engine',{timeout:20000,skip:!ability},async()=>{
 const mod=makeMod(Dex);assert.equal(mod.Pokedex.dugtriomega.abilities[0],'Mold Breaker');
 mod.Pokedex.dugtriomega.abilities={0:ability};
 const dex=Dex.mod('megaarena',mod),stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
 const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
 const request=async player=>{for await(const chunk of player)for(const l of chunk.split('\n')){if(l.startsWith('|error|'))throw Error(l);if(l.startsWith('|request|')&&l.length>9){const r=JSON.parse(l.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
 const choose=async(a,b)=>{await Promise.all([s.p1.write(a),s.p2.write(b)]);return Promise.all([request(s.p1),request(s.p2)]);};
 const target=ability==='Mold Breaker'?mon('Rotom-Wash','','Levitate',['Splash']):mon('Snorlax','','Thick Fat',['Splash']);
 try{
  await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack([mon('Dugtrio','Dugtrionite','Arena Trap',['Protect','Mud-Slap'])])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([target,mon('Chansey','','Natural Cure',['Splash'])])}));
  const [a,b]=await Promise.all([request(s.p1),request(s.p2)]);if(a.teamPreview&&b.teamPreview)await choose('team 1','team 12');
  const [,foe]=await choose('move 1 mega','move 1');
  assert.equal(stream.battle.p1.active[0].ability,ability.toLowerCase().replace(/[^a-z]/g,''));
  if(ability==='Arena Trap'){assert.ok(foe.active[0].trapped||foe.active[0].maybeTrapped||stream.battle.p2.active[0].trapped||stream.battle.p2.active[0].maybeTrapped,'Grounded target must be trapped or conditionally trapped');}
  else{assert.equal(ability,'Mold Breaker');const hp=stream.battle.p2.active[0].hp;await choose('move 2','move 1');assert.ok(stream.battle.p2.active[0].hp<hp,'Ground attack must bypass Levitate');}
 }finally{await s.omniscient.writeEnd();}
});
