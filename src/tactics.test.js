import {publicBattleView} from './ai-public-state.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {speedEstimate,movesFirst,tacticalScore,choosePair,setupMove} from './tactics.js';
import {ArenaAI} from './arena-ai.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),move=n=>dex.moves.get(n);
const mon=(spe,hp=1,extra={})=>({baseStats:{spe,atk:100,spa:100,def:80,spd:80},hp,boosts:{},...extra});
test('speed estimates account for paralysis, Tailwind, weather, boosts, priority and Trick Room',()=>{
 const slow=mon(50),fast=mon(110);
 assert.equal(movesFirst(slow,fast),false);
 assert.equal(movesFirst(slow,fast,{trickRoom:true}),true);
 assert.equal(movesFirst(slow,fast,{},1),true);
 assert.ok(speedEstimate({...slow,tailwind:true})>speedEstimate(fast));
 assert.ok(speedEstimate({...fast,status:'par'})<speedEstimate(slow));
 assert.ok(speedEstimate({...slow,ability:'Swift Swim'},{weather:'raindance'})>speedEstimate(fast));
 assert.ok(speedEstimate({...slow,boosts:{spe:2}})>speedEstimate(fast));
});
test('tactics prioritize securing a KO, safe recovery, safe setup and useful speed control',()=>{
 const self=mon(120,.7),foe=mon(70,.2),ctx={difficulty:'hard',incoming:.25,bestDamage:.3};
 assert.ok(tacticalScore(move('Quick Attack'),70,self,foe,ctx)>tacticalScore(move('Swords Dance'),95,self,foe,ctx));
 assert.ok(tacticalScore(move('Recover'),130,mon(120,.4),mon(70),{incoming:.15})>tacticalScore(move('Recover'),130,mon(50,.4),mon(120),{incoming:.6}));
 assert.ok(tacticalScore(move('Nasty Plot'),95,self,mon(70),{incoming:.1,bestDamage:.3})>tacticalScore(move('Nasty Plot'),95,self,mon(70),{incoming:.8,bestDamage:.3}));
 assert.ok(tacticalScore(move('Tailwind'),12,self,mon(70),{speedDisadvantage:true,doubles:true})>tacticalScore(move('Tailwind'),12,{...self,tailwind:true},mon(70),{speedDisadvantage:true,doubles:true}));
});
test('joint decisions reward useful focus fire and avoid overkill, duplicate switches and double Mega',()=>{
 const opts=[{choice:'a',score:100,target:1,damage:.6},{choice:'b',score:90,target:2,damage:.5}];
 const second=[{choice:'c',score:100,target:1,damage:.6},{choice:'d',score:95,target:2,damage:.6}];
 const pick=(a,b,foes)=>choosePair(a,b,{foes,rng:()=>0});
 assert.deepEqual(pick(opts,second,[{hp:1},{hp:1}]).map(p=>p.choice),['a','c']);
 assert.notEqual(pick(opts,second,[{hp:.4},{hp:1}]).map(p=>p.choice).join(','),'a,c');
 const sw={choice:'switch 3',score:999,switchIndex:3},attack={choice:'move 1',score:50};
 assert.equal(pick([sw,attack],[sw,attack],[]).filter(p=>p.switchIndex).length,1);
 const mega={choice:'move 1 mega',score:999,mega:true};
 assert.equal(pick([mega,attack],[mega,attack],[]).filter(p=>p.mega).length,1);
});
test('joint decisions coordinate Protect with an ally spread attack',()=>{
 const left=[{choice:'earthquake',score:20,friendlyFire:130,damage:1.4},{choice:'rock slide',score:90,damage:.8}],right=[{choice:'protect',score:65,protect:true},{choice:'attack',score:70,damage:.5}];
 assert.deepEqual(choosePair(left,right,{rng:()=>0}).map(p=>p.choice),['earthquake','protect']);
});
test('public observations retain revealed moves without consulting opposing movesets',()=>{
 const ai=new ArenaAI({},dex,{}, {difficulty:'hard'});
 ai.observe('|move|p2a: Golem|Earthquake|p1a: Jolteon');
 ai.observe('|-item|p2a: Golem|Choice Scarf');
 const p={species:dex.species.get('Golem'),hp:123,maxhp:301,status:'',boosts:{},toString:()=> 'p2a: Golem',get moveSlots(){throw Error('Hidden moves must not be read');},get item(){throw Error('Hidden item must not be read');}};
 const view=publicBattleView({gameType:'singles',p2:{id:'p2',active:[p]}},'p1');
 const safe=view.p2.active[0];assert.equal(safe.ident,'p2a: Golem');assert.equal(safe.hp,41);assert.equal(safe.maxhp,100);assert.equal(safe.moveSlots,undefined);assert.equal(safe.item,undefined);
 const visible=ai.publicFoe(safe,view.p2);assert.equal(visible.hp,.41);assert.deepEqual(visible.moves.map(m=>m.id),['earthquake']);assert.equal(visible.item,'Choice Scarf');
});
test('hard AI completes singles and doubles matches with the tactical scorer',{timeout:15000},async()=>{
 const set=(species,item,ability,moves)=>({species,item,ability,moves,nature:'Serious',level:100});
 const one=[set('Jolteon','Jolteonite','Volt Absorb',['Thunderbolt','Shadow Ball','Protect']),set('Golem','Leftovers','Sturdy',['Earthquake','Rock Slide','Protect']),set('Cyclizar','Leftovers','Regenerator',['Dragon Claw','Protect'])];
 const two=[set('Blastoise','Blastoisinite','Torrent',['Surf','Ice Beam','Protect']),set('Arcanine','Leftovers','Intimidate',['Flamethrower','Extreme Speed','Protect']),set('Venusaur','Leftovers','Overgrow',['Giga Drain','Sludge Bomb','Protect'])];
 for(const format of ['gen9megaarena','gen9megaarenadoubles']){
  const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
  const a=new ArenaAI(players.p1,dex,stream,{difficulty:'hard',rng:()=>.2}),b=new ArenaAI(players.p2,dex,stream,{difficulty:'normal',rng:()=>.3});
  const tasks=[a.start(),b.start()];let result='';
  const reader=(async()=>{for await(const chunk of players.omniscient){if(/\|win\||\|tie\|/.test(chunk)){result='complete';return;}if(/\|turn\|50\b/.test(chunk)){result='turn-limit';return;}}})();
  try{await players.omniscient.write('>start '+JSON.stringify({formatid:format})+'\n>player p1 '+JSON.stringify({name:'One',team:Teams.pack(one)})+'\n>player p2 '+JSON.stringify({name:'Two',team:Teams.pack(two)}));await Promise.race([reader,...tasks.map(t=>t.then(()=>{if(!result)throw Error('AI exited early')}))]);assert.ok(result,format);}
  finally{await players.omniscient.writeEnd();await Promise.allSettled(tasks);}
 }
});

