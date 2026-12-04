import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {chooseLeads} from './arena-ai.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Venomoth retains Singles coverage and leads with first teammate in Doubles',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const [catalog,moves] of [[s,['Quiver Dance','Sleep Powder','Bug Buzz','Sludge Bomb']],[d,['Protect','Sleep Powder','Bug Buzz','Quiver Dance']]]){
  const p=catalog.find(x=>x.id==='venomothmega');
  assert.deepEqual(p.set.moves,moves);assert.equal(p.set.nature,'Timid');
  assert.deepEqual(p.set.evs,{spa:252,spe:252,spd:4});
  assert.equal(p.megaAbility,'Tinted Lens');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get('Venomoth-Mega').baseStats,{hp:70,atk:70,def:75,spa:125,spd:90,spe:120});
 }
 for(const roll of [.1,.5,.9]){
  const team=complementaryTeam(dex,d,'venomothmega',6,()=>roll,'doubles');
  assert.deepEqual(validateTeam(Dex,dex,team),[]);
  const party=team.map(p=>({...p,details:p.species+', L100',ident:'p1: '+p.species,condition:'100/100',hp:100,maxhp:100}));
  for(const difficulty of ['normal','hard'])assert.deepEqual(chooseLeads(dex,party,['Golem','Salamence','Pidgeot'],{doubles:true,difficulty}),[1,2]);
 }
});
