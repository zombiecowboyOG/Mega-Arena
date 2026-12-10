import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["tornadusmega","tornadustherianmega","thundurusmega","thundurustherianmega","landorusmega","landorustherianmega"];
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
test('Unova eighth batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Forces of Nature shared stones preserve each starting form',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);for(const family of ['Tornadus','Thundurus','Landorus']){const stone=dex.items.get(family+'ite');assert.deepEqual(stone.megaStone,{[family]:family+'-Mega',[family+'-Therian']:family+'-Therian-Mega'});for(const form of [family,family+'-Therian']){const p=catalog.find(x=>x.id===id(form+'-Mega'));assert.ok(p,form);assert.equal(p.set.species,form);assert.equal(p.set.item,family+'ite');requireValidTeam(Dex,dex,[p.set]);}}assert.ok(customMegas.find(x=>x.base==='Tornadus-Therian').addedMoves.includes('Drill Peck'));});

test('Approved Forces of Nature abilities and Heatmor revised special stats are installed',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);const abilities={tornadusmega:'Drizzle',tornadustherianmega:'Wind Rider',thundurusmega:'Lightning Rod',thundurustherianmega:'Volt Absorb',landorusmega:'Sand Stream',landorustherianmega:'Intimidate',heatmormega:'Sheer Force'};for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const [key,ability] of Object.entries(abilities)){const p=catalog.find(x=>x.id===key);assert.equal(p.megaAbility,ability,key);assert.equal(dex.species.get(p.label).abilities[0],ability,key);if(key==='heatmormega'){assert.deepEqual(Object.values(dex.species.get(p.label).baseStats),[85,112,96,145,86,60]);assert.ok(p.set.moves.includes('Earth Power'));assert.ok(p.set.moves.includes('Flamethrower'));}}});
