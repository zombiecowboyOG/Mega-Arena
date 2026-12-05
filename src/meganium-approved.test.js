import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Meganium retains exact tested sets in both formats',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const expectedS=JSON.parse(readFileSync(new URL('../reports/official-retests/meganium/meganium-singles-solar.json',import.meta.url))).set;
 const expectedD=JSON.parse(readFileSync(new URL('../reports/official-retests/meganium/meganium-doubles-support.json',import.meta.url))).set;
 for(const [catalog,set] of [[singles,expectedS],[doubles,expectedD]]){
  const p=catalog.find(x=>x.id==='meganiummega');
  assert.deepEqual(p.set,set);assert.equal(p.megaAbility,'Mega Sol');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:80,atk:92,def:115,spa:143,spd:115,spe:80});
 }
});
