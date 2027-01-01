import {dexRegion,createDexPresentationCache,dexPage,recordEncounter,encounterFromLine} from './collection-dex.js';
import {legendaryBosses,legendaryForms,legendaryGate,legendaryEncounter,legendaryOpponentTeam,finishLegendary,installLegendaryBattle} from './legendary-battles.js';
import {infiniteStatus} from './infinite-royale.js';
import {ROYALE_KEY,royaleTrainers,loadRoyale,royaleEncounter,royaleOpponentTeam,finishRoyale,ROYALE_MILESTONES} from './royale.js';
import {royalOpponents,freshRoyal,finishRoyal} from './battle-royal.js';
import {multiPartners,multiOpponents,multiTrainerTeam,requireMultiPlayer,freshMulti,finishMulti,multiChoices,createMultiBattle,multiIdentity} from './multi-battle.js';
import {PWT_KEY,pwtDivisions,pwtEligiblePool,unlockedTrainerCount,pwtSize,loadPwt,pwtActive,pwtUnlocked,beginPwt,pwtBracket,pwtName,pwtEncounter,pwtOpponentTeam,enterPwt,finishPwt,abandonPwt} from './pwt.js';
import {applyCarriedStatuses,captureCarriedStatuses,carriedStatusLabel} from './carried-status.js';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,id,regularUnlockId,occupiesMegaSlot,releasedMegas,checkReleaseSet,canonicalForm} from './roster.js';
import {trainers,getTrainer,trainerMegaOptions,trainerAceMega,makeTrainerTeam} from './trainers.js';
import {createPartyTracker} from './party.js';
import {createFieldTracker} from './field.js';
import {createEffectTracker,activeEffects} from './effects.js';
import {renderHazardSprites} from './hazard-sprites.js';
import {loadLibrary,teamsFor,getTeam,selectTeam,saveNamedTeam,duplicateTeam,deleteTeam,exportLibrary,importLibrary,teamFormatLabel} from './team-library.js';
const effects=createEffectTracker();
import {validateTeam,requireValidTeam} from './validation.js';
import {runPlaytest,createMetrics} from './playtest.js';
import {intendedRole,roleDisplay} from './role-metrics.js';
import {loadStats,identifyMega,recordBattle,selectStats,aggregateStats,groupStats,competitiveStats} from './statistics.js';
import {createRecordTelemetry,recordExpanded,expandedRecords,matchesRecord,summarizeRecords,modeLabel,modes} from './expanded-records.js';
import {complementaryTeam,draftOptions,draftMegas,finishDraft} from './team-modes.js';
import {marowakRoomTeam} from './marowak-room.js';
import {leagueTypes,leagueGenerations,leagueCatalog,leagueAvailability,leagueLabel,specializedBest} from './specialized-leagues.js';
import {regions,getRegion,regionalMegaReadiness,requireRegionalMegas,ownedChallengeCatalog,challengeDraftOptions,recoverDraftOffers,prepareRefill,pickReplacement,refillNeedsMega,hasCrestAtDifficulty,routeFor,formatFor,crestName,crestGames,ballNames,ballTier,potentialBall,challengeSurvivors,minimumSurvivors,mergeCrestRecords,recordFaint,hallRecords,hallSummary,trainerVictoryKeys,practiceTrainerUnlocked,loadProgress,beginRun,pickPokemon,lockTeam,nextTrainer,enterBattle,finishBattle,abandonRun,badgesFor} from './nuzlocke.js';
import {alivePokemon,activePosition,availableSwitches,megaSuffix,requestedTargets,moveChoice,leadChoice} from './doubles.js';
import {loneDoublesTeam,initLoneDoubles} from './lone-doubles.js';
import {createArenaJudge} from './arena-judging.js';
import {palaceSlotChoice,palaceWeights} from './palace.js';
import {ArenaAI} from './arena-ai.js';
import {createPlayback} from './playback.js';
import {buildCatalog,randomTeam,doublesCatalog} from './builds.js';
import {cloneSet,parseTeamText,replaceTeamSlot,sampleForSet,megaFormForSet,calculatedStats,legalMoves} from './team-builder.js';
import {openSetEditor} from './set-editor.js';
import {estimateDamage} from './damage-calculator.js';
import {achievements} from './achievements.js';
import {achievementReward,achievementRewardLabel} from './achievement-rewards.js';
import {FRONTIER_KEY,facilities,frontierFormats,frontierFormatsFor,frontierSize,hallTypes,chooseHallType,frontierFacility,frontierRecordKey,frontierActive,frontierDifficulty,frontierBrain,frontierOpponentTeam,frontierOpponentName,frontierThresholds,domeBracket,domeEntrantName,arcadeEvents,arcadeEvent,spinArcade,applyArcadeEvent,pikeRoomChoices,pikeRoom,choosePikeDoor,applyPikeHazard,pyramidFloor,pyramidNeighbors,movePyramid,usePyramidSupply,applyPyramidHealth,pyramidHealthSnapshot,pyramidSurvivors,CASTLE_COSTS,castlePurchase,castleSurvivors,applyCastleHealth,castleHealthSnapshot,loadFrontier,beginFrontier,chooseRental,frontierExchangeChoices,resolveFrontierExchange,enterFrontier,finishFrontier,abandonFrontier,frontierSymbolCount,SILVER_WINS,GOLD_WINS} from './frontier.js';
import {COLLECTION_KEY,loadCollection,grandfatherRewards,bankInfiniteCredits,ownedBuild,ownedCatalog,requiredBuild,requireOwnedTeam,pendingRewards,rewardChoices,redeemReward,acquisitionHistory,STARTER_POKEMON,STARTER_MEGAS} from './collection.js';
import {FEAT_KEY,loadFeats,earnFeats,createBattleFeatTracker} from './battle-feats.js';
import {REPLAY_KEY,REPLAY_LIMIT,MAX_REPLAY_CHARS,loadReplays,addReplay,removeReplay,createReplayRecorder,exportReplay,parseReplay,replayTimeline} from './replays.js';
import {compareTransfer} from './save-comparison.js';
import {makeBackup,parseBackup,backupSummary,restoreBackup,MAX_BACKUP_BYTES} from './save-backup.js';
import {PERSONAL_PRESETS_KEY,loadPersonalPresets,savePersonalPreset,clearPersonalPreset,personalPresetForSet,playerPreset,playerCatalog,applyPlayerDefaults} from './personal-presets.js';
import {selectDraftLoadout,editDraftSlot,validateDraftLoadout,draftSlotSample,draftItemAllowed} from './challenge-loadout.js';
import {parseCondition,sideOf,speciesOf,spriteURL as resolveSpriteURL,spriteNeedsMegaMark,mirrorSpriteURLs,missingSpriteArtwork,createBattleLog,displaySpecies} from './protocol.js';
import {bundledSpriteData} from './bundled-sprite-data.generated.js';
import {localPokeapiSprite} from './pokeapi-sprites.js';
import {genderOptions,setGender,genderMark,genderFromDetails,hasFemaleArtwork} from './gender.js';
import {trainerSpriteData} from './trainer-sprite-data.generated.js';
import {createDailyBattle} from './daily-battle.js';
import {currentDaily,dailyDay,validDaily,dailyTasks,dailyEligibility,recordDailyWin,dailyShinyChoices,redeemDailyShiny} from './daily-challenges.js';
import {SHINY_STORAGE_KEY,loadShinies,shinyKey,hasShiny,shinyEnabled,toggleShiny,createShinyBattle} from './shinies.js';
// Embedded PNGs avoid separate asset requests and stale/missing public paths.
function spriteURL(species,back=false,options){const url=resolveSpriteURL(species,back,{...options,dexSpecies:dex?.species.get(species)});return bundledSpriteData[url]||url;}
// Preserve the original pixel art; adjust only the display size of dedicated Mega assets.
import {measuredSpriteScales} from './measured-sprite-scale.js';
const dedicatedMegaDisplayScales={jolteon:.75,roserade:.9,miltank:.8,carracosta:.9,plusle:.6667,espeon:.8,xatu:.8,ariados:.9,beautifly:.9,emolga:.75,vileplume:.9,bouffalant:.95,'weezing-galar':112/96};
const compactSpriteURLs=new Map(Object.entries(dedicatedMegaDisplayScales).flatMap(([name,scale])=>
 ['', '-back', '-shiny', '-back-shiny'].flatMap(suffix=>{
  const url='./sprites/'+name+'-mega'+suffix+'.png';
  return [url,bundledSpriteData[url]].filter(Boolean).map(source=>[source,scale]);
 })));
const measuredSpriteURLs=new Map(Object.entries(measuredSpriteScales).flatMap(([url,scale])=>
 [url,bundledSpriteData[url]].filter(Boolean).map(source=>[source,scale])));
