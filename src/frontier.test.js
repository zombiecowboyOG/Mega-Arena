import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';import {makeMod,id,occupiesMegaSlot} from './roster.js';import {buildCatalog,randomTeam,doublesCatalog} from './builds.js';
import {trainers,trainerAceMega} from './trainers.js';import {requireValidTeam} from './validation.js';import {freshFrontier,beginFrontier,chooseRental,enterFrontier,finishFrontier,abandonFrontier,validFrontier,loadFrontier,frontierRewardSources,frontierDifficulty,facilities,frontierSymbolCount,frontierFormatsFor,frontierSize,hallTypes,chooseHallType,frontierBrains,frontierBrain,frontierOpponentTeam,frontierExchangeChoices,resolveFrontierExchange,frontierActive,domeBracket,frontierThresholds,frontierOpponentName,arcadeEvents,arcadeEvent,spinArcade,applyArcadeEvent,pikeRoomChoices,pikeRoom,choosePikeDoor,applyPikeHazard,pyramidFloor,pyramidNeighbors,movePyramid,usePyramidSupply,applyPyramidHealth,pyramidHealthSnapshot,pyramidSurvivors,castlePurchase,castleSurvivors,applyCastleHealth,castleHealthSnapshot,castleWinPoints} from './frontier.js';import {freshCollection,ownedCatalog,pendingRewards,redeemReward} from './collection.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),owned=ownedCatalog(freshCollection(),catalog);
const tower=()=>beginFrontier(freshFrontier(),dex,catalog,{facility:'tower',format:'singles',team:randomTeam(owned,3,()=>.4)});
test('Tower fixes size, team and level; Factory offers three legal distinct-party rentals',()=>{
 const p=tower();assert.ok(validFrontier(p));assert.equal(p.run.team.length,3);assert.ok(p.run.team.every(s=>s.level===100));requireValidTeam(Dex,dex,p.run.team);
 assert.throws(()=>beginFrontier(freshFrontier(),dex,catalog,{facility:'tower',format:'doubles',team:p.run.team}),/exactly 4/);
 let f=beginFrontier(freshFrontier(),dex,catalog,{facility:'factory',format:'doubles',rng:()=>.35});assert.equal(f.run.offers.length,3);assert.ok(validFrontier(f));for(const t of f.run.offers){assert.equal(t.length,4);requireValidTeam(Dex,dex,t);}
 const team=f.run.offers[1];f=chooseRental(f,dex,catalog,1);assert.deepEqual(f.run.team,team);assert.equal(f.run.offers.length,0);assert.ok(validFrontier(f));
});
test('streak progresses only on wins; interruption, draw and loss end it, technical error retries',()=>{
 const p=tower(),battle=enterFrontier(p);assert.ok(validFrontier(battle,{allowBattle:true}));assert.equal(validFrontier(battle),false);
 assert.equal(loadFrontier(JSON.stringify(battle)).run.status,'failed');assert.equal(loadFrontier(JSON.stringify(battle),r=>r.id===battle.run.id).run.status,'battle');assert.equal(finishFrontier(battle,'error').run.status,'ready');
 for(const outcome of ['loss','draw','forfeit']){const next=finishFrontier(battle,outcome);assert.equal(next.run.status,'failed');assert.equal(next.run.wins,0);assert.equal(frontierRewardSources(next).length,0);}
 assert.equal(abandonFrontier(p).run.status,'failed');
 assert.equal(finishFrontier(p,'win'),p);
});
test('Silver and Gold snapshots are permanent, bounded, and independently claimable once',()=>{
 let p=tower();const team=p.run.team;
 for(let i=0;i<14;i++){if(i===6)assert.equal(frontierDifficulty(p.run),'hard');p=finishFrontier(enterFrontier(p),'win');if(i===6){assert.equal(p.records['tower:singles'].best,7);assert.equal(frontierRewardSources(p).length,1);assert.equal(p.run.status,'ready');}}
 assert.equal(p.run.status,'complete');assert.ok(validFrontier(p));assert.deepEqual(p.run.team,team);
 assert.deepEqual(frontierRewardSources(p).map(r=>[r.pokemon,r.megas]),[[1,1],[2,1]]);
 const c=freshCollection(),r=pendingRewards(c,{hall:[],badges:{}},p);assert.equal(r.length,2);
 const result=redeemReward(catalog,c,{hall:[],badges:{}},r[0].key,'megas','random',()=>0,p);assert.equal(pendingRewards(result.collection,{hall:[],badges:{}},p)[0].megas,0);
 const saved=JSON.stringify(p.records);p=beginFrontier(p,dex,catalog,{facility:'tower',format:'singles',team});for(let i=0;i<14;i++)p=finishFrontier(enterFrontier(p),'win');assert.equal(JSON.stringify(p.records),saved);
});
test('losing after Silver does not revoke symbol or best streak',()=>{let p=tower();for(let i=0;i<7;i++)p=finishFrontier(enterFrontier(p),'win');p=finishFrontier(enterFrontier(p),'loss');assert.equal(p.records['tower:singles'].best,7);assert.equal(frontierRewardSources(p).length,1);assert.deepEqual(loadFrontier(JSON.stringify(p)),p);});

