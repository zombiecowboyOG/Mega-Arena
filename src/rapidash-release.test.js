import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Kanto Mega Rapidash is released with the canonical stats, ability and unchanged move access',()=>{
 const m=customMegas.find(x=>x.base==='Rapidash');assert.ok(m);
 assert.deepEqual(m.types,['Fire','Fairy']);assert.equal(m.ability,'Magic Guard');
 assert.deepEqual(m.stats,{hp:65,atk:130,def:80,spa:100,spd:95,spe:130});
 assert.deepEqual(m.addedMoves,[]);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('Rapidash-Mega');assert.deepEqual(form.baseStats,m.stats);
 assert.equal(form.requiredItem,'Rapidashite');assert.equal(form.abilities[0],'Magic Guard');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name==='Rapidash-Mega'));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const pool=poolFor(Dex,Dex.species.get('Rapidash'));
 const fairy=pool.has('playrough');
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='rapidashmega');assert.ok(p);assert.equal(p.megaAbility,'Magic Guard');
  assert.equal(p.set.item,'Rapidashite');assert.equal(p.set.ability,'Flash Fire');assert.equal(p.set.nature,'Jolly');
  assert.deepEqual(p.set.evs,{atk:252,spe:252,spd:4});
  assert.deepEqual(p.set.moves,fairy?(format==='doubles'?['Flare Blitz','Play Rough','Wild Charge','Protect']:['Flare Blitz','Play Rough','Wild Charge','High Horsepower']):(format==='doubles'?['Flare Blitz','High Horsepower','Wild Charge','Protect']:['Flare Blitz','High Horsepower','Wild Charge','Morning Sun']));
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  const team=complementaryTeam(dex,catalog,'rapidashmega',6,()=>.3,format);assert.deepEqual(validateTeam(Dex,dex,team),[]);
  console.log('RAPIDASH_PRESET '+JSON.stringify({format,set:p.set}));
 }
});
