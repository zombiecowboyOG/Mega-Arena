import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {getTrainer,makeTrainerTeam,trainers} from './trainers.js';
import {validateTeam} from './validation.js';
import {draftOptions,draftMegas,finishDraft} from './team-modes.js';
import {regions,getRegion,createRoute,routeFor,formatFor,championPools,crestGames,crestName,ballTier,potentialBall,recordFaint,mergeCrestRecords,hallRecords,hallSummary,freshProgress,loadProgress,beginRun as gatedBeginRun,pickPokemon,lockTeam,nextTrainer,enterBattle as gatedEnterBattle,finishBattle,abandonRun,badgesFor,requiredRegionalOpponents,regionalMegaReadiness,ownedChallengeCatalog,challengeDraftOptions,recoverDraftOffers,hasCrestAtDifficulty,trainerVictoryKeys,practiceTrainerUnlocked,challengeSurvivors,prepareRefill,pickReplacement,refillNeedsMega} from './nuzlocke.js';
import {createPlayback} from './playback.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
// Lifecycle tests model a future fully released roster; actual battle teams still use the real catalog.
const completeCatalog=trainers.map(t=>({mega:true,id:t.preferredMega||'testmega-'+t.ace,base:t.ace}));
const beginRun=(p,r,d,o,rng,format,permanentFainting=false)=>gatedBeginRun(p,r,d,o,rng,format,completeCatalog,permanentFainting);
const enterBattle=p=>gatedEnterBattle(p,completeCatalog);
let doublePresets;
function draft(difficulty='normal',region='kanto',rng=()=>0,format='singles',permanentFainting=false){
 const builds=format==='doubles'?(doublePresets||(doublePresets=doublesCatalog(Dex,dex,catalog))):catalog;
 const picks=[];let choices=draftOptions(dex,builds,picks,()=>.2);
 let p=beginRun(freshProgress(),region,difficulty,choices.map(x=>x.id),rng,format,permanentFainting);
 for(let i=0;i<6;i++){const choice=choices[0];picks.push(choice);choices=draftOptions(dex,builds,picks,()=>.2);p=pickPokemon(p,choice.id,choices.map(x=>x.id));}
 const selected=draftMegas(builds,picks)[0];
 return lockTeam(p,finishDraft(builds,picks,selected.key),selected.preset.id);
}
test('Kanto route is eight gyms, four Elite Four and one champion; every opponent has a valid team of six',()=>{
 const r=getRegion('kanto');assert.equal(r.trainers.length,13);assert.equal(r.trainers[7],'giovanni');assert.equal(r.trainers[12],'blue');assert.ok(!r.trainers.includes('trace-p'));assert.ok(!r.trainers.includes('trace-e'));assert.ok(!r.trainers.includes('red'));assert.deepEqual(getTrainer('blue').party,['Pidgeot','Alakazam','Rhydon','Arcanine','Exeggutor','Blastoise']);
 for(const [i,key] of r.trainers.entries()){
  const t=getTrainer(key);assert.ok(t,key);
  assert.match(t.role,i<8?/Gym Leader/:i<12?/Elite Four/:/Champion/);
  const team=makeTrainerTeam(Dex,dex,catalog,t);assert.equal(team.length,6,key);
  assert.deepEqual(validateTeam(Dex,dex,team),[],key);
 }
 assert.equal(new Set(regions.map(r=>r.badge)).size,regions.length);
});
test('six draft picks lock exactly one Mega and preserve the team after every win',()=>{
 let p=draft();const team=JSON.stringify(p.run.team),mega=p.run.mega;
 assert.equal(p.run.team.length,6);assert.equal(p.run.team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
 assert.deepEqual(validateTeam(Dex,dex,p.run.team),[]);
 assert.equal(nextTrainer(p.run),'brock');
 for(let i=0;i<13;i++){
  p=enterBattle(p);p=finishBattle(p,'win');
  assert.equal(JSON.stringify(p.run.team),team);
  assert.equal(p.run.stage,i+1);
  assert.equal(badgesFor(p,mega).length,i===12?1:0);
 }
 assert.equal(p.run.status,'complete');assert.equal(badgesFor(p,mega)[0].region.id,'kanto');
 assert.equal(badgesFor(p,mega)[0].difficulty,'normal');
 assert.equal(badgesFor(p,'unrelatedmega').length,0);
 assert.deepEqual(loadProgress(JSON.stringify(p)),p);
});
test('loss, tie, forfeit and interrupted battle end the run without a crest',()=>{
 for(const outcome of ['loss','draw','forfeit']){
  const p=finishBattle(enterBattle(draft()),outcome);assert.equal(p.run.status,'failed');assert.equal(p.run.stage,0);assert.deepEqual(p.badges,{});
 }
 const active=enterBattle(draft()),interrupted=loadProgress(JSON.stringify(active));assert.equal(interrupted.run.status,'failed');
 assert.equal(loadProgress(JSON.stringify(active),r=>r.id===active.run.id).run.status,'battle');
 assert.equal(abandonRun(draft()).run.status,'failed');
});
test('technical failures retry the same opponent; a duplicate win cannot advance a completed battle',()=>{
 let p=draft();p=finishBattle(enterBattle(p),'error');assert.equal(p.run.status,'ready');assert.equal(nextTrainer(p.run),'brock');
 p=finishBattle(enterBattle(p),'win');assert.equal(p.run.stage,1);assert.deepEqual(finishBattle(p,'win'),p);
});
test('unfinished draft survives reload with its exact offered options and unavailable regions cannot start',()=>{
 const options=draftOptions(dex,catalog,[],()=>.2).map(p=>p.id);
 const p=beginRun(freshProgress(),'kanto','hard',options);assert.deepEqual(loadProgress(JSON.stringify(p)),p);
 assert.throws(()=>pickPokemon(p,'not-offered',[]),/offered/);
 assert.throws(()=>beginRun(p,'kanto','hard',options),/active/);
 assert.throws(()=>beginRun(freshProgress(),'unknown-region','hard',options),/not available/);
});
test('playback returns the actual simulator outcome to the challenge handler',async()=>{
 let resolve;const done=new Promise(r=>resolve=r);
 const p=createPlayback({present:()=> 'Finished',request:()=>{},wait:async()=>{},onEnd:(message,line)=>resolve([message,line])});
 p.push('|win|Player');
 assert.deepEqual(await done,['Finished','|win|Player']);
});

test('all regional routes have valid trainers and award separate crests only on completion',()=>{
 const expected={kanto:13,johto:13,hoenn:14,sinnoh:13,unova:13,kalos:13,alola:16,galar:12,paldea:13};
 const champions={kanto:'blue',johto:'johto-lance',hoenn:'hoenn-steven',sinnoh:'sinnoh-cynthia',unova:'unova-iris',kalos:'kalos-diantha',alola:'alola-hau',galar:'galar-leon',paldea:'paldea-geeta'};
 assert.equal(regions.length,9);
 for(const region of regions){
  assert.equal(region.trainers.length,expected[region.id]);assert.equal(region.trainers.at(-1),champions[region.id]);assert.equal(new Set(region.trainers).size,region.trainers.length);
  let p=draft('normal',region.id);const locked=JSON.stringify(p.run.team);
  for(const key of routeFor(p.run)){assert.equal(nextTrainer(p.run),key);const t=getTrainer(key);assert.ok(t,key);assert.deepEqual(validateTeam(Dex,dex,makeTrainerTeam(Dex,dex,catalog,t)),[],key);p=finishBattle(enterBattle(p),'win');}
  assert.equal(p.run.status,'complete');assert.equal(JSON.stringify(p.run.team),locked);assert.equal(badgesFor(p,p.run.mega)[0].region.id,region.id);
 }
});

test('named champions and their party variants are sampled independently with equal odds',()=>{
 const counts={blue:0,red:0,trace:0};
 for(let i=0;i<300;i++){const rolls=[(i+.5)/300,.4];const key=createRoute('kanto',()=>rolls.shift()).at(-1);counts[key.split('-')[0]]++;}
 assert.deepEqual(counts,{blue:100,red:100,trace:100});
 const expected={kanto:[6,3,2],johto:[2],hoenn:[2,1],sinnoh:[3],unova:[1,2],kalos:[1],alola:[3,3],galar:[3],paldea:[2]};
 for(const [region,sizes] of Object.entries(expected)){
  assert.deepEqual(championPools[region].map(p=>p.length),sizes);
  for(const [i,variants] of championPools[region].entries()){
   const parties=new Set();
   for(const [j,key] of variants.entries()){
    const rolls=[(i+.1)/sizes.length,(j+.1)/variants.length];
    assert.equal(createRoute(region,()=>rolls.shift()??0).at(-1),key);
    const t=getTrainer(key);assert.ok(t,key);
    const fingerprint=[...t.party].sort().join('|');assert.ok(!parties.has(fingerprint),key+' duplicates a party');parties.add(fingerprint);
   }
  }
 }
});
test('Hoenn substitutes Juan only when Wallace is Champion; Alola Elite Four unchanged',()=>{
 const steven=createRoute('hoenn',()=>0),wallace=createRoute('hoenn',()=>.99);
 assert.ok(steven.includes('hoenn-wallace'));assert.ok(!steven.includes('hoenn-juan'));
 assert.ok(wallace.includes('hoenn-juan'));assert.ok(!wallace.includes('hoenn-wallace'));
 assert.equal(steven.indexOf('hoenn-wallace'),wallace.indexOf('hoenn-juan'));
 assert.deepEqual(steven.slice(-5,-1),wallace.slice(-5,-1));
 assert.deepEqual(createRoute('alola',()=>0).slice(0,-1),createRoute('alola',()=>.99).slice(0,-1));
});
test('every randomized route is valid, saved across reloads and awards the regional crest',()=>{
 for(const [region,pools] of Object.entries(championPools)){
  for(let i=0;i<pools.length;i++)for(let j=0;j<pools[i].length;j++){
   const rolls=[(i+.1)/pools.length,(j+.1)/pools[i].length];
   let p=draft('hard',region,()=>rolls.shift()??0),route=[...routeFor(p.run)];
   assert.equal(route.at(-1),pools[i][j]);assert.deepEqual(loadProgress(JSON.stringify(p)),p);
   for(const key of route){assert.equal(nextTrainer(p.run),key);assert.deepEqual(validateTeam(Dex,dex,makeTrainerTeam(Dex,dex,catalog,getTrainer(key))),[],key);p=finishBattle(enterBattle(p),'win');}
   assert.equal(p.run.status,'complete');assert.equal(p.run.history.at(-1).trainer,pools[i][j]);assert.equal(badgesFor(p,p.run.mega)[0].region.id,region);
  }
 }
});
test('legacy run without stored route preserves original champion and stage',()=>{
 const p=draft('normal','hoenn',()=>0);delete p.run.route;p.run.stage=9;
 const loaded=loadProgress(JSON.stringify(p));assert.equal(loaded.run.route.at(-1),'hoenn-steven');assert.equal(nextTrainer(loaded.run),getRegion('hoenn').trainers[9]);
});

test('failed runs reroll Champion and party on starting a fresh draft, not on reload or technical retry',()=>{
 const options=['a','b','c'];
 for(const outcome of ['loss','draw','forfeit']){
  const run=draft('normal','kanto',()=>0);
  assert.equal(routeFor(run.run).at(-1),'blue');
  const failed=finishBattle(enterBattle(run),outcome);
  const rolls=[.8,.9];const restart=beginRun(failed,'kanto','normal',options,()=>rolls.shift());
  assert.equal(routeFor(restart.run).at(-1),'trace-e');
  assert.equal(restart.run.stage,0);assert.deepEqual(restart.run.picks,[]);
  assert.deepEqual(loadProgress(JSON.stringify(restart)),restart);
 }
 const old=draft('normal','hoenn',()=>0),failed=finishBattle(enterBattle(old),'loss');
 const restart=beginRun(failed,'hoenn','normal',options,()=>.99);
 assert.equal(routeFor(restart.run).at(-1),'hoenn-wallace-champion');
 assert.ok(routeFor(restart.run).includes('hoenn-juan'));
 const retry=finishBattle(enterBattle(old),'error');
 assert.deepEqual(routeFor(retry.run),routeFor(old.run));
 const sameChampion=beginRun(finishBattle(enterBattle(draft('normal','kanto',()=>0)),'loss'),'kanto','normal',options,()=>0);
 assert.equal(routeFor(sameChampion.run).at(-1),'blue','A fresh roll may legitimately repeat the same opponent');
});

test('doubles leagues use their own crests and preserve format and route on reload',()=>{
 for(const region of regions){
  let p=draft('normal',region.id,()=>0,'doubles');assert.equal(formatFor(p.run),'doubles');
  const route=routeFor(p.run),locked=JSON.stringify(p.run.team);
  assert.equal(route.length,region.id==='hoenn'?13:region.trainers.length);
  if(region.id==='hoenn'){assert.ok(route.includes('hoenn-tate-liza'));assert.ok(!route.includes('hoenn-tate'));assert.ok(!route.includes('hoenn-liza'));}
  assert.deepEqual(loadProgress(JSON.stringify(p)),p);
  for(const key of route){assert.equal(nextTrainer(p.run),key);const t=getTrainer(key);assert.ok(t);assert.deepEqual(validateTeam(Dex,dex,makeTrainerTeam(Dex,dex,doublePresets,t)),[],key);p=finishBattle(enterBattle(p),'win');}
  assert.equal(p.run.status,'complete');assert.equal(JSON.stringify(p.run.team),locked);
  const b=badgesFor(p,p.run.mega)[0];assert.equal(b.format,'doubles');assert.match(b.badge,/Doubles/);
 }
 let p=draft('normal','kanto');while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 const q=draft('hard','kanto',()=>0,'doubles');q.badges=p.badges;
 let both=q;while(both.run.status==='ready')both=finishBattle(enterBattle(both),'win');
 assert.deepEqual(badgesFor(both,both.run.mega).map(x=>x.format).sort(),['doubles','singles']);
 const old=draft();delete old.run.format;assert.equal(formatFor(loadProgress(JSON.stringify(old)).run),'singles');
});

test('paired game titles identify all nine regional crests',()=>{
 assert.deepEqual(Object.values(crestGames),[['Red','Blue'],['Gold','Silver'],['Ruby','Sapphire'],['Diamond','Pearl'],['Black','White'],['X','Y'],['Sun','Moon'],['Sword','Shield'],['Scarlet','Violet']]);
 assert.equal(crestName(getRegion('kanto'),'singles'),'Red/Blue Singles Crest');
 assert.equal(crestName(getRegion('kalos'),'doubles'),'X/Y Doubles Crest');
});
test('new Master Balls require Hard permanent fainting; legacy Master Balls do not downgrade',()=>{
 assert.equal(ballTier({difficulty:'easy',flawless:true}),'pokeball');
 assert.equal(ballTier({difficulty:'normal',flawless:true}),'greatball');
 assert.equal(ballTier({difficulty:'hard'}),'ultraball');
 assert.equal(ballTier({difficulty:'hard',flawless:false}),'ultraball');
 assert.equal(ballTier({difficulty:'hard',flawless:true}),'masterball');
 assert.equal(ballTier({difficulty:'hard',permanentFainting:false,flawless:true}),'ultraball');
 assert.equal(ballTier({difficulty:'hard',permanentFainting:true,flawless:false}),'masterball');
 const master={difficulty:'hard',flawless:true,clears:2,earnedAt:'2026-01-01'};
 const ultra={difficulty:'hard',flawless:false,clears:1,earnedAt:'2026-02-01'};
 assert.equal(ballTier(mergeCrestRecords(master,ultra)),'masterball');
 assert.equal(ballTier(mergeCrestRecords(ultra,master)),'masterball');
 assert.equal(mergeCrestRecords(master,ultra).clears,3);
});
test('run-wide faint events persist through healing, retries, and doubles slots',()=>{
 let p=draft('hard','kanto',()=>0,'doubles');
 assert.equal(potentialBall(p.run),'ultraball');
 p=enterBattle(p);const same=recordFaint(p,'|faint|p2a: Golem');assert.equal(same,p);
 p=recordFaint(p,'|faint|p1b: Persian');assert.equal(p.run.faints,1);
 assert.equal(potentialBall(p.run),'ultraball');
 p=recordFaint(p,'|-heal|p1b: Persian|100/100');assert.equal(p.run.faints,1);
 p=finishBattle(p,'win');assert.equal(p.run.faints,1);
 p=loadProgress(JSON.stringify(p));p=enterBattle(p);p=recordFaint(p,'|faint|p1a: Cyclizar');p=finishBattle(p,'error');
 assert.equal(p.run.faints,2);
 while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 const b=badgesFor(p,p.run.mega)[0];assert.equal(b.tier,'ultraball');assert.equal(b.format,'doubles');
});
test('Hard permanent-fainting clears upgrade an existing crest and preserve separate formats',()=>{
 let p=draft('hard','kanto');const mega=p.run.mega;
 p=enterBattle(p);p=recordFaint(p,'|faint|p1a: Jolteon');p=finishBattle(p,'win');
 while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 assert.equal(badgesFor(p,mega)[0].tier,'ultraball');
 let q=draft('hard','kanto',()=>0,'singles',true);q.badges=p.badges;while(q.run.status==='ready')q=finishBattle(enterBattle(q),'win');
 assert.equal(badgesFor(q,mega)[0].tier,'masterball');assert.equal(badgesFor(q,mega)[0].clears,2);
 let later=draft('easy','kanto');later.badges=q.badges;while(later.run.status==='ready')later=finishBattle(enterBattle(later),'win');
 assert.equal(badgesFor(later,mega)[0].tier,'masterball');assert.equal(badgesFor(later,mega)[0].clears,3);
});
test('legacy hard clears remain Ultra Ball and incomplete old runs cannot claim unknown flawless history',()=>{
 let p=draft('hard','kanto');p=finishBattle(enterBattle(p),'win');delete p.run.faintTracking;delete p.run.faints;
 p=loadProgress(JSON.stringify(p));assert.equal(p.run.faintTracking,false);
 while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 assert.equal(badgesFor(p,p.run.mega)[0].tier,'ultraball');
 const old={...freshProgress(),badges:{testmega:{kanto:{difficulty:'hard',clears:4,earnedAt:'2026-01-01'}}}};
 assert.equal(badgesFor(loadProgress(JSON.stringify(old)),'testmega')[0].tier,'ultraball');
});

test('Hall of Fame records each successful run with exact team and variant, no duplicate on reload',()=>{
 let p=draft('hard','kanto',()=>0,'doubles',true);const team=JSON.stringify(p.run.team),route=[...p.run.route],firstId=p.run.id;
 while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 assert.equal(p.hall.length,1);const h=p.hall[0];assert.equal(h.id,firstId);assert.equal(JSON.stringify(h.team),team);assert.deepEqual(h.route,route);assert.equal(h.champion,'blue');assert.equal(h.tier,'masterball');assert.equal(h.faints,0);
 assert.deepEqual(loadProgress(JSON.stringify(p)),p);
 let q=draft('easy','kanto');q.badges=p.badges;q.hall=p.hall;
 while(q.run.status==='ready')q=finishBattle(enterBattle(q),'win');
 assert.equal(q.hall.length,2);assert.equal(hallRecords(q,{format:'doubles',tier:'masterball'}).length,1);
 assert.equal(hallRecords(q,{search:'Blue'}).length,2);assert.equal(hallSummary(q).recorded,2);assert.equal(hallSummary(q).master,1);
 assert.notEqual(q.hall[0].id,q.hall[1].id);
 assert.equal(finishBattle(q,'win').hall.length,2);
});
test('legacy completion recovery preserves aggregate crests without inventing old teams or dates',()=>{
 let p=draft('hard','kanto');while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win');
 delete p.hall;delete p.run.id;delete p.run.startedAt;delete p.run.completedAt;delete p.run.faintTracking;delete p.run.faints;
 p.badges[p.run.mega].kanto={difficulty:'hard',clears:4,earnedAt:'2026-01-01'};
 const loaded=loadProgress(JSON.stringify(p));assert.equal(loaded.hall.length,1);assert.equal(loaded.hall[0].completedAt,null);assert.equal(loaded.hall[0].faints,null);assert.equal(loaded.hall[0].tier,'ultraball');assert.equal(hallSummary(loaded).legacyUnrecorded,3);
 assert.equal(loadProgress(JSON.stringify(loaded)).hall.length,1);
 for(const outcome of ['loss','draw','forfeit','error'])assert.equal(finishBattle(enterBattle(draft()),outcome).hall.length,0);
});

test('regional readiness covers all possible routes, not just one randomly selected Champion',()=>{
 const k=requiredRegionalOpponents('kanto'),h=requiredRegionalOpponents('hoenn');
 for(const key of ['red','red-gsc','red-lgpe','trace-p','trace-e','blue-rematch-charizard'])assert.ok(k.includes(key),key);
 for(const key of ['hoenn-tate','hoenn-liza','hoenn-tate-liza','hoenn-juan','hoenn-wallace','hoenn-wallace-champion'])assert.ok(h.includes(key),key);
 const ready=regionalMegaReadiness('kanto',completeCatalog);assert.equal(ready.unlocked,true);assert.equal(ready.ready,ready.total);
 const missingVenusaur=completeCatalog.filter(p=>p.base!=='Venusaur');
 const locked=regionalMegaReadiness('kanto',missingVenusaur);
 assert.equal(locked.unlocked,false);assert.ok(locked.missing.some(t=>t.key==='red-lgpe'&&t.ace==='Venusaur'));
 assert.throws(()=>gatedBeginRun(freshProgress(),'kanto','normal',['a','b','c'],()=>0,'singles',missingVenusaur),/locked/);
 assert.throws(()=>gatedBeginRun(freshProgress(),'kanto','normal',['a','b','c'],()=>0,'doubles',missingVenusaur),/locked/);
 assert.throws(()=>gatedEnterBattle(draft(),missingVenusaur),/locked/);
 assert.equal(gatedEnterBattle(draft(),completeCatalog).run.status,'battle');
});
test('current regional locks derive from the playable catalog; missing ace cannot be replaced by a teammate',()=>{
 for(const region of regions){
  const status=regionalMegaReadiness(region.id,catalog);
  assert.equal(status.total,requiredRegionalOpponents(region.id).length);
  assert.equal(status.ready+status.missing.length,status.total);
  console.log('REGION_MEGA_READINESS '+JSON.stringify({region:region.id,...status}));
 }
 const status=regionalMegaReadiness('kanto',catalog);
 assert.ok(!status.missing.some(t=>['red','red-gsc','red-lgpe'].includes(t.key)));
 for(const region of regions){const readiness=regionalMegaReadiness(region.id,catalog);assert.equal(readiness.unlocked,readiness.missing.length===0);}
});

test('crest-aware final draft checks region, format, difficulty and distinct Mega forms',()=>{
 const p=freshProgress(),run={region:'kanto',difficulty:'normal',format:'singles'};
 p.badges={charizardmegax:{kanto:{difficulty:'hard',flawless:false}},charizardmegay:{'kanto:doubles':{difficulty:'normal'}},venusaurmega:{kanto:{difficulty:'easy'}}};
 assert.equal(hasCrestAtDifficulty(p,'charizardmegax',run),true);
 assert.equal(hasCrestAtDifficulty(p,'charizardmegay',run),false);
 assert.equal(hasCrestAtDifficulty(p,'venusaurmega',run),false);
 assert.equal(hasCrestAtDifficulty(p,'charizardmegax',{...run,region:'johto'}),false);
 assert.equal(hasCrestAtDifficulty(p,'charizardmegax',{...run,format:'doubles'}),false);
 assert.equal(hasCrestAtDifficulty(p,'charizardmegax',{...run,difficulty:'hard'}),true);
 assert.equal(hasCrestAtDifficulty(p,'venusaurmega',{...run,difficulty:'easy'}),true);
});
test('Nuzlocke final three prioritize unearned crests even if an earned Mega was already picked',()=>{
 const p=freshProgress(),run={region:'kanto',difficulty:'normal',format:'singles'};
 const regular=catalog.filter(x=>!x.mega&&!occupiesMegaSlot(dex,x.set));
 const nonMega=regular.filter(x=>!draftMegas(catalog,[x]).length).filter((x,i,arr)=>arr.findIndex(y=>y.family===x.family)===i);
 const base=regular.find(x=>x.id==='jolteon');
 const picks=[base,...nonMega.slice(0,4)];
 p.badges.jolteonmega={kanto:{difficulty:'normal'}};
 const options=challengeDraftOptions(dex,catalog,picks,p,run,()=>.2);
 assert.equal(options.length,3);
 assert.equal(new Set(options.map(x=>x.family)).size,3);
 assert.ok(options.every(x=>!picks.some(y=>y.family===x.family)));
 assert.ok(options.every(x=>draftMegas(catalog,[x]).some(y=>!hasCrestAtDifficulty(p,y.preset.id,run))));
 const noMega=nonMega.slice(0,5);
 assert.ok(challengeDraftOptions(dex,catalog,noMega,p,run,()=>.2).every(x=>draftMegas(catalog,[x]).some(y=>!hasCrestAtDifficulty(p,y.preset.id,run))));
 // Already having a new crest candidate leaves the usual final pool unchanged.
 delete p.badges.jolteonmega;
 assert.deepEqual(challengeDraftOptions(dex,catalog,picks,p,run,()=>.2),draftOptions(dex,catalog,picks,()=>.2));
});
test('crest-aware final choices fall back safely when fewer than three unearned species remain',()=>{
 const p=freshProgress(),run={region:'kanto',difficulty:'hard',format:'doubles'};
 const nonMega=catalog.filter(x=>!x.mega&&!occupiesMegaSlot(dex,x.set)&&!draftMegas(catalog,[x]).length).filter((x,i,arr)=>arr.findIndex(y=>y.family===x.family)===i).slice(0,5);
 for(const x of catalog.filter(x=>x.mega))p.badges[x.id]={'kanto:doubles':{difficulty:'hard'}};
 delete p.badges.jolteonmega;
 const options=challengeDraftOptions(dex,catalog,nonMega,p,run,()=>.8);
 assert.equal(options.length,3);
 assert.equal(options[0].id,'jolteon');
 assert.ok(options.every(x=>draftMegas(catalog,[x]).length));
 p.badges.jolteonmega={'kanto:doubles':{difficulty:'hard'}};
 assert.deepEqual(challengeDraftOptions(dex,catalog,nonMega,p,run,()=>.8),draftOptions(dex,catalog,nonMega,()=>.8));
});

 test('recover missing draft offers without discarding progress or earned crests',()=>{
 const p=beginRun(freshProgress(),'kanto','hard',['a','b','c']);
 const regular=catalog.filter(x=>!x.mega&&!occupiesMegaSlot(dex,x.set));
 const first=regular.find(x=>!draftMegas(catalog,[x]).length);
 const broken={...p,run:{...p.run,picks:[first.id],choices:[]}};
 broken.badges={jolteonmega:{kanto:{difficulty:'hard',clears:1}}};
 const snapshot=JSON.stringify(broken),choices=recoverDraftOffers(dex,catalog,broken,broken.run,()=>.3);
 assert.equal(choices.length,3);assert.equal(new Set(choices).size,3);assert.ok(!choices.includes(first.id));assert.equal(JSON.stringify(broken),snapshot);
 const repaired={...broken,run:{...broken.run,choices}};
 assert.deepEqual(recoverDraftOffers(dex,catalog,repaired),choices);
 const noMega=regular.filter(x=>!draftMegas(catalog,[x]).length).filter((x,i,arr)=>arr.findIndex(y=>y.family===x.family)===i).slice(0,5);
 const last={...broken,run:{...broken.run,picks:noMega.map(x=>x.id),choices:[]}};
 assert.ok(recoverDraftOffers(dex,catalog,last).every(key=>draftMegas(catalog,[catalog.find(x=>x.id===key)]).length));
});

test('practice trainers unlock on a real regional win and remain unlocked after failed or restarted runs',()=>{
 let p=draft();assert.equal(practiceTrainerUnlocked(p,'brock'),false);
 for(const outcome of ['loss','draw','forfeit','error'])assert.equal(practiceTrainerUnlocked(finishBattle(enterBattle(p),outcome),'brock'),false);
 p=finishBattle(enterBattle(p),'win');assert.equal(practiceTrainerUnlocked(p,'brock'),true);assert.equal(practiceTrainerUnlocked(p,'misty'),false);
 p=finishBattle(enterBattle(p),'loss');p=loadProgress(JSON.stringify(p));assert.equal(practiceTrainerUnlocked(p,'brock'),true);
 const restarted=beginRun(p,'kanto','normal',['a','b','c']);assert.equal(practiceTrainerUnlocked(restarted,'brock'),true);
});
test('existing Nuzlocke statistics, Hall records and trainer variants migrate without granting practice-only wins',()=>{
 const p=freshProgress(),stats={rows:{a:{mode:'human',opponentKey:'misty',wins:4},b:{mode:'playtest',opponentKey:'sinnoh-cynthia',wins:50},c:{mode:'challenge',opponentKey:'blue-venusaur',wins:1},d:{mode:'challenge',opponentKey:'brock',wins:0}}};
 assert.deepEqual(trainerVictoryKeys(p,stats),['blue-venusaur']);assert.ok(practiceTrainerUnlocked(p,'blue-rematch-charizard',stats));assert.equal(practiceTrainerUnlocked(p,'red',stats),false);assert.equal(practiceTrainerUnlocked(p,'misty',stats),false);
 const old={...p,hall:[{route:['brock','misty','trace-p']}]};assert.ok(practiceTrainerUnlocked(old,'trace-e'));assert.ok(practiceTrainerUnlocked(old,'brock'));
 assert.ok(practiceTrainerUnlocked({...p,defeatedTrainers:['hoenn-tate-liza']},'hoenn-tate'));
 assert.equal(practiceTrainerUnlocked({...p,defeatedTrainers:['hoenn-tate']},'hoenn-tate-liza'),false);
});

function completeRefill(p,builds=catalog,owned=builds,personal=builds){
 p=prepareRefill(p,dex,owned,builds,()=>.2);
 for(let n=0;p.run.status==='refill'&&n<7;n++)p=pickReplacement(p,p.run.refillChoices[0],dex,owned,builds,personal,()=>.2);
 return p;
}
test('permanent-fainting victories require saved replacement drafts and preserve the surviving sets',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?(doublePresets||(doublePresets=doublesCatalog(Dex,dex,catalog))):catalog;
  let p=draft('hard','kanto',()=>0,format,true);const original=JSON.parse(JSON.stringify(p.run.team)),megaSlot=original.findIndex(s=>occupiesMegaSlot(dex,s)),dead=[0,1,2,3,4,5].filter(i=>i!==megaSlot).slice(0,2);
  p=finishBattle(enterBattle(p),'win',[...dead,dead[0]]);assert.equal(p.run.status,'refill');
  assert.deepEqual(p.run.faintedSlots,dead);assert.equal(challengeSurvivors(p.run).length,4);assert.deepEqual(p.run.team,original);
  assert.throws(()=>enterBattle(p),/No challenge battle is ready/);
  p=prepareRefill(p,dex,builds,builds,()=>.2);const snapshot=loadProgress(JSON.stringify(p));
  assert.deepEqual(prepareRefill(snapshot,dex,builds,builds,()=>.9).run.refillChoices,p.run.refillChoices);
  const banned=[...p.run.bannedFamilies];assert.equal(banned.length,2);
  p=completeRefill(p,builds);assert.equal(p.run.status,'ready');assert.deepEqual(p.run.faintedSlots,[]);
  assert.deepEqual(p.run.bannedFamilies,banned);assert.equal(p.run.team.length,6);assert.equal(p.run.team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
  for(const i of [0,1,2,3,4,5].filter(i=>!dead.includes(i)))assert.deepEqual(p.run.team[i],original[i]);
  assert.deepEqual(validateTeam(Dex,dex,p.run.team),[]);
  p=finishBattle(enterBattle(p),'win',[dead[0]]);p=completeRefill(p,builds);assert.equal(p.run.bannedFamilies.length,3);
  while(p.run.status==='ready')p=finishBattle(enterBattle(p),'win',[]);
  assert.equal(p.hall[0].tier,'masterball');assert.deepEqual(p.hall[0].faintedSlots,[]);
 }
 let ordinary=draft('hard');ordinary=finishBattle(enterBattle(ordinary),'win',[0]);assert.deepEqual(challengeSurvivors(ordinary.run),[0,1,2,3,4,5]);assert.equal(ordinary.run.status,'ready');
});
test('fainted Mega must be replaced; losing all eligible unlocked Megas ends the run',()=>{
 let p=draft('hard','kanto',()=>0,'singles',true),oldMega=p.run.mega;
 const megaSlot=p.run.team.findIndex(s=>occupiesMegaSlot(dex,s));
 p=finishBattle(enterBattle(p),'win',[megaSlot]);
 const offers=prepareRefill(p,dex,catalog,catalog,()=>.2);
 assert.ok(refillNeedsMega(dex,offers.run));
 assert.ok(offers.run.refillChoices.every(k=>k!==oldMega&&catalog.some(q=>q.id===k&&q.mega)));
 const replaced=completeRefill(offers);assert.equal(replaced.run.status,'ready');assert.notEqual(replaced.run.mega,oldMega);
 assert.equal(replaced.run.team.filter(s=>occupiesMegaSlot(dex,s)).length,1);assert.deepEqual(validateTeam(Dex,dex,replaced.run.team),[]);
 const noMega=catalog.filter(q=>!q.mega||q.id===oldMega);
 const failed=prepareRefill(p,dex,noMega,catalog,()=>.2);assert.equal(failed.run.status,'failed');assert.match(failed.run.reason,/No eligible unlocked Mega/);
});
test('when unlocked replacements run out, vacancies remain and no unowned Pokémon are offered',()=>{
 let p=draft('hard','kanto',()=>0,'singles',true);const original=p.run.team,megaSlot=original.findIndex(s=>occupiesMegaSlot(dex,s)),dead=[0,1,2,3,4,5].find(i=>i!==megaSlot);
 p=finishBattle(enterBattle(p),'win',[dead]);
 const owned=catalog.filter(q=>q.id===p.run.mega||original.some(s=>s.species===q.set.species&&!q.mega));
 // Even with the full roster available for family lookups, unowned forms are never offered.
 p=prepareRefill(p,dex,owned,catalog,()=>.2);assert.equal(p.run.status,'ready');assert.equal(p.run.refillChoices,undefined);
 assert.deepEqual(p.run.faintedSlots,[dead]);assert.equal(challengeSurvivors(p.run).length,5);
 assert.match(p.run.reason,/No eligible unlocked replacement/);assert.equal(enterBattle(p).run.status,'battle');
 assert.throws(()=>pickReplacement(p,'charizard',dex,owned,catalog),/offered replacements/);
});
test('simulator faint hook follows original Pokemon references after team preview reordering',()=>{
 const p=draft('hard'),team=JSON.parse(JSON.stringify(p.run.team)),opponent=makeTrainerTeam(Dex,dex,catalog,getTrainer('brock'));
 // Test-only moves ensure a deterministic real self-KO after reordering.
 team[1].moves=['Explosion'];opponent[0].moves=['Protect'];
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);let refs=[],casualties=[];
 battle.megaArenaChallengeSetup=b=>{refs=[...b.p1.pokemon];};
 battle.megaArenaChallengeFaint=mon=>{const i=refs.indexOf(mon);if(i>=0)casualties.push(i);};
 battle.setPlayer('p1',{name:'Player',team:JSON.parse(JSON.stringify(team))});battle.setPlayer('p2',{name:'Opponent',team:opponent});
 battle.choose('p1','team 213456');battle.choose('p2','team 123456');
 assert.equal(battle.p1.active[0],refs[1]);battle.choose('p1','move 1');battle.choose('p2','move 1');assert.equal(refs[1].fainted,true);assert.deepEqual(casualties,[1]);battle.destroy();
});