function setSpriteDisplayScale(img,url){
 const measured=measuredSpriteURLs.get(url);
 // The layout allocates one full sprite slot. Preserve every smaller scale.
 const requested=measured??compactSpriteURLs.get(url);
 const scale=requested===undefined?undefined:Math.min(1,requested);
 img.dataset.compactSprite=scale===undefined?'false':'true';
 img.style.scale=scale===undefined?'':String(scale);
 if(measured===undefined)img.style.removeProperty('--measured-sprite-scale');
 else img.style.setProperty('--measured-sprite-scale',String(scale));
}
import {openArenaStorage,SAVE_ERA} from './save-era.js';
import {initCloudPanel} from './cloud-panel.js';
import {BATTLE_RESUME_KEY,readBattleResume,matchesBattleResume,makeBattleJournal,clearBattleResume,battleShinyRoll} from './battle-resume.js';
const {storage:arenaStorage}=openArenaStorage(()=>window.localStorage,()=>window.dispatchEvent(new Event('arena-save-changed')));
const savedBattle=readBattleResume(localStorageSafe(BATTLE_RESUME_KEY));
const labMode=new URLSearchParams(location.search).get('lab')==='1'||import.meta.env.DEV;
const shinyCollection=loadShinies(localStorageSafe(SHINY_STORAGE_KEY));
let shinyStorageError=false;
function persistShinies(){try{arenaStorage.setItem(SHINY_STORAGE_KEY,JSON.stringify(shinyCollection));shinyStorageError=false}catch{shinyStorageError=true}refreshAchievements();}
const collectionShiny=species=>shinyEnabled(shinyCollection,shinyKey(dex,species));
function battleShiny(species,side,ident){
 if(side!=='p1'||!session?.shinies)return false;
 // Keep a selected starting form's appearance through Mega Evolution and
 // other battle-only form changes; never use an opposing Pokémon's unlock.
 const name=String(ident||'').replace(/^p1[a-z]?: /,'');
 const original=session.shinyTeam.find(set=>(set.name||set.species)===name);
 return session.shinies.isShiny(shinyKey(dex,original?.species||species));
}
const rawBattleStats=localStorageSafe('mega.stats.v1');
let battleStats=loadStats(rawBattleStats),statsStorageError=false;
// Migrate legacy statistics once without touching any other save keys.
try{const old=JSON.parse(rawBattleStats);if(old?.version===1&&old.rows&&typeof old.rows==='object'&&!Array.isArray(old.rows)&&Object.keys(old.rows).length!==Object.keys(battleStats.rows).length)persistStats();}catch{}
const $=x=>document.getElementById(x);const setStatus=s=>$('status').textContent=s;
const arenaMessage=s=>{$('arena-message').textContent=s||' ';$('arena-message').classList.toggle('active-message',!!s);};
for(const key of ['difficulty','difficulty1','battle-speed']){const el=$(key),saved=localStorageSafe('mega.'+key);if(saved&&Array.from(el.options).some(o=>o.value===saved))el.value=saved;el.onchange=()=>{try{arenaStorage.setItem('mega.'+key,el.value)}catch{}};}
function localStorageSafe(key){try{return arenaStorage.getItem(key)}catch{return null}}
const sample1=['Jolteon @ Jolteonite','Ability: Volt Absorb','EVs: 4 Def / 252 SpA / 252 Spe','Timid Nature','- Thunderbolt','- Shadow Ball','- Volt Switch','- Protect','','Blastoise @ Leftovers','Ability: Torrent','EVs: 252 HP / 252 Def / 4 SpD','Bold Nature','- Surf','- Ice Beam','- Rapid Spin','- Protect'].join('\n');
let partyTracker=null,catalog=[],currentTeam=[],dex,battleLog=createBattleLog(),session=null,serial=0;const field=createFieldTracker({items:{get:name=>dex.items.get(name)}}),active=field.state;let doubleCatalogCache=null;
function doubleBuilds(){return doubleCatalogCache||(doubleCatalogCache=doublesCatalog(Dex,dex,catalog))}
let pokemonCollection=loadCollection(localStorageSafe(COLLECTION_KEY));
function playerBuilds(format){return ownedCatalog(pokemonCollection,personalBuilds(format));}
function requireOwned(team,format=editorFormat){return requireOwnedTeam(dex,originalBuilds(format),pokemonCollection,team);}
let personalPresets=loadPersonalPresets(localStorageSafe(PERSONAL_PRESETS_KEY));
function originalBuilds(format){return format==='doubles'?doubleBuilds():catalog;}
function personalBuilds(format){return playerCatalog(Dex,dex,originalBuilds(format),personalPresets,format);}
// Ownership and preset writes replace their snapshots. Keep only the active
// format indexed, and keep battle/team generation independent of the picker.
let pickerIndex;
function pickerCatalog(){
 const format=$('build-format').value;
 if(pickerIndex?.format!==format||pickerIndex.collection!==pokemonCollection||pickerIndex.presets!==personalPresets){
  const rows=playerBuilds(format).map(build=>{
   const label=displaySpecies(build.label);
   return {build,label,name:id(label),base:id(build.base)};
  });
  pickerIndex={format,collection:pokemonCollection,presets:personalPresets,rows,
   byId:new Map(rows.map(({build})=>[build.id,build]))};
 }
 return pickerIndex;
}
function writePersonalPresets(next){try{arenaStorage.setItem(PERSONAL_PRESETS_KEY,JSON.stringify(next));}catch{throw Error('Browser storage is unavailable; the personal default was not saved.');}personalPresets=next;}
function storeDefault(format,set,expectedId=null){writePersonalPresets(savePersonalPreset(Dex,dex,originalBuilds(format),personalPresets,format,set,expectedId));}
function defaultEditorOptions(format){const builds=originalBuilds(format);return {defaultLabel:teamFormatLabel(format),onClearDefault:set=>{const p=personalPresetForSet(dex,builds,set);if(!p)throw Error('No supported default for this form.');if(!personalPresets[format]?.[p.id])return false;writePersonalPresets(clearPersonalPreset(personalPresets,format,p.id));updatePreview();return true;},hasDefault:set=>{const p=personalPresetForSet(dex,builds,set);return !!(p&&personalPresets[format]?.[p.id]);}};}
function challengeBuilds(run=challengeProgress.run){return leagueCatalog(dex,ownedChallengeCatalog(originalBuilds(formatFor(run)),pokemonCollection),run?.league)}
function adaptDoubleTeam(team){const presets=doubleBuilds();return team.map(set=>{const source=catalog.find(p=>id(p.set.species)===id(set.species)&&id(p.set.item)===id(set.item)&&(!p.mega||p.set.moves.every(m=>set.moves.some(n=>id(n)===id(m)))));return source?presets.find(p=>p.id===source.id)?.set||set:set})}
const button=(label,fn,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;return b};
// A single turn can emit many lines. Read layout once per visible log per frame.
const pendingLogs=new Set();
function followLog(box){
 if(pendingLogs.has(box))return;
 pendingLogs.add(box);
 requestAnimationFrame(()=>{
  pendingLogs.delete(box);
  if(box.closest('details').open)box.scrollTop=box.scrollHeight;
 });
}
for(const key of ['log','multi-log']){
 const box=$(key),details=box.closest('details');
 details.addEventListener('toggle',()=>{if(details.open)followLog(box)});
}
function log(s){if(!s)return;const d=document.createElement('div');d.textContent=s;if(/^Turn \d+$/.test(s))d.className='log-turn';else if(/Mega Evolved|Electromorphosis|ability,/.test(s))d.className='log-effect';$('log').append(d);followLog($('log'));}
function storageGet(k,f){try{return arenaStorage.getItem(k)||f}catch{return f}}
function element(tag,value){const el=document.createElement(tag);if(value!==undefined)el.textContent=value;return el}
function showReference(kind,name,member=null){
 const data=dex[kind]?.get(name);if(!data?.exists)return;
 $('reference-title').textContent=kind==='species'?displaySpecies(data.name):data.name;
 const body=$('reference-body');body.replaceChildren();
 if(kind==='species'){
  body.append(element('p',data.types.join(' / ')));
  if(member){
   if(member.level)body.append(element('p','Level '+member.level));
   const stats=element('div');stats.className='set-details';
   for(const [key,label] of [['hp','HP'],['atk','Attack'],['def','Defense'],['spa','Sp. Attack'],['spd','Sp. Defense'],['spe','Speed']]){
    const row=element('div');row.className='set-detail';
    const value=key==='hp'?member.maxHP:member.stats?.[key];
    row.append(element('span',label),element('strong',value==null?'—':String(value)));
    stats.append(row);
   }
   body.append(stats,element('small',member.stats?'Individual stats before temporary modifiers.':'Individual stats unavailable.'));
  }else{
   for(const [stat,value] of Object.entries(data.baseStats||{}))body.append(element('p',stat.toUpperCase()+': '+value));
   body.append(element('p','Base stat total: '+Object.values(data.baseStats||{}).reduce((a,b)=>a+b,0)));
  }
  if(member){
   const details=element('div');details.className='set-details';
   for(const [label,category,value,empty] of [['Current held item','items',member.item,'None'],['Current ability','abilities',member.ability,'None']]){
    const row=element('div');row.className='set-detail';
    row.append(element('span',label));
    const entry=value?dex[category]?.get(value):null;
    row.append(entry?.exists?refButton(category,entry.name):element('strong',value===null?'Unknown':value||empty));
    details.append(row);
   }
   body.append(details);
   body.append(element('h3','Current moves'));
   if(member.moves?.length){
    const moves=element('div');moves.className='set-details';
    for(const [index,name] of member.moves.entries()){
     const move=dex.moves.get(name),row=element('div');row.className='set-detail';
     row.append(element('span','Move '+(index+1)),move.exists?refButton('moves',move.name):element('strong',name));
     moves.append(row);
    }
    body.append(moves);
   }else body.append(element('p',member.moves?'No moves available.':'Current moves unavailable.'));
  }else{
   for(const ability of new Set(Object.values(data.abilities||{})))body.append(refButton('abilities',ability));
  }
 }else{
  if(kind==='moves')body.append(element('p',data.type+' · '+data.category+' · Power '+(data.basePower||'—')+' · Accuracy '+(data.accuracy===true?'Always hits':data.accuracy+'%')+' · PP '+data.pp+' · Priority '+data.priority));
  body.append(element('p',data.desc||data.shortDesc||'No detailed description is available in the simulator data.'));
 }
 const dialog=$('reference-dialog');if(!dialog.open)dialog.showModal();
}
function refButton(kind,name,label=name){const b=button(label,()=>showReference(kind,name));b.className='reference-button';return b;}
$('close-reference').onclick=()=>$('reference-dialog').close();
let testController=null,testReport=null;
function renderReport(summary){
 const el=$('test-results');el.replaceChildren();
 const metrics=[['Battles run',summary.games],['Wins / losses / draws',summary.wins+' / '+summary.losses+' / '+summary.draws],['Turn-limit / incomplete',summary.limited],['Win rate (decided games)',summary.winRate===null?'—':summary.winRate.toFixed(1)+'%'],['Mega transformations',summary.transformed+' / '+summary.games],['Mega survival (completed games)',summary.survived+' / '+summary.transformedCompleted],['Mean direct damage after Mega Evolution',summary.averageDamage===null?'—':summary.averageDamage.toFixed(1)+'% max HP'],['Mean explicit ability activations',summary.averageActivations===null?'—':summary.averageActivations.toFixed(2)],['Mean turns',summary.averageTurns===null?'—':summary.averageTurns.toFixed(1)]];
 metrics.push(['Intended role',intendedRole($('test-mega').value,$('test-format').value)],...roleDisplay(summary.rolePerformance).map(([label,value])=>[label,typeof value==='number'?value.toFixed(2):value??'—']));
 for(const [key,value] of metrics){const row=element('div');row.className='report-row';row.append(element('span',key),element('strong',value));el.append(row)}
}
function initPlaytest(){
 const mega=$('test-mega'),foe=$('test-opponent');
 for(const p of catalog.filter(p=>p.mega)){const o=element('option',displaySpecies(p.label));o.value=p.id;mega.append(o)}
 sourceSelect(foe,false);
 const updateTestSizes=()=>{const sel=$('test-size'),isDoubles=$('test-format').value==='doubles',old=sel.value;sel.replaceChildren();for(const n of isDoubles?[6,4,2]:[6,3,1]){const o=element('option',String(n));o.value=String(n);sel.append(o)}if([...sel.options].some(o=>o.value===old))sel.value=old;sel.disabled=!!getTrainer(foe.value)};
 $('test-format').onchange=updateTestSizes;foe.onchange=updateTestSizes;updateTestSizes();
 $('run-test').onclick=async()=>{
  if(testController)return;
  const format=$('test-format').value,builds=format==='doubles'?doubleBuilds():catalog;
  const focus=builds.find(p=>p.id===mega.value);if(!focus)return;
  const opponent=getTrainer(foe.value),count=Number($('test-count').value),size=opponent?6:Number($('test-size').value),difficulty=$('test-difficulty').value;
  const controller=new AbortController();testController=controller;testReport=null;
  $('run-test').disabled=true;$('cancel-test').disabled=false;$('export-test').disabled=true;
  for(const k of ['test-format','test-mega','test-opponent','test-count','test-size','test-difficulty'])$(k).disabled=true;
  $('test-results').replaceChildren();$('test-progress').hidden=false;$('test-progress').value=0;$('test-status').textContent='Running 0 / '+count+' battles…';
  try{
   const report=await runPlaytest(dex,builds,{focus,opponent,count,size,difficulty,format,signal:controller.signal,onProgress:(summary,rows)=>{renderReport(summary);$('test-progress').value=100*summary.games/count;testReport={format,mega:focus.label,opponent:opponent?.name||'Random',difficulty,size,requested:count,summary,rows:[...rows]};$('test-status').textContent='Completed '+summary.games+' / '+count+' battles';}});
   testReport={format,mega:focus.label,opponent:opponent?.name||'Random',difficulty,size,requested:count,...report};
   renderReport(report.summary);$('test-status').textContent=controller.signal.aborted?'Stopped after '+report.summary.games+' battles.':'Playtest complete.';
  }catch(e){$('test-status').textContent='Playtest stopped: '+e.message}
  finally{testController=null;$('run-test').disabled=false;$('cancel-test').disabled=true;$('export-test').disabled=!testReport;
   for(const k of ['test-format','test-mega','test-opponent','test-count','test-size','test-difficulty'])$(k).disabled=false;updateTestSizes();
  }
 };
 $('cancel-test').onclick=()=>{testController?.abort();$('cancel-test').disabled=true;$('test-status').textContent='Stopping…'};
 $('export-test').onclick=()=>{if(!testReport)return;const url=URL.createObjectURL(new Blob([JSON.stringify(testReport,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='mega-playtest-'+testReport.format+'-'+id(testReport.mega)+'.json';a.click();URL.revokeObjectURL(url)};
}
const typeColors={Normal:'#aaa99a',Fire:'#f28a64',Water:'#76b6fa',Electric:'#f5d16b',Grass:'#8cce8e',Ice:'#92dce4',Fighting:'#ec907f',Poison:'#c89be5',Ground:'#dcb68a',Flying:'#a5b7f5',Psychic:'#f0a4c1',Bug:'#c4d377',Rock:'#d0bd90',Ghost:'#b9a3db',Dragon:'#ad9ef7',Dark:'#acabb8',Steel:'#acbfcd',Fairy:'#f2b7d3'};
function typeChip(type){const chip=element('span',type);chip.className='type-chip';chip.style.setProperty('--type-color',typeColors[type]||'#9ea9bd');return chip}
function typeRow(types){const row=element('div');row.className='type-row';for(const t of types||[])row.append(typeChip(t));return row}
function markMegaSprite(img,species,back=false,fallback=false,shiny=false,force=false){
 const marked=force||spriteNeedsMegaMark(species,back,{fallback,shiny});
 img.dataset.megaFallback=marked?'true':'false';
 if(marked)img.parentElement.title='Mega Evolution (base sprite)';
 else img.parentElement.removeAttribute('title');
}
function applySprite(img,species,back=false,shiny=false,gender=''){
 const s=dex.species.get(species),isMega=!!s?.isMega||/^mega/i.test(s?.forme||'');
 const base=isMega?(typeof s.battleOnly==='string'?s.battleOnly:Array.isArray(s.battleOnly)?s.battleOnly[0]:s.baseSpecies):null;
 const candidates=[];
 function add(url,marked=false){if(url&&!candidates.some(x=>x.url===url))candidates.push({url,marked})}
 const palettes=shiny?[true,false]:[false],views=back?[true,false]:[false];
 // Protected, already-approved artwork always wins for its matching palette/view.
 for(const palette of palettes)for(const view of views){
  const raw=resolveSpriteURL(species,view,{shiny:palette,dexSpecies:s});
  if(raw.startsWith('./sprites/')&&bundledSpriteData[raw])add(bundledSpriteData[raw],spriteNeedsMegaMark(species,view,{shiny:palette}));
 }
 // Prefer available female sprite variants, preserving protected custom artwork.
 const cosmetic=s;
 if(!isMega&&gender==='F'&&hasFemaleArtwork(cosmetic)){
  const root='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/';
  for(const view of views){
   const path=(view?'back/':'')+(shiny?'shiny/':'')+'female/'+cosmetic.num+'.png';
   if(cosmetic.num<=649)add(root+'versions/generation-v/black-white/'+path,isMega);
   add(root+path,isMega);
  }
 }
 // The separately audited 96x96 static PNG cache is the primary source for all other art.
 // Exact regional/form IDs and the custom Mega base mapping prevent wrong-form sprites.
 for(const palette of palettes)for(const view of views){
  const local=localPokeapiSprite(dex,species,view,palette);
  if(local)add(local.url,local.marked);
 }
 // If a cache entry is absent, retain legacy Showdown and independent mirror fallbacks.
 for(const palette of palettes)for(const view of views){
  add(spriteURL(species,view,{shiny:palette}),spriteNeedsMegaMark(species,view,{shiny:palette}));
  add(spriteURL(species,view,{shiny:palette,fallback:true}),spriteNeedsMegaMark(species,view,{shiny:palette,fallback:true}));
  for(const url of mirrorSpriteURLs(s,view,{shiny:palette}))add(url,false);
 }
 if(isMega&&base&&base!==species)for(const palette of palettes)for(const view of views){
  const local=localPokeapiSprite(dex,base,view,palette);if(local)add(local.url,true);
  add(spriteURL(base,view,{shiny:palette}),true);
  for(const url of mirrorSpriteURLs(dex.species.get(base),view,{shiny:palette}))add(url,true);
 }
 let next=0;
 img.dataset.spriteMissing='0';img.dataset.shiny=shiny?'true':'false';setSpriteDisplayScale(img);
 const advance=()=>{
  const candidate=candidates[next++];
  if(!candidate){img.onerror=null;img.dataset.spriteMissing='1';img.dataset.megaFallback='false';setSpriteDisplayScale(img);img.parentElement.title='Artwork unavailable: '+displaySpecies(species);img.src=missingSpriteArtwork(species);return;}
  img.dataset.megaFallback=candidate.marked?'true':'false';setSpriteDisplayScale(img,candidate.url);
  if(candidate.marked)img.parentElement.title='Mega Evolution (base sprite)';
  else img.parentElement.removeAttribute('title');
  img.src=candidate.url;
 };
 img.onerror=advance;advance();
}
function pokemonImage(species,klass='pokemon-thumb',shiny=false,gender=''){
 const frame=element('span');frame.className='sprite-frame '+klass+'-frame';
 const img=element('img');img.className=klass;img.alt=shiny?'Shiny '+displaySpecies(species):'';img.loading='lazy';if(['roster-sprite','build-card-sprite','build-front','draft-sprite','draft-pick-sprite'].includes(klass))img.decoding='async';frame.append(img);
 applySprite(img,species,false,shiny,gender);return frame;
}
function shinyToggle(species,onChange=()=>{}){
 const key=shinyKey(dex,species),unlocked=hasShiny(shinyCollection,key),enabled=shinyEnabled(shinyCollection,key);
 const b=button(unlocked?(enabled?'★ Shiny: On':'☆ Shiny: Off'):'Shiny locked',()=>{
  if(!toggleShiny(shinyCollection,key))return;
  persistShinies();renderTeamSlots();renderBuildCards();updatePreview();filterRoster();onChange();
  if(shinyStorageError)$('saveinfo').textContent='Shiny preference could not be saved: browser storage unavailable.';
 },!unlocked);
 b.className='shiny-toggle';b.setAttribute('aria-pressed',String(enabled));
 b.title=unlocked?'Toggle appearance for this Pokémon in future battles':'Chance to unlock on the first entry in each player battle';
 return b;
}
function draftProgress(target,count){const box=$(target);box.replaceChildren();for(let i=0;i<6;i++){const step=element('span',i<count?'✓':String(i+1));step.className=i<count?'draft-step done':i===count?'draft-step current':'draft-step';step.setAttribute('aria-label','Round '+(i+1)+(i<count?' complete':i===count?' current':''));box.append(step)}}
function describeSet(set,megaAbility){
 const wrap=element('div');wrap.className='build-description';
 const details=element('div');details.className='set-details';
 for(const [label,kind,name] of [['Item','items',set.item],['Ability','abilities',set.ability],['Mega ability','abilities',megaAbility]])if(name){const row=element('div');row.className='set-detail';row.append(element('span',label),refButton(kind,name));details.append(row)}
 wrap.append(details);
 const ev=Object.entries(set.evs||{}).filter(([,n])=>n>0).map(([k,n])=>n+' '+k.toUpperCase()).join(' / ');const meta=element('small',[set.nature?set.nature+' nature':'',ev||'Default EVs'].filter(Boolean).join(' · '));meta.className='set-meta';wrap.append(meta);
 const moves=element('div');moves.className='set-moves';for(const m of set.moves){const d=dex.moves.get(m),btn=refButton('moves',m);btn.style.setProperty('--type-color',typeColors[d.type]||'#9ea9bd');btn.classList.add('move-chip');moves.append(btn)}wrap.append(moves);return wrap;
}
function compactPokemon(p){const row=element('div');row.className='pokemon-heading';const title=element('div');title.append(refButton('species',p.label,displaySpecies(p.label)),typeRow(p.types));row.append(pokemonImage(p.label,'build-front',collectionShiny(p.set.species)),title);return row}
function renderDraftCard(p,onPick){
 const card=element('article');card.className='draft-card';const img=pokemonImage(p.label,'draft-sprite');
 const title=refButton('species',p.label,displaySpecies(p.label));title.classList.add('draft-name');
 const details=element('details');details.className='draft-details';details.append(element('summary',p.personal?'View personal moveset':'View moveset'),describeSet(p.set));
 const identity=element('div');identity.className='draft-identity';identity.append(title,typeRow(p.types),element('small',p.megaAbility||p.set.ability||''));
 card.append(img,identity,button('Choose',onPick),details);return card;
}
function draftPickChip(label){
 const b=refButton('species',label,displaySpecies(label));b.classList.add('draft-pick-chip');
 b.prepend(pokemonImage(label,'draft-pick-sprite'));return b;
}
function spectating(){return $('battle-mode').value==='spectate'}
function savedSource(key){return key?.startsWith('saved:')?getTeam(teamLibrary,key.slice(6)):null}
function sourceName(key,fallback){return savedSource(key)?.name||getTrainer(key)?.name||fallback}
function sourceSelect(el,first){
 const previous=el.value,isPractice=el.id==='side1-source'||el.id==='side2-source';el.replaceChildren();
 for(const [v,label] of first?[['current','Current team'],['random','Random team']]:[['random','Random opponent']]){const o=element('option',label);o.value=v;el.append(o)}
 if(el.id==='side1-source'){const group=element('optgroup');group.label='Saved '+teamFormatLabel($('battle-format').value)+' teams';for(const t of teamsFor(teamLibrary,$('battle-format').value)){const o=element('option',t.name);o.value='saved:'+t.id;group.append(o)}if(group.children.length)el.append(group);}
 if(!isPractice)for(const region of regions){const group=element('optgroup');group.label=region.name;for(const t of trainers.filter(t=>t.region===region.id)){const unlocked=true;const o=element('option',t.name+' — '+t.role.replace(region.name+' ','')+(unlocked?'':' (Locked)'));o.value=t.key;o.disabled=!unlocked;group.append(o)}el.append(group)}
 if([...el.options].some(o=>o.value===previous&&!o.disabled))el.value=previous;
}
function sourceInfo(key,ai,megaKey){
 const saved=savedSource(key);if(saved){let sets=[];try{sets=Teams.import(saved.text)||[]}catch{}return teamFormatLabel(saved.format)+' · '+sets.map(x=>x.species).join(', ');}
 const t=getTrainer(key);if(!t)return key==='random'?'Random lineup with one Mega or Primal slot.':'';
 const selected=ai?trainerAceMega(t,catalog):megaKey;
 const mega=trainerMegaOptions(t,catalog).find(x=>x.key===selected);
 return t.party.join(', ')+' · Ace: '+t.ace+' · '+(mega?'Mega: '+displaySpecies(mega.preset.label):ai?'Ace Mega unavailable — no Mega Stone':'No Mega selected');
}
let pendingChallenge=null,pendingFrontier=null,pendingRoyale=null;
let royaleProgress=loadRoyale(localStorageSafe(ROYALE_KEY)),royaleStorageError=false;
let pwtProgress=loadPwt(localStorageSafe(PWT_KEY),r=>matchesBattleResume(savedBattle,'pwt',r)),pwtStorageError=false;
let frontierProgress=loadFrontier(localStorageSafe(FRONTIER_KEY),r=>matchesBattleResume(savedBattle,'frontier',r)),frontierStorageError=false;
function setTrainerPortrait(img,trainer){
 const key=trainer&&(trainer.portraitKey||trainer.key),fallback=trainerSpriteData['arena-generic'];
 const mapped=key&&trainerSpriteData[key],asset=mapped||(key&&!key.startsWith('legendary-')?fallback:null);
 img.onerror=null;img.hidden=!asset;
 if(asset){img.alt=trainer.name+' trainer sprite';img.title=asset.sourceLabel||(asset.artist?'Sprite by '+asset.artist:'Trainer sprite from Pokémon Showdown');
  if(asset===fallback&&key!=='arena-generic')img.title='Trainer portrait · Pokémon Showdown (kyledove)';
  img.onerror=()=>{img.onerror=null;if(fallback){img.src=fallback.src;img.title='Substitute trainer class portrait · Pokémon Showdown (kyledove)';}};
  img.src=asset.src;
 }else{img.removeAttribute('src');img.alt='';img.removeAttribute('title');}
 return asset;
}
function clearTrainerPreview(){
 const frame=$('opponent-trainer-frame'),img=$('opponent-trainer-sprite');
 frame.hidden=true;delete frame.dataset.trainer;img.hidden=true;img.removeAttribute('src');img.alt='';
}
function trainerIntroduction(trainer){
 if(!trainer)return '';
 const region=regions.find(r=>r.id===trainer.region)?.name;
 const title=trainer.role.replace(/^Indigo /,'').replace(region?new RegExp('^'+region+' '):/^$/,'');
 const joint=trainer.key==='hoenn-tate-liza';
 return (joint?'Gym Leaders':title)+' '+trainer.name+(joint?' want to battle':' wants to battle');
}
function showLeadTrainer(trainer){
 const frame=$('opponent-trainer-frame'),asset=setTrainerPortrait($('opponent-trainer-sprite'),trainer);
 frame.hidden=!asset;frame.dataset.trainer=trainer.key;
 const health=$('p2health');health.replaceChildren(element('strong',trainer.name),element('div',trainer.role));
}
function pendingTrainer(){
 const run=challengeProgress.run;
 return pendingChallenge&&run?.status==='ready'&&run.id===pendingChallenge.id&&run.stage===pendingChallenge.stage?getTrainer(nextTrainer(run)):null;
}
function showOpponentPreview(){
 if(session)return;
 if(pendingRoyale){clearTrainerPreview();for(const key of Object.keys(active))$(key+'sprite').hidden=true;$('p1health').textContent=pendingRoyale.legendary?'Your boss challenge team':pendingRoyale.pwt?'Your PWT team':'Your Royale team';showLeadTrainer(pendingRoyale.trainer);return;}
 if(pendingFrontier){
  clearTrainerPreview();for(const key of Object.keys(active))$(key+'sprite').hidden=true;$('p1health').textContent='Your Frontier team';
  const brain=frontierBrain(frontierProgress.run),health=$('p2health');
  if(brain){const frame=$('opponent-trainer-frame'),asset=setTrainerPortrait($('opponent-trainer-sprite'),brain);frame.hidden=!asset;frame.dataset.trainer=brain.key;health.replaceChildren(element('strong',brain.name),element('div',brain.role+' · '+(brain.rank==='silver'?'Silver':'Gold')+' Symbol battle'),element('small','Ace: '+(trainerAceMega(brain,frontierBuilds(frontierProgress.run.format))!=='none'?'Mega ':'')+brain.ace));}
  else showLeadTrainer({key:'arena-generic',name:frontierOpponentName(frontierProgress.run),role:'Frontier challenger'});
  return;
 }
 const trainer=pendingTrainer();
 const frame=$('opponent-trainer-frame'),img=$('opponent-trainer-sprite');
 if(!trainer){if(frame.dataset.trainer){clearTrainerPreview();delete frame.dataset.trainer;$('p2health').textContent='Opponent';}return;}
 const asset=setTrainerPortrait(img,trainer);frame.hidden=!asset;frame.dataset.trainer=trainer.key;
 for(const side of ['p1','p2','p1b','p2b'])$(side+'sprite').hidden=true;
 $('battle-arena').classList.remove('is-doubles');for(const el of document.querySelectorAll('.double-slot'))el.hidden=true;
 $('p1health').textContent='Your Pokémon';
 const health=$('p2health');health.replaceChildren(element('strong',trainer.name),element('div',trainer.role));
}
function updateBattleSetup(){
 const watch=spectating(),key=$('side1-source').value,t=getTrainer(key),sel=$('player-mega'),prev=sel.value;
 $('practice-trainer-count').textContent='Practice with your team. Win challenges to earn collection rewards.';
 $('side1-label').childNodes[0].textContent=watch?'Side 1 team':'Your team';
 $('difficulty1-label').hidden=!watch;$('player-mega-label').hidden=watch||!t;$('load-trainer').hidden=watch||!t;
 sel.replaceChildren();const none=element('option','No Mega Stone');none.value='none';sel.append(none);
 if(t&&!watch){for(const x of trainerMegaOptions(t,catalog).filter(x=>ownedBuild(pokemonCollection,x.preset))){const o=element('option',displaySpecies(x.preset.label)+' (slot '+(x.index+1)+')');o.value=x.key;sel.append(o)}if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;}
 $('side1-info').textContent=sourceInfo(key,watch,sel.value);$('side2-info').textContent=sourceInfo($('side2-source').value,true);showOpponentPreview();
}
function refreshBattleSources(){if(session)return;sourceSelect($('side1-source'),true);sourceSelect($('side2-source'),false);updateBattleSetup();}
function initBattleSetup(){
 sourceSelect($('side1-source'),true);sourceSelect($('side2-source'),false);
 for(const k of ['battle-mode','side1-source','side2-source','player-mega'])$(k).onchange=updateBattleSetup;
 $('battle-format').onchange=refreshBattleSources;
 $('load-trainer').onclick=()=>{try{const t=getTrainer($('side1-source').value);if(!t||!confirmDiscard())return;if(!practiceTrainerUnlocked(challengeProgress,t.key))throw Error('Defeat '+t.name+' in a regional Nuzlocke first.');const format=$('battle-format').value;const builds=format==='doubles'?doubleBuilds():catalog;const next=makeTrainerTeam(Dex,dex,builds,t,{ai:false,mega:$('player-mega').value});requireOwned(next,format);beginEditor(format,null,t.name);currentTeam=next;syncTeam();$('side1-source').value='current';updateBattleSetup();document.querySelector('[data-tab="teams"]').click();$('saveinfo').textContent=t.name+"'s team loaded. Edit or save it here."}catch(e){setStatus(e.message)}};
 updateBattleSetup();
}
function lockSetup(locked){for(const k of ['battle-format','difficulty','difficulty1','battle-mode','side1-source','side2-source','player-mega','load-trainer'])$(k).disabled=locked;syncShell()}
function battleTeam(key,side,watch,size=6,builds=catalog){
 const saved=savedSource(key);if(saved){if(saved.format!==$('battle-format').value)throw Error('Saved team format does not match this battle.');return Teams.import(saved.text)||[];}
 const t=getTrainer(key);
 if(t)return makeTrainerTeam(Dex,dex,builds,t,{ai:side==='p2'||watch,mega:$('player-mega').value});
 if(key==='current')return Teams.import($('team1').value)||[];
 const player=side==='p1'&&!watch,team=randomTeam(player?ownedCatalog(pokemonCollection,builds):builds,size,Math.random,null,{rarityWeighted:true});return player?applyPlayerDefaults(Dex,dex,builds,personalPresets,$('battle-format').value,team):team;
}
const BUILDS_PER_PAGE=12;
let pickerPage=0,pickerResults=[];
function chosen(){return pickerCatalog().byId.get($('build-choice').value)}
function showSection(node,block='start'){
 node.focus({preventScroll:true});
 node.scrollIntoView({block,behavior:'instant'});
}
function jumpToTeamSection(id){
 const heading=$(id);
 heading.tabIndex=-1;
 showSection(heading);
}
function changeBuildPage(delta){
 const next=pickerPage+delta,first=pickerResults[next*BUILDS_PER_PAGE];
 if(!first)return;
 pickerPage=next;
 $('build-choice').value=first.id;
 renderBuildCards();
 updatePreview();
 showSection($('build-cards').firstElementChild);
}
function syncBuildCards(){
 const selected=$('build-choice').value;
 for(const card of $('build-cards').children)if(card.dataset.build)card.setAttribute('aria-pressed',String(card.dataset.build===selected));
}
function renderBuildCards(){
 const grid=$('build-cards'),pages=Math.max(1,Math.ceil(pickerResults.length/BUILDS_PER_PAGE));
 pickerPage=Math.max(0,Math.min(pickerPage,pages-1));grid.replaceChildren();
 for(const p of pickerResults.slice(pickerPage*BUILDS_PER_PAGE,(pickerPage+1)*BUILDS_PER_PAGE)){
  const card=button(displaySpecies(p.label),()=>{$('build-choice').value=p.id;updatePreview();showSection($('build-preview'))});
  card.dataset.build=p.id;card.className='build-card';const types=element('span');types.className='type-row';for(const t of p.types||[])types.append(typeChip(t));card.replaceChildren(pokemonImage(p.label,'build-card-sprite',collectionShiny(p.set.species)),element('strong',displaySpecies(p.label)),types);
  card.setAttribute('aria-label',displaySpecies(p.label));grid.append(card);
 }
 if(!pickerResults.length)grid.append(element('p','No owned builds match your search.'));
 $('build-prev').disabled=pickerPage===0;$('build-next').disabled=pickerPage>=pages-1;$('build-page').textContent='Page '+(pickerPage+1)+' / '+pages;
 $('build-prev').hidden=$('build-next').hidden=$('build-page').hidden=pages===1;
}
function updatePreview(){
 const p=chosen(),box=$('build-preview'),full=currentTeam.length>=6;
 box.replaceChildren();
 syncBuildCards();
 $('build-return').hidden=!p;
 $('build-add').hidden=full||!p;
 $('build-add').disabled=!p||full;
 $('build-manage').hidden=!full||!p;
 $('build-feedback').textContent=!p?'':full?'Team full (6/6). Remove a Pokémon to make space.':currentTeam.length+' of 6 team slots filled.';
 $('random-with-mega').disabled=!p?.mega;if(!p){box.hidden=true;return;}box.hidden=false;box.append(compactPokemon(p),describeSet(p.set,p.megaAbility));if(p.personal)box.append(element('small','Personal default · '+teamFormatLabel($('build-format').value)));if(p.mega){const crests=element('div');crests.dataset.megaCrests=p.id;crests.append(crestList(p.id));box.append(crests)}}
function updatePicker(){
 const raw=$('build-search').value.trim(),query=id(raw),filter=$('build-filter').value;
 const sel=$('build-choice'),prev=sel.value,options=document.createDocumentFragment();
 $('build-reset').hidden=!raw&&filter==='all';
 pickerResults=[];
 for(const {build,label,name,base} of pickerCatalog().rows){
  if(filter==='mega'&&!build.mega||filter==='normal'&&build.mega)continue;
  if(raw&&(!query||!name.includes(query)&&!base.includes(query)))continue;
  pickerResults.push(build);
  options.append(new Option(label,build.id));
 }
 sel.replaceChildren(options);
 const previous=pickerResults.findIndex(p=>p.id===prev);
 sel.selectedIndex=previous>=0?previous:pickerResults.length?0:-1;
 pickerPage=Math.max(0,Math.floor(sel.selectedIndex/BUILDS_PER_PAGE));
 $('build-count').textContent=pickerResults.length+' available build'+(pickerResults.length===1?'':'s');
 renderBuildCards();
 updatePreview();
}
let visualTeamText='';
function visualReady(){if($('team1').value.trim()!==visualTeamText.trim()){$('team-text-panel').open=true;$('saveinfo').textContent='Apply or discard the pending Showdown text before editing team slots.';return false;}return true;}
function editSlot(i){if(!visualReady())return;const format=editorFormat;openSetEditor({Dex,dex,catalog:ownedCatalog(pokemonCollection,originalBuilds(format)),set:currentTeam[i],index:i,...defaultEditorOptions(format),onApply:(set,makeDefault)=>{requireOwned([set],format);const next=replaceTeamSlot(Dex,dex,currentTeam,i,set);if(makeDefault)storeDefault(format,set);currentTeam=next;syncTeam();$('saveinfo').textContent=makeDefault?'Pokémon updated and personal '+teamFormatLabel(format)+' default saved. Save the team separately to keep this team.':'Pokémon updated. Save the team to keep your changes.';}});}
function teamGenderControl(set,change){
 const base=dex.species.get(set.species),options=genderOptions(base),value=setGender(base,set);
 const label=element('label');label.className='team-gender-control';label.append(element('span','Gender'));
 if(options.length===1){label.append(element('strong',options[0].label));return label;}
 const select=element('select');select.setAttribute('aria-label','Gender of '+displaySpecies(set.species));
 for(const option of options){const o=element('option',option.label);o.value=option.value;select.append(o);}
 select.value=value;select.onchange=()=>{const next=cloneSet(set);if(select.value)next.gender=select.value;else delete next.gender;try{change(next);}catch(e){select.value=value;$('saveinfo').textContent=e.message;}};label.append(select);return label;
}
function renderTeamSlots(){const box=$('team-slots');box.replaceChildren();$('team-count').textContent='Your team ('+currentTeam.length+'/6)';const capacity=$('team-capacity');capacity.replaceChildren(...Array.from({length:6},(_,i)=>{const mark=element('span');mark.className=i<currentTeam.length?'filled':'';mark.setAttribute('aria-hidden','true');return mark;}));capacity.setAttribute('aria-label',currentTeam.length+' of 6 team slots filled');for(let i=0;i<6;i++){const set=currentTeam[i],row=element('article');row.className='team-slot';if(!set){row.classList.add('empty-slot');row.append(button('+ Add Pokémon · Slot '+(i+1),()=>showSection($('build-search'),'center')));box.append(row);continue}const mega=megaFormForSet(dex,originalBuilds(editorFormat),set);const h=element('div');h.className='slot-header';const label=mega?.name||set.species;const heading=element('div');heading.className='slot-identity';const identity=element('div');identity.className='slot-title';identity.append(element('strong',displaySpecies(label)),typeRow(dex.species.get(label).types));heading.append(pokemonImage(label,'pokemon-thumb',collectionShiny(set.species),setGender(dex.species.get(set.species),set)),identity);const ownership=requiredBuild(dex,originalBuilds(editorFormat),set);if(!ownership||!ownedBuild(pokemonCollection,ownership))identity.append(element('small','Locked'));const actions=element('div');actions.className='slot-actions';actions.append(button('Edit',()=>editSlot(i)),button('Remove',()=>{if(!visualReady())return;currentTeam.splice(i,1);syncTeam()}));h.append(heading,actions);const details=element('details');details.className='team-set-details';details.append(element('summary','Moveset & held item'),describeSet(set,mega?.abilities[0]));const shiny=shinyToggle(set.species);if(shiny.disabled)shiny.classList.add('slot-shiny-locked');row.append(h,teamGenderControl(set,next=>{if(!visualReady())throw Error('Apply or discard the pending team text first.');currentTeam=replaceTeamSlot(Dex,dex,currentTeam,i,next);syncTeam();$('saveinfo').textContent='Gender updated. Save the team to keep your changes.';}),shiny,details);box.append(row)}
}
function syncTeam(){renderTeamSlots();
 $('team1').value=currentTeam.length?Teams.export(currentTeam):'';visualTeamText=$('team1').value;updatePreview();updateEditorStatus();
}
function restoreTeam(){const picks=['jolteonmega','blastoise','nidoking','arcanine','clefable','dugtrio'];currentTeam=picks.map(x=>originalBuilds(editorFormat).find(p=>p.id===x)?.set).filter(Boolean).map(s=>({...s,moves:[...s.moves]}));syncTeam()}
let draftPicks=[],draftChoices=[],draftFormat='singles',draftLeague=null;
function draftBuilds(){return leagueCatalog(dex,playerBuilds(draftFormat),draftLeague)}
function renderDraft(){
 draftProgress('draft-progress',draftPicks.length);
 const picks=$('draft-picked'),choices=$('draft-options'),final=$('draft-final'),select=$('draft-mega');picks.replaceChildren();choices.replaceChildren();
 for(const p of draftPicks)picks.append(draftPickChip(p.label))
 final.hidden=draftPicks.length!==6;
 if(draftPicks.length===6){
  select.replaceChildren();for(const x of draftMegas(draftBuilds(),draftPicks)){const o=element('option',displaySpecies(x.preset.label));o.value=x.key;select.append(o)}
  $('draft-status').textContent='Six Pokémon selected. Choose their Mega form.';return;
 }
 $('draft-status').textContent='Round '+(draftPicks.length+1)+' of 6 — select one Pokémon.';
 for(const p of draftChoices){choices.append(renderDraftCard(p,()=>{draftPicks.push(p);draftChoices=draftOptions(dex,draftBuilds(),draftPicks,Math.random,{restricted:!!draftLeague});renderDraft()}))}

}
function readLeague(prefix){const kind=$(prefix+'-league').value;return kind==='standard'?null:{kind,value:kind==='generation'?Number($(prefix+'-league-value').value):$(prefix+'-league-value').value};}
function setupLeague(prefix,callback=()=>{}){const kind=$(prefix+'-league'),value=$(prefix+'-league-value');function update(){const old=value.value,values=kind.value==='monotype'?leagueTypes:kind.value==='generation'?leagueGenerations:[];value.replaceChildren();for(const v of values){const o=element('option',kind.value==='generation'?'Generation '+v:v);o.value=v;value.append(o);}if(values.some(v=>String(v)===old))value.value=old;value.parentElement.hidden=!values.length;}kind.onchange=()=>{update();callback();};value.onchange=callback;update();return update;}
function initDraft(){
 setupLeague('draft');
 draftProgress('draft-progress',0);
 $('start-draft').onclick=()=>{try{const format=$('build-format').value,league=readLeague('draft');const pool=playerBuilds(format);if(league&&!leagueAvailability(dex,pool,league).available)throw Error('Not enough unlocked eligible Pokémon or compatible Megas for a six-Pokémon draft.');draftFormat=format;draftLeague=league;draftPicks=[];draftChoices=draftOptions(dex,draftBuilds(),[],Math.random,{restricted:!!draftLeague});renderDraft()}catch(e){$('draft-status').textContent=e.message}};
 $('finish-draft').onclick=()=>{try{if(!confirmDiscard())return;const builds=draftBuilds(),picks=draftPicks.map(p=>builds.find(x=>x.id===p.id));const next=finishDraft(builds,picks,$('draft-mega').value);requireValidTeam(Dex,dex,next);requireOwned(next,draftFormat);beginEditor(draftFormat,null,draftLeague?leagueLabel(draftLeague)+' draft':'Drafted team');currentTeam=next;syncTeam();$('draft-status').textContent='Drafted team loaded into your team slots.';$('draft-final').hidden=true}catch(e){$('draft-status').textContent=e.message}};
}
let teamLibrary=loadLibrary(localStorageSafe('mega.teams.v1'),localStorageSafe('mega.team1')||''),editorId=null,editorFormat='singles',editorBaseline={name:'',text:''};
function persistLibrary(){
 try{arenaStorage.setItem('mega.teams.v1',JSON.stringify(teamLibrary));return true}catch(e){$('saveinfo').textContent='Browser storage is unavailable. Export your team collection to keep a backup.';return false;}
}
function updateEditorStatus(){
 const dirty=$('team-name').value!==editorBaseline.name||$('team1').value.trim()!==editorBaseline.text.trim();
 $('team-editor-status').textContent=dirty?'Unsaved changes':editorId?'Saved team':'Unsaved team';$('team-editor-status').dataset.state=dirty?'dirty':editorId?'saved':'new';
 $('duplicate-team').hidden=$('duplicate-team').disabled=!editorId;$('delete-team').hidden=$('delete-team').disabled=!editorId;$('save-as-team').hidden=!editorId;
 return dirty;
}
function confirmDiscard(){return !updateEditorStatus()||confirm('Discard unsaved changes to this team?');}
function renderTeamCollection(){
 const select=$('saved-team');select.replaceChildren();const blank=element('option','New unsaved team');blank.value='';select.append(blank);
 for(const t of teamsFor(teamLibrary,editorFormat)){let count=0;try{count=(Teams.import(t.text)||[]).length}catch{}const o=element('option',t.name+' ('+count+'/6)');o.value=t.id;select.append(o);}
 select.value=editorId||'';const count=teamsFor(teamLibrary,editorFormat).length;$('team-collection-count').textContent=count+' saved '+teamFormatLabel(editorFormat)+' team'+(count===1?'':'s');
 updateEditorStatus();
}
function beginEditor(format,teamId=null,name='Untitled team'){
 editorFormat=format;editorId=teamId;teamLibrary=selectTeam(teamLibrary,format,teamId);$('build-format').value=format;
 const saved=getTeam(teamLibrary,teamId);$('team-name').value=saved?.name||name;
 currentTeam=[];if(saved)try{currentTeam=Teams.import(saved.text)||[]}catch{}
 syncTeam();
 // Keep the original text of a migrated/imported team intact even if it
 // currently fails validation; it remains available for editing or export.
 if(saved)$('team1').value=saved.text;visualTeamText=$('team1').value;
 editorBaseline={name:$('team-name').value,text:$('team1').value};
 renderTeamCollection();persistLibrary();updatePicker();
}
function validateEditor(){
 return requireOwned(parseTeamText(Dex,dex,$('team1').value,editorFormat),editorFormat);
}
function saveEditor(asNew=false){
 try{
  const sets=validateEditor(),name=$('team-name').value;
  teamLibrary=saveNamedTeam(teamLibrary,{id:asNew?null:editorId,name,format:editorFormat,text:Teams.export(sets)});
  editorId=teamLibrary.selected[editorFormat];const saved=getTeam(teamLibrary,editorId);
  currentTeam=sets;$('team-name').value=saved.name;syncTeam();editorBaseline={name:saved.name,text:$('team1').value};
  renderTeamCollection();const ok=persistLibrary();refreshBattleSources();
  if(ok)$('saveinfo').textContent=saved.name+' saved in this browser.';
 }catch(e){$('saveinfo').textContent=e.message}
}
function downloadText(name,text,type='text/plain'){
 const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
}
let battleFeatProgress=loadFeats(localStorageSafe(FEAT_KEY));
function recordBattleFeats(line){try{const keys=session?.feats?.event(line,active,effects.state.weather?.key||'')||[];if(!keys.length)return;const next=earnFeats(battleFeatProgress,keys);if(next===battleFeatProgress)return;battleFeatProgress=next;try{arenaStorage.setItem(FEAT_KEY,JSON.stringify(next));}catch{$('achievement-storage-warning').hidden=false;}refreshAchievements();}catch(e){console.error('Battle feats:',e);}}
let replayLibrary=loadReplays(localStorageSafe(REPLAY_KEY));
let replayStorageError=false;
function persistReplays(){try{arenaStorage.setItem(REPLAY_KEY,JSON.stringify(replayLibrary));replayStorageError=false;}catch{replayStorageError=true;}}
function replaySlots(){return Object.fromEntries(Object.entries(active).map(([key,p])=>[key,p?[p.species,Math.max(0,Math.min(100,Math.round(100*p.hp/p.max))),p.status||'',battleShiny(p.species,key.startsWith('p1')?'p1':'p2',p.ident)]:null]));}
function recordReplayFrame(message){session?.replay?.capture(effects.state.turn,message,replaySlots());}
function storeFinishedReplay(outcome,message){try{const replay=session?.replay?.finish(outcome,message,effects.state.turn,replaySlots());if(replay){replayLibrary=addReplay(replayLibrary,replay);persistReplays();renderReplayLibrary();}}catch(e){console.error('Replay save:',e);}}
function currentSaveData(){
 return {teams:teamLibrary,presets:personalPresets,shinies:shinyCollection,nuzlocke:challengeProgress,stats:competitiveStats(battleStats),replays:replayLibrary,feats:battleFeatProgress,collection:pokemonCollection,frontier:frontierProgress,royale:royaleProgress,pwt:pwtProgress,preferences:Object.fromEntries(['difficulty','difficulty1','battle-speed'].map(k=>[k,$(k).value]))};
}
function backupBusy(){return !!session||!!testController||!!multiLive;}
function initCloudSaves(){
 for(const b of document.querySelectorAll('[data-cloud-link]'))b.onclick=()=>{
  if(multiLive)return;
  openTab('teams');$('cloud-save').open=true;
  showSection($('cloud-save').querySelector('summary'));
 };
 initCloudPanel({
  era:SAVE_ERA,
  snapshot:()=>makeBackup(currentSaveData()),
  validate:parseBackup,
  canSync:()=>!backupBusy()&&!readBattleResume(localStorageSafe(BATTLE_RESUME_KEY))&&!updateEditorStatus(),
  apply:doc=>restoreBackup(arenaStorage,doc),
  compare:showSaveComparison,
  exportRemote:doc=>downloadText(backupFilename(),JSON.stringify(doc,null,2),'application/json')
 });
}

function backupFilename(){return 'mega-arena-save-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';}
function exportFullBackup(){
 if(backupBusy())throw Error('Finish the current battle or playtest before backing up.');
 if(updateEditorStatus()&&!confirm('Your current team has unsaved edits. Export the saved teams only?'))return false;
 const doc=makeBackup(currentSaveData());downloadText(backupFilename(),JSON.stringify(doc,null,2),'application/json');return true;
}
function showSaveComparison(summary,data){
 const table=element('table'),header=element('tr'),warnings=[];
 table.className='save-comparison';
 table.setAttribute('aria-label','Save comparison');
 for(const title of ['Progress','Here','Backup'])header.append(element('th',title));
 table.append(header);
 for(const {label,here,backup,missing,reduced} of compareTransfer(currentSaveData(),data)){
  const row=element('tr');
  row.append(element('th',label),element('td',String(here)),element('td',String(backup)));
  table.append(row);
  if(missing)warnings.push(label+' missing from backup: '+missing);
  if(reduced)warnings.push('Crests with a lower tier or fewer clears: '+reduced);
 }
 summary.append(table);
 if(!warnings.length)return '';
 const warning='You would lose progress. '+warnings.join('. ')+'.';
 const note=element('p',warning);note.className='save-loss';summary.append(note);
 return warning+' ';
}
function initBackup(){
 for(const button of document.querySelectorAll('[data-open-backup]'))button.onclick=()=>{
  if(multiLive)return;
  if($('install-dialog').open)$('install-dialog').close();
  openTab('teams');
  $('full-backup').open=true;
  showSection($('full-backup').querySelector('summary'));
 };
 const status=$('full-backup-status'),input=$('full-backup-file'),review=$('full-backup-review'),summary=$('full-backup-summary');let pending=null,warning='';
 function closeReview(){pending=null;warning='';review.hidden=true;summary.replaceChildren();input.value='';}
 $('full-backup-export').onclick=()=>{try{if(exportFullBackup())status.textContent='Full save backup exported.';}catch(e){status.textContent=e.message;}};
 input.onchange=async()=>{
  const file=input.files?.[0];closeReview();if(!file)return;
  try{
   if(backupBusy())throw Error('Finish the current battle or playtest before restoring.');
   if(file.size>MAX_BACKUP_BYTES)throw Error('Backup file is too large.');
   const doc=parseBackup(await file.text());
   pending=doc;const counts=backupSummary(doc);
   summary.append(element('p','Backup created: '+new Date(doc.createdAt).toLocaleString()));
   warning=showSaveComparison(summary,doc.data);
   for(const [label,value] of [['Saved teams',counts.teams],['Personal defaults',counts.presets],['Hall of Fame entries',counts.hall],['Recorded Nuzlocke battles',counts.battles],['Recent replays',counts.replays],['Battle feats',counts.feats],['Frontier symbols',counts.frontierSymbols],['Royale rank clears',counts.royaleClears],['PWT championships',counts.pwtWins],['Regional run',counts.run]]){
    const row=element('div');row.className='report-row';row.append(element('span',label),element('strong',String(value)));summary.append(row);
   }
   review.hidden=false;status.textContent='Backup validated. Review the contents before restoring.';
  }catch(e){closeReview();status.textContent=e.message;}
 };
 $('full-backup-cancel').onclick=()=>{closeReview();status.textContent='Restore cancelled. No save data changed.';};
 $('full-backup-restore').onclick=()=>{
  if(!pending)return;
  try{
   if(backupBusy())throw Error('Finish the current battle or playtest before restoring.');
   const unsaved=updateEditorStatus()?' Unsaved team edits will also be lost.':'';
   if(readBattleResume(arenaStorage.getItem(BATTLE_RESUME_KEY)))throw Error('Finish your suspended battle before replacing this save.');
   if(!confirm(warning+'Replace ALL current Mega Arena save data with this backup? This is not a merge.'+unsaved))return;
   restoreBackup(arenaStorage,pending);
   closeReview();status.textContent='Backup restored. Reloading saved data…';location.reload();
  }catch(e){status.textContent=e.message;}
 };
}
function initBuilder(){
 for(const button of document.querySelectorAll('[data-team-jump]'))button.onclick=()=>jumpToTeamSection(button.dataset.teamJump);
 catalog=buildCatalog(Dex,dex);
 const format=teamLibrary.format,initial=getTeam(teamLibrary,teamLibrary.selected[format]);
 beginEditor(format,initial?.format===format?initial.id:null);
 if(!initial&&teamLibrary.teams.length===0){restoreTeam();editorBaseline={name:$('team-name').value,text:$('team1').value};updateEditorStatus();}
 if(initial){const problems=validateTeam(Dex,dex,currentTeam);if(problems.length)$('saveinfo').textContent='Saved team needs updating: '+problems.join(' ');}
 $('saved-team').onchange=()=>{const wanted=$('saved-team').value;if(!confirmDiscard()){$('saved-team').value=editorId||'';return;}beginEditor(editorFormat,wanted||null);};
 $('new-team').onclick=()=>{if(confirmDiscard())beginEditor(editorFormat);};
 $('team-name').oninput=updateEditorStatus;$('team1').oninput=updateEditorStatus;
 $('build-format').onchange=()=>{const wanted=$('build-format').value;if(!confirmDiscard()){$('build-format').value=editorFormat;return;}const saved=getTeam(teamLibrary,teamLibrary.selected[wanted]);beginEditor(wanted,saved?.format===wanted?saved.id:null);};
 $('build-search').oninput=updatePicker;$('build-filter').onchange=updatePicker;$('build-choice').onchange=updatePreview;
 $('build-prev').onclick=()=>changeBuildPage(-1);
 $('build-next').onclick=()=>changeBuildPage(1);
 $('build-reset').onclick=()=>{
  $('build-search').value='';$('build-filter').value='all';updatePicker();$('build-search').focus();
 };
 $('build-return').onclick=()=>showSection($('build-cards').querySelector('[aria-pressed=true]')||$('build-search'),'center');
 $('build-manage').onclick=()=>jumpToTeamSection('team-count');
 $('build-add').onclick=()=>{
  const p=chosen();
  if(!p||currentTeam.length>=6)return;
  if(!visualReady()){$('build-feedback').textContent=$('saveinfo').textContent;return;}
  const next=[...currentTeam,cloneSet(p.set)],problems=validateTeam(Dex,dex,next);
  if(problems.length){$('build-feedback').textContent=$('saveinfo').textContent=problems.join(' ');return;}
  currentTeam=next;
  syncTeam();
  $('build-feedback').textContent=displaySpecies(p.label)+' added. '+$('build-feedback').textContent;
  if(currentTeam.length===6)$('build-manage').focus({preventScroll:true});
 };
 $('random-with-mega').onclick=()=>{
  const p=chosen();if(!p?.mega)return;
  try{
   if(!confirmDiscard())return;
   const room=editorFormat==='doubles'&&p.id==='marowakmega'&&marowakRoomTeam(p.set).every(set=>{try{requireOwned([set]);return true}catch{return false}});
   beginEditor(editorFormat,null,displaySpecies(p.label)+(room?' Trick Room':' team'));
   const originals=originalBuilds(editorFormat);const generated=room?marowakRoomTeam(p.set):complementaryTeam(dex,playerBuilds(editorFormat),p.id,6,Math.random,editorFormat);const next=applyPlayerDefaults(Dex,dex,originals,personalPresets,editorFormat,generated);requireValidTeam(Dex,dex,next);requireOwned(next);currentTeam=next;
   syncTeam();
   $('saveinfo').textContent=room?'Marowak Trick Room team loaded. Save it under a name.':'Complementary team generated. Save it under a name.';
  }catch(e){$('saveinfo').textContent=e.message}
 };
 $('clear-team').onclick=()=>{if(!visualReady())return;if(currentTeam.length&&!confirm('Clear the current editor? Saved copies are unchanged until you save.'))return;currentTeam=[];syncTeam();};
 $('save').onclick=()=>saveEditor(false);$('save-as-team').onclick=()=>saveEditor(true);
 $('duplicate-team').onclick=()=>{if(!editorId||!confirmDiscard())return;try{teamLibrary=duplicateTeam(teamLibrary,editorId);beginEditor(editorFormat,teamLibrary.selected[editorFormat]);refreshBattleSources();}catch(e){$('saveinfo').textContent=e.message}};
 $('delete-team').onclick=()=>{if(!editorId||!confirm('Delete this saved team? This also discards its unsaved edits.'))return;teamLibrary=deleteTeam(teamLibrary,editorId);beginEditor(editorFormat);refreshBattleSources();};
 $('reset').onclick=()=>{if(!confirmDiscard())return;beginEditor(editorFormat,null,'Starter team');restoreTeam();$('saveinfo').textContent='Starter team selected.';};
 $('apply-text').onclick=()=>{try{const next=validateEditor();currentTeam=next;syncTeam();$('validation-result').textContent='Team passed Arena validation.';$('saveinfo').textContent='Imported team applied. Save it under a name.'}catch(e){$('validation-result').textContent=e.message;$('saveinfo').textContent='Import not applied; current team is unchanged.'}};
 $('discard-text').onclick=()=>{if($('team1').value.trim()!==visualTeamText.trim()&&!confirm('Discard pending text edits?'))return;$('team1').value=visualTeamText;$('validation-result').textContent='';updateEditorStatus();};
 $('copy-team-text').onclick=async()=>{const raw=$('team1').value;if(!raw.trim())return;try{await navigator.clipboard.writeText(raw);$('validation-result').textContent='Team text copied.';}catch{$('team1').focus();$('team1').select();$('validation-result').textContent='Select and copy the highlighted team text.';}};
 $('import-team-file').onchange=async()=>{const input=$('import-team-file'),file=input.files?.[0];if(!file)return;try{if(!visualReady()&&!confirm('Replace pending text edits with this file?'))return;$('team1').value=await file.text();updateEditorStatus();$('apply-text').click();}catch(e){$('validation-result').textContent=e.message;}finally{input.value='';}};
 $('export-team').onclick=()=>{const raw=$('team1').value;if(raw.trim())downloadText(($('team-name').value.trim().replace(/[^a-z0-9_-]+/gi,'-')||'team')+'.txt',raw);};
 $('export-library').onclick=()=>downloadText('mega-arena-teams.json',exportLibrary(teamLibrary),'application/json');
 $('import-library').onchange=async()=>{const input=$('import-library'),file=input.files?.[0];if(!file)return;try{teamLibrary=importLibrary(teamLibrary,await file.text());renderTeamCollection();const ok=persistLibrary();refreshBattleSources();if(ok)$('saveinfo').textContent='Team collection merged. Existing teams preserved.';}catch(e){$('saveinfo').textContent=e.message}finally{input.value='';}};
 updatePicker();
}
// App-shell routing is presentation only. The existing page IDs, mode callbacks,
 // battle journals and simulator commands remain the source of truth.
 const shellLabels={play:'Play',collection:'Collection',progress:'Progress'};
 const shellTabs=[...document.querySelectorAll('[data-tab]')];
 const shellGroups=document.querySelectorAll('[data-nav-group]');
 const shellPanels=document.querySelectorAll('[data-nav-panel]');
 let shellGroup='play';
 function setShellGroup(group){
  shellGroup=group;
  for(const b of shellGroups)b.setAttribute('aria-pressed',String(b.dataset.navGroup===group));
  $('hub-title').textContent=shellLabels[group];$('hub-back-label').textContent=shellLabels[group];
 }
 function syncShell(){
  const hub=document.body.dataset.shellView==='hub';
  const activeKey=multiLive?fourMode:session?'battle':null;
  const focus=Boolean(activeKey&&!hub&&!$(activeKey).hidden);
  document.body.classList.toggle('battle-focus',focus);
  $('battle').dataset.battleView=session?'active':(pendingChallenge||pendingFrontier||pendingRoyale)?'opponent':'setup';
  document.body.classList.toggle('singles-focus',Boolean(focus&&activeKey==='battle'&&session&&!session.doubles));
  document.body.classList.toggle('doubles-focus',Boolean(focus&&activeKey==='battle'&&session?.doubles));
  document.body.classList.toggle('multi-focus',Boolean(focus&&activeKey==='multi'&&multiLive&&!multiLive.royal));
  document.body.classList.toggle('royal-focus',Boolean(focus&&activeKey==='battleroyal'&&multiLive?.royal));
  $('game-nav').hidden=focus;
  $('battle-hub').hidden=!focus||!!multiLive;
  $('nav-hub-heading').hidden=!hub;
  for(const el of shellPanels)el.hidden=!hub||el.dataset.navPanel!==shellGroup;
  $('app-page-bar').hidden=hub||focus;
  $('hub-resume').hidden=!activeKey;
  $('page-resume').hidden=!activeKey||focus;
 }
 function cancelPendingSetup(){
  if(session||!(pendingChallenge||pendingFrontier||pendingRoyale))return;
  pendingChallenge=null;pendingFrontier=null;pendingRoyale=null;
  $('match-settings').hidden=false;
  $('start').textContent='Start battle';
 }
 function showShell(group,key){
  setShellGroup(group);
  document.body.dataset.shellView=key?'page':'hub';
  for(const tab of shellTabs){
   const selected=tab.dataset.tab===key;
   tab.classList.toggle('selected',selected);
   if(selected)tab.setAttribute('aria-current','page');
   else tab.removeAttribute('aria-current');
   $(tab.dataset.tab).hidden=!selected;
  }
  syncShell();
 }
 function openHub(group){
  if(!shellLabels[group])return;
  if(multiLive){openTab(fourMode);return;}
  cancelPendingSetup();
  showShell(group);
  window.scrollTo({top:0,behavior:'instant'});
  $('hub-title').focus({preventScroll:true});
 }
 function resumeShellBattle(){if(multiLive)openTab(fourMode);else if(session)openTab('battle');}
 function openTab(key){
  if(key==='playtest'&&!labMode||multiLive&&key!==fourMode)return;
  const target=shellTabs.find(tab=>tab.dataset.tab===key);
  if(!target)return;
  if(['multi','battleroyal'].includes(key)){selectFourMode(key);renderMulti();}
  if(key!=='battle')cancelPendingSetup();
  showShell(target.closest('[data-nav-panel]').dataset.navPanel,key);
  if(key!=='battle'&&!session){
   for(const mode of ['royale','pwt','frontier'])if(key!==mode)$(mode+'-battle').hidden=true;
  }
  switch(key){
   case 'battle': if(!session)showOpponentPreview();else followLog($('log'));break;
   case 'dex': filterRoster();break;
   case 'stats': renderStats();break;
   case 'hall': renderHall();break;
   case 'legendary': renderLegendary();break;
   case 'royale': renderRoyale();break;
   case 'pwt': renderPwt();break;
   case 'frontier': renderFrontier();break;
   case 'achievements': renderAchievements();renderDaily();break;
  }
  window.scrollTo({top:0,behavior:'instant'});
  const heading=$(key).querySelector('h2');
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
 }
 for(const b of shellTabs)b.onclick=()=>openTab(b.dataset.tab);
 for(const b of shellGroups)b.onclick=()=>openHub(b.dataset.navGroup);
 $('hub-back').onclick=()=>openHub(shellGroup);
 $('battle-hub').onclick=()=>openHub('play');
 $('hub-resume').onclick=resumeShellBattle;$('page-resume').onclick=resumeShellBattle;
  document.querySelector('[data-tab="playtest"]').hidden=!labMode;
$('team-to-battle').onclick=()=>{if(!session){$('battle-format').value=$('build-format').value;$('battle-mode').value='human';refreshBattleSources();$('side1-source').value='current';updateBattleSetup()}openTab('battle')};
// Keep keyboard focus and decoded images for party members unaffected by an event.
const partyRows=new WeakMap();
function mountPartyRow(side,p,i,shiny){
 const row=element('div'),view={row,member:p,species:p.species,revealed:p.revealed,shiny,gender:p.gender};
 partyRows.set(row,view);
 if(!p.revealed){
  row.className='party-member party-unknown';
  row.append(element('span','?'));
  row.title='Unrevealed Pokémon '+(i+1);
  return view;
 }
 const name=element('span',(shiny?'★ ':'')+displaySpecies(p.species)+genderMark(p.gender));
 name.className='party-name';
 view.bar=element('div');
 view.fill=element('i');
 view.bar.append(view.fill);
 view.info=element('small');
 row.append(pokemonImage(p.species,'party-sprite',shiny,p.gender),name,view.bar,view.info);
 row.tabIndex=0;
 row.setAttribute('role','button');
 row.onclick=()=>showReference('species',p.species,side==='p1'&&!partyTracker.spectator?p:null);
 row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}};
 return view;
}
function renderParties(){
 if(!partyTracker)return;
 for(const side of ['p1','p2']){
  const list=$('party-'+side),members=partyTracker.state[side];
  while(list.childElementCount>members.length)list.lastElementChild.remove();
  for(const [i,p] of members.entries()){
   const previous=list.children[i],shiny=p.revealed&&battleShiny(p.species,side,p.ident);
   let view=partyRows.get(previous);
   if(!view||view.member!==p||view.species!==p.species||view.revealed!==p.revealed||view.shiny!==shiny||view.gender!==p.gender){
    view=mountPartyRow(side,p,i,shiny);
    if(previous)previous.replaceWith(view.row);else list.append(view.row);
   }
   if(!p.revealed)continue;
   const percent=p.max?Math.max(0,Math.min(100,Math.round(100*p.hp/p.max))):null;
   if(view.percent===percent&&view.status===p.status&&view.active===p.active)continue;
   const {row,bar,fill,info}=view;
   row.className='party-member'+(p.active?' party-active':'')+(p.status==='fnt'?' party-fainted':'');
   bar.className='party-hp'+(percent<25?' party-low':'');
   fill.style.width=(percent??100)+'%';
   info.textContent=p.status==='fnt'?'FNT':(percent===null?'—':percent+'%')+(p.status?' '+p.status.toUpperCase():'');
   row.title=displaySpecies(p.species)+' · '+info.textContent+(p.active?' · Active':'');
   row.setAttribute('aria-label',row.title);
   view.percent=percent;view.status=p.status;view.active=p.active;
  }
 }
}
function effectChip(e){
 const chip=element('span',e.label+(e.layers>1?' ×'+e.layers:''));
 chip.className='effect-chip effect-'+(e.kind|| (e.hazard?'hazard':'field'));
 chip.title=e.title||e.label+(e.layers?' · '+e.layers+'/'+e.cap+' layers':'');
 return chip;
}
function renderEffects(){
 const state=effects.state,box=$('battle-effects');box.hidden=false;
 $('effect-turn').textContent=state.turn?'Turn '+state.turn:'Battle preview';
 const global=$('effect-global');global.replaceChildren();
 if(state.weather)global.append(effectChip({...state.weather,kind:'weather'}));
 for(const e of Object.values(state.fields))global.append(effectChip(e));
 if(!global.childElementCount)global.append(element('span','No weather or field effects'));
 for(const side of ['p1','p2']){
  const list=$('effects-'+side);list.replaceChildren();
  $('effects-'+side+'-title').textContent=$('party-'+side+'-title').textContent+' field';
  for(const e of Object.values(state.sides[side]))list.append(effectChip(e));
  renderHazardSprites($('hazards-'+side),state.sides[side]);
  if(!list.childElementCount)list.append(element('span','Clear'));
 }
 const list=$('active-effects');list.replaceChildren();
 for(const key of ['p2','p2b','p1','p1b']){
  if(key.endsWith('b')&&!session?.doubles&&!$('battle-arena').classList.contains('is-doubles'))continue;
  const p=state.positions[key],fieldMon=active[key];if(!p||p.fainted||fieldMon?.status==='fnt')continue;
  const chips=activeEffects(state,key);
  const row=element('div');row.className='active-effect-row';
  const title=element('strong',(key.startsWith('p1')?'Side 1':'Side 2')+( $('battle-arena').classList.contains('is-doubles')?(key.endsWith('b')?' · B':' · A'):'')+' · '+displaySpecies(fieldMon?.species||p.species));
  const tags=element('div');tags.className='effect-chips';
  for(const e of chips)tags.append(effectChip(e));
  if(!chips.length)tags.append(element('span','No stat changes or temporary effects'));
  row.append(title,tags);list.append(row);
 }
 if(!list.childElementCount)list.append(element('p','Active Pokémon effects appear once leads enter.'));
}
function paint(side){const a=active[side],box=$(side+'health'),img=$(side+'sprite');if(!a){box.textContent=side==='p1b'&&session?.loneDoubles?'Empty position':side.startsWith('p1')?'Your Pokémon':'Opponent';img.hidden=true;return}box.replaceChildren();const name=document.createElement('div');name.append(refButton('species',a.species,displaySpecies(a.species)+genderMark(a.gender)));const h=document.createElement('div');h.className='hp'+(a.hp/a.max<.25?' low':'');const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,100*a.hp/a.max))+'%';h.append(fill);const condition=document.createElement('div');condition.className='condition';condition.textContent=(side.startsWith('p1')?a.hp+' / '+a.max:Math.round(100*a.hp/a.max)+'%')+(a.status?' · '+a.status:'');box.append(name,h,condition);
 const changes=activeEffects(effects.state,side).filter(e=>e.kind==='up'||e.kind==='down');
 if(changes.length){const boosts=element('div');boosts.className='health-boosts';for(const e of changes)boosts.append(effectChip(e));box.append(boosts);}
 const back=side.startsWith('p1'),shiny=battleShiny(a.species,back?'p1':'p2',a.ident),identity=a.species+'|'+back+'|'+shiny+'|'+(a.gender||'');
 if(shiny){const star=element('span',' ★');star.className='shiny-star';star.title='Shiny Pokémon';name.append(star);}
 // Base and custom Mega can share a URL, so use the form identity to update the mark.
 if(img.dataset.spriteIdentity!==identity){
  img.dataset.spriteIdentity=identity;applySprite(img,a.species,back,shiny,a.gender);
  img.alt=(shiny?'Shiny ':'')+displaySpecies(a.species)+' (static sprite)';
 }
 // Active/fainted state is independent of artwork availability.
 img.hidden=a.hp===0;
}
function announceShinies(key,side){
 const found=session?.shinies?.takeDiscoveries(key)||[];
 if(!found.length)return '';
 renderTeamSlots();renderParties();
 if(side){
  paint(side);const img=$(side+'sprite');img.classList.remove('shiny-discovery');void img.offsetWidth;img.classList.add('shiny-discovery');
 }
 const message=found.map(([,name])=>'Shiny '+displaySpecies(name)+' unlocked!').join(' ')+(shinyStorageError?' Browser storage unavailable; unlock may not survive a reload.':'');
 log(message);return message;
}
function event(line){
 if(session&&!session.watch)observeDexEncounter(line);
 if(line.startsWith('|message|Arena judging: ')){$('arena-judging').hidden=false;$('arena-judging').textContent=line.slice('|message|Arena judging: '.length);}
 recordBattleFeats(line);
 session?.daily?.event(line);session?.recordTelemetry?.event(line);
 for(const tracked of session?.tracked||[])tracked.metrics.event(line);
 if(session?.challenge){const next=recordFaint(challengeProgress,line);if(next!==challengeProgress){challengeProgress=next;persistChallenge();renderFaintStatus();}}
 if(partyTracker?.event(line))renderParties();
 const changed=field.event(line),effectChanged=effects.event(line);
 for(const key of effectChanged?Object.keys(active):changed)paint(key);
 if(effectChanged||changed.length)renderEffects();
 const message=battleLog.format(line);log(message);
 const [,kind,ident,details]=line.split('|');
 if(['switch','drag','replace'].includes(kind)&&/^p1[ab]: /.test(ident||'')){
  const discovery=announceShinies(shinyKey(dex,speciesOf(details)),ident.startsWith('p1b:')?'p1b':'p1');
  if(discovery){recordReplayFrame([message,discovery].filter(Boolean).join(' '));return discovery;}
 }
 recordReplayFrame(message);
 return message;
}
let calcRequest=null;
function clearActions(text){delete $('battle-arena').dataset.choosingSlot;$('double-selection').hidden=true;$('double-selection').replaceChildren();$('prompt').textContent=text;$('actions').replaceChildren();$('mega').replaceChildren();$('switches').replaceChildren()}
function send(choice){if(!session)return;session.daily?.choice(choice,calcRequest);if(calcRequest?.teamPreview){clearTrainerPreview();if(!active.p2)$('p2health').textContent='Opponent';}calcRequest=null;renderDamageCalculator();clearActions('Resolving turn…');session.streams.p1.write(choice)}
function doubleRequest(r){
 const party=r.side?.pokemon||[],chosenLeads=[],leadCount=Math.min(2,party.filter(alivePokemon).length);
 clearActions(r.teamPreview?(leadCount===1?'Choose your lead':'Choose two leads'):r.forceSwitch?'Choose replacements':session?.loneDoubles?'Choose your move':session?.palace?'Your Pokémon choose their moves':'Choose actions for both Pokémon');
 const box=$('double-selection');box.hidden=false;
 if(r.teamPreview){
  function render(){box.replaceChildren();const step=element('p','Choose lead '+(chosenLeads.length+1)+' of '+leadCount);step.className='tactical-step';box.append(step);if(chosenLeads.length){const selected=element('p','Selected: '+chosenLeads.map(i=>speciesOf(party[i-1].details)).join(' · '));selected.className='tactical-step';box.append(selected);}const grid=element('div');grid.className='double-options';
   for(const [i,p] of party.entries()){if(chosenLeads.includes(i+1)||!alivePokemon(p))continue;grid.append(singlePartyChoice(p,speciesOf(p.details),()=>{chosenLeads.push(i+1);if(chosenLeads.length===leadCount)send(leadChoice(chosenLeads,party.length));else render()}))}
   box.append(grid);if(chosenLeads.length)box.append(button('Undo lead',()=>{chosenLeads.pop();render()}));
  }render();return;
 }
 const selections=[],used=[],own=party.slice(0,2),foes=[active.p2,active.p2b];let megaUsed=false,index=0;
 const palaceActions=new Map();
 const force=r.forceSwitch;
 function advance(choice,label,switchIndex=0,mega=false){
  selections.push({choice,label,switchIndex,mega});if(switchIndex)used.push(switchIndex);if(mega)megaUsed=true;index++;render();
 }
 function undo(){if(!selections.length)return;while(selections.length){const last=selections.pop();if(last.switchIndex)used.splice(used.indexOf(last.switchIndex),1);if(last.mega)megaUsed=false;index--;if(last.choice!=='pass')break}render();}
 function render(){
  box.replaceChildren();
  $('battle-arena').dataset.choosingSlot=index<2?String(index):'none';
  const summary=element('div');summary.className='double-summary';for(const [i,p] of own.entries()){
   const card=element('div');card.className='tactical-slot'+(i===index?' tactical-current':'')+(selections[i]?' tactical-ready':'');
   if(i===index)card.setAttribute('aria-current','step');
   const title=element('strong',alivePokemon(p)?speciesOf(p.details):'Empty position');
   const status=element('small',selections[i]?.label||(i===index?'Choose action':'Pending'));
   if(alivePokemon(p))card.append(pokemonImage(speciesOf(p.details),'tactical-icon',battleShiny(speciesOf(p.details),'p1',p.ident)));
   const copy=element('div');copy.append(title,status);card.append(copy);summary.append(card);
  }box.append(summary);
  if(index>=2){const confirmButton=button(session?.loneDoubles?'Confirm action':'Confirm both actions',()=>send(selections.map(s=>s.choice).join(', ')));confirmButton.className='tactical-confirm';box.append(confirmButton);if(selections.some(s=>s.choice!=='pass'))box.append(button('Change last action',undo));return;}
  const a=r.active?.[index],p=own[index],switches=availableSwitches(party,used);
  if(force&&!force[index]||!force&&(!a||!alivePokemon(p)||p.commanding)){advance('pass','Pass');return;}
  if(force&&switches.length===0){advance('pass','No replacement available');return;}
  const title=element('h3',(force?'Replace ':'Choose action for ')+speciesOf(p?.details||'Pokémon'));box.append(title);
  if(!force&&session?.palace){
   const mon=session.battleStream.battle.p1.active[index],nature=mon?.set?.nature||'Serious',weights=palaceWeights(nature,mon?.maxhp?mon.hp/mon.maxhp:1);
   box.append(element('p',nature+' · Attack '+weights[0]+'% · Defense '+weights[1]+'% · Support '+weights[2]+'%'));
   if(!palaceActions.has(index))palaceActions.set(index,palaceSlotChoice(dex,r,session.battleStream.battle,index));
   const action=palaceActions.get(index);
   box.append(button('Let Pokémon act',()=>advance(megaUsed?action.choice.replace(/ mega[x-y]?$/,''):action.choice,'Nature chooses the move',0,action.mega&&!megaUsed)));
  }else if(!force){
   const suffix=megaUsed?'':megaSuffix(a);let mega=null;
   if(suffix){const label=element('label');mega=element('input');mega.type='checkbox';label.append(mega,document.createTextNode(' Mega Evolve'));box.append(label)}
   const grid=element('div');grid.className='double-options';
   for(const [i,m] of (a.moves||[]).entries()){
    const d=dex.moves.get(m.id||m.move),btn=button(m.move,()=>{
     const useMega=!!mega?.checked,tag=useMega?suffix:'',targets=requestedTargets(m,index,own,foes);
     const chooseTarget=t=>advance(moveChoice(i+1,t?.loc||0,tag),m.move+(t?' → '+(t.empty?'Empty position':displaySpecies(t.p?.species||speciesOf(t.p?.details))):'')+(useMega?' · Mega':''),0,useMega);
     if(!targets||targets.length===0){chooseTarget(null);return;}if(targets.length===1){chooseTarget(targets[0]);return;}
     box.replaceChildren(summary,element('h3','Target for '+m.move));const options=element('div');options.className='double-options tactical-targets';
     for(const t of targets){
      const name=t.empty?'Empty position':displaySpecies(t.p?.species||speciesOf(t.p?.details));
      const target=button((t.side==='ally'?'Ally · ':'Opponent · ')+name,()=>chooseTarget(t));
      target.classList.add('tactical-target',t.side==='ally'?'target-ally':'target-foe');
      if(!t.empty){const species=t.p?.species||speciesOf(t.p?.details);target.prepend(pokemonImage(species,'tactical-icon',battleShiny(species,t.side==='ally'?'p1':'p2',t.p?.ident)));}
      options.append(target);
     }
     box.append(options,button('Back to moves',render));
    },!!m.disabled);
    btn.classList.add('battle-move');btn.style.setProperty('--type-color',typeColors[d.type]||'#9ea9bd');
    btn.append(element('small',d.type+' · PP '+(m.pp??'—')+'/'+(m.maxpp??'—')));
    const row=element('div');row.className='move-option';const info=refButton('moves',m.id||m.move,'Info');info.setAttribute('aria-label','Info: '+m.move);row.append(btn,info);grid.append(row);
   }
   box.append(grid);
  }
  if((force||!a?.trapped)&&switches.length){const grid=element('div');grid.className='double-options';for(const sw of switches)grid.append(singlePartyChoice(sw.p,'Switch: '+speciesOf(sw.p.details),()=>advance('switch '+sw.index,'Switch to '+speciesOf(sw.p.details),sw.index)));box.append(grid)}
  if(selections.some(s=>s.choice!=='pass'))box.append(button('Change previous action',undo));
 }
 render();
}
// Singles choices are presentation-only wrappers around the existing simulator commands.
function singlePartyChoice(p,label,choose,disabled=false,shiny=null){
 const species=speciesOf(p.details),b=button(label,choose,disabled);
 b.classList.add('single-party-choice');b.setAttribute('aria-label',label);
 const icon=pokemonImage(species,'single-choice-sprite',shiny??battleShiny(species,'p1',p.ident),genderFromDetails(p.details,dex.species.get(species)));
 const text=element('span',label);text.className='single-choice-name';
 b.replaceChildren(icon,text);return b;
}
function request(r){
 calcRequest=r;renderDamageCalculator();
 if(session?.doubles&&r&&!r.wait){doubleRequest(r);return;}
 if(!r||r.wait){clearActions('Waiting for opponent…');return;}
 clearActions(r.teamPreview?'Choose your lead':r.forceSwitch?'Choose a replacement':session?.palace?'Your Pokémon chooses its move':'Choose your move');
 const party=r.side?.pokemon||[];
 if(r.teamPreview){party.forEach((p,i)=>$('actions').append(singlePartyChoice(p,speciesOf(p.details),()=>send('team '+[i+1,...party.map((_,j)=>j+1).filter(n=>n!==i+1)].join('')))));return;}
 const a=r.active?.[0],forced=!!r.forceSwitch?.[0];let mega=null;
 if(!session?.palace&&(a?.canMegaEvo||a?.canMegaEvoX||a?.canMegaEvoY)){
  const label=document.createElement('label');mega=document.createElement('input');mega.type='checkbox';mega.style.accentColor='#b5e28e';
  label.append(mega,document.createTextNode(' Mega Evolve (select, then choose a move)'));$('mega').append(label);
 }
 if(a&&!forced&&session?.palace){
  const mon=session.battleStream.battle.p1.active[0],nature=mon?.set?.nature||'Serious',weights=palaceWeights(nature,mon?.maxhp?mon.hp/mon.maxhp:1),action=palaceSlotChoice(dex,r,session.battleStream.battle,0);
  $('actions').append(element('p',nature+' · Attack '+weights[0]+'% · Defense '+weights[1]+'% · Support '+weights[2]+'%'),button('Let Pokémon act',()=>send(action.choice)));
 }else if(a&&!forced){
  a.moves.forEach((m,i)=>{
   const b=button(m.move,()=>send('move '+(i+1)+(mega?.checked?(a.canMegaEvo?' mega':a.canMegaEvoX?' megax':' megay'):'')),m.disabled||m.pp===0);
   const d=dex.moves.get(m.id);b.classList.add('battle-move');b.style.setProperty('--type-color',typeColors[d.type]||'#9ea9bd');
   const info=element('small',(d.type||'')+' · PP '+(m.pp??'—')+'/'+(m.maxpp??'—'));b.append(info);
   const group=element('div');group.className='move-option';const detail=refButton('moves',m.id||m.move,'Info');detail.setAttribute('aria-label','Info: '+m.move);group.append(b,detail);$('actions').append(group);
  });
 }
 party.forEach((p,i)=>{if(!p.active&&!p.condition.includes('fnt'))$('switches').append(singlePartyChoice(p,'Switch: '+speciesOf(p.details),()=>send('switch '+(i+1)),!forced&&!!a?.trapped));});
}
function parseTeam(raw){const sets=Teams.import(raw);return Teams.pack(requireValidTeam(Dex,dex,sets));}
$('validate-team').onclick=()=>{try{validateEditor();$('validation-result').textContent='Team passed Arena validation.'}catch(e){$('validation-result').textContent=e.message}};
let challengeProgress=loadProgress(localStorageSafe('mega.nuzlocke.v1'),r=>matchesBattleResume(savedBattle,'challenge',r)),challengeStorageError=false;
challengeProgress={...challengeProgress,defeatedTrainers:trainerVictoryKeys(challengeProgress,battleStats)};
function persistChallenge(){try{arenaStorage.setItem('mega.nuzlocke.v1',JSON.stringify(challengeProgress));challengeStorageError=false}catch{challengeStorageError=true}}
function saveChallenge(next){
 if(next.run?.permanentFainting&&['ready','refill'].includes(next.run.status)&&next.run.faintedSlots?.length){const full=leagueCatalog(dex,originalBuilds(formatFor(next.run)),next.run.league);next=prepareRefill(next,dex,challengeBuilds(next.run),full);}
 // Build/validate offers before writing the new run. Render it before
 // persisting so a failed render cannot strand an empty, locked draft.
 if(next.run?.status==='draft'){
  const choices=recoverDraftOffers(dex,challengeBuilds(next.run),next);
  next={...next,run:{...next.run,choices}};
  if(next.run.picks.length===6&&!next.run.draftLoadout){
   const builds=challengeBuilds(next.run),available=orderedChallengeMegas(builds,next.run,next);
   if(!available.length)throw Error('No Mega is available for these six picks.');
   next={...next,run:{...next.run,draftLoadout:selectDraftLoadout(Dex,dex,builds,next.run,available[0].key,personalBuilds(formatFor(next.run)))}};
  }
 }
 const previous=challengeProgress;challengeProgress=next;
 try{renderChallenge();}catch(e){challengeProgress=previous;try{renderChallenge()}catch{}throw e;}
 persistChallenge();
 // Crest and Hall views are secondary and must not interrupt the draft.
 try{refreshCrests();renderHall();refreshBattleSources();refreshAchievements();}catch(e){console.error('Challenge secondary view:',e);}
}
function revealChallengeDraft(){
 const draft=$('challenge-draft');
 if(!draft.hidden){draft.scrollIntoView({block:'start',behavior:'auto'});}
}
function ballIcon(tier){
 const ball=element('span');ball.className='rank-ball ball-'+tier;ball.setAttribute('role','img');ball.setAttribute('aria-label',ballNames[tier]);ball.title=ballNames[tier];
 const cap=element('i');cap.className='ball-cap';ball.append(cap);
 const band=element('i');band.className='ball-band';ball.append(band);
 const center=element('i');center.className='ball-center';ball.append(center);
 if(tier==='masterball'){const m=element('b','M');m.className='ball-m';ball.append(m);}
 return ball;
}
function crestElement(b){
  const crest=element('span');crest.className='league-crest game-crest crest-'+b.region.id+' crest-'+b.format;
  crest.title=b.badge+' · '+b.ball+' · '+(b.clears||1)+' clear(s)';crest.setAttribute('aria-label',crest.title);
  const games=element('span');games.className='crest-games';const pair=b.games||[b.region.name,''];
  const first=element('span',pair[0]);first.className='crest-game-a';const second=element('span',pair[1]);second.className='crest-game-b';games.append(first,element('span','/'),second);
  const info=element('span');info.className='crest-info';info.append(games,element('small',b.format==='doubles'?'DOUBLES':'SINGLES'));
  crest.append(info,ballIcon(b.tier));return crest;
}
function crestList(megaId){
 const wrap=element('div');wrap.className='mega-crests';
 for(const b of badgesFor(challengeProgress,megaId))wrap.append(crestElement(b));
 return wrap;
}
function renderFaintStatus(){
 const r=challengeProgress.run;
 for(const key of ['challenge-faint-status','challenge-battle-faints']){
  const el=$(key);el.replaceChildren();el.hidden=!r?.team;
  if(!r?.team)continue;
  const tier=potentialBall(r),live=['refill','ready','battle'].includes(r.status),text=r.faintTracking===false?'Earlier faints untracked':(r.faints||0)+' faint'+(r.faints===1?'':'s')+' this run';
  el.className='faint-status';el.append(ballIcon(tier),element('span',(r.permanentFainting?'Permanent fainting · '+challengeSurvivors(r).length+'/6 available · ':'')+text+(r.bannedFamilies?.length?' · '+r.bannedFamilies.length+' families banned':'')+' · '+(live?'Eligible for '+ballNames[tier]:r.status==='complete'?'Earned '+ballNames[tier]:'Run ended')));
 }
}
function refreshCrests(){
 for(const box of document.querySelectorAll('[data-mega-crests]'))box.replaceChildren(crestList(box.dataset.megaCrests));
 filterRoster();
}
function renderRegionReadiness(regionId){
 const status=regionalMegaReadiness(regionId,catalog),el=$('challenge-availability');el.replaceChildren();
 el.hidden=status.unlocked;
 if(!status.unlocked)el.append(element('strong','Region temporarily unavailable'),element('span',status.ready+' / '+status.total+' trainers available.'));
 if(status.missing.length){const details=element('details');details.append(element('summary','Unavailable opponents'));const list=element('ul');for(const [ace,missing] of [...new Set(status.missing.map(t=>t.ace))].map(ace=>[ace,status.missing.filter(t=>t.ace===ace)])){list.append(element('li',displaySpecies(ace)+' — '+[...new Set(missing.map(t=>t.name))].join(', ')));}details.append(list);el.append(details);}
 return status;
}
function orderedChallengeMegas(builds,run,progress=challengeProgress){
 const picks=run.picks.map(x=>builds.find(p=>p.id===x)).filter(Boolean);
 return draftMegas(builds,picks).sort((a,b)=>Number(hasCrestAtDifficulty(progress,a.preset.id,run))-Number(hasCrestAtDifficulty(progress,b.preset.id,run)));
}
function saveDraftLoadout(loadout){
 const run=challengeProgress.run;
 if(run?.status!=='draft'||run.picks.length!==6||session)throw Error('This draft is not editable.');
 validateDraftLoadout(Dex,dex,challengeBuilds(run),run,loadout);
 saveChallenge({...challengeProgress,run:{...run,draftLoadout:loadout}});
}
function renderChallengeLoadout(run,builds){
 const box=$('challenge-loadout');box.replaceChildren();
 if(!run.draftLoadout){box.append(element('p','Select your Mega to prepare the team.'));return;}
 for(const [i,set] of run.draftLoadout.team.entries()){
  const sample=draftSlotSample(builds,run,i),card=element('article');card.className='team-slot';
  const head=element('div');head.className='slot-header';const identity=element('div');identity.className='slot-identity';
  identity.append(pokemonImage(sample.label,'pokemon-thumb',collectionShiny(set.species),setGender(dex.species.get(set.species),set)),element('strong',displaySpecies(sample.label)));
  head.append(identity,button('Edit',()=>{
   try{
    const live=challengeProgress.run;if(live?.status!=='draft'||live.id!==run.id||live.draftLoadout?.key!==run.draftLoadout.key||session)throw Error('This draft is not editable.');
    openSetEditor({Dex,dex,catalog:builds,set:live.draftLoadout.team[i],index:i,fixedSample:sample,allowItem:item=>draftItemAllowed(dex,sample,item),onApply:updated=>{
     const current=challengeProgress.run;if(current?.status!=='draft'||current.id!==run.id||current.draftLoadout?.key!==run.draftLoadout.key)throw Error('The draft has changed.');
     const next=editDraftSlot(Dex,dex,builds,current,i,updated);saveDraftLoadout(next);$('challenge-status').textContent='Set saved for this draft only. Personal defaults are unchanged.';
    }});
   }catch(e){$('challenge-status').textContent=e.message;}
  },!!session));
  const details=element('details');details.className='team-set-details';details.append(element('summary','Moveset & held item'),describeSet(set,sample.mega?sample.megaAbility:undefined));card.append(head,teamGenderControl(set,next=>{const current=challengeProgress.run;if(current?.status!=='draft'||current.id!==run.id||current.draftLoadout?.key!==run.draftLoadout.key||session)throw Error('This draft is not editable.');saveDraftLoadout(editDraftSlot(Dex,dex,builds,current,i,next));}),details);box.append(card);
 }
}
function renderChallenge(){
 const r=challengeProgress.run,region=getRegion(r?.region),routeKeys=routeFor(r),format=formatFor(r),builds=r?challengeBuilds(r):catalog,mode=format==='doubles'?'Doubles':'Singles',live=r&&['draft','refill','ready','battle'].includes(r.status),draft=r?.status==='draft',refill=r?.status==='refill';
 if(r&&live){$('challenge-league').value=r.league?.kind||'standard';syncChallengeLeague?.();if(r.league)$('challenge-league-value').value=r.league.value;$('challenge-region').value=r.region;$('challenge-difficulty').value=r.difficulty;$('challenge-format').value=format;$('challenge-permanent-fainting').checked=r.permanentFainting===true;}
 const readiness=renderRegionReadiness($('challenge-region').value),paused=!!live&&!readiness.unlocked;
 const league=live?r.league:readLeague('challenge'),availability=leagueAvailability(dex,ownedChallengeCatalog(originalBuilds($('challenge-format').value),pokemonCollection),league);$('challenge-league').disabled=!!live||!!session;$('challenge-league-value').disabled=!!live||!!session;$('challenge-league-status').textContent=leagueLabel(league)+' · '+availability.families+' unlocked eligible families · '+availability.megaFamilies+' unlocked compatible Mega families'+(availability.available?'':' · Unlock at least six eligible families and one compatible Mega.');
 $('challenge-start').disabled=!!live||!!session||!readiness.unlocked||!availability.available;$('challenge-region').disabled=!!live||!!session;$('challenge-difficulty').disabled=!!live||!!session;$('challenge-format').disabled=!!live||!!session;$('challenge-permanent-fainting').disabled=!!live||!!session;
 $('challenge-abandon').hidden=!live;$('challenge-abandon').disabled=!!session;
 $('challenge-resume-draft').hidden=!draft||paused;$('challenge-resume-draft').disabled=!!session;
 $('challenge-draft').hidden=(!draft&&!refill)||paused;$('challenge-run').hidden=!r?.team;
 $('challenge-next').hidden=r?.status!=='ready';$('challenge-next').disabled=!!session||paused;
 $('challenge-battle').hidden=!session?.challenge&&!(r&&['ready','complete','failed'].includes(r.status)&&r.team);
 $('challenge-battle-label').textContent=r?.team?(region?.name+' '+mode+' challenge · '+r.stage+'/'+routeKeys.length+' defeated'+(r.status==='battle'?' · '+(getTrainer(nextTrainer(r))?.name||''):'')+(r.status==='complete'?' · Crest earned':r.status==='failed'?' · Run ended':'')):'';
 const complete=r?.status==='complete'?'League cleared! '+(r.league?leagueLabel(r.league)+' · '+region.name+' '+mode:crestName(region,format))+' · '+ballNames[potentialBall(r)]+' awarded to '+displaySpecies(catalog.find(p=>p.id===r.mega)?.label||r.mega||'')+'.':'';
 $('challenge-status').textContent=(r?({draft:mode+' draft in progress.',refill:refillNeedsMega(dex,r)?'Your Mega fainted. Draft another unlocked Mega before continuing.':'Draft replacements for your fainted Pokémon before continuing.',ready:(r.permanentFainting?(r.reason?r.reason+' ':'Survivors restored to full HP; status carries over. ')+'Next opponent: ':'Team healed. Next opponent: ')+(getTrainer(nextTrainer(r))?.name||''),battle:'Challenge battle in progress.',failed:r.reason||'Challenge ended.',complete}[r.status]||''):'Choose a region and start a new draft.')+(challengeStorageError?' Browser storage is unavailable; progress may be lost when you close the page.':'');
 if(paused)$('challenge-status').textContent='Challenge paused until every opponent has a Mega ace. Your saved progress is retained.';
 renderFaintStatus();
 const specialized=$('challenge-specialized-records');specialized.replaceChildren();for(const h of specializedBest(challengeProgress))specialized.append(element('p',leagueLabel(h.league)+' · '+h.region+' · '+h.format+' · '+ballNames[h.tier]+' · '+h.clears+' clear(s)'));if(!specialized.childElementCount)specialized.append(element('p','No specialized league clears yet.'));
 const badges=$('challenge-badges');badges.replaceChildren();
 for(const [megaId,records] of Object.entries(challengeProgress.badges)){
  const p=catalog.find(x=>x.id===megaId);const row=element('div');row.className='crest-record';row.append(element('strong',displaySpecies(p?.label||megaId)),crestList(megaId));badges.append(row);
 }
 if(!badges.childElementCount)badges.append(element('p','No regional crests earned yet.'));
 if(refill&&!paused){
  const full=leagueCatalog(dex,originalBuilds(format),r.league),personal=personalBuilds(format),picks=$('challenge-picks'),choices=$('challenge-choices'),needMega=refillNeedsMega(dex,r);
  draftProgress('challenge-draft-progress',challengeSurvivors(r).length);
  picks.replaceChildren();choices.replaceChildren();$('challenge-mega-step').hidden=true;
  $('challenge-round').textContent=needMega?'Draft a replacement Mega':'Replacement draft · '+challengeSurvivors(r).length+' of 6 Pokémon';
  for(const i of challengeSurvivors(r)){const set=r.team[i],p=full.find(q=>q.id===r.mega&&occupiesMegaSlot(dex,set)&&id(q.set.species)===id(set.species));picks.append(draftPickChip(p?.label||set.species));}
  for(const key of r.refillChoices||[]){
   const p=builds.find(q=>q.id===key);if(!p)continue;const chosen=personal.find(q=>q.id===key)||p;
   const card=renderDraftCard(chosen,()=>{try{
    if(session)throw Error('Finish the current battle first.');
    const next=pickReplacement(challengeProgress,key,dex,challengeBuilds(r),full,personal);requireValidTeam(Dex,dex,challengeSurvivors(next.run).map(i=>next.run.team[i]));saveChallenge(next);
   }catch(e){$('challenge-status').textContent=e.message;}});
   if(p.mega&&challengeSurvivors(r).some(i=>regularUnlockId(r.team[i].species)===regularUnlockId(p.set.species)))card.append(element('small','Promote surviving teammate'));
   choices.append(card);
  }
 }else if(draft&&!paused){
  draftProgress('challenge-draft-progress',r.picks.length);
  const picks=r.picks.map(x=>builds.find(p=>p.id===x)).filter(Boolean),picked=$('challenge-picks'),choices=$('challenge-choices'),select=$('challenge-mega');picked.replaceChildren();choices.replaceChildren();
  for(const p of picks)picked.append(draftPickChip(p.label));
  $('challenge-round').textContent=picks.length===6?'Select your Mega and customize your team':'Round '+(picks.length+1)+' of 6';
  $('challenge-mega-step').hidden=picks.length!==6;
  if(picks.length===6){
   select.replaceChildren();
   const available=orderedChallengeMegas(builds,r);
   for(const x of available){const o=element('option',displaySpecies(x.preset.label)+(hasCrestAtDifficulty(challengeProgress,x.preset.id,r)?'':' — New crest'));o.value=x.key;select.append(o);}
   if(r.draftLoadout)select.value=r.draftLoadout.key;
   renderChallengeLoadout(r,builds);
   $('challenge-lock').disabled=!!session||!r.draftLoadout;
  }else for(const key of r.choices){
   const p=builds.find(x=>x.id===key);if(!p)continue;
   choices.append(renderDraftCard(playerPreset(Dex,dex,builds,personalPresets,format,p),()=>{
    try{const next=[...picks,p];saveChallenge(pickPokemon(challengeProgress,key,challengeDraftOptions(dex,builds,next,challengeProgress).map(x=>x.id),builds,pokemonCollection))}catch(e){$('challenge-status').textContent=e.message}
   }));

  }
 }
 if(r?.team){
  $('challenge-heading').textContent=region.name+' '+mode+' · '+r.stage+' / '+routeKeys.length+' victories';$('challenge-progress').max=routeKeys.length;$('challenge-progress').value=r.stage;const upcoming=$('challenge-upcoming');upcoming.replaceChildren();if(r.status==='ready'){const t=getTrainer(nextTrainer(r));const portrait=element('img');portrait.className='upcoming-trainer-sprite';const asset=setTrainerPortrait(portrait,t);const info=element('div');info.append(element('small','NEXT OPPONENT'),element('strong',t?.name||'Next trainer'));if(asset?.artist)info.append(element('small','Sprite: '+asset.artist));upcoming.append(portrait,info);upcoming.className='upcoming trainer-upcoming'}else upcoming.className='';
  const party=$('challenge-team');party.replaceChildren();
  for(const [i,set] of r.team.entries()){const mega=catalog.find(p=>p.id===r.mega&&id(p.set.species)===id(set.species));const mon=refButton('species',mega?.label||set.species,displaySpecies(mega?.label||set.species)+(r.permanentFainting&&r.faintedSlots?.includes(i)?' · Fainted':r.permanentFainting&&r.conditions?.[i]?' · '+carriedStatusLabel(r.conditions[i]):''));
  if(r.permanentFainting&&r.faintedSlots?.includes(i))mon.classList.add('party-fainted');party.append(mon);}
  const route=$('challenge-route');route.replaceChildren();
  for(const [i,key] of routeKeys.entries()){
   const t=getTrainer(key),row=element('div');row.className='challenge-stage'+(i<r.stage?' cleared':i===r.stage&&r.status!=='complete'?' current':'');
   const role=t?.role||'';const group=role.includes('Gym Leader')?'Gym Leader':role.includes('Trial Captain')?'Trial Captain':role.includes('Island Kahuna')?'Island Kahuna':role.includes('Elite Four')?'Elite Four':role.includes('Cup challenger')?'Champion Cup':role.includes('Final challenger')?'Final challenger':'Champion';
   row.append(element('span',group+' · '+(t?.name||key)),element('strong',i<r.stage?'Cleared':i===r.stage?(r.status==='failed'?'Run ended':r.status==='battle'?'Battling':'Next'):'Locked'));route.append(row);
  }
  $('challenge-next').textContent='Battle '+(getTrainer(nextTrainer(r))?.name||'next trainer');
 }
}
function renderHall(){
 if($('hall').hidden)return;
 const summary=hallSummary(challengeProgress),stats=$('hall-summary');stats.replaceChildren();
 for(const [label,value] of [['Recorded clears',summary.recorded],['Singles',summary.singles],['Doubles',summary.doubles],['Master Balls',summary.master]]){
  const box=element('div');box.className='hall-stat';box.append(element('strong',String(value)),element('small',label));stats.append(box);
 }
 $('hall-legacy').hidden=!summary.legacyUnrecorded;$('hall-legacy').textContent=summary.legacyUnrecorded+' earlier clear(s) are preserved as crests, but their individual teams were not recorded.';
 const rows=hallRecords(challengeProgress,{region:$('hall-region').value,format:$('hall-format').value,tier:$('hall-tier').value,search:$('hall-search').value});
 const list=$('hall-entries');list.replaceChildren();$('hall-count').textContent=rows.length+' of '+summary.recorded+' recorded clears';
 $('hall-export').disabled=!summary.recorded;
 for(const r of rows){
  const region=getRegion(r.region);if(!region)continue;
  const mega=catalog.find(p=>p.id===r.mega),megaLabel=mega?.label||r.mega;
  const card=element('article');card.className='panel hall-entry';
  const header=element('div');header.className='hall-head';
  const title=element('div');title.append(element('h3',displaySpecies(megaLabel)),element('small',region.name+' · '+teamFormatLabel(r.format)+' · '+r.difficulty+(r.permanentFainting?' · Permanent fainting':'')));
  header.append(title,crestElement({region,format:r.format,games:crestGames[r.region],badge:crestName(region,r.format),ball:ballNames[r.tier],tier:r.tier,clears:1}));
  card.append(header);
  const info=element('p', 'Defeated '+r.championName+' · '+r.victories+' victories · '+(r.faints===null?'Faint count unavailable':r.faints+' faint'+(r.faints===1?'':'s')));
  info.className='hall-meta';card.append(info);
  const date=element('small',r.completedAt?new Date(r.completedAt).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Completion date unavailable');
  date.className='hall-date';card.append(date);
  const party=element('div');party.className='hall-party';
  for(const [i,set] of r.team.entries()){
   const label=mega&&id(mega.set.species)===id(set.species)?mega.label:set.species;
   const member=element('div');member.className='hall-member'+(r.permanentFainting&&r.faintedSlots?.includes(i)?' party-fainted':'');
   member.append(pokemonImage(label),refButton('species',label,displaySpecies(label)+(r.permanentFainting&&r.faintedSlots?.includes(i)?' · Fainted':'')));party.append(member);
  }card.append(party);
  const details=element('details');details.className='hall-detail';details.append(element('summary','Team, Champion and route details'));
  if(r.championVersion)details.append(element('p',r.championVersion));
  if(r.championParty?.length)details.append(element('p','Champion party: '+r.championParty.join(', ')));
  const team=element('div');team.className='hall-sets';
  for(const set of r.team){const box=element('div');box.append(element('strong',displaySpecies(set.species)),describeSet(set,mega&&id(mega.set.species)===id(set.species)?mega.megaAbility:undefined));team.append(box);}
  details.append(team);
  const route=element('p','Route: '+r.route.map(key=>getTrainer(key)?.name||key).join(' → '));route.className='hall-route';details.append(route);card.append(details);
  const actions=element('div');actions.className='toolbar hall-actions';
  actions.append(button('Export team',()=>downloadText('hall-'+r.region+'-'+r.format+'-'+r.id+'.txt',Teams.export(r.team))),button('Save copy to Teams',()=>{
   try{teamLibrary=saveNamedTeam(teamLibrary,{name:displaySpecies(megaLabel)+' · '+region.name+' Hall of Fame',format:r.format,text:Teams.export(r.team)});
    const ok=persistLibrary();refreshBattleSources();renderTeamCollection();$('hall-status').textContent=ok?'Team copied to your '+teamFormatLabel(r.format)+' collection.':'Team copied for this session; browser storage unavailable.';
   }catch(e){$('hall-status').textContent=e.message}
  }));
  card.append(actions);list.append(card);
 }
 if(!rows.length)list.append(element('p',summary.recorded?'No clears match these filters.':'Complete a regional Nuzlocke to enter the Hall of Fame.'));
}
function persistStats(){
 try{arenaStorage.setItem('mega.stats.v1',JSON.stringify(battleStats));statsStorageError=false;}
 catch{statsStorageError=true;}
}
const pct=n=>n===null?'—':n.toFixed(1)+'%';
const decimal=n=>n===null?'—':n.toFixed(1);
function statMegaName(key){return key==='none'?'No Mega':pokemonCollection.megas.includes(key)?displaySpecies(catalog.find(p=>p.id===key)?.label||key):'Locked Mega'}
function renderAcquisitions(){
 const kind=$('acquisition-kind').value,order=$('acquisition-order').value,history=acquisitionHistory(pokemonCollection,kind);
 const known=new Map(ownedCatalog(pokemonCollection,catalog).map(p=>[p.id,p]));
 const list=$('acquisition-list');list.replaceChildren();
 const rows=order==='newest'?[...history].reverse():history;
 for(const e of rows){
  const p=known.get(e.id);if(!p)continue;
  const row=element('li');row.className='acquisition-row';row.dataset.acquisition=String(e.number);
  const n=element('span','#'+e.number);n.className='acquisition-number';
  const info=element('div');info.append(element('strong',displaySpecies(p.label)),element('small',(e.kind==='megas'?'Mega / Primal':'Pokémon')+' · '+e.label),element('small',new Date(e.date).toLocaleString()));
  row.append(n,pokemonImage(p.label),info);list.append(row);
 }
 $('acquisition-count').textContent=history.length+' recorded unlock'+(history.length===1?'':'s');
 if(!list.children.length){const row=element('li','No recorded unlocks yet. Claim a Pokémon or Mega reward to begin.');row.className='builder-help';list.append(row);}
 const starters=$('acquisition-starters');starters.replaceChildren();
 for(const [k,ids] of [['pokemon',STARTER_POKEMON],['megas',STARTER_MEGAS]]){
  if(kind!=='all'&&kind!==k)continue;
  const group=element('div');group.append(element('strong',k==='pokemon'?'Starting Pokémon':'Starting Megas'));
  const names=ids.map(id=>known.get(id)).filter(Boolean).map(p=>displaySpecies(p.label));group.append(element('p',names.join(', ')));starters.append(group);
 }
}
function renderExpandedRecords(){
 const data=expandedRecords(battleStats),mode=$('records-mode').value,format=$('records-format').value,difficulty=$('records-difficulty').value,facility=$('records-facility').value,region=$('records-region').value,filters={mode,format,difficulty,facility};
 const rows=Object.values(data.battles).filter(r=>matchesRecord(r,filters)),sum=summarizeRecords(rows),box=$('records-summary');box.replaceChildren();
 const scope=mode==='all'||mode==='competitive'?mode:format==='all'?mode:facility==='all'?mode+':'+format:mode+':'+format+':'+facility;
 const streak=data.streaks[scope],showStreak=difficulty==='all'&&(facility==='all'&&(format==='all'||!['all','competitive'].includes(mode))||mode==='frontier'&&format!=='all');
 for(const [label,value] of [['Battles',sum.battles],['Wins',sum.wins],['Losses',sum.losses],['Draws',sum.draws],['Forfeits',sum.forfeits],['Win rate',pct(sum.winRate)],['Longest win streak',showStreak?(streak?.best||0):'—'],['Current win streak',showStreak?(streak?.current||0):'—']]){
  const card=element('div');card.className='hall-stat';card.append(element('strong',String(value)),element('small',label));box.append(card);
 }
 const known=new Map(ownedCatalog(pokemonCollection,catalog).map(p=>[p.id,p])),groups=new Map();
 for(const row of Object.values(data.pokemon)){
  const p=known.get(row.species);if(!p||!matchesRecord(row,filters)||region!=='all'&&dexRegion(dex,p)!==region)continue;
  const g=groups.get(row.species)||{species:row.species,battles:0,wins:0,losses:0,draws:0,forfeits:0,kos:0,fainted:0,dealt:0,received:0,megaUses:0};
  for(const k of Object.keys(g))if(k!=='species')g[k]+=Number(row[k])||0;groups.set(row.species,g);
 }
 const sel=$('records-pokemon'),previous=sel.value;sel.replaceChildren();const all=element('option','All owned Pokémon');all.value='all';sel.append(all);
 for(const [key] of [...groups].sort((a,b)=>known.get(a[0]).label.localeCompare(known.get(b[0]).label))){const o=element('option',displaySpecies(known.get(key).label));o.value=key;sel.append(o);}
 if([...sel.options].some(o=>o.value===previous))sel.value=previous;
 const list=$('records-by-pokemon');list.replaceChildren();
 for(const g of [...groups.values()].filter(g=>sel.value==='all'||sel.value===g.species).sort((a,b)=>b.battles-a.battles)){
  const row=element('div');row.className='stats-row';const info=element('div'),detail=element('div');detail.className='stats-rate';
  info.append(element('strong',displaySpecies(known.get(g.species).label)),element('small',g.battles+' appearances · '+g.wins+' W / '+g.losses+' L / '+g.draws+' D / '+g.forfeits+' F'),element('small',g.kos+' direct KOs · '+g.fainted+' faints · '+g.megaUses+' transformations'));
  detail.append(element('strong',pct(summarizeRecords([g]).winRate)),element('small','Damage dealt '+g.dealt.toFixed(1)+'% HP · received '+g.received.toFixed(1)+'% HP'));row.append(info,detail);list.append(row);
 }
 if(!list.children.length)list.append(element('p','Use your Pokémon in a battle to begin tracking their performance.'));
 const byMode=$('records-by-mode');byMode.replaceChildren();
 for(const m of modes){const r=summarizeRecords(rows.filter(x=>x.mode===m));if(!r.battles)continue;const row=element('div');row.className='stats-row';row.append(element('strong',modeLabel(m)),element('small',r.battles+' battles · '+r.wins+' W / '+r.losses+' L / '+r.draws+' D / '+r.forfeits+' F · '+pct(r.winRate)));byMode.append(row);}
 if(!byMode.children.length)byMode.append(element('p','No battles recorded for this selection.'));
 const best=$('records-bests');best.replaceChildren();
 const add=(label,value)=>{const row=element('div');row.className='stats-row';row.append(element('strong',label),element('small',String(value)));best.append(row);};
 for(const f of ['singles','doubles']){
  if(format!=='all'&&format!==f)continue;
  if(['all','competitive','frontier'].includes(mode))for(const x of facilities){if(facility!=='all'&&facility!==x.id)continue;const r=frontierProgress.records[frontierRecordKey(x.id,f)];if(r?.best)add(x.name+' · '+teamFormatLabel(f),r.best+' best run wins');}
  if(['all','competitive','royale'].includes(mode)&&facility==='all'){const r=royaleProgress[f];add('Royale · '+teamFormatLabel(f),r.cleared+'/26 ranks · '+r.best+' best Infinite streak');}
  if(['all','competitive','pwt'].includes(mode)&&facility==='all')for(const x of pwtDivisions){const r=pwtProgress.records[x.id+':'+f];if(r?.wins)add(x.label+' · '+teamFormatLabel(f),r.wins+' titles');}
 }
 if(['all','competitive','challenge'].includes(mode)&&facility==='all')add('Regional Hall of Fame',(challengeProgress.hall||[]).filter(r=>format==='all'||(r.format||'singles')===format).length+' clears');
 if(!best.children.length)best.append(element('p','No personal bests yet.'));
}
function renderStats(){
 if($('stats').hidden)return;
 const megaFilter=$('stats-mega'),lastMega=megaFilter.value;megaFilter.replaceChildren();for(const [value,label] of [['all','All Megas'],['none','No Mega'],...catalog.filter(p=>p.mega&&ownedBuild(pokemonCollection,p)).map(p=>[p.id,displaySpecies(p.label)])]){const o=element('option',label);o.value=value;megaFilter.append(o);}if([...megaFilter.options].some(o=>o.value===lastMega))megaFilter.value=lastMega;
 renderExpandedRecords();renderAcquisitions();
 renderRegionalStats();
}
function renderRegionalStats(){
 const format=$('stats-format').value,difficulty=$('stats-difficulty').value,mega=$('stats-mega').value;
 const records=competitiveStats(battleStats);
 const base=selectStats(records,{format,difficulty,mega});
 const opponent=$('stats-opponent'),previous=opponent.value;opponent.replaceChildren();const all=element('option','All opponents');all.value='all';opponent.append(all);
 const options=new Map(base.map(r=>[r.opponentKey,r.opponent]));
 for(const [key,label] of [...options].sort((a,b)=>a[1].localeCompare(b[1]))){const o=element('option',label);o.value=key;opponent.append(o);}
 if([...opponent.options].some(o=>o.value===previous))opponent.value=previous;
 const rows=base.filter(r=>opponent.value==='all'||r.opponentKey===opponent.value),sum=aggregateStats(rows),summary=$('stats-summary');summary.replaceChildren();
 for(const [label,value] of [['Recorded battles',sum.battles],['Win rate',pct(sum.winRate)],['Wins / losses',sum.wins+' / '+sum.losses],['Forfeits / draws',sum.forfeits+' / '+sum.draws],['Mega evolution',pct(sum.activationRate)],['Mega survival',pct(sum.survivalRate)],['Avg. Mega damage',decimal(sum.averageDamage)],['Avg. ability activations',decimal(sum.averageActivations)],['Avg. turns',decimal(sum.averageTurns)],...(mega&&mega!=='all'?[['Intended role',format==='all'?'Singles: '+intendedRole(mega,'singles')+' / Doubles: '+intendedRole(mega,'doubles'):intendedRole(mega,format)]]:[]),...roleDisplay(sum.rolePerformance).map(([label,value])=>[label,typeof value==='number'?value.toFixed(2):value??'—'])]){
  const card=element('div');card.className='hall-stat';card.append(element('strong',String(value)),element('small',label));summary.append(card);
 }
 $('stats-status').textContent=statsStorageError?'Browser storage unavailable; export records to retain this session’s results.':rows.length?'':'No recorded battles match these filters.';
 $('stats-export').disabled=!Object.keys(records.rows).length&&!Object.keys(expandedRecords(battleStats).battles).length&&!acquisitionHistory(pokemonCollection).length;
 const renderGroup=(target,groups,name)=>{
  const box=$(target);box.replaceChildren();
  for(const g of groups){const row=element('div');row.className='stats-row';
   const identity=element('div');identity.append(element('strong',name(g.key)),element('small',g.battles+' recorded · '+g.wins+' W / '+g.losses+' L / '+g.forfeits+' F'));
   const rate=element('div');rate.className='stats-rate';rate.append(element('strong',pct(g.winRate)),element('small','Win rate'));
   const bar=element('div');bar.className='stats-bar';const fill=element('i');fill.style.width=(g.winRate||0)+'%';bar.append(fill);rate.append(bar);row.append(identity,rate);box.append(row);
  }
  if(!groups.length)box.append(element('p','No battles recorded for this selection.'));
 };
 renderGroup('stats-by-mega',groupStats(rows,'mega'),statMegaName);
 renderGroup('stats-by-opponent',groupStats(rows,'opponentKey'),key=>options.get(key)||key);
 renderGroup('stats-by-format',groupStats(rows,'format'),teamFormatLabel);
 renderGroup('stats-by-difficulty',groupStats(rows,'difficulty'),key=>key.charAt(0).toUpperCase()+key.slice(1));
}
function calcMember(key){
 const mon=active[key];if(!mon||mon.hp<=0||mon.status==='fnt')return null;
 const side=key.slice(0,2),name=mon.ident.replace(/^p[12][ab]?: /,'');
 const member=partyTracker?.state[side]?.find(p=>p.active&&p.ident?.replace(/^p[12][ab]?: /,'')===name&&id(p.species)===id(mon.species));
 const form=dex.species.get(mon.species);if(!form.exists)return null;
 const effectsAt=effects.state.positions[key]||{};
 return {mon,member,form,level:member?.level||100,types:form.types,hpFraction:mon.hp/mon.max,status:mon.status,boosts:effectsAt.boosts||{},effects:effectsAt.effects||{},turnEffects:effectsAt.turnEffects||{}};
}
function calcSelect(select,choices){
 const old=select.value;select.replaceChildren();
 for(const [value,label] of choices){const o=element('option',label);o.value=value;select.append(o);}
 if(choices.some(([v])=>v===old))select.value=old;
}
function renderDamageCalculator(){
 const panel=$('damage-calculator');if(!panel?.open)return;
 const results=$('damage-calc-results');results.replaceChildren();
 const controls=$('damage-calc-controls');
 if(!session||session.watch||!calcRequest||calcRequest.wait||calcRequest.teamPreview||calcRequest.forceSwitch){
  controls.hidden=true;results.append(element('p','Available during your move-selection turns in Singles and Doubles.'));return;
 }
 const attackers=['p1','p1b'].filter((key,i)=>calcMember(key)&&calcRequest.active?.[i]);
 const defenders=['p2','p2b'].filter(key=>calcMember(key));
 if(!attackers.length||!defenders.length){controls.hidden=true;results.append(element('p','Waiting for active Pokémon.'));return;}
 controls.hidden=false;
 calcSelect($('damage-calc-attacker'),attackers.map(k=>[k,displaySpecies(active[k].species)]));
 calcSelect($('damage-calc-target'),defenders.map(k=>[k,displaySpecies(active[k].species)]));
 const aKey=$('damage-calc-attacker').value,dKey=$('damage-calc-target').value;
 const a=calcMember(aKey),d=calcMember(dKey),index=aKey==='p1b'?1:0,req=calcRequest.active[index];
 const original=session.shinyTeam.find(s=>(s.name||s.species)===a.mon.ident.replace(/^p1[ab]?: /,''));
 const ownStats=a.member?.stats;
 if(!ownStats||!original){results.append(element('p','Exact player stats unavailable for this position.'));return;}
 const ev=k=>Math.max(0,Math.min(252,Number($(k).value)||0));
 const nature=$('damage-calc-nature').value;
 const assumedStats=calculatedStats(dex,d.form,{level:d.level,evs:{hp:ev('damage-calc-hp'),def:ev('damage-calc-def'),spd:ev('damage-calc-spd')},nature});
 const abilitySel=$('damage-calc-ability');
 const revealed=d.member?.publicAbility;
 const knownAbilities=[...new Set(Object.values(d.form.abilities||{}))];
 const assumptionKey=d.mon.ident+'|'+d.form.id+'|'+String(revealed);
 if(abilitySel.dataset.target!==assumptionKey){abilitySel.dataset.target=assumptionKey;abilitySel.replaceChildren();const options=revealed?[[revealed,dex.abilities.get(revealed).name||revealed]]:[['','Unknown — no ability modifier'],...knownAbilities.map(v=>[v,v+' (assumed)'])];calcSelect(abilitySel,options);}
 abilitySel.disabled=!!revealed;
 const def={...d,stats:assumedStats,ability:abilitySel.value,item:d.member?.publicItem||''};
 const attacker={...a,stats:{...ownStats,hp:a.member.maxHP},ability:a.member.ability||original.ability,item:a.member.item??original.item};
 const ctx={weather:effects.state.weather?.key||'',terrain:Object.keys(effects.state.fields).find(k=>k.endsWith('terrain'))||'',gravity:!!effects.state.fields.gravity,screens:effects.state.sides.p2,doubles:session.doubles,spread:session.doubles&&attackers.length+defenders.length>2};
 const mega=megaSuffix(req)?megaFormForSet(dex,catalog,{...original,item:attacker.item,moves:a.member.moves||original.moves}):null;
 const variants=[{label:displaySpecies(a.form.name),mon:attacker}];
 if(mega?.exists&&mega.id!==a.form.id)variants.push({label:displaySpecies(mega.name)+' (if evolved)',mon:{...attacker,types:mega.types,ability:mega.abilities[0],stats:calculatedStats(dex,mega,{...original,level:a.level}),item:attacker.item}});
 const note=element('p','Opponent: level '+d.level+', 31 IVs, '+nature+' nature, '+ev('damage-calc-hp')+' HP / '+ev('damage-calc-def')+' Def / '+ev('damage-calc-spd')+' SpD EVs. '+(d.member?.publicItem==null?'Unknown item ignored.':d.member?.publicItem?'Revealed item: '+dex.items.get(d.member.publicItem).name+'.':'No known held item.'));
 note.className='damage-calc-note';results.append(note);
 for(const variant of variants){
  results.append(element('h3',variant.label));
  for(const move of req.moves||[]){
   const m=dex.moves.get(move.id||move.move);if(m.category==='Status')continue;
   const row=element('div');row.className='damage-calc-row';const name=element('div');name.append(element('strong',m.name),element('small',m.type+' · '+m.category+(move.disabled?' · Unavailable':'')));row.append(name);
   let estimate;try{estimate=estimateDamage(dex,variant.mon,def,m.id,ctx);}catch{estimate={available:false,reason:'Calculation unavailable for this interaction.'};}
   if(!estimate.available){row.append(element('small',estimate.reason));results.append(row);continue;}
   const output=element('div');output.append(element('strong',estimate.min+'–'+estimate.max+' HP ('+estimate.percentMin.toFixed(1)+'–'+estimate.percentMax.toFixed(1)+'%)'),element('small','Estimated KO on hit: '+estimate.ko.toFixed(1)+'% · '+estimate.type+'× type · '+estimate.stab+'× STAB'+(estimate.hits>1?' · '+estimate.hits+' hits':'')+(estimate.critical?' · Guaranteed critical':'')));
   for(const n of estimate.notes)output.append(element('small',n));row.append(output);results.append(row);
  }
 }
}
let viewingReplay=null,replayFrames=[],replayIndex=0,replayTimer=null;
function pauseReplay(){if(replayTimer!==null){clearTimeout(replayTimer);replayTimer=null;}$('replay-play').textContent='Play';}
function renderReplayLibrary(){
 const list=$('replay-list');list.replaceChildren();
 $('replay-count').textContent=replayLibrary.replays.length+' / '+REPLAY_LIMIT+' recent replays'+(replayStorageError?' · Browser storage unavailable; export to keep them.':'');
 if(!replayLibrary.replays.length){list.append(element('p','No recorded battles yet.'));return;}
 for(const replay of replayLibrary.replays){
  const row=element('article');row.className='replay-card';
  row.append(element('strong',replay.p1+' vs '+replay.p2),element('small',new Date(replay.date).toLocaleString()+' · '+(replay.format==='battleroyal'?'Battle Royal':replay.format==='multi'?'Multi':teamFormatLabel(replay.format))+' · '+(replay.mode==='challenge'?'Nuzlocke':replay.mode==='frontier'?'Frontier':replay.mode==='royale'?'Z-A Royale':replay.mode==='pwt'?'PWT':replay.mode==='multi'?'Multi Battle':replay.mode==='battleroyal'?'Battle Royal':replay.mode==='legendary'?'Legendary Boss':replay.mode==='spectate'?'AI vs AI':'Practice')+' · '+replay.outcome+(replay.truncated?' · Partial recording':'')));
  const actions=element('div');actions.className='toolbar';
  actions.append(button('Watch',()=>openReplay(replay)),button('Save to device',()=>downloadText('mega-arena-replay-'+replay.id.replace(/[^a-zA-Z0-9-]/g,'')+'.json',exportReplay(replay),'application/json')),button('Delete',()=>{if(!confirm('Delete this local replay? Exported files will not be affected.'))return;if(viewingReplay?.id===replay.id)closeReplayViewer();replayLibrary=removeReplay(replayLibrary,replay.id);persistReplays();renderReplayLibrary();}));row.append(actions);list.append(row);
 }
}
function closeReplayViewer(){pauseReplay();viewingReplay=null;replayFrames=[];$('replay-viewer').hidden=true;}
function openReplay(replay){pauseReplay();viewingReplay=replay;replayFrames=replayTimeline(replay);replayIndex=0;$('replay-viewer').hidden=false;$('replay-title').textContent=replay.p1+' vs '+replay.p2;$('replay-result').textContent=replay.result+(replay.truncated?' — Recording reached its size limit; some events omitted.':'');$('replay-position').max=String(replayFrames.length-1);renderReplayFrame();$('replay-viewer').scrollIntoView({block:'nearest'});}
function renderReplayFrame(){
 const frame=replayFrames[replayIndex];if(!frame)return;
 $('replay-position').value=String(replayIndex);$('replay-progress').textContent='Turn '+frame.turn+' · Event '+(replayIndex+1)+' / '+replayFrames.length;
 $('replay-prev').disabled=replayIndex===0;$('replay-next').disabled=replayIndex>=replayFrames.length-1;
 const board=$('replay-board');board.replaceChildren();
 for(const key of ['p2','p2b','p1','p1b']){
  if(key.endsWith('b')&&!['doubles','multi','battleroyal'].includes(viewingReplay.format))continue;
  const card=element('div');card.className='replay-slot';const slot=frame.slots[key];
  card.append(element('small',viewingReplay.format==='battleroyal'?({p1:'Player',p1b:'Opponent 2',p2:'Opponent 1',p2b:'Opponent 3'}[key]):(key.startsWith('p1')?'Side 1':'Side 2')+(['doubles','multi'].includes(viewingReplay.format)?(key.endsWith('b')?' · B':' · A'):'')));
  if(slot){const [species,hp,status,shiny]=slot;if(dex.species.get(species).exists)card.append(pokemonImage(species,'replay-sprite',shiny));card.append(element('strong',(shiny?'★ ':'')+displaySpecies(species)));const bar=element('div');bar.className='hp'+(hp<25?' low':'');const fill=element('i');fill.style.width=hp+'%';bar.append(fill);card.append(bar,element('small',hp+'%'+(status?' · '+status.toUpperCase():'')));}else card.append(element('span','Empty'));
  board.append(card);
 }
 $('replay-message').textContent=frame.message||'Field updated';
 const logBox=$('replay-log');logBox.replaceChildren();
 for(const f of replayFrames.slice(Math.max(0,replayIndex-19),replayIndex+1))if(f.message)logBox.append(element('div',f.message));logBox.scrollTop=logBox.scrollHeight;
}
function stepReplay(delta){pauseReplay();replayIndex=Math.max(0,Math.min(replayFrames.length-1,replayIndex+delta));renderReplayFrame();}
function playReplay(){
 if(!viewingReplay)return;if(replayTimer!==null){pauseReplay();return;}
 if(replayIndex===replayFrames.length-1){replayIndex=0;renderReplayFrame();}
 $('replay-play').textContent='Pause';
 const next=()=>{if(replayIndex>=replayFrames.length-1){pauseReplay();return;}replayIndex++;renderReplayFrame();replayTimer=setTimeout(next,Number($('replay-speed').value)||350);};
 replayTimer=setTimeout(next,Number($('replay-speed').value)||350);
}
function initReplays(){
 const dialog=$('replay-dialog');$('open-replays').onclick=()=>{renderReplayLibrary();dialog.showModal();};$('close-replays').onclick=()=>dialog.close();dialog.addEventListener('close',closeReplayViewer);
 $('replay-play').onclick=playReplay;$('replay-prev').onclick=()=>stepReplay(-1);$('replay-next').onclick=()=>stepReplay(1);$('replay-position').oninput=()=>{pauseReplay();replayIndex=Number($('replay-position').value);renderReplayFrame();};
 $('replay-import').onchange=async()=>{const input=$('replay-import'),file=input.files?.[0];input.value='';if(!file)return;try{if(file.size>(MAX_REPLAY_CHARS+4096)*4)throw Error('Replay file is too large.');const replay=parseReplay(await file.text());if(!dialog.open)return;openReplay(replay);$('replay-status').textContent='Imported for viewing only; your five saved replays are unchanged.';}catch(e){$('replay-status').textContent=e.message;}};
 renderReplayLibrary();
}
function initDamageCalculator(){
 $('damage-calculator').addEventListener('toggle',renderDamageCalculator);
 for(const k of ['damage-calc-attacker','damage-calc-target','damage-calc-hp','damage-calc-def','damage-calc-spd','damage-calc-nature','damage-calc-ability'])$(k).addEventListener('change',renderDamageCalculator);
}
function initStats(){
 for(const k of ['acquisition-kind','acquisition-order'])$(k).onchange=renderAcquisitions;
 for(const k of ['records-mode','records-format','records-difficulty','records-region','records-facility','records-pokemon'])$(k).onchange=renderExpandedRecords;
 for(const key of ['stats-format','stats-difficulty','stats-mega','stats-opponent'])$(key).onchange=renderRegionalStats;
 $('stats-export').onclick=()=>downloadText('mega-arena-statistics.json',JSON.stringify({...competitiveStats(battleStats),acquisitionHistory:acquisitionHistory(pokemonCollection)},null,2),'application/json');
}
let achievementRows=null;
function dailyContext(){const modes=['practice','frontier','royale'];const count=unlockedTrainerCount(challengeProgress,frontierProgress,royaleProgress,pwtProgress);if(count>=7)modes.push('pwt');if(count>=3)modes.push('multi','battleroyal');if(legendaryBosses.some(b=>legendaryForms(catalog,b.id).base&&legendaryGate(b.id,legendaryContext()).unlocked))modes.push('legendary');if(regions.some(r=>regionalMegaReadiness(r.id,catalog).unlocked))modes.push('challenge');return dailyEligibility(dex,[...personalBuilds('singles'),...personalBuilds('doubles')],pokemonCollection,modes);}
function dailyState(){const now=new Date(),old=shinyCollection.daily;if(validDaily(old)&&old.day>=dailyDay(now))return old;const next=currentDaily(old,now,dailyContext());if(next!==shinyCollection.daily){try{arenaStorage.setItem(SHINY_STORAGE_KEY,JSON.stringify({...shinyCollection,daily:next}));shinyCollection.daily=next;}catch{$('daily-status').textContent='Browser storage unavailable; daily progress may not persist.';}}return next;}
function renderDaily(){
 const panel=$('daily-tasks');if(!panel||!catalog)return;
 const d=dailyState(),tasks=dailyTasks(d.day,d.tasks);panel.replaceChildren();
 for(const [i,t] of tasks.entries()){const row=element('article');row.className='achievement-card'+(d.counts[i]===t.target?' achievement-earned':'');const progress=element('progress');progress.max=t.target;progress.value=d.counts[i];progress.setAttribute('aria-label',t.label+' progress');row.append(element('small',t.tier),element('strong',t.label),progress,element('small',d.counts[i]+' / '+t.target+(d.counts[i]===t.target?' · Completed':' · 1 shiny credit')));panel.append(row);}
 $('daily-date').textContent=d.day+' · Resets daily at 00:00 UTC';$('daily-credits').textContent=d.credits+' shiny credit'+(d.credits===1?'':'s');const choices=dailyShinyChoices(catalog,pokemonCollection,shinyCollection);$('daily-claim').disabled=!d.credits||!choices.length||!!session;
}
function initDaily(){ $('daily-claim').onclick=()=>{try{if(session)throw Error('Finish the current battle first.');dailyState();const choices=dailyShinyChoices(catalog,pokemonCollection,shinyCollection);if(!choices.length)throw Error('All owned Pokémon already have their shiny unlocked.');const selected=choices[Math.floor(Math.random()*choices.length)],key=selected.id,next=redeemDailyShiny(shinyCollection,catalog,pokemonCollection,key);arenaStorage.setItem(SHINY_STORAGE_KEY,JSON.stringify(next));shinyCollection.unlocked=next.unlocked;shinyCollection.daily=next.daily;$('daily-status').textContent='Shiny '+displaySpecies(dex.species.get(key).name)+' unlocked!';revealRandomUnlock(selected,false,true);renderTeamSlots();refreshAchievements();renderDaily();}catch(e){$('daily-status').textContent=e.message;}};renderDaily();}
function awardDaily(outcome){if(!session||session.watch||outcome!=='win')return;const old=dailyState(),next=recordDailyWin(old,{outcome,format:session.doubles?'doubles':'singles',mode:session.challenge?'challenge':session.frontier?'frontier':session.royale?(session.royale.legendary?'legendary':session.royale.pwt?'pwt':'royale'):'practice',metrics:session.daily?.summary()});shinyCollection.daily=next;persistShinies();if(next.credits>old.credits)$('daily-status').textContent='Daily challenge completed: '+(next.credits-old.credits)+' shiny credit(s) earned.';}
let achievementPage=0;
function renderAchievements(){
 if(!achievementRows||$('achievements').hidden)return;
 const list=$('achievement-list'),status=$('achievement-filter').value,category=$('achievement-category').value;
 const earned=achievementRows.filter(a=>a.earned).length;
 $('achievement-count').textContent=earned+' / '+achievementRows.length+' earned';
 $('achievement-total').max=achievementRows.length;$('achievement-total').value=earned;
 const pending=new Map(pendingRewards(pokemonCollection,challengeProgress,frontierProgress,achievementRows,royaleProgress,pwtProgress,catalog).map(r=>[r.key,r]));
 const query=$('achievement-search').value.trim().toLowerCase();
 const filtered=achievementRows.filter(a=>(category==='all'||a.category===category)&&(status==='all'||(status==='earned')===a.earned)&&(!query||(a.name+' '+a.description+' '+a.category).toLowerCase().includes(query)));
 // Keep each individual category browsable, but paginate the long combined list.
 const size=category==='all'?24:Math.max(1,filtered.length),pages=Math.max(1,Math.ceil(filtered.length/size));
 achievementPage=Math.min(achievementPage,pages-1);
 $('achievement-pagination').hidden=pages===1;
 $('achievement-page-label').textContent='Page '+(achievementPage+1)+' / '+pages+' · '+filtered.length+' achievements';
 $('achievement-prev').disabled=achievementPage===0;$('achievement-next').disabled=achievementPage+1>=pages;
 list.replaceChildren();
 for(const a of filtered.slice(achievementPage*size,(achievementPage+1)*size)){
  const card=element('article');card.className='achievement-card'+(a.earned?' achievement-earned':'');card.dataset.achievement=a.id;card.dataset.earned=String(a.earned);
  const head=element('div');head.className='achievement-head';head.append(element('strong',a.name),element('small',a.earned?'Earned':'Locked'));card.append(head,element('small',a.category),element('p',a.description));
  const reward=achievementReward(a.id);
  if(reward){
   const remaining=pending.get('achievement:'+a.id)||{pokemon:0,megas:0};
   const available=remaining.pokemon||remaining.megas;
   const summary=element('small',achievementRewardLabel(reward)+' · '+reward.tier+(a.earned?(available?' · Available: '+achievementRewardLabel(remaining):' · Claimed'):''));summary.className='achievement-reward';card.append(summary);
   if(a.earned&&available){const b=button('Claim reward',()=>{openRewards();$('collection-source').value='achievement:'+a.id;$('collection-kind').value=remaining.pokemon?'pokemon':'megas';renderCollection();},!!session);card.append(b);}
  }else if(a.id.startsWith('specialized-'))card.append(element('small','Counts toward collective league milestones.'));
  const progress=element('progress');progress.max=a.target;progress.value=a.current;progress.setAttribute('aria-label',a.name+' progress');const line=element('div');line.className='achievement-progress';line.append(progress,element('small',a.current+' / '+a.target));card.append(line);list.append(card);
 }
 if(!filtered.length)list.append(element('p','No achievements match these filters.'));
}
function refreshAchievements(){
 // During startup there is no previous achievement snapshot; never announce
 // a mass unlock just because a legacy save is opened for the first time.
 if(!achievementRows)return;
 try{
  const old=new Set(achievementRows.filter(a=>a.earned).map(a=>a.id));
  achievementRows=achievements(challengeProgress,battleStats,shinyCollection,battleFeatProgress,frontierProgress,royaleProgress,pwtProgress);
  const unlocked=achievementRows.filter(a=>a.earned&&!old.has(a.id));
  if(unlocked.length){$('achievement-notice').hidden=false;$('achievement-message').textContent='Achievement unlocked: '+unlocked.map(a=>a.name).join(', ')+(unlocked.some(a=>achievementReward(a.id))?' · Collection rewards available.':'');}
  renderAchievements();renderCollection();
 }catch(e){console.error('Achievements:',e);}
}
function initAchievements(){
 achievementRows=achievements(challengeProgress,battleStats,shinyCollection,battleFeatProgress,frontierProgress,royaleProgress,pwtProgress);
 const migrated=grandfatherRewards(pokemonCollection,achievementRows,pwtProgress);if(migrated!==pokemonCollection){pokemonCollection=migrated;try{arenaStorage.setItem(COLLECTION_KEY,JSON.stringify(migrated));}catch(e){console.error('Collection migration:',e);}}
 const resetPage=()=>{achievementPage=0;renderAchievements();};
 $('achievement-filter').onchange=resetPage;$('achievement-category').onchange=resetPage;$('achievement-search').oninput=resetPage;
 for(const [key,delta] of [['achievement-prev',-1],['achievement-next',1]])$(key).onclick=()=>{achievementPage+=delta;renderAchievements();$('achievement-panel').scrollIntoView({block:'start'});};
 $('achievement-dismiss').onclick=()=>{$('achievement-notice').hidden=true;};
 $('achievement-view').onclick=()=>{openTab('achievements');$('achievement-panel').open=true;$('achievement-panel').scrollIntoView({block:'start'});$('achievement-notice').hidden=true;};
}
function openRewards(){
 if(multiLive)return;
 openTab('teams');
 const panel=$('collection-panel');
 panel.open=true;
 renderCollection();
 showSection(panel.querySelector('summary'));
}
function renderCollection(){
 const box=$('collection-panel');if(!box)return;
 const regular=catalog.filter(p=>!p.mega),megas=catalog.filter(p=>p.mega),owned=ownedCatalog(pokemonCollection,catalog);
 $('collection-count').textContent=owned.filter(p=>!p.mega).length+' / '+regular.length+' Pokémon · '+owned.filter(p=>p.mega).length+' / '+megas.length+' Megas';
 const pending=pendingRewards(pokemonCollection,challengeProgress,frontierProgress,achievementRows||[],royaleProgress,pwtProgress,catalog),select=$('collection-source'),old=select.value;
 select.replaceChildren();
 for(const r of pending){const o=element('option',r.label+' · '+r.pokemon+' Pokémon / '+r.megas+' Mega rewards');o.value=r.key;select.append(o);}
 if([...select.options].some(o=>o.value===old))select.value=old;
 const totals=pending.reduce((v,r)=>[v[0]+r.pokemon,v[1]+r.megas],[0,0]);
 $('collection-pending').textContent=totals[0]||totals[1]?totals[0]+' Pokémon and '+totals[1]+' Mega unlocks available':'No rewards to claim yet. Win challenges to earn unlocks.';
 $('reward-wallet-pokemon').textContent=totals[0];$('reward-wallet-megas').textContent=totals[1];
 $('collection-redeem').hidden=!pending.length;
 const r=pending.find(x=>x.key===select.value),kind=$('collection-kind').value,choice=$('collection-choice'),previous=choice.value;
 choice.replaceChildren();$('collection-claim').disabled=true;
 if(r){
  const options=rewardChoices(catalog,pokemonCollection,r,kind);
  if(!r.exclusive){const rand=element('option','Random locked '+(kind==='megas'?'Mega / Primal':'Pokémon')+' ('+options.random.length+' remaining)');rand.value='random';choice.append(rand);}
  for(const p of options.drafted){const o=element('option',displaySpecies(p.label)+(r.exclusive?' — signature reward':r.key.startsWith('achievement:')?' — achievement Pokémon':' — team member'));o.value=p.id;choice.append(o);}
  if([...choice.options].some(o=>o.value===previous))choice.value=previous;
  $('collection-claim').disabled=!r[kind]||!options.random.length;
  $('collection-reward-note').textContent=r[kind]&&!options.random.length?(kind==='megas'?'No eligible Mega: unlock its base Pokémon first. Unspent credits are retained.':'All regular forms are unlocked.'):r[kind]?r.exclusive?'Claim an eligible signature boss reward.':kind==='megas'?'Unlock a random locked Mega or Primal whose regular Pokémon you already own.':'Unlock a random locked Pokémon.':'No rewards of this type remain for this source.';
 }
 if(!$('dex').hidden)filterRoster();
}
function revealRandomUnlock(selected,baseWasLocked,shiny=false){
 const dialog=$('unlock-reveal'),label=displaySpecies(selected.label);
 $('unlock-reveal-title').textContent=shiny?'Shiny unlocked!':selected.mega?'Mega / Primal unlocked!':'Pokémon unlocked!';
 $('unlock-reveal-name').textContent=shiny?'Shiny '+label:label;
 const sprite=pokemonImage(selected.label,'unlock-reveal-sprite',shiny);
 const img=sprite.querySelector('img');img.loading='eager';img.alt=shiny?'Shiny '+label:label;
 $('unlock-reveal-art').replaceChildren(sprite);
 $('unlock-reveal-note').textContent=shiny?'Added to your shiny collection.':baseWasLocked?'Also unlocked: '+displaySpecies(selected.set.species)+'.':'Added to your Pokémon collection.';
 if(!dialog.open)dialog.showModal();
}
function initCollection(){
 $('unlock-reveal-close').onclick=()=>$('unlock-reveal').close();
 for(const key of ['collection-source','collection-kind'])$(key).onchange=renderCollection;
 $('collection-browse').onclick=()=>openTab('dex');
 $('collection-claim').onclick=()=>{try{
  if(session)throw Error('Finish the current battle before claiming rewards.');
  const key=$('collection-source').value,kind=$('collection-kind').value,choice=$('collection-choice').value;
  const result=redeemReward(catalog,pokemonCollection,challengeProgress,key,kind,choice,Math.random,frontierProgress,achievementRows||[],royaleProgress,pwtProgress);
  try{arenaStorage.setItem(COLLECTION_KEY,JSON.stringify(result.collection));}catch{throw Error('Browser storage unavailable; reward not spent.');}
  const baseWasLocked=result.selected.mega&&!pokemonCollection.pokemon.includes(regularUnlockId(result.selected.set.species));
  pokemonCollection=result.collection;
  $('collection-status').textContent=displaySpecies(result.selected.label)+' unlocked!';
  if(choice==='random')revealRandomUnlock(result.selected,baseWasLocked);
  updatePicker();renderTeamSlots();refreshBattleSources();renderCollection();renderAchievements();renderDaily();renderChallenge();
 }catch(e){$('collection-status').textContent=e.message;}};
 $('collection-from-hall').onclick=openRewards;
 renderCollection();
}
function frontierBuilds(format){return format==='doubles'?doubleBuilds():catalog;}
function saveFrontier(next){
 frontierProgress=next;
 try{arenaStorage.setItem(FRONTIER_KEY,JSON.stringify(next));frontierStorageError=false;}catch{frontierStorageError=true;}
 try{renderFrontier();refreshAchievements();}catch(e){console.error('Frontier secondary view:',e);}
}
function renderFrontierExchange(){
 const run=frontierProgress.run,box=$('frontier-exchange'),out=$('frontier-exchange-out'),incoming=$('frontier-exchange-in'),preview=$('frontier-exchange-preview'),confirm=$('frontier-exchange-confirm');
 box.hidden=run?.status!=='exchange';if(box.hidden)return;
 const builds=frontierBuilds(run.format),options=frontierExchangeChoices(Dex,dex,builds,run),oldOut=out.value,oldIn=incoming.value;
 const label=set=>displaySpecies(requiredBuild(dex,builds,set)?.label||set.species);
 out.replaceChildren();incoming.replaceChildren();preview.replaceChildren();
 for(const i of new Set(options.map(o=>o.outgoing))){const o=element('option',label(run.team[i]));o.value=String(i);out.append(o);}
 if([...out.options].some(o=>o.value===oldOut))out.value=oldOut;
 for(const o of options.filter(x=>String(x.outgoing)===out.value)){const option=element('option',label(run.exchange.opponent[o.incoming]));option.value=String(o.incoming);incoming.append(option);}
 if([...incoming.options].some(o=>o.value===oldIn))incoming.value=oldIn;
 out.disabled=incoming.disabled=!!session||!options.length;confirm.disabled=!!session||!options.length;$('frontier-exchange-skip').disabled=!!session;
 if(!options.length){preview.append(element('p','No legal exchange is available. Keep your current team to continue.'));return;}
 for(const [heading,set] of [['Return',run.team[Number(out.value)]],['Receive',run.exchange.opponent[Number(incoming.value)]]]){
  const p=requiredBuild(dex,builds,set),card=element('details');card.append(element('summary',heading+': '+label(set)),describeSet(set,p?.megaAbility));preview.append(card);
 }
}
function renderDomeBracket(){
 const run=frontierProgress.run,box=$('dome-bracket');box.hidden=run?.facility!=='dome'||$('frontier-facility').value!=='dome';box.replaceChildren();if(box.hidden)return;
 const b=domeBracket(run);
 box.append(element('h3','Tournament '+b.tournament+' of 4'),element('p',run.status==='complete'?'Tournament champion — Gold Symbol earned.':run.status==='failed'?'Eliminated in '+b.rounds[b.round-1].name+'.':'Next round: '+b.rounds[b.round-1].name+(b.opponent==null?'':' · '+domeEntrantName(b.opponent))));
 const grid=element('div');grid.className='collection-grid';
 for(const [i,round] of b.rounds.entries()){
  const panel=element('div');panel.className='panel';panel.append(element('strong',round.name));
  if(!round.matches.length)panel.append(element('p','Awaiting previous round'));
  for(const m of round.matches){const row=element('p'),name=n=>domeEntrantName(n)+(m.winner===n?' (won)':'');row.textContent=name(m.a)+' vs '+name(m.b);if(m.a===0||m.b===0)row.className='eyebrow';panel.append(row);}
  grid.append(panel);
 }
 box.append(grid);
 if(run.status==='ready'&&b.opponent!=null){const builds=frontierBuilds(run.format),team=frontierOpponentTeam(Dex,dex,builds,run);const preview=element('details');preview.append(element('summary','Scout next opponent: '+frontierOpponentName(run)));for(const set of team){const p=requiredBuild(dex,builds,set);const row=element('div');row.className='frontier-mon';row.append(pokemonImage(p?.label||set.species,'pokemon-thumb'),element('strong',displaySpecies(p?.label||set.species)));preview.append(row);}box.append(preview);}
}
function renderPikeRooms(){
 const run=frontierProgress.run,box=$('pike-rooms');box.replaceChildren();
 box.hidden=run?.facility!=='pike'||$('frontier-facility').value!=='pike'||!['room','ready','battle'].includes(run.status);if(box.hidden)return;
 if(frontierBrain(run)){box.append(element('h3','Pike Queen Lucy awaits'),element('p','Symbol battles have no room modifier.'));return;}
 if(run.status==='room'){
  box.append(element('h3','Choose a door'),element('p','The attendant offers a hint for each room. Similar hints can lead to different outcomes.'));
  const grid=element('div');grid.className='collection-grid';
  for(const [i,room] of pikeRoomChoices(run).entries()){
   const card=element('div');card.className='panel';card.append(element('strong','Door '+(i+1)),element('p',room.hint),button('Enter door '+(i+1),()=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(choosePikeDoor(frontierProgress,i));}catch(e){$('frontier-status').textContent=e.message;}},!!session));grid.append(card);
  }
  box.append(grid);return;
 }
 const room=pikeRoom(run);if(room)box.append(element('h3',room.name),element('p',room.description));
}
function renderPyramid(){
 const run=frontierProgress.run,box=$('pyramid-explore');box.replaceChildren();box.hidden=run?.facility!=='pyramid'||$('frontier-facility').value!=='pyramid';if(box.hidden)return;
 const q=run.pyramid,tiles=pyramidFloor(run),neighbors=pyramidNeighbors(run);
 box.append(element('h3','Floor '+Math.min(14,run.wins+1)+' of 14'),element('p',q.notice),element('p','Healing supplies: '+q.supplies+' / 4 · HP and status carry over; supplies heal HP and cure status.'));
 const grid=element('div');grid.className='pyramid-grid';
 const names={start:'Entrance',exit:'Stairs',clear:'Passage',cache:'Supply cache',trap:'Trap'};
 for(let i=0;i<tiles.length;i++){
  const visited=q.visited.includes(i),label=q.position===i?'You are here':visited?names[tiles[i]]:i===8?'Stairs':'Unknown';
  const tile=button(label,()=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(movePyramid(frontierProgress,i));}catch(e){$('frontier-status').textContent=e.message;}},!!session||!neighbors.includes(i));tile.dataset.pyramidTile=String(i);tile.dataset.visited=String(visited);tile.dataset.current=String(q.position===i);grid.append(tile);
 }
 box.append(grid);
 const health=element('div');health.className='pyramid-health';
 for(const [i,set] of run.team.entries()){
  const row=element('div');row.className='frontier-record';row.append(element('strong',displaySpecies(set.species)),element('small',q.hp[i]===0?'Fainted':q.hp[i]+'% HP'+(q.conditions?.[i]?' · '+carriedStatusLabel(q.conditions[i]):'')),button(q.hp[i]===0?'Revive to 50%':q.hp[i]===100?'Cure status':'Heal +50%',()=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(usePyramidSupply(frontierProgress,i));}catch(e){$('frontier-status').textContent=e.message;}},!!session||!['explore','ready'].includes(run.status)||!q.supplies||q.hp[i]>=100&&!q.conditions?.[i]));health.append(row);
 }
 box.append(health);
}
function renderArcade(){
 const run=frontierProgress.run,box=$('arcade-roulette');box.replaceChildren();
 box.hidden=run?.facility!=='arcade'||$('frontier-facility').value!=='arcade'||!['roulette','ready','battle'].includes(run.status);if(box.hidden)return;
 const selected=arcadeEvent(run);
 box.append(element('h3','Arcade roulette'),element('p',selected?selected.description:'Spin once to determine the modifier for the next battle.'));
 const grid=element('div');grid.className='arcade-grid';
 for(const event of arcadeEvents){
  const tile=element('div',event.name);tile.className='arcade-tile'+(selected?.id===event.id?' arcade-selected':'');tile.dataset.arcadeEvent=event.id;grid.append(tile);
 }
 box.append(grid);
 if(!selected)box.append(button('Spin roulette',()=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(spinArcade(frontierProgress));}catch(e){$('frontier-status').textContent=e.message;}},!!session));
 else box.append(element('strong','Result: '+selected.name));
}
function renderCastle(){
 const run=frontierProgress.run,box=$('castle-services');box.replaceChildren();
 box.hidden=run?.facility!=='castle'||$('frontier-facility').value!=='castle';if(box.hidden)return;
 const q=run.castle,available=!session&&run.status==='ready';
 box.append(element('h3','Castle services'),element('strong',q.cp+' CP available'),element('p',(q.lastEarned?'Last victory: +'+q.lastEarned+' CP. ':'')+'HP and status carry over. Healing cures status. PP and held items reset between battles.'));
 const purchase=(service,index)=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(castlePurchase(frontierProgress,service,index));}catch(e){$('frontier-status').textContent=e.message;}};
 const health=element('div');health.className='pyramid-health';
 for(const [i,set] of run.team.entries()){
  const hp=q.hp[i],service=hp===0?'revive':'heal',row=element('div');row.className='frontier-record';
  row.append(element('strong',displaySpecies(set.species)),element('small',hp===0?'Fainted':hp+'% HP'+(q.conditions?.[i]?' · '+carriedStatusLabel(q.conditions[i]):'')),button(hp===0?'Revive to 50% · 10 CP':hp===100?'Cure status · 5 CP':'Heal +50% · 5 CP',()=>purchase(service,i),!available||hp===100&&!q.conditions?.[i]||q.cp<CASTLE_COSTS[service]));health.append(row);
 }
 box.append(health);
 if(available||run.status==='battle'){
  if(!q.scouted)box.append(button('Scout opponent · 4 CP',()=>purchase('scout'),!available||q.cp<CASTLE_COSTS.scout));
  else{
   const builds=frontierBuilds(run.format),team=frontierOpponentTeam(Dex,dex,builds,run),preview=element('details');preview.open=true;preview.append(element('summary','Scouted opponent: '+frontierOpponentName(run)));
   for(const set of team){const p=requiredBuild(dex,builds,set),row=element('div');row.className='panel';row.append(element('strong',displaySpecies(p?.label||set.species)),describeSet(set,p?.megaAbility));preview.append(row);}box.append(preview);
  }
 }
}
function renderBattleHall(){
 const run=frontierProgress.run,box=$('battle-hall-types');box.replaceChildren();
 box.hidden=run?.facility!=='hall'||$('frontier-facility').value!=='hall';if(box.hidden)return;
 box.append(element('h3','Type challenges'),element('p',run.hallCleared.length+' / 18 types cleared'+(frontierBrain(run)?' · Hall Matron Argenta awaits.':run.hallType?' · Selected: '+run.hallType:'.')));
 const grid=element('div');grid.className='arcade-grid';
 for(const type of hallTypes){
  const done=run.hallCleared.includes(type),selected=run.hallType===type,tile=button(type+(done?' · Cleared':selected?' · Selected':''),()=>{try{if(session)throw Error('Finish the current battle.');saveFrontier(chooseHallType(frontierProgress,type));}catch(e){$('frontier-status').textContent=e.message;}},!!session||run.status!=='halltype'||done);
  tile.dataset.hallType=type;tile.className='arcade-tile'+(selected?' arcade-selected':'');tile.style.borderColor=typeColors[type]||'';grid.append(tile);
 }
 box.append(grid);
}
// Read-only progression meters: never change the underlying run or reward state.
function modeMeter(key,value,total){
 const meter=$(key);meter.max=Math.max(1,total);meter.value=Math.max(0,Math.min(value,meter.max));
}
function renderFrontier(){
 const run=frontierProgress.run,live=frontierActive(frontierProgress),busy=!!session;
 if(live){$('frontier-facility').value=run.facility;$('frontier-format').value=run.format;}
 const facility=$('frontier-facility').value;if(facility==='hall')$('frontier-format').value='singles';const format=$('frontier-format').value;
 const descriptor=frontierFacility(facility);
 $('frontier-description').textContent=descriptor.description+' '+frontierSize(format,facility)+' Pokémon per team, '+(facility==='hall'?'Mega/Primal optional':'one Mega/Primal slot')+', level 100. Silver at '+frontierThresholds(facility).silver+' wins, Gold at '+frontierThresholds(facility).gold+'.';
 $('frontier-facility').disabled=live||busy;$('frontier-format').disabled=live||busy||facility==='hall';
 $('frontier-team-source-label').hidden=facility==='factory'||live;
 const source=$('frontier-team-source'),previous=source.value;
 source.replaceChildren();const current=element('option','Current team');current.value='current';source.append(current);
 for(const t of teamsFor(teamLibrary,format)){const o=element('option',t.name);o.value=t.id;source.append(o);}
 if([...source.options].some(o=>o.value===previous))source.value=previous;
 $('frontier-start').disabled=live||busy;
 $('frontier-abandon').hidden=!live;$('frontier-abandon').disabled=busy||run?.status==='battle';
 $('frontier-next').hidden=run?.status!=='ready';$('frontier-next').disabled=busy||run?.facility==='pyramid'&&pyramidSurvivors(run).length<minimumSurvivors(run.format)||run?.facility==='castle'&&!castleSurvivors(run).length;
 const gold=frontierThresholds(run?.facility||facility).gold;
 $('frontier-progress').max=gold;$('frontier-progress').value=run?.wins||0;
 $('frontier-count').textContent=(run?.wins||0)+' / '+gold+' consecutive wins';
 const brain=frontierBrain(run);
 const message=run?({choose:'Choose one rental team.',ready:(run.facility==='pyramid'?(pyramidSurvivors(run).length<minimumSurvivors(run.format)?'Revive a teammate or return to explore for supplies. Next battle ':'Staircase reached. Next battle '):run.facility==='castle'?'Manage Castle Points. Next battle ':'Team restored. Next battle ')+(run.wins+1)+' of '+gold+' · '+frontierDifficulty(run)+' AI.'+(brain?' Frontier Brain: '+brain.name+' · '+(brain.rank==='silver'?'Silver':'Gold')+' Symbol.':''),explore:'Explore the floor and reach the staircase.',room:'Choose a door to discover your next encounter.',halltype:'Choose an uncleared Pokémon type.',roulette:'Spin the roulette before battle '+(run.wins+1)+' of '+gold+(brain?' · Frontier Brain: '+brain.name+'.':'.'),exchange:'Victory! Choose an optional rental exchange before the next battle.',battle:'Frontier battle in progress.',failed:run.reason||'Streak ended.',complete:'Gold threshold cleared. Start another streak to improve other records.'}[run.status]||''):'Choose a facility and begin a streak.';
 $('frontier-status').textContent=message+(frontierStorageError?' Browser storage is unavailable; export a backup to preserve progress.':'');
 const offers=$('frontier-offers');offers.replaceChildren();offers.hidden=run?.status!=='choose';
 if(run?.status==='choose')for(const [i,team] of run.offers.entries()){
  const card=element('article');card.className='panel';card.append(element('strong','Rental team '+(i+1)),element('p',team.map(set=>displaySpecies(requiredBuild(dex,frontierBuilds(run.format),set)?.label||set.species)).join(' · ')));
  card.append(button('Choose rental team',()=>{try{if(session)throw Error('Finish the current battle.');const next=chooseRental(frontierProgress,dex,frontierBuilds(run.format),i);requireValidTeam(Dex,dex,next.run.team);saveFrontier(next);}catch(e){$('frontier-status').textContent=e.message;}},busy));offers.append(card);
 }
 const lineup=$('frontier-team');lineup.replaceChildren();if(run?.team)for(const set of run.team){
  const p=requiredBuild(dex,frontierBuilds(run.format),set),label=p?.label||set.species,card=element('div');card.className='frontier-mon';
  card.append(pokemonImage(label,'pokemon-thumb',collectionShiny(set.species)),element('strong',displaySpecies(label)));if(run.facility==='palace'){const nature=set.nature||'Serious',w=palaceWeights(nature,1),low=palaceWeights(nature,.49);card.append(element('small',nature+' · A/D/S '+w.join('/')+' → '+low.join('/')+' below 50% HP'));}lineup.append(card);
 }
 renderFrontierExchange();renderDomeBracket();renderPikeRooms();renderPyramid();renderArcade();renderCastle();renderBattleHall();
 const records=$('frontier-records');records.replaceChildren();
 for(const f of facilities)for(const mode of frontierFormatsFor(f.id)){
  const record=frontierProgress.records[frontierRecordKey(f.id,mode)],row=element('div');row.className='frontier-record';row.dataset.tier=record?.gold?'gold':record?.silver?'silver':'locked';
  row.append(element('strong',f.name+' · '+teamFormatLabel(mode)),element('small','Best: '+(record?.best||0)+' / '+frontierThresholds(f.id).gold),element('span',(record?.silver?'Silver earned':'Silver locked')+' · '+(record?.gold?'Gold earned':'Gold locked')));records.append(row);
 }
 const symbolTotal=facilities.reduce((sum,f)=>sum+frontierFormatsFor(f.id).length*2,0),symbols=frontierSymbolCount(frontierProgress);$('frontier-symbol-count').textContent=symbols+' / '+symbolTotal+' symbols';modeMeter('frontier-symbol-meter',symbols,symbolTotal);
 $('frontier-battle').hidden=!session?.frontier&&!pendingFrontier;
 $('frontier-battle-label').textContent=run?frontierFacility(run.facility)?.name+' · '+teamFormatLabel(run.format)+' · '+run.wins+'/'+frontierThresholds(run.facility).gold+' wins':'';
}
function renderPwt(){
 const r=pwtProgress.run,live=pwtActive(pwtProgress),busy=!!session;
 const format=$('pwt-format'),division=$('pwt-division');
 if(live){format.value=r.format;division.value=r.division;}
 const f=format.value,d=division.value,allowed=pwtUnlocked(pwtProgress,d,f,frontierProgress,royaleProgress,challengeProgress);
 const sel=$('pwt-team-source'),prev=sel.value;sel.replaceChildren();const current=element('option','Current team');current.value='current';sel.append(current);
 for(const team of teamsFor(teamLibrary,f)){const o=element('option',team.name);o.value=team.id;sel.append(o);}
 if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;
 format.disabled=division.disabled=sel.disabled=busy||live;
 $('pwt-start').disabled=busy||live||!allowed;$('pwt-next').hidden=r?.status!=='ready';$('pwt-next').disabled=busy;$('pwt-abandon').hidden=!live;$('pwt-abandon').disabled=busy;
 const record=pwtProgress.records[d+':'+f];$('pwt-progress').textContent=(live?'Round '+(r.round+1)+'/3':r?.status==='complete'?'Last tournament won':r?.status==='failed'?'Last tournament ended':'No active tournament')+' · '+(record?.wins||0)+' World Masters championships';
 const defeated=unlockedTrainerCount(challengeProgress,frontierProgress,royaleProgress,pwtProgress);$('pwt-unlock').textContent=defeated+' trainers defeated · '+(allowed?'World Masters unlocked.':'Defeat at least seven trainers to unlock World Masters.');modeMeter('pwt-unlock-meter',defeated,7);modeMeter('pwt-round-meter',r?.round||0,3);
 const bracket=$('pwt-bracket');bracket.replaceChildren();
 if(r){const b=pwtBracket(r);for(let i=0;i<3;i++){const box=element('div');box.className='panel';box.dataset.roundState=i<r.round?'cleared':i===r.round&&live?'current':'locked';box.append(element('strong',['Quarterfinal','Semifinal','Final'][i]));if(!b.rounds[i].length)box.append(element('p','To be decided'));for(const match of b.rounds[i])box.append(element('p',pwtName(match.a)+' vs '+pwtName(match.b)+(match.winner?' · Winner: '+pwtName(match.winner):'')));bracket.append(box);}}
 $('pwt-opponent').textContent='';$('pwt-portrait').hidden=true;
 if(r?.status==='ready'){const e=pwtEncounter(pwtProgress),t=e.trainer;setTrainerPortrait($('pwt-portrait'),t);$('pwt-opponent').textContent=t.role+' '+t.name+' · Ace: '+(trainerAceMega(t,frontierBuilds(f))!=='none'?'Mega ':'')+t.ace;}

 $('pwt-battle').hidden=!(session?.royale?.pwt||pendingRoyale?.pwt);
 $('pwt-battle-label').textContent='PWT · '+(r?pwtDivisions.find(x=>x.id===r.division).label:'')+' · '+teamFormatLabel(r?.format||f)+' · Round '+(Math.min(3,(r?.round||0)+1))+'/3';
 if(pwtStorageError)$('pwt-status').textContent='Progress could not be saved.';
}
function savePwt(next){pwtProgress=next;try{arenaStorage.setItem(PWT_KEY,JSON.stringify(next));pwtStorageError=false;}catch{pwtStorageError=true;}renderPwt();refreshAchievements();}
let multiLive=null,multiField={},multiTurn=0,multiMega=false,fourMode='multi',royalRows=[];
function clearRoyalTarget(){for(const k of multiSides)delete $('multi-'+k).dataset.targetable;}
const multiSides=['p1','p3','p2','p4'],multiReplayKeys={p1:'p1',p3:'p1b',p2:'p2',p4:'p2b'};
function selectFourMode(mode){if(fourMode===mode)return;fourMode=mode;royalRows=[];clearRoyalTarget();$('royal-scoreboard').removeAttribute('data-final');$(mode).append($('four-trainer-content'));$('four-arena').hidden=true;$('multi-setup-message').textContent='';multiField={};$('multi-log').replaceChildren();$('multi-own-party').replaceChildren();$('multi-actions').replaceChildren();$('royal-scores').replaceChildren();$('multi-status').textContent='';$('multi-matchup').textContent=mode==='battleroyal'?'Battle Royal arena':'Multi Battle arena';paintMulti();}
function multiPool(){return multiPartners(pwtEligiblePool(challengeProgress,frontierProgress,royaleProgress,pwtProgress));}
function renderMulti(){
 const sel=$('multi-partner'),source=$('multi-team-source'),old=sel.value,previous=source.value,partners=multiPool();
 if(!multiLive){
  sel.replaceChildren();for(const t of partners){const o=element('option',t.name+' · '+t.ace);o.value=t.key;sel.append(o);}if([...sel.options].some(o=>o.value===old))sel.value=old;
  source.replaceChildren();const current=element('option','Current Doubles team');current.value='current';source.append(current);
  for(const t of teamsFor(teamLibrary,'doubles')){const o=element('option',t.name);o.value=t.id;source.append(o);}if([...source.options].some(o=>o.value===previous))source.value=previous;
 }
 const royal=fourMode==='battleroyal',partner=partners.find(t=>t.key===sel.value),record=pwtProgress.multi?.records||{};
 $('four-title').textContent=royal?'Battle Royal':'Multi Battles';
 $('four-description').textContent=royal?'Four trainers · Free-for-all':'Two teams of two trainers';
 $('four-rules').textContent=royal?'Use an owned three-Pokémon Doubles team with one Mega or Primal. The battle ends when one trainer loses all Pokémon and the current update resolves. Score one point per KO and surviving Pokémon. Ties use survivor count, then remaining HP%; exact ties draw. First Normal win: 1 Pokémon + 1 Mega credit. First Hard win: 2 Pokémon + 1 Mega credit.':'Use an owned three-Pokémon Doubles team with one Mega or Primal. Trainers come from the eligible World Masters roster. Win with 5, 10, 25, 50 and 100 distinct partners for 2 Pokémon + 1 Mega credit per milestone. Repeat wins grant no credits.';
 $('multi-partner-label').hidden=royal||!partners.length;
 $('multi-partner-info').hidden=royal||!partner;
 $('royal-scoreboard').hidden=!royal;
 setTrainerPortrait($('multi-partner-portrait'),!royal&&partner&&{...partner,key:partner.portraitKey||partner.key});
 $('multi-partner-info').textContent=partner?partner.role+' '+partner.name+' · Ace: '+partner.ace:'No eligible partners';
 $('multi-start').textContent=royal?'Begin Battle Royal':'Begin Multi Battle';
 $('four-record-title').textContent=royal?'Battle Royal records':'Partner records';
 const royalRecord=pwtProgress.battleRoyal?.records||{};
 const entries=royal?['normal','hard'].map(k=>({name:k==='hard'?'Hard':'Normal',win:0,loss:0,draw:0,forfeit:0,...royalRecord[k]})):Object.values(record).sort((a,b)=>b.win-a.win||a.name.localeCompare(b.name));
 $('multi-records').replaceChildren(...entries.map(r=>element('li',r.name+' · '+r.win+' wins / '+r.loss+' losses / '+r.draw+' draws / '+r.forfeit+' forfeits')));
 $('multi-completion').textContent=royal?Object.values(royalRecord).filter(r=>r.win>0).length+' / 2 difficulty first wins':Object.values(record).filter(r=>r.win>0).length+' / '+partners.length+' partners with a victory';
 const locked=partners.length<3;
 const progress=partners.length+'/3 distinct trainers unlocked';
 $('four-unlock').hidden=!locked;
 $('four-unlock-label').textContent=locked?progress+'. Defeat named trainers to unlock this mode.':'';
 $('four-unlock-meter').value=Math.min(3,partners.length);
 if(locked)$('multi-completion').textContent=progress;
 $('multi-start').disabled=!!multiLive||!!session||!!testController||locked;
 if(multiLive)$('four-arena').hidden=false;
 for(const nav of document.querySelectorAll('#game-nav button'))nav.disabled=!!multiLive&&nav.dataset.tab!==fourMode&&nav.dataset.navGroup!=='play';
 for(const key of ['multi-partner','multi-team-source','multi-difficulty'])$(key).disabled=!!multiLive;
 $('multi-stop').hidden=!multiLive;syncShell();
}
function multiSlots(){return Object.fromEntries(multiSides.map(k=>{const p=multiField[k];return [multiReplayKeys[k],p?[p.species,Math.max(0,Math.min(100,Math.round(p.hp*100/p.max))),p.status||'',k==='p1'&&collectionShiny(p.species)]:null]}));}
// Score changes are independent of occupant changes (see renderRoyalScores).
// Keep portraits and sprites mounted on HP updates, moves and turn messages.
const fieldCards=new Map();
function mountFieldCard(k,trainer,species,shiny,gender){
 const box=$('multi-'+k);
 box.replaceChildren(element('strong',multiLive?.names[k]||k));
 if(fourMode==='multi'){
  box.classList.add('tactical-combatant');box.dataset.side=k==='p1'||k==='p3'?'ally':'foe';
  const role=element('span',k==='p1'?'You':k==='p3'?'Partner':'Opponent');role.className='tactical-role';box.prepend(role);
 }else{
  box.classList.remove('tactical-combatant');box.dataset.side=k;
  const role=element('span',k==='p1'?'You':'Rival');role.className='royal-role';box.prepend(role);
  const score=element('span');score.className='royal-card-score';box.append(score);paintRoyalCardScore(k);
 }
 if(trainer){
  const img=element('img');
  img.className='upcoming-trainer-sprite';
  setTrainerPortrait(img,trainer);
  box.append(img);
 }
 const card={names:multiLive?.names,mode:fourMode,species,shiny,gender};
 if(!species)box.append(element('p','Awaiting lead'));
 else{
  card.name=element('p');
  card.bar=element('progress');
  card.bar.setAttribute('aria-label',displaySpecies(species)+' HP');
  card.percent=element('small');
  box.append(pokemonImage(species,'pokemon-thumb',shiny,gender),card.name,card.bar,card.percent);
 }
 fieldCards.set(k,card);
 return card;
}
function paintMulti(){
 for(const key of multiSides){
  const p=multiField[key],species=p?.species,shiny=!!species&&key==='p1'&&collectionShiny(species);
  let card=fieldCards.get(key);
  if(!card||card.names!==multiLive?.names||card.mode!==fourMode||card.species!==species||card.shiny!==shiny||card.gender!==p?.gender){
   card=mountFieldCard(key,multiLive?.portraitTrainers?.[key],species,shiny,p?.gender);
  }
  if(!p||card.hp===p.hp&&card.max===p.max&&card.status===p.status)continue;
  card.name.textContent=displaySpecies(species)+genderMark(p.gender)+(p.hp<=0?' · Fainted':p.status?' · '+p.status:'');
  card.bar.max=p.max;
  card.bar.value=p.hp;
  card.bar.classList.toggle('tactical-low',p.hp/p.max<.25);
  card.percent.textContent=Math.round(p.hp*100/p.max)+'% HP';
  card.hp=p.hp;card.max=p.max;card.status=p.status;
 }
}
function multiLog(message){if(!message)return;const box=$('multi-log');box.append(element('div',message));while(box.children.length>200)box.firstChild.remove();followLog(box);}
function observeMulti(line){
 const game=multiLive;if(!game)return;observeDexEncounter(line);game.daily.event(line);game.recordTelemetry.event(line);
 const [,kind,a='',b='',c='']=line.split('|'),side=/^(p[1-4])[a-d]?: /.exec(a)?.[1];
 if(kind==='turn'){multiTurn=Number(a)||0;if(game.royal)$('royal-turn').textContent='Turn '+multiTurn;}
 if(side){
  if(['switch','drag','replace'].includes(kind))multiField[side]={species:speciesOf(b),gender:genderFromDetails(b,dex.species.get(speciesOf(b))),...parseCondition(c)};
  else if(multiField[side]){
   const p=multiField[side];if(['-damage','-heal','-sethp'].includes(kind))Object.assign(p,parseCondition(b));
   else if(['detailschange','-formechange'].includes(kind)){p.species=speciesOf(b);p.gender=genderFromDetails(b)||p.gender;}
   else if(kind==='faint'){p.hp=0;p.status='fnt';}
   else if(kind==='-status')p.status=b;
   else if(kind==='-curestatus')p.status='';
  }
 }
 const actor=side?(game.names[side]+' · '+displaySpecies(multiField[side]?.species||a.split(': ').at(-1))):'';
 let message=kind==='turn'?'Turn '+a:kind==='switch'||kind==='drag'?game.names[side]+' sent out '+displaySpecies(b)+'!':kind==='move'?actor+' used '+b+'!':kind==='faint'?actor+' fainted.':kind==='-mega'?actor+' Mega Evolved!':kind==='-primal'?actor+' underwent Primal Reversion!':kind==='-status'?actor+' received '+b+'.':kind==='-weather'?'Weather: '+a:kind==='-supereffective'?'Super effective!':kind==='-immune'?'It had no effect.':kind==='-crit'?'A critical hit!':kind==='win'?a+' won!':kind==='tie'?'The battle ended in a draw.':'';
 if(message)multiLog(message);game.replay.capture(multiTurn,message,multiSlots());paintMulti();
}
function renderMultiRequest(r,battle){
 if(!multiLive)return;const box=$('multi-actions');box.replaceChildren();clearRoyalTarget();const royal=fourMode==='battleroyal',canMega=!!megaSuffix(r.active?.[0]);
 $('multi-status').textContent=r.teamPreview?'Choose your lead.':r.forceSwitch?'Choose a replacement.':'Choose your move or switch.';
 if(canMega){const label=element('label'),input=element('input');input.type='checkbox';input.checked=multiMega;input.onchange=()=>{multiMega=input.checked;renderMultiRequest(r,battle);};label.append(input,' Mega Evolve');box.append(label);}
 const options=multiChoices(battle,'p1',r,{mega:multiMega});
 const choose=x=>{if(!multiLive)return;box.replaceChildren();clearRoyalTarget();$('multi-status').textContent='Waiting for the other trainers…';multiMega=false;multiLive.controller.choose(x.command);};
 {
  const grouped=new Map(),party=r.side?.pokemon||[];
  for(const x of options){
   if(x.move){const key=x.move.id||x.move.move;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(x);continue;}
   const i=r.teamPreview?Number(x.command.split(' ')[1]?.[0])-1:Number(x.command.split(' ')[1])-1,p=party[i];
   const b=(x.switch||r.teamPreview)&&p?singlePartyChoice(p,x.label,()=>choose(x),false,collectionShiny(speciesOf(p.details))):button(x.label,()=>choose(x));
   b.classList.add('tactical-multi-switch');box.append(b);
  }
  const firstSwitch=box.querySelector('.tactical-multi-switch');
  for(const choices of grouped.values()){
   const x=choices[0],d=dex.moves.get(x.move.id||x.move.move);
   const b=button(x.move.move,()=>{
    if(choices.length===1&&!(royal&&x.target)){choose(x);return;}
    box.replaceChildren();$('multi-status').textContent='Target for '+x.move.move;
    for(const option of choices){
     const target=button(royal&&option.target?displaySpecies(option.target.name)+' · '+multiLive.names[option.target.side]:option.label,()=>choose(option));target.className='tactical-multi-action tactical-target '+(option.target?.ally?'target-ally':'target-foe');
     if(royal&&option.target){target.dataset.targetSide=option.target.side;$('multi-'+option.target.side).dataset.targetable='true';target.append(element('small',option.target.hp+'% HP'));}
     if(option.target?.name)target.prepend(pokemonImage(option.target.name,'tactical-icon',option.target.side==='p1'&&collectionShiny(option.target.name)));
     box.append(target);
    }
    const back=button('Back to moves',()=>renderMultiRequest(r,battle));back.className='tactical-back';box.append(back);
   });
   b.className='tactical-multi-action tactical-multi-move';b.style.setProperty('--type-color',typeColors[d.type]||'#9ea9bd');
   b.append(element('small',d.type+' · PP '+(x.move.pp??'—')+'/'+(x.move.maxpp??'—')));
   if(choices.length>1||(royal&&x.target))b.append(element('small','Choose target'));else if(x.label!==x.move.move)b.append(element('small',x.label.replace(x.move.move,'').trim()));
   const row=element('div');row.className='move-option';const info=refButton('moves',x.move.id||x.move.move,'Info');info.setAttribute('aria-label','Info: '+x.move.move);row.append(b,info);box.insertBefore(row,firstSwitch);
  }
 }
 renderMultiParty(r.side?.pokemon||[]);
}
function renderMultiParty(pokemon,final=false){
 const party=$('multi-own-party');party.replaceChildren(...pokemon.map(p=>{
  const row=element('li',displaySpecies(p.details)+' · '+p.condition+(!final&&p.active?' · Active':''));
  if(fourMode==='multi'||fourMode==='battleroyal'){row.prepend(pokemonImage(speciesOf(p.details),'tactical-icon',collectionShiny(speciesOf(p.details))));row.classList.toggle('tactical-ready',!final&&!!p.active);row.classList.toggle('party-fainted',!alivePokemon(p));}
  return row;
 }));
}
function paintRoyalCardScore(side){
 const score=$('multi-'+side).querySelector('.royal-card-score'),r=royalRows.find(x=>x.side===side);
 if(score&&r){score.textContent=r.score+' pts · '+r.remaining+'/3';score.setAttribute('aria-label',r.score+' points, '+r.remaining+' Pokémon surviving');}
}
function renderRoyalScores(rows,names=multiLive?.names||{},winners=null){
 royalRows=rows;
 const list=$('royal-scores');$('royal-scoreboard').dataset.final=String(!!winners);
 $('royal-standing-title').textContent=winners?'Final standings':'Live standings';
 list.replaceChildren(...rows.map(r=>{
  const item=element('li');item.dataset.side=r.side;
  const label=element('strong',names[r.side]||r.side),points=element('span',r.score+' pts'),detail=element('small',r.kos+' KO · '+r.remaining+'/3 surviving');
  points.className='royal-points';item.append(label,points,detail);
  if(winners?.includes(r.side)){item.dataset.winner='true';item.append(element('small','Winner'));}
  return item;
 }));
 for(const side of multiSides)paintRoyalCardScore(side);
}
function endMulti(outcome,resultOrError,finalParty=[]){
 const game=multiLive;if(!game)return;const result=resultOrError?.rows?resultOrError:null,error=outcome==='error'?resultOrError:null;
 const mode=game.royal?'battleroyal':'multi',label=game.royal?'Battle Royal':'Multi Battle';
 if(game.royal&&!result)$('royal-standing-title').textContent=outcome==='forfeit'?'Standings at forfeit':'Last standings';
 if(result){renderRoyalScores(result.rows,game.names,result.winners);multiLog('Final standings: '+result.rows.map(r=>game.names[r.side]+' '+r.score).join(' · '));}
 clearRoyalTarget();game.journal?.clear();multiLive=null;game.controller?.close();
 if(['win','loss','draw','forfeit'].includes(outcome)){
  battleStats=recordExpanded(battleStats,{mode,format:mode,difficulty:game.difficulty},outcome,game.recordTelemetry.data);persistStats();renderStats();
  const next=game.royal?{battleRoyal:finishRoyal(pwtProgress.battleRoyal||freshRoyal(),game.difficulty,outcome,game.team,game.mega)}:{multi:finishMulti(pwtProgress.multi||freshMulti(),game.partner,outcome,game.team,game.mega)};
  try{savePwt({...pwtProgress,...next});}catch(e){console.error(e);}
  if(outcome==='win'){const old=dailyState(),d=recordDailyWin(old,{outcome,format:mode,mode,metrics:game.daily.summary()});shinyCollection.daily=d;persistShinies();}
  const replay=game.replay.finish(outcome,label+': '+outcome+(result?' · '+result.rows.map(r=>game.names[r.side]+' '+r.score).join(' / '):''),multiTurn,multiSlots());if(replay){replayLibrary=addReplay(replayLibrary,replay);persistReplays();renderReplayLibrary();}
 }
 $('multi-actions').replaceChildren();$('multi-status').textContent=error?'Battle error: '+error.message:outcome==='win'?'Victory!':outcome==='loss'?'Defeat.':outcome==='draw'?'Draw.':'Battle forfeited.';
 if(result)$('multi-status').textContent+=' Winner'+(result.winners.length>1?'s':'')+': '+result.winners.map(k=>game.names[k]).join(', ')+'.';
 try{renderMultiParty(finalParty,true);}catch(e){$('multi-own-party').replaceChildren();console.warn('Final party display unavailable',e);}
 renderMulti();refreshAchievements();renderDaily();
}
function startFour(resume=null){
  try{
   $('multi-setup-message').textContent='';
   if(multiLive||session||testController)throw Error('Finish the current battle.');
   const savedBattleConfig=resume?.config,royal=savedBattleConfig?.royal??(fourMode==='battleroyal'),pool=multiPool(),partner=savedBattleConfig?.partner??pool.find(t=>t.key===$('multi-partner').value);if(!royal&&!partner)throw Error('Choose a partner.');
   const source=$('multi-team-source').value,saved=source==='current'?null:getTeam(teamLibrary,source);
   if(!resume&&(source==='current'&&editorFormat!=='doubles'||source!=='current'&&saved?.format!=='doubles'))throw Error('Select a three-Pokémon Doubles team in Teams.');
   const team=requireMultiPlayer(Dex,dex,savedBattleConfig?.teams.p1??(Teams.import(source==='current'?$('team1').value:saved.text)||[]));requireOwned(team,'doubles');
   const builds=doubleBuilds(),mega=team.map(s=>requiredBuild(dex,builds,s)).find(p=>p?.mega)?.id;if(!mega)throw Error('Choose an owned Mega.');
   const [op1,op2,op3]=savedBattleConfig?.opponents??(royal?royalOpponents(pool):[...multiOpponents(pool,partner),partner]),names=savedBattleConfig?.names??{p1:'Player',p2:op1.name,p3:op3.name,p4:op2.name},teams=savedBattleConfig?.teams??{p1:team,p2:multiTrainerTeam(Dex,dex,builds,op1),p3:multiTrainerTeam(Dex,dex,builds,op3),p4:multiTrainerTeam(Dex,dex,builds,op2)},difficulty=savedBattleConfig?.difficulty??$('multi-difficulty').value;
   const journal=makeBattleJournal(arenaStorage,{kind:'four',royal,partner,opponents:[op1,op2,op3],names,teams,difficulty},resume,{onError:()=>{$('multi-status').textContent='Browser storage unavailable; this battle may not resume.';}});
   multiField={};multiTurn=0;multiMega=false;royalRows=[];clearRoyalTarget();$('royal-turn').textContent='Lead selection';$('royal-scoreboard').removeAttribute('data-final');$('multi-log').replaceChildren();$('multi-own-party').replaceChildren();$('multi-actions').replaceChildren();
   const shiny=createShinyBattle(shinyCollection,{rng:key=>battleShinyRoll(journal.seed,key),onUnlock:persistShinies}),daily=createDailyBattle(dex,team,{difficulty,named:true,freeforall:royal});
   const mode=royal?'battleroyal':'multi';multiLive={partner,team,mega,names,journal,portraitTrainers:{p2:op1,p3:op3,p4:op2},daily,royal,difficulty,recordTelemetry:createRecordTelemetry({multi:true,freeforall:royal}),replay:createReplayRecorder({format:mode,mode,p1:royal?'Player':'Player + '+partner.name,p2:royal?[op1.name,op3.name,op2.name].join(' / '):op1.name+' + '+op2.name})};
   multiLive.controller=createMultiBattle(dex,{teams,names,difficulty,royal,journal,onStandings:rows=>renderRoyalScores(rows,names),onRequest:(r,battle)=>{const choice=journal.peek('p1');if(choice!==undefined){multiLive.controller.choose(choice);return;}renderMultiRequest(r,battle);},onLine:observeMulti,onEnd:endMulti,onError:(e,retry)=>{if(retry){$('multi-status').textContent=e.message;return;}endMulti('error',e);},onEntry:species=>{daily.enter(species);if(shiny.enter(shinyKey(dex,species),species,'p1'))multiLog('Shiny '+displaySpecies(species)+' unlocked!');},onChoice:(command,r)=>daily.choice(command,r)});
   $('multi-status').textContent=[op1,op2,...(royal?[op3]:[])].map(trainerIntroduction).join(' ');$('multi-matchup').textContent=royal?Object.values(names).join(' vs '):'Player & '+partner.name+' vs '+op1.name+' & '+op2.name;if(royal)renderRoyalScores(multiSides.map(side=>({side,kos:0,remaining:3,score:3})),names);paintMulti();renderMulti();window.scrollTo({top:0,behavior:'instant'});multiLive.controller.start();
  }catch(e){$('multi-setup-message').textContent=e.message;if(multiLive)endMulti('error',e);else if(resume)clearBattleResume(arenaStorage,resume);}
}
function initMulti(){
 $('multi-partner').onchange=renderMulti;
 $('multi-rewards').onclick=openRewards;
 $('multi-stop').onclick=()=>{if(multiLive&&confirm(fourMode==='battleroyal'?'Forfeit this Battle Royal?':'Forfeit this Multi Battle?'))multiLive.controller.forfeit();};
 $('multi-start').onclick=()=>startFour();
 renderMulti();
}
function initPwt(){
 const division=$('pwt-division');for(const d of pwtDivisions){const o=element('option',d.label);o.value=d.id;division.append(o);}
 $('pwt-format').onchange=division.onchange=renderPwt;
 $('pwt-start').onclick=()=>{try{
 if(session)throw Error('Finish your current battle first.');
 const format=$('pwt-format').value,key=$('pwt-team-source').value,saved=key==='current'?null:getTeam(teamLibrary,key);
 if(key!=='current'&&saved?.format!==format||key==='current'&&editorFormat!==format)throw Error('Choose a team in the selected format.');
 const team=Teams.import(key==='current'?$('team1').value:saved.text)||[];
 requireValidTeam(Dex,dex,team);requireOwned(team,format);
 savePwt(beginPwt(pwtProgress,dex,frontierBuilds(format),{division:division.value,format,team,frontierProgress,royale:royaleProgress,challengeProgress}));$('pwt-status').textContent='Tournament started.';
 }catch(e){$('pwt-status').textContent=e.message;}};
 $('pwt-next').onclick=()=>{try{
 if(session)throw Error('Finish your current battle first.');
 pendingChallenge=null;pendingFrontier=null;pendingRoyale=pwtEncounter(pwtProgress);$('match-settings').hidden=true;$('start').disabled=false;$('stop').disabled=true;
 setStatus('Ready to challenge '+pendingRoyale.trainer.name);clearActions('Choose Start battle');openTab('battle');renderPwt();renderRoyale();$('challenge-battle').hidden=true;$('frontier-battle').hidden=true;
 }catch(e){$('pwt-status').textContent=e.message;}};
 $('pwt-abandon').onclick=()=>{try{if(!session&&confirm('Abandon this tournament?'))savePwt(abandonPwt(pwtProgress));}catch(e){$('pwt-status').textContent=e.message;}};
 $('pwt-return').onclick=()=>openTab('pwt');
 $('pwt-rewards').onclick=openRewards;
 renderPwt();
}

