import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {johtoBatchPresets} from './preset-review.js';

import {requireValidTeam} from './validation.js';
const expected=["raticatealolamega","raichualolamega","sandslashalolamega","ninetalesalolamega","dugtrioalolamega","persianalolamega","golemalolamega","mukalolamega","exeggutoralolamega","marowakalolamega"];
test('Alola preset preflight checks every slot before building the catalog',()=>{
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
test('Alolan regional forms, valid builds and +100 BST',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const key of expected){const m=customMegas.find(m=>id(m.name)===key),p=catalog.find(p=>p.id===key);assert.ok(p?.curated,key);assert.equal(p.megaAbility,m.ability);const s=dex.species.get(m.name),b=dex.species.get(m.base);assert.deepEqual(s.baseStats,m.stats);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(s.bst,b.bst+100);assert.equal(p.set.moves.length,4);requireValidTeam(Dex,dex,[p.set]);}
});

import {complementaryTeam} from './team-modes.js';
test('Approved Gourgeist Super doubles build and Trick Room lineup',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s),p=d.find(x=>x.id==='gourgeistsupermega');assert.deepEqual(p.set.moves,['Power Whip','Poltergeist','Trick Room','Protect']);assert.equal(p.set.nature,'Brave');assert.equal(p.set.ivs.spe,0);assert.deepEqual(p.set.evs,{hp:252,atk:252,spd:4});const team=requireValidTeam(Dex,dex,complementaryTeam(dex,d,'gourgeistsupermega',6,()=>0,'doubles'));assert.deepEqual(team.map(x=>x.species),['Gourgeist-Super','Cresselia','Hariyama','Torkoal','Rhyperior','Amoonguss']);assert.deepEqual(s.find(x=>x.id==='gourgeistsupermega').set.moves,['Seed Bomb','Will-O-Wisp','Leech Seed','Synthesis']);});

test('Approved Toucannon and Gumshoos presets',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);const t=s.find(x=>x.id==='toucannonmega');assert.deepEqual(t.set.moves,['Rock Blast','Brave Bird','U-turn','Roost']);assert.equal(t.set.nature,'Jolly');for(const key of ['toucannonmega','gumshoosmega']){const p=d.find(x=>x.id===key);assert.equal(p.set.nature,'Brave');assert.equal(p.set.ivs.spe,0);const team=requireValidTeam(Dex,dex,complementaryTeam(dex,d,key,6,()=>0,'doubles'));assert.deepEqual(team.slice(1).map(x=>x.species),['Cresselia','Hariyama','Torkoal','Rhyperior','Amoonguss']);}});
test('Alolan regional stones and actual Mega transformations',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex);for(const key of expected){const p=s.find(x=>x.id===key),m=customMegas.find(x=>id(x.name)===key);assert.equal(p.set.species,m.base);const stone=dex.items.get(p.set.item);assert.equal(stone.megaStone[m.base],m.name);const b=new Battle({formatid:'gen9megaarena',seed:[12,34,56,78],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{...p.set,moves:['Protect']}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100}]});b.choose('p1','team 1');b.choose('p2','team 1');b.choose('p1','move 1 mega');b.choose('p2','move 1');assert.equal(b.p1.active[0].species.id,key);assert.equal(b.p1.active[0].ability,id(m.ability));}finally{b.destroy();}}});
test('Custom regional ability event checks',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarenadoubles',seed:[12,34,56,78],send:()=>{}},dex);try{b.setPlayer('p1',{name:'Focus',team:[{species:'Raticate-Alola',ability:'Gluttony',item:'Raticatite',moves:['Protect'],level:100},{species:'Sandslash-Alola',ability:'Slush Rush',moves:['Protect'],level:100}]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100},{species:'Steelix',ability:'Sturdy',moves:['Amnesia'],level:100}]});b.choose('p1','team 12');b.choose('p2','team 12');b.choose('p1','move 1 mega, move 1');b.choose('p2','move 1, move 1');const [r,s]=b.p1.active,[f,g]=b.p2.active;r.hp=Math.floor(r.maxhp/2);let hp=r.hp;b.runEvent('Faint',g);assert.equal(r.hp-hp,Math.floor(r.baseMaxhp/4));s.setAbility('Shard Scatter',s,dex.abilities.get('shardscatter'));b.runEvent('DamagingHit',s,f,dex.moves.get('Tackle'),10);assert.equal(f.side.sideConditions.spikes?.layers,1);b.runEvent('DamagingHit',s,f,dex.moves.get('Flamethrower'),10);assert.equal(f.side.sideConditions.spikes?.layers,1);s.setAbility('Toxic Runoff',s,dex.abilities.get('toxicrunoff'));f.status='psn';hp=f.hp;b.singleEvent('Residual',s.getAbility(),s.abilityState,s);assert.equal(hp-f.hp,Math.floor(f.baseMaxhp/16));}finally{b.destroy();}});
