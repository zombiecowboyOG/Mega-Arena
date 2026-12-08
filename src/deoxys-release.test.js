import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
import {dnaForms} from './abilities.js';
const names=Object.values(dnaForms);
test('Deoxys legal builds and same-stone mapping for all four Formes',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),stone=dex.items.get('Deoxysite');
 for(const catalog of [singles,doublesCatalog(Dex,dex,singles)])for(const name of names){const p=catalog.find(x=>x.label===name);assert.ok(p?.curated,name);assert.equal(p.megaAbility,'DNA Shift');assert.equal(stone.megaStone[p.set.species],name);assert.equal(Object.values(dex.species.get(name).baseStats).reduce((a,b)=>a+b,0),700);assert.equal(p.set.moves.length,4);assert.equal(p.set.nature,'Timid');assert.deepEqual(p.set.evs,{hp:252,spa:252,spe:4});assert.deepEqual(p.set.moves,catalog===singles?['Psychic','Ice Beam','Recover','Nasty Plot']:['Psychic','Ice Beam','Recover','Protect']);if(name==='Deoxys-Attack-Mega')assert.deepEqual(dex.species.get(name).baseStats,{hp:50,atk:190,def:50,spa:190,spd:50,spe:170});requireValidTeam(Dex,dex,[p.set]);}
});
for(const name of names)test('DNA Shift retains starting Forme, consumes action and preserves battle state: '+name,{timeout:20000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),bs=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(bs),entry=customMegas.find(x=>x.name===name);
 const team=sets=>Teams.pack(sets.map(s=>({level:100,nature:'Serious',...s})));
 const request=async stream=>{for await(const chunk of stream)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
 const read=()=>Promise.all([request(streams.p1),request(streams.p2)]),write=async(a,b)=>Promise.all([streams.p1.write(a),streams.p2.write(b)]);
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:team([{species:entry.base,item:'Deoxysite',ability:'Pressure',moves:['Recover','Psychic','Ice Beam','Protect']},{species:'Blissey',ability:'Natural Cure',moves:['Soft-Boiled']}])})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:team([{species:'Magikarp',ability:'Swift Swim',moves:['Splash']}])}));
  let [a,b]=await read();if(a.teamPreview){await write('team 12','team 1');[a,b]=await read();}
  assert.ok(a.active[0].canMegaEvo,name);assert.equal(a.active[0].moves.length,4);
  await write('move 1 mega','move 1');[a,b]=await read();
  const p=bs.battle.p1.active[0];assert.equal(p.species.name,name);assert.equal(p.ability,'dnashift');assert.equal(a.active[0].moves.length,8);
  p.hp-=25;p.setStatus('par');p.boosts.spa=2;const hp=p.hp,turn=bs.battle.turn;const chance=bs.battle.randomChance.bind(bs.battle);bs.battle.randomChance=(n,d)=>n===1&&d===4?false:chance(n,d);
  const target=names.find(n=>n!==name),key=Object.keys(dnaForms).find(k=>dnaForms[k]===target),index=a.active[0].moves.findIndex(m=>m.id===key);
  assert.ok(index>=4&&!a.active[0].moves[index].disabled);await write('move '+(index+1),'move 1');[a,b]=await read();
  assert.equal(bs.battle.turn,turn+1);assert.equal(p.species.name,target);assert.equal(p.hp,hp);assert.equal(p.status,'par');assert.equal(p.boosts.spa,2);assert.equal(p.baseSpecies.name,target);assert.equal(a.active[0].moves.length,8);assert.equal(a.active[0].moves[index].disabled,true);assert.equal(a.active[0].moves[index].pp,1);
  await write('switch 2','move 1');[a,b]=await read();await write('switch 2','move 1');[a,b]=await read();assert.equal(bs.battle.p1.active[0].species.name,target);assert.equal(a.active[0].moves.length,8);assert.equal(bs.battle.p1.active[0].hp,hp);
 }finally{await streams.omniscient.writeEnd();}
});
