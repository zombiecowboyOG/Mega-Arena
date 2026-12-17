import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Teams} from '@pkmn/sim';
import {regularUnlockId,makeMod,customMegas,officialMegas,checkReleaseSet,releasedMegas,isPrimalEquivalent,isTotemForm,isMegaEquivalentItem,occupiesMegaSlot,megaBase,isOtherGimmickForm,isOtherGimmickItem,isOtherGimmickMove,unevolvedItems} from './roster.js';
import {normalSpecies,buildCatalog,randomTeam,poolFor,doublesCatalog} from './builds.js';
import {lateBattleStates} from './late-mega-mechanics.js';
import {remainingMegaEntries} from './remaining-mega-entries.generated.js';
const pendingBalance=new Set(remainingMegaEntries.map(([base])=>base).filter(base=>!['Wishiwashi','Araquanid','Mudsdale','Lurantis','Shiinotic','Emolga','Toxapex','Passimian','Bewear','Comfey','Salazzle','Tsareena','Oranguru','Palossand','Pyukumuku','Silvally','Minior','Minior-Meteor','Komala','Turtonator','Mimikyu','Togedemaru','Bruxish','Dhelmise','Kommo-o','Tapu Bulu','Tapu Fini','Tapu Koko','Tapu Lele','Solgaleo','Lunala','Nihilego','Xurkitree','Buzzwole','Pheromosa','Celesteela','Kartana','Guzzlord','Necrozma','Marshadow','Naganadel','Necrozma-Dusk-Mane','Necrozma-Dawn-Wings','Stakataka','Blacephalon','Melmetal','Rillaboom','Cinderace','Inteleon','Corviknight','Orbeetle','Greedent','Eldegoss','Drednaw','Dubwool','Coalossal','Thievul','Boltund','Appletun','Barraskewda','Toxtricity','Cramorant','Flapple','Sandaconda','Centiskorch','Hatterene','Grimmsnarl','Grapploct','Alcremie','Polteageist','Eiscue','Eiscue-Noice','Indeedee','Morpeko','Pincurchin','Frosmoth','Stonjourner','Indeedee-F','Sirfetch’d','Mr. Rime','Runerigus','Obstagoon','Perrserker','Cursola','Dracozolt','Dracovish','Arctovish','Dragapult','Arctozolt','Copperajah','Zacian','Urshifu','Urshifu-Rapid-Strike','Zarude','Zamazenta','Eternatus','Regieleki','Regidrago','Glastrier','Spectrier','Calyrex','Wyrdeer','Ursaluna','Basculegion','Basculegion-F','Kleavor','Sneasler','Overqwil','Enamorus-Therian','Ursaluna-Bloodmoon','Enamorus','Skeledirge','Quaquaval','Oinkologne-F','Meowscarada','Oinkologne','Maushold','Dachsbun','Lokix','Pawmot','Spidops','Squawkabilly','Ceruledge','Arboliva','Garganacl','Armarouge','Mabosstiff','Bellibolt','Kilowattrel','Brambleghast','Grafaiai','Toedscruel','Klawf','Rabsca','Tinkaton','Espathra','Bombirdier','Palafin','Palafin-Hero','Revavroom','Wugtrio','Cyclizar','Orthworm','Houndstone','Flamigo','Cetitan','Veluza','Annihilape','Clodsire','Dondozo','Farigiraf','Dudunsparce','Kingambit','Great Tusk','Brute Bonnet','Flutter Mane','Scream Tail','Iron Treads','Slither Wing','Sandy Shocks','Iron Bundle','Iron Hands'].includes(base)));
const battleOnlyMegaNames=new Set(['Darmanitan-Zen-Mega','Darmanitan-Galar-Zen-Mega','Meloetta-Pirouette-Mega','Aegislash-Blade-Mega',...[...lateBattleStates].map(base=>base+'-Mega')]);