test('Frontier Brains have exclusive assigned Mega aces and valid fixed teams in both formats',()=>{
 const regionalAces=new Set(trainers.map(t=>id(t.ace)));
 const regionalMegas=new Set(trainers.map(t=>trainerAceMega(t,catalog).split(':').at(-1)));
 const uniqueBrains=[...new Map(frontierBrains.map(b=>[b.key,b])).values()];
 assert.equal(uniqueBrains.length,12);
 assert.equal(new Set(uniqueBrains.map(b=>id(b.ace))).size,12);
 assert.equal(new Set(uniqueBrains.map(b=>b.preferredMega)).size,12);
 for(const brain of frontierBrains)assert.equal(brain.preferredMega,uniqueBrains.find(b=>b.key===brain.key).preferredMega);
 const doubles=doublesCatalog(Dex,dex,catalog);
 for(const brain of frontierBrains){
  assert.ok(!regionalAces.has(id(brain.ace)),brain.name+' duplicates a regional ace');
  assert.ok(!regionalMegas.has(brain.preferredMega),brain.name+' duplicates a regional Mega');
  for(const format of frontierFormatsFor(brain.facility)){
   const builds=format==='doubles'?doubles:catalog,run={facility:brain.facility,format,wins:brain.battle-1};
   assert.equal(frontierBrain(run).name,brain.name);
   const team=frontierOpponentTeam(Dex,dex,builds,run);
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,run,()=>.99),team);
   requireValidTeam(Dex,dex,team);
   assert.equal(team.length,frontierSize(format,brain.facility));
   const ace=builds.find(p=>p.id===brain.preferredMega);
   assert.equal(id(team.at(-1).species),id(brain.ace));
   if(ace){assert.ok(ace.mega);assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);assert.equal(id(team.at(-1).item),id(ace.set.item));}
   else{assert.equal(brain.pendingMega,true);assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,0);assert.equal(trainerAceMega(frontierBrain(run),builds),'none');}
   assert.equal(frontierBrain({...run,wins:brain.battle-2}),null);
  }
 }
});

