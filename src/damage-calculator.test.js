import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';import {makeMod} from './roster.js';import {estimateDamage} from './damage-calculator.js';import {calculatedStats} from './team-builder.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
function mon(name,extra={}){const s=dex.species.get(name);return {level:100,types:s.types,stats:calculatedStats(dex,s,{nature:'Serious'}),hpFraction:1,boosts:{},status:'',ability:'',item:'',...extra};}
test('fixed-roll damage range respects STAB, immunity, boosts and screens',()=>{
 const a=mon('Jolteon'),d=mon('Blastoise'),base=estimateDamage(dex,a,d,'Thunderbolt');
 assert.equal(base.available,true);assert.equal(base.type,2);assert.equal(base.stab,1.5);assert.ok(base.max>base.min&&base.min>0);assert.ok(base.ko>=0&&base.ko<=100);
 const immune=estimateDamage(dex,a,mon('Golem'),'Thunderbolt');assert.equal(immune.max,0);
 assert.ok(estimateDamage(dex,{...a,boosts:{spa:2}},d,'Thunderbolt').min>base.min);
 assert.ok(estimateDamage(dex,a,d,'Thunderbolt',{screens:{lightscreen:true}}).max<base.max);
});
test('custom Mega stats and fixed-hit custom abilities use the custom Dex',()=>{
 const a=mon('Dodrio-Mega',{ability:'Triple Threat'}),d=mon('Blastoise');
 const base=estimateDamage(dex,{...a,ability:''},d,'Drill Peck'),triple=estimateDamage(dex,a,d,'Drill Peck');
 assert.equal(triple.hits,3);assert.ok(triple.max>base.max&&triple.max<base.max*1.3);
 const mega=estimateDamage(dex,mon('Jolteon-Mega'),d,'Thunderbolt');assert.ok(mega.max>estimateDamage(dex,mon('Jolteon'),d,'Thunderbolt').max);
 const petrified=estimateDamage(dex,mon('Blastoise'),mon('Sudowoodo-Mega',{ability:'Petrified Wood'}),'Surf');
 const normal=estimateDamage(dex,mon('Blastoise'),mon('Sudowoodo-Mega'),'Surf');assert.ok(petrified.max<normal.max/2);
});
test('unmodeled variable moves, status moves and conditional abilities do not invent results',()=>{
 assert.equal(estimateDamage(dex,mon('Jolteon'),mon('Blastoise'),'Protect').available,false);
 assert.equal(estimateDamage(dex,mon('Jolteon'),mon('Blastoise'),'Electro Ball').available,false);
 assert.equal(estimateDamage(dex,mon('Jolteon'),mon('Blastoise',{ability:'Premonition'}),'Thunderbolt').available,false);
});
