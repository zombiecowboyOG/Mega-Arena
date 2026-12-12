import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id} from './roster.js';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
import {remainingTrainerRows} from './remaining-trainers.generated.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {lateBattleStates} from './late-mega-mechanics.js';
import {infinitePool} from './infinite-royale.js';
test('new roster preserves approved stats, abilities, unique starting forms and legal sets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,catalog);
 assert.equal(new Set(customMegas.map(m=>id(m.name))).size,customMegas.length);
 for(const [base,stone,type,ability,stats,page] of remainingMegaEntries){
  const form=dex.species.get(base+'-Mega');assert.ok(form.exists,base);assert.deepEqual(Object.values(form.baseStats),stats,base);assert.equal(form.abilities[0],ability,base);
  const p=catalog.find(p=>p.id===form.id),q=doubles.find(p=>p.id===form.id);
  if(lateBattleStates.has(base)){assert.equal(p,undefined,base+' must not receive separate unlock');continue;}
  assert.ok(p&&q,base);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],base);assert.deepEqual(validateTeam(Dex,dex,[q.set]),[],base);
 }
 const assigned=new Set(infinitePool().map(t=>t.preferredMega));for(const [mega] of remainingTrainerRows)assert.ok(assigned.has(mega),mega);
});
