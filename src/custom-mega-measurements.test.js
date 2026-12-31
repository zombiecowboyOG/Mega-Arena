import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,customMegaMeasurements,makeMod,id} from './roster.js';

test('Every custom Mega has a positive, distinct measurement pair',()=>{
 const keys=Object.keys(customMegaMeasurements);
 assert.equal(keys.length,customMegas.length);
 const names=new Set(customMegas.map(m=>m.base));
 assert.equal(names.size,customMegas.length);
 assert.deepEqual(new Set(keys),names);
 const pairs=new Set();
 for(const m of customMegas){
  const {heightm,weightkg}=customMegaMeasurements[m.base];
  assert.ok(Number.isFinite(heightm)&&heightm>0,m.name+' height');
  assert.ok(Number.isFinite(weightkg)&&weightkg>0,m.name+' weight');
  const pair=JSON.stringify([heightm,weightkg]);
  assert.ok(!pairs.has(pair),m.name+' duplicate measurement pair');
  pairs.add(pair);
  assert.equal(m.heightm,heightm,m.name+' roster height');
  assert.equal(m.weightkg,weightkg,m.name+' roster weight');
 }
});

test('Custom Mega measurements reach every installed simulator form',()=>{
 const {Pokedex}=makeMod(Dex);
 for(const m of customMegas){
  assert.equal(Pokedex[id(m.name)].heightm,m.heightm,m.name+' installed height');
  assert.equal(Pokedex[id(m.name)].weightkg,m.weightkg,m.name+' installed weight');
 }
});
