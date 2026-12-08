import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"miltankmega":{"ability":"Fur Coat","stats":{"hp":95,"atk":110,"def":135,"spa":40,"spd":90,"spe":120}},"blisseymega":{"ability":"Friend Guard","stats":{"hp":255,"atk":30,"def":50,"spa":95,"spd":145,"spe":65}},"raikoumega":{"ability":"Transistor","stats":{"hp":90,"atk":85,"def":90,"spa":150,"spd":115,"spe":150}},"enteimega":{"ability":"Volcanic","stats":{"hp":115,"atk":150,"def":110,"spa":100,"spd":100,"spe":105}},"suicunemega":{"ability":"Purifying Water","stats":{"hp":100,"atk":75,"def":145,"spa":125,"spd":145,"spe":90}},"lugiamega":{"ability":"Multiscale","stats":{"hp":106,"atk":110,"def":150,"spa":120,"spd":174,"spe":120}},"hoohmega":{"ability":"Magic Guard","stats":{"hp":106,"atk":165,"def":115,"spa":125,"spd":169,"spe":100}},"celebimega":{"ability":"Natural Cure","stats":{"hp":100,"atk":105,"def":115,"spa":125,"spd":115,"spe":140}}};
test('Final Johto batch and approved batch 2 changes',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 assert.equal(dex.species.get('Corsola-Mega').abilities[0],'Sap Sipper');
 assert.ok(dex.data.Learnsets.shuckle.learnset.bodypress);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  const corsola=catalog.find(p=>p.id==='corsolamega');assert.equal(corsola.set.nature,format==='singles'?'Calm':'Bold');
  assert.ok(catalog.find(p=>p.id==='shucklemega').set.moves.includes('Body Press'));
  for(const [key,m] of Object.entries(expected)){
   const p=catalog.find(p=>p.id===key);assert.ok(p,key);assert.equal(p.megaAbility,m.ability);assert.deepEqual(dex.species.get(p.label).baseStats,m.stats);
   assert.equal(p.set.moves.length,4);for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format);
   requireValidTeam(Dex,dex,[p.set]);
  }
 }
});
test('Volcanic clears hazards only after successful damaging Fire moves; Purifying Water cures status only after successful Water moves',()=>{
 const a=makeCustomAbilities(Dex),events=[],sides=[new Set(['stealthrock','spikes','reflect']),new Set(['stickyweb','toxicspikes','tailwind'])];
 const ctx={sides:sides.map(set=>({removeSideCondition:id=>set.delete(id)})),dex:Dex,add:(...args)=>events.push(args)};
 const p={moveThisTurnResult:false,status:'tox',cureStatus(){this.status='';}};
 a.volcanic.onAfterMove.call(ctx,p,{}, {type:'Fire',category:'Physical'});assert.equal(sides[0].size,3);
 p.moveThisTurnResult=true;a.volcanic.onAfterMove.call(ctx,p,{}, {type:'Fire',category:'Status'});assert.equal(sides[0].size,3);
 a.volcanic.onAfterMove.call(ctx,p,{}, {type:'Fire',category:'Physical'});assert.deepEqual(sides.map(s=>[...s]),[['reflect'],['tailwind']]);
 p.moveThisTurnResult=false;a.purifyingwater.onAfterMove.call(ctx,p,{}, {type:'Water',category:'Special'});assert.equal(p.status,'tox');
 p.moveThisTurnResult=true;a.purifyingwater.onAfterMove.call(ctx,p,{}, {type:'Ice',category:'Special'});assert.equal(p.status,'tox');
 a.purifyingwater.onAfterMove.call(ctx,p,{}, {type:'Water',category:'Special'});assert.equal(p.status,'');
});
