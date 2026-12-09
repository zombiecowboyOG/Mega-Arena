import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["glaceonmega","gliscormega","mamoswinemega","porygonzmega","probopassmega","dusknoirmega","rotommega","rotomheatmega","rotomwashmega","rotomfrostmega","rotomfanmega","rotommowmega"];
test('Sinnoh fifth seven species, twelve forms, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Rotomite preserves all appliance forms and Overclock resets upon entry',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),stone=dex.items.get('Rotomite');
 for(const base of ['Rotom','Rotom-Heat','Rotom-Wash','Rotom-Frost','Rotom-Fan','Rotom-Mow']){
  assert.equal(stone.megaStone[base],base+'-Mega');
  const p=catalog.find(p=>p.id===id(base+'-Mega'));assert.equal(p.set.species,base);requireValidTeam(Dex,dex,[p.set]);
 }
 const a=makeCustomAbilities(Dex).overclock,ctx={effectState:{},add(){}};
 a.onStart.call(ctx);assert.equal(a.onModifyPriority.call(ctx,0,null,null,{category:'Status'}),undefined);assert.equal(a.onModifyPriority.call(ctx,0,null,null,{category:'Special'}),1);
 a.onAfterMove.call(ctx,{},null,{category:'Status'});assert.equal(a.onModifyPriority.call(ctx,0,null,null,{category:'Special'}),1);
 a.onAfterMove.call(ctx,{},null,{category:'Special'});assert.equal(a.onModifyPriority.call(ctx,0,null,null,{category:'Special'}),undefined);
 a.onStart.call(ctx);assert.equal(a.onModifyPriority.call(ctx,0,null,null,{category:'Special'}),1);
});
