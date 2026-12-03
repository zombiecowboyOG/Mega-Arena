import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {ArenaAI} from './arena-ai.js';
import {randomTeam} from './builds.js';
import {makeTrainerTeam} from './trainers.js';
import {parseCondition,speciesOf} from './protocol.js';
import {id} from './roster.js';
import {requireValidTeam} from './validation.js';
// Direct move damage only (not weather, recoil, hazards, poison, etc.).
export function createMetrics(focus){
 const tracked={transformed:false,fainted:false,damage:0,activations:0,turns:0,moves:0};
 const active={p1:null,p2:null};let attacker=null,action=false;const focusId=id(focus.base),formId=id(focus.label),ability=id(focus.megaAbility||'');
 function event(line){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),side=a.slice(0,2),x=active[side];
  const isFocus=x=>x?.focus;
  if(kind==='turn'){tracked.turns=Number(a)||tracked.turns;action=false;return;}
  if(['switch','drag','replace'].includes(kind)){
   active[side]={species:speciesOf(b),focus:side==='p1'&&(id(speciesOf(b))===focusId||id(speciesOf(b))===formId),...parseCondition(c)};
   action=false;return;
  }
  if(kind==='detailschange'||kind==='-formechange'){
   if(x){x.species=speciesOf(b);if(isFocus(x)&&id(x.species)===formId)tracked.transformed=true;}
   return;
  }
  if(kind==='-mega'||kind==='-primal'){if(isFocus(x))tracked.transformed=true;return;}
  if(kind==='move'){attacker=side;action=isFocus(x)&&tracked.transformed;if(action)tracked.moves++;return;}
  if(kind==='-damage'||kind==='-heal'||kind==='-sethp'){
   if(!x)return;const next=parseCondition(b);
   if(kind==='-damage'&&side==='p2'&&attacker==='p1'&&action&&!([c,...rest].some(v=>v.startsWith('[from]')))){
    tracked.damage+=Math.max(0,x.hp/x.max-next.hp/next.max)*100;
   }
   Object.assign(x,next);return;
  }
  if(kind==='faint'){if(isFocus(x))tracked.fainted=true;action=false;}
  if((kind==='-ability'||kind==='-activate')&&isFocus(x)&&tracked.transformed&&id(b.replace(/^ability:\s*/i,''))===ability)tracked.activations++;
 }
 return {tracked,event};
}
export async function simulateBattle(dex,team1,team2,focus,{difficulty='normal',turnLimit=150,signal}={}){
 const battle=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battle);
 const ai1=new ArenaAI(streams.p1,dex,battle,{difficulty}),ai2=new ArenaAI(streams.p2,dex,battle,{difficulty});
 const metrics=createMetrics(focus);let outcome='incomplete',failure=null;
 let rejectFailure;const failed=new Promise((_,reject)=>{rejectFailure=reject});
 const opponent=ai2.start().catch(e=>{failure=e;rejectFailure(e)});
 const reader=(async()=>{
  for await(const chunk of streams.p1){
   for(const line of chunk.split('\n')){
    if(signal?.aborted){outcome='cancelled';return;}
    if(line.startsWith('|error|')){ai1.receiveError(new Error(line.slice(7)));continue;}
    if(line.startsWith('|request|')){if(line.length>9)ai1.receiveRequest(JSON.parse(line.slice(9)));continue;}
    ai1.observe(line);metrics.event(line);
    if(line.startsWith('|win|')){outcome=line.slice(5)==='Test Mega'?'win':'loss';return;}
    if(line.startsWith('|tie|')){outcome='draw';return;}
    if(metrics.tracked.turns>=turnLimit){outcome='turn-limit';return;}
   }
  }
 })();
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena'})+'\n>player p1 '+JSON.stringify({name:'Test Mega',team:Teams.pack(team1)})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:Teams.pack(team2)}));
  await Promise.race([reader,failed]);
  if(failure)throw failure;
 }finally{await streams.omniscient.writeEnd();await Promise.allSettled([reader,opponent]);}
 return {outcome,...metrics.tracked};
}
export function summarize(rows){
 const decided=rows.filter(r=>r.outcome==='win'||r.outcome==='loss'),wins=rows.filter(r=>r.outcome==='win').length,losses=rows.filter(r=>r.outcome==='loss').length,transformed=rows.filter(r=>r.transformed),completed=rows.filter(r=>['win','loss','draw'].includes(r.outcome));
 const average=(rs,key)=>rs.length?rs.reduce((a,r)=>a+r[key],0)/rs.length:null;
 return {games:rows.length,wins,losses,draws:rows.filter(r=>r.outcome==='draw').length,limited:rows.filter(r=>r.outcome==='turn-limit'||r.outcome==='incomplete').length,winRate:decided.length?wins/decided.length*100:null,transformed:transformed.length,survived:completed.filter(r=>r.transformed&&!r.fainted).length,transformedCompleted:completed.filter(r=>r.transformed).length,averageDamage:average(transformed,'damage'),averageTurns:average(rows,'turns'),averageActivations:average(transformed,'activations')};
}
export async function runPlaytest(dex,catalog,{focus,opponent=null,count=10,size=6,difficulty='normal',signal,onProgress=()=>{}}){
 const rows=[];
 for(let i=0;i<count;i++){
  if(signal?.aborted)break;
  const team1=randomTeam(catalog,size,Math.random,focus.id),team2=opponent?makeTrainerTeam(Dex,dex,catalog,opponent):randomTeam(catalog,size);
  requireValidTeam(Dex,dex,team1);requireValidTeam(Dex,dex,team2);
  const result=await simulateBattle(dex,team1,team2,focus,{difficulty,signal});
  if(result.outcome==='cancelled')break;
  rows.push({...result,team1:team1.map(s=>s.species),team2:team2.map(s=>s.species)});
  onProgress(summarize(rows),rows);
  await new Promise(r=>setTimeout(r,0));
 }
 return {summary:summarize(rows),rows};
}
