import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,customMegas} from './roster.js';
import {createFieldTracker} from './field.js';
import {scoreMove} from './arena-ai.js';
import {speedEstimate} from './tactics.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const names=['Necrozma','Necrozma-Dusk-Mane','Necrozma-Dawn-Wings'];
test('Necrozmite maps each starting form to its own canonical Mega; field tracker preserves the fusion even with a generic nickname',()=>{
 const stone=dex.items.get('Necrozmite');
 for(const name of names){const m=customMegas.find(x=>x.base===name);assert.equal(stone.megaStone[name],m.name);const form=dex.species.get(m.name);assert.deepEqual(form.baseStats,m.stats);assert.deepEqual(form.types,m.types);assert.equal(form.abilities[0],m.ability);assert.equal(form.gen,9,'Custom Necrozma Mega must be gen 9 for exact forme lookup');
 const t=createFieldTracker(dex);t.event('|switch|p1a: Necrozma|'+name+', L100|100/100');t.event('|-mega|p1a: Necrozma|Necrozma|Necrozmite');assert.equal(t.state.p1.species,m.name);t.event('|detailschange|p1a: Necrozma|'+m.name+', L100');t.event('|-mega|p1a: Necrozma|Necrozma|Necrozmite');assert.equal(t.state.p1.species,m.name);}
});
test('Solar and Lunar terrain hooks preserve canonical modifiers',()=>{
 const solar=dex.conditions.get('solarterrain'),lunar=dex.conditions.get('lunarterrain'),ctx={chainModify:x=>Array.isArray(x)?x[0]/x[1]:x,heal:(n)=>healed=n};let healed=0;
 assert.equal(solar.duration,5);assert.equal(lunar.duration,5);assert.ok(Math.abs(solar.onBasePower.call(ctx,100,null,null,{type:'Steel'})-1.3)<.001);assert.ok(Math.abs(lunar.onBasePower.call(ctx,100,null,null,{type:'Ghost'})-1.3)<.001);
 assert.equal(solar.onModifySpe.call(ctx,100,{hasType:t=>t==='Steel'}),1.5);
 lunar.onResidual.call(ctx,{hp:100,baseMaxhp:320,hasType:t=>t==='Ghost'});assert.equal(healed,20);
 assert.equal(solar.onBasePower.call(ctx,100,null,null,{type:'Fire'}),undefined);
});
test('AI recognizes solar speed, terrain attack boosts and dynamic Photon Geyser category',()=>{
 const dusk=dex.species.get('Necrozma-Dusk-Mane-Mega'),dawn=dex.species.get('Necrozma-Dawn-Wings-Mega'),foe={types:['Normal'],baseStats:{hp:255,def:40,spd:135},hp:1},steel={types:['Steel'],speed:100};
 assert.equal(speedEstimate(steel,{terrain:'solarterrain'}),150);assert.equal(speedEstimate({types:['Ghost'],speed:100},{terrain:'solarterrain'}),100);
 const solar=dex.moves.get('Sunsteel Strike'),lunar=dex.moves.get('Moongeist Beam'),target={...foe,types:['Water']};
 assert.ok(scoreMove(dex,solar,dusk,target,{terrain:'solarterrain'})>scoreMove(dex,solar,dusk,target,{}));assert.ok(scoreMove(dex,lunar,dawn,target,{terrain:'lunarterrain'})>scoreMove(dex,lunar,dawn,target,{}));
 const photon=dex.moves.get('Photon Geyser');
 assert.ok(scoreMove(dex,photon,dusk,foe,{stats:{atk:400,spa:200}})>scoreMove(dex,photon,dusk,foe,{stats:{atk:200,spa:400}}));
});
test('Real battles Mega Evolve all three Necrozma forms, activate appropriate terrain and use Photon Geyser',{timeout:30000},async()=>{
 const damage={};
 for(const name of names){
  const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
  const physical=name.includes('Dusk'),team=Teams.pack([{species:name,item:'Necrozmite',ability:'Prism Armor',moves:['Photon Geyser','Protect'],level:100,nature:physical?'Adamant':'Modest',evs:physical?{atk:252,hp:252,spd:4}:{spa:252,hp:252,spd:4},ivs:{hp:31,atk:physical?31:0,def:31,spa:31,spd:31,spe:31}}]);
  const foe=Teams.pack([{species:'Blissey',ability:'Natural Cure',moves:['Splash'],level:100,nature:'Bold',evs:{hp:252,def:252,spd:4}}]);
  try{
   await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:foe}));
   await players.p1.write('team 1');await players.p2.write('team 1');
   assert.equal(stream.battle.p1.active[0].species.name,name);assert.equal(stream.battle.p1.active[0].canMegaEvo,customMegas.find(x=>x.base===name).name);
   await players.p1.write('move 1 mega');await players.p2.write('move 1');
   const b=stream.battle,p=b.p1.active[0],q=b.p2.active[0],entry=customMegas.find(x=>x.base===name);
   assert.equal(p.species.name,entry.name);assert.equal(p.ability,entry.ability.toLowerCase().replace(/[^a-z0-9]/g,''));assert.equal(b.field.terrain,name.includes('Dusk')?'solarterrain':name.includes('Dawn')?'lunarterrain':'');damage[name]=q.maxhp-q.hp;assert.ok(damage[name]>0);
   if(name.includes('Dawn')){p.hp=p.maxhp-100;const before=p.hp;await players.p1.write('move 2');await players.p2.write('move 1');assert.equal(p.hp-before,Math.floor(p.baseMaxhp/16));}
  }finally{await players.omniscient.writeEnd();}
 }
 assert.ok(damage['Necrozma-Dusk-Mane']>damage['Necrozma-Dawn-Wings']*1.5,JSON.stringify(damage));
});
