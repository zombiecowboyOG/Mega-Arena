import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex,BattleStreams,Teams} from '@pkmn/sim';import {makeMod,customMegas,id} from './roster.js';import {buildCatalog,doublesCatalog,poolFor} from './builds.js';import {complementaryTeam} from './team-modes.js';import {requireValidTeam} from './validation.js';import {johtoBatchPresets} from './preset-review.js';
test('All Paldea batch 16 move options are individually legal',()=>{const issues=[];for(const key of ["wishiwashimega","terapagosmega","pecharuntmega"]){const m=customMegas.find(x=>id(x.name)===key),base=Dex.species.get(m.base),pool=poolFor(Dex,base),preset=johtoBatchPresets[key];for(const format of ['singles','doubles'])for(const [i,slot] of preset[format].entries()){const opts=Array.isArray(slot)?slot:[slot];if(!opts.every(n=>pool.has(id(n))&&Dex.moves.get(n).exists))issues.push({key,format,slot:i,options:opts});}console.log('LEGAL_POOL '+key+' '+JSON.stringify([...pool].sort()));}assert.deepEqual(issues,[],'Every candidate move option must be legal');});

test('All three curated Paldea batch 16 sets and optimized teams validate before benchmarking',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);for(const key of ["wishiwashimega","terapagosmega","pecharuntmega"])for(const [format,catalog] of [['singles',s],['doubles',d]]){const p=catalog.find(x=>x.id===key),b=johtoBatchPresets[key];assert.ok(p,key);assert.equal(p.set.nature,b[format+'Nature']||b.nature);assert.deepEqual(p.set.evs,b[format+'Evs']||b.evs);assert.equal(p.set.ability,b.ability);assert.equal(p.set.moves.length,4);for(const [i,slot] of b[format].entries())assert.ok((Array.isArray(slot)?slot:[slot]).includes(p.set.moves[i]),key+' '+format+' slot '+i);requireValidTeam(Dex,dex,[p.set]);const team=requireValidTeam(Dex,dex,complementaryTeam(dex,catalog,key,6,()=>0.4,format));assert.equal(team.length,6);console.log('CURATED_SET '+JSON.stringify({key,format,set:p.set}));}});

test('Final batch real Mega transformations and linked battle forms',{timeout:60000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 const linked={wishiwashimega:'Wishiwashi-School-Mega',terapagosmega:'Terapagos-Terastal-Mega'};
 for(const key of ["wishiwashimega","terapagosmega","pecharuntmega"]){
  const p=catalog.find(x=>x.id===key),m=customMegas.find(x=>id(x.name)===key);assert.ok(p&&m);
  const target=linked[key]||m.name,expected=customMegas.find(x=>x.name===target);assert.ok(expected,target);
  if(linked[key]){assert.ok(!catalog.some(x=>x.id===id(target)),'Linked form must not be independently selectable');assert.equal(dex.items.get(m.stone).megaStone[expected.base],target);assert.deepEqual(dex.species.get(target).baseStats,expected.stats);assert.equal(dex.species.get(target).abilities[0],expected.ability);}
  const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
  try{
   const team=Teams.pack([p.set]),foe=Teams.pack([{species:'Blissey',ability:'Natural Cure',moves:['Splash'],level:100,nature:'Bold',evs:{hp:252,def:252,spd:4}}]);
   await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:foe}));
   await players.p1.write('team 1');await players.p2.write('team 1');
   const initial=stream.battle.p1.active[0];assert.ok([m.name,target].includes(initial.canMegaEvo),key+' canMegaEvo: '+initial.canMegaEvo);
   await players.p1.write('move 1 mega');await players.p2.write('move 1');
   const mon=stream.battle.p1.active[0];assert.equal(mon.species.name,target);assert.equal(mon.ability,id(expected.ability));assert.deepEqual(mon.species.baseStats,expected.stats);assert.deepEqual(mon.species.types,expected.types);
   if(key==='wishiwashimega'){
    mon.hp=Math.floor(mon.maxhp/4);await players.p1.write('move 1');await players.p2.write('move 1');assert.equal(mon.species.name,m.name,'Schooling returns to solo Mega at the damage threshold');assert.deepEqual(mon.species.baseStats,m.stats);
    mon.hp=mon.maxhp;await players.p1.write('move 1');await players.p2.write('move 1');assert.equal(mon.species.name,target,'Schooling restores School Mega above threshold');assert.deepEqual(mon.species.baseStats,expected.stats);
   }
   console.log('ACTUAL_MEGA_FORM '+JSON.stringify({key,target,ability:expected.ability,stats:expected.stats}));
  }finally{await players.omniscient.writeEnd();}
 }
});
