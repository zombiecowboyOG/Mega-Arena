import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Dragonite retains exact tested sets in both formats',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const expectedS=JSON.parse(readFileSync(new URL('../reports/official-retests/dragonite/dragonite-singles-bulky-special.json',import.meta.url))).set;
 const expectedD=JSON.parse(readFileSync(new URL('../reports/official-retests/dragonite/dragonite-doubles-special-tailwind.json',import.meta.url))).set;
 for(const [catalog,set] of [[singles,expectedS],[doubles,expectedD]]){
  const p=catalog.find(x=>x.id==='dragonitemega');
  assert.deepEqual(p.set,set);assert.equal(p.megaAbility,'Multiscale');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:91,atk:124,def:115,spa:145,spd:125,spe:100});
 }
});