test('one surviving Mega can continue if all regular replacements are exhausted',()=>{
 let p=draft('hard','kanto',()=>0,'doubles',true);
 const i=p.run.team.findIndex(s=>occupiesMegaSlot(dex,s)),dead=[0,1,2,3,4,5].filter(j=>j!==i),only=catalog.filter(q=>q.id===p.run.mega||q.set.species===p.run.team[i].species&&!q.mega);
 p=finishBattle(enterBattle(p),'win',dead);
 p=prepareRefill(p,dex,only,only,()=>0);
 assert.equal(p.run.status,'ready');assert.deepEqual(challengeSurvivors(p.run),[i]);assert.equal(enterBattle(p).run.status,'battle');
});

test('permanent-fainting status persists by original slot, casualties clear it and technical retries preserve prior conditions',()=>{
 let p=draft('hard','kanto',()=>0,'singles',true);
 const conditions=[{id:'brn'},{id:'slp',time:2},{id:'tox'},null,null,{id:'frz'}];
 p=finishBattle(enterBattle(p),'win',[0],conditions);
 assert.deepEqual(p.run.conditions,[null,{id:'slp',time:2},{id:'tox'},null,null,{id:'frz'}]);
 assert.deepEqual(loadProgress(JSON.stringify(p)).run.conditions,p.run.conditions);
 p=completeRefill(p);assert.equal(p.run.status,'ready');
 assert.deepEqual(finishBattle(enterBattle(p),'error',[],Array(6).fill(null)).run.conditions,p.run.conditions);
 p=finishBattle(enterBattle(p),'win',[],Array(6).fill(null));assert.ok(p.run.conditions.every(s=>s===null));
 let ordinary=draft('hard');ordinary=finishBattle(enterBattle(ordinary),'win',[],conditions);assert.equal(ordinary.run.conditions,undefined);
});

