import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
const cases=[
 {label:'Grass attacker and Spore',species:'Breloom',ability:'Poison Heal',move:'Spore',expected:'redirect'},
 {label:'Safety Goggles attacker',species:'Breloom',ability:'Poison Heal',item:'Safety Goggles',move:'Spore',expected:'redirect'},
 {label:'Overcoat attacker',species:'Mandibuzz',ability:'Overcoat',move:'Air Slash',expected:'redirect'},
 {label:'Stalwart',species:'Duraludon',ability:'Stalwart',move:'Dragon Pulse',expected:'bypass'},
 {label:'Propeller Tail',species:'Barraskewda',ability:'Propeller Tail',move:'Liquidation',expected:'bypass'},
 {label:'Snipe Shot',species:'Inteleon',ability:'Torrent',move:'Snipe Shot',expected:'bypass'},
 {label:'Spread attack',species:'Exploud',ability:'Soundproof',move:'Hyper Voice',expected:'spread'}
];
for(const c of cases)test('Soulmate in live doubles: '+c.label,{timeout:15000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),bs=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(bs);
 const team=sets=>Teams.pack(sets.map(s=>({level:100,nature:'Serious',...s})));
 const request=async stream=>{for await(const chunk of stream)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
 const read=()=>Promise.all([request(streams.p1),request(streams.p2)]),write=(a,b)=>Promise.all([streams.p1.write(a),streams.p2.write(b)]);
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenadoubles',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:team([{species:'Luvdisc',item:'Luvdiscite',ability:'Swift Swim',moves:['Splash']},{species:'Blissey',ability:'Natural Cure',moves:['Splash']}])})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:team([{species:c.species,ability:c.ability,item:c.item||'',moves:[c.move,'Splash']},{species:'Magikarp',ability:'Swift Swim',moves:['Splash']}])}));
  let [a,b]=await read();if(a.teamPreview){await write('team 12','team 12');[a,b]=await read();}
  await write('move 1 mega, move 1','move 2, move 1');[a,b]=await read();
  const [luv,ally]=bs.battle.p1.active,lhp=luv.hp,ahp=ally.hp;assert.equal(luv.ability,'soulmate');
  await write('move 1, move 1',c.expected==='spread'?'move 1, move 1':'move 1 2, move 1');[a,b]=await read();
  if(c.move==='Spore'){assert.equal(luv.status,'slp');assert.notEqual(ally.status,'slp');}
  else if(c.expected==='redirect'){assert.ok(luv.hp<lhp);assert.equal(ally.hp,ahp);}
  else if(c.expected==='bypass'){assert.equal(luv.hp,lhp);assert.ok(ally.hp<ahp);}
  else {assert.ok(luv.hp<lhp);assert.ok(ally.hp<ahp);}
 }finally{await streams.omniscient.writeEnd();}
});
