import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {createFieldTracker,findFieldSlot} from './field.js';
import {simulateBattle,summarize} from './playtest.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const variants=new Set(["munkidorimega:singles:toxic-chain-standard","munkidorimega:doubles:toxic-chain-standard","munkidorimega:doubles:toxic-chain-supported"]);
test('Paldea batch 14 Munkidori Toxic Chain ability-only matched replay',{timeout:300000,skip:!variants.has(focus+':'+format+':'+variant)},async()=>{
 const supported=variant==='toxic-chain-supported';
 const path=supported?'reports/paldea-batch-14-retest/munkidorimega-doubles-toxic-chain-support-control.json':'reports/paldea-batch-14/'+focus+'-'+format+'-control.json';
 const ref=JSON.parse(readFileSync(path,'utf8')),m=customMegas.find(x=>id(x.name)===focus);
 assert.equal(ref.workflowRun,supported?'50141423650':'50138752205');assert.equal(ref.sourceCommit,supported?'3cb98bd7e2ae48869210cfb2ca7d755f959ad022':'72318472d52a20c3a0929cdcc34583872be1f0f3');assert.equal(ref.rows.length,100);assert.deepEqual(ref.errors,[]);assert.equal(ref.megaAbility,'Merciless');assert.equal(m.ability,ref.megaAbility);assert.deepEqual(m.stats,ref.megaStats);assert.deepEqual(m.types,ref.megaTypes);assert.deepEqual(m.addedMoves,ref.addedMoves);
 m.ability='Toxic Chain';
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),p=(format==='doubles'?doublesCatalog(Dex,dex,s):s).find(x=>x.id===focus),set=structuredClone(ref.set);
 assert.equal(dex.species.get(m.name).abilities[0],'Toxic Chain');assert.deepEqual(dex.species.get(m.name).baseStats,ref.megaStats);assert.deepEqual(dex.species.get(m.name).types,ref.megaTypes);assert.deepEqual(p.set,ref.set);requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,t)),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));assert.deepEqual(focusTeams,ref.focusTeamSets);assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[],utility={moves:{},abilityEvents:{},poisonEvents:0,partnerMoves:{},setupStages:{},formMoves:{},formEntries:{}};
 for(const [i,x] of ref.rows.entries()){const {opponent,lineup}=x,seed=x.seed,index=ref.panel.indexOf(opponent),field=createFieldTracker(dex),u={moves:{},abilityEvents:{},poisonEvents:0,partnerMoves:{},setupStages:{},formMoves:{},formEntries:{}};try{
  const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{const [,kind,actor='',detail='']=line.split('|'),slot=findFieldSlot(field.state,actor),own=actor.startsWith('p1')&&[id(set.species),focus,...(focus==='palafinmega'?['palafinhero','palafinheromega']:[])].includes(id(field.state[slot]?.species||''));const partnerOwn=actor.startsWith('p1')&&id(field.state[slot]?.species||'')===id(ref.partner?.species||'');field.event(line);if(kind==='move'&&partnerOwn)u.partnerMoves[detail]=(u.partnerMoves[detail]||0)+1;if(kind==='-boost'&&own){const stat=detail;const amount=line.split('|')[4]||'';const key=stat+':'+amount;u.setupStages[key]=(u.setupStages[key]||0)+1;}if(kind==='move'&&own){u.moves[detail]=(u.moves[detail]||0)+1;const form=id(field.state[slot]?.species||'');const key=form+':'+detail;u.formMoves[key]=(u.formMoves[key]||0)+1;}if(own&&['detailschange','-formechange','switch','drag'].includes(kind)){const form=id(field.state[slot]?.species||'');u.formEntries[form]=(u.formEntries[form]||0)+1;}if(kind==='-activate'&&own&&detail.startsWith('ability: '))u.abilityEvents[detail]=(u.abilityEvents[detail]||0)+1;if(kind==='-status'&&actor.startsWith('p2')&&['tox','psn'].includes(detail))u.poisonEvents++;}});
  rows.push({...result,scenario:i,opponent,lineup,seed,utility:u});for(const k of ['moves','abilityEvents','partnerMoves','setupStages','formMoves','formEntries'])for(const [n,v] of Object.entries(u[k]))utility[k][n]=(utility[k][n]||0)+v;utility.poisonEvents+=u.poisonEvents;
 }catch(e){errors.push({scenario:i,message:String(e.message||e)});}}
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);assert.ok(Object.keys(utility.moves).length);
 const result={focus,format,variant,partner:ref.partner,baselineStats:ref.megaStats,baselineAbility:ref.megaAbility,independentSeed:false,baselineRun:ref.workflowRun,baselineVariant:ref.variant,baselineWinRate:ref.winRate,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,panel:ref.panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
});
