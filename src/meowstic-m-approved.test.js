import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved male Meowstic uses exact tested offensive sets without altering the female form',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const expectedS=JSON.parse(readFileSync(new URL('../reports/official-retests/meowstic-m-coverage/meowstic-m-singles-coverage.json',import.meta.url))).set;
 const expectedD=JSON.parse(readFileSync(new URL('../reports/official-retests/meowstic-m/meowstic-m-doubles-offense.json',import.meta.url))).set;
 const female=JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/meowsticfmega.json',import.meta.url))).results;
 for(const [catalog,set,format] of [[singles,expectedS,'singles'],[doubles,expectedD,'doubles']]){
  const p=catalog.find(x=>x.id==='meowsticmmega');
  assert.deepEqual(p.set,set);assert.equal(p.megaAbility,'Trace');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:74,atk:48,def:76,spa:143,spd:101,spe:124});
  assert.deepEqual(catalog.find(x=>x.id==='meowsticfmega').set,female.find(x=>x.format===format).set);
 }
});
