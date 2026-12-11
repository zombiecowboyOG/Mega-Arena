import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["rapidashgalarmega","slowbrogalarmega","weezinggalarmega","articunogalarmega","zapdosgalarmega","moltresgalarmega","slowkinggalarmega","darmanitangalarmega","stunfiskgalarmega"];
test('Galar preset preflight checks every slot before building the catalog',()=>{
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
test('Galarian regional forms, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});

test('Galarian regional stones and actual Mega transformations',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex);for(const key of expected){const p=s.find(x=>x.id===key),m=customMegas.find(x=>id(x.name)===key);assert.equal(p.set.species,m.base);const stone=dex.items.get(p.set.item);assert.equal(stone.megaStone[m.base],m.name);const b=new Battle({formatid:'gen9megaarena',seed:[12,34,56,78],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{...p.set,moves:['Protect']}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100}]});b.choose('p1','team 1');b.choose('p2','team 1');b.choose('p1','move 1 mega');b.choose('p2','move 1');assert.equal(b.p1.active[0].species.id,key);assert.equal(b.p1.active[0].ability,id(m.ability));}finally{b.destroy();}}});
test('Galarian Darmanitan Zen is a battle-only state and preserves Mega Evolution',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarena',seed:[12,34,56,78],send:()=>{}},dex);const zen=dex.species.get('Darmanitan-Galar-Zen-Mega');assert.equal(zen.bst,640);assert.equal(zen.bst,Dex.species.get('Darmanitan-Galar-Zen').bst+100);assert.deepEqual(Object.values(zen.baseStats),[105,175,85,45,75,155]);assert.ok(!buildCatalog(Dex,dex).some(p=>p.id==='darmanitangalarzenmega'));try{b.setPlayer('p1',{name:'Focus',team:[{species:'Darmanitan-Galar',ability:'Gorilla Tactics',item:'Darmanitanite',moves:['Protect'],level:100}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100}]});b.choose('p1','team 1');b.choose('p2','team 1');b.choose('p1','move 1 mega');b.choose('p2','move 1');const p=b.p1.active[0];assert.equal(p.species.id,'darmanitangalarmega');p.hp=Math.floor(p.maxhp/2);b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(p.species.id,'darmanitangalarzenmega');assert.deepEqual(p.getTypes(),['Ice','Fire']);assert.equal(p.baseSpecies.id,'darmanitangalarmega');p.hp=Math.floor(p.maxhp/2)+1;b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(p.species.id,'darmanitangalarmega');assert.deepEqual(p.getTypes(),['Ice']);}finally{b.destroy();}});
