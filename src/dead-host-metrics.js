// Record actual Dead Host protocol blocks and Parasect's own successful utility.
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({statusBlocks:0,disruptionBlocks:0,abilityActivations:0,sporeUses:0,sporeSleeps:0,strengthSapUses:0,strengthSapHealing:0,strengthSapAttackDrops:0,leechLifeHealing:0,poltergeistUses:0,poltergeistKOs:0});
export function createDeadHostMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let action=null;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)==='parasectmega';
  const host=[b,c,...flags].some(v=>/ability: Dead Host/i.test(v));
  if(focus&&host){
   if(kind==='-immune')totals.statusBlocks++;
   if(kind==='-block')totals.disruptionBlocks++;
   if(kind==='-activate')totals.abilityActivations++;
  }
  if(['turn','switch','drag','replace','cant'].includes(kind))action=null;
  if(kind==='move'){
   action=focus?id(b):null;
   if(action==='spore')totals.sporeUses++;
   if(action==='strengthsap')totals.strengthSapUses++;
   if(action==='poltergeist')totals.poltergeistUses++;
  }
  if(kind==='-status'&&action==='spore'&&ref&&ref.side!==side&&b==='slp')totals.sporeSleeps++;
  if(kind==='-heal'&&focus&&['leechlife','strengthsap'].includes(action)){
   const next=parseCondition(b),gain=Math.max(0,100*(next.hp/next.max-prior.hp/prior.max));
   totals[action==='leechlife'?'leechLifeHealing':'strengthSapHealing']+=gain;
  }
  if(kind==='-unboost'&&action==='strengthsap'&&ref&&ref.side!==side&&b==='atk')totals.strengthSapAttackDrops+=Number(c)||0;
  if(kind==='-damage'&&action==='poltergeist'&&ref&&ref.side!==side&&prior&&prior.hp>0&&parseCondition(b).hp===0&&![c,...flags].some(v=>v.startsWith('[from]')))totals.poltergeistKOs++;
  field.event(line);
 };
 return {totals,event};
}
export function summarizeDeadHost(rows){
 const samples=rows.filter(r=>r.transformed&&r.deadHost),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.deadHost[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