const dex=Dex.mod('megaarena',makeMod(Dex));
const catalog=buildCatalog(Dex,dex);
const byId=new Map(catalog.map(p=>[p.id,p]));
test('catalog contains every released Mega and supports separate base and Mega sets',()=>{
 for(const m of [...customMegas,...officialMegas(Dex)]){
  const form=dex.species.get(m.name),p=byId.get(form.id);
  if(m.name==='Aegislash-Blade-Mega'){assert.ok(!p,'Blade is a battle-only state of Mega Aegislash');assert.ok(byId.get('aegislashmega')?.mega);assert.equal(form.abilities[0],'Stance Change');assert.deepEqual(form.baseStats,m.stats);continue;}
  if(m.name==='Meloetta-Pirouette-Mega'){assert.ok(!p,'Pirouette is a battle-only state of Mega Meloetta');assert.ok(byId.get('meloettamega')?.mega);assert.equal(form.abilities[0],'Scrappy');assert.deepEqual(form.baseStats,m.stats);continue;}
  if(['Darmanitan-Zen-Mega','Darmanitan-Galar-Zen-Mega'].includes(m.name)){
   const base=m.name.includes('-Galar-')?'Darmanitan-Galar':'Darmanitan';
   // Zen Mode is an in-battle state of the single independently selectable Mega.
   assert.ok(!p,'Mega Zen Mode must not consume a separate unlock or preset');
   const standard=byId.get(base.toLowerCase().replace(/-/g,'')+'mega');
   assert.ok(standard?.mega);assert.equal(standard.set.species,base);
   assert.equal(standard.set.item,'Darmanitanite');
   assert.equal(form.abilities[0],'Zen Mode');
   assert.deepEqual(form.baseStats,m.stats);
   assert.equal(dex.items.get('Darmanitanite').megaStone[base],base+'-Mega');
   continue;
  }
  if(lateBattleStates.has(m.base)){
   assert.ok(!p,m.name+' must not have an independent preset');
   const primary=byId.get(idFor(megaBase(form)+'-Mega'));
   assert.ok(primary?.mega,m.name+' missing primary Mega preset');
   assert.deepEqual(form.baseStats,m.stats,m.name+' battle-state stats');
   assert.equal(form.abilities[0],m.ability,m.name+' battle-state ability');
   assert.equal(dex.items.get(m.stone).megaStone[m.base],m.name);
   continue;
  }
  assert.ok(p?.mega,'Missing Mega preset: '+m.name);
  if(customMegas.some(c=>c.name===m.name)){
   if(pendingBalance.has(m.base))assert.equal(p.source,'Approved design · competitive playtest pending',m.name);
   else assert.ok(p.curated,'Missing custom Mega preset: '+m.name);
  }
  assert.equal(p.set.species,megaBase(form));
  assert.ok(occupiesMegaSlot(dex,p.set));
  assert.equal(p.megaAbility,form.abilities[0]);
  assert.ok(byId.has(regularUnlockId(megaBase(form))),'Missing regular preset: '+megaBase(form));
 }
 assert.equal(byId.get('jolteonmega').set.item,'Jolteonite');
 assert.notEqual(byId.get('jolteon').set.item,'Jolteonite');
 assert.equal(byId.get('golemmega').set.moves.includes('Head Smash'),false);assert.ok(byId.get('golemmega').set.moves.includes('Stone Edge'));
 assert.equal(byId.get('machampmega').set.moves.includes('Power-Up Punch'),false);
 assert.equal(byId.has('gengarmega'),true);
});
test('regular final-stage catalog is broad; every preset is usable and has valid stats and moves',()=>{
 assert.ok(catalog.filter(p=>!p.mega).length>400,'Expected National Dex final-stage catalog');
 for(const p of catalog){
  const s=p.set;
  const base=dex.species.get(s.species);
  assert.ok(base.exists,p.label);
  if(!p.mega&&base.evos?.length)assert.equal(s.item,unevolvedItems[base.id],p.label+' must be an approved item-dependent exception');
  assert.ok(dex.items.get(s.item).exists,p.label+' item');
  assert.ok(dex.abilities.get(s.ability).exists,p.label+' ability');
  assert.ok(Object.values(base.abilities).includes(s.ability),p.label+' pre-Mega ability');
  assert.ok(s.moves.length>=1&&s.moves.length<=4,p.label+' moves');
  assert.ok(s.moves.every(m=>dex.moves.get(m).exists),p.label+' unknown move');
  assert.ok(Object.values(s.evs).reduce((a,b)=>a+b,0)<=510,p.label+' EVs');
  assert.ok(Object.values(s.evs).every(v=>v>=0&&v<=252),p.label+' EV limits');
  checkReleaseSet(Dex,dex,s);
 }
});
test('random computer teams always contain exactly one Mega Stone and unique species',()=>{
 for(let size=1;size<=6;size++)for(let i=0;i<20;i++){
  const team=randomTeam(catalog,size);
  assert.equal(team.length,size);
  assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
  assert.equal(new Set(team.map(s=>s.species)).size,size);
  for(const s of team)checkReleaseSet(Dex,dex,s);
  assert.ok(Teams.pack(team));
 }
});
test('selected preset team survives text export and import',()=>{
 const team=[byId.get('jolteonmega').set,byId.get('golem').set];
 const roundTrip=Teams.import(Teams.export(team));
 assert.equal(roundTrip.length,2);
 assert.equal(roundTrip[0].item,'Jolteonite');
 assert.equal(roundTrip[0].species,'Jolteon');
 assert.deepEqual(roundTrip[0].moves,team[0].moves);
});

