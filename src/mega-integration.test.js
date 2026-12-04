import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,customMegas,officialMegas,checkReleaseSet} from './roster.js';

test('custom and official Mega Evolution are available and resolve in the same battle',{timeout:15000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const battleStream=new BattleStreams.BattleStream({}, dex);
 const streams=BattleStreams.getPlayerStreams(battleStream);
 const makeTeam=(species,item,ability)=>Teams.pack([{species,item,ability,moves:['Protect','Substitute'],level:100,nature:'Serious'}]);
 const player1=makeTeam('Jolteon','Jolteonite','Volt Absorb');
 const player2=makeTeam('Charizard','Charizardite X','Blaze');
 const request=async stream=>{
  for await(const chunk of stream){
   for(const line of chunk.split('\n')){
    if(line.startsWith('|error|'))throw new Error(line);
    if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}
   }
  }
  throw new Error('Stream closed without a battle request');
 };
 const write=async(a,b)=>{await Promise.all([streams.p1.write(a),streams.p2.write(b)])};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Player',team:player1})+'\n>player p2 '+JSON.stringify({name:'Computer',team:player2}));
  assert.equal(battleStream.battle.dex.species.get('Jolteon-Mega').baseStats.def,85,'Battle must use our custom Mega stats');
  assert.ok(battleStream.battle.dex.items.get('Jolteonite').exists,'Battle must recognize Jolteonite');
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview){await write('team 1','team 1');[a,b]=await Promise.all([request(streams.p1),request(streams.p2)])}
  const choice=r=>{const p=r.active?.[0];assert.ok(p?.canMegaEvo||p?.canMegaEvoX||p?.canMegaEvoY,'Mega Evolution is unavailable: '+JSON.stringify(r));return 'move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay')};
  await write(choice(a),choice(b));
  [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  assert.match(a.side.pokemon[0].details,/Jolteon-Mega/);
  assert.match(b.side.pokemon[0].details,/Charizard-Mega-X/);
  assert.equal(a.side.pokemon[0].ability,'electromorphosis');
  assert.equal(b.side.pokemon[0].ability,'toughclaws');
  assert.ok(!a.active[0].canMegaEvo&&!a.active[0].canMegaEvoX&&!a.active[0].canMegaEvoY);
 }finally{await streams.omniscient.writeEnd()}
});
test('all released custom forms and official Megas exist',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 for(const m of customMegas){const s=dex.species.get(m.name);assert.ok(s.exists,m.name);assert.equal(s.abilities[0],m.ability);assert.deepEqual(s.baseStats,m.stats);assert.ok(dex.items.get(m.stone).exists,m.stone);assert.ok(dex.abilities.get(m.ability).exists,m.ability);}
 for(const m of officialMegas(Dex)){assert.ok(m.num>0);assert.ok(dex.species.get(m.name).exists);}
 assert.doesNotThrow(()=>checkReleaseSet(Dex,dex,{species:'Gengar',item:'Gengarite',moves:['Shadow Ball']}));
 assert.throws(()=>checkReleaseSet(Dex,dex,{species:'Machamp',moves:['Power-Up Punch']}),/removed/);
});

test('battle requests allow Mega Evolution but no Terastallization or Dynamax',{timeout:15000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const battleStream=new BattleStreams.BattleStream({},dex);
 const streams=BattleStreams.getPlayerStreams(battleStream);
 const team=(species,item,ability)=>Teams.pack([{species,item,ability,moves:['Protect','Substitute'],level:100,nature:'Serious'}]);
 const request=async stream=>{for await(const chunk of stream){for(const line of chunk.split('\n'))if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Player',team:team('Jolteon','Jolteonite','Volt Absorb')})+'\n>player p2 '+JSON.stringify({name:'Computer',team:team('Charizard','Leftovers','Blaze')}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview){await Promise.all([streams.p1.write('team 1'),streams.p2.write('team 1')]);[a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);}
  assert.ok(a.active[0].canMegaEvo);
  for(const r of [a,b]){assert.ok(!r.active[0].canTerastallize,'Terastallization is enabled');assert.ok(!r.active[0].canDynamax,'Dynamax is enabled');assert.ok(!r.active[0].canZMove,'Z-Moves are enabled');}
 }finally{await streams.omniscient.writeEnd()}
});

test('Regulation M-D abilities activate in the actual battle engine',{timeout:15000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 for(const key of ['tatsugiricurlymega','tatsugiridroopymega','tatsugiristretchymega'])assert.equal(dex.species.get(key).abilities[0],'Special Order');
 const battleStream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battleStream);
 const team=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
 const request=async stream=>{for await(const chunk of stream){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const write=async(a,b)=>Promise.all([streams.p1.write(a),streams.p2.write(b)]);
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Heatran',team:team('Heatran','Heatranite','Flash Fire',['Splash'])})+'\n>player p2 '+JSON.stringify({name:'Tatsugiri',team:team('Tatsugiri','Tatsugirinite','Commander',['Water Gun'])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview){await write('team 1','team 1');[a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);}
  const choice=r=>{const p=r.active[0];assert.ok(p.canMegaEvo||p.canMegaEvoX||p.canMegaEvoY);return 'move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay');};
  await write(choice(a),choice(b));await Promise.all([request(streams.p1),request(streams.p2)]);
  const heatran=battleStream.battle.p1.active[0],tatsugiri=battleStream.battle.p2.active[0];
  assert.equal(heatran.ability,'watercompaction');assert.equal(heatran.boosts.def,2);
  assert.equal(tatsugiri.ability,'specialorder');assert.equal(tatsugiri.boosts.spa,1);
 }finally{await streams.omniscient.writeEnd();}
});
