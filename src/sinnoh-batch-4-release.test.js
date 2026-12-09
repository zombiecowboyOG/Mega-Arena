import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["weavilemega","magnezonemega","lickilickymega","rhyperiormega","tangrowthmega","electiviremega","magmortarmega","togekissmega","yanmegamega","leafeonmega"];
test('Sinnoh fourth ten species, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Restored Wish and added Hurricane are legal Mega moves',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 for(const [key,move] of [['lickilickymega','Wish'],['yanmegamega','Hurricane']]){
  const p=catalog.find(p=>p.id===key);assert.ok(p.set.moves.includes(move));requireValidTeam(Dex,dex,[p.set]);
 }
});

test('Restored Grassy Pelt raises Defense only during Grassy Terrain',()=>{
 const a=makeCustomAbilities(Dex).grassypelt;
 for(const terrain of ['grassyterrain','electricterrain','']){
  const context={field:{isTerrain:id=>terrain===id},chainModify:n=>n};
  assert.equal(a.onModifyDef.call(context,100,{}),terrain==='grassyterrain'?1.5:undefined);
 }
});
