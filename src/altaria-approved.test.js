import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Altaria retains exact tested sets in both formats',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const expectedS=JSON.parse(readFileSync(new URL('../reports/official-retests/altaria/altaria-singles-special.json',import.meta.url))).set;
 const expectedD=JSON.parse(readFileSync(new URL('../reports/official-retests/altaria/altaria-doubles-special.json',import.meta.url))).set;
 for(const [catalog,set] of [[singles,expectedS],[doubles,expectedD]]){
  const p=catalog.find(x=>x.id==='altariamega');
  assert.deepEqual(p.set,set);assert.equal(p.megaAbility,'Pixilate');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:75,atk:110,def:110,spa:110,spd:105,spe:80});
 }
});
