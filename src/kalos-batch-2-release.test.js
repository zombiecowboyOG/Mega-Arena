import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["aegislashmega","aromatissemega","slurpuffmega","clawitzermega","helioliskmega","tyrantrummega","aurorusmega"];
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
test('Kalos second batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Aegislash has one selectable Mega, preserves both stat spreads, and starts in Shield',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);assert.equal(catalog.filter(x=>x.mega&&x.family==='aegislash').length,1);const shield=dex.species.get('Aegislash-Mega'),blade=dex.species.get('Aegislash-Blade-Mega');assert.deepEqual(Object.values(shield.baseStats),[60,60,170,60,170,80]);assert.deepEqual(Object.values(blade.baseStats),[60,170,60,170,60,80]);assert.equal(blade.abilities[0],'Stance Change');assert.deepEqual(dex.items.get('Aegislashite').megaStone,{Aegislash:'Aegislash-Mega','Aegislash-Blade':'Aegislash-Mega'});});
test('Mega Stance Change changes before attacks and King’s Shield and reverts on switching',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarena',seed:[11,22,33,44],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{species:'Aegislash',ability:'Stance Change',item:'Aegislashite',moves:["King's Shield",'Iron Head','Swords Dance'],level:100},{species:'Blissey',ability:'Natural Cure',moves:['Splash'],level:100}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Steelix',ability:'Sturdy',moves:['Amnesia'],level:100,evs:{hp:252,def:252},nature:'Impish'}]});b.choose('p1','team 12');b.choose('p2','team 1');b.choose('p1','move 3 mega');b.choose('p2','move 1');const mon=b.p1.active[0],hp=mon.hp;assert.equal(mon.species.id,'aegislashmega');b.choose('p1','move 2');b.choose('p2','move 1');assert.equal(mon.species.id,'aegislashblademega');assert.equal(mon.baseSpecies.id,'aegislashmega');assert.equal(mon.hp,hp);assert.equal(mon.boosts.atk,2);assert.ok(!mon.canMegaEvo);b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(mon.species.id,'aegislashmega');b.choose('p1','move 2');b.choose('p2','move 1');assert.equal(mon.species.id,'aegislashblademega');assert.ok(!b.ended&&b.p2.active[0].hp>0,'Opponent must survive both attacks to test a real switch');b.choose('p1','switch 2');b.choose('p2','move 1');assert.equal(b.p1.active[0].species.id,'blissey');assert.equal(mon.species.id,'aegislashmega');b.choose('p1','switch 2');b.choose('p2','move 1');assert.equal(b.p1.active[0],mon);assert.equal(mon.species.id,'aegislashmega');assert.ok(!mon.canMegaEvo);}finally{b.destroy();}});

test('Approved Heliolisk is Electric/Dragon with Solar Power',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=dex.species.get('Heliolisk-Mega');assert.deepEqual(s.types,['Electric','Dragon']);assert.equal(s.abilities[0],'Solar Power');});

test('Approved Tyrantrum and Aurorus retest sets are installed',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);for(const cat of [singles,doubles]){const t=cat.find(x=>x.id==='tyrantrummega'),a=cat.find(x=>x.id==='aurorusmega');assert.equal(t.megaAbility,'Strong Jaw');assert.equal(t.set.moves[0],'Head Smash');assert.deepEqual(a.types,['Ice','Fairy']);assert.equal(a.set.moves[2],cat===singles?'Dazzling Gleam':'Ancient Power');}assert.ok(customMegas.find(x=>id(x.name)==='aurorusmega').addedMoves.includes('Dazzling Gleam'));});
