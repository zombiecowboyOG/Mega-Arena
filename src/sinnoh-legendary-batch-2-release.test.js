import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["dialgamega","dialgaoriginmega","palkiamega","palkiaoriginmega","giratinamega","giratinaoriginmega"];
test('Sinnoh legendary batch two, six forms, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Creation Trio Mega Stones preserve both formes, including Origin item compatibility',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 for(const [name,stone] of [['Dialga','Dialgite'],['Palkia','Palkite'],['Giratina','Giratinite']])for(const base of [name,name+'-Origin']){
  const p=catalog.find(p=>p.id===id(base+'-Mega')),item=dex.items.get(stone);
  assert.equal(item.megaStone[base],base+'-Mega');requireValidTeam(Dex,dex,[p.set]);
  const b=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
  b.setPlayer('p1',{name:'Focus',team:[p.set]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Protect'],level:100}]});
  b.choose('p1','team 1');b.choose('p2','team 1');
  assert.equal(b.p1.active[0].species.id,id(base));assert.equal(b.p1.active[0].canMegaEvo,base+'-Mega');
  b.choose('p1','move 1 mega');b.choose('p2','move 1');
  assert.equal(b.p1.active[0].species.id,id(base+'-Mega'));b.destroy();
 }
});
