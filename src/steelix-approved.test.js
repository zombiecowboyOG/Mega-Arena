import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {readFileSync} from 'node:fs';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {chooseLeads} from './arena-ai.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Steelix retains original Singles and revised Doubles sets and leads with Tyranitar',()=>{
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const baseline=JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/47543266470/steelixmega.json',import.meta.url))).results;
 const expected=JSON.parse(readFileSync(new URL('../reports/official-retests/steelix/steelix-sand-lead.json',import.meta.url)));
 for(const [catalog,format] of [[singles,'singles'],[doubles,'doubles']]){
  const p=catalog.find(x=>x.id==='steelixmega');assert.deepEqual(p.set,format==='singles'?baseline.find(r=>r.format===format).set:expected.set);
  assert.equal(p.megaAbility,'Sand Force');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(dex.species.get(p.label).baseStats,{hp:75,atk:125,def:230,spa:55,spd:95,spe:30});
 }
 for(const roll of [.1,.5,.9]){
  const team=complementaryTeam(dex,doubles,'steelixmega',6,()=>roll,'doubles');
  assert.deepEqual(validateTeam(Dex,dex,team),[]);assert.deepEqual(team[1],expected.focusTeamSets[0][1]);
  const party=team.map(p=>({...p,details:p.species+', L100',ident:'p1: '+p.species,condition:'100/100',hp:100,maxhp:100}));
  for(const difficulty of ['normal','hard'])assert.deepEqual(chooseLeads(dex,party,['Golem','Salamence','Pidgeot'],{doubles:true,difficulty}),[1,2]);
 }
});
