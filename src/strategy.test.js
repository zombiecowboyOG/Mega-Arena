import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {hazardCost,hazardValue,statusBlocked,setupValue,strategicMoveScore,trickRoomEdge} from './strategy.js';
import {choosePair} from './tactics.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),m=n=>dex.moves.get(n);
const mon=(spe=100,hp=1,extra={})=>({types:['Normal'],baseStats:{hp:90,spe,atk:100,spa:100,def:85,spd:85},hp,boosts:{},...extra});
test('hazard layer valuation is format-aware and switching accounts for entry damage',()=>{
 const c={foeRemaining:6,foeConditions:{spikes:{layers:1}}};
 assert.ok(hazardValue(m('Spikes'),c)>0);
 assert.ok(hazardValue(m('Spikes'),{...c,doubles:true})<hazardValue(m('Spikes'),c));
 assert.ok(hazardValue(m('Spikes'),{...c,foeConditions:{spikes:{layers:3}}})<0);
 const field={stealthrock:{},spikes:{layers:3}};
 assert.equal(hazardCost(dex,{types:['Fire','Flying']},field),.5);
 assert.equal(hazardCost(dex,{types:['Fire','Flying'],ability:'Magic Guard'},field),0);
 assert.equal(hazardCost(dex,{types:['Normal'],item:'Heavy-Duty Boots'},field),0);
 assert.equal(hazardCost(dex,{types:['Normal']},field),.375);
});
test('status attempts respect terrain, powder immunity, substitute, Prankster and revealed abilities',()=>{
 for(const f of [mon(100,1,{types:['Grass']}),mon(100,1,{item:'Safety Goggles'}),mon(100,1,{ability:'Overcoat'}),mon(100,1,{substitute:true}),mon(100,1,{ability:'Insomnia'})])assert.equal(statusBlocked(m('Spore'),f),true);
 assert.equal(statusBlocked(m('Spore'),mon(100,1,{grounded:true}),{terrain:'electricterrain'}),true);
 assert.equal(statusBlocked(m('Will-O-Wisp'),mon(100,1,{types:['Dark']}),{ability:'Prankster'}),true);
 assert.equal(statusBlocked(m('Toxic'),mon(100,1,{types:['Steel']}),{ability:'Corrosion'}),false);
 assert.equal(statusBlocked(m('Spore'),mon()),false);
});
test('setup is valuable against safe opponents but not against imminent KO or redundant boosts',()=>{
 const q=m('Quiver Dance'),self=mon(110),foe=mon(125),ctx={incoming:.1,bestDamage:.4,speedDisadvantage:true};
 assert.ok(setupValue(q,self,foe,ctx)>100);
 assert.ok(setupValue(q,self,foe,{...ctx,incoming:1})<0);
 assert.ok(setupValue(q,mon(110,1,{boosts:{spa:5,spd:5,spe:5}}),foe,ctx)<0);
 assert.ok(setupValue(q,self,mon(30,.2),ctx)<0);
});
test('screens, speed control, setup denial, recovery and pivot scores adapt to board',()=>{
 const self=mon(60),foe=mon(120,1,{lastMoveCategory:'Status',boosts:{atk:3},lastMove:'Swords Dance'}),ctx={difficulty:'hard',incoming:.2,doubles:true,foeRemaining:4,ownConditions:{},foeConditions:{},hasBench:true};
 const score=(name,c=ctx,f=foe,s=self)=>strategicMoveScore(m(name),12,s,f,c);
 assert.ok(score('Reflect')>score('Reflect',{...ctx,ownConditions:{reflect:{}}}));
 assert.ok(score('Tailwind',{...ctx,speedDisadvantage:true})>score('Tailwind',{...ctx,trickRoom:true,speedDisadvantage:true}));
 assert.equal(trickRoomEdge([self,mon(40)],[foe,mon(100)]),1);
 assert.ok(score('Trick Room',{...ctx,trickRoomAdvantage:1})>score('Trick Room',{...ctx,trickRoomAdvantage:-1}));
 assert.ok(score('Haze')>score('Haze',ctx,mon()));
 assert.ok(score('Encore')>score('Encore',ctx,{...foe,encore:true}));
 assert.ok(score('Recover',ctx,foe,mon(60,.35))>score('Recover'));
 assert.ok(score('U-turn',{...ctx,switchGain:100})>score('U-turn',{...ctx,switchGain:0}));
});
test('Fake Out supports a threatening partner setup and avoids wasting two flinches on one target',()=>{
 const fake={choice:'fake out',score:30,target:1,damage:.1,flinch:{target:1,threat:.55}};
 const setup={choice:'quiver dance',score:-90,setup:{move:'quiverdance',hp:1,incoming:.6,boost:0,speedBoost:0,bestDamage:.4,immediateKO:false,speedGain:true}};
 const atk={choice:'attack',score:110,target:2,damage:.4};
 assert.deepEqual(choosePair([fake],[setup,atk],{rng:()=>0,level:'hard',foes:[{hp:1},{hp:1}]}).map(p=>p.choice),['fake out','quiver dance']);
 assert.notEqual(choosePair([fake],[{...fake,choice:'second fake'},atk],{rng:()=>0,foes:[{hp:1},{hp:1}]} )[1].choice,'second fake');
});
