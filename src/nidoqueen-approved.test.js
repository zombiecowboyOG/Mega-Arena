import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Nidoqueen singles offense and unchanged doubles defense',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const [catalog,moves,nature,evs] of [[s,['Earth Power','Sludge Wave','Stealth Rock','Ice Beam'],'Modest',{hp:252,spa:252,spd:4}],[d,['Earth Power','Sludge Bomb','Protect','Helping Hand'],'Bold',{hp:252,def:252,spd:4}]]){
  const p=catalog.find(x=>x.id==='nidoqueenmega');
  assert.deepEqual(p.set.moves,moves);assert.equal(p.set.nature,nature);assert.deepEqual(p.set.evs,evs);
  assert.equal(p.megaAbility,'Friend Guard');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
 }
});
