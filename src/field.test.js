import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createFieldTracker} from './field.js';
import {createPartyTracker} from './party.js';
import {createBattleLog,spriteURL} from './protocol.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
for(const megaSlot of ['a','b'])test('Mega Persian faint/reset cannot overwrite Cyclizar in other slot '+megaSlot,()=>{
 const f=createFieldTracker(dex),party=createPartyTracker(dex,[{species:'Persian'},{species:'Cyclizar'},{species:'Blastoise'}],[]),log=createBattleLog({dex});
 const partnerSlot=megaSlot==='a'?'b':'a',p='p1'+megaSlot,c='p1'+partnerSlot,pk=megaSlot==='a'?'p1':'p1b',ck=partnerSlot==='a'?'p1':'p1b';
 const apply=line=>{party.event(line);log.format(line);return f.event(line);};
 apply('|switch|'+c+': Cyclizar|Cyclizar, L100|251/251');
 apply('|switch|'+p+': Persian|Persian, L100|271/271');
 apply('|detailschange|'+p+': Persian|Persian-Mega, L100');
 assert.equal(f.state[pk].species,'Persian-Mega');
 apply('|-damage|'+c+': Cyclizar|210/251');
 apply('|-damage|'+p+': Persian|0 fnt');apply('|faint|'+p+': Persian');
 assert.deepEqual(apply('|detailschange|p1: Persian|Persian, L100|[silent]'),[]);
 assert.equal(f.state[ck].species,'Cyclizar');assert.equal(f.state[ck].hp,210);assert.match(spriteURL(f.state[ck].species,true),/cyclizar\.png$/);
 assert.equal(f.state[pk].hp,0);assert.equal(party.state.p1.find(p=>p.species==='Cyclizar').active,true);
 apply('|switch|'+p+': Blastoise|Blastoise, L100|299/299');
 assert.deepEqual(apply('|detailschange|p1: Persian|Persian, L100|[silent]'),[]);
 assert.equal(f.state[pk].species,'Blastoise');assert.equal(f.state[ck].species,'Cyclizar');
 assert.match(log.format('|move|'+c+': Cyclizar|Dragon Claw'),/Cyclizar used/);
});
test('field tracks swaps and rejects stale positional events',()=>{
 const f=createFieldTracker(dex);
 f.event('|switch|p1a: Cyclizar|Cyclizar|200/250');
 f.event('|switch|p1b: Persian|Persian|150/250');
 f.event('|swap|p1a: Cyclizar|1|[from] move: Ally Switch');
 assert.equal(f.state.p1.species,'Persian');assert.equal(f.state.p1b.species,'Cyclizar');
 assert.deepEqual(f.event('|detailschange|p1a: Cyclizar|Cyclizar-Mega'),[]);
 f.event('|-damage|p1b: Cyclizar|100/250');assert.equal(f.state.p1b.hp,100);assert.equal(f.state.p1.hp,150);
});
test('real doubles battle: Mega Persian in slot B faints without changing Cyclizar',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream),f=createFieldTracker(dex);
 const set=(species,item,ability,moves)=>({species,item,ability,moves,nature:'Serious',level:100});
 const a=[set('Cyclizar','Leftovers','Regenerator',['Protect']),set('Persian','Persianite','Technician',['Protect','Scratch']),set('Blastoise','Leftovers','Torrent',['Protect'])];
 const b=[set('Machamp','Choice Band','No Guard',['Dynamic Punch']),set('Golem','Leftovers','Sturdy',['Protect'])];
 let fainted=false;
 const both=async(command1,command2)=>{await players.p1.write(command1);await players.p2.write(command2)};
 const consume=async()=>{for await(const chunk of players.p1){let req=null;for(const line of chunk.split('\n')){f.event(line);if(line.startsWith('|faint|p1b: Persian'))fainted=true;if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)req=r;}}if(req)return req;}throw Error('No request');};
 try{
  await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenadoubles'})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(a)})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack(b)}));
  await consume();await both('team 123','team 12');await consume();
  // Set HP directly on the test simulator so the super-effective attack is deterministic.
  stream.battle.p1.active[1].hp=1;
  await both('move 1, move 2 1 mega','move 1 2, move 1');
  await consume();
  assert.ok(fainted,'Persian did not faint');
  assert.equal(f.state.p1.species,'Cyclizar');assert.ok(f.state.p1.hp>0);
  assert.equal(f.state.p1b.hp,0);
 }finally{await players.omniscient.writeEnd();}
});
