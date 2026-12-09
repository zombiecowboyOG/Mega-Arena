import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {ArenaAI,scoreMove,chooseLeads} from './arena-ai.js';
import {createPlayback,eventDelay} from './playback.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('tactical score respects type matchups, low HP recovery and setup',()=>{
 const form=dex.species.get('Jolteon-Mega');
 const foe={types:['Ground'],baseStats:{def:80,spd:80},hp:1};
 assert.ok(scoreMove(dex,dex.moves.get('Thunderbolt'),form,foe)<scoreMove(dex,dex.moves.get('Shadow Ball'),form,foe));
 assert.ok(scoreMove(dex,dex.moves.get('Recover'),form,foe,{hp:.2,difficulty:'hard'})>scoreMove(dex,dex.moves.get('Recover'),form,foe,{hp:.95,difficulty:'hard'}));
});
test('all difficulties submit a valid Mega move in a real battle',{timeout:15000},async()=>{
 for(const difficulty of ['easy','normal','hard']){
  const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
  const team=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
  const ai=new ArenaAI(players.p2,dex,stream,{difficulty,rng:()=>.1});
  let aiError;const aiRun=ai.start().catch(e=>{aiError=e;});
  async function next(){for await(const chunk of players.p1){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');}
  try{
   await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Player',team:team('Golem','Leftovers','Sturdy',['Protect','Substitute'])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:team('Jolteon','Jolteonite','Volt Absorb',['Thunderbolt','Shadow Ball'])}));
   let r=await next();if(r.teamPreview){await players.p1.write('team 1');r=await next();}
   await players.p1.write('move 1');await next();
   assert.equal(stream.battle.p2.active[0].species.name,'Jolteon-Mega',difficulty);
   assert.equal(aiError,undefined);
  }finally{await players.omniscient.writeEnd();await aiRun;}
 }
});
test('playback presents moves and damage in order, waits before allowing choices',async()=>{
 const seen=[],waits=[];let finish;
 const done=new Promise(r=>{finish=r});
 const playback=createPlayback({present:line=>{seen.push(line);return line;},request:r=>{seen.push('request:'+r.active[0].moves[0].move);finish();},wait:async ms=>{waits.push(ms);await Promise.resolve()},getSpeed:()=> 'normal'});
 playback.push('|request|{"active":[{"moves":[{"move":"Protect"}]}]}\n|move|p1a: Jolteon|Thunderbolt\n|-damage|p2a: Charizard|50/100\n|move|p2a: Charizard|Flamethrower\n|-damage|p1a: Jolteon|50/100');
 await done;
 assert.deepEqual(seen,['|move|p1a: Jolteon|Thunderbolt','|-damage|p2a: Charizard|50/100','|move|p2a: Charizard|Flamethrower','|-damage|p1a: Jolteon|50/100','request:Protect']);
 assert.equal(waits.filter(n=>n===950).length,2);
 assert.ok(eventDelay('|move|','move','slow')>eventDelay('|move|','move','normal'));
 assert.ok(eventDelay('|move|','move','fast')<eventDelay('|move|','move','normal'));
});
test('stopped playback does not emit stale events or requests',async()=>{
 let alive=true,release;const seen=[];
 const playback=createPlayback({alive:()=>alive,present:line=>{seen.push(line);return line},request:()=>seen.push('request'),wait:()=>new Promise(r=>release=r)});
 playback.push('|move|p1a: Jolteon|Thunderbolt\n|-damage|p2a: Charizard|50/100\n|request|{"active":[]}');
 alive=false;release();await Promise.resolve();await Promise.resolve();
 assert.equal(seen.length,1);
});

test('AI accounts for known defensive abilities, weather and terrain',()=>{
 const form=dex.species.get('Jolteon-Mega'),move=dex.moves.get('Thunderbolt');
 const foe={types:['Water'],baseStats:{def:85,spd:85},hp:1,grounded:true};
 const normal=scoreMove(dex,move,form,foe,{difficulty:'hard'});
 assert.ok(scoreMove(dex,move,form,{...foe,ability:'Volt Absorb'},{difficulty:'hard'})<0);
 assert.ok(scoreMove(dex,move,form,foe,{difficulty:'hard',ability:'Electromorphosis',charged:true})>normal);
 assert.ok(scoreMove(dex,move,form,foe,{difficulty:'hard',terrain:'electricterrain',grounded:true})>normal);
 const fire=dex.moves.get('Flamethrower'),target={...foe,types:['Grass']};
 assert.ok(scoreMove(dex,fire,form,target,{weather:'sunnyday'})>scoreMove(dex,fire,form,target,{weather:'raindance'}));
 assert.ok(scoreMove(dex,dex.moves.get('Quick Attack'),form,foe,{terrain:'psychicterrain'})<0);
 assert.ok(scoreMove(dex,dex.moves.get('Toxic'),form,{...foe,ability:'Dead Host'},{difficulty:'hard'})<0);
});

test('team-preview lead scoring can bench the Mega and selects two distinct Doubles leads',()=>{
 const party=[
  {details:'Jolteon, L100',item:'Jolteonite',ability:'Volt Absorb',condition:'100/100',moves:['Thunderbolt','Protect']},
  {details:'Swampert, L100',item:'Leftovers',ability:'Torrent',condition:'100/100',moves:['Surf','Earthquake','Stealth Rock','Protect']},
  {details:'Ludicolo, L100',item:'Life Orb',ability:'Swift Swim',condition:'100/100',moves:['Energy Ball','Scald','Fake Out','Protect']}
 ];
 const foes=['Golem, L100','Rhyperior, L100'];
 for(const difficulty of ['normal','hard']){
  const single=chooseLeads(dex,party,foes,{difficulty});
  assert.equal(single.length,1);assert.notEqual(single[0],1);
  const doubles=chooseLeads(dex,party,foes,{difficulty,doubles:true});
  assert.deepEqual([...doubles].sort(),[2,3]);
 }
 assert.deepEqual(chooseLeads(dex,party,foes,{difficulty:'easy',rng:()=>.99}),[3]);
 assert.deepEqual(chooseLeads(dex,[party[0]],foes,{difficulty:'hard'}),[1]);
});
test('AI reads public preview species and emits a full team order',()=>{
 const ai=Object.create(ArenaAI.prototype);
 ai.arenaDex=dex;ai.difficulty='hard';ai.rng=()=>.1;ai.previewSpecies=new Map();
 ai.observe('|poke|p1|Golem, L100|');
 ai.observe('|poke|p1|Rhyperior, L100|');
 assert.deepEqual(ai.previewSpecies.get('p1'),['Golem, L100','Rhyperior, L100']);
 const party=[
  {details:'Jolteon',item:'Jolteonite',ability:'Volt Absorb',condition:'100/100',moves:['Thunderbolt']},
  {details:'Swampert',item:'Leftovers',ability:'Torrent',condition:'100/100',moves:['Surf','Stealth Rock']}
 ];
 let choice;ai.choose=x=>{choice=x;};
 ai.choosePreview({side:{id:'p2',pokemon:party}});
 assert.equal(choice,'team 21');
});

test('rejected choices have a bounded legal default retry',()=>{
 const ai=new ArenaAI({write:()=>{}},dex,{battle:{turn:2,requestState:'move'}},{difficulty:'hard'}),choices=[];
 ai.choose=c=>choices.push(c);ai.lastArenaRequest={side:{id:'p2'},active:[{moves:[{move:'Protect'}]}]};
 const error=new Error('[Invalid choice] Can\'t switch: trapped');ai.receiveError(error);assert.deepEqual(choices,['default']);
 try{ai.receiveError(error);}catch{}assert.deepEqual(choices,['default']);
});
