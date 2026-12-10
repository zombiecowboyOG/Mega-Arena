import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';
import {legendaryForms} from './legendary-battles.js';
import {requireValidTeam} from './validation.js';
const expected=["reshirammega","zekrommega","kyuremmega","kyuremwhitemega","kyuremblackmega","keldeomega","meloettamega","genesectmega"];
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
test('Unova ninth batch, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Kyurem stones map exact forms and fused Mega rewards belong to their own bosses',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),stone=dex.items.get('Kyuremite');assert.deepEqual(stone.megaStone,{Kyurem:'Kyurem-Mega','Kyurem-White':'Kyurem-White-Mega','Kyurem-Black':'Kyurem-Black-Mega'});for(const key of ['kyurem','kyuremwhite','kyuremblack'])assert.deepEqual(legendaryForms(catalog,key).megas.map(p=>p.id),[key+'mega']);});
test('Meloetta retains one collectible Mega with battle-only Pirouette',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);assert.equal(catalog.filter(p=>p.mega&&p.family==='meloetta').length,1);assert.equal(dex.species.get('Meloetta-Pirouette-Mega').abilities[0],'Scrappy');assert.deepEqual(Object.values(dex.species.get('Meloetta-Pirouette-Mega').baseStats),[100,158,115,77,95,155]);});
test('Relic Song changes Mega Meloetta between Aria and Pirouette without losing Mega status',{timeout:15000},()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarena',seed:[11,22,33,44],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{species:'Meloetta',ability:'Serene Grace',item:'Meloettite',moves:['Relic Song','Protect'],level:100}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Blissey',ability:'Natural Cure',moves:['Splash'],level:100}]});b.choose('p1','team 1');b.choose('p2','team 1');b.choose('p1','move 2 mega');b.choose('p2','move 1');const mon=b.p1.active[0],hp=mon.hp;assert.equal(mon.species.id,'meloettamega');b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(mon.species.id,'meloettapirouettemega');assert.equal(mon.ability,'scrappy');assert.equal(mon.hp,hp);assert.ok(!mon.canMegaEvo);b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(mon.species.id,'meloettamega');assert.equal(mon.ability,'serenegrace');assert.ok(!mon.canMegaEvo);}finally{b.destroy();}});