test('Mega roster and selectable builds follow National Dex order',()=>{
 const roster=releasedMegas(Dex,dex);
 assert.equal(roster[0].name,'Venusaur-Mega');
 assert.equal(roster[1].name,'Charizard-Mega-X');
 assert.equal(roster[2].name,'Charizard-Mega-Y');
 assert.ok(roster.some(m=>m.name==='Jolteon-Mega'));
 assert.ok(roster.every((m,i)=>!i||roster[i-1].num<=m.num));
 assert.ok(catalog.every((m,i)=>!i||catalog[i-1].num<=m.num));
 assert.deepEqual(catalog.filter(p=>p.mega).map(p=>p.label),roster.filter(p=>!battleOnlyMegaNames.has(p.name)).map(p=>p.name));
 assert.ok(roster.some(p=>p.name==='Darmanitan-Zen-Mega'),'Zen Mode remains documented in the battle roster');
});
test('other generational gimmicks are excluded from presets and imported teams',()=>{
 for(const p of catalog){
  assert.ok(!isOtherGimmickForm(dex.species.get(p.set.species)),p.label);
  assert.ok(!isOtherGimmickItem(dex.items.get(p.set.item)),p.label);
  assert.ok(p.set.moves.every(m=>!isOtherGimmickMove(dex.moves.get(m))),p.label);
 }
 const reject=(species,item,moves=['Protect'],extra={})=>assert.throws(()=>checkReleaseSet(Dex,dex,{species,item,moves,...extra}),/not allowed/);
 reject('Charizard-Gmax','Leftovers');
 reject('Charizard','Leftovers',['Protect'],{gigantamax:true});

 reject('Pikachu','Electrium Z');
 reject('Necrozma-Dusk-Mane','Ultranecrozium Z');
 reject('Charizard','Leftovers',['Max Flare']);
 reject('Charizard','Leftovers',['Inferno Overdrive']);
});
test('random player team preserves the chosen Mega and adds five distinct regulars',()=>{
 for(const p of catalog.filter(p=>p.mega)){
  const team=randomTeam(catalog,6,Math.random,p.id);
  assert.equal(team.length,6);
  assert.equal(team[0].species,p.set.species);
  assert.equal(team[0].item,p.set.item);
  assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
  assert.equal(new Set(team.map(s=>dex.species.get(s.species).baseSpecies)).size,6);
 }
 assert.throws(()=>randomTeam(catalog,6,Math.random,'jolteon'),/Choose an available Mega/);
});

test('Primal forms and orbs count as released Mega equivalents',()=>{
 for(const [base,orb] of [['Groudon','Red Orb'],['Kyogre','Blue Orb']]){
  const form=dex.species.get(base+'-Primal'),item=dex.items.get(orb);
  assert.ok(isPrimalEquivalent(form));
  assert.ok(isMegaEquivalentItem(item));
  assert.ok(!isOtherGimmickForm(form));
  assert.ok(!isOtherGimmickItem(item));
  assert.ok(byId.has(form.id));
  assert.ok(!isMegaEquivalentItem(dex.items.get(byId.get(idFor(base)).set.item)));
  assert.doesNotThrow(()=>checkReleaseSet(Dex,dex,{species:base,item:orb,moves:['Protect']}));
 }
});
function idFor(s){return s.toLowerCase().replace(/[^a-z0-9]/g,'')}

