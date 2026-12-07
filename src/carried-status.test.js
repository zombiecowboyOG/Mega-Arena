import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';import {makeMod} from './roster.js';
import {applyCarriedStatuses,captureCarriedStatuses,validCarriedStatuses} from './carried-status.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('real simulator restores status on original slots, preserves sleep countdown and ignores volatiles',()=>{
 const set=(species)=>({name:species,species,ability:'Pressure',moves:['Splash'],nature:'Hardy',level:100,evs:{},ivs:{},item:''});
 for(const status of [{id:'brn'},{id:'par'},{id:'psn'},{id:'tox'},{id:'slp',time:2},{id:'frz'}]){
  const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);let party;
  battle.megaArenaChallengeSetup=b=>{party=[...b.p1.pokemon];applyCarriedStatuses(b,party,[2,0],[null,null,status,null,null,null],6);};
  battle.setPlayer('p1',{name:'Player',team:[set('Mewtwo'),set('Mew')]});battle.setPlayer('p2',{name:'Opponent',team:[set('Mew')]});
  assert.equal(party[0].status,status.id);assert.equal(party[1].status,'');
  assert.deepEqual(captureCarriedStatuses(party,[2,0],6),[null,null,status,null,null,null]);
  assert.equal(battle.choose('p1','team 12'),true);assert.equal(battle.choose('p2','team 1'),true);
  assert.match(battle.p1.activeRequest.side.pokemon[0].condition,new RegExp(status.id));
  assert.ok(!party[0].volatiles.confusion);
  const hp=party[0].hp;battle.choose('p1','move 1');battle.choose('p2','move 1');
  if(['brn','psn','tox'].includes(status.id))assert.ok(party[0].hp<hp,status.id);
  if(status.id==='slp')assert.equal(captureCarriedStatuses(party,[2,0],6)[2].time,1);
  party[0].hp=0;assert.equal(captureCarriedStatuses(party,[2,0],6)[2],null);
  battle.destroy();
 }
});
test('condition validator accepts legacy saves but rejects temporary effects and invalid sleep timers',()=>{
 assert.ok(validCarriedStatuses(undefined,3));assert.ok(!validCarriedStatuses([{id:'confusion'},null,null],3));assert.ok(!validCarriedStatuses([{id:'slp',time:100},null,null],3));assert.ok(!validCarriedStatuses([null],3));
});
