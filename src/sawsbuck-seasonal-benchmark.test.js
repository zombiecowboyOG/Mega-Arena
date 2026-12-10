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
const candidates={sawsbuckmega:{stats:[80,135,95,60,95,110],ability:'Grassy Surge'},sawsbucksummermega:{stats:[80,135,95,60,95,110],ability:'Drought'},sawsbuckautumnmega:{stats:[80,135,95,60,95,110],ability:'Wind Rider'},sawsbuckwintermega:{stats:[80,135,95,60,95,110],ability:'Thick Fat'}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const ref=JSON.parse(readFileSync('reports/unova-batch-4/sawsbuckmega-'+format+'-control.json','utf8'));
 assert.equal(ref.workflowRun,'48654438299');assert.deepEqual(ref.panel,panel);
 m.ability=variant==='experimental'?c.ability:'Sap Sipper';
 const dex=Dex.mod('megaarena',makeMod(Dex));
 assert.equal(dex.species.get(m.base).name,m.base,'Seasonal form must resolve independently');
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);
 const singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
 assert.equal(builds.find(x=>x.id===focus)?.set.species,m.base,'Catalog must preserve the season');
 const set={...structuredClone(ref.set),species:m.base};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[structuredClone(set),...t.slice(1)]));
 const opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,ref.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
 const p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0,megaForms:[],weatherEvents:[],fieldEvents:[]};try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');
    if(['detailschange','-formechange'].includes(kind)&&actor.startsWith('p1')&&id(detail.split(',')[0]).startsWith('sawsbuck')&&id(detail.split(',')[0]).endsWith('mega'))utility.megaForms.push(detail.split(',')[0]);
    if(kind==='-weather')utility.weatherEvents.push(line);
    if(kind==='-fieldstart')utility.fieldEvents.push(line);
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))utility.moves[detail]=(utility.moves[detail]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&detail==='tox'&&line.includes('Toxic Chain'))utility.poisonEvents++;
   }});if(result.transformed){assert.ok(utility.megaForms.includes(m.name),'Expected '+m.name+'; observed '+JSON.stringify(utility.megaForms));assert.ok(utility.megaForms.every(x=>x===m.name),'Wrong Mega form');}rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={verifiedMegaForms:rows.flatMap(r=>r.utility.megaForms).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{}),focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
