import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {requireValidTeam} from './validation.js';
const expected=["torterramega","infernapemega","empoleonmega","bibarelmega","kricketunemega","luxraymega","roserademega","rampardosmega","bastiodonmega","wormadammega","wormadamsandymega","wormadamtrashmega"];
test('Sinnoh first ten species (twelve forms), valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
 const stone=dex.items.get('Wormadamite');for(const base of ['Wormadam','Wormadam-Sandy','Wormadam-Trash'])assert.equal(stone.megaStone[base],base+'-Mega');
});
test('Sinnoh custom ability handlers',()=>{
 const a=makeCustomAbilities(Dex),heals=[],boosts=[],side={},foe={side:{}};const p={side,hp:90,maxhp:160,baseMaxhp:160},ally={side,hp:80,maxhp:160,baseMaxhp:160,isGrounded:()=>true},fly={side,hp:80,maxhp:160,baseMaxhp:160,isGrounded:()=>false};side.active=[p,ally,fly];
 a.livingcontinent.onResidual.call({heal:(n,t)=>heals.push([n,t])},p);assert.deepEqual(heals,[[10,p],[10,ally]]);
 p.isAlly=x=>x.side===side;p.getStat=()=>150;a.fightingspirit.onAfterEachBoost.call({boost:b=>boosts.push(b)}, {def:-1},p,foe);assert.deepEqual(boosts,[{atk:1,spa:1}]);
 const stages={def:3,spd:-1,evasion:2,atk:4};a.xrayvision.onAnyModifyBoost.call({effectState:{target:p},activePokemon:p,activeTarget:foe},stages,foe);assert.deepEqual(stages,{def:0,spd:-1,evasion:0,atk:4});
 assert.equal(a.headlong.onModifyPriority(0,p,foe,{category:'Physical',recoil:[1,2]}),1);assert.equal(a.headlong.onModifyPriority(0,p,foe,{category:'Physical'}),undefined);
 p.hp=p.maxhp;assert.equal(a.bulwark.onEffectiveness.call({dex:{getEffectiveness:()=>2}},1,p,'Rock',{category:'Physical',type:'Fighting'}),0);p.hp--;assert.equal(a.bulwark.onEffectiveness.call({dex:{getEffectiveness:()=>2}},1,p,'Rock',{category:'Physical',type:'Fighting'}),undefined);
});
