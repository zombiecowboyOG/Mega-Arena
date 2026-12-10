import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["haxorusmega","bearticmega","cryogonalmega","accelgormega","stunfiskmega","mienshaomega","druddigonmega","bouffalantmega","braviarymega","mandibuzzmega"];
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
test('Unova sixth batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Klinklang approved doubles preset preserves singles and uses bulk and paralysis',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),s=singles.find(p=>p.id==='klinklangmega'),d=doublesCatalog(Dex,dex,singles).find(p=>p.id==='klinklangmega');assert.ok(s.set.moves.includes('Shift Gear'));assert.deepEqual(d.set.moves,['Thunder Wave','Gear Grind','Wild Charge','Protect']);assert.deepEqual(d.set.evs,{hp:252,atk:252,spd:4});assert.equal(d.megaAbility,'Levitate');requireValidTeam(Dex,dex,[d.set]);});
test('Whiplash boosts original contact moves once, removes contact, preserves crash and leaves other moves unchanged',()=>{const a=makeCustomAbilities(Dex).whiplash,ctx={chainModify:x=>x};const m={category:'Physical',flags:{contact:1,protect:1},hasCrashDamage:true};a.onModifyMove(m);assert.equal(m.flags.contact,undefined);assert.equal(m.flags.protect,1);assert.equal(m.hasCrashDamage,true);assert.deepEqual(a.onBasePower.call(ctx,100,null,null,m),[4915,4096]);const other={category:'Special',flags:{protect:1}};a.onModifyMove(other);assert.equal(a.onBasePower.call(ctx,100,null,null,other),undefined);const status={category:'Status',flags:{contact:1}};a.onModifyMove(status);assert.equal(status.flags.contact,1);assert.equal(a.onBasePower.call(ctx,100,null,null,status),undefined);});

test('All ten approved Unova sixth batch abilities, types and updated Braviary presets are installed',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const approved={haxorusmega:'Mold Breaker',bearticmega:'Thick Fat',cryogonalmega:'Snow Warning',accelgormega:'Shell Armor',stunfiskmega:'Storm Drain',mienshaomega:'Whiplash',druddigonmega:'Rough Skin',bouffalantmega:'Rock Head',braviarymega:'Defiant',mandibuzzmega:'Stamina'};
 for(const catalog of [singles,doubles])for(const [key,ability] of Object.entries(approved)){
  const p=catalog.find(x=>x.id===key);assert.equal(p.megaAbility,ability,key);
  assert.equal(dex.species.get(p.label).abilities[0],ability,key);
  if(key==='braviarymega')assert.deepEqual(dex.species.get(p.label).types,['Fighting','Flying']);
 }
 assert.deepEqual(singles.find(p=>p.id==='braviarymega').set.moves,['Brave Bird','Close Combat','U-turn','Roost']);
 assert.deepEqual(doubles.find(p=>p.id==='braviarymega').set.moves,['Brave Bird','Close Combat','Tailwind','Protect']);
});
