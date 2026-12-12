import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {ArenaAI} from './arena-ai.js';
import {randomTeam,focusedTestTeam} from './builds.js';
import {makeTrainerTeam} from './trainers.js';
import {parseCondition,speciesOf} from './protocol.js';
import {id} from './roster.js';
import {createFieldTracker,findFieldSlot,battleIdentity} from './field.js';
import {requireValidTeam} from './validation.js';
import {createRoleMetrics,summarizeRole} from './role-metrics.js';
// Direct move damage only (not weather, recoil, hazards, poison, etc.).
export function createMetrics(focus,dex,side='p1'){
 const foeSide=side==='p1'?'p2':'p1';
 const tracked={transformed:false,fainted:false,damage:0,activations:0,turns:0,moves:0};
 const field=createFieldTracker(dex||{items:{get:()=>({})}}),active=field.state;let action=false;
 const focusId=id(focus?.set?.species||focus?.base||''),formId=id(focus?.label||''),ability=id(focus?.megaAbility||'');
 const role=createRoleMetrics(dex,side,focus,active);tracked.roleMetricsVersion=1;tracked.roleMetrics=role.totals;
 let identity=null;
 const isFocus=x=>{const ref=battleIdentity(x?.ident);return !!focus&&ref?.side===side&&(identity?ref.name===identity:[focusId,formId].includes(id(x.species)));};
 function coreEvent(line){
  const [,kind,a='',b='',c='',...rest]=line.split('|'),key=findFieldSlot(active,a),x=key?active[key]:null,focusActor=isFocus(x),prior=x?{...x}:null;
  if(kind==='turn'){tracked.turns=Number(a)||tracked.turns;action=false;return;}
  field.event(line);
  if(['switch','drag','replace'].includes(kind)){const slot=findFieldSlot(active,a),p=slot&&active[slot];if(isFocus(p)){identity=battleIdentity(p.ident).name;if(id(p.species)===formId)tracked.transformed=true;}action=false;return;}
  if(kind==='detailschange'||kind==='-formechange'){if(focusActor&&id(active[key]?.species)===formId)tracked.transformed=true;return;}
  if(kind==='-mega'||kind==='-primal'){if(focusActor)tracked.transformed=true;return;}
  if(kind==='cant'){action=false;return;}
  if(kind==='move'){action=focusActor&&tracked.transformed;if(action)tracked.moves++;return;}
  if(kind==='-damage'&&prior&&key?.startsWith(foeSide)&&action&&![c,...rest].some(v=>v.startsWith('[from]'))){const next=parseCondition(b);tracked.damage+=Math.max(0,prior.hp/prior.max-next.hp/next.max)*100;}
  if(kind==='faint'){if(focusActor)tracked.fainted=true;/* A spread attack may faint one target before damaging another. */}
  if((kind==='-ability'||kind==='-activate')&&focusActor&&tracked.transformed&&id(b.replace(/^ability:\s*/i,''))===ability)tracked.activations++;
 if(kind==='-transform'&&focusActor&&tracked.transformed&&id(c.replace(/^\[from\] ability:\s*/i,''))===ability)tracked.activations++;
 }
 function event(line){
  const [,kind,a]=line.split('|'),ref=battleIdentity(a);const key=['switch','drag','replace'].includes(kind)&&ref?.position?ref.side+(ref.position==='b'?'b':''):findFieldSlot(active,a);
  const prior=key&&active[key]?{...active[key]}:null;
  coreEvent(line);role.event(line,prior,tracked.transformed);
 }
 return {tracked,event};
}
export async function simulateBattle(dex,team1,team2,focus,{difficulty='normal',turnLimit=150,signal,format='singles',onEvent=()=>{},seed,rng1=Math.random,rng2=Math.random,previewLeads1=null,counterAware1=true,dynamicAware1=true,supportAware1=false,dnaTrial1='active',poisonTrial1=false,danceTrial1=false}={}){
 if(!['singles','doubles'].includes(format))throw Error('Invalid playtest format.');
 if(format==='doubles'&&(team1.length<2||team2.length<2))throw Error('Doubles requires at least two Pokémon per team.');
 const battle=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(battle);
 const ai1=new ArenaAI(streams.p1,dex,battle,{difficulty,ownSide:'p1',rng:rng1,previewLeads:previewLeads1,counterAware:counterAware1,dynamicAware:dynamicAware1,supportAware:supportAware1,dnaTrial:dnaTrial1,poisonTrial:poisonTrial1,danceTrial:danceTrial1}),ai2=new ArenaAI(streams.p2,dex,battle,{difficulty,rng:rng2,ownSide:'p2'});
 const metrics=createMetrics(focus,dex);let outcome='incomplete',failure=null;
 let rejectFailure;const failed=new Promise((_,reject)=>{rejectFailure=reject});
 const opponent=ai2.start().catch(e=>{failure=e;rejectFailure(e)});
 const reader=(async()=>{
  for await(const chunk of streams.p1){
   for(const line of chunk.split('\n')){
    if(signal?.aborted){outcome='cancelled';return;}
    if(line.startsWith('|error|')){ai1.receiveError(new Error(line.slice(7)));continue;}
    if(line.startsWith('|request|')){if(line.length>9)ai1.receiveRequest(JSON.parse(line.slice(9)));continue;}
    ai1.observe(line);metrics.event(line);onEvent(line);
    if(line.startsWith('|win|')){outcome=line.slice(5)==='Test Mega'?'win':'loss';return;}
    if(line.startsWith('|tie|')){outcome='draw';return;}
    if(metrics.tracked.turns>=turnLimit){outcome='turn-limit';return;}
   }
  }
 })();
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:format==='doubles'?'gen9megaarenadoubles':'gen9megaarena',...(seed?{seed}:{})})+'\n>player p1 '+JSON.stringify({name:'Test Mega',team:Teams.pack(team1)})+'\n>player p2 '+JSON.stringify({name:'Opponent',team:Teams.pack(team2)}));
  await Promise.race([reader,failed]);
  if(failure)throw failure;
 }finally{await streams.omniscient.writeEnd();await Promise.allSettled([reader,opponent]);}
 return {outcome,...metrics.tracked};
}
export function summarize(rows){
 const decided=rows.filter(r=>r.outcome==='win'||r.outcome==='loss'),wins=rows.filter(r=>r.outcome==='win').length,losses=rows.filter(r=>r.outcome==='loss').length,transformed=rows.filter(r=>r.transformed),completed=rows.filter(r=>['win','loss','draw'].includes(r.outcome));
 const average=(rs,key)=>rs.length?rs.reduce((a,r)=>a+r[key],0)/rs.length:null;
 return {games:rows.length,wins,losses,draws:rows.filter(r=>r.outcome==='draw').length,limited:rows.filter(r=>r.outcome==='turn-limit'||r.outcome==='incomplete').length,winRate:decided.length?wins/decided.length*100:null,transformed:transformed.length,survived:completed.filter(r=>r.transformed&&!r.fainted).length,transformedCompleted:completed.filter(r=>r.transformed).length,averageDamage:average(transformed,'damage'),averageTurns:average(rows,'turns'),averageActivations:average(transformed,'activations'),rolePerformance:summarizeRole(rows)};
}
export async function runPlaytest(dex,catalog,{focus,opponent=null,count=10,size=6,difficulty='normal',format='singles',signal,onProgress=()=>{}}){
 if(format==='doubles'&&size<2)throw Error('Doubles requires at least two Pokémon per team.');
 const rows=[];
 for(let i=0;i<count;i++){
  if(signal?.aborted)break;
  const team1=focusedTestTeam(catalog,size,Math.random,focus.id,format),team2=opponent?makeTrainerTeam(Dex,dex,catalog,opponent):randomTeam(catalog,size);
  requireValidTeam(Dex,dex,team1);requireValidTeam(Dex,dex,team2);
  const result=await simulateBattle(dex,team1,team2,focus,{difficulty,signal,format});
  if(result.outcome==='cancelled')break;
  rows.push({...result,team1:team1.map(s=>s.species),team2:team2.map(s=>s.species)});
  onProgress(summarize(rows),rows);
  await new Promise(r=>setTimeout(r,0));
 }
 return {format,summary:summarize(rows),rows};
}
