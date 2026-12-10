import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["lilligantmega","basculinmega","basculinbluestripedmega","krookodilemega","maractusmega","crustlemega","sigilyphmega","cofagrigusmega","carracostamega","archeopsmega"];
test('Unova preset preflight checks every slot before building the catalog',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),issues=[];
 for(const key of expected){
  const m=customMegas.find(m=>id(m.name)===key),base=Dex.species.get(m.base),pool=poolFor(Dex,base),p=johtoBatchPresets[key];
  for(const format of ['singles','doubles'])for(const [i,choices] of p[format].entries()){
   const options=Array.isArray(choices)?choices:[choices];
   if(!options.some(name=>{const move=dex.moves.get(name);return move.exists&&pool.has(move.id)&&(!move.isNonstandard||['Past','Unobtainable'].includes(move.isNonstandard));}))issues.push({key,format,slot:i+1,choices:options});
  }
 }
 assert.deepEqual(issues,[]);
});
test('Unova third batch, valid builds and +100 BST, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Falter reduces both attacking stats at half HP or below',()=>{
 const a=makeCustomAbilities(Dex).falter,ctx={chainModify:x=>x};
 for(const hook of [a.onModifyAtk,a.onModifySpA]){assert.equal(hook.call(ctx,100,{hp:49,maxhp:100}),.75);assert.equal(hook.call(ctx,100,{hp:50,maxhp:100}),.75);assert.equal(hook.call(ctx,100,{hp:51,maxhp:100}),undefined);}
});
test('Basculinite maps both stripes to distinct Megas',()=>{
 const mod=makeMod(Dex);assert.deepEqual(mod.Items.basculinite.megaStone,{Basculin:'Basculin-Mega','Basculin-Blue-Striped':'Basculin-Blue-Striped-Mega'});assert.notEqual(mod.Pokedex.basculinmega.abilities[0],mod.Pokedex.basculinbluestripedmega.abilities[0]);
});
