import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["decidueyemega","incineroarmega","primarinamega","toucannonmega","gumshoosmega","vikavoltmega"];
test('Alola preset preflight checks every slot before building the catalog',()=>{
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
test('Alola first batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});

import {complementaryTeam} from './team-modes.js';
test('Approved Gourgeist Super doubles build and Trick Room lineup',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s),p=d.find(x=>x.id==='gourgeistsupermega');assert.deepEqual(p.set.moves,['Power Whip','Poltergeist','Trick Room','Protect']);assert.equal(p.set.nature,'Brave');assert.equal(p.set.ivs.spe,0);assert.deepEqual(p.set.evs,{hp:252,atk:252,spd:4});const team=requireValidTeam(Dex,dex,complementaryTeam(dex,d,'gourgeistsupermega',6,()=>0,'doubles'));assert.deepEqual(team.map(x=>x.species),['Gourgeist-Super','Cresselia','Hariyama','Torkoal','Rhyperior','Amoonguss']);assert.deepEqual(s.find(x=>x.id==='gourgeistsupermega').set.moves,['Seed Bomb','Will-O-Wisp','Leech Seed','Synthesis']);});
