// Browser-local named team collection. Store Showdown text, not engine objects,
// so imported/customized sets survive version changes and can be backed up.
export const teamFormats=['singles','doubles'];
export const teamFormatLabel=f=>f==='doubles'?'Doubles':'Singles';
const clone=x=>JSON.parse(JSON.stringify(x));
const cleanName=s=>String(s||'').trim().slice(0,80);
const isTeam=t=>t&&typeof t.id==='string'&&t.id.length>0&&cleanName(t.name)&&teamFormats.includes(t.format)&&typeof t.text==='string'&&t.text.trim();
export const emptyLibrary=()=>({version:1,teams:[],selected:{singles:null,doubles:null},format:'singles'});
export function loadLibrary(raw,legacy=''){
 try{
  const p=JSON.parse(raw);
  if(p?.version===1&&Array.isArray(p.teams)&&p.teams.every(isTeam)&&new Set(p.teams.map(t=>t.id)).size===p.teams.length){
   return {...emptyLibrary(),...p,selected:{...emptyLibrary().selected,...p.selected},format:teamFormats.includes(p.format)?p.format:'singles'};
  }
 }catch{}
 const lib=emptyLibrary();
 if(typeof legacy==='string'&&legacy.trim()){
  const t={id:'legacy',name:'Original saved team',format:'singles',text:legacy,updatedAt:new Date().toISOString()};
  lib.teams.push(t);lib.selected.singles=t.id;
 }
 return lib;
}
export const teamsFor=(lib,format)=>lib.teams.filter(t=>t.format===format);
export const getTeam=(lib,id)=>lib.teams.find(t=>t.id===id)||null;
export function selectTeam(lib,format,id=null){
 if(!teamFormats.includes(format))throw Error('Invalid team format.');
 if(id&&getTeam(lib,id)?.format!==format)throw Error('Team does not belong to this collection.');
 return {...lib,format,selected:{...lib.selected,[format]:id}};
}
function nextId(lib){let n=Date.now().toString(36),i=0;while(getTeam(lib,'team-'+n+'-'+i))i++;return 'team-'+n+'-'+i;}
function distinctName(lib,format,name,except=null){
 const used=new Set(teamsFor(lib,format).filter(t=>t.id!==except).map(t=>t.name.toLowerCase()));
 let value=cleanName(name)||'Untitled team',i=2;
 while(used.has(value.toLowerCase())){const suffix=' ('+i+++')';value=(cleanName(name)||'Untitled team').slice(0,80-suffix.length)+suffix;}
 return value;
}
export function saveNamedTeam(lib,{id=null,name,format,text}){
 if(!teamFormats.includes(format))throw Error('Choose Singles or Doubles.');
 if(!cleanName(name))throw Error('Enter a team name.');
 if(typeof text!=='string'||!text.trim())throw Error('Add at least one Pokémon.');
 const existing=id?getTeam(lib,id):null;
 if(id&&(!existing||existing.format!==format))throw Error('Saved team not found in this collection.');
 const team={id:existing?.id||nextId(lib),name:distinctName(lib,format,name,existing?.id),format,text:text.trim(),updatedAt:new Date().toISOString()};
 const teams=existing?lib.teams.map(t=>t.id===id?team:t):[...lib.teams,team];
 return selectTeam({...lib,teams},format,team.id);
}
export function duplicateTeam(lib,id){
 const t=getTeam(lib,id);if(!t)throw Error('Select a saved team.');
 return saveNamedTeam(lib,{name:t.name+' copy',format:t.format,text:t.text});
}
export function deleteTeam(lib,id){
 const t=getTeam(lib,id);if(!t)throw Error('Select a saved team.');
 const teams=lib.teams.filter(x=>x.id!==id),selected={...lib.selected};
 if(selected[t.format]===id)selected[t.format]=null;
 return {...lib,teams,selected};
}
export function exportLibrary(lib){return JSON.stringify({version:1,teams:clone(lib.teams)},null,2);}
export function importLibrary(lib,raw){
 let parsed;try{parsed=JSON.parse(raw)}catch{throw Error('Invalid team collection JSON.');}
 if(parsed?.version!==1||!Array.isArray(parsed.teams)||!parsed.teams.every(isTeam))throw Error('Invalid team collection.');
 let next=lib;
 for(const t of parsed.teams){if(next.teams.some(x=>x.format===t.format&&x.name===t.name&&x.text===t.text))continue;next=saveNamedTeam(next,{name:t.name,format:t.format,text:t.text});}
 // Import merges rather than overwrites; retain current format and selection.
 return {...next,format:lib.format,selected:{...lib.selected}};
}
