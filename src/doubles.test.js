import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {ArenaAI} from './arena-ai.js';
import {moveTargets,moveChoice,leadChoice,switchChoices} from './doubles.js';
import {createPartyTracker} from './party.js';
import {createBattleLog} from './protocol.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('doubles targeting supports enemy and ally slots; spread moves do not require a target',()=>{
 const own=[{condition:'100/100'},{condition:'50/100'}],foes=[{hp:100},{hp:50}];
 assert.deepEqual(moveTargets('normal',0,own,foes).map(t=>t.loc),[1,2,-2]);
 assert.deepEqual(moveTargets('adjacentAlly',1,own,foes).map(t=>t.loc),[-1]);
 assert.deepEqual(moveTargets('adjacentAllyOrSelf',0,own,foes).map(t=>t.loc),[-1,-2]);
 assert.deepEqual(moveTargets('adjacentFoe',0,own,[{hp:0},{hp:50}]).map(t=>t.loc),[2]);
 assert.equal(moveTargets('allAdjacentFoes',0,own,foes),null);
 assert.equal(moveChoice(1,-2,' mega'),'move 1 -2 mega');assert.equal(leadChoice([3,1],6),'team 312456');
});
test('simultaneous forced switches reserve unique bench members and pass if none remains',()=>{
 const party=[{active:true,condition:'0 fnt'},{active:true,condition:'0 fnt'},{condition:'100/100'},{condition:'100/100'}];
 assert.equal(switchChoices([true,true],party),'switch 3, switch 4');
 assert.equal(switchChoices([true,true],party.slice(0,3)),'switch 3, pass');
});
test('party and battle log track both active positions independently',()=>{
 const t=createPartyTracker(dex,[{species:'Jolteon'},{species:'Blastoise'}],[{},{}]);const log=createBattleLog({dex});
 for(const line of ['|switch|p1a: Jolteon|Jolteon|100/100','|switch|p1b: Blastoise|Blastoise|100/100','|switch|p2a: Golem|Golem|100/100','|switch|p2b: Charizard|Charizard|100/100']){t.event(line);log.format(line);}
 assert.equal(t.state.p1.filter(x=>x.active).length,2);assert.equal(t.state.p2.filter(x=>x.active).length,2);
 t.event('|-damage|p1a: Jolteon|40/100');assert.equal(t.state.p1[0].hp,40);assert.equal(t.state.p1[1].hp,100);
 t.event('|faint|p2a: Golem');assert.equal(t.state.p2[1].active,true);
 log.format('|detailschange|p1a: Jolteon|Jolteon-Mega');
 assert.match(log.format('|move|p1a: Jolteon|Thunderbolt|p2b: Charizard'),/Mega Jolteon/);
 assert.match(log.format('|move|p1b: Blastoise|Surf|p2b: Charizard'),/Blastoise/);
});
test('separate doubles builds are legal and preserve Mega and singles presets',()=>{
 const singles=buildCatalog(Dex,dex),before=JSON.stringify(singles),doubles=doublesCatalog(Dex,dex,singles);
 assert.equal(doubles.length,singles.length);assert.equal(JSON.stringify(singles),before);
 assert.ok(doubles.filter(p=>p.source.includes('Doubles Randbats')).length>200);
 for(const p of doubles)assert.deepEqual(validateTeam(Dex,dex,[p.set]),[],p.label);
 assert.equal(doubles.find(p=>p.id==='jolteonmega').set.item,'Jolteonite');
});
const set=(species,item,ability,moves)=>({species,item,ability,moves,nature:'Serious',level:100});
const team1=[set('Jolteon','Jolteonite','Volt Absorb',['Thunderbolt','Protect']),set('Blastoise','Leftovers','Torrent',['Surf','Protect']),set('Arcanine','Leftovers','Intimidate',['Flamethrower'])];
const team2=[set('Charizard','Charizardite Y','Blaze',['Heat Wave','Protect']),set('Golem','Leftovers','Sturdy',['Earthquake','Protect']),set('Venusaur','Leftovers','Overgrow',['Sludge Bomb'])];
test('real doubles battle accepts player two-lead choice, two targeted moves and Mega Evolution',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
 const ai=new ArenaAI(players.p2,dex,stream,{difficulty:'normal',rng:()=>.1});let err;const running=ai.start().catch(e=>{err=e});
 async function next(){for await(const chunk of players.p1)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');}
 try{
  await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenadoubles'})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(team1)})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack(team2)}));
  let r=await next();assert.ok(r.teamPreview);await players.p1.write('team 123');r=await next();assert.equal(r.active.length,2);assert.equal(r.active[0].canMegaEvo,'Jolteon-Mega',JSON.stringify(r));
  // Protect both leads to isolate Mega Evolution from targeting, fainting,
  // and forced switches. Read the actual simulator event before inspecting state.
  await players.p1.write('move 2 mega, move 2');
  let transformed=false;
  for await(const chunk of players.p1){
   for(const line of chunk.split('\n')){
    if(line.startsWith('|error|'))throw Error(line);
    if(line.startsWith('|detailschange|p1a:')&&line.includes('Jolteon-Mega'))transformed=true;
   }
   if(transformed)break;
  }
  assert.ok(transformed,'Mega event missing: '+stream.battle.log.join('\n'));assert.equal(stream.battle.p1.active[0].species.name,'Jolteon-Mega');assert.equal(stream.battle.p1.active[1].species.name,'Blastoise');assert.equal(err,undefined);
 }finally{await players.omniscient.writeEnd();await running;}
});
test('AI vs AI doubles finishes a real short battle',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),players=BattleStreams.getPlayerStreams(stream);
 const a=new ArenaAI(players.p1,dex,stream,{difficulty:'hard',rng:()=>.1}),b=new ArenaAI(players.p2,dex,stream,{difficulty:'easy',rng:()=>.2});
 const runs=[a.start(),b.start()];let outcome='';
 const read=(async()=>{for await(const chunk of players.omniscient){if(/\|win\||\|tie\|/.test(chunk)){outcome=chunk;return;}if(/\|turn\|100\b/.test(chunk)){outcome='turn-limit';return;}}})();
 try{
  await players.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarenadoubles'})+'\n>player p1 '+JSON.stringify({name:'One',team:Teams.pack(team1.slice(0,2))})+'\n>player p2 '+JSON.stringify({name:'Two',team:Teams.pack(team2.slice(0,2))}));
  await Promise.race([read,...runs.map(p=>p.then(()=>{if(!outcome)throw Error('AI stream ended early')}))]);assert.ok(outcome);
 }finally{await players.omniscient.writeEnd();await Promise.allSettled(runs);}
});