function renderRoyale(){
 const format=$('royale-format').value,r=royaleProgress[format],e=royaleEncounter(royaleProgress,format),t=e.trainer,busy=!!session,status=e.infinite?infiniteStatus(royaleProgress):null;
 const sel=$('royale-team-source'),prev=sel.value;sel.replaceChildren();const current=element('option','Current team');current.value='current';sel.append(current);
 for(const team of teamsFor(teamLibrary,format)){const o=element('option',team.name);o.value=team.id;sel.append(o);}
 if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;
 $('royale-format').disabled=busy;$('royale-team-source').disabled=busy;$('royale-next').disabled=busy||!!e.complete;
 $('royale-progress').textContent=r.cleared+'/26 rank clears · '+(e.infinite?'Infinite Royale · '+status.cleared+'/'+status.total+' unique trainers defeated'+(e.complete?' · Complete':'')+' · Streak '+r.streak+' · Best '+r.best:'Next rank '+t.rank);
 modeMeter('royale-rank-meter',r.cleared,26);$('royale-infinite-meter-group').hidden=!status;if(status){$('royale-infinite-count').textContent=status.cleared+' / '+status.total+' unique challengers defeated';modeMeter('royale-infinite-meter',status.cleared,status.total);}
 const mega=t&&trainerAceMega(t,frontierBuilds(format))!=='none';
 $('royale-opponent').textContent=t?t.role+' '+t.name+' · '+e.size+' Pokémon · '+e.difficulty+' AI · Ace: '+(mega?'Mega ':'')+t.ace:'All Infinite Royale challengers defeated. Complete other modes and claim collection credits.';
 setTrainerPortrait($('royale-portrait'),t);
 $('royale-status').textContent=royaleStorageError?'Progress could not be saved.':'';
 $('royale-ranks').replaceChildren(...royaleTrainers.map((trainer,i)=>{const row=element('li',trainer.rank+' — '+(i===25?'Urbain / Taunie':trainer.name)+' · '+trainer.ace+(ROYALE_MILESTONES.includes(trainer.rank)?' · Reward':'')+' · '+(i<r.cleared?'Cleared':i===r.cleared?'Next':'Locked'));row.dataset.rankState=i<r.cleared?'cleared':i===r.cleared?'current':'locked';if(ROYALE_MILESTONES.includes(trainer.rank))row.dataset.reward='true';return row;}));
 $('royale-battle').hidden=!(session?.royale&&!session.royale.pwt&&!session.royale.legendary)&&!(pendingRoyale&&!pendingRoyale.pwt&&!pendingRoyale.legendary);
 $('royale-battle-label').textContent='Z-A Royale · '+teamFormatLabel(format)+' · '+(e.infinite?'Infinite':'Rank '+t.rank);
}
function saveRoyale(next){
 royaleProgress=next=bankInfiniteCredits(next,catalog);try{arenaStorage.setItem(ROYALE_KEY,JSON.stringify(next));royaleStorageError=false;}catch{royaleStorageError=true;}renderRoyale();refreshAchievements();
}
function legendaryContext(){return {challenge:challengeProgress,legendary:pwtProgress.legendary,collection:pokemonCollection};}
function renderLegendary(){
 const panel=$('legendary');if(!panel||!catalog)return;
 const sel=$('legendary-boss'),old=sel.value;sel.replaceChildren();
 for(const b of legendaryBosses){const f=legendaryForms(catalog,b.id),gate=legendaryGate(b.id,legendaryContext()),o=element('option',b.name+(!f.base?' — Unavailable':gate.unlocked?'':' — Locked'));o.value=b.id;o.disabled=!f.base;sel.append(o);}
 if([...sel.options].some(o=>o.value===old&&!o.disabled))sel.value=old;else {const available=legendaryBosses.find(b=>legendaryForms(catalog,b.id).base&&legendaryGate(b.id,legendaryContext()).unlocked);if(available)sel.value=available.id;}
 const b=legendaryBosses.find(x=>x.id===sel.value),f=b?legendaryForms(catalog,b.id):null;
 const gate=b?legendaryGate(b.id,legendaryContext()):null;
 $('legendary-detail').textContent=b?(gate?.unlocked?b.description:gate?.reason)+' · '+(pwtProgress.legendary?.records?.[b.id]?.win||0)+' victories.':'No bosses available.';
 const forms=f?[f.base,...f.megas,...f.alternates].filter(Boolean):[],ownedForms=forms.filter(p=>ownedBuild(pokemonCollection,p)).length;$('legendary-form-count').textContent=ownedForms+' / '+forms.length+' forms unlocked';modeMeter('legendary-form-meter',ownedForms,forms.length);$('legendary-forms').replaceChildren(...forms.map(p=>{const unlocked=ownedBuild(pokemonCollection,p),row=element('li',displaySpecies(p.label)+' · '+(unlocked?'Unlocked':'Locked'));row.dataset.formState=unlocked?'cleared':'locked';return row;}));
 const team=$('legendary-team-source'),prev=team.value;team.replaceChildren();const current=element('option','Current Singles team');current.value='current';team.append(current);
 for(const t of teamsFor(teamLibrary,'singles')){const o=element('option',t.name);o.value=t.id;team.append(o);}
 if([...team.options].some(o=>o.value===prev))team.value=prev;
 $('legendary-start').disabled=!!session||!!multiLive||!f?.base||!gate?.unlocked;
 const records=legendaryBosses.flatMap(x=>{const r=pwtProgress.legendary?.records?.[x.id];return r&&(r.win||r.loss||r.draw||r.forfeit)?[element('li',x.name+' · '+(r.win||0)+' W / '+(r.loss||0)+' L / '+(r.draw||0)+' D / '+(r.forfeit||0)+' forfeits')]:[];});
 $('legendary-records').replaceChildren(...(records.length?records:[element('li','No boss battles yet.')]));
}
function initLegendary(){
 $('legendary-boss').onchange=renderLegendary;
 $('legendary-rewards').onclick=openRewards;
 $('legendary-start').onclick=()=>{try{
  if(session||multiLive)throw Error('Finish your current battle first.');
  const key=$('legendary-team-source').value,saved=key==='current'?null:getTeam(teamLibrary,key);
  if(key==='current'&&editorFormat!=='singles'||key!=='current'&&saved?.format!=='singles')throw Error('Choose an owned Singles team.');
  const team=Teams.import(key==='current'?$('team1').value:saved.text)||[];
  requireValidTeam(Dex,dex,team);requireOwned(team,'singles');
  pendingChallenge=null;pendingFrontier=null;pendingRoyale=legendaryEncounter(catalog,pwtProgress.legendary,$('legendary-boss').value,team,legendaryContext());
  $('match-settings').hidden=true;$('start').disabled=false;$('stop').disabled=true;
  setStatus('Ready to challenge '+pendingRoyale.trainer.name);clearActions('Choose Start battle');openTab('battle');$('challenge-battle').hidden=true;$('frontier-battle').hidden=true;$('royale-battle').hidden=true;$('pwt-battle').hidden=true;
 }catch(e){$('legendary-status').textContent=e.message;}};
 renderLegendary();
}
function initRoyale(){
 $('royale-format').onchange=renderRoyale;
 $('royale-next').onclick=()=>{try{
  if(session)throw Error('Finish your current battle first.');
  const format=$('royale-format').value,key=$('royale-team-source').value,saved=key==='current'?null:getTeam(teamLibrary,key);
  if(key!=='current'&&saved?.format!==format)throw Error('Choose a saved '+format+' team.');
  if(key==='current'&&editorFormat!==format)throw Error('Set your Team builder to '+format+' first, or choose a saved team.');
  const team=Teams.import(key==='current'?$('team1').value:saved.text)||[];
  requireValidTeam(Dex,dex,team);requireOwned(team,format);
  if(format==='doubles'&&team.length<2)throw Error('Doubles requires at least two Pokémon.');
  const encounter=royaleEncounter(royaleProgress,format);if(encounter.complete)throw Error('Infinite Royale is complete.');pendingChallenge=null;pendingFrontier=null;pendingRoyale={...encounter,team};$('match-settings').hidden=true;$('start').disabled=false;$('stop').disabled=true;
  setStatus('Ready to challenge '+pendingRoyale.trainer.name);clearActions('Choose Start battle');openTab('battle');renderRoyale();$('challenge-battle').hidden=true;$('frontier-battle').hidden=true;
 }catch(e){$('royale-status').textContent=e.message;}};
 $('royale-return').onclick=()=>openTab('royale');
 $('royale-rewards').onclick=openRewards;
 renderRoyale();
}
function initFrontier(){
 $('frontier-facility').onchange=renderFrontier;$('frontier-format').onchange=renderFrontier;
 $('frontier-exchange-out').onchange=renderFrontierExchange;$('frontier-exchange-in').onchange=renderFrontierExchange;
 const exchange=choice=>{try{if(session)throw Error('Finish your current battle first.');const run=frontierProgress.run;saveFrontier(resolveFrontierExchange(frontierProgress,Dex,dex,frontierBuilds(run.format),choice));}catch(e){$('frontier-status').textContent=e.message;}};
 $('frontier-exchange-confirm').onclick=()=>exchange({outgoing:Number($('frontier-exchange-out').value),incoming:Number($('frontier-exchange-in').value)});
 $('frontier-exchange-skip').onclick=()=>exchange(null);
 $('frontier-start').onclick=()=>{try{
  if(session)throw Error('Finish your current battle first.');
  const facility=$('frontier-facility').value,format=$('frontier-format').value,builds=frontierBuilds(format);
  let team=null;
  if(facility!=='factory'){
   const key=$('frontier-team-source').value,saved=key==='current'?null:getTeam(teamLibrary,key);
   if(key!=='current'&&saved?.format!==format)throw Error('Choose a saved '+format+' team.');
   if(key==='current'&&editorFormat!==format)throw Error('Set your Team builder to '+format+' first, or choose a saved team.');
   team=Teams.import(key==='current'?$('team1').value:saved.text)||[];
   requireValidTeam(Dex,dex,team);requireOwned(team,format);
  }
  const next=beginFrontier(frontierProgress,dex,builds,{facility,format,team});
  for(const t of next.run.offers)requireValidTeam(Dex,dex,t);if(next.run.team)requireValidTeam(Dex,dex,next.run.team);
  saveFrontier(next);
 }catch(e){$('frontier-status').textContent=e.message;}};
 $('frontier-abandon').onclick=()=>{if(session||!confirm('Abandon this streak? Earned symbols are retained.'))return;try{saveFrontier(abandonFrontier(frontierProgress));}catch(e){$('frontier-status').textContent=e.message;}};
 $('frontier-next').onclick=()=>{
  const run=frontierProgress.run;if(session||run?.status!=='ready'||run.facility==='pyramid'&&pyramidSurvivors(run).length<minimumSurvivors(run.format)||run.facility==='castle'&&!castleSurvivors(run).length)return;
  pendingRoyale=null;pendingChallenge=null;pendingFrontier={id:run.id,wins:run.wins};$('match-settings').hidden=true;
  $('start').disabled=false;$('stop').disabled=true;setStatus(frontierBrain(run)?'Ready to challenge '+frontierBrain(run).name:'Ready for Frontier battle '+(run.wins+1));clearActions('Choose Start battle');openTab('battle');renderFrontier();$('challenge-battle').hidden=true;
 };
 $('frontier-return').onclick=()=>openTab('frontier');
 $('frontier-rewards').onclick=openRewards;
 saveFrontier(frontierProgress);
}
function initHall(){
 for(const region of regions){const o=element('option',region.name);o.value=region.id;$('hall-region').append(o);}
 for(const key of ['hall-region','hall-format','hall-tier'])$(key).onchange=renderHall;
 $('hall-search').oninput=renderHall;
 $('hall-export').onclick=()=>downloadText('mega-arena-hall-of-fame.json',JSON.stringify({version:1,hall:challengeProgress.hall||[],badges:challengeProgress.badges},null,2),'application/json');
 $('challenge-hall').onclick=()=>openTab('hall');
 $('challenge-rewards').onclick=openRewards;
}
let syncChallengeLeague;
function initChallenge(){
 syncChallengeLeague=setupLeague('challenge',renderChallenge);
 const legacy=challengeProgress.run;if(legacy?.status==='draft'){
  const available=challengeBuilds(legacy),availability=leagueAvailability(dex,ownedChallengeCatalog(originalBuilds(formatFor(legacy)),pokemonCollection),legacy.league);
  if(!availability.available){challengeProgress=abandonRun(challengeProgress);challengeProgress.run.reason='This unfinished draft needs six unlocked eligible families and a compatible Mega. Your earned crests and victories are retained.';}
  else{
   const find=k=>available.find(p=>p.id===k&&!p.mega)||available.find(p=>p.id===canonicalForm(Dex,Dex.species.get(k))?.id&&!p.mega);
   const oldPicks=legacy.picks.map(find),family=p=>p.family||id(p.base),used=new Set(oldPicks.filter(Boolean).map(family));
   const incompatible=oldPicks.some(p=>!p)||used.size!==oldPicks.length||(!draftMegas(available,oldPicks.filter(Boolean)).length&&(oldPicks.length===6||!available.some(p=>!p.mega&&!used.has(family(p))&&draftMegas(available,[p]).length)));
   if(incompatible){const {draftLoadout,...run}=legacy;challengeProgress={...challengeProgress,run:{...run,picks:[],choices:challengeDraftOptions(dex,available,[],challengeProgress,legacy).map(p=>p.id)}};}
   else{
    const picks=oldPicks.map(p=>p.id),existing=legacy.choices.map(find),ok=(oldPicks.length===6?existing.length===0:existing.length>=1&&existing.length<=3)&&existing.every(Boolean)&&new Set([...oldPicks,...existing].map(family)).size===oldPicks.length+existing.length;
    const run={...legacy,picks,choices:ok?existing.map(p=>p.id):challengeDraftOptions(dex,available,oldPicks,challengeProgress,legacy).map(p=>p.id)};
    if(run.draftLoadout){try{validateDraftLoadout(Dex,dex,available,run,run.draftLoadout);requireOwned(run.draftLoadout.team,formatFor(run));}catch{delete run.draftLoadout;}}
    challengeProgress={...challengeProgress,run};
   }
  }
 }
 // Preserve previously earned cosmetic Mega Magearna crests on the retained form.
 const records=challengeProgress.badges.magearnaoriginalmega;if(records){const current=challengeProgress.badges.magearnamega||{};for(const [region,record] of Object.entries(records))current[region]=mergeCrestRecords(current[region],record);challengeProgress.badges.magearnamega=current;delete challengeProgress.badges.magearnaoriginalmega;}
 if(challengeProgress.run?.mega==='magearnaoriginalmega')challengeProgress.run.mega='magearnamega';
 for(const region of regions){const status=regionalMegaReadiness(region.id,catalog),o=element('option',region.name+(status.unlocked?'':' — Locked ('+status.ready+'/'+status.total+')'));o.value=region.id;$('challenge-region').append(o)}
 $('challenge-region').onchange=renderChallenge;
 $('challenge-format').onchange=renderChallenge;
 $('challenge-start').onclick=()=>{
  try{
   const format=$('challenge-format').value,builds=format==='doubles'?doubleBuilds():catalog;
   const region=$('challenge-region').value,difficulty=$('challenge-difficulty').value,permanentFainting=$('challenge-permanent-fainting').checked;
   const league=readLeague('challenge'),owned=ownedChallengeCatalog(builds,pokemonCollection),filtered=leagueCatalog(dex,owned,league);
   if(!leagueAvailability(dex,owned,league).available)throw Error('Unlock at least six eligible Pokémon families and one compatible Mega first.');
   const choices=challengeDraftOptions(dex,filtered,[],challengeProgress,{region,difficulty,format,permanentFainting,league}).map(x=>x.id);
   saveChallenge(beginRun(challengeProgress,region,difficulty,choices,Math.random,format,catalog,permanentFainting,league,dex,pokemonCollection));
   revealChallengeDraft();
  }catch(e){$('challenge-status').textContent='Unable to start draft: '+e.message;console.error('Start regional draft:',e);}
 };
 $('challenge-resume-draft').onclick=()=>{try{saveChallenge(challengeProgress);revealChallengeDraft();}catch(e){$('challenge-status').textContent='Unable to resume draft: '+e.message;}};
 $('challenge-abandon').onclick=()=>{if(!session&&confirm('Abandon this run? Earned crests will be kept.'))saveChallenge(abandonRun(challengeProgress))};
 $('challenge-mega').onchange=()=>{
  const r=challengeProgress.run,key=$('challenge-mega').value;
  try{
   if(r?.draftLoadout?.key===key)return;
   if(r?.draftLoadout&&!confirm('Changing your Mega restores the sample sets for the affected Pokémon. Other edits will be kept. Continue?')){$('challenge-mega').value=r.draftLoadout.key;return;}
   saveDraftLoadout(selectDraftLoadout(Dex,dex,challengeBuilds(r),r,key,personalBuilds(formatFor(r))));
  }catch(e){$('challenge-status').textContent=e.message;if(r?.draftLoadout)$('challenge-mega').value=r.draftLoadout.key;}
 };
 $('challenge-lock').onclick=()=>{try{
  const r=challengeProgress.run;if(session)throw Error('Finish the current battle first.');
  requireRegionalMegas(r?.region,catalog);
  const mega=validateDraftLoadout(Dex,dex,challengeBuilds(r),r,r.draftLoadout);
  requireOwned(r.draftLoadout.team,formatFor(r));
  if(!confirm(r.permanentFainting?'Lock these six Pokémon and their current sets? Fainted members will be replaced through drafts.':'Lock these six Pokémon and their current sets for the entire league?'))return;
  saveChallenge(lockTeam(challengeProgress,r.draftLoadout.team,mega.preset.id,dex,catalog,pokemonCollection));
 }catch(e){$('challenge-status').textContent=e.message}};
 $('challenge-next').onclick=()=>{const r=challengeProgress.run;if(session||r?.status!=='ready')return;try{requireRegionalMegas(r.region,catalog);pendingRoyale=null;pendingFrontier=null;pendingChallenge={id:r.id,stage:r.stage};$('match-settings').hidden=true;$('start').textContent='Start battle';$('start').disabled=false;$('stop').disabled=true;setStatus('Ready to challenge '+(getTrainer(nextTrainer(r))?.name||'next trainer'));arenaMessage('Ready for battle');clearActions('Choose Start battle');document.querySelector('[data-tab="battle"]').click();}catch(e){$('challenge-status').textContent=e.message;}};
 $('challenge-return').onclick=()=>document.querySelector('[data-tab="nuzlocke"]').click();
 saveChallenge(challengeProgress);
}
function finish(message,outcome='error',winner=null){const challenge=session?.challenge,frontier=session?.frontier,royale=session?.royale,defeatedTeam=session?.factoryOpponent,pyramidHP=session?.pyramidParty?pyramidHealthSnapshot(session.pyramidParty,frontierProgress.run):session?.castleParty?castleHealthSnapshot(session.castleParty,frontierProgress.run):null,casualties=session?.challengeCasualties?[...session.challengeCasualties]:[];
 const persistentParty=session?.pyramidParty||session?.castleParty||session?.challengeParty;
 const conditions=outcome==='win'&&persistentParty?captureCarriedStatuses(persistentParty,session.carriedSlots,session.carriedSize):undefined;
 announceShinies();
 awardDaily(outcome);
 storeFinishedReplay(outcome,message);
 if(session?.recordTelemetry)battleStats=recordExpanded(battleStats,session.recordMeta,outcome,session.recordTelemetry.data);
 if(session?.challenge){for(const tracked of session.tracked||[])battleStats=recordBattle(battleStats,tracked.meta,{...tracked.metrics.tracked,outcome});}
 if(session&&!session.watch){persistStats();renderStats();}
 session?.journal?.clear();serial++;session=null;calcRequest=null;$('arena-judging').hidden=true;$('arcade-modifier').hidden=true;clearTrainerPreview();effects.reset();renderEffects();renderDamageCalculator();pendingChallenge=null;pendingFrontier=null;pendingRoyale=null;$('match-settings').hidden=false;lockSetup(false);refreshBattleSources();arenaMessage(message);$('start').disabled=false;$('stop').disabled=true;clearActions(message);setStatus(message);if(challenge){saveChallenge(finishBattle(challengeProgress,outcome,casualties,conditions));openTab('nuzlocke');$('challenge-status').textContent=message+' · '+$('challenge-status').textContent;if(challengeProgress.run?.status==='refill')revealChallengeDraft();}else renderChallenge();if(frontier){saveFrontier(finishFrontier(frontierProgress,outcome,undefined,defeatedTeam,pyramidHP,conditions));openTab('frontier');$('frontier-status').textContent=message+' · '+$('frontier-status').textContent;}else renderFrontier();if(royale?.legendary){savePwt({...pwtProgress,legendary:finishLegendary(pwtProgress.legendary,royale.legendary,outcome)});if(outcome==='win'){const rows=pendingRewards(pokemonCollection,challengeProgress,frontierProgress,achievementRows||[],royaleProgress,pwtProgress,catalog).filter(r=>r.key.startsWith('pwt:legendary:'+royale.legendary+':'));for(const r of rows){for(const kind of ['pokemon','megas']){const choices=rewardChoices(catalog,pokemonCollection,r,kind).drafted;if(r[kind]&&choices.length===1){try{const result=redeemReward(catalog,pokemonCollection,challengeProgress,r.key,kind,choices[0].id,Math.random,frontierProgress,achievementRows||[],royaleProgress,pwtProgress);arenaStorage.setItem(COLLECTION_KEY,JSON.stringify(result.collection));pokemonCollection=result.collection;revealRandomUnlock(result.selected,false);updatePicker();renderTeamSlots();}catch(e){console.error('Legendary reward remains claimable:',e);}}}}}openTab('legendary');$('legendary-status').textContent=message+(outcome==='win'?' · Signature rewards available in Collection.':'');renderCollection();}else if(royale?.pwt){savePwt(finishPwt(pwtProgress,royale,outcome,undefined,{challenge:challengeProgress,frontier:frontierProgress,royale:royaleProgress}));openTab('pwt');$('pwt-status').textContent=message;}else if(royale){saveRoyale(finishRoyale(royaleProgress,royale,outcome));openTab('royale');$('royale-status').textContent=message+' · '+$('royale-status').textContent;}else{renderRoyale();renderPwt();}renderDaily();}