test('all Totem forms are excluded, including Alolan and busted variants',()=>{
 const forms=Dex.species.all().filter(s=>/totem/i.test(s.name)||/totem$/i.test(s.id));
 assert.ok(forms.length>=10,'Expected Totem species in upstream Dex');
 for(const s of forms){
  assert.ok(isTotemForm(s),s.name);
  assert.ok(isOtherGimmickForm(s),s.name);
  assert.ok(!byId.has(s.id),s.name+' must not appear in the build catalog');
  assert.throws(()=>checkReleaseSet(Dex,dex,{species:s.name,item:'Leftovers',moves:['Protect']}),/Totem Pokémon are not allowed/);
 }
 for(const name of ['Raticate-Alola','Marowak-Alola','Gumshoos','Vikavolt','Ribombee','Araquanid','Lurantis','Salazzle','Togedemaru','Mimikyu','Kommo-o']){
  const s=dex.species.get(name);assert.ok(!isTotemForm(s),name);assert.ok(byId.has(s.id),name+' should remain selectable');
 }
 assert.ok(byId.has('groudonprimal'));assert.ok(byId.has('kyogreprimal'));assert.ok(byId.has('charizardmegax'));
});

test('cosmetic forms do not occupy independent roster slots; different stats or battle mechanics remain',()=>{
 for(const [base,excluded] of [
  ['alcremie',['alcremierubycream','alcremierainbowswirl']],['unown',['unownb','unownquestion']],['vivillon',['vivillonfancy','vivillonpokeball','vivillonpolar']],['furfrou',['furfrouheart']],['sawsbuck',['sawsbuckwinter']],['florges',['florgesblue']],['gastrodon',['gastrodoneast']],['magearna',['magearnaoriginal','magearnaoriginalmega']]
 ]){
  assert.ok(byId.has(base),base);
  for(const x of excluded)assert.ok(!byId.has(x),x);
 }
 for(const x of ['pikachucosplay','pikachulibre','pikachuoriginal','pikachupartner','pikachuworld'])assert.ok(!byId.has(x),x);
 for(const x of ['raichualola','rotomwash','rotomheat','gourgeistsmall','gourgeistsuper','indeedeef','meowsticf','tatsugiridroopy','tatsugiristretchy','squawkabillyyellow','charizardmegax','charizardmegay','magearna'])assert.ok(byId.has(x),x);
 assert.ok(catalog.filter(p=>!p.mega&&p.family==='squawkabilly').length===2);
});

test('unreleased Z-A abilities defer Mega forms only, including team imports',()=>{
 const deferred=['Darkrai-Mega','Zygarde-Mega','Magearna-Mega','Zeraora-Mega'];
 const roster=releasedMegas(Dex,dex);
 for(const name of deferred){const form=dex.species.get(name);assert.ok(form.exists,name);assert.ok(!byId.has(form.id),name);assert.ok(!roster.some(m=>m.name===name),name);const base=dex.species.get(megaBase(form));assert.ok(byId.has(base.id),base.name);const item=form.requiredItem||form.requiredItems?.[0];assert.ok(item,name);assert.throws(()=>checkReleaseSet(Dex,dex,{species:base.name,item,moves:[]}),/temporarily unavailable/);assert.doesNotThrow(()=>checkReleaseSet(Dex,dex,{species:base.name,item:'Leftovers',moves:[]}));}
 for(const key of ['heatranmega','tatsugiricurlymega','tatsugiridroopymega','tatsugiristretchymega','raichumegax','raichumegay','mewtwomegax','mewtwomegay'])assert.ok(byId.has(key),key);
});

test('Tatsugiri and Meowstic forms share stats but retain legal starting-form builds',()=>{
 const tats=['tatsugiri','tatsugiridroopy','tatsugiristretchy'];
 const tatsMega=['tatsugiricurlymega','tatsugiridroopymega','tatsugiristretchymega'];
 const meow=['meowstic','meowsticf'],meowMega=['meowsticmmega','meowsticfmega'];
 for(const group of [tats,tatsMega,meow,meowMega])for(const key of group){assert.ok(byId.has(key),key);assert.deepEqual(dex.species.get(key).baseStats,dex.species.get(group[0]).baseStats);}
 for(const key of tats)assert.deepEqual(poolFor(Dex,Dex.species.get(key)),poolFor(Dex,Dex.species.get('tatsugiri')));
 const male=Dex.species.get('meowstic'),female=Dex.species.get('meowsticf');
 assert.equal(male.abilities.H,'Prankster');assert.equal(female.abilities.H,'Competitive');
 assert.notDeepEqual(poolFor(Dex,male),poolFor(Dex,female));
 for(const key of [...meow,...meowMega]){const p=byId.get(key),base=Dex.species.get(p.set.species);assert.equal(p.set.gender,base.id==='meowsticf'?'F':'M');assert.ok(p.set.moves.every(m=>poolFor(Dex,base).has(idFor(m))||idFor(m).startsWith('hiddenpower')),key);}
 for(let i=0;i<tats.length;i++)assert.equal(Dex.species.get(byId.get(tatsMega[i]).set.species).id,tats[i]);
});

