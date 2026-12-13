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
const cases={"meowscaradamega:doubles:uturn-control":{"moves":["Flower Trick","Knock Off","U-turn","Protect"]},"oinkolognemega:singles:trailblaze-control":{"moves":["Double-Edge","Play Rough","Stomping Tantrum","Trailblaze"]}};
test('Paldea batch 1 targeted matched replay',{timeout:300000,skip:!variant||!cases[focus+':'+format+':'+variant]},async()=>{
 const ref=JSON.parse(readFileSync('reports/paldea-batch-1/'+focus+'-'+format+'-'+(variant.endsWith('-legendary')?'legendary':'control')+'.json','utf8')),m=customMegas.find(x=>id(x.name)===focus);
 assert.equal(m.ability,ref.megaAbility);const revision=cases[focus+':'+format+':'+variant];if(revision.experimentalMoves){const existing=poolFor(Dex,Dex.species.get(m.base));m.addedMoves=[...new Set([...m.addedMoves,...revision.experimentalMoves.filter(x=>!existing.has(id(x)))])];}assert.deepEqual(m.stats,ref.megaStats);assert.deepEqual(m.types,ref.megaTypes);
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),p=(format==='doubles'?doublesCatalog(Dex,dex,s):s).find(x=>x.id===focus),set=structuredClone(ref.set),pool=poolFor(Dex,Dex.species.get(set.species));
 if(revision.nature)set.nature=revision.nature;if(revision.evs)set.evs=revision.evs;if(revision.moves)set.moves=revision.moves.map(slot=>{const options=Array.isArray(slot)?slot:[slot],move=options.find(x=>pool.has(id(x))&&dex.moves.get(x).exists);assert.ok(move,'No legal option: '+options.join(', '));return move;});assert.equal(new Set(set.moves).size,4);assert.deepEqual(set.moves,revision.moves);assert.equal(set.nature,ref.set.nature);assert.deepEqual(set.evs,ref.set.evs);assert.deepEqual(set.ivs,ref.set.ivs);if(revision.replicate)assert.deepEqual(set,ref.set);
 requireValidTeam(Dex,dex,[set]);assert.equal(dex.species.get(m.name).abilities[0],m.ability);
 const family=s=>id(Dex.species.get(s.species).baseSpecies||s.species);
 const focusTeams=ref.focusTeamSets.map(t=>{let rest=t.slice(1);if(revision.partner){const index=rest.findIndex(x=>family(x)===family(revision.partner));rest.splice(index<0?0:index,1);rest.unshift(structuredClone(revision.partner));}return requireValidTeam(Dex,dex,[set,...rest]);}),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));if(!revision.partner)assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));else for(const t of focusTeams)assert.deepEqual(t[1],revision.partner);assert.deepEqual(opponents,ref.opponentTeamSets);const rows=[],errors=[],utility={moves:{},abilityEvents:{},poisonEvents:0,partnerMoves:{},setupStages:{}};
 for(const [i,x] of ref.rows.entries()){const {opponent,lineup}=x,random=rng(1947831+offset+i*1777),seed=revision.replicate?Array.from({length:4},()=>Math.floor(random()*65536)):x.seed,index=ref.panel.indexOf(opponent),field=createFieldTracker(dex),u={moves:{},abilityEvents:{},poisonEvents:0,partnerMoves:{},setupStages:{}};try{
  const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset+(revision.replicate?81233:0)),rng2:rng(82771+i*97+offset+(revision.replicate?139201:0)),onEvent:line=>{const [,kind,actor='',detail='']=line.split('|'),slot=findFieldSlot(field.state,actor),own=actor.startsWith('p1')&&[id(set.species),focus].includes(id(field.state[slot]?.species||''));const partnerOwn=actor.startsWith('p1')&&id(field.state[slot]?.species||'')==='amoonguss';field.event(line);if(kind==='move'&&partnerOwn)u.partnerMoves[detail]=(u.partnerMoves[detail]||0)+1;if(kind==='-boost'&&own){const stat=detail;const amount=line.split('|')[4]||'';const key=stat+':'+amount;u.setupStages[key]=(u.setupStages[key]||0)+1;}if(kind==='move'&&own)u.moves[detail]=(u.moves[detail]||0)+1;if(kind==='-activate'&&own&&detail.startsWith('ability: '))u.abilityEvents[detail]=(u.abilityEvents[detail]||0)+1;if(kind==='-status'&&actor.startsWith('p2')&&['tox','psn'].includes(detail))u.poisonEvents++;}});
  rows.push({...result,scenario:i,opponent,lineup,seed,utility:u});for(const k of ['moves','abilityEvents','partnerMoves','setupStages'])for(const [n,v] of Object.entries(u[k]))utility[k][n]=(utility[k][n]||0)+v;utility.poisonEvents+=u.poisonEvents;
 }catch(e){errors.push({scenario:i,message:String(e.message||e)});}}
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);assert.ok(Object.keys(utility.moves).length);
 const result={focus,format,variant,baselineRun:ref.workflowRun,baselineVariant:ref.variant,baselineWinRate:ref.winRate,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,panel:ref.panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
});
