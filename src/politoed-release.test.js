import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
test('Mega Politoed rain presets are legal',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  const p=builds.find(p=>p.id==='politoedmega');
  assert.equal(p.megaAbility,'Drizzle');assert.equal(p.set.ability,'Drizzle');
  assert.deepEqual(p.set.moves,format==='singles'?['Scald','Ice Beam','Encore','Toxic']:['Muddy Water','Hyper Voice','Helping Hand','Protect']);
  requireValidTeam(Dex,dex,[p.set]);
 }
});
