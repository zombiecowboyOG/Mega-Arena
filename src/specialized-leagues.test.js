import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {leagueTypes,leagueGenerations,leagueCatalog,leagueAvailability,formGeneration,requireLeagueTeam,specializedBest} from './specialized-leagues.js';
import {draftOptions,draftMegas,finishDraft} from './team-modes.js';
import {freshProgress,beginRun,pickPokemon,lockTeam,enterBattle,finishBattle,loadProgress,challengeDraftOptions,recoverDraftOffers} from './nuzlocke.js';
import {trainers} from './trainers.js';
import {freshCollection,pendingRewards} from './collection.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
test('type restrictions apply to both the starting and Mega form; regional generations follow introduction',()=>{
 const water=leagueCatalog(dex,catalog,{kind:'monotype',value:'Water'}),flying=leagueCatalog(dex,catalog,{kind:'monotype',value:'Flying'});
 assert.ok(water.some(p=>p.id==='gyaradosmega'));assert.ok(flying.some(p=>p.id==='gyarados'));assert.ok(!flying.some(p=>p.id==='gyaradosmega'));
 assert.equal(formGeneration(dex,'Zoroark-Hisui'),8);assert.equal(formGeneration(dex,'Zoroark'),5);
 assert.ok(leagueCatalog(dex,catalog,{kind:'generation',value:1}).some(p=>p.id==='gyaradosmega'));
});
test('all available restricted pools can complete legal drafts in both formats',()=>{
 for(const builds of [catalog,doublesCatalog(Dex,dex,catalog)])for(const league of [...leagueTypes.map(value=>({kind:'monotype',value})),...leagueGenerations.map(value=>({kind:'generation',value}))]){
  if(!leagueAvailability(dex,builds,league).available)continue;
  const pool=leagueCatalog(dex,builds,league),picks=[];
  for(let i=0;i<6;i++){const choices=draftOptions(dex,pool,picks,()=>.42,{restricted:true});assert.ok(choices.length>=1&&choices.length<=3,JSON.stringify(league));picks.push(choices[0]);}
  const chosen=draftMegas(pool,picks)[0];assert.ok(chosen,JSON.stringify(league));const team=finishDraft(pool,picks,chosen.key);
  requireLeagueTeam(dex,builds,league,team,chosen.preset.id);assert.deepEqual(validateTeam(Dex,dex,team),[]);
 }
});
test('specialized regional clears are stored independently and reward each newly attained tier once',()=>{
 const league={kind:'monotype',value:'Water'},gate=[...catalog,...trainers.map(t=>({mega:true,id:t.preferredMega||'testmega-'+t.ace,base:t.ace}))],pool=leagueCatalog(dex,catalog,league);
 // Gate-only entries are not draft presets; use a test catalogue with complete trainer ace metadata.
 const full=gate.map(p=>p.set?p:{...p,set:{species:p.base},types:dex.species.get(p.base).types});
 let p=freshProgress(),picks=[],choices=challengeDraftOptions(dex,pool,picks,p,{region:'kanto',format:'singles',difficulty:'normal',league},()=>.3);
 p=beginRun(p,'kanto','normal',choices.map(x=>x.id),()=>0,'singles',full,false,league,dex);
 for(let i=0;i<6;i++){const selected=choices[0];picks.push(selected);choices=challengeDraftOptions(dex,pool,picks,p,p.run,()=>.3);p=pickPokemon(p,selected.id,choices.map(x=>x.id));assert.deepEqual(recoverDraftOffers(dex,pool,p),p.run.choices);}
 const chosen=draftMegas(pool,picks)[0];p=lockTeam(p,finishDraft(pool,picks,chosen.key),chosen.preset.id,dex,catalog);
 while(p.run.status==='ready')p=finishBattle(enterBattle(p,full,dex),'win');
 assert.equal(p.run.status,'complete');assert.equal(p.hall.length,0);assert.deepEqual(p.badges,{});assert.equal(specializedBest(p).length,1);assert.deepEqual(loadProgress(JSON.stringify(p)),p);
 const rewards=pendingRewards(freshCollection(),p);assert.equal(rewards.length,1);assert.equal(rewards[0].pokemon,3);assert.equal(rewards[0].megas,2);
 const h=p.specializedHall[0],repeat={...p,specializedHall:[h,{...h,id:'repeat',difficulty:'hard',tier:'ultraball'},{...h,id:'different-type',league:{kind:'monotype',value:'Fire'}}]};
 const rows=pendingRewards(freshCollection(),repeat);assert.equal(rows.length,3);
 assert.deepEqual(rows.map(r=>[r.key,r.pokemon,r.megas]),[['hall:different-type',3,2],['hall:repeat',3,2],['hall:'+h.id,3,2]]);
 const again={...repeat,specializedHall:[...repeat.specializedHall,{...h,id:'same-ultra',difficulty:'hard',tier:'ultraball'}]};assert.deepEqual(pendingRewards(freshCollection(),again),rows);
});
