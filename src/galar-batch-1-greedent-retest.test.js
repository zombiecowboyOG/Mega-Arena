import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
import {createFieldTracker,findFieldSlot} from './field.js';
import {simulateBattle,summarize} from './playtest.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Greedent defensive Body Press matched replay',{timeout:300000,skip:variant!=='body-press'},async()=>{
 const ref=JSON.parse(readFileSync('reports/galar-batch-1/greedentmega-'+format+'-control.json','utf8')),m=customMegas.find(x=>id(x.name)===focus);
 assert.equal(format,'singles');assert.equal(m.ability,'Winter Stores');assert.equal(ref.megaAbility,'Winter Stores');assert.deepEqual(m.stats,ref.megaStats);assert.deepEqual(m.types,ref.megaTypes);
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),p=(format==='doubles'?doublesCatalog(Dex,dex,s):s).find(x=>x.id===focus),set={...structuredClone(ref.set),nature:'Impish',evs:{hp:252,def:252,spd:4},moves:['Body Press','Body Slam','Crunch','High Horsepower']};
 requireValidTeam(Dex,dex,[set]);assert.equal(dex.species.get(m.name).abilities[0],'Winter Stores');
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));assert.deepEqual(opponents,ref.opponentTeamSets);const rows=[],errors=[],utility={moves:{},abilityEvents:{}};
 for(const [i,x] of ref.rows.entries()){const {opponent,lineup,seed}=x,index=ref.panel.indexOf(opponent),field=createFieldTracker(dex),u={moves:{},abilityEvents:{}};try{
  const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{const [,kind,actor='',detail='']=line.split('|'),slot=findFieldSlot(field.state,actor),own=actor.startsWith('p1')&&[id(set.species),focus].includes(id(field.state[slot]?.species||''));field.event(line);if(kind==='move'&&own)u.moves[detail]=(u.moves[detail]||0)+1;if(kind==='-activate'&&own&&detail.startsWith('ability: '))u.abilityEvents[detail]=(u.abilityEvents[detail]||0)+1;}});
  rows.push({...result,scenario:i,opponent,lineup,seed,utility:u});for(const k of ['moves','abilityEvents'])for(const [n,v] of Object.entries(u[k]))utility[k][n]=(utility[k][n]||0)+v;
 }catch(e){errors.push({scenario:i,message:String(e.message||e)});}}
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);assert.ok(Object.keys(utility.moves).length);
 const result={focus,format,variant,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,panel:ref.panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
});
