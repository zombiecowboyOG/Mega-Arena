import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
const focus=process.env.EXPERIMENT_FOCUS,variant=process.env.EXPERIMENT_VARIANT,format=process.env.EXPERIMENT_FORMAT;
const candidates={sawsbuckmega:'Grassy Surge',sawsbucksummermega:'Drought',sawsbuckautumnmega:'Wind Rider',sawsbuckwintermega:'Thick Fat'};
const mon=(species,item,ability,moves)=>({species,item,ability,moves,level:100,nature:'Serious'});
test('Seasonal form and ability verified in actual battle',{timeout:20000,skip:!focus},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m);
 m.ability=variant==='experimental'?candidates[focus]:'Sap Sipper';
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
 assert.equal(dex.species.get(m.base).name,m.base,JSON.stringify({alias:dex.getAlias?.(id(m.base)),data:dex.data.Pokedex[id(m.base)]?.name,form:dex.data.Pokedex[id(m.base)]?.forme}));
 const p=builds.find(x=>x.id===focus);assert.equal(p.set.species,m.base);requireValidTeam(Dex,dex,[p.set]);
 const doubles=format==='doubles';
 const foe=mon('Tornadus','','Prankster',['Gust','Flamethrower','Ice Beam','Splash']);
 const ally=mon('Whimsicott','','Prankster',['Tailwind','Splash']);
 const dummy=mon('Blissey','','Natural Cure',['Splash']);
 const own={...p.set,moves:['Protect','Swords Dance']};
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 async function request(s){for await(const chunk of s)for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');}
 async function choose(a,b){await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);}
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:doubles?'gen9megaarenadoubles':'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack(doubles?[own,ally]:[own])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack(doubles?[foe,dummy]:[foe])}));
  const [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)await choose(doubles?'team 12':'team 1',doubles?'team 12':'team 1');
  const battle=stream.battle,p=()=>battle.p1.active[0];
  assert.equal(p().species.name,m.base);
  await choose('move 1 mega'+(doubles?', move 2':''),'move 4'+(doubles?', move 1':''));
  assert.equal(p().species.name,m.name);assert.equal(p().ability,id(m.ability));
  if(m.ability==='Drought')assert.equal(battle.field.weather,'sunnyday');
  if(m.ability==='Grassy Surge')assert.equal(battle.field.terrain,'grassyterrain');
  if(m.ability==='Wind Rider'){
   const hp=p().hp,atk=p().boosts.atk;
   await choose('move 2'+(doubles?', move 1':''),'move 1'+(doubles?' 1, move 1':''));
   assert.equal(p().hp,hp,'Wind attack must be blocked');
   assert.ok(p().boosts.atk>=atk+3,'Wind attack must raise Attack in addition to Swords Dance');
  }
  if(m.ability==='Thick Fat'){
   // Exercise actual Fire/Ice hits after Mega Evolution with fixed battle seed.
   const before=p().hp;
   await choose('move 2'+(doubles?', move 2':''),'move 2'+(doubles?' 1, move 1':''));
   assert.ok(p().hp<before&&p().hp>0,'Fire hit must deal nonzero damage');
   const afterFire=p().hp;
   await choose('move 2'+(doubles?', move 2':''),'move 3'+(doubles?' 1, move 1':''));
   assert.ok(p().hp<afterFire&&p().hp>0,'Ice hit must deal nonzero damage');
   console.log('THICK_FAT_DAMAGE',JSON.stringify({fire:before-afterFire,ice:afterFire-p().hp}));
  }
  console.log('SEASON_VERIFIED',JSON.stringify({base:m.base,mega:p().species.name,ability:p().ability,format,variant}));
 }finally{await streams.omniscient.writeEnd();}
});
