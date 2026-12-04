// Ability-specific observations for the Arbok league benchmark.
// Entry debuffs are counted only in the Dread Pattern event sequence or
// when the log explicitly names the ability and its owner.
import {battleIdentity} from './field.js';
import {id} from './roster.js';
export function createDreadPatternMetrics(side='p1',name='Arbok'){
 const totals={entries:0,attackDrops:0,attackStagesLowered:0,boostCaps:0,glareUses:0,glareParalyses:0};
 let entry=false,evolved=false,glare=false;
 const own=ident=>{const r=battleIdentity(ident);return r?.side===side&&[id(name),id(name+'-Mega')].includes(id(r.name));};
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|');
  if(['turn','move','cant','switch','drag','replace','faint','-mega','detailschange','-formechange'].includes(kind)){entry=false;glare=false;}
  if(kind==='move'&&evolved&&own(a)&&id(b)==='glare'){glare=true;totals.glareUses++;}
  if(kind==='-status'&&glare&&battleIdentity(a)?.side&&battleIdentity(a).side!==side&&b==='par'){totals.glareParalyses++;glare=false;}
  // Showdown emits a target-side ability/boost message before each entry drop.
  // This is attribution, not a new activation by the target.
  if(kind==='-ability'&&c!=='boost'){entry=own(a)&&id(b)==='dreadpattern';if(entry){evolved=true;totals.entries++;}}
  else if(kind==='-ability'&&c==='boost'&&id(b)!=='dreadpattern')entry=false;
  if(kind==='-activate'&&own(a)&&id(b.replace(/^ability:\s*/i,''))==='dreadpattern')totals.boostCaps++;
  const ref=battleIdentity(a),explicit=flags.some(v=>/^\[from\]\s*ability:\s*Dread Pattern$/i.test(v))&&flags.some(v=>v.startsWith('[of] ')&&own(v.slice(5)));
  if(kind==='-unboost'&&ref&&ref.side!==side&&b==='atk'&&(entry||explicit)){
   totals.attackDrops++;totals.attackStagesLowered+=Math.max(0,Number(c)||0);
  }
 };
 return {totals,event};
}
export function summarizeDreadPattern(rows){
 const samples=rows.filter(r=>r.transformed&&r.dreadPattern),totals={entries:0,attackDrops:0,attackStagesLowered:0,boostCaps:0,glareUses:0,glareParalyses:0};
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.dreadPattern[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
