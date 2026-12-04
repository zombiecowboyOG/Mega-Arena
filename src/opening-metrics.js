import {createFieldTracker,battleIdentity,findFieldSlot} from './field.js';
import {id} from './roster.js';
import {parseCondition} from './protocol.js';
// Observed direct damage and explicit ability/terrain protocol events;
// terrain-active damage does not imply that every attack received a boost.
const blank=()=>({ambushActivations:0,ambushHits:0,ambushDamage:0,ambushKOs:0,fakeOutUses:0,fakeOutFlinches:0,terrainStarts:0,terrainActiveTurns:0,psychicTerrainHits:0,psychicTerrainDamage:0,psychicTerrainKOs:0,calmMindUses:0,calmMindBoostStages:0,priorityBlocks:0});
export function createOpeningMetrics(dex,focusId,side='p1'){
 const field=createFieldTracker(dex),totals=blank();let action=null,terrain=false,ambush=false,lastMove=null;
 const event=line=>{
  const [,kind,a='',b='',c='',...flags]=line.split('|'),ref=battleIdentity(a),slot=findFieldSlot(field.state,a),prior=slot&&field.state[slot];
  const focus=ref?.side===side&&prior&&id(prior.species)===focusId;
  if(kind==='turn'){
   if(terrain&&Object.values(field.state).some(x=>x&&battleIdentity(x.ident)?.side===side&&id(x.species)===focusId&&x.hp>0))totals.terrainActiveTurns++;
   action=null;ambush=false;lastMove=null;
  }
  if(kind==='-fieldstart'&&id(a.replace(/^move:\s*/i,''))==='psychicterrain'){
   terrain=true;
   if([b,c,...flags].some(x=>x.includes('Psychic Surge'))&&Object.values(field.state).some(x=>x&&battleIdentity(x.ident)?.side===side&&id(x.species)===focusId&&x.hp>0))totals.terrainStarts++;
  }else if(kind==='-fieldend'&&id(a.replace(/^move:\s*/i,''))==='psychicterrain')terrain=false;
  if(['switch','drag','replace','cant','move'].includes(kind)){action=null;ambush=false;}
  if(kind==='move'){
   lastMove={side:ref?.side,move:dex.moves.get(b)};
   if(focus){action=id(b);if(action==='fakeout')totals.fakeOutUses++;if(action==='calmmind')totals.calmMindUses++;}
  }
  if(focus&&kind==='-activate'&&id(b.replace(/^ability:\s*/i,''))==='ambush'){totals.ambushActivations++;ambush=true;}
  if(action==='fakeout'&&kind==='-start'&&ref?.side!==side&&id(b)==='flinch')totals.fakeOutFlinches++;
  if(action==='calmmind'&&kind==='-boost'&&focus&&['spa','spd'].includes(b))totals.calmMindBoostStages+=Number(c)||0;
  if(terrain&&kind==='-activate'&&ref?.side===side&&id(b.replace(/^move:\s*/i,''))==='psychicterrain'&&lastMove?.side!==side&&lastMove?.move?.priority>0)totals.priorityBlocks++;
  if(action&&kind==='-damage'&&ref&&ref.side!==side&&prior&&![c,...flags].some(v=>v.startsWith('[from]'))){
   const next=parseCondition(b),loss=Math.max(0,100*(prior.hp/prior.max-next.hp/next.max));
   if(loss>0){
    if(ambush){totals.ambushHits++;totals.ambushDamage+=loss;if(next.hp===0)totals.ambushKOs++;ambush=false;}
    if(terrain&&dex.moves.get(action).type==='Psychic'){totals.psychicTerrainHits++;totals.psychicTerrainDamage+=loss;if(next.hp===0)totals.psychicTerrainKOs++;}
   }
  }
  field.event(line);
 };
 return {totals,event};
}
export function summarizeOpening(rows){
 const samples=rows.filter(r=>r.transformed&&r.opening),totals=blank();
 for(const r of samples)for(const k of Object.keys(totals))totals[k]+=Number(r.opening[k])||0;
 return {samples:samples.length,totals,averages:Object.fromEntries(Object.keys(totals).map(k=>[k,samples.length?totals[k]/samples.length:null]))};
}
