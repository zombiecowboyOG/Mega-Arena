import {PNG} from 'pngjs';
import {zaSprites} from './za-sprites.js';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {parseCondition,sideOf,speciesOf,spriteURL,spriteNeedsMegaMark,humanLine,createBattleLog,displaySpecies} from './protocol.js';import {customMegas,makeMod,officialMegas,checkReleaseSet} from './roster.js';
import {Dex} from '@pkmn/sim';
test('HP and status parsing',()=>{assert.deepEqual(parseCondition('125/271 par'),{hp:125,max:271,status:'par'});assert.equal(parseCondition('0 fnt').hp,0)});
test('Showdown protocol',()=>{assert.equal(sideOf('p1a: Jolteon'),'p1');assert.equal(speciesOf('Charizard-Mega-X, L100'),'Charizard-Mega-X');assert.equal(humanLine('|move|p1a: Jolteon|Thunderbolt|p2a: Charizard'),'Jolteon used Thunderbolt!')});
test('custom sprite fallback',()=>assert.match(spriteURL('Jolteon-Mega',true),/gen5-back\/jolteon.png$/));
test('approved stats and mod construction',()=>{const mod=makeMod(Dex);assert.equal(customMegas.length,50);assert.equal(mod.Pokedex.hypnomega.abilities[0],'Unaware');assert.deepEqual(mod.Pokedex.hypnomega.baseStats,{hp:85,atk:83,def:90,spa:108,spd:135,spe:82});assert.equal(mod.Pokedex.cloystermega.abilities[0],'Skill Link');assert.deepEqual(mod.Pokedex.cloystermega.baseStats,{hp:50,atk:130,def:215,spa:105,spd:70,spe:55});assert.equal(mod.Pokedex.mukmega.abilities[0],'Stamina');assert.deepEqual(mod.Pokedex.mukmega.baseStats,{hp:105,atk:130,def:100,spa:75,spd:125,spe:65});assert.equal(mod.Pokedex.rapidashmega.abilities[0],'Magic Guard');assert.deepEqual(mod.Pokedex.rapidashmega.baseStats,{hp:65,atk:130,def:80,spa:100,spd:95,spe:130});assert.equal(mod.Pokedex.jolteonmega.baseStats.def,85);assert.equal(mod.Pokedex.golemmega.baseStats.def,160);assert.equal(mod.Pokedex.butterfreemega.abilities[0],'Magic Guard');assert.equal(mod.Pokedex.poliwrathmega.abilities[0],'Pure Power');assert.equal(mod.Abilities.fourarmed.name,'Four-Armed');});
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

