// Observed Mega Venomoth outcomes; resisted damage is not a counterfactual
// estimate of the damage contributed by Tinted Lens.
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({sleepPowderUses:0,sleepPowderSleeps:0,quiverDanceUses:0,quiverDanceBoosts:0,resistedHits:0,resistedDamage:0,resistedKOs:0});
export function createTintedLensMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank(),resisted=new Set();let action=null;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)==='venomothmega';
  if(['turn','switch','drag','replace','cant','move'].includes(kind)){action=null;resisted.clear();}
  if(kind==='move'&&focus){
   action=id(b);
   if(action==='sleeppowder')totals.sleepPowderUses++;
   if(action==='quiverdance')totals.quiverDanceUses++;
  }
  if(action==='sleeppowder'&&kind==='-status'&&ref&&ref.side!==side&&b==='slp')totals.sleepPowderSleeps++;
  if(action==='quiverdance'&&kind==='-boost'&&focus&&['spa','spd','spe'].includes(b))totals.quiverDanceBoosts+=Number(c)||0;
  if(action&&ref&&ref.side!==side){
   if(kind==='-resisted')resisted.add(a);
   if(kind==='-damage'&&resisted.has(a)&&prior&&![c,...flags].some(v=>v.startsWith('[from]'))){
    const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
    if(loss>0){totals.resistedHits++;totals.resistedDamage+=loss;if(next.hp===0)totals.resistedKOs++;}
   }
  }
  field.event(line);
 };
 return {totals,event};
}
export function summarizeTintedLens(rows){
 const samples=rows.filter(r=>r.transformed&&r.tintedLens),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.tintedLens[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