test('Factory exchanges keep one Mega slot, preserve the exact defeated set, and can only occur once per win',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'factory',format,rng:()=>.35});
  p=chooseRental(p,dex,builds,0);
  const before=JSON.stringify(p.run.team),opponent=frontierOpponentTeam(Dex,dex,builds,{facility:'factory',format,wins:6});
  p=finishFrontier(enterFrontier(p),'win',undefined,opponent);
  assert.equal(p.run.status,'exchange');assert.ok(frontierActive(p));assert.ok(validFrontier(p));assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
  assert.throws(()=>enterFrontier(p),/No Frontier battle/);
  const choices=frontierExchangeChoices(Dex,dex,builds,p.run);
  assert.ok(choices.length);assert.ok(choices.every(({outgoing,incoming})=>occupiesMegaSlot(dex,p.run.team[outgoing])===occupiesMegaSlot(dex,opponent[incoming])));
  const skipped=resolveFrontierExchange(p,Dex,dex,builds);assert.equal(skipped.run.status,'ready');assert.equal(JSON.stringify(skipped.run.team),before);assert.equal(skipped.run.exchange,undefined);
  const illegal={outgoing:p.run.team.findIndex(s=>!occupiesMegaSlot(dex,s)),incoming:opponent.findIndex(s=>occupiesMegaSlot(dex,s))};
  assert.throws(()=>resolveFrontierExchange(p,Dex,dex,builds,illegal),/exactly one Mega/);
  const choice=choices.find(x=>occupiesMegaSlot(dex,opponent[x.incoming]))||choices[0],next=resolveFrontierExchange(p,Dex,dex,builds,choice);
  assert.equal(next.run.status,'ready');assert.equal(next.run.wins,1);assert.equal(next.run.exchange,undefined);assert.equal(JSON.stringify(p.run.team),before);
  assert.deepEqual(next.run.team[choice.outgoing],opponent[choice.incoming]);requireValidTeam(Dex,dex,next.run.team);
  if(occupiesMegaSlot(dex,opponent[choice.incoming]))assert.equal(next.run.mega,'articunomega');
  assert.throws(()=>resolveFrontierExchange(next,Dex,dex,builds,choice),/No rental exchange/);
  assert.equal(abandonFrontier(p).run.exchange,undefined);
  assert.ok(!validFrontier({...p,run:{...p.run,exchange:{opponent:[]}}}));
 }
});
test('Silver rewards snapshot the winning team before exchanges; Gold completes without another offer',()=>{
 let p=beginFrontier(freshFrontier(),dex,catalog,{facility:'factory',format:'singles',rng:()=>.35});
 p=chooseRental(p,dex,catalog,0);p={...p,run:{...p.run,wins:6}};
 const opponent=frontierOpponentTeam(Dex,dex,catalog,p.run),winning=p.run.team.map(s=>id(s.species)),mega=p.run.mega;
 p=finishFrontier(enterFrontier(p),'win',undefined,opponent);assert.equal(p.run.status,'exchange');
 const choices=frontierExchangeChoices(Dex,dex,catalog,p.run);
 p=resolveFrontierExchange(p,Dex,dex,catalog,choices[0]);
 assert.deepEqual(p.records['factory:singles'].silver.team,winning);assert.equal(p.records['factory:singles'].silver.mega,mega);
 p={...p,run:{...p.run,wins:13}};
 p=finishFrontier(enterFrontier(p),'win',undefined,frontierOpponentTeam(Dex,dex,catalog,p.run));
 assert.equal(p.run.status,'complete');assert.equal(p.run.exchange,undefined);assert.ok(validFrontier(p));
 const t=finishFrontier(enterFrontier(tower()),'win',undefined,opponent);assert.equal(t.run.status,'ready');assert.equal(t.run.exchange,undefined);
});

test('Dome runs four persistent 16-player knockout brackets, with Tucker at Silver and Gold finals',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'dome',format,team:randomTeam(builds,format==='singles'?3:4,()=>.4),rng:()=>.47});
  const locked=JSON.stringify(p.run.team);
  assert.deepEqual(frontierThresholds('dome'),{silver:8,gold:16});
  for(let i=0;i<16;i++){
   const r=p.run,b=domeBracket(r);
   assert.equal(b.tournament,Math.floor(i/4)+1);assert.equal(b.round,i%4+1);
   assert.equal(b.rounds[0].matches.length,8);
   assert.equal(b.rounds[b.round-1].matches.length,8/2**(i%4));
   assert.equal(b.rounds[b.round-1].matches.filter(m=>m.a===0||m.b===0).length,1);
   if(i===7||i===15){assert.equal(b.opponent,16);assert.equal(frontierOpponentName(r),'Tucker');}
   else assert.notEqual(b.opponent,16);
   const opponent=frontierOpponentTeam(Dex,dex,builds,r);requireValidTeam(Dex,dex,opponent);
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,r,()=>.99),opponent);
   assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
   const battle=enterFrontier(p),retry=finishFrontier(battle,'error');
   assert.deepEqual(domeBracket(retry.run),b);
   const lost=finishFrontier(battle,'loss');assert.equal(lost.run.status,'failed');assert.equal(lost.run.wins,i);
   p=finishFrontier(battle,'win');assert.equal(JSON.stringify(p.run.team),locked);assert.ok(validFrontier(p));
   assert.equal(frontierRewardSources(p).length,i<7?0:i<15?1:2);
  }
  assert.equal(p.run.status,'complete');assert.equal(domeBracket(p.run).champion,0);assert.equal(p.records['dome:'+format].best,16);
 }
});

