// Switch-in damage observed in protocol, not a counterfactual ability bonus.
// Track opposing switches on the current turn (not opening leads).
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({switchInHits:0,switchInDamage:0,switchInKOs:0,otherHits:0,otherDamage:0,suckerPunchUses:0,mementoUses:0,mementoDebuffStages:0});
export function createStakeoutMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank(),fresh=new Set();let action=null,turn=0;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)==='dugtriomega';
  if(kind==='turn'){turn=Number(a);fresh.clear();action=null;}
  if(['switch','drag'].includes(kind)){if(turn&&ref&&ref.side!==side)fresh.add(a);action=null;}
  if(kind==='cant'||kind==='replace')action=null;
  if(kind==='move'){
   action=focus?id(b):null;
   if(action==='suckerpunch')totals.suckerPunchUses++;
   if(action==='memento')totals.mementoUses++;
  }
  if(action==='memento'&&kind==='-unboost'&&ref&&ref.side!==side&&['atk','spa'].includes(b))totals.mementoDebuffStages+=Number(c)||0;
  if(action&&kind==='-damage'&&ref&&ref.side!==side&&prior&&![c,...flags].some(v=>v.startsWith('[from]'))){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   if(loss>0){
    if(fresh.has(a)){totals.switchInHits++;totals.switchInDamage+=loss;if(next.hp===0)totals.switchInKOs++;}
    else{totals.otherHits++;totals.otherDamage+=loss;}
   }
  }
  field.event(line);
 };
 return {totals,event};
}
export function summarizeStakeout(rows){
 const samples=rows.filter(r=>r.transformed&&r.stakeout),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.stakeout[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
