import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["puruglymega","skuntankmega","bronzongmega","chatotmega","spiritombmega","hippowdonmega","drapionmega","toxicroakmega","carnivinemega","lumineonmega"];
test('Sinnoh third ten species, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Echo duplicates damaging sound moves including spread moves; Solar Bloom sets sun safely',()=>{
 const a=makeCustomAbilities(Dex);
 for(const spreadHit of [false,true]){
  const m={category:'Special',flags:{sound:1},spreadHit};a.echo.onPrepareHit(null,null,m);assert.equal(m.multihit,2);assert.equal(m.multihitType,'parentalbond');
 }
 for(const m of [{category:'Status',flags:{sound:1}},{category:'Special',flags:{}},{category:'Special',flags:{sound:1},multihit:2}]){const original={...m};a.echo.onPrepareHit(null,null,m);assert.deepEqual(m,original);}
 const weather=[];a.solarbloom.onStart.call({field:{setWeather:w=>weather.push(w)}},{});assert.deepEqual(weather,['sunnyday']);
 assert.equal(typeof a.solarbloom.onAllyModifyAtk,'function');assert.equal(typeof a.solarbloom.onAllyModifySpD,'function');
});
