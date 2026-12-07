// Persistent nonvolatile conditions, indexed by original locked team slot.
// Missing arrays are valid legacy saves, interpreted as healthy.
const names=Object.freeze({brn:'Burn',par:'Paralysis',psn:'Poison',tox:'Bad poison',slp:'Sleep',frz:'Freeze'});
export const carriedStatusLabel=status=>names[status?.id]||'';
export const validCarriedStatuses=(statuses,size)=>statuses===undefined||Array.isArray(statuses)&&statuses.length===size&&statuses.every(s=>s===null||s&&typeof s==='object'&&!Array.isArray(s)&&Object.hasOwn(names,s.id)&&(s.id==='slp'?Number.isInteger(s.time)&&s.time>=1&&s.time<=4:s.time===undefined));
export function carriedStatuses(statuses,size,dead=[]){
 const list=validCarriedStatuses(statuses,size)&&statuses?statuses:Array(size).fill(null);
 return list.map((s,i)=>!s||dead.includes(i)?null:s.id==='slp'?{id:s.id,time:s.time}:{id:s.id});
}
export function captureCarriedStatuses(party,slots,size){
 const statuses=Array(size).fill(null);
 party.forEach((mon,i)=>{
  if(mon.hp<=0||mon.fainted||!Object.hasOwn(names,mon.status))return;
  statuses[slots[i]]=mon.status==='slp'?{id:'slp',time:Math.max(1,Math.min(4,Math.floor(mon.statusState?.time||2)))}:{id:mon.status};
 });
 return statuses;
}
export function applyCarriedStatuses(battle,party,slots,statuses,size){
 const saved=carriedStatuses(statuses,size);
 if(party.length!==slots.length)throw Error('Carried status party size changed.');
 party.forEach((mon,i)=>{
  const s=saved[slots[i]];if(!s||mon.fainted||mon.hp<=0)return;
  // Restore existing conditions rather than inflict them again: a type or
  // ability change during the previous fight may make a fresh application
  // illegal, but does not cure an existing condition. No status event on
  // an inactive Pokémon: the initial request and switch protocol show it.
  mon.status=s.id;
  mon.statusState=battle.initEffectState({id:s.id,target:mon,...(s.id==='slp'?{time:s.time,startTime:s.time}:s.id==='tox'?{stage:0}:{})});
 });
 return party;
}
