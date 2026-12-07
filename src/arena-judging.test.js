import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createArenaJudge,judgeArenaScores,arenaRestrictedMove} from './arena-judging.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const set=(species,ability,moves)=>({name:species,species,ability,moves,nature:'Serious',level:100,evs:{},ivs:{},item:''});
test('Mind, Skill and Body award two points for a win and one each for a tie',()=>{
 assert.deepEqual(judgeArenaScores([3,0],[2,0],[80,90]),{categories:{mind:[2,0],skill:[2,0],body:[0,2]},total:[4,2],losers:[1]});
 assert.deepEqual(judgeArenaScores([1,1],[1,1],[100,100]).losers,[0,1]);
 assert.ok(arenaRestrictedMove(dex.moves.get('U-turn')));assert.ok(arenaRestrictedMove(dex.moves.get('Roar')));assert.ok(!arenaRestrictedMove(dex.moves.get('Tackle')));
});
test('Arena judges real uninterrupted battles after three turns in Singles and Doubles',()=>{
 for(const format of ['singles','doubles']){
  const doubles=format==='doubles',battle=new Battle({formatid:doubles?'gen9megaarenadoubles':'gen9megaarena',send:()=>{}},dex);
  battle.megaArenaJudgingSetup=b=>{b.megaArenaJudge=createArenaJudge(b);};
  const player=[set('Chansey','Natural Cure',['Tackle']),set('Blissey','Natural Cure',['Tackle']),set('Miltank','Thick Fat',['Tackle'])];
  const foe=[set('Shuckle','Sturdy',['Splash']),set('Snorlax','Thick Fat',['Splash']),set('Wobbuffet','Shadow Tag',['Splash'])];
  battle.setPlayer('p1',{name:'Player',team:player});battle.setPlayer('p2',{name:'Opponent',team:foe});
  battle.choose('p1','team 123');battle.choose('p2','team 123');
  const originals=[...battle.p2.active];assert.equal(battle.turn,1);
  for(let turn=1;turn<=3;turn++){
   battle.choose('p1',doubles?'move 1 1, move 1 2':'move 1');
   battle.choose('p2',doubles?'move 1, move 1':'move 1');
   if(turn<3){assert.ok(originals.every(p=>!p.fainted));assert.equal(battle.turn,turn+1);}
  }
  assert.ok(originals.every(p=>p.fainted));assert.equal(battle.p2.pokemonLeft,3-originals.length);
  assert.ok(battle.log.some(l=>l.includes('Arena judging: Verdict')),battle.log.join('\n'));
  assert.equal(battle.requestState,'switch');battle.destroy();
 }
});
test('ordinary battles do not inherit Arena judging',()=>{
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
 battle.setPlayer('p1',{name:'Player',team:[set('Snorlax','Thick Fat',['Splash'])]});
 battle.setPlayer('p2',{name:'Opponent',team:[set('Shuckle','Sturdy',['Splash'])]});
 battle.choose('p1','team 1');battle.choose('p2','team 1');
 for(let i=0;i<3;i++){battle.choose('p1','move 1');battle.choose('p2','move 1');}
 assert.equal(battle.turn,4);assert.equal(battle.ended,false);assert.ok(!battle.log.some(l=>l.includes('Arena judging:')));battle.destroy();
});
