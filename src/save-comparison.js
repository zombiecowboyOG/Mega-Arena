import {achievements} from './achievements.js';
import {ballRank} from './nuzlocke.js';

// Compare identities as well as totals. Two saves can have equal counts
// but different unlocks. Preview never changes progress or awards credits.
function transferRecords(d){
 const earned=achievements(d.nuzlocke,d.stats,d.shinies,d.feats,d.frontier,d.royale,d.pwt).filter(a=>a.earned);
 const crests=new Map();
 for(const [mega,records] of Object.entries(d.nuzlocke.badges)){
  for(const [region,record] of Object.entries(records))crests.set(mega+':'+region,record);
 }
 return {
  'Achievements':new Set(earned.map(a=>a.id)),
  'Regional crests':crests,
  'Owned Pokémon':new Set(d.collection.pokemon),
  'Owned Megas':new Set(d.collection.megas),
  'Shiny unlocks':new Set(Object.keys(d.shinies.unlocked))
 };
}
export function compareTransfer(current,incoming){
 const local=transferRecords(current),backup=transferRecords(incoming);
 return Object.entries(local).map(([label,here])=>{
  const there=backup[label];
  let missing=0,reduced=0;
  for(const key of here.keys()){
   if(!there.has(key))missing++;
   else if(here instanceof Map){
    const a=here.get(key),b=there.get(key);
    if(ballRank(a)>ballRank(b)||a.clears>b.clears)reduced++;
   }
  }
  return {label,here:here.size,backup:there.size,missing,reduced};
 });
}
