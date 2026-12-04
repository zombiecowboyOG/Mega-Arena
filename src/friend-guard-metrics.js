// Observed partner exposure during Friend Guard field presence, not a
// counterfactual estimate of HP saved. Suppression/redirection may limit it.
import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
const blank=()=>({partnerActiveTurns:0,partnerEnemyHitEvents:0,partnerDirectDamage:0});
export function createFriendGuardMetrics(dex,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let attack=false;
 const living=p=>p&&p.hp>0&&p.status!=='fnt';
 const queen=p=>living(p)&&battleIdentity(p.ident)?.side===side&&id(p.species)==='nidoqueenmega';
 const partner=p=>living(p)&&battleIdentity(p.ident)?.side===side&&!queen(p);
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot],present=Object.values(field.state).some(queen);
  if(kind==='turn'){attack=false;if(present&&Object.values(field.state).some(partner))totals.partnerActiveTurns++;}
  if(kind==='move')attack=!!ref&&ref.side!==side&&['Physical','Special'].includes(dex.moves.get(b).category);
  if(['cant','switch','drag','replace'].includes(kind))attack=false;
  if(kind==='-damage'&&present&&attack&&partner(prior)&&![c,...flags].some(v=>v.startsWith('[from]'))){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   if(loss>0){totals.partnerEnemyHitEvents++;totals.partnerDirectDamage+=loss;}
  }
  field.event(line);
 };
 return {totals,event};
}
export function summarizeFriendGuard(rows){
 const samples=rows.filter(r=>r.transformed&&r.friendGuard),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.friendGuard[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
