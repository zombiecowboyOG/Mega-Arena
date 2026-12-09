import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const candidates={"unfezantmega":{"stats":[80,135,105,65,85,118]},"zebstrikamega":{"stats":[75,135,90,80,80,137]},"gigalithmega":{"stats":[85,155,175,70,105,25]},"swoobatmega":{"stats":[67,57,75,117,75,134]},"conkeldurrmega":{"stats":[105,165,140,55,105,35]},"seismitoadmega":{"stats":[105,110,100,125,105,64]},"throhmega":{"stats":[120,135,115,30,115,50]},"sawkmega":{"stats":[75,155,90,30,90,125]},"leavannymega":{"stats":[75,123,110,80,110,102]},"whimsicottmega":{"stats":[60,77,115,107,115,106]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const reference=variant==='coverage-experimental'?'coverage-control':'control';
 const path='out/'+focus+'-'+format+'-'+reference+'.json';
 const ref=variant==='control'?null:JSON.parse(readFileSync(path,'utf8'));
 if(ref)assert.deepEqual(ref.panel,panel);
 if(['experimental','coverage-experimental'].includes(variant)){if(c.ability)m.ability=c.ability;if(c.types)m.types=c.types;}
 const swoobatTrial=focus==='swoobatmega'&&variant!=='control';
 if(swoobatTrial&&['typing','combined'].includes(variant))m.types=['Psychic','Fairy'];
 if(swoobatTrial&&['coverage','combined'].includes(variant))m.addedMoves=[...m.addedMoves,'Dazzling Gleam'];
 const dex=Dex.mod('megaarena',makeMod(Dex));let set,focusTeams,opponents,p;
 assert.ok(dex.abilities.get(m.ability).exists,'Candidate ability is missing: '+m.ability);
 if(!ref){
  const singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
  const base=builds.find(x=>x.id===focus);assert.ok(base);
  const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
  focusTeams=Array.from({length:10},(_,i)=>make(focus,714339+i*193));opponents=panel.map((key,i)=>make(key,418927+i*293));
  set=structuredClone(focusTeams[0][0]);assert.ok(focusTeams.every(t=>JSON.stringify(t[0])===JSON.stringify(set)));
  p={...base,set};
 }else{
  set=structuredClone(ref.set);const pool=poolFor(Dex,Dex.species.get(set.species));const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
  if(swoobatTrial&&['coverage','combined'].includes(variant)){assert.ok(set.moves.includes('Air Slash'));set.moves[set.moves.indexOf('Air Slash')]='Dazzling Gleam';}
  requireValidTeam(Dex,dex,[set]);
  focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
  assert.deepEqual(opponents,ref.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
  p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 }
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0};try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))utility.moves[detail]=(utility.moves[detail]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&detail==='tox'&&line.includes('Toxic Chain'))utility.poisonEvents++;
   }});rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