test('owned-only Nuzlocke drafts never offer or lock unowned Pokémon or Megas',()=>{
 for(const format of ['singles','doubles']){
  const builds=format==='doubles'?doublesCatalog(Dex,dex,catalog):catalog;
  // A deliberately tight six-family collection requires reduced offers.
  const collection={pokemon:['jolteon','blastoise','arcanine','nidoking','dugtrio','clefable'],megas:['jolteonmega','charizardmegax']};
  const owned=ownedChallengeCatalog(builds,collection);assert.ok(!owned.some(p=>p.id==='charizardmegax'));
  const run={region:'kanto',format,difficulty:'normal'};
  const progress=freshProgress();const choices=challengeDraftOptions(dex,owned,[],progress,run,()=>.7);
  assert.throws(()=>gatedBeginRun(progress,'kanto','normal',['charizard'],()=>0,format,builds,false,undefined,dex,collection),/unlocked/);
  let p=gatedBeginRun(progress,'kanto','normal',choices.map(x=>x.id),()=>0,format,builds,false,undefined,dex,collection),picks=[];
  for(let i=0;i<6;i++){
   const offers=recoverDraftOffers(dex,owned,p,p.run,()=>.7);
   assert.ok(offers.length>=1&&offers.length<=3);assert.ok(offers.every(k=>collection.pokemon.includes(k)));
   const selected=owned.find(x=>x.id===offers[0]);picks.push(selected);
   const next=challengeDraftOptions(dex,owned,picks,p,p.run,()=>.7).map(x=>x.id);
   if(i===0)assert.throws(()=>pickPokemon(p,selected.id,['charizard'],builds,collection),/unlocked/);
   p=pickPokemon(p,selected.id,next,builds,collection);
  }
  const options=draftMegas(owned,picks);assert.deepEqual(options.map(x=>x.preset.id),['jolteonmega']);
  const team=finishDraft(owned,picks,options[0].key);
  assert.throws(()=>lockTeam(p,team,'charizardmegax',dex,builds,collection),/unlocked/);
  const locked=lockTeam(p,team,'jolteonmega',dex,builds,collection);assert.equal(locked.run.status,'ready');
  assert.deepEqual(loadProgress(JSON.stringify(locked)),locked);
 }
});
