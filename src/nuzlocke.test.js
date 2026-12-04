import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot} from './roster.js';
import {buildCatalog} from './builds.js';
import {getTrainer,makeTrainerTeam} from './trainers.js';
import {validateTeam} from './validation.js';
import {draftOptions,draftMegas,finishDraft} from './team-modes.js';
import {regions,getRegion,freshProgress,loadProgress,beginRun,pickPokemon,lockTeam,nextTrainer,enterBattle,finishBattle,abandonRun,badgesFor} from './nuzlocke.js';
import {createPlayback} from './playback.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
function draft(difficulty='normal',region='kanto'){
 const picks=[];let choices=draftOptions(dex,catalog,picks,()=>.2);
 let p=beginRun(freshProgress(),region,difficulty,choices.map(x=>x.id));
 for(let i=0;i<6;i++){const choice=choices[0];picks.push(choice);choices=draftOptions(dex,catalog,picks,()=>.2);p=pickPokemon(p,choice.id,choices.map(x=>x.id));}
 const selected=draftMegas(catalog,picks)[0];
 return lockTeam(p,finishDraft(catalog,picks,selected.key),selected.preset.id);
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
 const interrupted=loadProgress(JSON.stringify(enterBattle(draft())));assert.equal(interrupted.run.status,'failed');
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
  for(const key of region.trainers){assert.equal(nextTrainer(p.run),key);const t=getTrainer(key);assert.ok(t,key);assert.deepEqual(validateTeam(Dex,dex,makeTrainerTeam(Dex,dex,catalog,t)),[],key);p=finishBattle(enterBattle(p),'win');}
  assert.equal(p.run.status,'complete');assert.equal(JSON.stringify(p.run.team),locked);assert.equal(badgesFor(p,p.run.mega)[0].region.id,region.id);
 }
});
