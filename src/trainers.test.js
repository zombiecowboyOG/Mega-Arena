import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,id,checkReleaseSet,isMegaEquivalentItem,officialMegas,megaBase} from './roster.js';
import {buildCatalog,trainerPreset} from './builds.js';
import {trainers,getTrainer,trainerMegaOptions,trainerAceMega,makeTrainerTeam} from './trainers.js';
import {validateTeam} from './validation.js';
import {ArenaAI} from './arena-ai.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const catalog=buildCatalog(Dex,dex);
test('trainer teams have six competitive members and only their released ace gets a Mega',()=>{
 for(const t of trainers){
  const team=makeTrainerTeam(Dex,dex,catalog,t);
  assert.equal(team.length,6,t.name);assert.equal(new Set(team.map(s=>id(s.species))).size,6,t.name);assert.deepEqual(team.map(s=>id(s.species)),t.party.map(id),t.name);assert.ok(t.party.includes(t.ace),t.name);
  for(const species of t.party)assert.ok(trainerPreset(Dex,dex,catalog,species),t.name+' '+species+' needs a build');
  assert.deepEqual(validateTeam(Dex,dex,team),[],t.key);
  const holding=team.filter(s=>isMegaEquivalentItem(dex.items.get(s.item)));
  assert.equal(holding.length,trainerAceMega(t,catalog)==='none'?0:1,t.name);
  if(holding.length)assert.equal(id(holding[0].species),id(t.ace),t.name);
  for(const s of team){checkReleaseSet(Dex,dex,s);assert.equal(s.moves.length,4,t.name+' '+s.species);assert.ok(s.moves.every(m=>dex.moves.get(m).exists),t.name+' '+s.species);assert.equal(Object.values(s.evs).reduce((a,b)=>a+b,0),508,t.name+' EVs');assert.ok(s.nature);assert.ok(dex.abilities.get(s.ability).exists);assert.ok(dex.items.get(s.item).exists);}
  assert.ok(Teams.pack(team));
 }
 assert.equal(trainerAceMega(getTrainer('brock'),catalog),'5:golemmega');
 assert.equal(getTrainer('giovanni').ace,'Nidoking');
 assert.equal(trainerAceMega(getTrainer('giovanni'),catalog),'5:nidokingmega');
 assert.equal(makeTrainerTeam(Dex,dex,catalog,getTrainer('giovanni'))[5].item,'Nidokinite');
 assert.equal(trainerAceMega(getTrainer('blue'),catalog),'5:blastoisemega');
 assert.equal(trainerAceMega(getTrainer('red'),catalog),'4:charizardmegax');
 assert.equal(trainerAceMega(getTrainer('misty'),catalog),catalog.some(p=>p.id==='starmiemega')?'5:starmiemega':'none');
});
test('human trainer selection can use any released team member and exactly one stone',()=>{
 for(const t of trainers)for(const x of trainerMegaOptions(t,catalog)){
  const team=makeTrainerTeam(Dex,dex,catalog,t,{ai:false,mega:x.key});
  assert.equal(team[x.index].item,x.preset.set.item);
  assert.equal(team.filter(s=>isMegaEquivalentItem(dex.items.get(s.item))).length,1);
 }
 const red=getTrainer('red');
 assert.equal(makeTrainerTeam(Dex,dex,catalog,red,{ai:false,mega:'3:venusaurmega'})[3].item,'Venusaurite');
 assert.throws(()=>makeTrainerTeam(Dex,dex,catalog,red,{ai:false,mega:'0:gengarmega'}),/available Mega/);
});
test('two AI sides play a complete real battle',{timeout:15000},async()=>{
 const battle=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battle);
 const team=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
 const a=new ArenaAI(streams.p1,dex,battle,{difficulty:'hard',rng:()=>.1}),b=new ArenaAI(streams.p2,dex,battle,{difficulty:'normal',rng:()=>.1});
 let won=false;
 const reader=(async()=>{for await(const chunk of streams.p1)for(const line of chunk.split('\n')){if(line.startsWith('|request|')&&line.length>9)a.receiveRequest(JSON.parse(line.slice(9)));if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|win|')){won=true;return;}}})();
 const opponent=b.start();
 try{await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Trainer A',team:team('Jolteon','Jolteonite','Volt Absorb',['Thunderbolt'])})+'\n>player p2 '+JSON.stringify({name:'Trainer B',team:team('Blastoise','Blastoisinite','Torrent',['Surf'])}));
 await reader;assert.ok(won);assert.ok(battle.battle.ended);
 }finally{await streams.omniscient.writeEnd();await opponent;}
});

test('every trainer ace is fully evolved, including optional opponents and Champion variants',()=>{
 for(const t of trainers){const ace=Dex.species.get(t.ace);assert.ok(ace.exists,t.key+' unknown ace '+t.ace);assert.equal((ace.evos||[]).length,0,t.key+' ace '+t.ace+' can still evolve');assert.ok(t.party.includes(t.ace),t.key);}
 for(const key of ['red','red-gsc','red-lgpe']){const t=getTrainer(key);assert.equal(t.ace,key==='red-lgpe'?'Venusaur':'Charizard');assert.ok(t.party.includes('Pikachu'));assert.equal(t.preferredMega,key==='red-lgpe'?'venusaurmega':'charizardmegax');}
 assert.equal(getTrainer('galar-raihan').ace,'Archaludon');
});

test('Paldea Gym Leaders have fully evolved aces of their actual Gym type',()=>{
 const expected=[["katy","Lokix","Bug"],["brassius","Arboliva","Grass"],["iono","Bellibolt","Electric"],["kofu","Veluza","Water"],["larry","Staraptor","Normal"],["ryme","Houndstone","Ghost"],["tulip","Espathra","Psychic"],["grusha","Cetitan","Ice"]];
 const leaders=trainers.filter(t=>t.region==='paldea'&&t.role.includes('Gym Leader'));assert.equal(leaders.length,expected.length);
 for(const [slug,ace,type] of expected){const t=getTrainer('paldea-'+slug);assert.equal(t.ace,ace,t.key);assert.ok(t.party.includes(ace),t.key);assert.ok(Dex.species.get(ace).types.includes(type),t.key+' ace must match '+type);}
});

test('Katy uses Eviolite Ursaring while retaining Lokix as her ace',()=>{
 const katy=getTrainer('paldea-katy');assert.equal(katy.ace,'Lokix');assert.ok(katy.party.includes('Ursaring'));assert.ok(!katy.party.includes('Ursaluna'));
 const team=makeTrainerTeam(Dex,dex,catalog,katy);assert.equal(team.find(s=>s.species==='Ursaring').item,'Eviolite');
});

// Aces are exclusive to a named character, not a version of the same trainer.
// The Tate & Liza joint encounter replaces Tate's individual challenge.
test('all trainer aces are globally exclusive except independently assigned official Mega forms',()=>{
 const owner=t=>t.name.startsWith('Trace (')?'Trace':t.name==='Tate & Liza'?'Tate':t.name;
 const groups=new Map();for(const t of trainers){const n=Dex.species.get(t.ace).num;if(!groups.has(n))groups.set(n,[]);groups.get(n).push(t);}
 const allMegas=officialMegas(Dex,{includeDeferred:true});
 for(const [num,rows] of groups){if(new Set(rows.map(owner)).size<2)continue;
  const available=allMegas.filter(m=>Dex.species.get(megaBase(m)).num===num);assert.ok(available.length>=2,'Repeated species without multiple Mega forms: '+rows.map(t=>t.key).join(', '));
  const taken=new Map();for(const t of rows){assert.ok(available.some(m=>m.id===t.preferredMega&&id(megaBase(m))===id(t.ace)),t.key+' requires an explicit Mega form');assert.ok(!taken.has(t.preferredMega)||taken.get(t.preferredMega)===owner(t),t.key+' shares '+t.preferredMega);taken.set(t.preferredMega,owner(t));}
 }
 for(const t of trainers){if(!t.preferredMega)continue;const selected=trainerAceMega(t,catalog);if(catalog.some(p=>p.id===t.preferredMega))assert.ok(selected.endsWith(':'+t.preferredMega),t.key);else assert.equal(selected,'none',t.key);}
 for(const key of ['galar-leon','galar-leon-cinderace','galar-leon-rillaboom'])assert.equal(getTrainer(key).preferredMega,'charizardmegay');
 assert.equal(getTrainer('sinnoh-maylene').preferredMega,'lucariomegaz');assert.equal(getTrainer('kalos-korrina').preferredMega,'lucariomega');
 assert.equal(trainerAceMega(getTrainer('red'),catalog.filter(p=>p.id!=='charizardmegax')),'none');
});

test('Roxie uses released Mega Weezing and Scolipede is reserved exclusively for Corbeau',()=>{
 const roxie=getTrainer('unova-roxie');
 assert.equal(roxie.ace,'Weezing');
 assert.equal(trainerAceMega(roxie,catalog),'5:weezingmega');
 assert.ok(roxie.party.includes('Scolipede'));
 const team=makeTrainerTeam(Dex,dex,catalog,roxie);
 assert.equal(team[5].item,'Weezingite');
 assert.ok(!isMegaEquivalentItem(dex.items.get(team[0].item)));
 assert.ok(!trainers.some(t=>id(t.ace)==='scolipede'));
});
