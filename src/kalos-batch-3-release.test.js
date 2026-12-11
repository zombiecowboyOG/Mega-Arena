import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["sylveonmega","dedennemega","carbinkmega","goodramega","klefkimega","trevenantmega","avaluggmega","noivernmega"];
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
test('Kalos third batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Healer’s Bond transfers half actual self-healing only, including draining moves and its own Wish',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarenadoubles',seed:[21,32,43,54],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{species:'Sylveon',ability:'Pixilate',item:'Sylveonite',moves:['Draining Kiss','Wish','Protect'],level:100},{species:'Blissey',ability:'Natural Cure',moves:['Splash'],level:100}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100},{species:'Steelix',ability:'Sturdy',moves:['Amnesia'],level:100}]});b.choose('p1','team 12');b.choose('p2','team 12');b.choose('p1','move 3 mega, move 1');b.choose('p2','move 1, move 1');const [s,ally]=b.p1.active;s.setAbility("Healer's Bond",s,b.dex.abilities.get('healersbond'));assert.equal(s.ability,'healersbond');s.hp=s.maxhp-30;ally.hp=ally.maxhp-100;let before=ally.hp;b.heal(100,s,s,b.dex.moves.get('Recover'));assert.equal(s.hp,s.maxhp);assert.equal(ally.hp-before,15);s.hp=s.maxhp-20;before=ally.hp;b.heal(20,s,s,b.dex.items.get('Leftovers'));assert.equal(ally.hp,before);s.hp=s.maxhp-30;before=ally.hp;b.heal(30,s,ally,b.dex.moves.get('Heal Pulse'));assert.equal(ally.hp,before);s.hp=s.maxhp-100;before=ally.hp;b.choose('p1','move 1 1, move 1');b.choose('p2','move 1, move 1');const gain=s.hp-(s.maxhp-100);assert.ok(gain>0);assert.equal(ally.hp-before,Math.floor(gain/2));s.hp=s.maxhp-60;ally.hp=ally.maxhp-100;b.choose('p1','move 2, move 1');b.choose('p2','move 1, move 1');before=ally.hp;b.choose('p1','move 3, move 1');b.choose('p2','move 1, move 1');assert.equal(s.hp,s.maxhp);assert.equal(ally.hp-before,30);}finally{b.destroy();}});

test('Approved Kalos batch 3 Goodra and Noivern revisions',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));assert.deepEqual(dex.species.get('Goodra-Mega').types,['Dragon','Poison']);assert.equal(dex.species.get('Goodra-Mega').abilities[0],'Gooey');assert.equal(dex.species.get('Noivern-Mega').abilities[0],'Punk Rock');});

test('Approved Dedenne doubles preset is installed',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),p=doublesCatalog(Dex,dex,s).find(x=>x.id==='dedennemega');assert.deepEqual(p.set.moves,['Dazzling Gleam','Nuzzle','Helping Hand','Protect']);assert.equal(p.megaAbility,'Battery');});
