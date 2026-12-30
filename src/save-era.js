// The public launch starts a new save era. Old open tabs can only write legacy
// keys; their writes can never be loaded into the new era. Do not date-reset
// or clear the entire origin: new saves must survive every later browser load.
export const SAVE_ERA='world-1';
export const LEGACY_SAVE_KEYS=Object.freeze([
 "mega.teams.v1",
 "mega.team1",
 "mega.personal-presets.v1",
 "mega.shinies.v1",
 "mega.nuzlocke.v1",
 "mega.stats.v1",
 "mega.replays.v1",
 "mega.active-battle.v1",
 "mega.feats.v1",
 "mega.collection.v1",
 "mega.frontier.v1",
 "mega.royale.v1",
 "mega.pwt.v1",
 "mega.difficulty",
 "mega.difficulty1",
 "mega.battle-speed"
]);
export function eraKey(key){
 if(!LEGACY_SAVE_KEYS.includes(key))throw Error('Unknown Arena save key: '+key);
 return 'mega.'+SAVE_ERA+'.'+key.slice(5);
}
export function openArenaStorage(getStorage,onWrite=()=>{}){
 let reset=false,hasCurrentSave=false;
 try{hasCurrentSave=LEGACY_SAVE_KEYS.some(key=>getStorage().getItem(eraKey(key))!==null);}catch{}
 // Best effort even when browser storage is blocked or an old tab rewrites
 // a legacy key. No legacy values are ever read as current progress.
 for(const key of LEGACY_SAVE_KEYS){
  try{const storage=getStorage();if(storage.getItem(key)!==null){storage.removeItem(key);reset=true;}}catch{}
 }
 return {reset:reset&&!hasCurrentSave,storage:{
  getItem:key=>getStorage().getItem(eraKey(key)),
  setItem:(key,value)=>{getStorage().setItem(eraKey(key),value);onWrite();},
  removeItem:key=>{getStorage().removeItem(eraKey(key));onWrite();}
 }};
}
