import {id,canonicalForm} from './roster.js';
import {formGeneration} from './specialized-leagues.js';
import {shinyKey,hasShiny} from './shinies.js';
import {displaySpecies} from './protocol.js';
export const dexRegions=['Kanto','Johto','Hoenn','Sinnoh','Unova','Kalos','Alola','Galar','Hisui','Paldea'];
const generationRegions=['','Kanto','Johto','Hoenn','Sinnoh','Unova','Kalos','Alola','Galar','Paldea'];
const hisui=new Set(['wyrdeer','kleavor','ursaluna','basculegion','sneasler','overqwil','enamorus']);
export function dexRegion(dex,p){
 const s=dex.species.get(p.set.species);
 if(s.forme?.startsWith('Bloodmoon'))return 'Paldea';
 for(const [form,region] of [['Alola','Alola'],['Galar','Galar'],['Hisui','Hisui'],['Paldea','Paldea']])if(s.forme===form||s.forme?.startsWith(form+'-'))return region;
 if(hisui.has(id(s.baseSpecies||s.name)))return 'Hisui';
 return generationRegions[formGeneration(dex,s.name)]||'Other';
}
export function encounterFromLine(Dex,dex,catalog,line){
 const [,kind,actor,details]=String(line).split('|');
 if(!['switch','drag','replace','detailschange','-formechange'].includes(kind)||!/^p[1-4][a-d]?: /.test(actor||'')||!details)return null;
 const name=details.split(',')[0],s=dex.species.get(name);
 if(!s.exists)return null;
 const direct=catalog.find(p=>p.id===s.id);
 if(direct)return direct.id;
 const canonical=canonicalForm(Dex,s);
 return catalog.find(p=>p.id===canonical?.id)?.id||null;
}
export function recordEncounter(collection,key){
 if(!key||collection.pokemon.includes(key)||collection.megas.includes(key)||collection.seen?.includes(key))return collection;
 return {...collection,seen:[...(collection.seen||[]),key].sort()};
}
export function dexEntries(dex,catalog,collection,shinies){
 const owned=new Set([...collection.pokemon,...collection.megas]),seen=new Set(collection.seen||[]);
 return catalog.map(p=>({p,region:dexRegion(dex,p),state:owned.has(p.id)?'owned':seen.has(p.id)?'encountered':'unseen',shiny:hasShiny(shinies,shinyKey(dex,p.set.species))&&owned.has(p.id)}));
}
function summary(rows){
 const regular=rows.filter(x=>!x.p.mega),megas=rows.filter(x=>x.p.mega);
 const counts=xs=>({total:xs.length,owned:xs.filter(x=>x.state==='owned').length,encountered:xs.filter(x=>x.state==='encountered').length,unseen:xs.filter(x=>x.state==='unseen').length});
 return {pokemon:counts(regular),megas:counts(megas),shinies:{owned:regular.filter(x=>x.shiny).length,total:regular.length}};
}
export function dexTotals(entries){
 return [{region:'All regions',...summary(entries)},...[...dexRegions,'Other'].map(region=>({region,...summary(entries.filter(x=>x.region===region))})).filter(x=>x.pokemon.total+x.megas.total>0)];
}
// Public-facing records intentionally omit all identifying data for unseen
// entries and all battle data for encountered-but-unowned entries.
export function dexPage(entries,{region='all',state='all',form='all',query='',page=0,size=36}={}){
 const q=id(query);
 const rows=entries.filter(x=>(region==='all'||x.region===region)&&(state==='all'||state==='discovered'&&x.state!=='unseen'||state==='locked'&&x.state!=='owned'||state==='shiny'&&x.shiny||state===x.state)&&(form==='all'||(form==='mega')===x.p.mega)&&(!q||x.state!=='unseen'&&(id(x.p.label).includes(q)||id(displaySpecies(x.p.label)).includes(q))));
 const pages=Math.max(1,Math.ceil(rows.length/size)),index=Math.max(0,Math.min(page,pages-1));
 return {total:rows.length,pages,page:index,rows:rows.slice(index*size,(index+1)*size).map(x=>x.state==='unseen'?{state:'unseen'}:x.state==='encountered'?{state:'encountered',name:x.p.label}:{state:'owned',name:x.p.label,key:x.p.id,shiny:x.shiny})};
}

// Only presentation data is memoized. Search, region, and page changes do not
// alter ownership. Fingerprint IDs (including in-place mutations) so unlocks and
// encounters cannot leave stale visibility or collection totals.
export function createDexPresentationCache(){
 let previous=null;
 return (dex,catalog,collection,shinies)=>{
  const key=JSON.stringify([collection.pokemon,collection.megas,collection.seen||[],Object.keys(shinies.unlocked)]);
  if(previous?.dex===dex&&previous.catalog===catalog&&previous.key===key)return previous.value;
  const entries=dexEntries(dex,catalog,collection,shinies),value={entries,totals:dexTotals(entries)};
  previous={dex,catalog,key,value};return value;
 };
}