test('custom Mega Butterfree uses distinct battle sprites',()=>{
 const approved='./sprites/butterfree-mega.png';
 assert.equal(spriteURL('Butterfree-Mega'),approved);
 assert.equal(spriteURL('Butterfree-Mega',true),'./sprites/butterfree-mega-back.png');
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


function checkPNG(file){
 const data=readFileSync(new URL('../public/sprites/'+file+'.png',import.meta.url));
 const png=PNG.sync.read(data);
 assert.equal(png.width,96,file);assert.equal(png.height,96,file);
 let opaque=0,transparent=0;
 for(let i=3;i<png.data.length;i+=4){if(png.data[i])opaque++;else transparent++}
 assert.ok(opaque>0&&transparent>0,file+' must be a visible transparent battle sprite');
 return data;
}
test('Mega Raticate uses the bundled front sprite from both sides',()=>{
 assert.equal(spriteURL('Raticate-Mega, L100'),'./sprites/raticate-mega.png');
 assert.equal(spriteURL('raticatemega',true),'./sprites/raticate-mega.png');
 assert.equal(spriteURL('Raticate-Mega',false,{shiny:true}),'./sprites/raticate-mega-shiny.png');
 assert.equal(spriteURL('Raticate-Mega',true,{shiny:true}),'./sprites/raticate-mega-shiny.png');
 assert.match(spriteURL('Raticate'),/gen5\/raticate\.png$/);
 assert.match(spriteURL('Raticate-Mega',true,{fallback:true}),/gen5-back\/raticate\.png$/);
 assert.equal(spriteNeedsMegaMark('Raticate-Mega',true,{fallback:true}),true);
});

test('Mega Fearow uses the bundled front sprite from both sides',()=>{
 assert.equal(spriteURL('Fearow-Mega, L100'),'./sprites/fearow-mega.png');
 assert.equal(spriteURL('fearowmega',true),'./sprites/fearow-mega.png');
 assert.equal(spriteURL('Fearow-Mega',false,{shiny:true}),'./sprites/fearow-mega-shiny.png');
 assert.equal(spriteURL('Fearow-Mega',true,{shiny:true}),'./sprites/fearow-mega-shiny.png');
 assert.equal(spriteNeedsMegaMark('Fearow-Mega',true,{shiny:true}),false);
 assert.match(spriteURL('Fearow'),/gen5\/fearow\.png$/);
 assert.match(spriteURL('Fearow-Mega',true,{fallback:true}),/gen5-back\/fearow\.png$/);
 assert.equal(spriteNeedsMegaMark('Fearow-Mega',true,{fallback:true}),true);
});

test('Mega Arbok uses the bundled front sprite from both sides',()=>{
 assert.equal(spriteURL('Arbok-Mega, L100'),'./sprites/arbok-mega.png');
 assert.equal(spriteURL('arbokmega',true),'./sprites/arbok-mega.png');
 assert.equal(spriteURL('Arbok-Mega',true,{fallback:true}),spriteURL('Arbok',true));
});

test('every released Z-A Mega resolves to a valid local front and rear PNG',()=>{
 assert.equal(zaSprites.length,44);
 for(const {key} of zaSprites){
  for(const species of [key.replace(/-mega([xyz])$/,'-mega-$1'),key.replace(/-/g,'')]){
   const shared=key==='meowstic-f-mega'?'meowstic-m-mega':key;
   assert.equal(spriteURL(species),'./sprites/'+shared+'.png');
   assert.equal(spriteURL(species,true),'./sprites/'+shared+'-back.png');
  }
  assert.notDeepEqual(checkPNG(key),checkPNG(key+'-back'),key);
 }
 assert.equal(spriteURL('Meowstic-Male-Mega'),'./sprites/meowstic-m-mega.png');
 assert.equal(spriteURL('Meowstic-Female-Mega',true),'./sprites/meowstic-m-mega-back.png');
});

test('Tatsugiri and Meowstic form labels and sprites preserve their identities',()=>{
 for(const [species,label,file] of [['Tatsugiri','Tatsugiri (Curly)','tatsugiri'],['Tatsugiri-Droopy','Tatsugiri (Droopy)','tatsugiri-droopy'],['Tatsugiri-Stretchy','Tatsugiri (Stretchy)','tatsugiri-stretchy'],['Meowstic','Meowstic (Male)','meowstic'],['Meowstic-F','Meowstic (Female)','meowstic-f']]){
  assert.equal(displaySpecies(species),label);assert.match(spriteURL(species),new RegExp('/'+file+'\\.png$'));
 }
 for(const form of ['Curly','Droopy','Stretchy'])assert.equal(displaySpecies('Tatsugiri-'+form+'-Mega'),'Mega Tatsugiri ('+form+')');
 assert.equal(spriteURL('Meowstic-M-Mega'),spriteURL('Meowstic-F-Mega'));
 assert.equal(spriteURL('Meowstic-M-Mega',true),spriteURL('Meowstic-F-Mega',true));
});

const bundledCustomMegas = new Set(['Butterfree','Raticate','Fearow','Arbok','Sandslash','Nidoking','Ninetales','Wigglytuff','Vileplume','Parasect','Venomoth','Dugtrio','Persian','Golduck','Tentacruel','Golem','Arcanine','Machamp','Nidoqueen','Poliwrath','Rapidash','Dodrio','Dewgong']);

test('approved custom Megas resolve front sprites from both sides, with separate rear art for Butterfree',()=>{
 for(const base of bundledCustomMegas){
  const key=base.toLowerCase()+'-mega';
  for(const back of [false,true]){
   const facing=key+(back&&base==='Butterfree'?'-back':'');
   for(const shiny of [false,true]){
    const file=facing+(shiny?'-shiny':'');
    assert.equal(spriteURL(base+'-Mega',back,{shiny}),'./sprites/'+file+'.png');
    assert.equal(spriteNeedsMegaMark(base+'-Mega',back,{shiny}),false);
    assert.equal(spriteURL(base+'-Mega',back,{shiny,fallback:true}),spriteURL(base,back,{shiny}));
    checkPNG(file);
   }
  }
 }
});

test('Mega fallback mark distinguishes custom Mega forms from base forms and dedicated sprites',()=>{
 for(const mega of customMegas){
  for(const back of [false,true]){
   assert.equal(spriteNeedsMegaMark(mega.name,back),!bundledCustomMegas.has(mega.base),mega.name);
   assert.equal(spriteNeedsMegaMark(mega.name.toLowerCase().replace(/[^a-z0-9]/g,''),back),!bundledCustomMegas.has(mega.base),mega.name+' normalized');
   assert.equal(spriteNeedsMegaMark(mega.base,back),false,mega.base);
   if(!bundledCustomMegas.has(mega.base))assert.equal(spriteURL(mega.name,back),spriteURL(mega.base,back));
  }
 }
 for(const species of ['Charizard-Mega-X','Beedrill-Mega','Raichu-Mega-X','Venusaur-Mega','Groudon-Primal'])assert.equal(spriteNeedsMegaMark(species),false,species);
 assert.equal(spriteNeedsMegaMark('Butterfree-Mega',false,{fallback:true}),true);
});

test('punctuation in species names does not break normal or shiny sprite paths',()=>{
 const pairs=[['Porygon-Z','porygonz'],['Ting-Lu','tinglu'],['Chi-Yu','chiyu'],['Chien-Pao','chienpao'],['Wo-Chien','wochien'],['Ho-Oh','hooh'],['Jangmo-o','jangmoo'],['Hakamo-o','hakamoo'],['Kommo-o','kommoo'],['Mr. Mime','mrmime'],['Type: Null','typenull'],['Farfetch’d','farfetchd'],['Mr. Mime-Galar','mrmime-galar'],['Kommo-o-Totem','kommoo-totem'],['Raichu-Alola','raichu-alola']];
 for(const [name,file] of pairs)for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(name,back,{shiny}), 'https://play.pokemonshowdown.com/sprites/gen5'+(back?'-back':'')+(shiny?'-shiny':'')+'/'+file+'.png',name);
 }
});
test('Dex species metadata normalizes multiword forme suffixes without removing the species-form separator',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 for(const [name,file] of [['Tauros-Paldea-Aqua','tauros-paldeaaqua'],['Porygon-Z','porygonz'],['Ting-Lu','tinglu'],['Urshifu-Rapid-Strike','urshifu-rapidstrike'],['Charizard-Mega-X','charizard-megax'],['Raichu-Alola','raichu-alola']]){
  assert.equal(spriteURL(name,false,{dexSpecies:dex.species.get(name)}),'https://play.pokemonshowdown.com/sprites/gen5/'+file+'.png',name);
 }
});
