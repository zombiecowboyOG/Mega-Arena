import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["mothimmega","vespiquenmega","pachirisumega","floatzelmega","cherrimmega","gastrodonmega","ambipommega","drifblimmega","mismagiusmega","honchkrowmega"];
test('Sinnoh second ten species, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});
test('Royal Orders, Last Breath, Perfect Luck and safe Mega Cherrim weather behavior',()=>{
 const a=makeCustomAbilities(Dex);
 for(const id of ['attackorder','defendorder','healorder'])assert.equal(a.royalorders.onModifyPriority(0,null,null,{id}),1);
 assert.equal(a.royalorders.onModifyPriority(0,null,null,{id:'protect'}),undefined);
 let calls=[];const p={side:{addSideCondition:(...args)=>{calls.push(args);return true;}}};a.lastbreath.onFaint.call({add(){}},p);assert.deepEqual(calls,[['tailwind',p]]);
 assert.equal(a.perfectluck.onModifyCritRatio(1),3);
 let changed=false;const cherrim={species:{id:'cherrimmega'},baseSpecies:{id:'cherrimmega'},formeChange(){changed=true;}};a.flowergift.onWeatherChange.call({},cherrim);assert.equal(changed,false);
});