test('Pike doors are reproducible and mandatory; Lucy has two unmodified Symbol encounters',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'pike',format,team:randomTeam(builds,format==='singles'?3:4,()=>.4),rng:()=>.47});
  for(let i=0;i<14;i++){
   if(i===6||i===13){assert.equal(p.run.status,'ready');assert.equal(frontierBrain(p.run).name,'Lucy');assert.equal(pikeRoom(p.run),null);assert.throws(()=>choosePikeDoor(p,0),/unopened/);}
   else{
    assert.equal(p.run.status,'room');assert.equal(pikeRoomChoices(p.run).length,3);assert.throws(()=>enterFrontier(p),/No Frontier battle/);
    const choices=pikeRoomChoices(p.run);assert.deepEqual(pikeRoomChoices(loadFrontier(JSON.stringify(p)).run),choices);
    p=choosePikeDoor(p,0);assert.equal(p.run.status,'ready');assert.equal(pikeRoom(p.run).id,choices[0].id);assert.throws(()=>choosePikeDoor(p,1),/unopened/);
    const side=id=>({id,pokemon:[{getSlot:()=>id+'a'}],sideConditions:{}}),calls=[],mock={p1:side('p1'),p2:side('p2'),initEffectState:s=>s,add:(...args)=>calls.push(args)};
    const room=pikeRoom(p.run);assert.equal(applyPikeHazard(mock,p.run),!!room.hazard);
    if(room.hazard){assert.equal(mock[room.side].sideConditions[room.hazard].layers,1);assert.equal(calls[0][0],'-sidestart');assert.equal(calls[0][1].id,room.side);assert.equal(applyPikeHazard(mock,p.run),false);}else assert.deepEqual(calls,[]);
    if(room.id==='ambush')assert.equal(frontierDifficulty(p.run),'hard');
   }
   const opponent=frontierOpponentTeam(Dex,dex,builds,p.run);requireValidTeam(Dex,dex,opponent);
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,p.run,()=>.99),opponent);
   assert.deepEqual(loadFrontier(JSON.stringify(p)),p);assert.ok(validFrontier(p));
   const battle=enterFrontier(p),retry=finishFrontier(battle,'error');
   assert.deepEqual(pikeRoom(retry.run),pikeRoom(p.run));
   p=finishFrontier(battle,'win');assert.ok(validFrontier(p));assert.equal(p.run.pikeDoor,undefined);
   assert.equal(frontierRewardSources(p).length,i<6?0:i<13?1:2);
  }
  assert.equal(p.run.status,'complete');
 }
});

test('Pike hazards initialize actual simulator side conditions before lead selection in Singles and Doubles',()=>{
 for(const format of ['singles','doubles']){
  const size=format==='singles'?3:4,builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  const team=randomTeam(builds,size,()=>.4),seen=new Set();
  for(let seed=0;seed<100&&seen.size<4;seed++){
   const p=beginFrontier(freshFrontier(),dex,builds,{facility:'pike',format,team,rng:()=>seed/4294967296});
   for(const [index,room] of pikeRoomChoices(p.run).entries()){
    if(!room.hazard||seen.has(room.id))continue;seen.add(room.id);
    const run=choosePikeDoor(p,index).run,battle=new Battle({formatid:format==='singles'?'gen9megaarena':'gen9megaarenadoubles',send:()=>{}},dex);
    battle.megaArenaPikeSetup=b=>applyPikeHazard(b,run);
    battle.setPlayer('p1',{name:'Player',team:JSON.parse(JSON.stringify(team))});
    battle.setPlayer('p2',{name:'Opponent',team:frontierOpponentTeam(Dex,dex,builds,run)});
    assert.equal(battle.requestState,'teampreview',room.id);
    assert.equal(battle[room.side].sideConditions[room.hazard]?.layers,1,room.id);
    const other=room.side==='p1'?'p2':'p1';assert.equal(battle[other].sideConditions[room.hazard],undefined);
    assert.ok(battle.log.some(line=>line.includes('|-sidestart|')),room.id);
    battle.choose('p1','team '+Array.from({length:size},(_,i)=>i+1).join(''));
    battle.choose('p2','team '+Array.from({length:size},(_,i)=>i+1).join(''));
    assert.equal(battle.turn,1,room.id);
    battle.destroy();
   }
  }
  assert.equal(seen.size,4,'all four hazard room types exercised');
 }
});

