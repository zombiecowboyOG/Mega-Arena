import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities,makeCustomMoves,rollingForceMoves} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"shucklemega":{"ability":"Fermentation","stats":{"hp":20,"atk":20,"def":270,"spa":20,"spd":270,"spe":5}},"magcargomega":{"ability":"Desolate Land","stats":{"hp":60,"atk":50,"def":150,"spa":130,"spd":110,"spe":30}},"corsolamega":{"ability":"Sap Sipper","stats":{"hp":65,"atk":55,"def":130,"spa":85,"spd":130,"spe":45}},"octillerymega":{"ability":"Mega Launcher","stats":{"hp":75,"atk":120,"def":95,"spa":145,"spd":95,"spe":50}},"delibirdmega":{"ability":"Special Delivery","stats":{"hp":45,"atk":125,"def":45,"spa":45,"spd":55,"spe":115}},"mantinemega":{"ability":"Volt Absorb","stats":{"hp":85,"atk":40,"def":105,"spa":105,"spd":160,"spe":90}},"kingdramega":{"ability":"Mega Launcher","stats":{"hp":75,"atk":105,"def":110,"spa":135,"spd":110,"spe":105}},"donphanmega":{"ability":"Rolling Force","stats":{"hp":90,"atk":150,"def":160,"spa":50,"spd":90,"spe":60}},"smearglemega":{"ability":"Magic Bounce","stats":{"hp":55,"atk":30,"def":55,"spa":30,"spd":65,"spe":115}},"hitmontopmega":{"ability":"Scrappy","stats":{"hp":50,"atk":125,"def":120,"spa":35,"spd":125,"spe":100}}};
test('Johto batch 2 roster and presets legal in both formats',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
  for(const [key,m] of Object.entries(expected)){
   const p=catalog.find(p=>p.id===key);assert.ok(p,key);assert.equal(p.megaAbility,m.ability);assert.deepEqual(dex.species.get(p.label).baseStats,m.stats);
   assert.equal(p.set.moves.length,4);for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format);
   requireValidTeam(Dex,dex,[p.set]);
  }
 }
});
test('Fermentation and Reef Growth heal the specified HP fraction',()=>{
 const a=makeCustomAbilities(Dex),p={hp:40,maxhp:100,baseMaxhp:100},heals=[],ctx={effectState:{},heal:n=>heals.push(n)};
 a.fermentation.onResidual.call(ctx,p);assert.deepEqual(heals,[12.5]);
 a.reefgrowth.onStart.call(ctx,p);a.reefgrowth.onResidual.call(ctx,p);assert.deepEqual(heals,[12.5,20]);
 a.reefgrowth.onDamage.call(ctx,1);a.reefgrowth.onResidual.call(ctx,p);assert.deepEqual(heals,[12.5,20]);
 a.reefgrowth.onResidual.call(ctx,p);assert.deepEqual(heals,[12.5,20,20]);
});
test('Special Delivery Present and Rolling Force use intended modifiers',()=>{
 const a=makeCustomAbilities(Dex),m={id:'present',basePower:0,accuracy:90,type:'Normal',heal:[1,4],infiltrates:true};
 makeCustomMoves(Dex).present.onModifyMove(m,{hasAbility:()=>true},{});assert.equal(m.type,'Ice');assert.equal(m.basePower,150);assert.equal(m.accuracy,100);assert.equal(m.heal,undefined);
 const ctx={chainModify:n=>n,add(){}};
 for(const id of ['rollout','rapidspin','icespinner'])assert.equal(a.rollingforce.onBasePower.call(ctx,50,{}, {},{id}),1.3);
 assert.equal(a.rollingforce.onBasePower.call(ctx,80,{}, {},{id:'earthquake'}),undefined);
});
test('Mega Delibird Present hits a live target rather than healing',{timeout:20000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
 const req=async player=>{for await(const chunk of player){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request; battle log: '+JSON.stringify(stream.battle?.log?.slice(-20)||[]));};
 const write=async(a,b)=>Promise.all([s.p1.write(a),s.p2.write(b)]);
 const one={species:'Delibird',item:'Delibirdite',ability:'Vital Spirit',moves:['Present'],level:100},two={species:'Dragonite',item:'Focus Sash',ability:'Multiscale',moves:['Splash'],level:100,evs:{hp:252,def:252}};
 try{
  await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[12,34,56,78]})+'\n>player p1 '+JSON.stringify({name:'Focus',team:Teams.pack([one])})+'\n>player p2 '+JSON.stringify({name:'Target',team:Teams.pack([two])}));
  let [a,b]=await Promise.all([req(s.p1),req(s.p2)]);if(a.teamPreview&&b.teamPreview){await write('team 1','team 1');[a,b]=await Promise.all([req(s.p1),req(s.p2)]);}
  assert.ok(a.active[0].canMegaEvo);await write('move 1 mega','move 1');await Promise.all([req(s.p1),req(s.p2)]);
  assert.equal(stream.battle.p1.active[0].ability,'specialdelivery');
  assert.ok(stream.battle.log.some(l=>l.includes('|-supereffective|p2')));assert.ok(stream.battle.p2.active[0].hp<stream.battle.p2.active[0].maxhp);
 }finally{await s.omniscient.writeEnd();}
});
