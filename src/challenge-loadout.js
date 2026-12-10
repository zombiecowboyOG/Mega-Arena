// Editable preview for a completed Nuzlocke draft. The selected species and
// Mega identity are immutable during set editing and validated again at lock.
import {id,occupiesMegaSlot,isMegaEquivalentItem,rayquazaMegaSet,arceusMegaSet,arceusAttunement} from './roster.js';
import {draftMegas,finishDraft} from './team-modes.js';
import {cloneSet} from './team-builder.js';
import {requireValidTeam} from './validation.js';
function draftContext(catalog,run,key){
 if(run?.status!=='draft'||run.picks?.length!==6)throw Error('Finish all six draft picks first.');
 const picks=run.picks.map(k=>catalog.find(p=>p.id===k&&!p.mega));
 if(picks.some(p=>!p))throw Error('A drafted Pokémon is no longer available.');
 const selected=draftMegas(catalog,picks).find(x=>x.key===key);
 if(!selected)throw Error('Select an available Mega from your drafted Pokémon.');
 return {picks,selected};
}
export function validateDraftLoadout(Dex,dex,catalog,run,loadout){
 const {picks,selected}=draftContext(catalog,run,loadout?.key);
 const team=loadout?.team;
 if(!Array.isArray(team)||team.length!==6)throw Error('The draft must contain all six selected Pokémon.');
 for(const [i,set] of team.entries()){
  if(id(set.species)!==id(i===selected.index?selected.preset.set.species:picks[i].set.species))throw Error('Drafted Pokémon and forms cannot be replaced.');
  if(i===selected.index){
   const expected=selected.preset.set;
   if(rayquazaMegaSet(expected)){
    if(!rayquazaMegaSet(set)||isMegaEquivalentItem(dex.items.get(set.item||'')))throw Error('The selected Mega Rayquaza must retain Dragon Ascent and cannot use another Mega item.');
   }else if(selected.preset.id==='arceusmega'){
    if(!arceusMegaSet(set))throw Error('Mega Arceus must retain an Arceusite attunement.');
    if(run.league?.kind==='monotype'&&arceusAttunement(set.item)!==run.league.value)throw Error('Arceus attunement must match the league type.');
   }else if(id(set.item||'')!==id(expected.item||'')||!occupiesMegaSlot(dex,set))throw Error('The selected Mega must retain its assigned Mega Stone or Primal Orb.');
  }else if(occupiesMegaSlot(dex,set))throw Error('Only your selected Mega can occupy the Mega slot.');
 }
 requireValidTeam(Dex,dex,team);
 return selected;
}
export function selectDraftLoadout(Dex,dex,catalog,run,key,baselineCatalog=catalog){
 const {picks,selected}=draftContext(catalog,run,key);
 const baseline=finishDraft(baselineCatalog,picks.map(p=>baselineCatalog.find(x=>x.id===p.id)),key);
 const previous=run.draftLoadout;
 // Only the former and new Mega slots revert to their corresponding samples.
 // Preserve every other customized slot when changing the Mega.
 const old=previous&&draftMegas(catalog,picks).find(x=>x.key===previous.key);
 if(previous?.key===key)return previous;
 const team=baseline.map((set,i)=>old&&i!==old.index&&i!==selected.index&&previous.team?.[i]?cloneSet(previous.team[i]):cloneSet(set));
 const loadout={key,team};validateDraftLoadout(Dex,dex,catalog,run,loadout);return loadout;
}
export function editDraftSlot(Dex,dex,catalog,run,index,set){
 if(!Number.isInteger(index)||index<0||index>=6||!run.draftLoadout)throw Error('Choose your draft Mega first.');
 const loadout={key:run.draftLoadout.key,team:run.draftLoadout.team.map((s,i)=>cloneSet(i===index?set:s))};
 validateDraftLoadout(Dex,dex,catalog,run,loadout);return loadout;
}
export function draftSlotSample(catalog,run,index){
 const {picks,selected}=draftContext(catalog,run,run.draftLoadout?.key);
 return index===selected.index?selected.preset:picks[index];
}
export function draftItemAllowed(dex,sample,item){
 const value=item.value??item.name;
 if(sample.id==='arceusmega')return !!arceusAttunement(value);
 if(sample.mega&& !rayquazaMegaSet(sample.set))return id(value||'')===id(sample.set.item||'');
 return !isMegaEquivalentItem(dex.items.get(value||''));
}
