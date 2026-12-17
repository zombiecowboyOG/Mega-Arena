import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
import {createFieldTracker,findFieldSlot} from './field.js';
import {simulateBattle,summarize} from './playtest.js';
const caseKey=process.env.EXPERIMENT_FOCUS,focus=caseKey?.replace(/-(male|female)$/,''),format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT;const gender=caseKey?.endsWith('-female')?'F':caseKey?.endsWith('-male')?'M':undefined;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const candidates={"wishiwashimega":{"stats":[45,40,40,45,45,60],"types":["Water"],"ability":"Schooling"},"terapagosmega":{"stats":[90,75,110,95,110,70],"types":["Normal"],"ability":"Tera Shift"},"pecharuntmega":{"stats":[88,88,185,128,108,103],"types":["Poison","Ghost"],"ability":"Poison Puppeteer"}};
const linkedForms={"wishiwashimega":"Wishiwashi-School-Mega","terapagosmega":"Terapagos-Terastal-Mega"};
const restrictedPanel=["lugiamega","hoohmega","dialgamega","palkiamega","giratinamega","reshirammega","zekrommega","xerneasmega","yveltalmega","mewtwomegay"];
test('Paldea batch 16 baseline '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');assert.equal(m.ability,c.ability);assert.deepEqual(m.types,c.types);
 const offset=format==='doubles'?100000:0;
 const panel=variant==='legendary'?restrictedPanel:['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','charizardmegay','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,variant==='legendary'?restrictedPanel.length:20);assert.ok(!panel.includes(focus));
 const reference='control';
 const path='out/'+caseKey+'-'+format+'-'+reference+'.json';
 const ref=['control','legendary'].includes(variant)?null:JSON.parse(readFileSync(path,'utf8'));
 if(ref)assert.deepEqual(ref.panel,panel);
 if(['experimental','coverage-experimental'].includes(variant)){if(c.ability)m.ability=c.ability;if(c.types)m.types=c.types;}
 const dex=Dex.mod('megaarena',makeMod(Dex));let set,focusTeams,opponents,p;
 assert.ok(dex.abilities.get(m.ability).exists,'Candidate ability is missing: '+m.ability);
 if(!ref){
  const singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
  const base=builds.find(x=>x.id===focus);assert.ok(base);
  const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
  focusTeams=Array.from({length:10},(_,i)=>make(focus,714339+i*193));opponents=panel.map((key,i)=>make(key,418927+i*293));
  if(gender)focusTeams=focusTeams.map(t=>[{...t[0],gender},...t.slice(1)]);set=structuredClone(focusTeams[0][0]);assert.ok(focusTeams.every(t=>JSON.stringify(t[0])===JSON.stringify(set)));
  p={...base,set};
 }else{
  set=structuredClone(ref.set);const pool=poolFor(Dex,Dex.species.get(set.species));const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
  requireValidTeam(Dex,dex,[set]);
  focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
  assert.deepEqual(opponents,ref.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
  p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 }
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const battleForms=Object.fromEntries([m.name,...(linkedForms[focus]?[linkedForms[focus]]:[])].map(name=>{const form=dex.species.get(name);return [name,{stats:form.baseStats,ability:form.abilities[0],types:form.types}];}));
 const familyIds=[id(set.species),focus,...(focus==='wishiwashimega'?['wishiwashischool','wishiwashischoolmega']:focus==='terapagosmega'?['terapagosterastal','terapagosterastalmega']:[])];
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/20),lineup=(i%20+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},formMoves:{},formEntries:{},poisonEvents:0};const field=createFieldTracker(dex);try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|'),slot=findFieldSlot(field.state,actor),before=id(field.state[slot]?.species||'');field.event(line);const updatedSlot=findFieldSlot(field.state,actor),after=id(field.state[updatedSlot]?.species||''),isFocus=actor.startsWith('p1')&&(familyIds.includes(before)||familyIds.includes(after));
    if(kind==='move'&&isFocus){utility.moves[detail]=(utility.moves[detail]||0)+1;const form=after;const key=form+':'+detail;utility.formMoves[key]=(utility.formMoves[key]||0)+1;}
    if(isFocus&&['detailschange','-formechange','switch','drag'].includes(kind)){const form=after;utility.formEntries[form]=(utility.formEntries[form]||0)+1;}
    if(kind==='-activate'&&isFocus&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&['tox','psn'].includes(detail))utility.poisonEvents++;
   }});rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},abilityEvents:{},formMoves:{},formEntries:{},poisonEvents:0};for(const row of rows){for(const k of ['moves','abilityEvents','formMoves','formEntries'])for(const [m,n] of Object.entries(row.utility[k]))utility[k][m]=(utility[k][m]||0)+n;utility.poisonEvents+=row.utility.poisonEvents;}assert.ok(Object.keys(utility.moves).length,'Focus move telemetry missing');if(linkedForms[focus])assert.ok(Object.keys(utility.formMoves).some(k=>k.startsWith(id(linkedForms[focus])+':')),'Linked Mega form must actually act in the benchmark');
 const result={focus:caseKey,format,variant,megaStats:m.stats,megaAbility:m.ability,battleForms,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+caseKey+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