test('Pyramid exploration, caches and traps are saved; every floor requires a guardian victory',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog,team=randomTeam(builds,format==='singles'?3:4,()=>.4);
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'pyramid',format,team,rng:()=>.47});
  assert.equal(p.run.status,'explore');assert.equal(p.run.pyramid.supplies,2);
  assert.throws(()=>movePyramid(p,8),/adjacent/);assert.throws(()=>enterFrontier(p),/No Frontier battle/);
  for(let i=0;i<14;i++){
   assert.equal(p.run.status,'explore');assert.equal(p.run.pyramid.position,0);
   assert.deepEqual(pyramidFloor(loadFrontier(JSON.stringify(p)).run),pyramidFloor(p.run));
   for(const tile of [1,2,5,8]){assert.ok(pyramidNeighbors(p.run).includes(tile));p=movePyramid(p,tile);assert.ok(validFrontier(p));}
   assert.equal(p.run.status,'ready');assert.ok(pyramidNeighbors(p.run).includes(7));
   assert.equal(frontierBrain(p.run)?.name,i===6||i===13?'Brandon':undefined);
   if(p.run.pyramid.supplies&&p.run.pyramid.hp[0]<100){const q=p.run.pyramid;p=usePyramidSupply(p,0);assert.equal(p.run.pyramid.supplies,q.supplies-1);assert.equal(p.run.pyramid.hp[0],Math.min(100,q.hp[0]+50));}
   const opponent=frontierOpponentTeam(Dex,dex,builds,p.run);requireValidTeam(Dex,dex,opponent);
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,p.run,()=>.99),opponent);
   const battle=enterFrontier(p),retry=finishFrontier(battle,'error');
   assert.deepEqual(retry.run.pyramid,p.run.pyramid);assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
   const hp=team.map((_,j)=>j===0?0:60);p=finishFrontier(battle,'win',undefined,null,hp);
   assert.deepEqual(p.run.pyramid.hp,hp);assert.ok(validFrontier(p));assert.equal(frontierRewardSources(p).length,i<6?0:i<13?1:2);
  }
  assert.equal(p.run.status,'complete');
 }
});
test('Pyramid visited tiles cannot repeatedly drain HP or award supplies; real battle starts at carried HP',()=>{
 const team=randomTeam(catalog,3,()=>.4);let p=beginFrontier(freshFrontier(),dex,catalog,{facility:'pyramid',format:'singles',team,rng:()=>.47});
 const tiles=pyramidFloor(p.run);assert.equal(tiles.filter(t=>t==='cache').length,1);assert.equal(tiles.filter(t=>t==='trap').length,3);
 p=movePyramid(p,1);const first=p.run.pyramid;p=movePyramid(p,0);p=movePyramid(p,1);
 assert.deepEqual(p.run.pyramid.hp,first.hp);assert.equal(p.run.pyramid.supplies,first.supplies);
 p={...p,run:{...p.run,pyramid:{...p.run.pyramid,hp:[1,50,90]}}};
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);let party;
 battle.megaArenaPyramidSetup=b=>{party=applyPyramidHealth(b,p.run);};
 battle.setPlayer('p1',{name:'Player',team:JSON.parse(JSON.stringify(team))});
 battle.setPlayer('p2',{name:'Opponent',team:randomTeam(catalog,3,()=>.7)});
 assert.equal(battle.requestState,'teampreview');assert.deepEqual(party.map(m=>m.hp),party.map((m,i)=>Math.max(1,Math.ceil(m.maxhp*[1,50,90][i]/100))));
 battle.choose('p1','team 123');battle.choose('p2','team 123');assert.equal(battle.turn,1);
 party[0].hp=0;assert.equal(pyramidHealthSnapshot(party)[0],0);battle.destroy();
});

test('Pyramid casualties stay at zero, traps never revive them, and a supply revives one to half HP',()=>{
 const team=randomTeam(catalog,3,()=>.4);let p=beginFrontier(freshFrontier(),dex,catalog,{facility:'pyramid',format:'singles',team,rng:()=>.47});
 p={...p,run:{...p.run,pyramid:{...p.run.pyramid,hp:[0,45,70]}}};
 assert.deepEqual(pyramidSurvivors(p.run),[1,2]);assert.ok(validFrontier(p));
 p=movePyramid(p,1);assert.equal(p.run.pyramid.hp[0],0);
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);let refs;
 battle.megaArenaPyramidSetup=b=>{refs=applyPyramidHealth(b,p.run);};
 battle.setPlayer('p1',{name:'Player',team:pyramidSurvivors(p.run).map(i=>JSON.parse(JSON.stringify(team[i])))});
 battle.setPlayer('p2',{name:'Opponent',team:randomTeam(catalog,3,()=>.7)});
 assert.equal(refs.length,2);assert.equal(pyramidHealthSnapshot(refs,p.run)[0],0);refs[0].hp=0;assert.deepEqual(pyramidHealthSnapshot(refs,p.run).slice(0,2),[0,0]);battle.destroy();
 const q=p.run.pyramid;p=usePyramidSupply(p,0);assert.equal(p.run.pyramid.hp[0],50);assert.equal(p.run.pyramid.supplies,q.supplies-1);
 const doubled=doublesCatalog(Dex,dex,catalog);let dbl=beginFrontier(freshFrontier(),dex,doubled,{facility:'pyramid',format:'doubles',team:randomTeam(doubled,4,()=>.4),rng:()=>.47});
 for(const i of [1,2,5,8])dbl=movePyramid(dbl,i);
 dbl={...dbl,run:{...dbl.run,pyramid:{...dbl.run.pyramid,hp:[0,0,0,50]}}};assert.equal(enterFrontier(dbl).run.status,'battle');
 dbl={...dbl,run:{...dbl.run,pyramid:{...dbl.run.pyramid,hp:[0,0,0,0]}}};assert.throws(()=>enterFrontier(dbl),/Revive/);
 dbl=usePyramidSupply(dbl,0);assert.equal(enterFrontier(dbl).run.status,'battle');
});

