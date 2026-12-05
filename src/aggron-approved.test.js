import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Aggron retains exact tested sets in both formats',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const expectedS=JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/aggronmega.json',import.meta.url))).results.find(r=>r.format==='singles').set;
 const expectedD=JSON.parse(readFileSync(new URL('../reports/official-retests/aggron/aggron-doubles-bulk.json',import.meta.url))).set;
 for(const [catalog,set] of [[singles,expectedS],[doubles,expectedD]]){
  const p=catalog.find(x=>x.id==='aggronmega');
  assert.deepEqual(p.set,set);assert.equal(p.megaAbility,'Filter');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:70,atk:140,def:230,spa:60,spd:80,spe:50});
 }
});
