import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod,arceusTypes,arceusStoneFor} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const focus='arceusmega',format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const candidates={arceusmega:{stats:[120,140,140,150,140,130]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const type=arceusTypes.find(x=>id(x)===variant);assert.ok(type);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
 const base=builds.find(x=>x.id===focus);assert.ok(base);
 const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
 const original=Array.from({length:10},(_,i)=>make(focus,714339+i*193));
 const set={...structuredClone(original[0][0]),item:arceusStoneFor(type)};
 const focusTeams=original.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=panel.map((key,i)=>make(key,418927+i*293)),p={...base,set,types:[type]};
 const ref=null;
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
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:[type],addedMoves:m.addedMoves,set,panel,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
