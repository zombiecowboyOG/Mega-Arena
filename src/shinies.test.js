import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {loadShinies,hasShiny,shinyEnabled,toggleShiny,createShinyBattle,shinyKey,SHINY_ODDS} from './shinies.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('one roll per actual form per battle, no AI or spectator rolls',()=>{
 const collection=loadShinies(null);let rolls=0,saves=0;
 const battle=createShinyBattle(collection,{rng:()=>{rolls++;return rolls===1?1/SHINY_ODDS:0},onUnlock:()=>saves++});
 assert.equal(battle.enter('charizard','Charizard'),false);
 assert.equal(battle.enter('charizard','Charizard'),false);
 assert.equal(battle.enter('blastoise','Blastoise','p2'),false);
 assert.equal(rolls,1);
 assert.equal(battle.enter('blastoise','Blastoise'),true);
 assert.equal(saves,1);assert.equal(battle.isShiny('blastoise'),true);
 assert.deepEqual(battle.takeDiscoveries('blastoise'),[['blastoise','Blastoise']]);
 assert.deepEqual(battle.takeDiscoveries(),[]);
 assert.equal(createShinyBattle(collection,{enabled:false,rng:()=>{throw Error('spectator roll')}}).enter('pikachu','Pikachu'),false);
 assert.equal(createShinyBattle(collection,{rng:()=>0}).enter('charizard','Charizard'),true);
});
test('unlocks survive reload, preferences can be disabled without rerolling',()=>{
 const collection=loadShinies(null);createShinyBattle(collection,{rng:()=>0}).enter('meowstic','Meowstic');
 assert.equal(toggleShiny(collection,'meowstic'),true);
 const restored=loadShinies(JSON.stringify(collection));
 assert.equal(hasShiny(restored,'meowstic'),true);assert.equal(shinyEnabled(restored,'meowstic'),false);
 assert.equal(toggleShiny(restored,'meowsticf'),false);
 const battle=createShinyBattle(restored,{rng:()=>{throw Error('unlocked roll')}});
 assert.equal(battle.enter('meowstic','Meowstic'),false);
 assert.equal(battle.isShiny('meowstic'),false);
 assert.equal(toggleShiny(restored,'meowstic'),true);
 assert.equal(battle.isShiny('meowstic'),false);
 assert.equal(createShinyBattle(restored).isShiny('meowstic'),true);
});
test('Mega shares its base unlock; distinct starting forms stay separate',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 assert.equal(shinyKey(dex,'Charizard-Mega-X'),shinyKey(dex,'Charizard'));
 assert.equal(shinyKey(dex,'Charizard-Mega-Y'),shinyKey(dex,'Charizard'));
 assert.equal(shinyKey(dex,'Fearow-Mega'),shinyKey(dex,'Fearow'));
 assert.notEqual(shinyKey(dex,'Raticate-Alola'),shinyKey(dex,'Raticate'));
 assert.notEqual(shinyKey(dex,'Meowstic-F'),shinyKey(dex,'Meowstic'));
});
test('shiny sprite resolver handles official Megas, ZA and custom fallback',()=>{
 assert.match(spriteURL('Charizard',true,{shiny:true}),/gen5-back-shiny\/charizard\.png$/);
 assert.match(spriteURL('Charizard-Mega-X',false,{shiny:true}),/gen5-shiny\/charizard-megax\.png$/);
 assert.match(spriteURL('Clefable-Mega',true,{shiny:true}),/pokemon\/back\/shiny\/10278\.png$/);
 assert.match(spriteURL('Clefable-Mega',false,{shiny:true}),/pokemon\/shiny\/10278\.png$/);
 assert.match(spriteURL('Fearow-Mega',true,{shiny:true,fallback:true}),/gen5-back-shiny\/fearow\.png$/);
 assert.equal(spriteNeedsMegaMark('Fearow-Mega',true,{shiny:true,fallback:true}),true);
 // Dedicated artwork needs no Mega marker; fallback still uses the marked base sprite.
 assert.equal(spriteURL('Fearow-Mega',true),'./sprites/fearow-mega-back.png');
 assert.equal(spriteURL('Fearow-Mega',false,{shiny:true}),'./sprites/fearow-mega-shiny.png');
 assert.equal(spriteURL('Fearow-Mega',true,{shiny:true}),'./sprites/fearow-mega-back-shiny.png');
 assert.equal(spriteNeedsMegaMark('Fearow-Mega',true),false);
 assert.equal(spriteNeedsMegaMark('Fearow-Mega',true,{shiny:true}),false);
});
test('actual simulator triggers shiny entry hook for lead and switches',{timeout:15000},async()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const battleStream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battleStream);
 const pack=sets=>Teams.pack(sets.map(([species,ability])=>({species,ability,moves:['Protect'],level:100,nature:'Serious'})));
 const requests=async stream=>{for await(const chunk of stream){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const read=()=>Promise.all([requests(streams.p1),requests(streams.p2)]);
 const write=(a,b)=>Promise.all([streams.p1.write(a),streams.p2.write(b)]);
 const collection=loadShinies(null);let rolls=0;
 const shinyBattle=createShinyBattle(collection,{rng:()=>{rolls++;return 0}});
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'}));
  battleStream.battle.megaArenaShinyEntry=p=>shinyBattle.enter(shinyKey(dex,p.set.species),p.set.species,p.side.id);
  await streams.omniscient.write('>player p1 '+JSON.stringify({name:'Player',team:pack([['Jolteon','Volt Absorb'],['Blastoise','Torrent']])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:pack([['Charizard','Blaze']])}));
  const [a,b]=await read();if(a.teamPreview&&b.teamPreview){await write('team 12','team 1');await read();}
  assert.equal(hasShiny(collection,'jolteon'),true);assert.equal(hasShiny(collection,'blastoise'),false);assert.equal(rolls,1);
  await write('switch 2','move 1');const [afterSwitch]=await read();assert.equal(hasShiny(collection,'blastoise'),true);assert.equal(rolls,2);
  const jolteonSlot=afterSwitch.side.pokemon.findIndex(p=>!p.active&&p.details.startsWith('Jolteon'))+1;
  assert.ok(jolteonSlot);
  await write('switch '+jolteonSlot,'move 1');await read();assert.equal(rolls,2);assert.equal(hasShiny(collection,'charizard'),false);
 }finally{await streams.omniscient.writeEnd();}
});

test('custom Mega Butterfree uses its own shiny front and back sprites',()=>{
 assert.equal(spriteURL('Butterfree-Mega',false,{shiny:true}),'./sprites/butterfree-mega-shiny.png');
 assert.equal(spriteURL('Butterfree-Mega',true,{shiny:true}),'./sprites/butterfree-mega-back-shiny.png');
 assert.equal(spriteNeedsMegaMark('Butterfree-Mega',true,{shiny:true}),false);
 assert.match(spriteURL('Butterfree-Mega',true,{shiny:true,fallback:true}),/gen5-back-shiny\/butterfree\.png$/);
});
