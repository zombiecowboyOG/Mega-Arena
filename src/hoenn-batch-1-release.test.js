import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities,makeCustomMoves} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"mightyenamega":{"ability":"Strong Jaw","stats":{"hp":70,"atk":135,"def":85,"spa":40,"spd":80,"spe":110},"added":[]},"linoonemega":{"ability":"Straightaway","stats":{"hp":78,"atk":115,"def":76,"spa":40,"spd":76,"spe":135},"added":[]},"beautiflymega":{"ability":"Bloodsucker","stats":{"hp":60,"atk":50,"def":85,"spa":110,"spd":85,"spe":105},"added":["Draining Kiss"]},"dustoxmega":{"ability":"Toxic Dust","stats":{"hp":60,"atk":50,"def":100,"spa":80,"spd":140,"spe":55},"added":["Spore","Rage Powder","Pollen Puff"]},"ludicolomega":{"ability":"Rain Rhythm","stats":{"hp":80,"atk":80,"def":90,"spa":120,"spd":120,"spe":90},"added":[]},"shiftrymega":{"ability":"Gale Fan","stats":{"hp":90,"atk":140,"def":80,"spa":100,"spd":80,"spe":90},"added":[]},"swellowmega":{"ability":"Aerilate","stats":{"hp":60,"atk":125,"def":70,"spa":95,"spd":65,"spe":140},"added":[]},"pelippermega":{"ability":"Storm Front","stats":{"hp":60,"atk":60,"def":130,"spa":125,"spd":100,"spe":65},"added":[]},"masquerainmega":{"ability":"Startle","stats":{"hp":70,"atk":60,"def":92,"spa":140,"spd":102,"spe":90},"added":[]},"breloommega":{"ability":"Grassy Surge","stats":{"hp":60,"atk":155,"def":100,"spa":60,"spd":80,"spe":105},"added":[]}};
test('First Hoenn batch has exact canonical stats, abilities, move access and legal presets',()=>{
 const mod=makeMod(Dex),dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex);
 assert.equal(dex.species.get('Ho-Oh-Mega').abilities[0],'Magic Guard');assert.deepEqual(dex.species.get('Beautifly-Mega').types,['Bug','Fairy']);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]])for(const [key,m] of Object.entries(expected)){
  const p=catalog.find(p=>p.id===key);assert.ok(p,key);assert.equal(p.megaAbility,m.ability);assert.deepEqual(dex.species.get(p.label).baseStats,m.stats);
  assert.deepEqual(customMegas.find(m=>id(m.name)===key).addedMoves,m.added);
  assert.equal(p.set.moves.length,4);for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format);
  requireValidTeam(Dex,dex,[p.set]);
 }
});
test('Straightaway alternates priority; Bloodsucker and Gale Fan modify only applicable moves',()=>{
 const a=makeCustomAbilities(Dex),ctx={effectState:{},turn:1,add(){}},p={},t={},m={id:'bodyslam',category:'Physical'};
 a.straightaway.onStart.call(ctx);assert.equal(a.straightaway.onModifyPriority.call(ctx,0,p,t,m),undefined);a.straightaway.onAfterMove.call(ctx,p,t,m);ctx.turn++;
 assert.equal(a.straightaway.onModifyPriority.call(ctx,0,p,t,m),1);a.straightaway.onAfterMove.call(ctx,p,t,m);ctx.turn++;
 assert.equal(a.straightaway.onModifyPriority.call(ctx,0,p,t,m),undefined);a.straightaway.onAfterMove.call(ctx,p,t,m);ctx.turn++;
 assert.equal(a.straightaway.onModifyPriority.call(ctx,0,p,t,m),1);
 const drain={category:'Special',drain:[1,2]};a.bloodsucker.onModifyMove(drain);assert.deepEqual(drain.drain,[1,1]);assert.equal(a.bloodsucker.onModifyPriority(0,p,t,drain),1);assert.equal(a.bloodsucker.onBasePower.call({chainModify:n=>n},75,p,t,drain),1.5);
 assert.equal(a.galefan.onModifyPriority(0,p,t,{flags:{wind:1}}),1);assert.equal(a.galefan.onModifyPriority(0,p,t,{flags:{}}),undefined);
});
test('Rain Rhythm heals and accelerates in rain; Startle and Toxic Dust lower special attack',()=>{
 const a=makeCustomAbilities(Dex),heals=[],boosts=[],p={baseMaxhp:160,effectiveWeather:()=> 'raindance',side:1,adjacentFoes:()=>[foe]},foe={hp:100,side:2,volatiles:{}},ctx={heal:n=>heals.push(n),chainModify:n=>n,add(){},boost:(b,t)=>boosts.push([b,t])};
 assert.equal(a.rainrhythm.onModifySpe.call(ctx,100,p),1.5);a.rainrhythm.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);
 a.startle.onStart.call(ctx,p);assert.deepEqual(boosts,[[{spa:-1},foe]]);
 p.moveThisTurnResult=true;a.toxicdust.onAfterMove.call(ctx,p,foe,{id:'spore',flags:{powder:1}});assert.equal(boosts.length,2);
 p.moveThisTurnResult=false;a.toxicdust.onAfterMove.call(ctx,p,foe,{id:'spore',flags:{powder:1}});assert.equal(boosts.length,2);
});
test('Storm Front sets rain and renews only once on crossing half HP',()=>{
 const a=makeCustomAbilities(Dex).stormfront,p={hp:100,maxhp:100},field={weather:'',weatherState:{},setWeather(w){this.weather=w;this.weatherState.duration=5;}},ctx={field,effectState:{},add(){}};
 a.onStart.call(ctx,p);assert.equal(field.weather,'raindance');field.weatherState.duration=2;p.hp=49;a.onUpdate.call(ctx,p);assert.equal(field.weatherState.duration,5);
 field.weatherState.duration=2;p.hp=90;a.onUpdate.call(ctx,p);p.hp=40;a.onUpdate.call(ctx,p);assert.equal(field.weatherState.duration,2);
});
