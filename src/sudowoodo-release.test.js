import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeCustomAbilities} from './abilities.js';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
test('Petrified Wood reduces only incoming Fire and Water attack damage',()=>{
 const a=makeCustomAbilities(Dex).petrifiedwood,logs=[];
 const ctx={chainModify:n=>n,add:(...args)=>logs.push(args)};
 for(const category of ['Physical','Special'])for(const type of ['Fire','Water','Grass','Rock','Ice','Fighting']){
  assert.equal(a.onSourceModifyDamage.call(ctx,100,{}, {},{type,category}),['Fire','Water'].includes(type)?0.5:undefined);
 }
 assert.equal(a.onSourceModifyDamage.call(ctx,100,{}, {},{type:'Fire',category:'Status'}),undefined);
 assert.equal(logs.length,4);
});
test('Sudowoodo and approved Azumarill presets remain legal',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  const p=builds.find(p=>p.id==='sudowoodomega'),a=builds.find(p=>p.id==='azumarillmega');
  assert.equal(p.megaAbility,'Petrified Wood');
  assert.deepEqual(p.set.moves,format==='singles'?['Stone Edge','Horn Leech','Earthquake','Sucker Punch']:['Rock Slide','Horn Leech','High Horsepower','Protect']);
  assert.deepEqual(a.set.moves,['Liquidation','Play Rough','Aqua Jet',format==='singles'?'Knock Off':'Protect']);
  requireValidTeam(Dex,dex,[p.set]);requireValidTeam(Dex,dex,[a.set]);
 }
});
