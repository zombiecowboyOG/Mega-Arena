import {SAVE_ERA} from './save-era.js';
import {ROYALE_KEY,freshRoyale,validRoyale,loadRoyale} from './royale.js';
import {PWT_KEY,freshPwt,validPwt,loadPwt} from './pwt.js';
import {validCarriedStatuses} from './carried-status.js';
// Versioned, explicit full-save snapshot. Only known Arena save keys are written.
// Never merge counters or duplicate Hall clears on repeated restores.
import {loadLibrary} from './team-library.js';
import {loadPersonalPresets,PERSONAL_PRESETS_KEY} from './personal-presets.js';
import {validDaily} from './daily-challenges.js';
import {loadShinies,SHINY_STORAGE_KEY} from './shinies.js';
import {validLeague} from './specialized-leagues.js';
import {loadProgress,getRegion,routeFor,trainerVictoryKeys,validFaintedSlots,challengeSurvivors,minimumSurvivors} from './nuzlocke.js';
import {loadStats} from './statistics.js';
import {getTrainer} from './trainers.js';
import {REPLAY_KEY,REPLAY_LIMIT,emptyReplays,validReplay,loadReplays} from './replays.js';
import {FEAT_KEY,emptyFeats,validFeats,loadFeats} from './battle-feats.js';
import {COLLECTION_KEY,freshCollection,validCollection,loadCollection} from './collection.js';
import {FRONTIER_KEY,freshFrontier,validFrontier,loadFrontier,frontierSymbolCount} from './frontier.js';
export const BACKUP_FORMAT='mega-arena-save';
export const MAX_BACKUP_BYTES=16*1024*1024;
const formats=['singles','doubles'],difficulties=['easy','normal','hard'],speeds=['fast','normal','slow'];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=x=>typeof x==='string'&&x.length>0;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const version=x=>obj(x)&&x.version===1;
const assert=(ok,msg)=>{if(!ok)throw Error('Invalid backup: '+msg);};
const setShape=s=>obj(s)&&str(s.species)&&Array.isArray(s.moves)&&s.moves.length>0&&s.moves.length<=4&&s.moves.every(str);
const teamShape=t=>Array.isArray(t)&&t.length===6&&t.every(setShape);
const safeId=x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x);
function noUnsafeKeys(x){
 if(!x||typeof x!=='object')return;
 for(const [k,v] of Object.entries(x)){assert(!['__proto__','constructor','prototype'].includes(k),'unsafe object key');noUnsafeKeys(v);}
}
function validateProgress(p){
 assert(version(p)&&obj(p.badges)&&Array.isArray(p.hall),'regional progress');
 assert(p.defeatedTrainers===undefined||Array.isArray(p.defeatedTrainers)&&p.defeatedTrainers.every(k=>str(k)&&getTrainer(k)),'defeated trainer keys');
 for(const [mega,records] of Object.entries(p.badges)){
  assert(safeId(mega)&&obj(records),'crest record');
  for(const [key,r] of Object.entries(records)){
   const [region,format,...extra]=key.split(':');
   assert(getRegion(region)&&!extra.length&&(!format||format==='doubles')&&obj(r)&&difficulties.includes(r.difficulty)&&count(r.clears),'crest '+key);
  }
 }
 const ids=new Set();
 assert(p.specializedHall===undefined||Array.isArray(p.specializedHall),'specialized league records');
 for(const h of [...p.hall,...(p.specializedHall||[])]){
  assert(obj(h)&&str(h.id)&&!ids.has(h.id)&&getRegion(h.region)&&formats.includes(h.format)&&difficulties.includes(h.difficulty)&&safeId(h.mega)&&teamShape(h.team)&&Array.isArray(h.route)&&h.route.length>0&&h.route.every(str)&&Array.isArray(h.history)&&['pokeball','greatball','ultraball','masterball'].includes(h.tier),'Hall of Fame entry');
  assert(validLeague(h.league)&&((p.specializedHall||[]).includes(h)?!!h.league:!h.league),'Hall league restriction');
  assert(h.permanentFainting===undefined||typeof h.permanentFainting==='boolean'&&validFaintedSlots(h.faintedSlots),'Hall fainted slots');
  ids.add(h.id);
 }
 const r=p.run;
 if(r===null)return;
 assert(obj(r)&&str(r.id)&&getRegion(r.region)&&formats.includes(r.format)&&difficulties.includes(r.difficulty)&&['draft','refill','ready','failed','complete'].includes(r.status)&&Array.isArray(r.picks)&&r.picks.length<=6&&r.picks.every(safeId)&&new Set(r.picks).size===r.picks.length&&Array.isArray(r.choices)&&r.choices.every(safeId)&&Array.isArray(r.history),'regional run (cannot restore a battle in progress)');
 assert(validLeague(r.league),'regional league restriction');
 assert(Array.isArray(r.route)&&r.route.length>0&&r.route.every(k=>str(k)&&getTrainer(k))&&count(r.stage)&&r.stage<=r.route.length,'regional route');
 if(['refill','ready','complete'].includes(r.status))assert(teamShape(r.team)&&safeId(r.mega)&&r.picks.length===6,'locked regional team');
 assert(r.permanentFainting===undefined||typeof r.permanentFainting==='boolean'&&validFaintedSlots(r.faintedSlots),'regional fainted slots');
 assert(r.conditions===undefined||r.permanentFainting===true&&validCarriedStatuses(r.conditions,6)&&!r.conditions.some((s,i)=>s!==null&&r.faintedSlots.includes(i)),'regional persistent conditions');
 assert(r.bannedFamilies===undefined||r.permanentFainting===true&&Array.isArray(r.bannedFamilies)&&r.bannedFamilies.every(safeId)&&new Set(r.bannedFamilies).size===r.bannedFamilies.length,'regional banned families');
 if(r.status==='refill')assert(r.permanentFainting===true&&r.stage<r.route.length&&r.faintedSlots.length>0&&Array.isArray(r.refillChoices)&&r.refillChoices.length>=1&&r.refillChoices.length<=3&&r.refillChoices.every(safeId)&&new Set(r.refillChoices).size===r.refillChoices.length,'replacement draft');
 if(r.status==='ready')assert(r.stage<r.route.length&&challengeSurvivors(r).length>=minimumSurvivors(r.format),'ready run stage');
 if(r.status==='complete')assert(r.stage===r.route.length,'completed run stage');
 if(r.status==='draft'){
  assert(r.stage===0&&r.team===null&&(r.picks.length===6?r.choices.length===0:r.choices.length===3||!!r.league&&r.choices.length>=1&&r.choices.length<=3),'unfinished draft');
  if(r.draftLoadout!=null)assert(r.picks.length===6&&obj(r.draftLoadout)&&/^([0-5]):[a-z0-9]+$/.test(r.draftLoadout.key)&&teamShape(r.draftLoadout.team),'edited draft');
 }
 if(r.team!=null)assert(teamShape(r.team),'saved regional team');
}
function validatePayload(d){
 assert(obj(d),'missing save data');noUnsafeKeys(d);
 const {teams,presets,shinies,nuzlocke,stats,preferences,replays=emptyReplays(),feats=emptyFeats(),collection=freshCollection(),frontier=freshFrontier(),royale=freshRoyale(),pwt=freshPwt()}=d;
 assert(validFrontier(frontier),'Frontier progression');
 assert(validRoyale(royale),'Royale progression');
 assert(validPwt(pwt),'PWT progression');
 assert(validCollection(collection),'Pokémon collection');
 assert(validFeats(feats),'battle feats');
 assert(version(replays)&&Array.isArray(replays.replays)&&replays.replays.length<=REPLAY_LIMIT&&replays.replays.every(validReplay)&&new Set(replays.replays.map(r=>r.id)).size===replays.replays.length,'recent replays');
 assert(version(teams)&&Array.isArray(teams.teams)&&obj(teams.selected)&&formats.includes(teams.format),'team collection');
 assert(teams.teams.every(t=>obj(t)&&str(t.id)&&str(t.name)&&formats.includes(t.format)&&str(t.text))&&new Set(teams.teams.map(t=>t.id)).size===teams.teams.length,'saved teams');
 for(const f of formats)assert(teams.selected[f]===null||teams.teams.some(t=>t.id===teams.selected[f]&&t.format===f),'selected team');
 assert(version(presets)&&formats.every(f=>obj(presets[f])&&Object.entries(presets[f]).every(([k,v])=>safeId(k)&&setShape(v))),'personal presets');
 assert(shinies?.daily===undefined||validDaily(shinies.daily),'daily shiny progression');
 assert(version(shinies)&&obj(shinies.unlocked)&&Object.entries(shinies.unlocked).every(([k,v])=>safeId(k)&&typeof v==='boolean'),'shiny collection');
 validateProgress(nuzlocke);
 assert(version(stats)&&obj(stats.rows)&&Object.values(stats.rows).every(r=>obj(r)&&str(r.mode)&&count(r.battles)),'battle statistics');
 for(const r of Object.values(stats.rows).filter(r=>r.mode==='challenge')){
  assert(formats.includes(r.format)&&difficulties.includes(r.difficulty)&&safeId(r.mega||'none')&&str(r.opponentKey)&&str(r.opponent)&&['wins','losses','draws','forfeits','transformed','survived'].every(k=>r[k]===undefined||count(r[k])),'Nuzlocke statistics row');
 }
 assert(obj(preferences)&&difficulties.includes(preferences.difficulty)&&difficulties.includes(preferences.difficulty1)&&speeds.includes(preferences['battle-speed']),'battle preferences');
 // Use the existing schema loaders for compatibility and filter obsolete practice rows.
 return {teams:loadLibrary(JSON.stringify(teams)),presets:loadPersonalPresets(JSON.stringify(presets)),shinies:loadShinies(JSON.stringify(shinies)),nuzlocke:{...loadProgress(JSON.stringify(nuzlocke)),defeatedTrainers:trainerVictoryKeys(nuzlocke,stats)},stats:loadStats(JSON.stringify(stats)),replays:loadReplays(JSON.stringify(replays)),feats:loadFeats(JSON.stringify(feats)),collection:loadCollection(JSON.stringify(collection)),frontier:loadFrontier(JSON.stringify(frontier)),royale:loadRoyale(JSON.stringify(royale)),pwt:loadPwt(JSON.stringify(pwt)),preferences:{difficulty:preferences.difficulty,difficulty1:preferences.difficulty1,'battle-speed':preferences['battle-speed']}};
}
export function makeBackup(data,createdAt=new Date().toISOString()){
 return {format:BACKUP_FORMAT,version:1,saveEra:SAVE_ERA,createdAt,data:validatePayload(data)};
}
export function parseBackup(text){
 if(typeof text!=='string'||text.length>MAX_BACKUP_BYTES)throw Error('Backup file is too large.');
 let doc;try{doc=JSON.parse(text)}catch{throw Error('Invalid backup JSON.');}
 assert(obj(doc)&&doc.format===BACKUP_FORMAT&&doc.version===1,'unsupported file format or version');
 assert(doc.saveEra===SAVE_ERA,'this backup is not compatible with the current game version.');
 assert(str(doc.createdAt)&&Number.isFinite(Date.parse(doc.createdAt)),'missing creation date');
 return {format:BACKUP_FORMAT,version:1,saveEra:SAVE_ERA,createdAt:doc.createdAt,data:validatePayload(doc.data)};
}
export function backupSummary(doc){
 const d=doc.data;
 return {teams:d.teams.teams.length,presets:formats.reduce((n,f)=>n+Object.keys(d.presets[f]).length,0),shinies:Object.keys(d.shinies.unlocked).length,crests:Object.values(d.nuzlocke.badges).reduce((n,r)=>n+Object.keys(r).length,0),hall:d.nuzlocke.hall.length,replays:d.replays.replays.length,feats:d.feats.earned.length,pokemon:d.collection.pokemon.length,megas:d.collection.megas.length,frontierSymbols:frontierSymbolCount(d.frontier),royaleClears:d.royale.singles.cleared+d.royale.doubles.cleared,pwtWins:Object.values(d.pwt.records).reduce((n,r)=>n+r.wins,0),battles:Object.values(d.stats.rows).reduce((n,r)=>n+r.battles,0),run:d.nuzlocke.run?d.nuzlocke.run.region+' · '+d.nuzlocke.run.status+' · '+d.nuzlocke.run.picks.length+'/6 picks · '+d.nuzlocke.run.stage+' victories':'None'};
}
// Validate before any mutation. Roll back in reverse order if storage is full or unavailable.
export function restoreBackup(storage,doc){
 const d=parseBackup(JSON.stringify(doc)).data;
 const writes=[['mega.teams.v1',JSON.stringify(d.teams)],[PERSONAL_PRESETS_KEY,JSON.stringify(d.presets)],[SHINY_STORAGE_KEY,JSON.stringify(d.shinies)],['mega.nuzlocke.v1',JSON.stringify(d.nuzlocke)],['mega.stats.v1',JSON.stringify(d.stats)],[REPLAY_KEY,JSON.stringify(d.replays)],[FEAT_KEY,JSON.stringify(d.feats)],[COLLECTION_KEY,JSON.stringify(d.collection)],[FRONTIER_KEY,JSON.stringify(d.frontier)],[ROYALE_KEY,JSON.stringify(d.royale)],[PWT_KEY,JSON.stringify(d.pwt)],...Object.entries(d.preferences).map(([k,v])=>['mega.'+k,v]),['mega.team1',null]];
 const previous=writes.map(([k])=>[k,storage.getItem(k)]),changed=[];
 try{
  for(let i=0;i<writes.length;i++){const [key,value]=writes[i];if(value===null)storage.removeItem(key);else storage.setItem(key,value);changed.push(i);}
 }catch(e){
  let rollbackFailed=false;
  for(const i of changed.reverse())try{const [key,value]=previous[i];if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{rollbackFailed=true;}
  throw Error(rollbackFailed?'Restore failed and browser storage could not fully roll back. Keep your backup file.':'Restore failed; existing save data was preserved.');
 }
 return d;
}
