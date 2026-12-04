import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({innardsOutHits:0,innardsOutDamage:0,innardsOutKOs:0,neurotoxinActivations:0,neurotoxinSpeedStages:0,poisonInflictions:0,sleepInflictions:0,toxicUses:0,sludgeBombUses:0,scaldUses:0,rapidSpinUses:0,gigaDrainUses:0,gigaDrainHealing:0,sleepPowderUses:0});
export function createPoisonMetrics(dex,focusId,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let action=null,neuro=false,innards=false;
 const isOwn=x=>x&&battleIdentity(x.ident)?.side===side&&id(x.species)===focusId;
 function event(line){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot],focus=isOwn(prior),flags=[c,...rest];
  if(['turn','switch','drag','replace','cant','move'].includes(kind)){action=null;neuro=false;innards=false;}
  if(kind==='move'&&focus){
   action=id(b);
   const key={toxic:'toxicUses',sludgebomb:'sludgeBombUses',scald:'scaldUses',rapidspin:'rapidSpinUses',gigadrain:'gigaDrainUses',sleeppowder:'sleepPowderUses'}[action];if(key)totals[key]++;
  }
  if(focus&&kind==='-activate'&&id(b.replace(/^ability:\s*/i,''))==='neurotoxin'){totals.neurotoxinActivations++;neuro=true;}
  if(focus&&kind==='-activate'&&id(b.replace(/^ability:\s*/i,''))==='innardsout')innards=true;
  if(kind==='-status'&&ref?.side!==side&&action){if(['psn','tox'].includes(b))totals.poisonInflictions++;if(b==='slp')totals.sleepInflictions++;}
  if(kind==='-unboost'&&ref?.side!==side&&b==='spe'&&(neuro||flags.some(x=>/Neurotoxin/i.test(x)))){totals.neurotoxinSpeedStages+=Number(c)||0;neuro=false;}
  if(focus&&kind==='-heal'&&action==='gigadrain'){const next=parseCondition(b);totals.gigaDrainHealing+=Math.max(0,100*(next.hp/next.max-prior.hp/prior.max));}
  if(kind==='-damage'&&prior&&ref?.side!==side&&flags.some(x=>/\[from\] ability: Innards Out/i.test(x))){
   const source=flags.find(x=>x.startsWith('[of] ')),sourceSlot=source&&findFieldSlot(field.state,source.slice(5));
   if(innards||(sourceSlot&&isOwn(field.state[sourceSlot]))){
    const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
    if(loss>0){totals.innardsOutHits++;totals.innardsOutDamage+=loss;if(next.hp===0)totals.innardsOutKOs++;}
    innards=false;
   }
  }
  field.event(line);
 }
 return {totals,event};
}
export function summarizePoison(rows){
 const samples=rows.filter(r=>r.transformed&&r.poison),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.poison[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
