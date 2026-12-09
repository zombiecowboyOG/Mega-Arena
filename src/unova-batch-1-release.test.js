import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["victinimega","serperiormega","samurottmega","watchogmega","stoutlandmega","liepardmega","simisagemega","simisearmega","simipourmega","musharnamega"];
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
test('Unova first ten custom Megas, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Lookout reveals highest-power damaging move from each current foe and halves damage from the revealed move and boosts ordinary damage against revealed foes',()=>{
 const a=makeCustomAbilities(Dex).lookout;
 const foe1={moveSlots:[{id:'thunderbolt'},{id:'thunder'},{id:'protect'}]},foe2={moveSlots:[{id:'surf'},{id:'hydropump'},{id:'raindance'}]},newFoe={};
 const holder={adjacentFoes:()=>[foe1,foe2]},ctx={dex:Dex,effectState:{},add(){},chainModify:x=>x};
 a.onStart.call(ctx,holder);assert.deepEqual(ctx.effectState.revealed.map(r=>r.move),['thunder','hydropump']);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,foe1,holder,Dex.moves.get('Thunder')),.5);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,foe2,holder,Dex.moves.get('Thunder')),undefined);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,newFoe,holder,Dex.moves.get('Thunder')),undefined);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,foe1,holder,Dex.moves.get('Thunderbolt')),undefined);
 assert.equal(a.onModifyDamage.call(ctx,100,holder,foe1,Dex.moves.get('Knock Off')),1.3);
 assert.equal(a.onModifyDamage.call(ctx,100,holder,newFoe,Dex.moves.get('Knock Off')),undefined);
 holder.adjacentFoes=()=>[foe2];a.onStart.call(ctx,holder);assert.equal(ctx.effectState.revealed.length,1);
});
