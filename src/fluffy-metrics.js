// Observed direct damage by incoming move category, not counterfactual HP saved.
// Contact flags describe the move, not guaranteed ability activation (e.g. Long Reach).
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({contactHits:0,contactDamage:0,noncontactHits:0,noncontactDamage:0,fireHits:0,fireDamage:0});
export function createFluffyMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let move=null;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  if(['turn','switch','drag','replace','cant','faint'].includes(kind))move=null;
  if(kind==='move'){const x=dex.moves.get(b);move=ref?.side!==side&&ref&&['Physical','Special'].includes(x.category)?x:null;}
  if(kind==='-damage'&&move&&ref?.side===side&&prior&&id(prior.species)==='wigglytuffmega'&&![c,...flags].some(v=>v.startsWith('[from]'))){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   if(loss>0){const key=move.flags?.contact?'contact':'noncontact';totals[key+'Hits']++;totals[key+'Damage']+=loss;if(move.type==='Fire'){totals.fireHits++;totals.fireDamage+=loss;}}
  }
  field.event(line);
 };
 return {totals,event};
}
export function summarizeFluffy(rows){
 const samples=rows.filter(r=>r.transformed&&r.fluffy),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.fluffy[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