test('redirection rescues a worthwhile setup that would be unsafe alone, without forcing unsafe pairs',()=>{
 const setup={choice:'quiver dance',score:-85,setup:{move:'quiverdance',hp:1,boost:0,speedBoost:0,bestDamage:.48,immediateKO:false,speedGain:true}};
 const attack={choice:'bug buzz',score:150,damage:.48,target:1};
 const powder={choice:'rage powder',score:5,redirection:{eligible:true,residual:.1,redirectable:.8}};
 const spore={choice:'spore',score:60,status:true,target:2};
 const pick=(q,r)=>choosePair([q,attack],[r,spore],{rng:()=>0,foes:[{hp:1},{hp:1}],level:'normal'}).map(p=>p.choice);
 assert.deepEqual(pick(setup,powder),['quiver dance','rage powder']);
 assert.notEqual(pick(setup,{...powder,redirection:{eligible:false,residual:.9,redirectable:0}})[0],'quiver dance');
 assert.notEqual(pick(setup,{...powder,redirection:{eligible:true,residual:.7,redirectable:.3}})[0],'quiver dance');
 assert.notEqual(pick({...setup,setup:{...setup.setup,boost:3}},powder)[0],'quiver dance');
 assert.notEqual(pick({...setup,setup:{...setup.setup,immediateKO:true}},powder)[0],'quiver dance');
});

test('Cosmic Power is recognized as setup and avoids danger or capped defenses',()=>{const m=move('Cosmic Power'),foe=mon(70),self=mon(80);assert.equal(setupMove(m),true);assert.ok(tacticalScore(m,95,self,foe,{incoming:.1,bestDamage:.2})>tacticalScore(m,95,self,foe,{incoming:.8,bestDamage:.2}));assert.ok(tacticalScore(m,95,{...self,boosts:{def:6,spd:6}},foe,{incoming:.1,bestDamage:.2})<0);});
