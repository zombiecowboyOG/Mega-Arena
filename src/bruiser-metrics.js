import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({attackBoostStages:0,attackDropStages:0,guardDogEvents:0,extremeSpeedUses:0,extremeSpeedKOs:0,morningSunUses:0,morningSunHealing:0,drainPunchUses:0,drainPunchKOs:0,drainPunchHealing:0,bulkUpUses:0,physicalHits:0,physicalDamage:0,physicalKOs:0,recoilDamage:0});
export function createBruiserMetrics(dex,focusId,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let action=null;
 function event(line){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)===focusId,flags=[c,...rest];
  if(['turn','switch','drag','replace','cant','move'].includes(kind))action=null;
  if(kind==='move'&&focus){
   action=id(b);
   if(action==='extremespeed')totals.extremeSpeedUses++;
   if(action==='morningsun')totals.morningSunUses++;
   if(action==='drainpunch')totals.drainPunchUses++;
   if(action==='bulkup')totals.bulkUpUses++;
  }
  if(focus&&kind==='-boost'&&b==='atk')totals.attackBoostStages+=Number(c)||0;
  if(focus&&kind==='-unboost'&&b==='atk')totals.attackDropStages+=Number(c)||0;
  if(focus&&['-activate','-ability','-boost','-block','-fail'].includes(kind)&&[b,c,...rest].some(x=>/guard dog/i.test(x)))totals.guardDogEvents++;
  if(prior&&kind==='-heal'&&focus&&action){
   const next=parseCondition(b),gain=Math.max(0,100*(next.hp/next.max-prior.hp/prior.max));
   if(action==='morningsun')totals.morningSunHealing+=gain;
   if(action==='drainpunch')totals.drainPunchHealing+=gain;
  }
  if(prior&&kind==='-damage'){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   if(focus&&flags.some(x=>x.includes('[from] Recoil')))totals.recoilDamage+=loss;
   if(action&&ref&&ref.side!==side&&!flags.some(x=>x.startsWith('[from]'))&&loss>0){
    if(dex.moves.get(action).category==='Physical'){totals.physicalHits++;totals.physicalDamage+=loss;if(next.hp===0)totals.physicalKOs++;}
    if(next.hp===0){if(action==='extremespeed')totals.extremeSpeedKOs++;if(action==='drainpunch')totals.drainPunchKOs++;}
   }
  }
  field.event(line);
 }
 return {totals,event};
}
export function summarizeBruiser(rows){
 const samples=rows.filter(r=>r.transformed&&r.bruiser),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.bruiser[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
