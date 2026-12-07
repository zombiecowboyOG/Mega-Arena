import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {palaceNatures,palaceWeights,palaceCategory,palaceSlotChoice,palaceTurnChoice} from './palace.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('all 25 natures have complete healthy and low-health distributions',()=>{
 assert.equal(Object.keys(palaceNatures).length,25);
 for(const nature of Object.keys(palaceNatures))for(const hp of [1,.49])assert.equal(palaceWeights(nature,hp).reduce((a,b)=>a+b),100);
 assert.deepEqual(palaceWeights('Hasty',.5),[58,37,5]);assert.deepEqual(palaceWeights('Hasty',.49),[88,6,6]);
 assert.equal(palaceCategory(dex.moves.get('Tackle')),0);assert.equal(palaceCategory(dex.moves.get('Protect')),1);assert.equal(palaceCategory(dex.moves.get('Toxic')),2);
});
test('Palace respects nature, HP, disabled moves, and automatic fallback',()=>{
 const mon={set:{nature:'Adamant'},hp:100,maxhp:100},battle={gameType:'singles',p1:{active:[mon]},p2:{active:[]}},r={side:{id:'p1',pokemon:[{condition:'100/100'}]},active:[{moves:[{id:'tackle',pp:20},{id:'protect',pp:10},{id:'toxic',pp:10}]}]};
 assert.equal(palaceSlotChoice(dex,r,battle,0,{rng:()=>.5}).choice,'move 2');
 mon.hp=40;assert.equal(palaceSlotChoice(dex,r,battle,0,{rng:()=>.5}).choice,'move 1');
 r.active[0].moves[0].disabled=true;assert.notEqual(palaceSlotChoice(dex,r,battle,0,{rng:()=>.5}).choice,'move 1');
});
test('Palace issues legal real simulator turns in Singles and Doubles',()=>{
 for(const format of ['singles','doubles']){
  const doubles=format==='doubles',battle=new Battle({formatid:doubles?'gen9megaarenadoubles':'gen9megaarena',send:()=>{}},dex);
  const set=(species,ability)=>({name:species,species,ability,moves:['Tackle','Protect','Growl'],nature:'Hardy',level:100,evs:{},ivs:{},item:''});
  battle.setPlayer('p1',{name:'Player',team:[set('Chansey','Natural Cure'),set('Blissey','Natural Cure')]});
  battle.setPlayer('p2',{name:'Opponent',team:[set('Snorlax','Thick Fat'),set('Miltank','Thick Fat')]});
  battle.choose('p1','team 12');battle.choose('p2','team 12');
  for(let i=0;i<3;i++){
   const r1=battle.p1.activeRequest,r2=battle.p2.activeRequest;
   assert.equal(battle.choose('p1',palaceTurnChoice(dex,r1,battle,()=>.01)),true);
   assert.equal(battle.choose('p2',palaceTurnChoice(dex,r2,battle,()=>.01)),true);
  }
  assert.equal(battle.turn,4);assert.ok(!battle.ended);battle.destroy();
 }
});
