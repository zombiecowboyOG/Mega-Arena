import {publicBattleView} from './ai-public-state.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {conditionalPower,hitChance,finishValue,attackBlocked,usefulSwitch} from './ai-combat.js';
import {ArenaAI,estimateAttack,scoreAction} from './arena-ai.js';
import {choosePair} from './tactics.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),m=name=>dex.moves.get(name),s=name=>dex.species.get(name);
const foe=(name,extra={})=>({...s(name),hp:1,moves:[],boosts:{},grounded:true,...extra});
test('variable base power reflects HP, speed, weight, boosts, held items and status',()=>{
 const form=s('Jolteon'),slow=foe('Snorlax'),fast=foe('Deoxys-Speed');
 assert.equal(conditionalPower(m('Water Spout'),form,slow,{hp:.2}),30);
 assert.equal(conditionalPower(m('Reversal'),form,slow,{hp:.02}),200);
 assert.equal(conditionalPower(m('Stored Power'),form,slow,{boosts:{spa:2,spe:2,def:-1}}),100);
 assert.ok(conditionalPower(m('Electro Ball'),form,slow)>conditionalPower(m('Electro Ball'),form,fast));
 assert.ok(conditionalPower(m('Gyro Ball'),form,fast)>conditionalPower(m('Gyro Ball'),form,slow));
 assert.equal(conditionalPower(m('Grass Knot'),form,slow),120);
 assert.equal(conditionalPower(m('Acrobatics'),form,slow,{item:''}),110);
 assert.equal(conditionalPower(m('Acrobatics'),form,slow,{item:'Leftovers'}),55);
 assert.equal(conditionalPower(m('Hex'),form,foe('Snorlax',{status:'brn'})),130);
 assert.equal(conditionalPower(m('Knock Off'),form,slow),65);
 assert.equal(conditionalPower(m('Knock Off'),form,foe('Snorlax',{itemKnown:true,item:'Leftovers'})),97.5);
});
test('accuracy, immunities and reliable finishes account for public field and ability information',()=>{
 const form=s('Jolteon'),f=foe('Blastoise'),ctx={difficulty:'hard',ability:'Volt Absorb',hp:1};
 assert.equal(hitChance(m('Thunder'),form,f,{weather:'raindance'}),1);
 assert.equal(hitChance(m('Thunder'),form,f,{weather:'sunnyday'}),.5);
 assert.ok(hitChance(m('Thunder'),form,f,{ability:'Compound Eyes'})>hitChance(m('Thunder'),form,f));
 assert.ok(hitChance(m('Thunder'),form,{...f,boosts:{evasion:2}},ctx)<hitChance(m('Thunder'),form,f,ctx));
 assert.equal(attackBlocked(m('Thunderbolt'),{...f,ability:'Volt Absorb'},ctx),false); // abilityFactor resolves absorption.
 assert.equal(estimateAttack(dex,m('Thunderbolt'),form,{...f,ability:'Volt Absorb'},ctx),0);
 assert.equal(estimateAttack(dex,m('Quick Attack'),form,f,{...ctx,terrain:'psychicterrain'}),0);
 const near={...f,hp:.15};const self={...form,hp:.6};
 assert.ok(finishValue(m('Thunderbolt'),.4,self,near,{...ctx,incoming:.6})>finishValue(m('Thunder'),.4,self,near,{...ctx,incoming:.6}));
 assert.ok(finishValue(m('Thunderbolt'),1.2,self,f,ctx)>finishValue(m('Thunderbolt'),1.2,self,{...f,item:'Focus Sash'},ctx));
});
test('field-aware estimates and switching avoid throwing away a reliable KO',()=>{
 const form=s('Gengar'),f=foe('Blastoise'),ctx={difficulty:'hard',ability:'Cursed Body',hp:1,boosts:{},dynamicAware:true};
 assert.ok(estimateAttack(dex,m('Shadow Ball'),form,f,{...ctx,lunarField:true})>estimateAttack(dex,m('Shadow Ball'),form,f,ctx));
 assert.ok(estimateAttack(dex,m('Weather Ball'),form,foe('Venusaur'),{...ctx,weather:'sunnyday'})>estimateAttack(dex,m('Weather Ball'),form,foe('Venusaur'),ctx));
 const choice={gain:80,currentHP:.4,incoming:.5,bestScore:20,difficulty:'hard'};
 assert.equal(usefulSwitch(choice),true);assert.equal(usefulSwitch({...choice,canFinishFirst:true}),false);assert.equal(usefulSwitch({...choice,boosts:{spa:3}}),false);
});
test('spread damage is coordinated by target, not only total damage',()=>{
 const a={choice:'spread',score:100,damage:1.2,damageByTarget:[.6,.6]};
 const b={choice:'attack 1',score:70,target:1,damage:.5},c={choice:'attack 2',score:80,target:2,damage:.5};
 assert.deepEqual(choosePair([a],[b,c],{rng:()=>0,foes:[{hp:1},{hp:.4}]}).map(x=>x.choice),['spread','attack 1']);
});
test('revealed abilities follow positions and public type changes are tracked without hidden sets',()=>{
 const ai=new ArenaAI({},dex,{}, {difficulty:'hard'});
 ai.observe('|-ability|p4a: Golem|Sturdy');ai.observe('|move|p4a: Golem|Earthquake|p1a: Jolteon');
 ai.observe('|-start|p4a: Golem|typechange|Ghost');
 const p={species:s('Golem'),hp:100,maxhp:200,status:'',boosts:{},toString:()=> 'p4b: Golem',get item(){throw Error('hidden item');},get ability(){throw Error('hidden ability');},get moveSlots(){throw Error('hidden moves');}};
 // Exercise the production privacy adapter before entering the scorer.
 // The revealed identity moves from position a to b; its observation history follows it.
 const view=publicBattleView({gameType:'doubles',p4:{id:'p4',active:[null,p]}},'p1');
 const safe=view.p4.active[1];assert.equal(safe.ident,'p4b: Golem');
 const visible=ai.publicFoe(safe,view.p4);
 assert.deepEqual(visible.types,['Ghost']);assert.equal(visible.ability,'sturdy');assert.deepEqual(visible.moves.map(x=>x.id),['earthquake']);
 ai.observe('|switch|p4b: Golem|Golem, L100|50/100');
 assert.deepEqual(ai.publicFoe(safe,view.p4).types,s('Golem').types);assert.equal(ai.publicFoe(safe,view.p4).lastMove,'');
});
test('hard Mega timing preserves a safe base form against a clearly dangerous transformation',()=>{
 const ai=new ArenaAI({},dex,{}, {difficulty:'hard'});
 const p={details:'Gyarados, L100',item:'Gyaradosite',ability:'Intimidate',condition:'50/100',moves:['Waterfall']};
 const r={canMegaEvo:'Gyarados-Mega',moves:[{id:'waterfall'}]};
 // Isolate the timing policy; actual incoming estimates are independently tested.
 ai.contextFor=(form)=>({hp:.5,incoming:form.id==='gyaradosmega'?.8:.1,self:{baseStats:form.baseStats,hp:.5},ability:'Intimidate',difficulty:'hard'});
 const foes=[foe('Breloom')];assert.equal(ai.megaTiming(p,r,{activeTurns:1},foes,{},'p2','p1',[p]),false);
 assert.equal(ai.megaTiming(p,r,{activeTurns:2},foes,{},'p2','p1',[p]),true);
});
