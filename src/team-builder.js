// Showdown-compatible visual set editor helpers. Never mutate catalog sample sets.
import {Teams} from '@pkmn/sim';
import {id,isOtherGimmickItem,isOtherGimmickMove,isMegaEquivalentItem,checkReleaseSet,rayquazaMegaSet,arceusMegaSet,arceusTypes,arceusStoneFor,arceusAttunement} from './roster.js';
import {poolFor,moveId} from './builds.js';
import {requireValidTeam} from './validation.js';
export const statKeys=['hp','atk','def','spa','spd','spe'];
export const statNames={hp:'HP',atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed'};
export const cloneSet=s=>({...s,moves:[...(s.moves||[])],evs:{...s.evs},ivs:{...s.ivs}});
export function sampleForSet(catalog,set){
 const same=catalog.filter(p=>id(p.set.species)===id(set.species));
 return same.find(p=>p.mega&&p.id==='arceusmega'&&arceusMegaSet(set))||same.find(p=>p.mega&&p.set.item&&id(p.set.item)===id(set.item))||
  same.find(p=>p.mega&&id(set.species)==='rayquaza'&&rayquazaMegaSet(set))||
  same.find(p=>!p.mega)||same[0]||null;
}
export function megaFormForSet(dex,catalog,set){
 const p=sampleForSet(catalog,set);
 if(p?.id==='arceusmega'&&arceusMegaSet(set))return {...dex.species.get(p.label),types:[arceusAttunement(set.item)]};
 return p?.mega&&(p.set.item&&id(p.set.item)===id(set.item)||id(set.species)==='rayquaza'&&rayquazaMegaSet(set))?dex.species.get(p.label):null;
}
export function legalItems(Dex,dex,catalog,set){
 const base=dex.species.get(set.species);
 const byId=new Map([...Dex.items.all().map(x=>dex.items.get(x.name)),...catalog.filter(p=>p.mega&&id(p.set.species)===base.id&&p.set.item).map(p=>dex.items.get(p.set.item))].map(x=>[x.id,x]));
 const allowedMega=new Set(catalog.filter(p=>p.mega&&id(p.set.species)===base.id).map(p=>id(p.set.item)));
 if(base.id==='arceus'&&catalog.some(p=>p.id==='arceusmega'))for(const type of arceusTypes){const item=dex.items.get(arceusStoneFor(type));byId.set(item.id,item);allowedMega.add(item.id);}
 const choices=[];
 for(const item of byId.values()){
  if(!item.exists||!item.id||isOtherGimmickItem(item))continue;
  if(isMegaEquivalentItem(item)&&!allowedMega.has(item.id))continue;
  if(item.isNonstandard&&!['Past','Unobtainable'].includes(item.isNonstandard)&&!isMegaEquivalentItem(item))continue;
  if(base.requiredItems?.length&&!base.requiredItems.some(n=>id(n)===item.id)||base.requiredItem&&id(base.requiredItem)!==item.id)continue;
  try{checkReleaseSet(Dex,dex,{species:base.name,item:item.name,moves:[]});choices.push(item);}catch{}
 }
 try{checkReleaseSet(Dex,dex,{species:base.name,item:'',moves:[]});if(!base.requiredItem&&!base.requiredItems?.length)choices.unshift({id:'',name:'No item',value:''});}catch{}
 return choices.sort((a,b)=>a.id&&b.id?a.name.localeCompare(b.name):a.id?1:b.id?-1:0);
}
export function legalMoves(Dex,dex,species){
 const base=Dex.species.get(species),pool=poolFor(Dex,base);
 const list=Dex.moves.all().map(m=>dex.moves.get(m.name)).filter(m=>m.exists&&m.id&&!isOtherGimmickMove(m)&&(pool.has(moveId(m.name))||base.id==='smeargle'&&!m.flags?.nosketch&&m.id!=='struggle'));
 // Explicitly added custom learnset entries may not appear in the upstream list.
 for(const key of pool){const m=dex.moves.get(key);if(m.exists&&!isOtherGimmickMove(m)&&!list.some(x=>x.id===m.id))list.push(m);}
 return [...new Map(list.map(m=>[m.id,m])).values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function calculatedStats(dex,species,set){
 const form=typeof species==='string'?dex.species.get(species):species,nature=dex.natures.get(set.nature||'Serious');
 const level=Number(set.level??100);
 return Object.fromEntries(statKeys.map(k=>{
  const iv=Number(set.ivs?.[k]??31),ev=Number(set.evs?.[k]??0),base=form.baseStats[k];
  const n=Math.floor((2*base+iv+Math.floor(ev/4))*level/100);
  return [k,k==='hp'?(base===1?1:n+level+10):Math.floor((n+5)*(nature.plus===k?1.1:nature.minus===k?0.9:1))];
 }));
}
export function parseTeamText(Dex,dex,text,format='singles'){
 if(!String(text||'').trim())throw Error('Paste a Showdown team first.');
 const sets=Teams.import(String(text))||[];
 requireValidTeam(Dex,dex,sets);
 if(format==='doubles'&&sets.length<2)throw Error('Doubles needs at least two Pokémon.');
 return sets.map(cloneSet);
}
export function replaceTeamSlot(Dex,dex,team,index,set){
 if(!Number.isInteger(index)||index<0||index>=team.length)throw Error('This team slot no longer exists.');
 const next=team.map((s,i)=>cloneSet(i===index?set:s));
 requireValidTeam(Dex,dex,next);
 return next;
}