test('reserved Frontier aces remain unique and do not borrow a supporting Mega while awaiting release',()=>{
 const reserved={palmer:'Rhyperior',thorton:'Magnezone',lucy:'Seviper',brandon:'Regirock',spenser:'Suicune'};
 assert.equal(trainers.find(t=>t.key==='sinnoh-bertha').ace,'Hippowdon');
 for(const [name,ace] of Object.entries(reserved)){
  const rows=frontierBrains.filter(b=>b.key==='frontier-'+name);assert.ok(rows.length);
  for(const brain of rows){assert.equal(brain.ace,ace);assert.equal(brain.preferredMega,id(ace)+'mega');assert.ok(brain.pendingMega);}
 }
});

test('Arcade roulette persists one deterministic result per encounter, including Dahlia and technical retries',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  const team=randomTeam(builds,format==='doubles'?4:3,()=>.4);
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'arcade',format,team,rng:()=>.47});
  for(let i=0;i<14;i++){
   assert.equal(p.run.status,'roulette');assert.ok(validFrontier(p));assert.throws(()=>enterFrontier(p),/No Frontier battle/);
   assert.deepEqual(spinArcade(p),spinArcade(loadFrontier(JSON.stringify(p))));
   p=spinArcade(p);assert.ok(arcadeEvent(p.run));assert.ok(validFrontier(p));assert.throws(()=>spinArcade(p),/unspun/);
   if(i===6||i===13)assert.equal(frontierBrain(p.run).name,'Dahlia');
   assert.deepEqual(arcadeEvent(finishFrontier(enterFrontier(p),'error').run),arcadeEvent(p.run));
   p=finishFrontier(enterFrontier(p),'win');
  }
  assert.equal(p.run.status,'complete');assert.equal(frontierRewardSources(p).length,2);assert.ok(validFrontier(p));
 }
});
test('every Arcade modifier initializes real simulator state in Singles and Doubles',()=>{
 for(const format of ['singles','doubles'])for(const event of arcadeEvents){
  const size=format==='singles'?3:4,builds=format==='singles'?catalog:doublesCatalog(Dex,dex,catalog);
  const p=beginFrontier(freshFrontier(),dex,builds,{facility:'arcade',format,team:randomTeam(builds,size,()=>.4),rng:()=>.47});
  const run={...p.run,status:'ready',arcadeEvent:event.id};
  const battle=new Battle({formatid:format==='singles'?'gen9megaarena':'gen9megaarenadoubles',send:()=>{}},dex);
  battle.megaArenaArcadeSetup=b=>applyArcadeEvent(b,run);
  battle.setPlayer('p1',{name:'Player',team:JSON.parse(JSON.stringify(run.team))});battle.setPlayer('p2',{name:'Opponent',team:randomTeam(builds,size,()=>.7)});
  assert.equal(battle.requestState,'teampreview');
  if(event.hp)assert.ok(battle[event.side].pokemon.every(mon=>mon.hp===Math.floor(mon.maxhp*.8)));
  if(event.hazard)assert.ok(battle[event.side].sideConditions[event.hazard]);
  if(event.weather)assert.equal(battle.field.weather,event.weather);
  if(event.field)assert.ok(battle.field.pseudoWeather[event.field]);
  assert.ok(battle.log.some(l=>l.includes('Arcade roulette: '+event.name)));
  const order='team '+Array.from({length:size},(_,i)=>i+1).join('');
  assert.equal(battle.choose('p1',order),true);assert.equal(battle.choose('p2',order),true);assert.equal(battle.turn,1);
  battle.destroy();
 }
});

