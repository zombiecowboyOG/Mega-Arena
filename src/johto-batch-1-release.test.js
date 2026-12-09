import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities,collectiveMindType} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"sunfloramega":{"ability":"Solar Power","stats":{"hp":75,"atk":75,"def":85,"spa":155,"spd":115,"spe":20}},"quagsiremega":{"ability":"Sap Sipper","stats":{"hp":95,"atk":105,"def":125,"spa":75,"spd":95,"spe":35}},"espeonmega":{"ability":"Magic Bounce","stats":{"hp":65,"atk":65,"def":80,"spa":160,"spd":115,"spe":140}},"umbreonmega":{"ability":"Multiscale","stats":{"hp":95,"atk":95,"def":135,"spa":60,"spd":155,"spe":85}},"slowkingmega":{"ability":"Aroma Veil","stats":{"hp":95,"atk":65,"def":90,"spa":135,"spd":155,"spe":50}},"unownmega":{"ability":"Collective Mind","stats":{"hp":48,"atk":32,"def":68,"spa":162,"spd":68,"spe":58}},"wobbuffetmega":{"ability":"Shadow Tag","stats":{"hp":190,"atk":33,"def":108,"spa":33,"spd":108,"spe":33}},"forretressmega":{"ability":"Filter","stats":{"hp":75,"atk":115,"def":180,"spa":60,"spd":90,"spe":45}},"granbullmega":{"ability":"Intimidate","stats":{"hp":90,"atk":155,"def":110,"spa":60,"spd":80,"spe":55}},"qwilfishmega":{"ability":"Inflatable","stats":{"hp":65,"atk":125,"def":130,"spa":55,"spd":75,"spe":90}}};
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

test('Collective Mind and Inflatable activate in actual battle engine',{timeout:20000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const start=async(one,two,run)=>{
  const stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
  const req=async player=>{for await(const chunk of player){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request; battle log: '+JSON.stringify(stream.battle?.log?.slice(-30)||[]));};
  const write=async(a,b)=>Promise.all([s.p1.write(a),s.p2.write(b)]);
  try{
   await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[12,34,56,78]})+'\n>player p1 '+JSON.stringify({name:'Focus',team:Teams.pack([one])})+'\n>player p2 '+JSON.stringify({name:'Target',team:Teams.pack([two])}));
   let [a,b]=await Promise.all([req(s.p1),req(s.p2)]);
   if(a.teamPreview&&b.teamPreview){await write('team 1','team 1');[a,b]=await Promise.all([req(s.p1),req(s.p2)]);}
   assert.ok(a.active[0].canMegaEvo);
   await write('move 1 mega','move 1');
   await Promise.all([req(s.p1),req(s.p2)]);
   await run(stream.battle,write,req,s);
  }finally{await s.omniscient.writeEnd();}
 };
 const set=(species,item,ability,moves)=>({species,item,ability,moves,nature:'Serious',level:100});
 await start(set('Unown','Unownite','Levitate',['Hidden Power']),{...set('Toxapex','Focus Sash','Regenerator',['Splash']),nature:'Calm',evs:{hp:252,spd:252},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31}},battle=>{
  assert.equal(battle.p1.active[0].ability,'collectivemind');
  assert.ok(battle.log.some(l=>l.includes('ability: Collective Mind')),'Hidden Power type hook must run');
  assert.ok(battle.log.some(l=>l.includes('|-supereffective|p2')),'Hidden Power must hit Poison super-effectively');
  assert.ok(battle.p2.active[0].hp<battle.p2.active[0].maxhp);
 });
 await start(set('Qwilfish','Qwilfishite','Intimidate',['Splash']),set('Magikarp','Leftovers','Swift Swim',['Tackle']),async(battle,write,req,s)=>{
  assert.equal(battle.p1.active[0].ability,'inflatable');assert.equal(battle.p1.active[0].boosts.def,2);
  await write('move 1','move 1');await Promise.all([req(s.p1),req(s.p2)]);
  assert.equal(battle.p1.active[0].boosts.def,2);
 });
});

test('Approved Johto batch 1 adjustments are retained',()=>{
 assert.deepEqual(johtoBatchPresets.wobbuffetmega.evs,{hp:252,def:128,spd:128});
 assert.deepEqual(johtoBatchPresets.qwilfishmega.doubles,['Liquidation','Poison Jab','Thunder Wave','Protect']);
});
