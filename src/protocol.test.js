import {PNG} from 'pngjs';
import {zaSprites} from './za-sprites.js';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {parseCondition,sideOf,speciesOf,spriteURL,spriteNeedsMegaMark,mirrorSpriteURLs,missingSpriteArtwork,humanLine,createBattleLog,displaySpecies} from './protocol.js';import {customMegas,makeMod,officialMegas,checkReleaseSet} from './roster.js';
import {Dex} from '@pkmn/sim';
test('HP and status parsing',()=>{assert.deepEqual(parseCondition('125/271 par'),{hp:125,max:271,status:'par'});assert.equal(parseCondition('0 fnt').hp,0)});
test('Showdown protocol',()=>{assert.equal(sideOf('p1a: Jolteon'),'p1');assert.equal(speciesOf('Charizard-Mega-X, L100'),'Charizard-Mega-X');assert.equal(humanLine('|move|p1a: Jolteon|Thunderbolt|p2a: Charizard'),'Jolteon used Thunderbolt!')});
test('custom sprite fallback',()=>assert.match(spriteURL('Jolteon-Mega',true,{fallback:true}),/gen5-back\/jolteon.png$/));
test('approved stats and mod construction',()=>{const mod=makeMod(Dex);assert.ok(customMegas.length>=265,'Do not lose already integrated custom Mega entries');assert.equal(new Set(customMegas.map(m=>m.name)).size,customMegas.length,'Unique custom Mega entries');for(const m of customMegas){const key=m.name.toLowerCase().replace(/[^a-z0-9]/g,'');assert.ok(mod.Pokedex[key],m.name+' must exist in the mod');assert.deepEqual(mod.Pokedex[key].baseStats,m.stats,m.name);assert.deepEqual(mod.Pokedex[key].types,m.types,m.name);assert.equal(mod.Pokedex[key].abilities[0],m.ability,m.name);}assert.equal(mod.Pokedex.jumpluffmega.abilities[0],'Wind Rider');assert.deepEqual(mod.Pokedex.jumpluffmega.baseStats,{hp:75,atk:95,def:80,spa:55,spd:105,spe:150});assert.equal(mod.Pokedex.politoedmega.abilities[0],'Drizzle');assert.deepEqual(mod.Pokedex.politoedmega.baseStats,{hp:90,atk:80,def:105,spa:115,spd:130,spe:80});assert.equal(mod.Pokedex.sudowoodomega.abilities[0],'Petrified Wood');assert.deepEqual(mod.Pokedex.sudowoodomega.baseStats,{hp:70,atk:130,def:155,spa:30,spd:95,spe:30});assert.ok(mod.Learnsets.sudowoodo.learnset.hornleech);assert.equal(mod.Pokedex.azumarillmega.abilities[0],'Water Bubble');assert.deepEqual(mod.Pokedex.azumarillmega.baseStats,{hp:100,atk:70,def:110,spa:70,spd:110,spe:60});assert.equal(mod.Pokedex.bellossommega.abilities[0],'Dancer');assert.deepEqual(mod.Pokedex.bellossommega.baseStats,{hp:75,atk:70,def:115,spa:120,spd:125,spe:85});assert.equal(mod.Pokedex.hypnomega.abilities[0],'Unaware');assert.deepEqual(mod.Pokedex.hypnomega.baseStats,{hp:85,atk:83,def:90,spa:108,spd:135,spe:82});assert.equal(mod.Pokedex.cloystermega.abilities[0],'Skill Link');assert.deepEqual(mod.Pokedex.cloystermega.baseStats,{hp:50,atk:130,def:215,spa:105,spd:70,spe:55});assert.equal(mod.Pokedex.mukmega.abilities[0],'Stamina');assert.deepEqual(mod.Pokedex.mukmega.baseStats,{hp:105,atk:130,def:100,spa:75,spd:125,spe:65});assert.equal(mod.Pokedex.rapidashmega.abilities[0],'Magic Guard');assert.deepEqual(mod.Pokedex.rapidashmega.baseStats,{hp:65,atk:130,def:80,spa:100,spd:95,spe:130});assert.equal(mod.Pokedex.jolteonmega.baseStats.def,85);assert.equal(mod.Pokedex.golemmega.baseStats.def,160);assert.equal(mod.Pokedex.butterfreemega.abilities[0],'Magic Guard');assert.equal(mod.Pokedex.poliwrathmega.abilities[0],'Pure Power');assert.equal(mod.Abilities.fourarmed.name,'Four-Armed');});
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


