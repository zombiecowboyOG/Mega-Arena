import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["garbodormega","zoroarkmega","cinccinomega","gothitellemega","reuniclusmega","swannamega","vanilluxemega","sawsbuckmega","sawsbucksummermega","sawsbuckautumnmega","sawsbuckwintermega"];
test('Unova preset preflight checks every slot before building the catalog',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),issues=[];
 for(const key of expected){
  const m=customMegas.find(m=>id(m.name)===key),base=dex.species.get(m.base),pool=poolFor(Dex,base),p=johtoBatchPresets[key];
  for(const format of ['singles','doubles'])for(const [i,choices] of p[format].entries()){
   const options=Array.isArray(choices)?choices:[choices];
   if(!options.some(name=>{const move=dex.moves.get(name);return move.exists&&pool.has(move.id)&&(!move.isNonstandard||['Past','Unobtainable'].includes(move.isNonstandard));}))issues.push({key,format,slot:i+1,choices:options});
  }
 }
 assert.deepEqual(issues,[]);
});
test('Unova fourth batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Shared Sawsbuckite resolves four independent seasonal forms',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),stone=dex.items.get('Sawsbuckite');
 for(const form of ['Sawsbuck','Sawsbuck-Summer','Sawsbuck-Autumn','Sawsbuck-Winter']){assert.equal(stone.megaStone[form],form+'-Mega');assert.ok(dex.species.get(form).exists);assert.equal(dex.species.get(form+'-Mega').bst,575);}
});
