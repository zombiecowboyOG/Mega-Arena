import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
async function scenario(move,accelerated,format){
 const own=mon('Gothitelle','Gothitellite','Competitive',[move,'Splash']);
 const foe=mon('Blissey','','Natural Cure',['Splash']);
 const doubles=format==='doubles', ally=mon('Magikarp','','Swift Swim',['Splash']);
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 async function request(s){for await(const chunk of s)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');}
 async function choose(a,b){await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);}
 try{
 const formatid=doubles?'gen9megaarenadoubles':'gen9megaarena';
 await streams.omniscient.write('>start '+JSON.stringify({formatid,seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(doubles?[own,ally]:[own])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack(doubles?[foe,ally]:[foe])}));
 const [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
 if(a.teamPreview&&b.teamPreview)await choose(doubles?'team 12':'team 1',doubles?'team 12':'team 1');
 const battle=stream.battle,q=()=>battle.p2.active[0],hp=q().hp;
 const rest=doubles?', move 1':'',op='move 1'+rest;
 await choose('move 1'+(doubles?' 1':'')+(accelerated?' mega':'')+rest,op);
 assert.equal(q().hp,hp,'No immediate damage');
 const pending=q().side.slotConditions[q().position]?.futuremove;
 assert.ok(pending,'Delayed attack must be scheduled');
 await choose('move 2'+rest,op);
 if(accelerated){assert.ok(q().hp<hp,'Must hit on following turn');assert.match(battle.log.join('\n'),/ability: Stargaze/);}
 else{assert.equal(q().hp,hp,'Control must not hit yet');await choose('move 2'+rest,op);assert.ok(q().hp<hp,'Control must hit two turns later');}
 }finally{await streams.omniscient.writeEnd();}
}
for(const format of ['singles','doubles'])for(const move of ['Future Sight','Doom Desire'])for(const accelerated of [false,true])test(format+' '+move+' '+(accelerated?'Stargaze':'control'),{timeout:15000},()=>scenario(move,accelerated,format));
