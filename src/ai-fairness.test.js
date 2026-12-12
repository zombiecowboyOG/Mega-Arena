import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {ArenaAI} from './arena-ai.js';
import {chooseMultiAI} from './multi-battle.js';
import {publicBattleView} from './ai-public-state.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const modes={singles:'gen9megaarena',doubles:'gen9megaarenadoubles',multi:'gen9megaarenamulti',royal:'gen9megaarenabattleroyal'};
function fixture(mode,variant,queue=true){
 const battle=new Battle({formatid:modes[mode],seed:[12,34,56,78],send:()=>{}},dex),four=mode==='multi'||mode==='royal',doubles=mode==='doubles';
 const set=(species,ability,moves,item='',evs={},nature='Serious')=>({species,name:species,ability,moves,item,evs,ivs:{},nature,level:100});
 const target=set('Swampert',variant?'Damp':'Torrent',variant?['Protect','Growl','Ice Beam','Earthquake']:['Protect','Growl','Surf','Earthquake'],variant?'Choice Band':'Leftovers',variant?{hp:252,def:252}:{hp:4,spa:252,spe:252},variant?'Bold':'Modest');
 const target2=set('Pelipper','Keen Eye',['Protect','Growl','Surf','Air Slash']);
 const own=set('Jolteon','Volt Absorb',['Thunderbolt','Shadow Ball','Protect','Volt Switch'],'Jolteonite');
 const own2=set('Arcanine','Flash Fire',['Flare Blitz','Protect','Snarl','Extreme Speed']);
 const filler=set(variant?'Gengar':'Golem',variant?'Cursed Body':'Sturdy',['Protect','Tackle']);
 const teams={p1:[target,...(doubles?[target2]:[]),filler],p2:[own,...(doubles?[own2]:[]),set('Blastoise','Torrent',['Surf','Protect','Ice Beam','Rapid Spin'])]};
 if(four){teams.p3=[own2,set('Clefable','Magic Guard',['Moonblast','Protect'])];teams.p4=[target2,set('Nidoking','Poison Point',['Earth Power','Protect'])];}
 for(const [k,team] of Object.entries(teams))battle.setPlayer(k,{name:k,team});
 const ai=new ArenaAI({},dex,{battle},{difficulty:'hard',rng:()=>.2});
 for(const [k,team] of Object.entries(teams))for(const p of team)ai.observe('|poke|'+k+'|'+p.species+', L100|');
 const preview=battle.p2.activeRequest;let lead;ai.choose=x=>{lead=x;};
 if(four)lead=chooseMultiAI(dex,battle,'p2',preview,'hard',()=>.2,ai);else ai.receiveRequest(preview);
 for(const [k,team] of Object.entries(teams))assert.equal(battle.choose(k,'team '+team.map((_,i)=>i+1).join('')),true);
 // Queue different private choices before the AI decides, but do not resolve the turn.
 if(queue)assert.equal(battle.choose('p1',doubles?(variant?'move 2, move 1':'move 1, move 2'):(variant?'move 2':'move 1')),true);
 return {battle,ai,lead,request:battle.p2.activeRequest};
}
function decide(f,mode,difficulty,palace=false){
 const ai=new ArenaAI({},dex,{battle:f.battle},{difficulty,rng:()=>.2,palace});
 let choice;ai.choose=x=>{choice=x;};
 if(mode==='multi'||mode==='royal')return chooseMultiAI(dex,f.battle,'p2',f.request,difficulty,()=>.2,ai);
 ai.receiveRequest(f.request);return choice;
}
for(const mode of Object.keys(modes))test('hidden sets, bench and queued action cannot alter '+mode+' AI decisions',{timeout:15000},()=>{
 const a=fixture(mode,0),b=fixture(mode,1),unqueued=fixture(mode,0,false);
 try{
  assert.equal(a.lead,b.lead,'closed preview lead invariance');
  const x=a.ai.viewFor('p2'),y=b.ai.viewFor('p2');
  // Both opposing Swampert enter at 100%, with no revealed ability or item.
  assert.deepEqual(x,y,'public snapshots must be identical when only hidden information differs');
  assert.deepEqual(x,unqueued.ai.viewFor('p2'),'queued player move must not enter the snapshot');
  assert.ok(Object.isFrozen(x)&&Object.isFrozen(x.p1.active[0]));
  assert.throws(()=>a.ai.viewFor('p1'),/another trainer/);
  const opponent=x.p1.active[0];
  assert.equal(opponent.hp,100);assert.equal(opponent.maxhp,100);
  for(const key of ['set','moves','moveSlots','ability','item','stats','storedStats','speed','lastMove','choice','activeRequest','side','battle'])assert.equal(opponent[key],undefined,key);
  for(const key of ['pokemon','choice','activeRequest','team','battle'])assert.equal(x.p1[key],undefined,key);
  for(const key of ['queue','prng','rng','choices','log','requestState'])assert.equal(x[key],undefined,key);
  for(const difficulty of ['easy','normal','hard']){
   const actual=decide(a,mode,difficulty);assert.ok(actual,difficulty);
   assert.equal(actual,decide(b,mode,difficulty),difficulty+' hidden set/queued action');
   assert.equal(actual,decide(unqueued,mode,difficulty),difficulty+' order independence');
  }
  if(mode==='singles'||mode==='doubles')assert.equal(decide(a,mode,'hard',true),decide(b,mode,'hard',true),'Palace');
 }finally{a.battle.destroy();b.battle.destroy();unqueued.battle.destroy();}
});
test('opposing exact HP, hidden nested condition objects, moves and abilities do not escape the adapter',()=>{
 const hidden=()=>{throw Error('private information was accessed');};
 const poison={species:dex.species.get('Swampert'),hp:101,maxhp:201,status:'',boosts:{},volatiles:{substitute:{hp:33,source:{secret:1}},choicelock:{move:'earthquake'}},toString:()=> 'p1a: Swampert'};
 for(const k of ['item','ability','set','moves','moveSlots','stats','lastMove','speed','choice'])Object.defineProperty(poison,k,{get:hidden});
 const side={id:'p1',active:[poison],pokemonLeft:2,sideConditions:{spikes:{layers:2,source:poison},privateeffect:{secret:1}}};
 for(const k of ['pokemon','choice','activeRequest'])Object.defineProperty(side,k,{get:hidden});
 const battle={gameType:'singles',turn:2,p1:side,p2:{id:'p2',active:[],pokemonLeft:2},field:{weather:'',terrain:''}};
 Object.defineProperty(battle,'queue',{get:hidden});
 const ai=new ArenaAI({},dex,{battle},{difficulty:'hard'});
 const v=ai.viewFor('p2'),p=v.p1.active[0],f=ai.publicFoe(p,v.p1);
 assert.equal(p.hp,51);assert.equal(p.maxhp,100);assert.deepEqual(p.volatiles,{substitute:true});assert.deepEqual(v.p1.sideConditions,{spikes:{layers:2}});
 assert.equal(f.ability,'');assert.equal(f.itemKnown,false);assert.deepEqual(f.moves,[]);
 ai.observe('|move|p1a: Swampert|Earthquake|p2a: Jolteon');
 ai.observe('|-ability|p1a: Swampert|Torrent');ai.observe('|-item|p1a: Swampert|Leftovers');
 const after=ai.publicFoe(p,v.p1);
 assert.equal(after.ability,'torrent');assert.equal(after.item,'Leftovers');assert.deepEqual(after.moves.map(m=>m.id),['earthquake']);
 const closed=publicBattleView(battle,'p2',{previewOnly:true});
 assert.equal(closed.p1,undefined);assert.deepEqual(closed.sides,[]);
});