function checkPNG(file,canvas=96,height=canvas){
 const data=readFileSync(new URL('../public/sprites/'+file+'.png',import.meta.url));
 const png=PNG.sync.read(data);
 assert.equal(png.width,canvas,file);assert.equal(png.height,height,file);
 let opaque=0,transparent=0;
 for(let i=3;i<png.data.length;i+=4){if(png.data[i])opaque++;else transparent++}
 assert.ok(opaque>0&&transparent>0,file+' must be a visible transparent battle sprite');
 return data;
}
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

test('custom Megas use marked base sprites in both palettes and views, except where dedicated approved artwork is available',()=>{
 for(const mega of customMegas){
  const dedicated=['Butterfree','Raticate','Raticate-Alola','Arbok','Sandslash','Sandslash-Alola','Arcanine','Jolteon','Roserade','Miltank','Carracosta','Fearow','Plusle','Golem','Vileplume','Muk','Nidoqueen','Nidoking','Ninetales','Ninetales-Alola','Wigglytuff','Lapras','Machamp','Poliwrath','Espeon','Xatu','Crobat','Ariados','Beautifly','Kingdra','Diggersby','Bouffalant','Emolga','Leavanny','Mamoswine','Sirfetch’d','Hitmonlee','Hitmonchan','Weezing','Weezing-Galar','Seaking','Slurpuff','Clawitzer'].includes(mega.base);
  const forms=[mega.name,mega.name.toLowerCase().replace(/[^a-z0-9]/g,''),mega.name+', L100'];
  for(const back of [false,true])for(const shiny of [false,true]){
   const options={shiny};
   const base=spriteURL(mega.base,back,options);
   const file=mega.base.toLowerCase().replace(/[^a-z0-9-]/g,'')+'-mega'+(back?'-back':'')+(shiny?'-shiny':'');
   for(const form of forms){
    assert.equal(spriteURL(form,back,options),dedicated?'./sprites/'+file+'.png':base,form);
    assert.equal(spriteNeedsMegaMark(form,back,options),!dedicated,form);
   }
   assert.equal(spriteNeedsMegaMark(mega.base,back,options),false,mega.base);
   if(dedicated){
    const hdSizes={Ninetales:[1424,1105],'Ninetales-Alola':[1312,1199],Wigglytuff:[1312,1199],Nidoking:[1374,1145],Nidoqueen:back?[1306,1205]:[1305,1205],'Carracosta':[1536,1024],'Clawitzer':back?[1268,1241]:[1265,1244],'Espeon':[1254,1254],'Golem':[1312,1199],'Hitmonchan':[1254,1254],'Hitmonlee':[1254,1254],'Lapras':[1254,1254],'Seaking':back?[1448,1086]:[1254,1254],'Weezing-Galar':[1254,1254],'Weezing':[1254,1254],Butterfree:back?[1254,1254]:[1341,1173],Raticate:back?[1459,1078]:[1254,1254],'Raticate-Alola':back?[1319,1192]:[1323,1189],Fearow:[1470,1070],Arbok:[1254,1254],Sandslash:[1312,1199],'Sandslash-Alola':back?[1306,1205]:[1304,1206]};
    checkPNG(file,...(hdSizes[mega.base]??[mega.base==='Weezing-Galar'?112:96]));
    assert.equal(spriteURL(mega.name,back,{shiny,fallback:true}),base);
    assert.equal(spriteNeedsMegaMark(mega.name,back,{shiny,fallback:true}),true);
   }
  }
 }
 for(const species of ['Charizard-Mega-X','Beedrill-Mega','Raichu-Mega-X','Venusaur-Mega','Groudon-Primal'])assert.equal(spriteNeedsMegaMark(species),false,species);
});

