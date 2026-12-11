import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["diggersbymega","talonflamemega","vivillonmega","florgesmega","gogoatmega","pangoromega","furfroumega"];
test('Kalos preset preflight checks every slot before building the catalog',()=>{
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
test('Kalos first batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Kalos baseline abilities and Gogoat Head Smash match the approved document',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);const abilities={diggersbymega:'Huge Power',talonflamemega:'Gale Wings',vivillonmega:'Tinted Lens',florgesmega:'Flower Veil',gogoatmega:'Rock Head',pangoromega:'Tough Claws',furfroumega:'Fur Coat'};for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const [key,ability] of Object.entries(abilities)){const p=catalog.find(x=>x.id===key);assert.equal(p.megaAbility,ability,key);if(key==='gogoatmega')assert.ok(p.set.moves.includes('Head Smash'));}});

test('Furfrou uses only legal Normal STAB without granting Body Slam',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);for(const catalog of [singles,doublesCatalog(Dex,dex,singles)]){const p=catalog.find(x=>x.id==='furfroumega');assert.ok(['Headbutt','Return','Retaliate','Facade'].includes(p.set.moves[0]));requireValidTeam(Dex,dex,[p.set]);}});

test('Approved Diggersby and Furfrou retest presets are installed',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);const a=singles.find(x=>x.id==='diggersbymega'),b=doubles.find(x=>x.id==='diggersbymega'),c=singles.find(x=>x.id==='furfroumega'),d=doubles.find(x=>x.id==='furfroumega');assert.deepEqual(a.set.evs,{hp:252,atk:252,spd:4});assert.deepEqual(a.set.moves,['Earthquake','Quick Attack','Return','Swords Dance']);assert.deepEqual(b.set.evs,{atk:252,spe:252,hp:4});assert.equal(c.set.nature,'Careful');assert.equal(d.set.nature,'Adamant');assert.deepEqual(d.set.evs,{hp:252,atk:252,spd:4});});