test('Mega Raticate restored Strong Jaw build retains revised stats',()=>{
 const singles=byId.get('raticatemega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='raticatemega');
 assert.deepEqual(singles.set.moves,['Crunch','Psychic Fangs','Fire Fang','Ice Fang']);
 assert.deepEqual(dex.species.get('Raticate-Mega').baseStats,{hp:55,atk:136,def:75,spa:40,spd:75,spe:132});
 assert.equal(dex.species.get('Raticate-Mega').abilities[0],'Strong Jaw');
 assert.deepEqual(doubles.set.moves,['Crunch','Psychic Fangs','Protect','Ice Fang']);
 for(const p of [singles,doubles])for(const m of p.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Raticate')).has(idFor(m)),m);
});

test('Mega Beedrill uses a legal Singles pivot preset and preserves its Doubles preset',()=>{
 const singles=byId.get('beedrillmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='beedrillmega');
 assert.deepEqual(singles.set.moves,['U-turn','Poison Jab','Drill Run','Knock Off']);
 assert.deepEqual(doubles.set.moves,['Knock Off','Poison Jab','Protect','X-Scissor']);
 for(const p of [singles,doubles]){
  assert.equal(p.set.ability,'Swarm');assert.equal(p.set.nature,'Jolly');assert.equal(p.set.item,'Beedrillite');
  assert.deepEqual(p.set.evs,{atk:252,spe:252,spd:4});
  for(const m of p.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Beedrill')).has(idFor(m)),m);
 }
});

test('Mega Arbok retains Dread Pattern and uses approved bulky Singles and fast Doubles Glare presets',()=>{
 const singles=byId.get('arbokmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='arbokmega');
 assert.deepEqual(singles.set.moves,['Gunk Shot','Crunch','Earthquake','Glare']);
 assert.deepEqual(doubles.set.moves,['Gunk Shot','Crunch','Protect','Glare']);
 assert.deepEqual(dex.species.get('Arbok-Mega').baseStats,{hp:60,atk:135,def:89,spa:55,spd:99,spe:110});
 assert.equal(dex.species.get('Arbok-Mega').abilities[0],'Dread Pattern');
 for(const p of [singles,doubles]){
  assert.equal(p.set.ability,'Intimidate');assert.equal(p.set.nature,p===singles?'Adamant':'Jolly');assert.equal(p.set.item,'Arbokite');
  assert.deepEqual(p.set.evs,p===singles?{hp:252,atk:252,spd:4}:{atk:252,spe:252,spd:4});
  for(const move of p.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Arbok')).has(idFor(move)),move);
 }
});

test('Mega Sandslash retains Singles hazard control and uses natural Gyro Ball in Doubles',()=>{
 const singles=byId.get('sandslashmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='sandslashmega');
 assert.deepEqual(singles.set.moves,['Earthquake','Body Press','Rapid Spin','Stealth Rock']);
 assert.deepEqual(doubles.set.moves,['Earthquake','Body Press','Gyro Ball','Protect']);
 assert.equal(singles.set.nature,'Impish');assert.equal(doubles.set.nature,'Relaxed');assert.equal(doubles.set.ivs.spe,0);
 for(const move of doubles.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Sandslash')).has(idFor(move)),move);
});

test('Mega Nidoqueen uses approved bulky special Singles offense and defensive Doubles support',()=>{
 const singles=byId.get('nidoqueenmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='nidoqueenmega');
 assert.deepEqual(singles.set.moves,['Earth Power','Sludge Wave','Stealth Rock','Ice Beam']);
 assert.deepEqual(doubles.set.moves,['Earth Power','Sludge Bomb','Protect','Helping Hand']);
 assert.equal(singles.set.nature,'Modest');assert.deepEqual(singles.set.evs,{hp:252,spa:252,spd:4});
 assert.equal(doubles.set.nature,'Bold');assert.deepEqual(doubles.set.evs,{hp:252,def:252,spd:4});
 for(const p of [singles,doubles])for(const move of p.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Nidoqueen')).has(idFor(move)),move);
 assert.equal(dex.species.get('Nidoqueen-Mega').abilities[0],'Friend Guard');
});

test('Mega Nidoking preserves both STAB types and avoids friendly damage in Doubles',()=>{
 const singles=byId.get('nidokingmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='nidokingmega');
 assert.deepEqual(singles.set.moves,['Earth Power','Sludge Wave','Ice Beam','Flamethrower']);
 assert.deepEqual(doubles.set.moves,['Earth Power','Sludge Bomb','Ice Beam','Protect']);
 for(const move of doubles.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Nidoking')).has(idFor(move)),move);
 assert.equal(dex.species.get('Nidoking-Mega').abilities[0],'Mold Breaker');
});

test('Mega Wigglytuff retains recovery and both STAB attacks in Doubles',()=>{
 const singles=byId.get('wigglytuffmega'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='wigglytuffmega');
 assert.deepEqual(singles.set.moves,['Hyper Voice','Dazzling Gleam','Recover','Flamethrower']);
 assert.deepEqual(doubles.set.moves,['Hyper Voice','Dazzling Gleam','Recover','Protect']);
 for(const p of [singles,doubles]){
  assert.equal(p.set.nature,'Bold');assert.deepEqual(p.set.evs,{hp:252,def:252,spd:4});
  for(const move of p.set.moves)assert.ok(poolFor(Dex,Dex.species.get('Wigglytuff')).has(idFor(move)),move);
 }
 assert.equal(dex.species.get('Wigglytuff-Mega').abilities[0],'Fluffy');
});

test('unevolved roster is limited to approved item-dependent exceptions in both formats',()=>{
 for(const builds of [catalog,doublesCatalog(Dex,dex,catalog)])for(const [species,item] of Object.entries(unevolvedItems)){
  const p=builds.find(p=>p.id===species);assert.ok(p,'Missing exception '+species);assert.equal(p.set.item,item,species);assert.doesNotThrow(()=>checkReleaseSet(Dex,dex,p.set));
  assert.throws(()=>checkReleaseSet(Dex,dex,{...p.set,item:'Leftovers'}),/must hold/);
 }
 for(const species of ['Bulbasaur','Charmander','Squirtle','Onix','Flaaffy','Weepinbell','Sealeo','Primeape','Magneton']){
  assert.ok(!byId.has(Dex.species.get(species).id),species);assert.throws(()=>checkReleaseSet(Dex,dex,{species,item:'Eviolite',moves:['Protect']}),/not an eligible unevolved/);
 }
});

test('Ursaring has the approved Eviolite defensive setup presets',()=>{
 const singles=byId.get('ursaring'),doubles=doublesCatalog(Dex,dex,catalog).find(p=>p.id==='ursaring');
 for(const p of [singles,doubles]){assert.equal(p.set.item,'Eviolite');assert.equal(p.set.ability,'Guts');assert.equal(p.set.nature,'Careful');assert.deepEqual(p.set.evs,{hp:252,spd:252,atk:4});}
 assert.deepEqual(singles.set.moves,['Bulk Up','Body Slam','Earthquake','Crunch']);
 assert.deepEqual(doubles.set.moves,['Bulk Up','Body Slam','High Horsepower','Protect']);
});

test('all Gen 9 Randbats Eviolite species have approved legal Arena presets',async()=>{
 const [{default:singles},{default:doubles}]=await Promise.all([import('./randbats-gen9.js'),import('./randbats-doubles.js')]);
 const eviolite=new Set([...Object.entries(singles),...Object.entries(doubles)].filter(([,rows])=>rows.some(row=>row[3].some(item=>item==='Eviolite'))).map(([species])=>species));
 for(const species of eviolite){assert.equal(unevolvedItems[species],'Eviolite',species);assert.equal(byId.get(species)?.set.item,'Eviolite',species);}
 const doubleBuilds=doublesCatalog(Dex,dex,catalog);
 for(const species of ['electabuzz','magmar'])assert.ok(doubleBuilds.find(p=>p.id===species).set.moves.includes('Follow Me'),species);
});
