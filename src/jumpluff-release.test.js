import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
test('Mega Jumpluff Wind Rider presets are legal',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  const p=builds.find(p=>p.id==='jumpluffmega');
  assert.equal(p.megaAbility,'Wind Rider');assert.equal(p.set.ability,'Infiltrator');
  assert.deepEqual(p.set.moves,format==='singles'?['Seed Bomb','Aerial Ace','Swords Dance','Strength Sap']:['Seed Bomb','Tailwind','Sleep Powder','Protect']);
  requireValidTeam(Dex,dex,[p.set]);
 }
});