async function start(challenge=false,frontier=false,royale=null,resume=null){
 if(session||multiLive)return;
 try{
  const saved=resume?.config,run=challenge?challengeProgress.run:frontier?frontierProgress.run:null;
  const doubles=saved?.doubles??(challenge?formatFor(run)==='doubles':frontier?run?.format==='doubles':royale?royale.format==='doubles':$('battle-format').value==='doubles');
  if(frontier&&(!resume&&(run?.status!=='ready'||pendingFrontier?.id!==run.id||pendingFrontier.wins!==run.wins)||resume&&(!matchesBattleResume(resume,'frontier',run)||!['ready','battle'].includes(run.status))))throw Error('No Frontier battle is ready.');
  if(challenge&&(!resume&&run?.status!=='ready'||resume&&(!matchesBattleResume(resume,'challenge',run)||!['ready','battle'].includes(run.status))))throw Error('No challenge battle is ready.');
  if(challenge)requireRegionalMegas(run.region,catalog);
  if(resume&&royale?.pwt&&(!matchesBattleResume(resume,'pwt',pwtProgress.run)||!['ready','battle'].includes(pwtProgress.run.status)))throw Error('No PWT battle is ready.');
  const watch=saved?.watch??(challenge||frontier||royale?false:spectating()),key1=saved?.key1??(challenge||frontier||royale?'current':$('side1-source').value),key2=saved?.key2??(challenge?nextTrainer(run):royale?royale.trainer.key:frontier?'random':$('side2-source').value);
  if(!challenge&&!frontier&&!royale&&(getTrainer(key1)||key2!=='random'))throw Error('Practice uses randomized opponents. Named trainers compete in World Masters.');
  const builds=doubles?doubleBuilds():catalog,brain=frontier?frontierBrain(run):null,opponentTrainer=watch?null:royale?royale.trainer:frontier?brain:getTrainer(key2);
  const slots=challenge?challengeSurvivors(run):frontier&&run.facility==='pyramid'?pyramidSurvivors(run):frontier&&run.facility==='castle'?castleSurvivors(run):null;
  const side1=saved?.side1??(royale?JSON.parse(JSON.stringify(royale.team)):challenge||frontier?JSON.parse(JSON.stringify(slots?slots.map(i=>run.team[i]):run.team)):battleTeam(key1,'p1',watch,6,builds)),side2=saved?.side2??(royale?(royale.legendary?legendaryOpponentTeam(catalog,royale):royale.pwt?pwtOpponentTeam(Dex,dex,builds,royale):royaleOpponentTeam(Dex,dex,builds,royale)):frontier?frontierOpponentTeam(Dex,dex,builds,run):battleTeam(key2,'p2',watch,side1.length,builds));
  if(frontier||royale)requireValidTeam(Dex,dex,side2);
  if(!challenge&&(!frontier||run.facility!=='factory')&&!watch)requireOwned(side1,doubles?'doubles':'singles');
  const loneDoubles=!!(doubles&&slots&&side1.length===1&&(challenge&&run.permanentFainting||frontier&&['pyramid','castle'].includes(run.facility)));
  if(!side1.length||doubles&&(side2.length<2||side1.length<2&&!loneDoubles))throw Error('Doubles requires two Pokémon per side except for a lone survivor in permanent-fainting Nuzlocke, Pyramid or Castle.');
  const battleSide1=loneDoubles?loneDoublesTeam(run.team,slots):side1;
  const team1=parseTeam(Teams.export(battleSide1)),team2=parseTeam(Teams.export(side2));
  const name1=saved?.name1??(watch?'Side 1: '+sourceName(key1,'Computer 1'):'Player'),name2=saved?.name2??(royale?royale.trainer.name:frontier?frontierOpponentName(run):watch?'Side 2: '+sourceName(key2,'Computer 2'):sourceName(key2,'Computer'));
  const label1=saved?.label1??(royale?(royale.legendary?'Legendary challenge team':royale.pwt?'PWT team':'Royale team'):challenge?'Locked draft team':frontier?frontierFacility(run.facility).name+' team':sourceName(key1,watch?'Computer 1':'Your team')),label2=saved?.label2??(frontier||royale?name2:sourceName(key2,watch?'Computer 2':'Random computer'));
  $('matchup').textContent=label1+' vs '+label2+(doubles?' · Doubles':' · Singles');$('matchup').hidden=false;
  const token=++serial;partyTracker=createPartyTracker(dex,battleSide1,side2,watch);$('party-p1-title').textContent=label1;$('party-p2-title').textContent=label2;renderParties();$('log').replaceChildren();battleLog=createBattleLog({dex,names:{p1:name1,p2:name2},spectator:watch});
  clearTrainerPreview();pendingChallenge=null;pendingFrontier=null;pendingRoyale=null;field.reset();effects.reset();for(const key of Object.keys(active))paint(key);$('battle-arena').classList.toggle('is-doubles',doubles);for(const el of document.querySelectorAll('.double-slot'))el.hidden=!doubles;renderEffects();
  const battleStream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battleStream);
  const format=doubles?'doubles':'singles',mode=challenge?'challenge':watch?'spectate':'human',difficulty=saved?.difficulty??(challenge?run.difficulty:royale?royale.difficulty:frontier?frontierDifficulty(run):$('difficulty').value),aiDifficulty=saved?.aiDifficulty??$('difficulty1').value;
  const journalMode=challenge?'challenge':frontier?'frontier':royale?.pwt?'pwt':royale?.legendary?'legendary':royale?'royale':watch?'spectate':'practice';
  const journal=makeBattleJournal(arenaStorage,{kind:'standard',mode:journalMode,runId:run?.id??(royale?.pwt?pwtProgress.run?.id:null),runStep:challenge?run.stage:frontier?run.wins:royale?.pwt?pwtProgress.run?.round:null,watch,doubles,side1,side2,key1,key2,name1,name2,label1,label2,difficulty,aiDifficulty,royale,initialFaints:challenge?run.faints||0:0},resume,{onError:()=>setStatus('Browser storage unavailable; this battle may not resume.')});
  for(const side of ['p1','p2']){const write=streams[side].write.bind(streams[side]);streams[side].write=command=>write(journal.command(side,command));}
  if(resume&&challenge)challengeProgress={...challengeProgress,run:{...run,faints:saved.initialFaints||0}};
  const tracked=challenge?[{side:'p1',sets:side1,opponentSets:side2,opponentKey:key2,opponent:label2,difficulty,selfDifficulty:''}]:[];
  for(const x of tracked){const focus=identifyMega(dex,builds,x.sets);x.metrics=createMetrics(focus,dex,x.side);x.meta={mega:focus?.id||'none',format,mode,difficulty:x.difficulty,selfDifficulty:x.selfDifficulty,opponentKey:x.opponentKey,opponent:x.opponent,size:x.sets.length};}
  session={streams,battleStream,journal,recordTelemetry:watch?null:createRecordTelemetry(),recordMeta:{format,difficulty,mode:challenge?'challenge':royale?(royale.legendary?'legendary':royale.pwt?'pwt':'royale'):frontier?'frontier':'practice',facility:frontier?run.facility:''},palace:!!(frontier&&run.facility==='palace'),challenge,frontier,royale,doubles,loneDoubles,watch,tracked,factoryOpponent:frontier&&run.facility==='factory'?JSON.parse(JSON.stringify(side2)):null,shinyTeam:side1,daily:watch?null:createDailyBattle(dex,side1,{difficulty,named:!!opponentTrainer&&!royale?.legendary}),feats:createBattleFeatTracker(dex,{doubles,enabled:!watch}),replay:createReplayRecorder({format,mode:challenge?'challenge':royale?(royale.legendary?'legendary':royale.pwt?'pwt':'royale'):frontier?'frontier':watch?'spectate':'practice',p1:label1,p2:label2}),shinies:createShinyBattle(shinyCollection,{enabled:!watch&&(!frontier||run.facility!=='factory'),rng:key=>battleShinyRoll(journal.seed,key),onUnlock:persistShinies})};renderParties();if(challenge)saveChallenge(challengeProgress.run.status==='battle'?challengeProgress:enterBattle(challengeProgress,catalog,dex));else renderChallenge();if(frontier){saveFrontier(frontierProgress.run.status==='battle'?frontierProgress:enterFrontier(frontierProgress));$('challenge-battle').hidden=true;}else renderFrontier();if(royale?.pwt)savePwt(pwtProgress.run.status==='battle'?pwtProgress:enterPwt(pwtProgress,royale));else renderPwt();renderRoyale();$('match-settings').open=false;lockSetup(true);arenaMessage('Preparing battle…');$('start').disabled=true;$('stop').disabled=false;
  clearActions(watch?'Watching AI battle…':'Preparing battle…');setStatus(resume?'Restoring saved battle…':'Battle in progress');window.scrollTo({top:0,behavior:'instant'});
  const ai2=new ArenaAI(streams.p2,dex,battleStream,{difficulty,palace:session.palace,ownSide:'p2'});
  const ai1=watch?new ArenaAI(streams.p1,dex,battleStream,{difficulty:aiDifficulty,ownSide:'p1'}):null;
  const failed=e=>{if(token===serial){log(String(e));const old=session;finish('Battle error');Promise.resolve(old?.streams.omniscient.writeEnd()).catch(()=>{})}};
  Promise.resolve(ai2.start()).catch(failed);
  // Only one reader consumes p1. Spectator AI choices are made AFTER visible playback.
  const playback=createPlayback({alive:()=>token===serial,getSpeed:()=>$('battle-speed').value,wait:ms=>journal.replaying&&ms!==40?Promise.resolve():new Promise(r=>setTimeout(r,ms)),present:line=>{
   if(ai1)ai1.observe(line);
   if(ai1&&line.startsWith('|error|')){ai1.receiveError(new Error(line.slice(7)));return ''}
   const message=event(line);if(message&&!(calcRequest?.teamPreview&&opponentTrainer))arenaMessage(message);return message;
  },request:r=>{
   if(watch){clearActions('Watching AI battle…');ai1.receiveRequest(r);return}
   partyTracker?.syncOwn(r);renderParties();announceShinies();
   if(!r.wait){
     if(r.teamPreview&&opponentTrainer){showLeadTrainer(opponentTrainer);arenaMessage(trainerIntroduction(opponentTrainer));}
     else if(r.teamPreview&&frontier){showLeadTrainer({key:'arena-generic',name:name2,role:'Frontier challenger'});arenaMessage(doubles?'Choose two leads':'Choose your lead');}
     else arenaMessage(r.teamPreview?(doubles&&!loneDoubles?'Choose two leads':'Choose your lead'):r.forceSwitch?'Choose a replacement':session.palace?'Your Pokémon choose their moves':doubles&&!loneDoubles?'Choose actions for both Pokémon':'Choose your move');
    }request(r);if(!r.wait&&journal.peek('p1')!==undefined)send(journal.peek('p1'));else if(!r.wait)setStatus('Battle in progress');
  },onEnd:(message,line)=>finish(message,line?.startsWith('|tie|')?'draw':line==='|win|'+name1?'win':'loss',line==='|win|'+name1?'p1':'p2'),onError:failed});
  (async()=>{for await(const chunk of streams.p1){if(token!==serial)return;playback.push(chunk)}})().catch(failed);
  await streams.omniscient.write('>start '+JSON.stringify({formatid:doubles?'gen9megaarenadoubles':'gen9megaarena',seed:journal.seed}));
   const shinyBattle=session.shinies;
   if(royale?.legendary)installLegendaryBattle(battleStream.battle,royale.legendary,royale);
   if(slots&&(challenge&&run.permanentFainting||frontier&&['pyramid','castle'].includes(run.facility))){session.carriedSlots=[...slots];session.carriedSize=run.team.length;}
   if(loneDoubles)battleStream.battle.megaArenaLoneSetup=initLoneDoubles;
   if(frontier&&run.facility==='arena'){
    $('arena-judging').hidden=false;$('arena-judging').textContent='Mind · Skill · Body — judging after three turns';
    battleStream.battle.megaArenaJudgingSetup=battle=>{battle.megaArenaJudge=createArenaJudge(battle);};
   }
   if(frontier&&run.facility==='arcade'){
    const modifier=arcadeEvent(run);$('arcade-modifier').hidden=false;$('arcade-modifier').textContent='Arcade roulette: '+modifier.name+' — '+modifier.description;
    battleStream.battle.megaArenaArcadeSetup=battle=>applyArcadeEvent(battle,run);
   }
   if(frontier&&run.facility==='pike')battleStream.battle.megaArenaPikeSetup=battle=>applyPikeHazard(battle,run);
   if(frontier&&run.facility==='castle')battleStream.battle.megaArenaCastleSetup=battle=>{session.castleParty=applyCastleHealth(battle,run);};
   if(frontier&&run.facility==='pyramid')battleStream.battle.megaArenaPyramidSetup=battle=>{session.pyramidParty=applyPyramidHealth(battle,run);};
   if(challenge&&run.permanentFainting){
    session.challengeCasualties=new Set();let originals=[];
    battleStream.battle.megaArenaChallengeSetup=battle=>{originals=battle.p1.pokemon.filter(mon=>!mon.fainted);session.challengeParty=applyCarriedStatuses(battle,originals,slots,run.conditions,run.team.length);};
    battleStream.battle.megaArenaChallengeFaint=mon=>{const i=originals.indexOf(mon);if(i>=0)session?.challengeCasualties?.add(slots[i]);};
   }
   battleStream.battle.megaArenaShinyEntry=pokemon=>{
    if(pokemon.side.id==='p1')session?.daily?.enter(pokemon.set.species);
    if(token!==serial||pokemon.side.id!=='p1'||watch)return;
    const species=pokemon.set.species;
    shinyBattle.enter(shinyKey(dex,species),species,pokemon.side.id);
   };
   await streams.omniscient.write('>player p1 '+JSON.stringify({name:name1,team:team1})+'\n>player p2 '+JSON.stringify({name:name2,team:team2}));
 }catch(e){log(String(e));if(resume&&!session){clearBattleResume(arenaStorage,resume);if(challenge&&challengeProgress.run?.status==='battle')saveChallenge(finishBattle(challengeProgress,'error'));if(frontier&&frontierProgress.run?.status==='battle')saveFrontier(finishFrontier(frontierProgress,'error'));if(royale?.pwt&&pwtProgress.run?.status==='battle')savePwt(finishPwt(pwtProgress,royale,'error'));}finish('Could not start battle: '+e.message)}
}
$('start').onclick=()=>start(!!pendingTrainer(),!!pendingFrontier,pendingRoyale);$('stop').onclick=()=>{const old=session;if((old?.challenge||old?.frontier||old?.royale)&&!confirm(old.royale?.legendary?'Forfeit this legendary boss battle?':old.royale?.pwt?'Forfeit this battle and end the PWT tournament?':old.royale?'Forfeit this Royale battle? Rank clears are retained.':old.frontier?'Forfeit this battle and end the Frontier streak?':'Forfeit this battle and end the regional challenge?'))return;finish('Battle ended','forfeit');try{old?.streams.omniscient.write('>forcewin p2')}catch{}};
$('exportlog').onclick=()=>{const url=URL.createObjectURL(new Blob([$('log').innerText],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='mega-arena-battle.txt';a.click();URL.revokeObjectURL(url)};
let dexPageIndex=0;
const readDexPresentation=createDexPresentationCache();let renderedDexPresentation=null;
function observeDexEncounter(line){
 const key=encounterFromLine(Dex,dex,catalog,line),next=recordEncounter(pokemonCollection,key);
 if(next===pokemonCollection)return;
 pokemonCollection=next;
 try{arenaStorage.setItem(COLLECTION_KEY,JSON.stringify(next));}catch(e){console.error('Pokédex encounter could not be saved:',e);}
 if(!$('dex').hidden)filterRoster();
}
function dexProgressBlock(row,compact=false){
 const box=element('section');box.className='dex-progress-row';
 if(!compact)box.append(element('strong',row.region));
 for(const [label,data] of [['Pokémon',row.pokemon],['Mega / Primal',row.megas],['Shiny',row.shinies]]){
  const cell=element('div'),percent=data.total?(100*data.owned/data.total).toFixed(1)+'%':'—';
  cell.className='dex-progress-cell';
  cell.append(element('span',label),element('strong',data.owned+' / '+data.total+' · '+percent));
  const meter=element('progress');meter.max=Math.max(1,data.total);meter.value=data.owned;meter.setAttribute('aria-label',row.region+' '+label+' completion');cell.append(meter);box.append(cell);
 }
 return box;
}
function showDexEntry(key){
 const p=catalog.find(x=>x.id===key);
 if(!p||!ownedBuild(pokemonCollection,p))return;
 const form=dex.species.get(p.label),base=dex.species.get(p.set.species),body=$('dex-entry-body'),dialog=$('dex-entry');
 $('dex-entry-title').textContent=displaySpecies(p.label);body.replaceChildren();
 const head=element('div');head.className='roster-heading';
 const title=element('div');title.append(element('strong','Owned · #'+String(form.num).padStart(4,'0')),typeRow(form.types));
 head.append(pokemonImage(p.label,'roster-sprite',collectionShiny(p.set.species)),title);body.append(head);const artControls=element('div');artControls.className='dex-art-controls';const zoom=button('Enlarge sprite',()=>{const expanded=head.classList.toggle('dex-art-expanded');zoom.textContent=expanded?'Reduce sprite':'Enlarge sprite';zoom.setAttribute('aria-pressed',String(expanded));});zoom.setAttribute('aria-pressed','false');artControls.append(zoom,shinyToggle(p.set.species,()=>showDexEntry(key)));body.append(artControls);
 const height=Number(form.heightm),weight=Number(form.weightkg);
 const custom=customMegas.find(m=>id(m.name)===key);
 const profile=element('p','Height: '+(height>0?height+' m':'Not recorded')+' · Weight: '+(weight>0?weight+' kg':'Not recorded')+(custom&&custom.heightm==null?' (base-form measurements until Mega dimensions are finalized)':''));
 const overview=element('section');overview.className='dex-detail-panel';overview.append(profile);body.append(overview);
 if(p.mega){
  overview.append(element('h3','Form entry'));
  const stats=form.baseStats,highest=Object.entries(stats).sort((a,b)=>b[1]-a[1])[0],names={hp:'HP',atk:'Attack',def:'Defense',spa:'Special Attack',spd:'Special Defense',spe:'Speed'};
  overview.append(element('p',displaySpecies(p.label)+' is a '+form.types.join('/')+' '+(form.forme==='Primal'?'Primal Reversion':'Mega Evolution')+' of '+displaySpecies(base.name)+'. Its highest base stat is '+names[highest[0]]+' ('+highest[1]+'), and its ability is '+form.abilities[0]+'.'));
  overview.append(element('p','Evolution requirement: '+(form.requiredItem||form.requiredItems?.join(' / ')||form.requiredMove||p.set.item||'Special battle requirement')));
 }
 const abilities=element('section');abilities.className='dex-detail-panel';abilities.append(element('h3','Abilities'));body.append(abilities);
 for(const name of [...new Set(Object.values(form.abilities||{}))]){const ab=dex.abilities.get(name),row=element('div');row.className='dex-ability';row.append(refButton('abilities',name),element('p',ab.desc||ab.shortDesc||'No description available.'));abilities.append(row);}
 const statPanel=element('section');statPanel.className='dex-detail-panel dex-stat-panel';statPanel.append(element('h3','Base stats · BST '+Object.values(form.baseStats).reduce((a,b)=>a+b,0)));body.append(statPanel);
 for(const [k,v] of Object.entries(form.baseStats)){const row=element('div');row.className='stat';const bar=element('div');bar.className='bar';const fill=element('i');fill.style.width=Math.min(100,v/180*100)+'%';bar.append(fill);row.append(element('span',k.toUpperCase()),element('strong',v),bar);statPanel.append(row);}
 if(p.mega){const crests=element('div');crests.append(crestList(p.id));body.append(crests);}
 // Legal moves come from the same National Dex pool as the set editor.
 const moves=element('details');moves.className='roster-details';moves.append(element('summary','Legal moves and battle properties'));
 const moveList=element('div');moves.append(moveList);
 moves.ontoggle=()=>{if(!moves.open||moveList.childElementCount)return;for(const m of legalMoves(Dex,dex,p.set.species)){const row=element('div');row.className='dex-move';row.append(refButton('moves',m.name),element('small',[m.type,m.category,m.basePower?m.basePower+' BP':'',m.accuracy===true?'Always hits':m.accuracy+'% accuracy',m.pp+' PP'].filter(Boolean).join(' · ')));moveList.append(row);}};
 body.append(moves);
 const sample=element('details');sample.className='roster-details';sample.append(element('summary','Sample Singles build'),describeSet(p.set,p.megaAbility));body.append(sample);
 body.append(button('View team build',()=>{dialog.close();$('build-filter').value=p.mega?'mega':'normal';$('build-search').value='';updatePicker();$('build-choice').value=p.id;pickerPage=Math.max(0,Math.floor(pickerResults.findIndex(x=>x.id===p.id)/BUILDS_PER_PAGE));renderBuildCards();updatePreview();openTab('teams');showSection($('build-preview'));}));
 if(!dialog.open)dialog.showModal();
}
function filterRoster(){
 if(!catalog||!$('roster')||$('dex').hidden)return;
 const presentation=readDexPresentation(dex,catalog,pokemonCollection,shinyCollection),{entries,totals}=presentation,all=totals[0];
 const region=$('dex-region');
 if(renderedDexPresentation!==presentation){
 const overview=$('dex-overview');overview.replaceChildren(dexProgressBlock(all,true),element('p',(all.pokemon.encountered+all.megas.encountered)+' encountered, not owned · '+(all.pokemon.unseen+all.megas.unseen)+' undiscovered'));
 const old=region.value;region.replaceChildren();const allOption=element('option','All regions');allOption.value='all';region.append(allOption);for(const t of totals.slice(1)){const o=element('option',t.region);o.value=t.region;region.append(o);}if([...region.options].some(o=>o.value===old))region.value=old;
 $('dex-regions').replaceChildren(...totals.slice(1).map(row=>dexProgressBlock(row)));renderedDexPresentation=presentation;
 }
 const page=dexPage(entries,{region:region.value,state:$('roster-filter').value,form:$('dex-form').value,query:$('roster-search').value,page:dexPageIndex});
 dexPageIndex=page.page;
 const list=$('roster'),fragment=document.createDocumentFragment();
 for(const row of page.rows){
  const card=element('article');card.className='roster-card dex-card';card.dataset.state=row.state;
  if(row.state==='unseen'){
   const mark=element('div','?');mark.className='dex-unknown';mark.setAttribute('aria-hidden','true');
   card.append(mark,element('h3','Unknown'),element('small','Not encountered'));
  }else{
   card.append(pokemonImage(row.name,'roster-sprite',row.state==='owned'&&row.shiny&&collectionShiny(row.name)),element('h3',displaySpecies(row.name)));
   if(row.state==='encountered')card.append(element('small','Encountered · Not owned'));
   else{card.append(element('small','Owned'+(row.shiny?' · Shiny unlocked':'')));if(row.shiny)card.append(shinyToggle(row.name));card.append(button('View entry',()=>showDexEntry(row.key)));}
  }
  fragment.append(card);
 }
 if(!page.total)fragment.append(element('p','No matching discovered forms.'));list.replaceChildren(fragment);
 $('roster-count').textContent=page.total+' matching entries';
 $('dex-page-label').textContent='Page '+(page.page+1)+' / '+page.pages;
 $('dex-prev').disabled=page.page===0;$('dex-next').disabled=page.page+1>=page.pages;
}
function initRoster(){
 $('dex-clear-filters').onclick=()=>{ $('dex-region').value='all';$('roster-filter').value='discovered';$('dex-form').value='all';$('roster-search').value='';dexPageIndex=0;filterRoster(); };
 for(const key of ['dex-region','roster-filter','dex-form'])$(key).onchange=()=>{dexPageIndex=0;filterRoster();};
 $('roster-search').oninput=()=>{dexPageIndex=0;filterRoster();};
 $('dex-prev').onclick=()=>{dexPageIndex--;filterRoster();};
 $('dex-next').onclick=()=>{dexPageIndex++;filterRoster();};
 $('dex-entry-close').onclick=()=>$('dex-entry').close();
 $('dex-rewards').onclick=openRewards;
 filterRoster();
}

function resumeLiveBattle(){
 if(!savedBattle)return;
 const c=savedBattle.config;
 if(c.kind==='four'){openTab(c.royal?'battleroyal':'multi');startFour(savedBattle);return;}
 const challenge=c.mode==='challenge',frontier=c.mode==='frontier',royale=c.royale||null;
 const mode=challenge?'challenge':frontier?'frontier':royale?.pwt?'pwt':null,run=challenge?challengeProgress.run:frontier?frontierProgress.run:royale?.pwt?pwtProgress.run:null;
 if(mode&&(!matchesBattleResume(savedBattle,mode,run)||!['ready','battle'].includes(run?.status))){clearBattleResume(arenaStorage,savedBattle);return;}
 openTab('battle');
 $('match-settings').hidden=challenge||frontier||!!royale;
 $('battle-format').value=c.doubles?'doubles':'singles';$('battle-mode').value=c.watch?'spectate':'human';
 void start(challenge,frontier,royale,savedBattle);
}

try{dex=Dex.mod('megaarena',makeMod(Dex));battleLog=createBattleLog({dex});if(!dex.species.get('Jolteon-Mega').exists||!dex.items.get('Jolteonite').exists)throw Error('Custom Dex did not load.');initBuilder();initDraft();initBattleSetup();if(labMode)initPlaytest();initStats();initHall();initChallenge();initRoster();initBackup();initDamageCalculator();initReplays();initAchievements();initCollection();initFrontier();initRoyale();initPwt();initDaily();initMulti();initLegendary();if(window.matchMedia('(max-width:700px)').matches)$('log-details').open=false;resumeLiveBattle();syncShell();initCloudSaves();}catch(e){setStatus('Engine initialization error: '+e.message);log(String(e));$('start').disabled=true}