test('Castle points, scouting, healing, and casualty carryover persist through a whole run',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='singles'?catalog:doublesCatalog(Dex,dex,catalog),size=format==='singles'?3:4;
  let p=beginFrontier(freshFrontier(),dex,builds,{facility:'castle',format,team:randomTeam(builds,size,()=>.4),rng:()=>.47});
  assert.equal(p.run.castle.cp,10);assert.ok(validFrontier(p));const foe=frontierOpponentTeam(Dex,dex,builds,p.run);
  p=castlePurchase(p,'scout');assert.equal(p.run.castle.cp,6);assert.ok(p.run.castle.scouted);assert.throws(()=>castlePurchase(p,'scout'));
  assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,loadFrontier(JSON.stringify(p)).run),foe);
  assert.deepEqual(finishFrontier(enterFrontier(p),'error').run.castle,p.run.castle);
  const hp=Array.from({length:size},(_,i)=>i===0?0:i===1?40:100);
  p=finishFrontier(enterFrontier(p),'win',undefined,null,hp);
  assert.deepEqual(p.run.castle.hp,hp);assert.equal(p.run.castle.cp,6+castleWinPoints(hp));assert.equal(p.run.castle.scouted,false);
  p=castlePurchase(p,'revive',0);assert.equal(p.run.castle.hp[0],50);
  p=castlePurchase(p,'heal',1);assert.equal(p.run.castle.hp[1],90);
  assert.ok(validFrontier(p));assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
  for(let i=1;i<14;i++){if(i===6||i===13)assert.equal(frontierBrain(p.run).name,'Darach');p=finishFrontier(enterFrontier(p),'win');}
  assert.equal(p.run.status,'complete');assert.equal(frontierRewardSources(p).length,2);assert.ok(validFrontier(p));
 }
});
test('Castle real simulator health uses original surviving slots and preserves zero HP',()=>{
 const team=randomTeam(catalog,3,()=>.4);let p=beginFrontier(freshFrontier(),dex,catalog,{facility:'castle',format:'singles',team});
 p={...p,run:{...p.run,castle:{...p.run.castle,hp:[0,40,90]}}};
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);let refs;
 battle.megaArenaCastleSetup=b=>{refs=applyCastleHealth(b,p.run);};
 battle.setPlayer('p1',{name:'Player',team:castleSurvivors(p.run).map(i=>JSON.parse(JSON.stringify(team[i])))});
 battle.setPlayer('p2',{name:'Opponent',team:randomTeam(catalog,3,()=>.7)});
 assert.equal(refs.length,2);assert.equal(refs[0].hp,Math.max(1,Math.ceil(refs[0].maxhp*.4)));
 battle.choose('p1','team 21');battle.choose('p2','team 123');assert.equal(battle.turn,1);
 refs[0].hp=0;assert.deepEqual(castleHealthSnapshot(refs,p.run).slice(0,2),[0,0]);battle.destroy();
});

test('Pyramid and Castle persist status, allow status-only healing, and clear conditions on eliminated slots',()=>{
 for(const facility of ['pyramid','castle']){
  let p=beginFrontier(freshFrontier(),dex,catalog,{facility,format:'singles',team:randomTeam(owned,3,()=>.4),rng:()=>.47});
  if(facility==='pyramid')for(const tile of [1,2,5,8])p=movePyramid(p,tile);
  const conditions=[{id:'brn'},{id:'slp',time:2},{id:'tox'}];
  p=finishFrontier(enterFrontier(p),'win',undefined,null,[100,60,0],conditions);
  assert.deepEqual(p.run[facility].conditions,[{id:'brn'},{id:'slp',time:2},null]);
  assert.ok(validFrontier(p));assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
  p=facility==='pyramid'?usePyramidSupply(p,0):castlePurchase(p,'heal',0);
  assert.equal(p.run[facility].hp[0],100);assert.equal(p.run[facility].conditions[0],null);
  assert.equal(p.run[facility].conditions[1].id,'slp');
 }
});

test('Hall locks one Pokémon, commits each of eighteen types once, and grants both symbols',()=>{
 const team=[randomTeam(owned,1,()=>.4)[0]];
 let p=beginFrontier(freshFrontier(),dex,catalog,{facility:'hall',format:'singles',team,rng:()=>.47});
 assert.ok(validFrontier(p));assert.throws(()=>beginFrontier(freshFrontier(),dex,catalog,{facility:'hall',format:'doubles',team}));
 assert.throws(()=>enterFrontier(p));
 for(let i=0;i<20;i++){
  if(i===9||i===19){assert.equal(frontierBrain(p.run).name,'Argenta');assert.equal(p.run.status,'ready');assert.throws(()=>chooseHallType(p,'Fire'));}
  else{
   assert.equal(p.run.status,'halltype');const type=hallTypes.find(x=>!p.run.hallCleared.includes(x));p=chooseHallType(p,type);
   const foe=frontierOpponentTeam(Dex,dex,catalog,p.run);assert.equal(foe.length,1);requireValidTeam(Dex,dex,foe);assert.ok(dex.species.get(foe[0].species).types.includes(type));assert.deepEqual(foe,frontierOpponentTeam(Dex,dex,catalog,loadFrontier(JSON.stringify(p)).run,()=>.99));
   assert.throws(()=>chooseHallType(p,type));
  }
  assert.ok(validFrontier(p));const retry=finishFrontier(enterFrontier(p),'error');assert.equal(retry.run.hallType,p.run.hallType);
  p=finishFrontier(enterFrontier(p),'win');assert.ok(validFrontier(p));assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
 }
 assert.equal(p.run.status,'complete');assert.equal(p.run.hallCleared.length,18);assert.equal(frontierRewardSources(p).length,2);
 const regular=catalog.find(x=>!x.mega&&x.id==='butterfree');const nonMega=beginFrontier(freshFrontier(),dex,catalog,{facility:'hall',format:'singles',team:[regular.set]});assert.equal(nonMega.run.mega,null);assert.ok(validFrontier(nonMega));
});

