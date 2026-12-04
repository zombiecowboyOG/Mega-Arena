// Observed outcomes of Triage-eligible moves. No inference of HP saved or
// counterfactual turn order; ability priority is verified separately in engine tests.
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({gigaDrainUses:0,gigaDrainKOs:0,gigaDrainHealing:0,strengthSapUses:0,strengthSapHealing:0,strengthSapAttackDrops:0,healingMoveUses:0});
export function createTriageMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let action=null;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)==='vileplumemega';
  if(['turn','switch','drag','replace','cant'].includes(kind))action=null;
  if(kind==='move'){
   action=focus?id(b):null;
   if(action&&dex.moves.get(b).flags?.heal)totals.healingMoveUses++;
   if(action==='gigadrain')totals.gigaDrainUses++;
   if(action==='strengthsap')totals.strengthSapUses++;
  }
  if(kind==='-heal'&&focus&&['gigadrain','strengthsap'].includes(action)){
   const next=parseCondition(b),gain=Math.max(0,100*(next.hp/next.max-prior.hp/prior.max));
   totals[action==='gigadrain'?'gigaDrainHealing':'strengthSapHealing']+=gain;
  }
  if(kind==='-unboost'&&action==='strengthsap'&&ref&&ref.side!==side&&b==='atk')totals.strengthSapAttackDrops+=Number(c)||0;
  if(kind==='-damage'&&action==='gigadrain'&&ref&&ref.side!==side&&prior&&prior.hp>0&&parseCondition(b).hp===0&&![c,...flags].some(v=>v.startsWith('[from]')))totals.gigaDrainKOs++;
  field.event(line);
 };
 return {totals,event};
}
export function summarizeTriage(rows){
 const samples=rows.filter(r=>r.transformed&&r.triage),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.triage[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