test('punctuation in species names does not break normal or shiny sprite paths',()=>{
 const pairs=[['Basculin-Blue-Striped','basculin-bluestriped'],['Basculin-Blue-Striped-Mega','basculin-bluestriped'],['Porygon-Z','porygonz'],['Ting-Lu','tinglu'],['Chi-Yu','chiyu'],['Chien-Pao','chienpao'],['Wo-Chien','wochien'],['Ho-Oh','hooh'],['Jangmo-o','jangmoo'],['Hakamo-o','hakamoo'],['Kommo-o','kommoo'],['Mr. Mime','mrmime'],['Type: Null','typenull'],['Farfetch’d','farfetchd'],['Mr. Mime-Galar','mrmime-galar'],['Kommo-o-Totem','kommoo-totem'],['Raichu-Alola','raichu-alola']];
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

test('All Therian Mega sprite paths use the correct hyphenated base form in both palettes and views',()=>{for(const family of ['Tornadus','Thundurus','Landorus'])for(const back of [false,true])for(const shiny of [false,true]){const base=family+'-Therian',expected='https://play.pokemonshowdown.com/sprites/gen5'+(back?'-back':'')+(shiny?'-shiny':'')+'/'+family.toLowerCase()+'-therian.png';for(const name of [base,base+'-Mega',(base+'-Mega').toLowerCase().replace(/[^a-z0-9]/g,''),base+'-Mega, L100'])assert.equal(spriteURL(name,back,{shiny}),expected,name);assert.ok(spriteNeedsMegaMark(base+'-Mega',back,{shiny}));}});

test('independent sprite mirror preserves identity and provides alternate views',()=>{
 const normal=mirrorSpriteURLs(Dex.species.get('Pikachu'),true,{shiny:true});
 assert.ok(normal.some(u=>u.includes('/back/shiny/25.png')));
 assert.ok(normal.some(u=>u.endsWith('/shiny/25.png')&&!u.includes('/back/')));
 assert.ok(normal.some(u=>u.endsWith('/25.png')&&!u.includes('/shiny/')));
 assert.ok(normal.every(u=>u.includes('raw.githubusercontent.com/PokeAPI/sprites/')));
 assert.deepEqual(mirrorSpriteURLs(Dex.species.get('Raichu-Alola'),true),[]);
 assert.deepEqual(mirrorSpriteURLs(Dex.species.get('No such pokemon')),[]);
 const placeholder=missingSpriteArtwork('Pikachu');
 assert.match(placeholder,/^data:image\/svg\+xml;charset=utf-8,/);
 assert.match(decodeURIComponent(placeholder),/Pikachu — artwork unavailable/);
 assert.match(decodeURIComponent(missingSpriteArtwork('A & B')),/A &amp; B/);
});

 test('Mega Golem uses its approved height and weight',()=>{ const dex=Dex.mod('megaarena',makeMod(Dex));const golem=dex.species.get('Golem-Mega');assert.equal(golem.heightm,1.6);assert.equal(golem.weightkg,340);});

test('Mega Vileplume uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const vileplume=dex.species.get('Vileplume-Mega');assert.equal(vileplume.heightm,1.7);assert.equal(vileplume.weightkg,35);});

test('Mega Muk uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const muk=dex.species.get('Muk-Mega');assert.equal(muk.heightm,1.8);assert.equal(muk.weightkg,85);});

test('Mega Nidoking uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const nidoking=dex.species.get('Nidoking-Mega');assert.equal(nidoking.heightm,2);assert.equal(nidoking.weightkg,120);});

test('Mega Lapras uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const lapras=dex.species.get('Lapras-Mega');assert.equal(lapras.heightm,3.2);assert.equal(lapras.weightkg,380);});

test('Mega Machamp uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const machamp=dex.species.get('Machamp-Mega');assert.equal(machamp.heightm,2);assert.equal(machamp.weightkg,185);});

 test('Mega Poliwrath uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const poliwrath=dex.species.get('Poliwrath-Mega');assert.equal(poliwrath.heightm,1.6);assert.equal(poliwrath.weightkg,84);});

test('Mega Espeon uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const espeon=dex.species.get('Espeon-Mega');assert.equal(espeon.heightm,1.1);assert.equal(espeon.weightkg,29.5);});

test('Mega Xatu uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const xatu=dex.species.get('Xatu-Mega');assert.equal(xatu.heightm,1.8);assert.equal(xatu.weightkg,24);});

test('Mega Crobat uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const crobat=dex.species.get('Crobat-Mega');assert.equal(crobat.heightm,2.1);assert.equal(crobat.weightkg,80);});

test('Mega Ariados uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const ariados=dex.species.get('Ariados-Mega');assert.equal(ariados.heightm,1.5);assert.equal(ariados.weightkg,56);});


test('Mega Beautifly uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const beautifly=dex.species.get('Beautifly-Mega');assert.equal(beautifly.heightm,1.2);assert.equal(beautifly.weightkg,35);});


test('Mega Kingdra uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const kingdra=dex.species.get('Kingdra-Mega');assert.equal(kingdra.heightm,2.3);assert.equal(kingdra.weightkg,185);});


test('Mega Diggersby uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const diggersby=dex.species.get('Diggersby-Mega');assert.equal(diggersby.heightm,0.9);assert.equal(diggersby.weightkg,85);});

test('Mega Bouffalant uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const bouffalant=dex.species.get('Bouffalant-Mega');assert.equal(bouffalant.heightm,1.7);assert.equal(bouffalant.weightkg,185);});

test('Mega Emolga uses its approved height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));const emolga=dex.species.get('Emolga-Mega');assert.equal(emolga.heightm,0.5);assert.equal(emolga.weightkg,7.5);});


test('Volume 10 approved normal and shiny sprite pairs preserve binary alpha and native geometry',()=>{
 for(const name of ['hitmonlee','hitmonchan','weezing','weezing-galar','seaking','slurpuff']){
  for(const back of [false,true]){
   const stem=name+'-mega'+(back?'-back':'');
   const size=name==='slurpuff'?[96]:name==='seaking'&&back?[1448,1086]:[1254];
   const normal=PNG.sync.read(checkPNG(stem,...size));
   const shiny=PNG.sync.read(checkPNG(stem+'-shiny',...size));
   for(let i=3;i<normal.data.length;i+=4){
    assert.ok(normal.data[i]===0||normal.data[i]===255,stem+' alpha must be binary');
    assert.equal(shiny.data[i],normal.data[i],stem+' shiny silhouette must match');
   }
   assert.notDeepEqual(normal.data,shiny.data,stem+' shiny must have distinct colors');
  }
 }
});

test('Clawitzer approved quartet resolves and preserves release PNG integrity',()=>{
 for(const back of [false,true])for(const shiny of [false,true]){
  const url=spriteURL('Clawitzer-Mega',back,{shiny});
  const file='clawitzer-mega'+(back?'-back':'')+(shiny?'-shiny':'');
  assert.equal(url,'./sprites/'+file+'.png');
  assert.equal(spriteNeedsMegaMark('Clawitzer-Mega',back,{shiny}),false);
  const png=PNG.sync.read(checkPNG(file,...(back?[1268,1241]:[1265,1244])));
  for(let i=3;i<png.data.length;i+=4)assert.ok(png.data[i]===0||png.data[i]===255);
 }
});

test('Mega Raticate and Butterfree use their measured height and weight',()=>{const dex=Dex.mod('megaarena',makeMod(Dex));for(const [name,height,weight] of [['Raticate-Mega',0.9,30],['Butterfree-Mega',1.3,39]]){const s=dex.species.get(name);assert.equal(s.heightm,height);assert.equal(s.weightkg,weight);}});