test('restoring integer HP snapshots does not cause passive attrition between battles',()=>{
 for(const facility of ['pyramid','castle']){
  const team=randomTeam(owned,3,()=>.4);
  let p=beginFrontier(freshFrontier(),dex,catalog,{facility,format:'singles',team});
  const hp=[37,59,81];p={...p,run:{...p.run,[facility]:{...p.run[facility],hp}}};
  const party=[{hp:317,maxhp:317},{hp:389,maxhp:389},{hp:251,maxhp:251}];
  const battle={p1:{pokemon:party},initEffectState:s=>s};
  const apply=facility==='pyramid'?applyPyramidHealth:applyCastleHealth,snapshot=facility==='pyramid'?pyramidHealthSnapshot:castleHealthSnapshot;
  for(let i=0;i<14;i++){const refs=apply(battle,p.run);assert.deepEqual(snapshot(refs,p.run),hp);}
 }
});
test('complete Frontier progression matrix: all legal formats, opponents, retries, save round-trips and reward totals',()=>{
 const doubles=doublesCatalog(Dex,dex,catalog);
 let p=freshFrontier(),battleCount=0;
 for(const facility of facilities)for(const format of frontierFormatsFor(facility.id)){
  const builds=format==='doubles'?doubles:catalog,size=frontierSize(format,facility.id);
  p=beginFrontier(p,dex,builds,{facility:facility.id,format,team:randomTeam(builds,size,()=>.41),rng:()=>.371});
  p={...p,run:{...p.run,id:'audit-'+facility.id+'-'+format}};
  if(p.run.status==='choose')p=chooseRental(p,dex,builds,0);
  requireValidTeam(Dex,dex,p.run.team);
  const {silver,gold}=frontierThresholds(facility.id);
  for(let i=0;i<gold;i++){
   if(p.run.status==='exchange')p=resolveFrontierExchange(p,Dex,dex,builds);
   if(p.run.status==='room')p=choosePikeDoor(p,0);
   if(p.run.status==='explore')for(const tile of [1,2,5,8])p=movePyramid(p,tile);
   if(p.run.status==='roulette')p=spinArcade(p);
   if(p.run.status==='halltype')p=chooseHallType(p,hallTypes.find(type=>!p.run.hallCleared.includes(type)));
   assert.equal(p.run.wins,i);assert.ok(validFrontier(p),facility.id+':'+format+':'+i);
   const foe=frontierOpponentTeam(Dex,dex,builds,p.run,()=>.01);
   assert.equal(foe.length,size);requireValidTeam(Dex,dex,foe);
   const retry=finishFrontier(enterFrontier(p),'error');
   assert.deepEqual(frontierOpponentTeam(Dex,dex,builds,retry.run,()=>.99),foe);
   assert.equal(frontierDifficulty(p.run),i>=silver-1||pikeRoom(p.run)?.id==='ambush'?'hard':'normal');
   assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
   p=finishFrontier(enterFrontier(p),'win',undefined,foe);
   battleCount++;assert.ok(validFrontier(p));
  }
  assert.equal(p.run.status,'complete');
 }
 assert.equal(battleCount,276);assert.equal(frontierSymbolCount(p),38);
 const rewards=frontierRewardSources(p);assert.equal(new Set(rewards.map(r=>r.key)).size,38);
 assert.equal(rewards.reduce((n,r)=>n+r.pokemon,0),57);assert.equal(rewards.reduce((n,r)=>n+r.megas,0),38);
 assert.deepEqual(loadFrontier(JSON.stringify(p)),p);
});
