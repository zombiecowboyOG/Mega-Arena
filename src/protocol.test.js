import {readFileSync} from 'node:fs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {parseCondition,sideOf,speciesOf,spriteURL,humanLine,createBattleLog,displaySpecies} from './protocol.js';import {customMegas,makeMod,officialMegas,checkReleaseSet} from './roster.js';
import {Dex} from '@pkmn/sim';
test('HP and status parsing',()=>{assert.deepEqual(parseCondition('125/271 par'),{hp:125,max:271,status:'par'});assert.equal(parseCondition('0 fnt').hp,0)});
test('Showdown protocol',()=>{assert.equal(sideOf('p1a: Jolteon'),'p1');assert.equal(speciesOf('Charizard-Mega-X, L100'),'Charizard-Mega-X');assert.equal(humanLine('|move|p1a: Jolteon|Thunderbolt|p2a: Charizard'),'Jolteon used Thunderbolt!')});
test('custom sprite fallback',()=>assert.match(spriteURL('Jolteon-Mega',true),/gen5-back\/jolteon.png$/));
test('approved stats and mod construction',()=>{const mod=makeMod(Dex);assert.equal(customMegas.length,21);assert.equal(mod.Pokedex.jolteonmega.baseStats.def,85);assert.equal(mod.Pokedex.golemmega.baseStats.def,160);assert.equal(mod.Pokedex.butterfreemega.abilities[0],'Magic Guard');assert.equal(mod.Pokedex.poliwrathmega.abilities[0],'Pure Power');assert.equal(mod.Abilities.fourarmed.name,'Four-Armed');});
test('readable Mega Evolution and charge events',()=>{
 const log=createBattleLog();
 assert.equal(log.format('|switch|p1a: Jolteon|Jolteon, L100|271/271'),'Go! Jolteon!');
 assert.equal(log.format('|detailschange|p1a: Jolteon|Jolteon-Mega, L100'),'Jolteon Mega Evolved into Mega Jolteon!');
 assert.equal(log.format('|-mega|p1a: Jolteon|Jolteon|Jolteonite'),'');
 assert.equal(log.format('|-damage|p1a: Jolteon|203/271'),'Mega Jolteon lost 25% HP!');
 assert.equal(log.format('|-start|p1a: Jolteon|Charge|[from] ability: Electromorphosis'),'Mega Jolteon became charged! Its next Electric-type attack will deal double damage.');
 assert.equal(log.format('|move|p1a: Jolteon|Thunderbolt|p2a: Charizard'),'Mega Jolteon used Thunderbolt!');
 assert.equal(log.format('|-end|p1a: Jolteon|Charge'),"Mega Jolteon's electric charge was used up!");
 assert.equal(log.format('|-anim|p1a: Jolteon|Thunderbolt|p2a: Charizard'),'');
});
test('opponent, effects, status and HP are clearly identified',()=>{
 const log=createBattleLog();
 assert.equal(displaySpecies('Charizard-Mega-X, L100'),'Mega Charizard X');
 assert.equal(log.format('|switch|p2a: Charizard|Charizard-Mega-X, L100|100/100'),'The opponent sent out Mega Charizard X!');
 assert.equal(log.format('|-boost|p2a: Charizard|atk|2'),"The opposing Mega Charizard X's Attack sharply rose!");
 assert.equal(log.format('|-status|p2a: Charizard|par'),'The opposing Mega Charizard X became paralyzed!');
 assert.equal(log.format('|-damage|p2a: Charizard|75/100 par'),'The opposing Mega Charizard X lost 25% HP!');
 assert.equal(log.format('|-heal|p2a: Charizard|81/100 par|[from] item: Leftovers'),'The opposing Mega Charizard X recovered 6% HP from Leftovers!');
 assert.equal(log.format('|-activate|p2a: Charizard|ability: Custom Ability'),"The opposing Mega Charizard X's Custom Ability activated!");
 log.reset();assert.equal(log.format('|move|p2a: Charizard|Flare Blitz|p1a: Jolteon'),'The opposing Charizard used Flare Blitz!');
});

test('approved Mega Butterfree artwork replaces only its custom Mega sprite',()=>{
 const approved='https://cdn.openart.ai/openart-ai/production/2026-12/create-image/WeDEadZNeblaLrL7w4Jh/0217963577667879e89f26b858b9d25ce524a85522bfdafd64fb8_1796357780975_7b546607.png';
 assert.equal(spriteURL('Butterfree-Mega'),approved);
 assert.equal(spriteURL('Butterfree-Mega',true),approved);
 assert.equal(spriteURL('Butterfree-Mega, L100'),approved);
 assert.match(spriteURL('Butterfree'),/gen5\/butterfree\.png$/);
 assert.match(spriteURL('Butterfree-Mega',true,{fallback:true}),/gen5-back\/butterfree\.png$/);
 assert.match(spriteURL('Beedrill-Mega'),/gen5\/beedrill-mega\.png$/);
});

test('lettered Mega variants resolve to Showdown Gen V front and back filenames',()=>{
 for(const [species,file] of [['Charizard-Mega-X','charizard-megax'],['Charizard-Mega-Y','charizard-megay'],['Mewtwo-Mega-X','mewtwo-megax'],['Mewtwo-Mega-Y','mewtwo-megay']]){
  assert.equal(spriteURL(species),'https://play.pokemonshowdown.com/sprites/gen5/'+file+'.png');
  assert.equal(spriteURL(species,true),'https://play.pokemonshowdown.com/sprites/gen5-back/'+file+'.png');
 }
});

test('Mega Raichu X and Y use dedicated bundled Gen V artwork',()=>{
 for(const [species,file] of [['Raichu-Mega-X','raichu-megax'],['Raichu-Mega-Y','raichu-megay']]){
  assert.equal(spriteURL(species),'./sprites/'+file+'.png');
  assert.equal(spriteURL(species,true),'./sprites/'+file+'-back.png');
 }
 assert.match(spriteURL('Raichu'),/gen5\/raichu\.png$/);
});

const bundledPairs=["staraptor-mega","scolipede-mega","scrafty-mega","eelektross-mega","pyroar-mega","malamar-mega","barbaracle-mega","dragalge-mega","falinks-mega"];
const bundledBackOnly=["raichu-megax","raichu-megay","absol-megaz","garchomp-megaz","lucario-megaz","golisopod-mega","baxcalibur-mega"];
const speciesKey=file=>file.replace(/-mega([xyz])$/,'-mega-$1');
function checkPNG(file){
 const data=readFileSync(new URL('../public/sprites/'+file+'.png',import.meta.url));
 assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 return data;
}
test('Z-A Megas have dedicated bundled front and rear PNGs',()=>{
 for(const file of bundledPairs){
  const species=speciesKey(file);
  assert.equal(spriteURL(species),'./sprites/'+file+'.png');
  assert.equal(spriteURL(species,true),'./sprites/'+file+'-back.png');
  assert.notDeepEqual(checkPNG(file),checkPNG(file+'-back'));
  assert.equal(spriteURL(species,true,{fallback:true}),'https://play.pokemonshowdown.com/sprites/gen5-back/'+file+'.png');
 }
});
test('Z-A rear-only replacements retain existing front sources',()=>{
 for(const file of bundledBackOnly){
  const species=speciesKey(file);
  assert.equal(spriteURL(species,true),'./sprites/'+file+'-back.png');
  checkPNG(file+'-back');
  assert.equal(spriteURL(species),file.startsWith('raichu-')?'./sprites/'+file+'.png':'https://play.pokemonshowdown.com/sprites/gen5/'+file+'.png');
 }
});
