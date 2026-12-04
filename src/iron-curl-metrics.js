// Iron Curl telemetry: record the ability's explicit activation and subsequent
// actual Defense gain, then attribute observed Body Press KOs to the attacker.
import {battleIdentity} from './field.js';
import {id} from './roster.js';
const blank=()=>({activations:0,defenseStagesGained:0,peakDefenseStage:0,bodyPressUses:0,boostedBodyPressUses:0,bodyPressKOs:0,boostedBodyPressKOs:0});
export function createIronCurlMetrics(side='p1',name='Sandslash'){
 const totals=blank();let evolved=false,pending=false,def=0,bodyPress=false,boosted=false;const lethal=new Set();
 const own=ident=>{const r=battleIdentity(ident);return r?.side===side&&[id(name),id(name+'-Mega')].includes(id(r.name));};
 const foe=ident=>{const r=battleIdentity(ident);return r&&r.side!==side;};
 const key=ident=>{const r=battleIdentity(ident);return r?r.side+':'+r.name:'';};
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|');
  if(kind==='-mega'&&own(a)||kind==='detailschange'&&own(a)&&id(b.split(',')[0])===id(name+'-Mega'))evolved=true;
  if(['turn','move','cant','switch','drag','replace','-mega','detailschange','-formechange'].includes(kind)){pending=false;bodyPress=false;boosted=false;lethal.clear();}
  if(['switch','drag'].includes(kind)&&own(a))def=0;
  if(kind==='-clearallboost'||own(a)&&['-clearboost','-clearnegativeboost','-clearpositiveboost','-invertboost'].includes(kind)){
   if(kind==='-invertboost')def=-def;else if(kind==='-clearnegativeboost')def=Math.max(def,0);else if(kind==='-clearpositiveboost')def=Math.min(def,0);else def=0;
  }
  if(kind==='-activate'&&own(a)&&id(b.replace(/^ability:\s*/i,''))==='ironcurl'){evolved=true;pending=true;totals.activations++;}
  if(own(a)&&b==='def'&&['-boost','-unboost','-setboost'].includes(kind)){
   const n=Number(c)||0;def=Math.max(-6,Math.min(6,kind==='-setboost'?n:def+(kind==='-boost'?n:-n)));
   if(evolved&&pending&&kind==='-boost'){totals.defenseStagesGained+=n;pending=false;}
   if(evolved)totals.peakDefenseStage=Math.max(totals.peakDefenseStage,def);
  }
  if(evolved&&kind==='move'&&own(a)&&id(b)==='bodypress'){bodyPress=true;boosted=def>0;totals.bodyPressUses++;if(boosted)totals.boostedBodyPressUses++;}
  if(bodyPress&&kind==='-damage'&&foe(a)&&/^0(?:\s|\/|$)/.test(b)&&![c,...flags].some(v=>v.startsWith('[from]')))lethal.add(key(a));
  if(bodyPress&&kind==='faint'&&foe(a)&&lethal.has(key(a))){totals.bodyPressKOs++;if(boosted)totals.boostedBodyPressKOs++;lethal.delete(key(a));}
 };
 return {totals,event};
}
export function summarizeIronCurl(rows){
 const samples=rows.filter(r=>r.transformed&&r.ironCurl),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.ironCurl[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null])),highestDefenseStage:Math.max(0,...samples.map(r=>r.ironCurl.peakDefenseStage))};
}
