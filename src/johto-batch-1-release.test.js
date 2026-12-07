import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities,collectiveMindType} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"sunfloramega":{"ability":"Solar Power","stats":{"hp":75,"atk":75,"def":85,"spa":155,"spd":115,"spe":20}},"quagsiremega":{"ability":"Unaware","stats":{"hp":95,"atk":105,"def":125,"spa":75,"spd":95,"spe":35}},"espeonmega":{"ability":"Magic Bounce","stats":{"hp":65,"atk":65,"def":80,"spa":160,"spd":115,"spe":140}},"umbreonmega":{"ability":"Multiscale","stats":{"hp":95,"atk":95,"def":135,"spa":60,"spd":155,"spe":85}},"slowkingmega":{"ability":"Aroma Veil","stats":{"hp":95,"atk":65,"def":90,"spa":135,"spd":155,"spe":50}},"unownmega":{"ability":"Collective Mind","stats":{"hp":48,"atk":32,"def":68,"spa":162,"spd":68,"spe":58}},"wobbuffetmega":{"ability":"Shadow Tag","stats":{"hp":190,"atk":33,"def":108,"spa":33,"spd":108,"spe":33}},"forretressmega":{"ability":"Filter","stats":{"hp":75,"atk":115,"def":180,"spa":60,"spd":90,"spe":45}},"granbullmega":{"ability":"Intimidate","stats":{"hp":90,"atk":155,"def":110,"spa":60,"spd":80,"spe":55}},"qwilfishmega":{"ability":"Inflatable","stats":{"hp":65,"atk":125,"def":130,"spa":55,"spd":75,"spe":90}}};
test('Johto batch 1 roster and presets are legal in both formats',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  for(const [key,m] of Object.entries(expected)){
   const p=catalog.find(p=>p.id===key);assert.ok(p,key);assert.equal(p.megaAbility,m.ability);assert.deepEqual(dex.species.get(p.label).baseStats,m.stats);
   assert.deepEqual(p.set.moves,johtoBatchPresets[key][format],key+' '+format);
   requireValidTeam(Dex,dex,[p.set]);
  }
 }
});
test('Collective Mind chooses maximum type effectiveness with Psychic tie priority',()=>{
 for(const [types,wanted] of [[['Fighting'],'Psychic'],[['Poison'],'Psychic'],[['Dark'],'Fighting'],[['Steel','Flying'],'Fire'],[['Normal'],'Fighting'],[['Ghost','Dark'],'Fairy'],[['Dragon','Flying'],'Ice']]){
  assert.equal(collectiveMindType(Dex,types),wanted,types.join('/'));
 }
 const a=makeCustomAbilities(Dex).collectivemind,move={id:'hiddenpower',type:'Dark'},ctx={dex:Dex,add(){},chainModify:n=>n};
 a.onModifyType.call(ctx,move,{},['Poison']);assert.equal(move.type,'Psychic');
 assert.equal(a.onBasePower.call(ctx,60,{}, {},move),100/60);
 assert.equal(a.onBasePower.call(ctx,90,{}, {},{id:'psychic'}),undefined);
});
test('Inflatable triggers once per entry on a surviving damaging hit',()=>{
 const a=makeCustomAbilities(Dex).inflatable,boosts=[],target={hp:100},source={},ctx={effectState:{},add(){},boost:(b)=>boosts.push(b)};
 a.onStart.call(ctx);a.onDamagingHit.call(ctx,10,target,source,{category:'Special'});a.onDamagingHit.call(ctx,10,target,source,{category:'Physical'});
 assert.deepEqual(boosts,[{def:2}]);
 a.onStart.call(ctx);a.onDamagingHit.call(ctx,10,target,source,{category:'Physical'});assert.deepEqual(boosts,[{def:2},{def:2}]);
});
